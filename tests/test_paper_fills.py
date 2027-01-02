"""Broker doubles only. No submission methods are available."""
from copy import deepcopy
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import adaptive_filter
import bot
import memory
import paper_fills
import replay


def order(key, side, qty, price, day=3, status="filled"):
    stamp = datetime(2026, 3, day, 16, tzinfo=timezone.utc)
    return SimpleNamespace(id=key, symbol="A", side=side, status=status,
                           filled_qty=str(qty), filled_avg_price=price,
                           submitted_at=stamp, filled_at=stamp, client_order_id="A-2026-03-02-daily")


class PaperTests(TestCase):
    def setUp(self):
        self.buy = order("buy1", "buy", 10, "20.05")
        self.orders = []
        self.state = {"open": {"A": {"setup": "ema_up|near", "entry_date": "2026-03-02"}}}
        self.rows = []
        self.enterContext(patch.object(memory, "read_ledger", side_effect=lambda: list(self.rows)))
        self.enterContext(patch.object(memory, "write_ledger", side_effect=self.write))

    def write(self, rows):
        self.rows[:] = rows

    def run_pass(self, position=0):
        broker = SimpleNamespace(paper_order=lambda *_: self.buy, paper_history=lambda *_: self.orders)
        paper_fills.reconcile(self.state, {"A": (position, 0)}, broker, lambda _: None, lambda: None)

    def test_signal_metadata_survives_confirmation(self):
        self.state["open"]["A"].update(signal_price=20, atr_pct=2, rank=.25, active_fraction=.5)
        self.run_pass(10)
        self.assertIn("entry_slip_bp=25.00", self.rows[0]["reason"])
        self.orders = [order("sale", "sell", 10, "21", 6)]
        self.run_pass()
        self.assertIn("holding_days=3", self.rows[1]["reason"])
        self.assertEqual(self.state["last_sale"], {"A": "2026-03-06"})

    def test_partial_and_cancelled(self):
        self.buy.status = "partially_filled"
        self.run_pass(5)
        self.assertFalse(self.rows)
        self.assertIn("A", self.state["open"])
        self.buy.status, self.buy.filled_qty = "canceled", "0"
        self.run_pass()
        self.assertFalse(self.rows)
        self.assertFalse(self.state["open"])

    def test_sale_needs_price_and_all_shares(self):
        self.run_pass(10)
        self.assertEqual(self.state["open"]["A"]["order_id"], "buy1")
        self.orders = [order("s1", "sell", 3, "19", 4)]
        self.run_pass()
        self.assertEqual(len(self.rows), 1)
        self.orders.append(order("s2", "sell", 7, None, 5))
        self.run_pass()
        self.assertEqual(len(self.rows), 1)
        self.orders[-1].filled_avg_price = "18"
        self.run_pass()
        self.assertEqual(len(self.rows), 2)
        self.assertEqual(self.rows[1]["pnl"], "-17.50")
        self.assertTrue(self.rows[1]["timestamp"].startswith("2026-03-05"))
        self.assertEqual(self.state["last_sale"]["A"], "2026-03-05")
        self.assertFalse(self.state["open"])

    def test_manual_close_and_retry_after_ledger_commit(self):
        original = deepcopy(self.state)
        sale = order("manual", "sell", 10, "21.05", 6)
        self.orders = [self.buy, sale, sale]
        self.run_pass()
        self.state = original
        self.run_pass()
        self.assertEqual([r["action"] for r in self.rows], ["BUY", "SELL"])
        self.assertEqual(self.rows[-1]["pnl"], "10.00")
        self.assertIn("exit_orders=manual", self.rows[-1]["reason"])
        self.assertEqual(adaptive_filter.Memory(self.rows, []).record("A", "ema_up|near", "2026-03-07"), (0, 1, 10))

    def test_unexplained_or_ambiguous_close_does_not_become_loss(self):
        self.run_pass()
        self.orders = [order("s1", "sell", 10, "19", 4), order("b2", "buy", 1, "23", 5)]
        self.run_pass()
        self.assertIn("A", self.state["open"])
        self.assertFalse(self.rows)
        old = memory.row("2026-03-02", "A", "SELL", 10, 10,
                         "stop-loss hit (estimated at the stop price); setup=ema_up|near", "paper", "loss", -100)
        self.assertFalse(adaptive_filter.Memory([old], []).any_losses)

    def test_same_sample_does_not_use_local_files(self):
        cfg = bot.load_config(bot.BASE_DIR / "config.toml")
        with patch.object(memory, "read_ledger", side_effect=AssertionError), \
             patch.object(memory, "read_learnings", side_effect=AssertionError), \
             patch.object(memory, "write_ledger", side_effect=AssertionError):
            raw, filtered = replay.same_sample(cfg, 50000, None, archive=True)
        self.assertEqual((len(raw), len(filtered)), (251, 251))
        self.assertAlmostEqual(raw.iloc[-1], 54712.66, delta=.006)
        self.assertAlmostEqual(filtered.iloc[-1], 54717.82, delta=.006)

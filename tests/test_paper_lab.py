"""No network, account credentials or order submissions."""
from dataclasses import replace
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch, Mock

import pandas as pd
import bot
import paper_lab as lab

BASE = replace(bot.load_config(bot.BASE_DIR / "config.toml"), daily_symbols=("SPY", "A", "B"))


def prices(seq, dates):
    return pd.DataFrame({field: seq for field in lab.OHLC}, index=dates)


class SignalTests(TestCase):
    def test_profiles(self):
        for name, stop in [("original", 3), ("N24", 2), ("N29", 4), ("A200", 3)]:
            cfg = lab.profile(replace(BASE, dynamic_budget=True, trail_atr=3), name)
            self.assertEqual((cfg.core_pct, cfg.daily_stop_atr, cfg.dynamic_budget, cfg.trail_atr),
                             (50, stop, False, 0))
        with self.assertRaises(ValueError):
            lab.profile(replace(BASE, core_pct=75), "N24")

    def test_rsi_recovery_thresholds_and_trend(self):
        days = pd.bdate_range("2023-01-02", periods=260)
        for rebound, expected in [(1.4, [True, False]), (2.0, [True, True]), (0, [False, False])]:
            # Flat at 150 before the drop. RSI on recovery is 100 * gain / (20 + gain).
            values = [100.] * 210 + [150.] * 48 + [110., 110.+rebound * 4]
            actual = [bool(bot.add_daily_signals(prices(values, days), lab.profile(BASE, k)).entry.iloc[-1])
                      for k in ("N24","N29")]
            self.assertEqual(actual, expected)
            values[:210] = [200.] * 210
            self.assertFalse(bot.add_daily_signals(prices(values, days), lab.profile(BASE, "N24")).entry.iloc[-1])

    def test_a200_first_completed_session_only(self):
        dates = pd.bdate_range(end="2025-02-04", periods=270)
        f = bot.add_daily_signals(prices(range(100,370), dates), lab.profile(BASE, "A200"))
        self.assertEqual(f.entry.iloc[-3:].tolist(), [False,True,False])
        self.assertFalse(f.entry.iloc[:199].any())


class CompareTests(TestCase):
    def setUp(self):
        self.folder = Path(self.enterContext(TemporaryDirectory()))
        self.path = self.folder / "state.json"
        dates = pd.bdate_range(end="2025-02-10", periods=300)
        self.frames = {s:prices([100+i*delta for i in range(len(dates))], dates)
                       for s, delta in [("SPY",.1), ("A",.5), ("B",.01)]}

    def step(self, n):
        fresh = {s:f.iloc[:n] for s,f in self.frames.items()}
        return lab.advance(BASE, 50000, fresh, self.path, fresh["SPY"].index[-1])

    def test_idempotence_catchup_and_isolation(self):
        with patch.object(bot, "connect_broker", side_effect=AssertionError), \
             patch.object(lab.memory, "read_ledger", side_effect=AssertionError):
            first = self.step(290)
            self.assertTrue(all(not b["history"] for b in first.values()))
            self.step(295)
            last = self.step(300)
            self.assertEqual(self.step(300), last)
            for book in last.values():
                self.assertEqual(len(book["history"]), 10)
                self.assertGreater(book["latest"]["spy_shares"], 0)
            self.assertEqual(last["A200"]["trades"][0]["timestamp"], "2025-02-04")
            self.assertEqual(last["N24"]["trades"], [])
            self.assertEqual(last["original"]["trades"], [])
            lab.report(last, self.folder, 50000)
            self.assertEqual(len(pd.read_csv(self.folder / "summary.csv")), 4)
            self.path = self.folder / "second.json"
            self.step(290)
            self.assertEqual(last, self.step(300))

    def test_missing_bar_keeps_previous_books(self):
        self.step(290)
        before = self.path.read_bytes()
        self.frames["B"] = self.frames["B"].drop(self.frames["B"].index[-3])
        with self.assertRaises(ValueError):
            self.step(300)
        self.assertEqual(self.path.read_bytes(), before)

    def test_credentials_never_fall_back_or_share(self):
        broker = Mock()
        broker.positions.return_value = {}
        broker.client.get_orders.return_value = []
        broker.client.get_account.return_value.id = "paper-one"
        with patch.object(bot,"Broker",return_value=broker) as make, patch.dict(
                lab.os.environ, {"ALPACA_API_KEY":"default"},clear=True):
            with self.assertRaises(ValueError):
                lab.dedicated("N24", self.folder, False)
            make.assert_not_called()
            for name in ("N24","N29"):
                lab.os.environ[f"ALPACA_{name}_API_KEY"] = name
                lab.os.environ[f"ALPACA_{name}_SECRET_KEY"] = "placeholder"
            lab.dedicated("N24", self.folder, True)
            self.assertFalse((self.folder / "accounts.json").exists())
            lab.dedicated("N24", self.folder, False)
            with self.assertRaises(ValueError):
                lab.dedicated("N29", self.folder, False)
            self.assertEqual(json.loads((self.folder / "accounts.json").read_text()), {"N24":"paper-one"})

    def test_strategy_process_paths_restored(self):
        from types import SimpleNamespace
        args = SimpleNamespace(config=bot.BASE_DIR / "config.toml", paper_account="N29",
                               paper_compare=False, dry_run=True, equity=50000)
        previous = bot.STATE_FILE, lab.memory.LEDGER

        def check(config, broker, dry, equity):
            self.assertEqual(config.daily_model, "N29")
            self.assertTrue(dry)
            self.assertEqual(bot.STATE_FILE.parent.name, "N29")
            self.assertEqual(lab.memory.LEDGER.parent, bot.STATE_FILE.parent)
            raise RuntimeError("intentional failure")

        with patch.object(bot, "BASE_DIR", self.folder), patch.object(lab, "dedicated"), \
             patch.object(bot, "load_dotenv"), patch.object(bot, "run_daily", side_effect=check):
            with self.assertRaisesRegex(RuntimeError, "intentional"):
                lab.main(args)
        self.assertEqual(previous, (bot.STATE_FILE, lab.memory.LEDGER))


class ArchiveTests(TestCase):
    def test_all_four_books_match_frozen_ledger_balances(self):
        import study
        cfg = bot.load_config(bot.BASE_DIR / "config.toml")
        frames = {s:study.read_prices(bot.BASE_DIR / "docs/history", s) for s in cfg.daily_symbols}
        expected = {"original":55194.34, "N24":49721.33, "N29":50417.22, "A200":53664.53}
        for name, end in expected.items():
            with self.subTest(strategy=name):
                trades, curve = lab.simulate(frames, lab.profile(cfg, name), 50000, frames["SPY"].index[253])
                self.assertAlmostEqual(curve.iloc[-1], end, delta=.006)
                self.assertTrue(trades)
                self.assertNotIn("SPY", {t[0] for t in trades})

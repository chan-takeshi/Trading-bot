"""Offline regression tests. No keys, network, ledger writes or broker calls."""
from dataclasses import replace
import unittest
from unittest.mock import patch

import pandas as pd
import adaptive_filter
import bot
import replay

BASE = bot.load_config(bot.BASE_DIR / "config.toml")
DATES = pd.date_range("2025-01-02", periods=4, freq="B")


def bars(prices, entries=(), lows=None):
    return pd.DataFrame({
        "Close": prices, "Open": prices, "Low": prices if lows is None else lows,
        "High": prices, "sma": prices, "ema_slow": prices, "ema_fast": prices,
        "entry": [i in entries for i in range(len(prices))], "exit": False, "atr": 1.,
    }, index=DATES[:len(prices)])


class ReplayTests(unittest.TestCase):
    def run_case(self, frames, **options):
        cfg = replace(BASE, daily_risk_pct=100, daily_max_position_pct=100,
                      slippage_pct=0, rank_top_pct=100, **options)
        with patch.object(bot, "add_daily_signals", side_effect=lambda frame, cfg: frame):
            return bot.simulate_daily(frames, cfg, 1000, DATES[1])

    def test_core_gain_is_not_spendable_cash(self):
        # 5 core shares appreciate to $550, still inside the rebalance band.
        # The active half targets $525 but there is only $500 cash.
        trades, curve = self.run_case({"SPY": bars([100, 100, 110]),
                                       "A": bars([20, 20, 20], [1])})
        self.assertEqual(trades[0][3], 25)
        self.assertEqual(list(curve), [1000., 1050.])

    def test_next_open_and_gap_stop(self):
        trades, curve = self.run_case({"A": bars([5, 10, 6], [0])}, core_pct=0)
        self.assertEqual(trades[0][1:8], (DATES[1], DATES[2], 100, 10, 6, -400, "stop"))
        self.assertEqual(list(curve), [1000., 600.])

    def test_entry_day_stop_and_starting_peak(self):
        trades, curve = self.run_case({"A": bars([10, 10], [0], [10, 6])}, core_pct=0)
        self.assertEqual(trades[0][5], 7)
        self.assertAlmostEqual(replay.summary(trades, curve, 1000)["worst_drop"], -30)

    def test_core_must_be_present(self):
        with self.assertRaisesRegex(ValueError, "core"):
            self.run_case({"A": bars([12, 14], [0])})

    def test_invalid_stop_or_cash_cannot_size(self):
        for room, price, atr in [(100, 3, 1), (100, 2, 1), (0, 20, 1),
                                 (100, float("nan"), 1), (100, 10, float("inf"))]:
            self.assertEqual(bot.daily_shares(1000, room, price, atr, BASE), 0)

    def test_cooldown_uses_last_closed_trade_only(self):
        rows = [dict(timestamp="2025-01-0"+str(i), symbol="A", mode="paper",
                     action="SELL", reason="entry_order=test", pnl=p, outcome="win" if p > 0 else "loss")
                for i, p in [(1, 10), (3, -5), (5, 8)]]
        mem = adaptive_filter.Memory(rows, [], cooldown_days=20)
        self.assertIsNone(mem.recent_loss("A", "2025-01-03"))
        self.assertIsNotNone(mem.recent_loss("A", "2025-01-04"))
        self.assertIsNone(mem.recent_loss("A", "2025-01-06"))

    def test_ties_are_deterministic(self):
        series = pd.Series([1., 2.])
        self.assertEqual(bot.trend_ranks({"Z": series, "A": series}, replace(BASE, rank_lookback=1)),
                         {"A": 0.5, "Z": 1.0})

    def test_signal_fills_on_next_available_symbol_bar(self):
        sparse = bars([10, 10, 12], [0]).drop(DATES[1])
        trades, curve = self.run_case({"A": sparse, "B": bars([25, 25, 25])}, core_pct=0)
        self.assertEqual(trades[0][1], DATES[2])
        self.assertEqual(trades[0][4], 12)
        self.assertEqual(list(curve), [1000., 1000.])

    def test_cooldown_boundary_and_future_trade(self):
        rows = [dict(timestamp=day, symbol="A", action="SELL", mode="paper",
                     reason="entry_order=test", outcome=outcome, pnl=pnl)
                for day, outcome, pnl in [("2025-01-25", "win", 20), ("2025-01-01", "loss", -5)]]
        mem = adaptive_filter.Memory(rows, [], cooldown_days=20)
        self.assertEqual(mem.recent_loss("A", "2025-01-21"), ("2025-01-01", -5))
        self.assertIsNone(mem.recent_loss("A", "2025-01-22"))


if __name__ == "__main__":
    unittest.main()

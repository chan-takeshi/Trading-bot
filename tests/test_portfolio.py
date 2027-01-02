"""Daily portfolio rules. All data and prices are local."""
from dataclasses import replace
from unittest import TestCase
from unittest.mock import patch

import pandas as pd
import bot
import portfolio

CFG = bot.load_config(bot.BASE_DIR / "config.toml")


class PortfolioTests(TestCase):
    def test_aggregate_risk_reserves_previous_buy(self):
        cfg = replace(CFG, stop_budget_pct=3)
        # $300 budget, $250 already reserved, $5 per new share.
        self.assertEqual(portfolio.limit_shares(cfg, "B", 100, 50, 45, 10000, 5000,
                                               {"A": (2000, 250)}, None, None), 10)

    def test_cluster_uses_only_completed_returns(self):
        cfg = replace(CFG, cluster_pct=25)
        data = pd.DataFrame({"A": range(61), "B": [*range(60), -100000]})
        def limit(values):
            return portfolio.limit_shares(cfg, "B", 20, 50, 45, 10000, 5000,
                                          {"A": (1000, 50)}, values, 59)
        self.assertEqual(limit(data), 5)
        self.assertEqual(limit(data.iloc[:20]), 5)
        self.assertEqual(limit(data.assign(B=-data.B)), 20)

    def test_market_budget(self):
        cfg = replace(CFG, dynamic_budget=True)
        self.assertEqual(portfolio.allocations(cfg, pd.Series(range(300, 100, -1))), (.25, .25))
        self.assertEqual(portfolio.allocations(cfg, pd.Series([100, 120]*100)), (.15, .1))
        self.assertEqual(portfolio.allocations(cfg, None), (.5, 0))

    def test_skip_month_omits_recent_winner(self):
        prices = {"A": pd.Series([1, 2, 1]), "B": pd.Series([1, 1, 3])}
        self.assertEqual(bot.trend_ranks(prices, replace(CFG, rank_lookback=2, rank_skip=1))["A"], .5)

    def test_exit_precedence_on_real_indicator_series(self):
        # Generate a fixed price path with a rebound during an EMA cross.
        import numpy as np
        prices = pd.Series(100 + np.random.default_rng(45).normal(size=5000).cumsum())
        frame = pd.DataFrame(dict(High=prices+1, Low=prices-1, Close=prices))
        cfg = replace(CFG, trend_sma=20, fast_ema=5, slow_ema=12, bb_period=6, bb_std=1)
        old = bot.add_daily_signals(frame, cfg, original=True)
        current = bot.add_daily_signals(frame, cfg)
        self.assertTrue((old.entry & old.exit).any())
        self.assertFalse((current.entry & current.exit).any())

    def test_gap_sale_cannot_buy_again_and_trail_fills_next_open(self):
        dates = pd.date_range("2025-01-02", periods=4, freq="B")
        frame = pd.DataFrame(dict(Open=[20,20,15,18], Close=[20,20,15,18], Low=[20,20,15,18],
                                  sma=10, ema_fast=15, ema_slow=12, atr=1,
                                  entry=[True,True,False,False], exit=False), index=dates)
        cfg = replace(CFG, core_pct=0, rank_top_pct=100, slippage_pct=0)
        with patch.object(bot, "add_daily_signals", return_value=frame):
            trades, _ = bot.simulate_daily({"A": frame}, cfg, 50000)
            self.assertEqual(len(trades), 1)
            self.assertEqual(trades[0][7], "stop")
            frame["Close"] = [20, 30, 26, 25]
            frame["Open"] = frame["Low"] = [20,20,26,25]
            trades, _ = bot.simulate_daily({"A": frame}, replace(cfg, trail_atr=3), 50000)
            self.assertEqual(trades[0][2], dates[-1])
            self.assertEqual(trades[0][5], 25)
            self.assertNotEqual(trades[0][7], "open")

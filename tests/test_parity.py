"""Cross-check both published daily curves using the actual Python simulator."""
import json
from pathlib import Path
import unittest

import pandas as pd

import adaptive_filter
import bot
import replay


class StudyParity(unittest.TestCase):
    def test_daily_results(self):
        root = Path(__file__).resolve().parents[1]
        cfg = bot.load_config(root / "config.toml")
        report = json.loads((root / "docs/comparison.js").read_text(
            encoding="utf-8").removeprefix("const comparison = ").strip().removesuffix(";"))
        frames = {}
        for symbol in cfg.daily_symbols:
            rows = json.loads((root / "docs/history" / (symbol + ".json")).read_text())["1d"]
            df = pd.DataFrame(rows, columns=["ts", "Open", "High", "Low", "Close", "Volume"])
            df.index = pd.to_datetime(df.pop("ts"), unit="s").dt.normalize()
            frames[symbol] = df
        start = frames["SPY"].index[253]
        capital = report["capital"]
        raw, raw_curve = bot.simulate_daily(frames, cfg, capital, start)
        mem = adaptive_filter.Memory(replay.ledger_rows(raw, "replay:raw"), [],
                                     cfg.memory_min_losses, cfg.memory_cooldown_days)
        _, filtered = bot.simulate_daily(
            frames, cfg, capital, start,
            lambda s, d, setup: mem.check(s, setup, d.strftime("%Y-%m-%d")).allow)
        for model, curve in [("raw", raw_curve), ("memory", filtered)]:
            expected = next(m for m in report["daily"]["models"] if m["id"] == model)
            self.assertEqual(list(curve.index.strftime("%Y-%m-%d")), report["daily"]["dates"])
            for day, actual, target in zip(curve.index, curve, expected["curve"]):
                self.assertAlmostEqual(actual, target, delta=.006, msg=f"{model} on {day}")

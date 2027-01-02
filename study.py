"""Matched, broker-free strategy comparisons. Run from the repository root."""
import argparse
from dataclasses import replace
import json
from pathlib import Path

import pandas as pd
import adaptive_filter
import bot
import replay


def read_prices(folder, symbol, *, end="2025"):
    source = json.loads((folder / f"{symbol}.json").read_text())
    if "1d" in source:
        frame = pd.DataFrame(source["1d"], columns=["time","Open","High","Low","Close","Volume"])
        frame.index = pd.to_datetime(frame.pop("time"), unit="s").dt.normalize()
        return frame
    result = source["chart"]["result"][0]
    if result["meta"]["symbol"] != symbol:
        raise ValueError(symbol)
    frame = pd.DataFrame(result["indicators"]["quote"][0]).rename(columns=str.title)
    frame.index = pd.to_datetime(result["timestamp"], unit="s").normalize()
    ratio = pd.Series(result["indicators"]["adjclose"][0]["adjclose"], index=frame.index) / frame["Close"]
    cols = ["Open", "High", "Low", "Close"]
    frame[cols] = frame[cols].mul(ratio, axis=0)
    frame = frame.loc["2008":end].dropna(subset=cols)
    if not frame.index.is_unique or not frame.index.is_monotonic_increasing or (frame[cols] <= 0).any().any():
        raise ValueError(f"Bad prices for {symbol}")
    return frame


def compare(frames, start, cfg, name):
    original = name == "original"
    def run(veto=None):
        return bot.simulate_daily(frames, cfg, 50000, start, veto, original=original)
    raw, _ = run()
    memory = adaptive_filter.Memory(replay.ledger_rows(raw, "replay:raw"), [],
                                    cfg.memory_min_losses, cfg.memory_cooldown_days)
    trades, curve = run(lambda s, d, k: memory.check(s, k, d.strftime(replay.DAY)).allow)
    summary = replay.summary(trades, curve, 50000)
    daily = curve.pct_change().fillna(curve.iloc[0] / 50000 - 1)
    return dict(model=name, bps=cfg.slippage_pct * 100, start=curve.index[0].date(),
                end=curve.index[-1].date(), sessions=len(curve), closed=summary["closed"],
                total_pct=(curve.iloc[-1]/50000-1)*100, annual_pct=summary["per_year"],
                drawdown_pct=summary["worst_drop"], sharpe=daily.mean()/daily.std()*252**.5,
                **{f"year_{y}": ((1+part).prod()-1)*100 for y, part in daily.groupby(daily.index.year)})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--charts", type=Path, help="Yahoo daily chart JSON directory for 2010-2025")
    args = parser.parse_args()
    cfg = bot.load_config(bot.BASE_DIR / "config.toml")
    folder = args.charts or bot.BASE_DIR / "docs/history"
    frames = {s: read_prices(folder, s) for s in cfg.daily_symbols}
    frames = {s: f for s, f in frames.items() if not f.empty}
    start = pd.Timestamp("2010-01-01") if args.charts else frames["SPY"].index[253]
    risk = dict(stop_budget_pct=3, cluster_pct=25)
    variants = {"original": {}, "revised": {}, "skip_month": dict(rank_skip=21),
                "risk": risk, "adaptive": dict(dynamic_budget=True),
                "trailing": dict(trail_atr=3), "pause": dict(pause_drawdown_pct=12),
                "combined": dict(**risk, rank_skip=21, dynamic_budget=True, trail_atr=3)}
    rows = [compare(frames, start, replace(cfg, slippage_pct=cost, **changes), name)
            for cost in (.05, .10) for name, changes in variants.items()]
    print(pd.DataFrame(rows).round(3).to_csv(index=False), end="")


if __name__ == "__main__":
    main()

"""Matched offline study. No account credentials, trading orders or local ledger."""
import argparse
from dataclasses import replace
from pathlib import Path
import pandas as pd
import bot
import paper_lab
import study


def evaluate(frames, base, start, period, cost, allocation):
    capital = 50000
    curves, pnl = [], 0
    for name, weight in allocation.items():
        config = replace(paper_lab.profile(base, name), slippage_pct=cost / 100)
        trades, curve = paper_lab.simulate(frames, config, capital * weight, start)
        pnl += sum(t[6] for t in trades)
        curves.append(curve)
    total = sum(curves)
    returns = total.pct_change().fillna(total.iloc[0] / capital - 1)
    return dict(period=period, strategy="+".join(allocation), bps=cost, sessions=len(total),
                end=total.iloc[-1], active_pnl=pnl, total_pct=100*(total.iloc[-1]/capital-1),
                annual_pct=100*((total.iloc[-1]/capital)**(252/len(total))-1),
                drawdown_pct=100*(total/total.cummax().clip(lower=capital)-1).min(),
                sharpe=returns.mean()/returns.std()*252**.5)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--charts", type=Path, help="Folder of Yahoo daily chart JSON responses through 2026")
    parser.add_argument("--mix", action="store_true", help="also test equal capital portfolios of candidates")
    args = parser.parse_args()
    cfg = bot.load_config(bot.BASE_DIR / "config.toml")
    folder = args.charts or bot.BASE_DIR / "docs/history"
    frames = {s: study.read_prices(folder, s, end="2026") for s in cfg.daily_symbols}
    samples = [("archive", frames, frames["SPY"].index[253])]
    if args.charts:
        history = {s: f.loc[:"2025"] for s, f in frames.items() if len(f.loc[:"2025"])}
        samples = [("2010-25", history, pd.Timestamp("2010-01-01")),
                   ("2026", frames, pd.Timestamp("2026-01-01"))]
    groups = [(m,) for m in paper_lab.MODELS]
    if args.mix:
        groups.extend([("N24","N29"), ("N24","A200"), ("N29","A200"), ("N24","N29","A200")])
    for period, sample, start in samples:
        for bps in (5, 10):
            for group in groups:
                row = evaluate(sample, cfg, start, period, bps, {m:1/len(group) for m in group})
                print(pd.DataFrame([row]).round(5).to_csv(index=False, header=(
                    period == samples[0][0] and bps == 5 and group == groups[0])), end="", flush=True)


if __name__ == "__main__":
    main()

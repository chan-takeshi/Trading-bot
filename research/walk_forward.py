"""Rolling research diagnostic. No brokerage calls or automatic parameter changes."""
from pathlib import Path
import pandas as pd


def evaluate(rows):
    years = sorted(c for c in rows if c.startswith("year_"))
    # Compare fixed shadow strategies with independent, continuous portfolios.
    # Never use the test year's returns when choosing its candidate.
    for cost, group in rows.groupby("bps"):
        scores = group.set_index("model")[years].drop("original")
        for i in range(5, len(years)):
            train = scores[years[i-5:i]]
            pick = (1 + train / 100).prod(axis=1).idxmax()
            yield dict(bps=cost, year=years[i][5:], candidate=pick,
                       candidate_pct=scores.at[pick, years[i]],
                       revised_pct=scores.at["revised", years[i]])


if __name__ == "__main__":
    frame = pd.read_csv(Path(__file__).with_name("extended.csv"))
    print(pd.DataFrame(evaluate(frame)).to_csv(index=False), end="")

# Signal Lab research

Run `node research/compare.cjs` from the project root with Node 24. The script uses the existing GitHub price archive, requires no keys and sends no orders. It regenerates the website's comparison data. Use `--check` to detect stale results. Run `python -m unittest discover -s tests -v` after installing the Python dependencies to compare both daily baseline curves with the bot.

## How to read the comparison

The 28 rows are 26 strategy configurations plus two benchmarks, evaluated at 5 and 10 basis points per fill. Prices come from the [project's historical OHLCV snapshot](../docs/history) from the simulator branch, originally labelled Yahoo Finance. The data is a price series with no separate distributions, taxes, interest, spreads beyond the assumed cost, or delisting model. It may differ from a fresh adjusted download. The fixed watchlist, the short daily sample, and comparing many rules on previously examined history all limit what can be inferred. These are exploratory comparisons.

- **Daily** uses 504 SPY sessions. The first 253 observations supply the 252-session rank and a completed signal. The account starts at the next open on 8 Dec 2025 and ends 7 Dec 2026. The later slice starts 9 Jun 2026.
- **Weekly** uses completed weeks labelled by their first session. Exclude the unfinished 7 Dec 2026 candle. Start after 53 weekly observations. The 471 weekly bars run from the week of 27 Nov 2017 through the week of 30 Nov 2026. The later slice starts 3 Jan 2023. This is a different specification. The trend, EMA pair and annual rank use 40, 4/10 and 52 weeks. Keep 20 observations for the band and 14 for ATR. A four-observation two-sigma band could never be crossed by the latest observation. Stops are simulated from weekly lows and drawdown is measured at weekly closes.
- **Timing** uses the preceding close for decisions, the next open for fills, whole shares, $50,000 starting capital, no borrowing and no interest. Stops execute at the stop or worse opening price, with costs. The last mark includes open holdings. The later slice carries positions and cash forward from the earlier slice. Returns are cumulative. Drawdown includes starting capital. Sharpe uses sample volatility and zero cash yield, annualised by 252 or 52.
- **Active rules** share the Python rank, long trend, EMA exit, risk sizing and three-ATR stop unless the rule states otherwise. All variants use memory off except Dip recovery. That version consults only raw trades closed before each signal date. The archived universe has 60 tickers. Each joins once eligible, so short histories such as SKHY cannot supply a one-year rank. A rebalance only occurs outside a five percentage point band. Cash from trimming the core is reserved until the next bar.
- **Allocation models** rebalance at the first available open of each month or on a trend switch for SPY trend and Growth breakout. The seven-ETF basket is SPY, QQQ, IWM, EFA, IEF, TLT and GLD. Unfilled allocations remain cash. The three named risk variants are research definitions in [compare.cjs](compare.cjs).
- **Costs** are charged on every fill. The doubled-cost scenario reruns the whole simulation. Whole-share rounding and cash constraints can change which trades are taken. Its return can sometimes be higher.
- **Scope** is long-only stocks and ETFs. The five intraday sessions in this archive do not cover even the older bot's 200-bar 15-minute warm-up. There are no option chains, borrow costs, full intraday history or order book data here.

No configuration is auto-promoted. Review all models, subperiods, drawdowns and stressed costs before choosing a candidate for a new prospective paper trial.

## Daily rule comparison

The daily runner now gives exits priority and blocks buying a symbol again on its New York sale date. Signal Lab applies both restrictions to active entries. Simulated opening prices approximate actual orders placed after the auction. Reconciliation delays, live memory lessons, rounding of broker stops and unconfirmed orders can still cause differences.

Run `python study.py` for the [frozen archive comparison](archive.csv). The original row reproduces the pre-change rules at 0b448fe, including same-session re-entry. All other rows include both fixes. Each row uses a separate raw replay to build memory, then applies only outcomes closed before each signal. All start with $50,000. Costs are basis points per fill. No local ledger, credentials or orders are required. Use the checked-in config for reproduction.

### Extended daily test

[Full results with calendar years](extended.csv) cover 4,024 sessions from January 2010 through December 2025. Each row below assumes five basis points per fill. Annualized growth uses 252 sessions per year. Sharpe assumes zero cash yield. Maximum drawdown includes initial equity and uses daily close marks.

| Rules | Annualized | Max drawdown | Sharpe |
|---|---:|---:|---:|
| Original | 12.90% | -26.22% | 0.942 |
| Revised defaults | 12.08% | -25.35% | 0.910 |
| Skip latest 21 sessions | 11.49% | -27.13% | 0.870 |
| Stop and correlation budgets | 10.88% | -22.87% | 0.945 |
| Adaptive allocation | 8.89% | -17.16% | 0.854 |
| Trailing exit | 12.17% | -23.51% | 0.947 |
| Drawdown pause | 10.52% | -26.49% | 0.833 |
| Combined except pause | 8.54% | -13.26% | 0.926 |

The original had the highest return. The revised rules eliminate contradictory orders. The trailing variant's modest advantage over the revised defaults reversed at double costs. The adaptive and combined variants sacrificed substantial return for smaller drawdowns. None of the optional overlays is enabled by default.

For the extended study, save each configured ticker's Yahoo Finance chart response as `data/charts/SYMBOL.json` from `https://query1.finance.yahoo.com/v8/finance/chart/SYMBOL?range=20y&interval=1d` and run `python study.py --charts data/charts`. The study multiplies daily OHLC by adjusted close divided by close, warms up using 2008–09 and excludes dates after 2025. SKHY had no observations in that period. Other late listings join after warm-up. The fixed modern universe and surviving companies introduce selection and survivorship bias, particularly before 2016. Vendor revisions and rolling history can change results. Raw vendor files are excluded from Git. The original archive uses different prices and overlaps the extended study in December 2025.

Run `python research/walk_forward.py` to reproduce [annual rolling selections](folds.csv). For each fee level, select the revised variant with the highest compounded return over the preceding five years and report its next calendar year. This compares continuously running shadow portfolios using rounded calendar returns. It does not model liquidating one portfolio to start another. No selections change the bot. The sample has been examined repeatedly and is exploratory.

### Optional daily settings

- `rank_skip = 21` compares the close 21 sessions ago with the close 252 sessions ago.
- `stop_budget_pct = 3` caps estimated active loss from current marks to stored stops at 3% of total equity on entry. Gaps, missing protection and slippage can exceed the estimate. The core has no stop.
- `cluster_pct = 25` limits each new buy plus positively correlated active holdings to 25% of active capital. It uses 60 completed daily returns and a 0.80 threshold. Incomplete history counts as correlated. This is a pairwise check, not sector or underlying ETF attribution. Core exposure is included in account equity and drawdown but excluded from active clusters.
- `dynamic_budget = true` scales the standard core and active targets to 40/35 below the 50-day mean, 25/25 below the long mean, or 15/10 above 40% annualized 20-day volatility (highest priority, including equality). Core rebalancing retains the five-point band. Active reductions limit new buys without forcing liquidation.
- `pause_drawdown_pct = 12` pauses new active buys at a 12% decline from the highest observed account value at sizing time until recovery. Core rebalancing and exits continue. The paper high-water mark persists in daily state and is sensitive to deposits and withdrawals.
- `trail_atr = 3` tracks the highest completed close minus three contemporaneous ATRs since entry. A close at or below the prior threshold triggers a next-session exit. This is a software check alongside the original broker stop. It requires the daily process to run.

The defaults preserve the existing daily capital split. No automatic strategy selection or machine learning is used.

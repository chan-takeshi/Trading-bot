# Four-way paper comparison

Run these commands from the project root after installing the bot dependencies. The website and the existing scheduled command are unchanged.

## Local daily comparison

```sh
python bot.py --paper-compare
```

Run once after 4:10 p.m. New York time each trading day. The first run captures the latest completed close as the signal date. Four independent virtual accounts start in cash with $50,000 each. The first possible simulated fills occur at the next open and appear after that session closes. To change the starting balance, pass the same positive `--equity` on every invocation. This process exits after one update. It never reads Alpaca credentials or sends orders.

The update downloads completed daily bars for the watchlist, appends unseen sessions and rebuilds the four accounts from their common starting point. It keeps the original observations and rescales incoming adjusted bars to the previous saved close to avoid artificial split or dividend gaps. Balances are in simulated dollars. Share counts on this price scale can differ from a broker's current share counts. The raw memory pass for each model uses only that model's prior closed outcomes. Each strategy has independent cash, holdings and transaction costs. Repeating a session does not duplicate fills. Missed sessions are simulated from the available history. A stale, incomplete or nonoverlapping feed stops the update. Check the feed and retry.

Open `data/paper_lab/comparison/summary.csv` for the side-by-side balances, returns, drawdowns, current SPY weights and active position counts. Per-model daily CSVs show cash, equity and SPY holdings. Trade CSVs cover the active positions. The authoritative state.json stores the common price history and independent books, including open stops. Back up the entire folder. To start a different comparison, move the folder to a safe location when the command is stopped. Do not commit local data or keys.

## Optional separate Alpaca paper accounts

The local comparison above needs no accounts. For actual Alpaca paper fills, use a dedicated, initially empty **paper** account for each named strategy. Do not share a paper account with the ordinary bot. Set the following variables in the local ignored .env file, using the keys for each separate account.

| Strategy | API key variable | Secret variable |
|---|---|---|
| original | ALPACA_ORIGINAL_API_KEY | ALPACA_ORIGINAL_SECRET_KEY |
| N24 | ALPACA_N24_API_KEY | ALPACA_N24_SECRET_KEY |
| N29 | ALPACA_N29_API_KEY | ALPACA_N29_SECRET_KEY |
| A200 | ALPACA_A200_API_KEY | ALPACA_A200_SECRET_KEY |

Preview one account with `python bot.py --paper-account N24 --dry-run`. Replace N24 with another name to preview it. Without `--dry-run`, the following are **order-enabled paper commands**. Use one scheduled task per account at the same daily time, approximately two minutes after the US open. Match initial account balances across accounts for comparison. The account's actual paper equity determines sizing.

```sh
python bot.py --paper-account original
python bot.py --paper-account N24
python bot.py --paper-account N29
python bot.py --paper-account A200
```

The first order-enabled run binds the broker account ID locally. Separate processes use independent locks, state, ledgers and lessons in `data/paper_lab/<name>/`. Preserve those folders and `data/paper_lab/accounts.json` together. The runner rejects missing credentials, keys shared with the usual bot, and account IDs already bound to another named strategy. Never use these accounts for manual trading. A broker fill can differ from a simulated next-open price and stops can gap. All broker runs retain the protective same-session re-entry and conflicting-signal guards, including original. The local original comparison retains historical behavior to reproduce the 12.895% benchmark.

## Rules and research

All four target 50% SPY, using the existing five-percentage-point rebalance band. Weight can drift. The remaining 50% funds active positions, excluding SPY. Position sizing targets 1% of active equity per initial stop, capped at 20% of active equity per name and available cash. Each strategy ranks by 252-session return, admits the strongest half and requires price above SMA200. Memory uses a 20-day loss cooldown and a four-loss pattern threshold. Named profiles fix these settings independently of other research toggles.

| Book | Entry after a completed session | Initial stop | Trend exit |
|---|---|---|---|
| original | Recover above the lower 20-day, two-sigma Bollinger band | 3 ATR | Bearish 20/50 EMA cross or close below SMA200 |
| N24 | RSI(2) rises from below 20 to 20 or higher | 2 ATR | Close below SMA200 |
| N29 | RSI(2) rises from below 25 to 25 or higher | 4 ATR | Close below SMA200 |
| A200 | Positive 126-session return on the first completed session of the month | 3 ATR | Close below SMA200 |

RSI smooths gains and losses with alpha 0.5. ATR uses 14 sessions. A200's monthly signal can first fill on the next session. Its exits are checked daily.

Run `python active_study.py --mix` to replay the frozen repository archive. For the [extended results](active_comparison.csv), use `python active_study.py --charts data/charts --mix` with the [daily chart files](README.md#daily-rule-comparison) through December 2026. The 2010–2025 interval uses earlier warm-up. The 2026 account starts afresh with historical indicators. Costs are 5 and 10 basis points per fill. Annualized growth uses 252 sessions. Use total_pct for the single calendar year. Each research mix divides $50,000 equally between independently sized accounts with no inter-account transfers. The mixes are research comparisons only.

At five basis points, N24 earned 14.59% annualized versus 12.895% for the original, with maximum drawdowns of 23.47% and 26.22%. N24's drawdown rose to 28.07% at double costs. The three-way mix earned 13.12% with a 23.12% drawdown. It gained 6.15% in 2026 versus 13.51% for original. No alternative improved both measures in 2026. These variants were selected on previously examined data. The fixed watchlist, survivorship bias, integer rounding, adjusted prices and simplified fills limit inference. Changes in fees can alter cash, subsequent orders and memory.

The portfolio split tests draw on [Ghayur, Heaney and Platt on portfolio and signal blending](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2895101). The fee comparison follows the concern about turnover in [Novy-Marx and Velikov](https://www.nber.org/papers/w20721). These sources do not validate the particular thresholds used here.

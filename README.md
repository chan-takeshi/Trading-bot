# QuantHangar

[Open the research dashboard](https://quanthangar.duckdns.org/) · [Strategy](#strategy) · [Setup](#getting-started)

QuantHangar combines the [Signal Lab research dashboard](https://quanthangar.duckdns.org/), an Alpaca paper bot and the QuantLab fictional market simulator. The website displays historical research and local practice sessions. It has no brokerage credentials or order access.

> **Paper trading only.** This is a learning project. It connects to Alpaca's paper endpoint and has never traded real money. Nothing here is financial advice, and the backtest figures below are not a forecast.

## Contents

- [What it does](#what-it-does)
- [Strategy](#strategy)
- [Backtest results](#backtest-results)
- [What the research found](#what-the-research-found)
- [QuantHangar dashboard](#quanthangar-dashboard)
- [Getting started](#getting-started)
- [Usage](#usage)
- [Configuration](#configuration)
- [Memory system](#memory-system)
- [Project layout](#project-layout)
- [GitHub updates](#github-updates)
- [Reliability features](#reliability-features)
- [Limitations](#limitations)

## What it does

| Feature | Detail |
| --- | --- |
| Daily picks | Ranks the watchlist by 12-month return and only trades the top 50% |
| Entry | Buys a dip that has started to recover, only while the price is above its 200-day average |
| Exit | Sells when the 20-day EMA crosses below the 50-day EMA, or the price closes below the 200-day average |
| Stop-loss | A stop order placed with every buy, 3 × ATR(14) below the entry price |
| Position sizing | 1% of the strategy's capital at risk per trade, capped at 20% per position, never borrows |
| Core holding | 50% of the account held in SPY, rebalanced only when it drifts more than 5% off target |
| Memory | Trade ledger plus plain-English lessons; skips buys that repeat a losing setup |
| Alerts | Discord message whenever the bot trades |
| Backtesting | Built-in replay over up to 10 years of daily prices, with and without the memory |

## Strategy

Each trading day, two minutes after the open, the bot runs once and exits.

1. **Rank.** Every symbol is ranked by its return over the past 252 trading days. Only the strongest half is eligible for new buys, strongest first when cash is short.
2. **Buy the dip in an uptrend.** Exit signals take priority. A symbol sold today cannot be repurchased today. A new buy also requires all three conditions.
   - the close is above the 200-day simple moving average
   - the previous close was below the lower Bollinger Band (20 days, 2 standard deviations)
   - the latest close is back above that band
3. **Size by risk.** Shares are the smallest of: 1% of capital divided by the stop distance, 20% of capital divided by the price, and the cash available.
4. **Protect.** Each buy is sent with a good-till-cancelled stop-loss 3 ATRs below entry.
5. **Ride the trend.** A position is sold when the 20-day EMA crosses below the 50-day EMA, or the close falls below the 200-day average.

The core SPY holding is separate: no stop, no trend exit, simply held.

An earlier 15-minute mean-reversion mode (`mode = "intraday"`) is kept in the code for reference. It is not the live mode because it lost money in testing.

## Daily strategy update

Run `python bot.py --paper-compare` for four local paper portfolios with a 50% SPY target. See the [comparison guide](research/paper_lab.md) for independent Alpaca paper accounts, rules and backtests.

The paper runner remembers the New York date of confirmed sales across restarts. The Python and Signal Lab simulations block same-session repurchases and give exits precedence. Paper fills now record signal-time rank, ATR percentage, active budget, entry slippage against the pre-order reference and holding days in the local ledger when available. Existing state files remain usable.

Run `python study.py` to compare the previous rules with the new defaults and optional settings offline. The [2010–2025 study](research/README.md#daily-rule-comparison) found lower annualized returns and slightly smaller drawdowns for the revised defaults. The ranking, risk, allocation and trailing experiments are opt-in under `[daily]`. Restart the paper process to pick up changes. Review existing positions and protect local state and ledger files before upgrading.

## Backtest results

The [comparison](https://quanthangar.duckdns.org/#backtests) runs 26 long-only configurations and two benchmarks at 0.05% and 0.10% cost per fill. Starting value is $50,000. These are cumulative price-based returns from the project's archived bars. The Python test suite compares every daily value of both baseline curves with the dashboard.

| Daily model | Return | Max drawdown | Later period | Double cost |
| --- | ---: | ---: | ---: | ---: |
| Dip recovery | 9.44% | -8.10% | -3.07% | 9.24% |
| Memory off | 9.43% | -8.64% | -3.36% | 9.14% |
| SPY buy & hold | 4.93% | -11.35% | -2.42% | 4.88% |
| Active only | 14.22% | -10.44% | -3.86% | 13.50% |
| No ranking | 2.28% | -8.22% | -3.10% | 3.15% |
| Balanced momentum | 0.64% | -13.02% | -3.71% | 0.37% |

Daily evaluation runs from 8 December 2025 through 7 December 2026. The later slice starts on 9 June 2026. The separate weekly study spans the weeks starting 27 November 2017 to 30 November 2026, with different indicator windows. See the [reproducible methodology](research/README.md) for the calculations and limitations.

Run `python bot.py --same-sample --archive` with the checked-in settings to compare both daily runs on the [frozen inputs](https://github.com/chan-takeshi/Trading-bot/tree/d1899466257eca5e98c344016f6194f23b530183/docs/history). Each memory decision uses only earlier raw outcomes. This command leaves local paper records and lessons alone. The [earlier replay report](https://github.com/chan-takeshi/Trading-bot/blob/d5bd42a4289f6abe27a5d0d0cc4f6d6613bcfa45/README.md) lists $156,999 and $148,697 for a different run. Its exact data and run manifest were not archived with that report. The weekly study cannot reproduce those numbers.

## What the research found

Active only earned the highest daily return, then lost 3.86% in the later slice. SPY led the weekly study at 178.60% with a 32.11% drawdown. The weekly dip model gained 79.83% with an 18.38% drawdown. The results depend on frequency, sample, fills and costs. No model is automatically promoted to paper trading. This snapshot does not establish how these models would perform on unseen prices.

## Paper order reconciliation

The daily runner saves the intended client order ID before submitting an entry. It records actual amounts, average execution prices and times only after terminal broker reports. A missing position by itself cannot settle a trade. Partial, missing and ambiguous records stay pending until the final sale quantities match. This includes manual closes. A pending symbol cannot be re-entered. Check unresolved client IDs against the paper account before changing the local state. Keep the state file with its ledger between runs.

Older paper estimates stay in the ledger for reference. They are excluded from new loss counts. Before enabling memory on an existing account, compare the confirmed sample with the original ledger on a copy. The archived study is independent of either paper sample.

## QuantHangar dashboard

- [Overview](https://quanthangar.duckdns.org/#overview) plots portfolio value against a benchmark. Select a model and inspect points with a pointer, touch or the keyboard.
- [Backtests](https://quanthangar.duckdns.org/#backtests) includes cost sensitivity, early and late returns, model details and CSV export.
- [Watchlist](https://quanthangar.duckdns.org/#watchlist) covers 60 instruments. Pin favourites, inspect candles and browse news with saved coverage when live news is unavailable.
- [QuantLab](https://quanthangar.duckdns.org/#simulator) includes guided practice, portfolio and dealer sessions, account saves and decision replay. Sign in with Google before starting either desk, practice or a challenge.
- [Guide](https://quanthangar.duckdns.org/#strategy) explains the rules, setup, earlier allocation study and limitations.

[GitHub Pages](https://chan-takeshi.github.io/Trading-bot/) serves the homepage and [the public QuantLab tour](https://chan-takeshi.github.io/Trading-bot/#simulator). The [dashboard](https://quanthangar.duckdns.org/#overview), backtests, strategy, watchlist and setup guide require Google sign-in on the hosted application. Old Pages links redirect there. The QuantHangar wordmark always returns to the public homepage. Public research snapshots and repository files remain public. [Signal Lab](https://chan-takeshi.github.io/Trading-bot/#research) compares daily strategy equity and SPY with an optional drawdown view. Drag the date slider or use its arrow keys to inspect each observation.

[Google sign-in](https://quanthangar.duckdns.org/#signin) and account services run separately on Google Cloud. Publishing Pages does not deploy the signed-in app. The public tour has no session controls or trading engine.

For the standalone version, serve the checkout with `python -m http.server 8000` and open `http://localhost:8000/docs/`. Run `node research/compare.cjs` to rebuild results and `node research/compare.cjs --check` to verify them. Use Node 24 and Python 3.12 to reproduce CI. Install the tested Python packages with `python -m pip install -r requirements.txt -c constraints-ci.txt`. Run `python -m unittest discover -s tests` and `node --test tests/*.test.cjs`. The scheduled compatibility run installs fresh releases separately.

```sh
python -m unittest discover -s tests -v
node --test tests/*.test.cjs
```

## Getting started

**Updating a working bot?** Stop the scheduled task and back up `daily_state.json`, `data/` and any logs you want to keep outside the checkout before pulling. Git no longer tracks runtime files and can remove an unchanged old copy on update. Restore your own state and reconcile holdings and pending orders against the paper account before restarting. A fresh checkout starts with empty state. An unreadable or malformed state file now stops the daily pass.

### Requirements

- Python 3.11 or newer
- A free [Alpaca paper trading account](https://app.alpaca.markets/signup)
- Optional: a Discord webhook for trade alerts

### Install

```bash
git clone https://github.com/chan-takeshi/Trading-bot.git
cd Trading-bot
python -m venv .venv
.venv\Scripts\activate        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

### Add your keys

Create a file named `.env` in the project folder. It is listed in `.gitignore` and must never be committed.

```ini
ALPACA_API_KEY=your-paper-key
ALPACA_SECRET_KEY=your-paper-secret

# Optional: Discord alerts
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
DISCORD_USER_ID=your-numeric-user-id
```

Use **paper** keys. The bot only connects to the paper endpoint.

## Usage

| Command | What it does |
| --- | --- |
| `python bot.py --dry-run` | Shows what the bot would do today without placing orders |
| `python bot.py` | Waits for the open, trades once, then exits |
| `python bot.py --once` | Runs one check immediately and exits |
| `python bot.py --backtest` | Replays the strategy over history (`--history 10y`, `--equity 50000`) |
| `python bot.py --replay-raw` | Baseline replay that ignores memory; writes real outcomes to the ledger |
| `python bot.py --replay-memory` | Replay with the local ledger and lessons, compared with the baseline |
| `python bot.py --same-sample --archive` | Rebuild memory from the raw run using the frozen daily study data. Omit --archive for downloaded data |
| `python bot.py --memory-reset` | Empties the ledger and the lessons file |
| `python bot.py --test-discord` | Sends a test alert |
| `python bot.py --backscan` | Lists every setup in the fetched history (intraday mode) |

Start with `--dry-run`.

### Running it every day (Windows)

Create a Task Scheduler task that runs `.venv\Scripts\python.exe bot.py` in the project folder on weekdays, shortly before the US market opens. The bot waits for the open itself, trades, and exits. A lock file stops two copies running at once.

## Configuration

All settings live in [`config.toml`](config.toml) and apply the next time the bot starts.

| Setting | Default | Meaning |
| --- | --- | --- |
| `strategy.mode` | `"daily"` | `"daily"` or the older `"intraday"` mode |
| `daily.symbols` | 60 symbols | Watchlist: 30 ETFs, 29 large US stocks, SKHY |
| `daily.rank_lookback` | `252` | Days of return used for the ranking |
| `daily.rank_top_pct` | `50.0` | Share of the list eligible to buy; `100` turns ranking off |
| `daily.trend_sma` | `200` | Uptrend filter |
| `daily.fast_ema` / `slow_ema` | `20` / `50` | Trend-exit crossover |
| `daily.stop_atr_multiple` | `3.0` | Stop-loss distance in ATRs |
| `daily.risk_per_trade_pct` | `1.0` | Capital lost if the stop is hit |
| `daily.max_position_pct` | `20.0` | Cap on any one position |
| `daily.core_symbol` / `core_pct` | `"SPY"` / `50.0` | Core holding; `0` turns it off |
| `memory.enabled` | `true` | Use the memory before each buy |
| `memory.cooldown_days` | `20` | Wait after a losing trade in a symbol |
| `memory.min_losses` | `4` | Losses on a symbol + setup before it is skipped |

## Memory system

The bot keeps two files in `data/`:

- **`ledger.csv`** records strategy entries, exits and skips. Replay prices are simulated. Paper entries use reference prices, and a missing position can produce an estimated stop exit. Reconcile against broker fills before interpreting realised results.
  `timestamp,symbol,action,price,quantity,reason,mode,outcome,pnl`
- **`learnings.md`** holds plain-English lessons derived from the ledger.

Before each buy the bot checks both and applies two rules:

1. **Cool-off.** After a losing trade, no new buy in that symbol for 20 days.
2. **Losing setup.** Skip a symbol + setup with at least 4 losses, more losses than wins, and a net loss. A setup is the trend state (fast EMA above or below slow EMA) plus how far the price sits above its 200-day average (under 3%, 3–10%, over 10%).

Exits are never blocked. A warning lifts when new closed outcomes improve the record and the lessons are regenerated.

Design rules:

- **Separate sources.** The filter draws on raw simulations and paper records, including estimated exits. Memory-filtered replay rows are excluded.
- **No look-ahead.** In the memory replay, each decision uses only trades that had already closed on that date.
- **Honest baseline.** `--replay-raw` always ignores the memory, so the two runs can be compared.

Example lesson:

> **QQQ: dip recovery while the fast EMA is above the slow EMA and the price is 3-10% above its long average.** This setup lost 6 of 6 times on QQQ ($-806 in total; most recent loss 2026-07-30). Skip it on QQQ until the record improves.

## Project layout

```
bot.py                 Main program: data, signals, sizing, orders, backtests, CLI
adaptive_filter.py     Memory rules: setup keys, cool-off, losing-setup check, lessons
memory.py              Reads and writes data/ledger.csv and data/learnings.md
replay.py              Raw and memory replays and their comparison
config.toml            Live settings
config_original.toml   Settings of the original intraday bot
requirements.txt       Python dependencies
data/                  ledger.csv and learnings.md
```

## GitHub updates

For each prompt that changes project files, the coding assistant reviews the changes, commits them to the appropriate branch (normally `main`), and verifies the commit on GitHub. GitHub Actions tests the Python bot, the archived study, the simulator and browser interactions at five widths. A Pages deployment from main publishes the dashboard. The reply includes the commit link or identifies changes still waiting to sync. See the [project instructions](AGENTS.md).

## Reliability features

- **Order tracking.** Signal IDs and saved dates help avoid repeating entries. Reconcile uncertain fills before restarting.
- **Single instance.** Paper runs, including one-off checks, and memory updates share a lock. The daily state, ledger and lessons are each replaced atomically. The three files and broker actions are separate operations.
- **Connection retries** at startup, and crash details written to `bot.log`.
- **Keeps the PC awake** while waiting for the open.
- **Stops live at the broker.** Stop-losses are good-till-cancelled orders, so they work when the bot is not running.

## Limitations

- Results come from backtests on free daily data. The bot has only a short record of live paper trading.
- Returns come mostly from market exposure, not from stock-picking skill.
- In this archive SKHY lacks the 201 bars required for signals and 253 for the configured rank.
- The Windows keep-awake feature is platform-specific. On other systems, schedule the daily pass with your own task runner.
- Paper fills are more forgiving than real markets.

## Built with

Python · [alpaca-py](https://github.com/alpacahq/alpaca-py) · [yfinance](https://github.com/ranaroussi/yfinance) · pandas · python-dotenv

Developed with assistance from Claude Code and Codex.

### Interactive decision replay

After closing a QuantLab session, select either desk on the scorecard and open **Decision replay**. Choose an executed trade, client fill or hedge. Skip it or keep 25%, 50%, 75% or 100% of the shares. Scrub through market updates to compare recorded and replayed P&L. The shaded band marks the original drawdown and the vertical dashed line marks the selected fill.

This exercise uses the full session recording. A synced performance summary alone cannot reconstruct the market. On the Google host, select Replay beside a recorded session in either performance dashboard. Up to 100 recordings per desk are retained. Sessions with no fills or recordings above 920 KB keep their summary only. Execution prices remain fixed, costs scale with shares and later portfolio orders respect cash and holdings. Dealer fills and hedges stay fixed even if the resulting inventory changes direction. The official book and rankings are unchanged.

### Personal performance and trading coach

Signed-in members can open [buy-side performance](https://quanthangar.duckdns.org/#performance/buy) or [sell-side performance](https://quanthangar.duckdns.org/#performance/sell) from the dashboard or QuantLab. Select a point or session to review the evidence and a replay exercise. The hosted build uses the existing private journal and runs the coaching rules in the browser without sending results to a model.

Each desk shows up to 100 recent synced results. P&L sums independent simulations. Fill rate divides recorded fills by recorded quotes, excluding incomplete pairs. Comparisons match the desk, seed, version, difficulty and elapsed time. Run `node --test tests/coach.test.cjs` to check these rules.

### Personal trading journal

On either performance dashboard, choose Trading journal or open Journal entry under a chart point. Add a private mistake tag, reflection and next action to a synced session. Editing or deleting that entry leaves the score and replay untouched. Notes use the existing workspace storage and are restricted to the account and desk that own the run.

The journal uses the dashboard filters. With at least four sessions it compares two equal groups of up to five sessions each, newest first. Patterns need two occurrences. Tag counts use reviewed sessions, quote counts require valid activity data and repeat comparisons match the market, duration, version, desk and difficulty. Open a pattern to review its matching sessions and available replays.

### Journal-based practice

Each recurring pattern has its own repeat rate on both desks. The coach compares the latest two to five eligible sessions with an equally sized preceding group, using up to ten results in the selected filter. With fewer than four results it shows a baseline prompt. The strip reads oldest to newest and can include one extra older result when the count is odd. Only explicitly tagged sessions count for tag trends. A change in reporting or market conditions can affect the rate. The tracker measures recurrence across sessions and cannot establish that practice caused a change. It recomputes from the signed-in account’s saved data without storing extra personal information.

The coach considers patterns seen in the ten newest filtered sessions. Rising repeat rates come first, followed by steady nonzero rates, patterns still building a baseline, falling nonzero rates and finally patterns with no recent repeats in their latest comparison group. Within each tier the coach weights hits from 10 down to 1 by recency. The dashboard and desk show the same coaching instructions. The drill keeps its original difficulty and market for comparison. Select a pattern in the journal to override the suggestion. Start a drill to open the latest matching scenario and difficulty on the relevant desk. This creates a standard scored simulation and leaves the source run intact. Finish at the same elapsed time for a comparable result. The coach uses saved tags and desk statistics. Free-text reflections stay out of the launch request.

### Public research and trade walkthrough

The public [Signal Lab chart](https://chan-takeshi.github.io/Trading-bot/#research) compares the daily strategy with SPY. Use **Memory on** and **Memory off** to compare the full-period return, maximum drawdown and later-period return. The slider changes the selected daily values. **End of study** returns to the last date. The earlier 2017–2026 replay is a separate snapshot from both the daily chart and the weekly model.

Run `node research/compare.cjs` to regenerate the full comparison, compact homepage data and watchlist prices together. The `--check` command verifies all three against the archived bars.

Follow one trade uses document scrolling to advance and rewind the three steps. The board stays visible while there is room for it below the header. Buttons and arrow keys let readers jump between steps. Reduced-motion and short screens show the whole sequence.

### My account and sign-in

My account summarises up to 100 synced simulator sessions per desk across all difficulty levels. Total P&L sums separate sessions. Each card uses the same default journal recommendations as its performance page. A partial loading failure leaves the other desk and navigation available.

Use https://quanthangar.duckdns.org for all account and simulator routes. Register https://quanthangar.duckdns.org/auth/google/callback on the existing Google web client before switching PUBLIC_ORIGIN to https://quanthangar.duckdns.org. Google authentication starts on the same host as the callback. A fresh login is needed when moving between domains. Never copy session cookies across hosts. Restart sign-in after ten minutes.

The public [QuantLab tour](https://quanthangar.duckdns.org/tour/index.html) uses an explicit list of static assets. The trading engine and performance records still require a signed-in account. The legacy hostname redirects to the main site. Stale OAuth callbacks restart at sign-in without forwarding the old code. See deploy/Caddyfile and deploy/origin.conf for the server settings.

### Updating the Google-hosted interface

The existing Google host serves a bundled worker. Build a candidate from the current server file with
`python3 deploy/hosted.py /path/to/current/worker.mjs /path/to/staged/worker.mjs`.
Use a new output path. The script imports the public page and chart data from this checkout, retains the server’s Google login, sign-out, private workspace and session synchronization, and updates the hosted account routes for optional learning preferences. Keep the deploy directory together, including the desk template, signup scripts and personalise.js. Keep both the bundle and its backup outside the public repository.

Before installation, run `node --check /path/to/staged/worker.mjs` and `node deploy/check-learning.mjs /path/to/staged/worker.mjs`. The second command tests the candidate with an in-memory SQLite database. Install `deploy/0007_learning.sql` and `deploy/0008_workspace.sql` once each in the Google server’s existing drizzle migration directory before starting the upgraded worker. The second migration adds a nullable replay column and private account storage. Save and Load share one resume slot across devices. Loading an existing account-scoped browser save can migrate it when this slot is empty. Difficulty, speed, practice goal and the recent ticker cache sync separately. Unscoped browser headlines are never imported.

For a UI-only rollout on the original account API, append `--preview-only` to the build command. In that mode no migration is needed, registration sends an empty object and suggestions are temporary. Run the learning API tests only for the full deployment.

With the learning API installed, learning preferences are optional and editable under My account. The dashboard highlights an activity based on the chosen goal. QuantLab suggests a walkthrough or desk exercise, with a separate prompt inside each desk. Neither choice changes risk, orders, difficulty or scoring. Skipping both restores the standard layout. The server validates the submitted options against fixed lists and uses the session identity for ownership. Selecting Skip and saving clears that answer.

On the Google host keep the service state directory private (0700), database and sidecar files owner-only (0600), and the service umask at 0077. The server entry point and migration files should be root-owned with mode 0644, and the migration directory root-owned with mode 0755. Verify a private SQLite backup before a migration.

Keep a private rollback copy, replace the worker atomically, restart the existing service and verify the homepage, account status, signed-out asset restrictions and tour links. If verification fails, restore the backup and restart the service. Pages deploys separately.

### Watchlist research

The Research section links to Apple, Microsoft and Johnson & Johnson. Each profile includes the archived December 2026 PitchDesk thesis, prior-period comparison, segment revenue, filing links and a one-year P/E sensitivity calculator. The reference quotes and trailing EPS are from 21 December 2026. Changing a scenario has no effect on trading or stored settings.

Every watchlist symbol has a QuantHangar research note. The 30 equity profiles cover business drivers and risks. The remaining 30 profiles explain fund or trust exposure, what to monitor and how the investment could behave differently from its underlying market. All instruments except SPY itself compare closing prices with SPY over the most recent 253 available daily observations through 7 December 2026, or the shorter available history. Drawdown is measured from the highest closing price reached so far in that window. These are archived price comparisons without distributions or trading costs.

Only symbols already configured in `docs/instruments.js` belong in `docs/company-data.js`. Run `node --test tests/company.test.cjs` to check membership, price comparisons and that reported revenue components add up. No credentials, private study workspace or external data service are needed.

### QuantLab charts

Both desks use the same simulated mid-price series. The opening mark is followed by one observation per simulated second. Each candle starts at the previous close. Its high and low include both boundaries. A partial candle updates as the clock advances. The orange line is a simple average of five closes, including the developing candle when present.

Select 5, 15, 30 or 60 seconds per candle. Hover to inspect, tap to pin, use the slider or arrow keys to move through history and choose Latest to follow the clock again. Chart settings do not change orders or the market. The note below each chart follows the selected symbol. Alphabet is available only in the simulator.

Run `node --test tests/candles.test.cjs tests/company.test.cjs` to verify the aggregation and watchlist coverage.

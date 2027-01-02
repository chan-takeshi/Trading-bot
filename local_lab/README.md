# Signal Lab for your PC

Extract the ZIP to a writable folder. Open **Signal Lab.html** in Edge, Chrome or Firefox. The app works offline and never connects to a broker. Keep the HTML file in one location and use the same browser profile. If local files are blocked, run `py -m http.server 8090 --bind 127.0.0.1` from the extracted folder and open http://127.0.0.1:8090/Signal%20Lab.html.

## First backtest

1. Start with **Dip recovery**. This is the daily bot's research model with the SPY core and memory enabled. **Memory off** runs its control. The app shares QuantHangar's Signal Lab comparison engine. It does not run the broker, import account history or read your personal trade memory.
2. Choose daily or weekly, a date range, starting USD and cost per fill. Five basis points means 0.05% on each buy or sale. Click **Run backtest** to apply the inputs. Only explicit runs enter Run history. The chart initially shows the default run.
3. Use **Compare strategies** to compare all 26 configurations and two benchmarks under the same assumptions. Review drawdown, holdings and the trade log. Export results saves a CSV. Multiple fills on one day repeat the closing equity, so use one equity value per date.

The bundled snapshot has 60 symbols. Daily uses 253 warm-up sessions. Weekly uses 53 warm-up weeks and excludes the final incomplete week. Weekly dates refer to the first session of each week. The daily memory and control curves are tested against the Python bot on the archive. Other variants and weekly settings are research models. Editing config.toml changes the updater's symbols and history only. The app is a snapshot of the strategy code at build time.

## Refresh market data

The ZIP includes a daily market.csv snapshot. For newer prices, install Python 3.11 or newer with the Windows py launcher and run **Refresh.cmd**. The first run creates a private .lab-env folder and installs yfinance, pandas and tzdata from PyPI. It downloads adjusted daily Yahoo Finance bars for the watchlist in config.toml. Today's session is excluded until 4:10 pm New York time. Check the reported last date before using the file. If a download fails, the old CSV stays in place. On other systems install the same packages in a virtual environment and run `python refresh.py`.

Choose **Market data → Load daily CSV** and select market.csv. You can also use your own UTF-8 file with the following header.

    date,symbol,open,high,low,close,volume

Use YYYY-MM-DD, uppercase tickers, decimal points and no thousands separators. Include at least 254 completed SPY sessions. Each symbol must match SPY from its first bar onward. The app checks alignment but cannot detect sessions missing for every symbol. Check for gaps, split adjustments and incomplete bars before use. A different universe changes the rankings. Some rotation strategies require additional ETFs. Refreshes can differ from the archive due to adjustments and different history lengths.

## Forward test

1. Load a current CSV, select **Forward test**, configure the strategy and click **Start forward test**. This locks the strategy and starting cash on today's New York date. The portfolio starts flat. Earlier bars warm up the signals. Only later sessions count.
2. After the next market close, run **Refresh.cmd**, then select **Update from CSV** and choose the refreshed market.csv. Repeat after each close or catch up with a full overlapping download. There is no background polling. Keep the same provider and symbols. If the provider revises historical prices, verify the adjustment before accepting. New bars are scaled to the saved closing price basis, preserving past fills. Simulated prices and quantities may then differ from current quotes and broker share counts.
3. Click **Save session file** after each update. Browser storage may be limited, cleared or unavailable for local files. Use **Market data → Restore saved forward test** to load the JSON backup if no session is active. Save a backup before ending a session. You can keep separate experiments in separate files.

The simulation uses previous closes for signals and next opens for fills. It uses whole shares, no leverage, modeled stops and closing equity. It does not model intraday sequencing, taxes, interest, liquidity constraints or separate dividends. Sharpe uses a zero cash rate and 252 daily or 52 weekly observations per year. The older 15-minute mode is outside this lab. Comparing many strategies on the same history can overstate future performance.

## Build from the repository

Run `python local_lab/build.py` in the repository root. Open `dist/Signal Lab.html`. The builder uses the Python standard library and embeds the repo's research engine and price archive. Run `python local_lab/refresh.py` with the optional dependencies above to create local_lab/market.csv. Downloaded data and browser sessions stay local.

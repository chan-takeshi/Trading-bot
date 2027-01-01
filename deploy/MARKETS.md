# Watchlist refresh

The authenticated website reads end-of-day prices and issuer disclosures from a separate cache. It never writes to the trading ledger, simulation engine or historical research inputs. The static site links visitors to the hosted watchlist.

The systemd timer runs at 18:15 and 21:15 New York time each weekday. The second run catches delayed vendor bars. The publisher checks the provider symbol, currency, interval, price bounds and date, and rejects incomplete sessions before 18:00 New York time. It uses Yahoo Finance chart data and SEC EDGAR company facts. The SK hynix profile links to the latest 6-K or 20-F disclosure. Quarterly figures use quarter-only durations and prior comparisons from the same filing. Missing financial items are omitted. Financial disclosures can lag trading dates. The archived PitchDesk scenarios remain dated historical examples.

Provision the dedicated non-login service user with `systemd-sysusers ./deploy/qhmarkets.conf`. Install market_refresh.py and market_symbols.json in /opt/signaldesk/markets, owned by root. Install the two quanthangar-markets units in /etc/systemd/system. The service creates /var/lib/quanthangar-markets. Run systemctl daemon-reload, systemctl enable --now quanthangar-markets.timer and systemctl start quanthangar-markets.service. Check journalctl -u quanthangar-markets.service and systemctl list-timers quanthangar-markets.timer. Run CHECK_MARKETS=1 node deploy/check-learning.mjs path/to/staged-worker.mjs to verify the complete cache with isolated accounts.

Results are delayed. Missing provider data leaves the prior cached date visible. Opening a profile loads the newest cached snapshot. News is ranked at page load and rechecked while the page is visible. The source limit is two stories per domain. The host relies on provider availability and has no guaranteed real-time feed.

## Financials and alerts

Up to five annual periods come from SEC company facts in USD and USD per share. Annual comparisons prefer later restatements. Valuations use the latest annual diluted EPS, without forecasts or subsequent split adjustments. Funds and issuers without comparable annual facts are omitted. The calendar takes the previous year's Form 8-K item 2.02 filing date plus 364 days and shows a seven-day range on each side. These are estimates only. A new results filing supersedes the window.

Alerts use the authenticated workspace store, with one editable rule per account and symbol. The watchlist and instrument pages evaluate the latest cached values on opening. There are no background emails or device notifications. A delayed price over four days old cannot trigger a price rule. No market process has access to account records.

"""Four independent daily strategy books. Local comparisons never contact a broker."""
from dataclasses import replace
import json
import os

import pandas as pd
import adaptive_filter
import bot
import memory
import replay

MODELS = {"original": 3, "N24": 2, "N29": 4, "A200": 3}


def profile(base, name):
    if base.mode != "daily" or base.core_symbol != "SPY" or base.core_pct != 50:
        raise ValueError("Comparison requires daily mode with a 50% SPY core")
    return replace(base, daily_model=name, daily_stop_atr=MODELS[name],
                   core_band_pct=5, daily_risk_pct=1, daily_max_position_pct=20,
                   rank_lookback=252, rank_skip=0, rank_top_pct=50,
                   trend_sma=200, fast_ema=20, slow_ema=50, atr_period=14,
                   bb_period=20, bb_std=2, memory_enabled=True,
                   memory_min_losses=4, memory_cooldown_days=20, dynamic_budget=False,
                   cluster_pct=0, pause_drawdown_pct=0, stop_budget_pct=0, trail_atr=0)


def simulate(frames, config, capital, start, snapshots=None):
    """Independent raw outcomes and time-filtered memory for each strategy."""
    args = frames, config, capital, start
    original = config.daily_model == "original"
    raw, _ = bot.simulate_daily(*args, original=original)
    mem = adaptive_filter.Memory(replay.ledger_rows(raw, "replay:raw"), [],
                                 config.memory_min_losses, config.memory_cooldown_days)
    return bot.simulate_daily(*args, original=original, snapshots=snapshots,
                              entry_filter=lambda s, day, k: mem.check(s, k, day.strftime(replay.DAY)).allow)


OHLC = ["Open", "High", "Low", "Close"]


def _merge(previous, fresh, anchor):
    """Append completed bars on the original adjusted price scale."""
    prices = fresh[OHLC].astype(float)
    if not prices.index.is_unique or not prices.index.is_monotonic_increasing:
        raise ValueError("Unordered or duplicate daily prices")
    if not ((prices > 0) & (prices < float("inf"))).all().all():
        raise ValueError("Invalid daily prices")
    if previous is None:
        return prices
    if anchor not in prices.index:
        raise ValueError("Missing overlap with saved paper session")
    old = pd.DataFrame(previous, columns=["date", *OHLC]).set_index("date")
    old.index = pd.to_datetime(old.index)
    if old.index[-1] != anchor:
        raise ValueError("Inconsistent paper history")
    scale = old.Close.iloc[-1] / prices.at[anchor, "Close"]
    return pd.concat([old, prices.loc[prices.index > anchor] * scale])


def _store(path, content):
    with memory.atomic_writer(path) as fp:
        json.dump(content, fp, allow_nan=False, separators=(",", ":"))


def advance(base, capital, fresh, path, today):
    """Start flat after the latest close. First simulated fills are at the next open."""
    profile(base, "original")
    symbols = sorted(set(base.daily_symbols) | {"SPY"})
    missing = [s for s in symbols if s not in fresh or fresh[s].empty]
    if missing:
        raise ValueError("No prices for " + ", ".join(missing))
    latest = fresh["SPY"].index[-1]
    if not 0 <= (today - latest).days <= bot.MAX_DAILY_DATA_AGE_DAYS:
        raise ValueError("Stale or future SPY session")
    if len(fresh["SPY"]) < 253:
        raise ValueError("Need at least 253 completed SPY sessions")
    spec = dict(version=1, symbols=symbols, capital=capital, cost_pct=base.slippage_pct)
    saved = json.loads(path.read_text()) if path.exists() else None
    if saved is not None and saved["spec"] != spec:
        raise ValueError("Paper settings changed. Preserve this run before starting a new comparison.")
    anchor = pd.Timestamp(saved["through"]) if saved is not None else None
    if anchor is not None and latest < anchor:
        raise ValueError("Downloaded data predates the saved session")
    frames = {}
    for s in symbols:
        if fresh[s].index[-1] != latest:
            raise ValueError(f"{s} is missing the current session")
        frame = _merge(saved["bars"][s] if saved is not None else None, fresh[s], anchor)
        if anchor is not None:
            new_days = fresh[s].index[fresh[s].index > anchor]
            spy_days = fresh["SPY"].index[fresh["SPY"].index > anchor]
            if not new_days.equals(spy_days):
                raise ValueError(f"{s} is missing a comparison session")
        frames[s] = frame
    if latest == anchor:
        return saved["books"]
    first = saved["signal_day"] if saved is not None else latest.date().isoformat()
    start = pd.Timestamp(first) + pd.Timedelta(days=1)
    books = {}
    for name in MODELS:
        history = []
        trades = []
        if latest >= start:
            trades, _ = simulate(frames, profile(base, name), capital, start, history)
        if saved is not None:
            prior = saved["books"][name]["history"]
            if history[:len(prior)] != prior:
                raise ValueError("Previous paper results changed. No update saved.")
        books[name] = dict(history=history, trades=replay.ledger_rows(trades, "comparison:" + name, name + " entry"),
                           latest=history[-1] if history else dict(equity=capital, cash=capital,
                                                                  positions={}, spy_shares=0, spy_value=0))
    bars = {s: [[day.date().isoformat(), *row] for day, *row in f.itertuples(name=None)]
            for s, f in frames.items()}
    path.parent.mkdir(parents=True, exist_ok=True)
    _store(path, dict(spec=spec, through=latest.date().isoformat(), signal_day=first, bars=bars, books=books))
    return books


def report(books, folder, capital):
    summary = []
    for name, book in books.items():
        last = book["latest"]
        equity = pd.Series([capital] + [x["equity"] for x in book["history"]])
        summary.append(dict(strategy=name, through=last.get("date", "awaiting next session"),
                            balance=last["equity"], cash=last["cash"],
                            return_pct=100*(last["equity"]/capital-1),
                            drawdown_pct=100*(equity/equity.cummax()-1).min(),
                            spy_pct=100*last["spy_value"]/last["equity"], active=len(last["positions"])))
        tables = {f"{name}-trades": pd.DataFrame(book["trades"], columns=memory.HEADER),
                  f"{name}-daily": pd.DataFrame(book["history"],
                                                columns=["date","equity","cash","spy_shares","spy_value"])}
        for title, table in tables.items():
            with memory.atomic_writer(folder / f"{title}.csv", newline="") as fp:
                table.to_csv(fp, index=False)
    table = pd.DataFrame(summary).round(2)
    with memory.atomic_writer(folder / "summary.csv", newline="") as fp:
        table.to_csv(fp, index=False)
    print(table.to_string(index=False))
    print(f"Local simulated fills only. Results in {folder}")


def dedicated(name, root, dry_run):
    """Bind one empty paper account to a named book, independent of the usual bot."""
    prefix = f"ALPACA_{name.upper()}_"
    key = os.getenv(prefix + "API_KEY", "").strip()
    secret = os.getenv(prefix + "SECRET_KEY", "").strip()
    if not key or not secret:
        raise ValueError(f"Set {prefix}API_KEY and {prefix}SECRET_KEY for a dedicated paper account")
    others = ["ALPACA_API_KEY"] + [f"ALPACA_{s.upper()}_API_KEY" for s in MODELS if s != name]
    if any(key == os.getenv(k, "").strip() for k in others):
        raise ValueError("Each strategy needs distinct Alpaca paper credentials")
    broker = bot.Broker(key, secret)
    account_id = broker.client.get_account().id
    if not account_id:
        raise ValueError("Missing Alpaca account identity")
    identity = str(account_id)
    registry = root / "accounts.json"
    root.mkdir(parents=True, exist_ok=True)
    lock = bot.acquire_single_instance_lock(root)
    if lock is None:
        raise RuntimeError("Another account is being registered")
    with lock:
        bindings = json.loads(registry.read_text()) if registry.exists() else {}
        if name in bindings and bindings[name] != identity:
            raise ValueError("Strategy already bound to another account")
        if any(v == identity and k != name for k, v in bindings.items()):
            raise ValueError("Account already bound to another strategy")
        if name not in bindings:
            if any((root / name / filename).exists() for filename in ("daily_state.json", "ledger.csv")):
                raise ValueError("Existing records with no account binding. Reconcile before running.")
            if broker.positions() or broker.client.get_orders():
                raise ValueError("Use a fresh paper account with no positions or open orders")
            if not dry_run:
                bindings[name] = identity
                _store(registry, bindings)
    return broker


def main(args):
    base = bot.load_config(args.config)
    root = bot.BASE_DIR / "data" / "paper_lab"
    name = args.paper_account
    folder = root / (name or "comparison")
    folder.mkdir(parents=True, exist_ok=True)
    lock = bot.acquire_single_instance_lock(folder)
    if lock is None:
        raise RuntimeError("This paper book is already running")
    with lock:
        if args.paper_compare:
            fresh = bot.fetch_daily_bars(base)
            today = pd.Timestamp.now(tz=bot.NY).normalize().tz_localize(None)
            books = advance(base, args.equity, fresh, folder / "state.json", today)
            report(books, folder, args.equity)
            return
        config = profile(base, name)
        bot.load_dotenv(bot.BASE_DIR / ".env")
        broker = dedicated(name, root, args.dry_run)
        print(f"{name} | Alpaca paper | {'preview only' if args.dry_run else 'orders enabled'}")
        # CLI runs one named strategy per process. Never use the default ledger or state.
        previous = bot.STATE_FILE, memory.DATA_DIR, memory.LEDGER, memory.LEARNINGS
        try:
            bot.STATE_FILE = folder / "daily_state.json"
            memory.DATA_DIR = folder
            memory.LEDGER = folder / "ledger.csv"
            memory.LEARNINGS = folder / "learnings.md"
            bot.run_daily(config, broker, args.dry_run, args.equity)
        finally:
            bot.STATE_FILE, memory.DATA_DIR, memory.LEDGER, memory.LEARNINGS = previous

"""Optional daily risk overlays. Inputs are completed prices and current holdings."""
import math
import numpy as np


def allocations(cfg, close):
    """Core and active target fractions. Unused budget stays in cash."""
    core = cfg.core_pct / 100
    if not cfg.dynamic_budget:
        return core, 1 - core
    if close is None or len(close) < max(51, cfg.trend_sma):
        return core, 0.
    vol = close.pct_change(fill_method=None).tail(20).std() * math.sqrt(252)
    if vol >= .40:
        return core * .3, (1 - core) * .2
    if close.iloc[-1] < close.tail(cfg.trend_sma).mean():
        return core * .5, (1 - core) * .5
    if close.iloc[-1] < close.tail(50).mean():
        return core * .8, (1 - core) * .7
    return core, 1 - core


def limit_shares(cfg, symbol, shares, price, stop, equity, sleeve, book, returns, signal_day):
    """Book maps active symbols to (market value, dollars at risk down to stop).
    Reserve same-pass orders too. Missing correlation history counts as correlated.
    """
    if shares <= 0 or not 0 < stop < price:
        return 0
    if cfg.stop_budget_pct:
        remaining = equity * cfg.stop_budget_pct / 100 - sum(r for _, r in book.values())
        shares = min(shares, max(0, math.floor(remaining / (price - stop))))
    if cfg.cluster_pct and shares:
        room = sleeve * cfg.cluster_pct / 100
        window = returns.loc[:signal_day].tail(60)
        for other, (value, _) in book.items():
            corr = float("nan")
            if symbol in window and other in window:
                pair = window[[symbol, other]].dropna()
                if len(pair) == 60:
                    corr = pair.iloc[:, 0].corr(pair.iloc[:, 1])
            if not np.isfinite(corr) or corr >= .8:
                room -= value
        shares = min(shares, max(0, math.floor(room / price)))
    return shares

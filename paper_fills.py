"""Read-only reconciliation for the daily paper ledger. Never place an order here."""
from datetime import datetime
from decimal import Decimal, InvalidOperation
import logging
from zoneinfo import ZoneInfo

import memory

NY = ZoneInfo("America/New_York")
log = logging.getLogger("bot")
FINAL = {"filled", "canceled", "expired", "rejected"}


def number(value):
    result = Decimal(str(value))
    if not result.is_finite() or result < 0:
        raise ValueError("Expected a non-negative broker amount")
    return result


def filled(order, symbol, side):
    """A partially filled, still working order has no final execution price."""
    if order.symbol != symbol or order.side != side or order.status not in FINAL:
        raise ValueError("Order identity mismatch or order still working")
    qty = number(order.filled_qty)
    if not qty and order.status != "filled":
        return None
    price = number(order.filled_avg_price)
    stamp = order.filled_at
    if not qty or not price or not isinstance(stamp, datetime) or stamp.tzinfo is None:
        raise ValueError("Execution still lacks quantity, price or time")
    return qty, price, stamp.astimezone(NY)


def reconcile_one(symbol, info, position, broker):
    """Return (new rows, settled). Require matching buy and sale quantities."""
    client_id = info.get("client_id") or f"{symbol}-{info['entry_date']}-daily"
    buy = broker.paper_order(info.get("order_id"), client_id)
    if buy.client_order_id != client_id or (info.get("order_id") and str(buy.id) != info["order_id"]):
        raise ValueError("Entry ID does not match")
    info["order_id"] = str(buy.id)
    entry = filled(buy, symbol, "buy")
    if entry is None:
        if position:
            raise ValueError("Position present without an entry fill")
        return [], True
    qty, price, opened = entry
    setup = info["setup"]
    tag = f"setup={setup}; entry_order={buy.id}"
    rows = []
    if "signal_price" in info:
        slippage = (float(price) / info["signal_price"] - 1) * 10000
        tag += (f"; entry_slip_bp={slippage:.2f}; atr_pct={info['atr_pct']:.3f}"
                f"; rank={info['rank']}; active_fraction={info['active_fraction']:.3f}")
    if not info.get("confirmed"):
        rows.append(memory.row(opened.isoformat(), symbol, "BUY", price, qty,
                               f"confirmed fill; {tag}", "paper", "open"))
        rows[-1]["price"] = str(price)
    info.update(entry=str(price), shares=str(qty), filled_at=opened.isoformat())
    if position:
        return rows, False

    # Check the complete per-symbol order window. A missing position alone
    # cannot identify a stop. A manual close must balance the same entry.
    orders = broker.paper_history(symbol, buy.submitted_at)
    if len(orders) >= 500:
        raise ValueError("Order window incomplete")
    sold = proceeds = Decimal(0)
    closed = None
    ids = set()
    for order in orders:
        oid = str(order.id)
        if oid == str(buy.id) or oid in ids:
            continue
        if not number(order.filled_qty or 0):
            if order.status not in FINAL and order.side == "sell":
                raise ValueError("Sale still working")
            continue
        amount, exit_price, stamp = filled(order, symbol, "sell")
        if stamp < opened:
            raise ValueError("Sale precedes entry")
        ids.add(oid)
        sold += amount
        proceeds += exit_price * amount
        closed = max(closed or stamp, stamp)
    if sold != qty or closed is None:
        raise ValueError("Waiting for matching sales")
    pnl = proceeds - price * qty
    kind = "trend exit" if info.get("exit_id") in ids else "broker close"
    tag += f"; holding_days={(closed.date() - opened.date()).days}"
    if "best_close_pct" in info:
        tag += (f"; best_close_pct={info['best_close_pct']:.3f}"
                f"; worst_close_pct={info['worst_close_pct']:.3f}")
    row = memory.row(closed.isoformat(), symbol, "SELL", proceeds / qty, qty,
                     f"{kind}; {tag}; exit_orders={','.join(sorted(ids))}", "paper",
                     "win" if pnl > 0 else "loss" if pnl < 0 else "flat", pnl)
    row["price"] = str(proceeds / qty)
    rows.append(row)
    return rows, True


def reconcile(state, positions, broker, save, refresh):
    """Keep ambiguous orders pending. Ledger writes precede state acknowledgement."""
    pending = state["open"]
    if not pending:
        return
    rows, settled, confirmed = [], [], []
    for symbol, info in list(pending.items()):
        try:
            held = positions.get(symbol, (0, 0))[0]
            if held and info.get("confirmed"):
                continue
            additions, done = reconcile_one(symbol, info, held, broker)
        except (ValueError, InvalidOperation, AttributeError, KeyError, TypeError) as exc:
            log.warning("%s pending reconciliation (%s). No outcome recorded.", symbol, exc)
            continue
        except Exception as exc:
            # A failed read must not turn into a realised loss or block a protective exit.
            log.warning("%s paper read unavailable (%s). Will retry.", symbol, type(exc).__name__)
            continue
        for row in additions:
            if row["action"] == "SELL":
                state.setdefault("last_sale", {})[symbol] = row["timestamp"][:10]
        rows.extend(additions)
        if done:
            settled.append(symbol)
        elif additions:
            confirmed.append(symbol)
    if rows:
        memory.append_rows(rows)
        if any(row["action"] == "SELL" for row in rows):
            refresh()
    for symbol in confirmed:
        pending[symbol]["confirmed"] = True
    for symbol in settled:
        del pending[symbol]
    save(state)

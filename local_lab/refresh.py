"""Download completed daily bars only. No broker connection or credentials."""
from pathlib import Path
import tomllib

import pandas as pd
import yfinance as yf


def completed(raw, symbols, now):
    frames = []
    day = now.normalize().tz_localize(None)
    for symbol in symbols:
        if symbol not in raw.columns.get_level_values(0):
            raise ValueError(f"No data for {symbol}. Retry later.")
        df = raw[symbol][['Open', 'High', 'Low', 'Close', 'Volume']].dropna().copy()
        if df.index.tz is not None:
            df.index = df.index.tz_convert('America/New_York').tz_localize(None)
        df.index = df.index.normalize()
        df = df[df.index <= day] if (now.hour, now.minute) >= (16, 10) else df[df.index < day]
        if df.empty or not df.index.is_unique or not df.index.is_monotonic_increasing:
            raise ValueError(f"Missing or invalid data for {symbol}. Retry later.")
        if symbol == 'SPY':
            calendar = df.index
            if len(calendar) < 254:
                raise ValueError('SPY history is too short.')
        if not df.index.equals(calendar[-len(df):]):
            raise ValueError(f"Incomplete daily calendar for {symbol}. Retry later.")
        df.insert(0, 'symbol', symbol)
        frames.append(df.rename_axis('date'))
    return pd.concat(frames).reset_index()


def main():
    here = Path(__file__).resolve().parent
    root = here if (here / 'config.toml').exists() else here.parent
    cfg = tomllib.loads((root / 'config.toml').read_text(encoding='utf8'))['daily']
    symbols = list(dict.fromkeys(['SPY', *cfg['symbols']]))
    print(f"Fetching {len(symbols)} symbols from Yahoo Finance...")
    raw = yf.download(symbols, period=cfg['history'], interval='1d', auto_adjust=True,
                      group_by='ticker', progress=False, threads=4)
    prices = completed(raw, symbols, pd.Timestamp.now(tz='America/New_York'))
    target = here / 'market.csv'
    tmp = target.with_suffix('.csv.tmp')
    prices.to_csv(tmp, index=False, date_format='%Y-%m-%d')
    tmp.replace(target)
    print(f"Saved through {prices.date.max().date()} in {target}")
    print('In Signal Lab, choose Market data or Update from CSV and select market.csv.')


if __name__ == '__main__':
    main()

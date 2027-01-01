"""Read-only watchlist data refresh. No broker, account or simulator access."""
from datetime import datetime, timedelta, timezone, date
from pathlib import Path
from zoneinfo import ZoneInfo
import json
import math
import os
import re
import sys
import time
import urllib.request

ET = ZoneInfo("America/New_York")
ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get("QH_MARKETS", "/var/lib/quanthangar-markets"))
SEC = "https://data.sec.gov/api/xbrl/companyfacts/CIK"
TICKERS = "https://www.sec.gov/files/company_tickers.json"
UA = "QuantHangar research tankson99@gmail.com"


def fetch(url):
    time.sleep(.38)
    req = urllib.request.Request(url, headers={"User-Agent": UA if ".sec.gov/" in url else "Mozilla/5.0 QuantHangar"})
    with urllib.request.urlopen(req, timeout=16) as response:
        return json.load(response)


def read(path):
    try:
        return json.loads(path.read_text())
    except FileNotFoundError:
        return {}


def write(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, separators=(",", ":"), allow_nan=False))
    tmp.replace(path)


def day(t):
    return datetime.fromtimestamp(t, ET).date().isoformat()


def bars(payload, symbol, minute, now):
    series = payload["chart"]["result"][0]
    meta = series["meta"]
    if meta["symbol"] != symbol or meta["currency"] != "USD" or meta["dataGranularity"] != ("1m" if minute else "1d"):
        raise ValueError("unexpected instrument")
    quotes = series["indicators"]["quote"][0]
    rows = {}
    for i, t in enumerate(series["timestamp"]):
        dt = datetime.fromtimestamp(t, ET)
        if dt.weekday() > 4 or dt.date() > now.date() or (dt.date() == now.date() and now.hour < 18):
            continue
        if minute and not 570 <= dt.hour*60+dt.minute < 960:
            continue
        values = [quotes[k][i] for k in ("open","high","low","close","volume")]
        if not all(isinstance(v,(float,int)) and math.isfinite(v) for v in values):
            continue
        o,h,l,c,v = values
        if not 0 < l <= min(o,c) <= max(o,c) <= h or v < 0:
            continue
        rows[t] = [t,round(o,5),round(h,5),round(l,5),round(c,5),int(v)]
    result = [rows[t] for t in sorted(rows)]
    if len(result)<2:
        raise ValueError("insufficient data")
    return result


def metric(facts, fields, end, form, accession):
    for field in fields:
        values = facts.get(field,{}).get("units",{}).get("USD",[])
        rows = [r for r in values if r.get("start") and r.get("accn")==accession and r["form"]==form]
        for r in rows:
            days = (date.fromisoformat(r["end"])-date.fromisoformat(r["start"])).days
            if r["end"]!=end or not (75<=days<=105 if form=="10-Q" else 345<=days<=380):
                continue
            prev = next((p["val"] for p in rows if 355 <= (date.fromisoformat(end)-date.fromisoformat(p["end"])).days <= 375
                         and abs((date.fromisoformat(p["end"])-date.fromisoformat(p["start"])).days-days)<=8),None)
            return [prev,r["val"]]


def annual_history(data,today):
    facts=data["facts"].get("us-gaap",{})
    years={}
    metrics={"sales":["RevenueFromContractWithCustomerExcludingAssessedTax","Revenues","SalesRevenueNet"],
             "net":["NetIncomeLoss","ProfitLoss","NetIncomeLossAvailableToCommonStockholdersBasic"],
             "eps":["EarningsPerShareDiluted"]}
    for key,tags in metrics.items():
        for rank,tag in enumerate(tags):
            unit="USD/shares" if key=="eps" else "USD"
            for r in facts.get(tag,{}).get("units",{}).get(unit,[]):
                if r.get("form") not in ("10-K","10-K/A") or not r.get("start") or not r["end"]<=r["filed"]<=today:
                    continue
                days=(date.fromisoformat(r["end"])-date.fromisoformat(r["start"])).days
                if 345<=days<=380 and math.isfinite(r["val"]):
                    year=years.setdefault(r["end"],{})
                    entry=(r["filed"],-rank,r["val"])
                    if entry[:2]>year.get(key,())[:2]:
                        year[key]=entry
    return [dict(end=d,**{k:v[2] for k,v in years[d].items()}) for d in sorted(years)[-5:]]


def results_calendar(recent,today):
    # Results filings can lag announcements. Never present a projection as confirmed.
    dates=sorted({d for d,f,i in zip(recent["filingDate"],recent["form"],recent["items"])
                  if f=="8-K" and "2.02" in i.replace(" ","").split(",") and d<=today})
    if not dates:
        return {}
    result={"last":dates[-1]}
    for d in dates:
        mid=date.fromisoformat(d)+timedelta(days=364)
        if -7<=(mid-date.fromisoformat(today)).days<=105 and (mid-date.fromisoformat(dates[-1])).days>45:
            result.update(start=str(mid-timedelta(days=7)),finish=str(mid+timedelta(days=7)))
            break
    return result


def filing(data, cik, today):
    if int(data["cik"])!=cik:
        raise ValueError("company mismatch")
    facts = data["facts"].get("us-gaap",{})
    net = ["NetIncomeLoss","ProfitLoss","NetIncomeLossAvailableToCommonStockholdersBasic"]
    sales = ["RevenueFromContractWithCustomerExcludingAssessedTax","Revenues","SalesRevenueNet"]
    reports = [(r["end"],r["filed"],r["form"],r["accn"]) for k in net+sales
               for r in facts.get(k,{}).get("units",{}).get("USD",[])
               if r.get("form") in ("10-Q","10-K","20-F") and r["end"]<=r["filed"]<=today]
    if not reports:
        raise ValueError("no comparable facts")
    end,filed,form,acc=max(reports)
    if not re.fullmatch(r"\d{10}-\d{2}-\d{6}",acc):
        raise ValueError("invalid accession")
    return dict(end=end,filed=filed,form=form,sales=metric(facts,sales,end,form,acc),
                net=metric(facts,net,end,form,acc),link=f"https://www.sec.gov/Archives/edgar/data/{cik}/{acc.replace('-','')}/{acc}-index.html")


def disclosure(cik,today):
    recent=fetch(f"https://data.sec.gov/submissions/CIK{cik:010d}.json")["filings"]["recent"]
    for form,filed,acc in zip(recent["form"],recent["filingDate"],recent["accessionNumber"]):
        if form in ("6-K","20-F") and filed<=today and re.fullmatch(r"\d{10}-\d{2}-\d{6}",acc):
            return dict(end=filed,filed=filed,form=form,disclosure=True,
                        link=f"https://www.sec.gov/Archives/edgar/data/{cik}/{acc.replace('-','')}/{acc}-index.html")
    raise ValueError("no issuer disclosure")


def update(symbol, stock, ids, now):
    dest = DATA/(symbol+".json")
    state = read(dest)
    errors = []
    for interval,span,key in [("1d","2y","daily"),("1m","5d","minute")]:
        try:
            url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval={interval}&range={span}"
            rows = bars(fetch(url),symbol,key=="minute",now)
            if key=="minute" and (not state.get("daily") or day(rows[-1][0])!=day(state["daily"][-1][0])):
                raise ValueError("session mismatch")
            if state.get(key) and rows[-1][0]<state[key][-1][0]:
                raise ValueError("older response")
            state[key]=rows
        except Exception as exc:
            errors.append(key+" "+str(exc)[:70])
    if stock and symbol in ids and state.get("analysisChecked")!=str(now.date()):
        try:
            cik=ids[symbol]
            today=str(now.date())
            if symbol=="SKHY":
                report=disclosure(cik,today)
            else:
                data=fetch(SEC+f"{cik:010d}.json")
                report=filing(data,cik,today)
                history=annual_history(data,today)
                if history:
                    state["annual"]=history
            if report["end"]>=state.get("report",{}).get("end",""):
                state["report"]=report
            if symbol!="SKHY":
                submissions=fetch(f"https://data.sec.gov/submissions/CIK{cik:010d}.json")
                if int(submissions["cik"])!=cik:
                    raise ValueError("incorrect calendar issuer")
                state["calendar"]=results_calendar(submissions["filings"]["recent"],today)
            state["analysisChecked"]=str(now.date())
        except Exception as exc:
            errors.append("SEC "+str(exc)[:65])
    if errors:
        print(symbol,errors,flush=True)
    if not state.get("daily"):
        return None
    daily=state["daily"]
    close=daily[-1][4]
    latest=day(daily[-1][0])
    if state.get("minute") and day(state["minute"][-1][0])!=latest:
        state.pop("minute")
    state["quote"]=dict(symbol=symbol,date=latest,close=close,change=100*(close/daily[-2][4]-1))
    if stock and state.get("annual"):
        state["quote"]["year"]=state["annual"][-1]
    if stock and state.get("calendar"):
        state["quote"]["calendar"]=state["calendar"]
    state.pop("relative",None)
    if symbol!="SPY" and len(daily)>20:
        benchmark=read(DATA/"SPY.json").get("daily",[])
        by_date={day(r[0]):r[4] for r in benchmark}
        start=day(daily[-21][0])
        if latest in by_date and start in by_date:
            state["relative"]=100*(close/daily[-21][4]-by_date[latest]/by_date[start])
    write(dest,state)
    return state["quote"]


def main():
    DATA.mkdir(parents=True,exist_ok=True)
    universe=json.loads((ROOT/"market_symbols.json").read_text())
    now=datetime.now(ET)
    try:
        ids={r["ticker"]:int(r["cik_str"]) for r in fetch(TICKERS).values() if r["ticker"] in universe}
        if ids:
            write(DATA/"issuers.json",ids)
    except Exception:
        ids=read(DATA/"issuers.json")
    prices=read(DATA/"quotes.json")
    for symbol,stock in universe.items():
        assert re.fullmatch("[A-Z]{1,5}",symbol)
        quote=update(symbol,stock,ids,now)
        if quote:
            prices[symbol]=quote
    if not prices:
        sys.exit("No usable market data")
    write(DATA/"quotes.json",prices)
    print("Published",len(prices),"symbols through",max(x["date"] for x in prices.values()),flush=True)


if __name__=="__main__":
    main()

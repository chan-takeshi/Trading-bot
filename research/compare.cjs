"use strict";
// Signal Lab | reproducible, cash-only comparison of daily and weekly rules.
// Independent reference implementation. Tests compare the daily baseline to bot.py.
const capital = 50000;
const iso = t => new Date(t * 1000).toISOString().slice(0, 10);
const sum = a => a.reduce((s, x) => s + x, 0);
const mean = a => sum(a) / a.length;
const variance = a => {
  const m = mean(a);
  return mean(a.map(x => (x - m) ** 2));
};
const round = n => Number(n.toFixed(2));
const cases = [
  ["memory", "Dip recovery", "Current rules", "50% SPY core. Buy a rebound above the lower Bollinger band in the strongest half of uptrends. Apply the trade memory."],
  ["raw", "Memory off", "Control", "Run the same dip rules without the loss cooldown or setup filter."],
  ["spy", "SPY buy & hold", "Benchmark", "Buy whole shares at the first open and keep residual cash."],
  ["low", "25% core", "Allocation", "Keep a quarter in SPY and allocate the rest to ranked dip entries." ,{core:.25}],
  ["high", "75% core", "Allocation", "Keep three quarters in SPY and allocate the rest to ranked dip entries.",{core:.75}],
  ["active", "Active only", "Allocation", "Trade the full universe with no permanent index position.",{core:0}],
  ["half", "Half risk", "Risk", "Risk 0.5% of active capital per entry.",{risk:.005}],
  ["shortStop", "Tight stop", "Risk", "Use a two-ATR stop instead of three.",{stop:2}],
  ["wideStop", "Wide stop", "Risk", "Use a four-ATR stop instead of three.",{stop:4}],
  ["breadth", "Market filter", "Risk", "Only add active positions when SPY is above its long moving average."],
  ["all", "No ranking", "Momentum", "Allow all eligible dip recoveries, ordered alphabetically.",{cut:1}],
  ["top", "Top quartile", "Momentum", "Only consider the strongest quarter of ranked names.",{cut:.25}],
  ["six", "Six-month rank", "Momentum", "Rank dips by six-month returns instead of a year."],
  ["trend", "Trend confirmation", "Trend", "Require a positive fast–slow EMA spread as the dip recovers."],
  ["channel", "Channel breakout", "Breakout", "Buy a new closing high above the previous one-month high in an uptrend."],
  ["longChannel", "Quarter breakout", "Breakout", "Buy a close above the prior quarter’s high in an uptrend."],
  ["cross", "EMA crossover", "Trend", "Buy when the fast EMA crosses above the slow EMA in an uptrend."],
  ["pull", "EMA pullback", "Trend", "Buy a recovery above the rising fast EMA in an established uptrend."],
  ["rsi", "RSI recovery", "Reversion", "Buy when two-period RSI rises above 10 in an uptrend."],
  ["z", "Shallow dip", "Reversion", "Buy a recovery above the 1.5 standard deviation lower band."],
  ["passive", "Half SPY, half cash", "Benchmark", "Hold half the account in SPY and rebalance outside a five-point band."],
  ["timing", "SPY trend", "Trend", "Hold SPY above its long average, move to cash below it."],
  ["vol", "Volatility target", "Risk", "Target 10% annualised volatility using a quarter of trailing SPY returns. Cap SPY at 100%."],
  ["rotation", "Defensive rotation", "Rotation", "Hold the two strongest positive six-month trends among SPY, IEF, GLD and TLT at 25% each."],
  ["dual", "Dual momentum", "Rotation", "Hold the three strongest positive annual trends across seven ETFs at one third each."],
  ["inverse", "Inverse volatility", "Rotation", "Weight seven ETFs by inverse trailing quarterly volatility."],
  ["balanced", "Balanced momentum", "Rotation", "Keep 50% in SPY and split the other half across the two best positive six-month trends in six other ETFs."],
  ["growth", "Growth breakout", "Breakout", "Hold QQQ after a three-month channel breakout until a close below its slow EMA."]
].map(([id, name, family, rule, settings]) => ({id, name, family, rule, ...settings}));

function prepare(source, frequency) {
  const weekly = frequency === "1wk";
  const [year, long, fast, slow, month, quarter, atrLen] = weekly
    ? [52, 40, 4, 10, 4, 13, 14] : [252, 200, 20, 50, 20, 63, 14];
  const calendar = source.SPY[frequency].slice(0, weekly ? -1 : undefined);
  const days = calendar.map(r => iso(r[0]));
  const symbols = Object.keys(source).sort();
  const frames = {};
  for (const s of symbols) {
    const candles = source[s][frequency].slice(0, weekly ? -1 : undefined);
    const rows = new Array(days.length);
    const start = days.length - candles.length;
    if (start < 0) throw Error("Calendar mismatch for " + s);
    let f, g, atr, gain = 0, loss = 0;
    const closes = [], highs = [], returns = [];
    for (let i = 0; i < candles.length; i++) {
      const [t, o, h, l, c, v] = candles[i];
      // A new listing's first weekly candle can begin part way through the week.
      const idx = start + i;
      if (iso(t) !== days[idx] && !(weekly && i === 0 && t >= calendar[idx][0] && t < calendar[idx][0] + 604800))
        throw Error("Missing or misaligned bar " + s + " " + iso(t));
      if (![t,o,h,l,c,v].every(Number.isFinite) || l <= 0 || l > Math.min(o,c) ||
          h < Math.max(o,c) || v < 0 || (i && candles[i-1][0] >= t)) throw Error("Invalid bar " + s);
      const prev = closes.at(-1) ?? c;
      const tr = Math.max(h-l, Math.abs(h-prev), Math.abs(l-prev));
      f = i ? f + 2 * (c-f)/(fast+1) : c;
      g = i ? g + 2 * (c-g)/(slow+1) : c;
      atr = i ? atr + (tr-atr)/atrLen : tr;
      gain = (gain + Math.max(0,c-prev))/2;
      loss = (loss + Math.max(0,prev-c))/2;
      const breakout = i >= month && c > Math.max(...highs.slice(-month));
      const qBreak = i >= quarter && c > Math.max(...highs.slice(-quarter));
      highs.push(h);
      closes.push(c);
      returns.push(c/prev - 1);
      // Keep a 20-observation band. With four observations a two-sigma dip is impossible.
      const band = closes.slice(-20);
      const mid = mean(band), sd = Math.sqrt(variance(band));
      const sma = i >= long-1 ? mean(closes.slice(-long)) : NaN;
      const gap = c/sma-1;
      const before = rows[idx-1];
      rows[idx] = {
        o,l,c, f,g, atr, breakout, qBreak, up:c>sma, ready:i>=long,
        rsi:gain+loss ? 100*gain/(gain+loss) : 50,
        lower:mid-2*sd, shallow:mid-1.5*sd,
        sell:c<sma || (g>f && before?.g<=before?.f),
        score:i>=year ? c/closes[i-year]-1 : NaN,
        half:i>=year/2 ? c/closes[i-year/2]-1 : NaN,
        vol:Math.sqrt(variance(returns.slice(-quarter))*year),
        setup:(f>=g ? "up" : "dn") + (gap<.03 ? "near" : gap<.10 ? "mid" : "far")
      };
    }
    frames[s] = rows;
  }
  return {frames, days, year, symbols, weekly, start:year+1};
}

function signal(id, a, b, market) {
  if (!a?.ready || !a.up || !b) return false;
  const dip = b.c < b.lower && a.c > a.lower;
  switch (id) {
    case "channel": return a.breakout;
    case "longChannel": return a.qBreak;
    case "trend": return dip && a.f > a.g;
    case "breadth": return dip && market.up;
    case "cross": return a.f > a.g && b.f <= b.g;
    case "pull": return b.c <= b.f && a.c > a.f && a.f > b.f && a.f > a.g;
    case "z": return b.c < b.shallow && a.c > a.shallow;
    case "rsi": return b.rsi <= 10 && a.rsi > 10;
    default: return dip;
  }
}

// Portfolio models rebalance at the first open of a month, except the
// two trend switches, which react to each completed close.
const basket = ["SPY", "QQQ", "IWM", "EFA", "IEF", "TLT", "GLD"];
function targets(id, frames, j, held) {
  const bar = s => frames[s][j];
  if (id === "spy") return {SPY:1};
  if (id === "timing") return {SPY:+bar("SPY").up};
  if (id === "growth") {
    const q = bar("QQQ");
    return {QQQ:+(held.has("QQQ") ? q.c >= q.g : q.qBreak && q.up)};
  }
  if (id === "vol") return {SPY:Math.min(1,.10/bar("SPY").vol)};
  if (id === "inverse") {
    const weights = basket.map(s => 1/Math.max(.001,bar(s).vol));
    return Object.fromEntries(basket.map((s,i) => [s,weights[i]/sum(weights)]));
  }
  const names = id === "rotation" ? ["SPY","IEF","GLD","TLT"] :
    id === "balanced" ? basket.slice(1) : basket;
  const score = s => id === "dual" ? bar(s).score : bar(s).half;
  const n = id === "dual" ? 3 : 2;
  const w = id === "balanced" ? {SPY:.5} : {};
  for (const s of names.filter(s => score(s)>0).sort((a,b) => score(b)-score(a)).slice(0,n))
    w[s] = id === "dual" ? 1/3 : .25;
  return w;
}

function simulate(data, model, bps, rawOutcomes = [], initialCapital = capital) {
  const {frames, days, symbols, start} = data;
  const {id,core=.5,cut=.5,stop=3,risk=.01} = model;
  const passive = ["spy","timing","growth","vol","rotation","dual","inverse","balanced"].includes(id);
  const slip = bps / 10000, held = new Map(), curve = [], outcomes = [], fills = [];
  const universe = symbols.filter(s => !(core && s==="SPY"));
  let cash = initialCapital, skipped = 0, exposure = 0;
  const units = s => held.get(s)?.qty || 0;
  function buy(s,n,price,i,details={}) {
    if (n < 1) return;
    const paid = price*(1+slip);
    cash -= n*paid;
    if (cash < -1e-6 || !Number.isFinite(cash)) throw Error("Cash shortfall in "+id);
    held.set(s,{qty:units(s)+n,paid,...details});
    fills.push([i,s,n,paid]);
  }
  function sell(s,n,price,i) {
    if (n < 1) return;
    const p = held.get(s), received = price*(1-slip);
    if (!p || n > p.qty) throw Error("Invalid sale");
    cash += n*received;
    p.qty -= n;
    if (!p.qty) held.delete(s);
    if (p.setup) outcomes.push({s, day:days[i], setup:p.setup, pnl:round(n*(received-p.paid))});
    fills.push([i,s,-n,received]);
  }
  for (let i=start; i<days.length; i++) {
    const bar = s => frames[s][i], prev = s => frames[s][i-1];
    const value = field => sum([...held].map(([s,p])=>p.qty*bar(s)[field]));
    const open = s => bar(s).o;
    const affordable = s => Math.floor(cash/(open(s)*(1+slip)));
    if (passive) {
      const changeMonth = days[i].slice(0,7) !== days[i-1].slice(0,7);
      const toggle = id==="timing" || id==="growth";
      if (i===start || toggle || (id!=="spy" && changeMonth)) {
        const weights = targets(id,frames,i-1,held), equity = cash+value("o");
        const order = [...new Set([...held.keys(),...Object.keys(weights)])];
        const target = {};
        for (const s of order) {
          target[s] = Math.floor((weights[s]||0)*equity/open(s));
          if (toggle && weights[s] && held.has(s)) target[s] = units(s);
          sell(s,units(s)-target[s],open(s),i);
        }
        for (const s of order) buy(s,Math.min(target[s]-units(s),affordable(s)),open(s),i);
      }
    } else {
      for (const [s,p] of held) {
        if (p.setup && (open(s)<=p.stop || prev(s).sell)) sell(s,p.qty,open(s),i);
      }
      const equity = cash + value("o");
      let room = cash;
      if (core) {
        const gap = equity*core - units("SPY")*open("SPY");
        if (gap > equity*.05) {
          buy("SPY",Math.floor(Math.min(gap,cash)/(open("SPY")*(1+slip))),open("SPY"),i);
          room = cash;
        } else if (gap < -equity*.05) {
          sell("SPY",Math.min(units("SPY"),Math.floor(-gap/(open("SPY")*(1-slip)))),open("SPY"),i);
        }
      }
      const sleeve = equity*(1-core);
      room = Math.min(room,sleeve-(value("o")-(core ? units("SPY")*open("SPY") : 0)));
      const strength = s => id==="six" ? prev(s)?.half : prev(s)?.score;
      const ranked = cut===1 ? universe : universe.filter(s=>Number.isFinite(strength(s)))
        .sort((a,b)=>strength(b)-strength(a));
      for (const s of ranked.slice(0,Math.floor(ranked.length*cut))) {
        const a = prev(s);
        if (id==="passive" || held.has(s) || !signal(id,a,frames[s][i-2],prev("SPY"))) continue;
        const price = open(s)*(1+slip), distance = stop*a.atr;
        if (!(distance>0 && distance<price)) continue;
        const n = Math.floor(Math.min(sleeve*risk/distance,sleeve*.20/price,room/price));
        if (n < 1) continue;
        if (id==="memory") {
          const past = rawOutcomes.filter(t=>t.s===s && t.day<days[i-1]);
          const last = past.at(-1), related = past.filter(t=>t.setup===a.setup);
          const losses = related.filter(t=>t.pnl<=0).length;
          if ((last && last.pnl<=0 && Date.parse(days[i-1])-Date.parse(last.day)<=20*86400000)
              || (losses>=4 && 2*losses>related.length && sum(related.map(t=>t.pnl))<0)) {
            skipped++;
            continue;
          }
        }
        buy(s,n,open(s),i,{setup:a.setup,stop:price-distance});
        room -= n*price;
      }
      for (const [s,p] of held) {
        if (p.setup && bar(s).l<=p.stop) sell(s,p.qty,p.stop,i);
      }
    }
    const invested = value("c");
    curve.push(cash+invested);
    exposure += invested/(cash+invested);
  }
  return {curve, fills, outcomes, skipped, exposure:exposure/curve.length};
}

function metrics(curve, year, start=capital) {
  let peak = start, last = start, drawdown = 0;
  const returns = curve.map(x=>{
    peak = Math.max(x,peak);
    drawdown = Math.min(drawdown, x/peak-1);
    const r = x/last-1;
    last = x;
    return r;
  });
  const vol = Math.sqrt(variance(returns)*returns.length/(returns.length-1));
  return {total:round(100*(last/start-1)), end:round(last), drawdown:round(100*drawdown),
          volatility:round(vol*Math.sqrt(year)*100), sharpe:vol?round(mean(returns)/vol*Math.sqrt(year)):null};
}

function report(source, frequency) {
  const data = prepare(source,frequency), dates = data.days.slice(data.start);
  const split = frequency==="1wk" ? dates.findIndex(d=>d>="2023-01-01") : Math.floor(dates.length/2);
  if (split<2 || dates.length-split<2) throw Error("Insufficient evaluation history");
  const control = cases.find(m=>m.id==="raw");
  const base = simulate(data,control,5), stressed = simulate(data,control,10);
  const models = cases.map(({id,name,family,rule,...settings})=>{
    const sim = id==="raw" ? base : simulate(data,{id,...settings},5,base.outcomes);
    const stress = id==="raw" ? stressed : simulate(data,{id,...settings},10,stressed.outcomes);
    return {id,name,family,rule, ...metrics(sim.curve,data.year), fills:sim.fills.length,
            exposure:round(sim.exposure*100), skipped:sim.skipped,
            early:metrics(sim.curve.slice(0,split),data.year),
            late:metrics(sim.curve.slice(split),data.year,sim.curve[split-1]),
            stress:metrics(stress.curve,data.year), curve:sim.curve.map(round)};
  });
  return {dates,split,models};
}
function build(source) {
  return {capital, daily:report(source,"1d"), weekly:report(source,"1wk")};
}

// Pages only plots these three curves. Leave the complete study available for the dashboard.
function publicStudy({capital, daily}) {
  const models = ["memory","raw","spy"].map(id => {
    const {curve, drawdown, total, late} = daily.models.find(m => m.id === id);
    return {id, curve, drawdown, total, late:late.total};
  });
  return {capital, daily:{dates:daily.dates, split:daily.split, models}};
}

if (typeof module !== "undefined") module.exports = {prepare,simulate,metrics,build,cases,publicStudy};
if (typeof require !== "undefined" && require.main === module) {
  const fs = require("node:fs"), path = require("node:path");
  const dir = path.resolve(__dirname,"../docs/history");
  const source = Object.fromEntries(fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort()
    .map(f=>[f.split(".")[0],JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"))]));
  const results = build(source);
  const filename = path.join(dir,"../comparison.js");
  const output = "const comparison = "+JSON.stringify(results)+";\n";
  if (process.argv.includes("--check")) {
    if (fs.readFileSync(filename,"utf8")!==output) throw Error("Regenerate comparison.js");
  } else fs.writeFileSync(filename,output);
  const chartPath = path.join(dir,"../public-study.js");
  const chart = "const publicStudy = "+JSON.stringify(publicStudy(results))+";\n";
  if (process.argv.includes("--check")) {
    if (fs.readFileSync(chartPath,"utf8")!==chart) throw Error("Regenerate public-study.js");
  } else fs.writeFileSync(chartPath,chart);
  const watch = Object.fromEntries(Object.keys(source).sort().map(s=>[
    s,source[s]["1d"].slice(-21).map(row=>Number(row[4].toFixed(3)))
  ]));
  const watchFile = path.join(dir,"../watch.js");
  const watchText = "const watchPrices = "+JSON.stringify(watch)+";\n";
  if (process.argv.includes("--check")) {
    if (fs.readFileSync(watchFile,"utf8")!==watchText) throw Error("Regenerate watch.js");
  } else fs.writeFileSync(watchFile,watchText);
  for (const period of ["daily","weekly"]) {
    console.log(period, results[period].dates[0], results[period].dates.at(-1));
    console.table(results[period].models.map(m=>({
      name:m.name, return:m.total, drawdown:m.drawdown, fills:m.fills,
      early:m.early.total, late:m.late.total, doubleCost:m.stress.total
    })));
  }
}

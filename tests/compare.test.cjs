"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {build,prepare,simulate,metrics,cases} = require("../research/compare.cjs");
const fs = require("node:fs");
const dir = require("node:path").join(__dirname,"../docs/history");
const source = Object.fromEntries(fs.readdirSync(dir).filter(f=>f.endsWith(".json"))
    .map(f=>[f.split(".")[0],JSON.parse(fs.readFileSync(dir+"/"+f,"utf8"))]));

test("price archive, benchmark, periods and usable output",()=>{
  assert.equal(Object.keys(source).length,60);
  const result = build(source);
  for (const r of [result.daily,result.weekly]) {
    assert.equal(new Set(r.models.map(m=>m.id)).size,28);
    for (const m of r.models) {
      assert.equal(m.curve.length,r.dates.length);
      assert.ok(m.curve.every(x=>x>0 && Number.isFinite(x)));
      assert.ok(m.drawdown<=0 && m.exposure<=100 && m.fills>0);
      assert.ok(Math.abs((1+m.early.total/100)*(1+m.late.total/100)-1-m.total/100)<.0005);
    }
  }
  assert.equal(result.weekly.dates.at(-1),"2026-11-30");
  const spy=source.SPY["1d"], buy=spy[253][1]*1.0005;
  const expected=50000+Math.floor(50000/buy)*(spy.at(-1)[4]-buy);
  assert.ok(Math.abs(result.daily.models.find(m=>m.id==="spy").end-expected)<.006);
  assert.equal(metrics([45000,49000],252).drawdown,-10);
});

test("future prices cannot influence past decisions, including memory",()=>{
  const first = prepare(source,"1d");
  const fewer = Object.fromEntries(Object.entries(source).map(([s,series])=>[s,{"1d":series["1d"].slice(0,-50)}]));
  const second = prepare(fewer,"1d");
  const raw = cases.find(m=>m.id==="raw");
  const past = simulate(second,raw,5), full = simulate(first,raw,5);
  for(const m of cases) {
    const prefix = simulate(second,m,5,past.outcomes);
    const all = simulate(first,m,5,full.outcomes);
    assert.deepEqual(all.curve.slice(0,-50),prefix.curve,m.id);
  }
});

test("invalid bars and misaligned time series fail closed",()=>{
  const altered = source.SPY["1d"].map(row=>row.slice());
  const bad = {...source,SPY:{"1d":altered}};
  altered[5][3]=-1;
  assert.throws(()=>prepare(bad,"1d"),/Invalid bar/);
  altered[5]=altered[4];
  assert.throws(()=>prepare(bad,"1d"),/Invalid bar|misaligned/);
});

test("the lightweight public chart matches every published daily point and summary",()=>{
  const {publicStudy} = require("../research/compare.cjs");
  const read = name => fs.readFileSync(dir+"/../"+name+".js","utf8");
  const parse = name => JSON.parse(read(name).split(" = ")[1].trim().slice(0,-1));
  const full = parse("comparison");
  const snapshot = parse("public-study");
  assert.deepEqual(snapshot,publicStudy(full));
  assert.deepEqual(snapshot.daily.models.map(m=>m.id),["memory","raw","spy"]);
  assert.ok(Buffer.byteLength(read("public-study")) < 15000);
  for(const m of snapshot.daily.models) {
    const source = full.daily.models.find(x=>x.id===m.id);
    assert.deepEqual(m.curve,source.curve);
    assert.equal(m.late,source.late.total);
    assert.equal(m.drawdown,source.drawdown);
    assert.equal(m.total,source.total);
  }
});

test("all initial landing scripts stay below 75,000 uncompressed bytes",()=>{
  const html=fs.readFileSync(dir+"/../index.html","utf8");
  const files=Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"?]+)/g),m=>m[1]);
  assert.ok(files.includes("public-study.js") && files.includes("app.js"));
  const size=files.reduce((n,name)=>n+fs.statSync(dir+"/../"+name).size,0);
  console.log("Landing scripts",size,"bytes");
  assert.ok(size < 75000);
});

test("local experiments use the supplied capital and whole-share costs",()=>{
  const data = prepare(source, "1d");
  const start = 12345, cost = 12;
  const spy = simulate(data,{id:"spy"},cost,[],start);
  const open = data.frames.SPY[data.start].o * (1+cost/10000);
  const n = Math.floor(start/open);
  assert.deepEqual(spy.fills, [[data.start,"SPY",n,open]]);
  assert.ok(Math.abs(spy.curve.at(-1)-(start+n*(data.frames.SPY.at(-1).c-open)))<1e-6);
});

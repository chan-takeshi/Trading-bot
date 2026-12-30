const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const docs=path.join(__dirname,"..","docs");
const load=(file,name)=>vm.runInNewContext(fs.readFileSync(path.join(docs,file),"utf8")+";"+name);
const profiles=load("instruments.js","instrumentProfiles");
const coverage=load("company-data.js","companyCoverage");

test("Research covers exactly the watchlist stocks, funds and trusts",()=>{
  const listed=Object.keys(profiles);
  assert.deepEqual(Object.keys(coverage).sort(),listed.sort());
  assert.deepEqual(listed.filter(t=>coverage[t].report).sort(),["AAPL","JNJ","MSFT"]);
  for(const t of listed){
    const x=coverage[t];
    assert.equal(x.name,profiles[t].name);
    if(!["Stock","Depositary receipt"].includes(profiles[t].kind)){
      assert.equal(x.kind,profiles[t].kind);
      assert.equal(x.source,profiles[t].reference);
    }
    assert.match(x.source,/^https:\/\//);
    assert.ok(x.title && x.idea && x.test && x.risk);
    const prices=require(path.join(docs,"history",t+".json"))["1d"].slice(-253);
    assert.equal(x.history.close,prices.at(-1)[4]);
    assert.equal(x.history.end,new Date(prices.at(-1)[0]*1000).toISOString().slice(0,10));
    const spy=require(path.join(docs,"history","SPY.json"))["1d"].filter(row=>row[0]>=prices[0][0]&&row[0]<=prices.at(-1)[0]);
    for(const [series,metric] of [[prices,"gain"],[spy,"benchmark"]]){
      assert.equal(x.history[metric],100*(series.at(-1)[4]/series[0][4]-1));
    }
    let peak=0,dd=0;
    for(const row of prices){peak=Math.max(peak,row[4]);dd=Math.min(dd,100*(row[4]/peak-1));}
    assert.ok(Math.abs(x.history.dd-dd)<1e-9);
    if(!x.report)continue;
    assert.match(x.report.link,/^https:\/\/www\.sec\.gov\//);
    for(let i=0;i<2;i++)assert.equal(x.report.items.reduce((n,row)=>n+row[i+1],0),x.report.sales[i]);
  }
});

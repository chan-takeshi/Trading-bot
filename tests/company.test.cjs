const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const docs=path.join(__dirname,"..","docs");
const load=(file,name)=>vm.runInNewContext(fs.readFileSync(path.join(docs,file),"utf8")+";"+name);
const profiles=load("instruments.js","instrumentProfiles");
const coverage=load("company-data.js","companyCoverage");

test("Company research contains exactly the watchlist equities",()=>{
  const listed=Object.keys(profiles).filter(t=>["Stock","Depositary receipt"].includes(profiles[t].kind));
  assert.deepEqual(Object.keys(coverage).sort(),listed.sort());
  assert.deepEqual(listed.filter(t=>coverage[t].report).sort(),["AAPL","JNJ","MSFT"]);
  for(const t of listed){
    const x=coverage[t];
    assert.equal(x.name,profiles[t].name);
    assert.ok(x.title && x.idea && x.test && x.risk);
    const prices=require(path.join(docs,"history",t+".json"))["1d"].slice(-253);
    const spy=require(path.join(docs,"history","SPY.json"))["1d"].filter(row=>row[0]>=prices[0][0]&&row[0]<=prices.at(-1)[0]);
    for(const [series,metric] of [[prices,"gain"],[spy,"benchmark"]]){
      assert.equal(x.history[metric],100*(series.at(-1)[4]/series[0][4]-1));
    }
    if(!x.report)continue;
    assert.match(x.report.link,/^https:\/\/www\.sec\.gov\//);
    for(let i=0;i<2;i++)assert.equal(x.report.items.reduce((n,row)=>n+row[i+1],0),x.report.sales[i]);
  }
});

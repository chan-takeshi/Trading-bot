const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const source=require("node:fs").readFileSync(require.resolve("../deploy/forward.js"),"utf8");
const {forwardReport}=vm.runInNewContext(source+";({forwardReport})",{deskAccount:{profiles:{low:["Low","A"],medium:["Medium","B"],high:["High","C"]}}});
const empty={sessions:0};
const snapshot={start:"2026-12-10",asOf:"2026-12-15",profiles:{low:empty,medium:{sessions:3,roi:-1.25,drawdown:-2,equity:49375,missedIntents:1},high:{sessions:3,roi:2.5,drawdown:0,equity:51250}}};
test("forward view keeps pending and observed portfolios distinct",()=>{
  const html=forwardReport(snapshot,"medium");
  for(const term of ["Pending","Medium · Your risk setting","-1.25%","+2.50%","Missed observations · 1","$49,375","15 Dec 2026"])assert.ok(html.includes(term),term);
  const initial=forwardReport({...snapshot,asOf:null,profiles:{low:empty,medium:empty,high:empty}},"default");
  assert.match(initial,/Awaiting the first/);
  assert.doesNotMatch(initial,/0.00%|Your risk setting/);
});
test("reject missing, nonfinite and out-of-order forward observations",()=>{
  for(const fields of [{asOf:null},{asOf:"2024-01-01"},{profiles:{}},{profiles:{...snapshot.profiles,low:{sessions:1,roi:NaN}}}])
    assert.throws(()=>forwardReport({...snapshot,...fields},"low"));
});

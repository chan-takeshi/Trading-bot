const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const source=require("node:fs").readFileSync(require.resolve("../deploy/forward.js"),"utf8");
const {forwardReport}=vm.runInNewContext(source+";({forwardReport})",{deskAccount:{profiles:{low:["Low","A"],medium:["Medium","B"],high:["High","C"]}}});
const empty={sessions:0};
const snapshot={start:"2026-12-10",asOf:"2026-12-15",profiles:{low:empty,medium:{sessions:3,roi:-1.25,drawdown:-2,equity:49375,missedIntents:1},high:{sessions:3,missedIntents:0,roi:2.5,drawdown:0,equity:51250}}};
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
test("a missed opening is not a measured flat return",()=>{
  const missed={sessions:15,missedIntents:15,equity:50000,roi:0,drawdown:0};
  const group={...snapshot,profiles:{low:missed,medium:missed,high:missed}};
  const html=forwardReport(group,"medium");
  assert.match(html,/Every opening was missed/);
  assert.match(html,/0 of 15/);
  assert.doesNotMatch(html,/0\.00%|return-bar/);
  const measured=forwardReport({...group,profiles:{...group.profiles,medium:{...missed,missedIntents:14}}},"medium");
  assert.match(measured,/0\.00%/);
  assert.match(measured,/1 of 15/);
  assert.throws(()=>forwardReport({...group,profiles:{...group.profiles,low:{...missed,missedIntents:16}}},"low"));
});
test("publisher waits for completion, retries delayed data and stops at the trial end",async()=>{
  const code=require("node:fs").readFileSync(require.resolve("../deploy/google-forward.mjs"),"utf8");
  const trialEnd="2027-01-08", timers=[], db={};
  let result, runs=0;
  const publisher=vm.runInNewContext(code.replace("export function","function")+";({startForwardPublisher,nextPaperCheck})",{
    ForwardPrices:{
      completedThrough:now=>new Date(+now-22.5*3600000).toISOString().slice(0,10),
      expectedDates:(from,to)=>["2026-12-31","2027-01-04"].filter(d=>Date.parse(d)>=from&&Date.parse(d)<=to)
    },
    trialEnd,updatePaperTrial:async input=>{
      assert.equal(input,db);runs++;
      if(!result)throw Error("offline");
      return {json:async()=>result};
    },
    setTimeout(fn,delay){timers.push({fn,delay});return {unref(){}};}
  });
  const check=publisher.nextPaperCheck;
  const date=new Date("2026-12-31T22:34:00Z");
  assert.equal(check(date,"current","2026-12-30",trialEnd),60_000);
  assert.equal(check(date,"awaiting-verified-data",trialEnd,trialEnd),60_000);
  for(const status of ["no-new-session","updated","already-updated","current"]){
    assert.equal(check(new Date("2026-12-31T22:35Z"),status,"2026-12-30",trialEnd),1200000);
    assert.equal(check(new Date("2026-12-31T22:35Z"),status,undefined,trialEnd),1200000);
    assert.equal(check(new Date("2027-01-03T22:35Z"),status,"2026-12-31",trialEnd),86400000);
    assert.equal(check(new Date("2027-01-04T22:35Z"),status,"2026-12-31",trialEnd),1200000);
  }
  assert.equal(check(date,"current",trialEnd,trialEnd),null);
  await publisher.startForwardPublisher(db);
  assert.equal(timers.length,1);
  assert.ok(timers[0].delay>0 && timers[0].delay<=1200000);
  result={status:"updated",through:trialEnd};
  await timers.shift().fn();
  assert.equal(runs,2);
  assert.equal(timers.length,0);
});
test("unknown coverage is distinct from missed openings and genuine zero returns",()=>{
  const p={sessions:4,roi:0,drawdown:0,equity:50000};
  const render=low=>forwardReport({...snapshot,profiles:{low,medium:empty,high:empty}},"low");
  for(const unknown of [p,{...p,missedIntents:null}]){
    assert.match(render(unknown),/Insufficient data/);
    assert.doesNotMatch(render(unknown),/0\.00%|return-bar|Every opening/);
  }
  assert.match(render({...p,recordedIntents:1}),/0\.00%/);
  assert.match(render({...p,missedIntents:0}),/4 of 4/);
  assert.throws(()=>render({...p,recordedIntents:1,missedIntents:4}));
});

const test=require("node:test");
const assert=require("node:assert/strict");
const source=require("node:fs").readFileSync(require("node:path").join(__dirname,"../deploy/coach.js"),"utf8");
const coach=require("node:vm").runInNewContext(source+"\nquantCoach");
const buy={desk:"buy",id:"a",finishedAt:"2026-12-01T00:00Z",difficulty:"normal",seed:34,version:1,duration:600,pnl:-2,score:72,exposure:100,drawdown:4};
const sell={...buy,desk:"sell",quotes:9,fills:1};
test("buy totals retain older sessions without inventing trades",()=>{
  const rows=coach.records([buy,sell,{...buy,pnl:8,drawdown:2,trades:3},{...buy,duration:"<bad>"},{...buy,score:0,pnl:0,exposure:0,drawdown:0}],"buy");
  assert.equal(rows.length,2);
  const m=coach.summary(rows);
  assert.equal(m.total,6);
  assert.equal(m.worst,4);
  assert.equal(m.measured,1);
  assert.equal(m.trades,3);
  assert.equal(coach.summary([buy]).trades,null);
  assert.equal(coach.summary([]),null);
});
test("sell fill rate weights by quote count and skips incomplete records",()=>{
  const m=coach.summary([sell,{...sell,quotes:1},{...sell,fills:null}]);
  assert.equal(m.fillRate,20);
  assert.equal(m.measured,2);
  assert.equal(coach.summary([{...sell,quotes:0,fills:0}]).fillRate,null);
});
test("compare only earlier equivalent sessions",()=>{
  const old={...buy,id:"b",finishedAt:"2026-11-30T00:00Z",score:67};
  for(const change of [{desk:"sell"},{id:"a"},{seed:1},{version:2},{duration:50},{difficulty:"hard"},{finishedAt:buy.finishedAt}])
    assert.equal(coach.compare(buy,[{...old,...change}]),undefined);
  assert.match(coach.review(buy,[old]).comparison,/\+5 score/);
});
test("coach uses execution, risk, practice goal and profile",()=>{
  assert.match(coach.review(buy,[]).exercise,/half size/);
  assert.match(coach.review({...sell,fills:0},[]).title,/missed quotes/);
  assert.match(coach.review({...sell,goal:"Reduce peak exposure"},[]).exercise,/Hedge/);
  assert.match(coach.review(buy,[],{experience:"new"}).extra,/one decision/);
  assert.doesNotMatch(coach.panel({...buy,goal:"<script>"},[]),/<script>/);
});

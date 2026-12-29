const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const vm=require("node:vm");
const code=readFileSync(join(__dirname,"../deploy/personalise.js"),"utf8");
const plan=vm.runInNewContext(code+"\nlearningPlan");

test("Skipped or unrecognised answers leave the standard workspace intact",()=>{
  for(const v of [null,undefined,{}, {experience:null,goal:null},{goal:"constructor",experience:"invalid"}])
    assert.equal(plan(v),null);
  assert.equal(plan({experience:"new"}).guided,true);
  assert.equal(plan({goal:"research"}).route,"watchlist");
});
test("All goal and experience combinations give a dashboard destination and both desk exercises",()=>{
  for(const [goal,route] of Object.entries({research:"watchlist",strategy:"backtests",desks:"simulator"})){
    const titles=new Set(),buy=new Set(),sell=new Set();
    for(const experience of ["new","practice","regular"]){
      const result=plan(Object.freeze({experience,goal}));
      assert.equal(result.route,route);
      assert.equal(result.guided,experience==="new");
      assert.equal(result.side,goal==="desks" && experience!=="new"?"sell":"buy");
      for(const key of ["title","buy","sell","detail"]) assert.ok(result[key].length>5);
      titles.add(result.title);buy.add(result.buy);sell.add(result.sell);
    }
    for (const set of [titles,buy,sell]) assert.equal(set.size,3);
  }
});

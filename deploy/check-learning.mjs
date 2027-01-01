// Run against a staged Google worker only. No account database or Google credentials needed.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const worker=(await import(pathToFileURL(process.argv[2]))).default;
const sqlite=new DatabaseSync(":memory:");
sqlite.exec("CREATE TABLE accounts(owner TEXT PRIMARY KEY NOT NULL); CREATE TABLE risk_profiles(owner TEXT PRIMARY KEY,risk TEXT); INSERT INTO accounts VALUES('existing');");
sqlite.exec(readFileSync(new URL("./0007_learning.sql",import.meta.url),"utf8"));
const DB={prepare(sql,args=[]){
  const stmt=sqlite.prepare(sql);
  return {bind:(...values)=>DB.prepare(sql,values),first:()=>stmt.get(...args)??null,
    run:()=>({meta:{changes:stmt.run(...args).changes}}),all:()=>({results:stmt.all(...args)})};
}};
async function request(user,path="",data,scope,status=200,origin="https://example.test"){
  const headers={"Content-Type":"application/json",origin};
  if(user) headers["oai-authenticated-user-id"]=user;
  if(scope) headers["X-Signal-Desk-Scope"]=scope;
  const res=await worker.fetch(new Request("https://example.test/api/account"+path,
    {method:data?"POST":"GET",body:JSON.stringify(data),headers}),{DB});
  assert.equal(res.status,status,path+" returned "+res.status);
  return res.json();
}
const blank={experience:null,goal:null}, learning={experience:"new",goal:"desks"};
const first=await request("user1"), second=await request("existing");
assert.deepEqual(second.learning,blank);
await request(null,"/learning",{learning},first.scope,401);
await request("user1","/learning",{learning},first.scope,403);
await request("user1","/register",{learning,owner:"existing"},first.scope,400);
await request("user1","/register",{learning},first.scope,403,"https://elsewhere.test");
assert.deepEqual((await request("user1","/register",{learning},first.scope)).learning,learning);
await request("user1","/learning",{learning},second.scope,409);
await request("user1","/learning",{learning:{...learning,goal:"other"}},first.scope,400);
await request("user1","/learning",{learning:{...learning,notes:"extra"}},first.scope,400);
assert.deepEqual((await request("existing")).learning,blank);
await request("user1","",{risk:"default"},first.scope);
assert.deepEqual((await request("user1")).learning,learning);
await request("user1","/learning",{learning:blank},first.scope);
const result=await request("user1");
assert.deepEqual(result.learning,blank);
assert.equal(result.profile.risk,"default");
console.log("Learning preferences passed on an isolated database");

// Exercise private workspace endpoints against two isolated identities.
sqlite.exec("CREATE TABLE journal(owner TEXT NOT NULL,id TEXT NOT NULL,finished_at TEXT NOT NULL,entry TEXT NOT NULL,received_at TEXT NOT NULL,PRIMARY KEY(owner,id))");
sqlite.exec(readFileSync(new URL("./0008_workspace.sql",import.meta.url),"utf8"));
async function call(path,body,status=200,user="user1",scope=user==="existing"?second.scope:first.scope){
  const headers={"Content-Type":"application/json","X-Signal-Desk-Scope":scope,origin:"https://example.test"};
  if(user) headers["oai-authenticated-user-id"]=user;
  const res=await worker.fetch(new Request("https://example.test/api/"+path,{headers,method:body?"POST":"GET",body:body?JSON.stringify(body):undefined}),{DB});
  assert.equal(res.status,status,path+" returned "+res.status);
  assert.match(res.headers.get("Cache-Control"),/no-store/);
  return res.json();
}
for(const [kind,value] of [
  ["preferences",{speed:"8",goal:"Limit drawdown",difficulty:"easy"}],
  ["session",{version:2,seed:5,difficulty:"normal",data:{stocks:{},test:"x".repeat(9000)},extended:{orders:[]}}],
  ["news&slot=SPY",{items:[{time:Date.now(),title:"Session opens",publisher:"Example",context:"",url:"https://example.test/news"}],checked:Date.now()}]
]){
  const path="workspace?kind="+kind;
  await call(path,{value},409,"existing",first.scope);
  await call(path,{value,...(kind==="session"?{requestId:crypto.randomUUID()}:{})});
  assert.deepEqual((await call(path)).value,value);
  assert.equal((await call(path,null,200,"existing")).value,null);
  await call(path,null,401,null);
}
await call("workspace?kind=preferences",{value:{speed:"0"}},400);
for(const desk of ["buy","sell"]){
  const id="market-1234-"+desk;
  const run={id,desk,seed:3,duration:1,version:1,score:84,goal:"",difficulty:"normal",finishedAt:new Date().toISOString(),exposure:100,drawdown:0,pnl:1,trades:1};
  const replay={version:1,prices:{SPY:[100,101]},fills:[{t:0,id:"SPY",side:"buy",qty:1,price:100,cost:0,source:"broker"}],marks:[[0,0,0],[0,1,0],[1,1,1]]};
  const path="recording?desk="+desk+"&id="+id;
  await call("journal",run);
  await call(path,null,404);
  assert.equal((await call("journal",{...run,replay})).recorded,true);
  await call("journal",run);
  assert.deepEqual((await call(path)).recording,replay);
  assert.equal((await call("performance/"+desk)).runs[0].recorded,true);
  assert.equal((await call("journal")).runs[0].replay,undefined);
  await call(path,null,404,"existing");
  await call(path,null,409,"existing",first.scope);
  await call(path,null,401,null);
  await call("journal",{...run,pnl:5});
  await call(path,null,404);
}
console.log("Both desks and all three workspace types passed account isolation checks");

for (const desk of ["buy","sell"]){
  const key="workspace?kind=reflection&desk="+desk;
  const other="workspace?kind=reflection&desk="+(desk==="sell"?"buy":"sell");
  const entry={id:"market-1234-"+desk,tag:desk==="buy"?"entry":"hedge",note:"Price < limit",next:"Compare sizes"};
  await call(key,entry,401,null);
  await call(key,entry,409,"existing",first.scope);
  await call(key,entry,404,"existing");
  await call(other,{...entry,tag:""},404);
  await call(key,{...entry,tag:"unknown"},400);
  await call(key,{...entry,note:"x".repeat(601)},400);
  await call(key,entry);
  assert.deepEqual((await call(key)).notes,[entry]);
  assert.deepEqual((await call(key,null,200,"existing")).notes,[]);
  assert.deepEqual((await call(other)).notes,[]);
  await call(key,{...entry,next:"Review tomorrow"});
  assert.equal((await call(key)).notes[0].next,"Review tomorrow");
  await call(key,{...entry,next:"",tag:"",note:""});
  assert.deepEqual((await call(key)).notes,[]);
}
console.log("Journal notes passed ownership, validation, editing and deletion checks");

const sessionPath="workspace?kind=session", original=await call(sessionPath);
const save={value:original.value,expected:original.revision,requestId:crypto.randomUUID()};
const accepted=await call(sessionPath,save);
assert.equal((await call(sessionPath,save)).revision,accepted.revision);
await call(sessionPath,{...save,requestId:crypto.randomUUID()},409);
for(const slot of ["2","3"]){
  const path=sessionPath+"&slot="+slot;
  await call(path,{...save,expected:null,requestId:crypto.randomUUID()});
  assert.equal((await call(path)).value.seed,5);
  assert.equal((await call(path,null,200,"existing")).value,null);
}
await call(sessionPath+"&slot=4",null,400);
console.log("Three isolated slots, stale saves and retry deduplication passed");

await call("market",null,401,null);
await call("market?symbol=NO_SUCH_SYMBOL",null,404);
await call("forward",null,404);
if(process.env.CHECK_MARKETS){
  const quotes=await call("market");
  const expected=JSON.parse(readFileSync(new URL("./market_symbols.json",import.meta.url)));
  assert.deepEqual(Object.keys(quotes).sort(),Object.keys(expected).sort());
  for(const name of Object.keys(expected)){
    const data=await call("market?symbol="+name);
    assert.equal(data.quote.symbol,name);
    assert.equal(data.daily.at(-1)[4],quotes[name].close);
    assert.ok(data.minute.length);
    if(expected[name]) assert.ok(data.report.link.startsWith("https://www.sec.gov/Archives/"));
  }
  console.log("All 60 price series, issuer report links and account checks passed");
}
const alerts="workspace?kind=alerts",apple=alerts+"&slot=AAPL";
const rule={mode:"above",target:300};
await call(apple,{value:rule},409,"existing",first.scope);
await call(apple,{value:{mode:"above",target:-1}},400);
await call(alerts+"&slot=ABCDE",{value:rule},400);
await call(apple,{value:rule});
assert.deepEqual((await call(alerts)).value,{AAPL:rule});
assert.deepEqual((await call(alerts,null,200,"existing")).value,{});
await call(apple,{value:{mode:"earnings",target:null}});
assert.equal((await call(alerts)).value.AAPL.mode,"earnings");
await call(apple,{value:null});
assert.deepEqual((await call(alerts)).value,{});
console.log("Alert creation, update, deletion and account isolation passed");

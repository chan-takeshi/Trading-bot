const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const read=name=>require("node:fs").readFileSync(require("node:path").join(__dirname,"../deploy/"+name+".js"),"utf8");
test("interrupted journal upload can recover the tape after the page reloads",async()=>{
  const db=new Map(), run={id:"market-1",finishedAt:"2027-01-01"},replay={marks:[[0,0,0]]};
  function page(ack,scope="account.first"){
    const context={scope,archive:new Map([[run.id,{...run,replayPending:scope==="account.first"}]]),sending:new Set(),pending:new Set([run.id]),
      recordings:new WeakMap(),connected:true,document:{getElementById:()=>null},refreshPanel(){},storeRecord(record){context.pending.delete(record.id)},
      AbortSignal,clearTimeout,setTimeout:()=>1,fetch:async(_,req)=>{context.sent=JSON.parse(req.body);return {ok:true,json:async()=>ack}},
      access:async(key,op,value)=>op==="put"?db.set(key,value):op==="delete"?db.delete(key):db.get(key)};
    vm.createContext(context);
    vm.runInContext('const replayQueue={access};'+read('replay-queue').slice(read('replay-queue').indexOf("let retryTimer")),context);
    return context;
  }
  const first=page({ok:false});
  first.recordings.set(first.archive.get(run.id),replay);
  first.queueRecording(first.archive.get(run.id));await first.sendPending();
  assert.equal(db.size,1);
  const other=page({ok:true},"account.other");await other.sendPending();assert.equal(other.sent.replay,undefined);
  const second=page({ok:true,recorded:false});await second.sendPending();
  assert.deepEqual(second.sent.replay,replay);assert.equal(db.size,1);
  const third=page({ok:true,recorded:true});await third.sendPending();
  assert.deepEqual(third.sent.replay,replay);assert.equal(db.size,0);
});
test("stalled account reads time out, retry once and release both controls",async()=>{
  const elements={},get=id=>elements[id]??={value:""};
  let requests=0;
  const ctx=vm.createContext({document:{getElementById:get},$:get,s:{},toast(){},AbortController,
    setTimeout:fn=>setImmediate(fn),clearTimeout:clearImmediate,
    labAccount:{verify:async()=>"account.test"},fetch:()=>{requests++;return new Promise(()=>{})}});
  vm.runInContext(read("cloud-lab"),ctx);
  await ctx.v2Load();
  assert.equal(requests,2);assert.equal(get("v2Save").disabled,false);assert.equal(get("v2Load").disabled,false);
});

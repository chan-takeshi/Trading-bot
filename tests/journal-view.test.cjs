const test=require("node:test"),assert=require("node:assert/strict");
const read=name=>require("node:fs").readFileSync(require("node:path").join(__dirname,"../deploy/"+name+".js"),"utf8");
const journal=require("node:vm").runInNewContext(read("coach")+"\n"+read("drills")+"\n"+read("journal-view")+"\n({...personalJournal,...coachDrills})");
const runs=Array.from({length:12},(_,i)=>({id:String(i),desk:"buy",version:1,difficulty:"normal",duration:300,seed:1,
    finishedAt:new Date(2026,10,20-i).toISOString(),drawdown:20-i,pnl:i,exposure:100-i,score:90-i}));
test("journal compares equal disjoint windows and waits for enough data",()=>{
  assert.equal(journal.progress(runs.slice(0,3)),null);
  const a=journal.progress(runs);
  assert.equal(a.size,5);
  assert.equal(a.score[0],83);
  assert.equal(a.score[1],88);
  assert.equal(journal.progress(runs.slice(0,5)).pnl[0],2.5);
});
test("repeat flags require matching scenarios and two occurrences",()=>{
  const review=list=>journal.patterns(list,"buy",new Map()).filter(p=>p.label.includes("repeat"));
  assert.equal(review(runs)[0].hits.length,11);
  assert.equal(review(runs.slice(0,2)).length,0);
  for(const key of ["duration","difficulty","version","seed"]) assert.equal(review(runs.map((r,i)=>({...r,[key]:i}))).length,0);
});
test("dealer journal excludes missing quote counts, and uses the $2m inventory guide",()=>{
  const rows=runs.map((r,i)=>({...r,desk:"sell",quotes:i<4?3:null,fills:i<2?0:1,exposure:i<3?2000001:2000000}));
  const flags=journal.patterns(rows,"sell",new Map());
  const quotes=flags.find(x=>x.label.startsWith("Quotes"));
  assert.equal(quotes.pool.length,4);
  assert.equal(quotes.hits.length,2);
  assert.match(quotes.trend,/0 of 2.*2 of 2/);
  assert.equal(flags.find(x=>x.label.startsWith("Inventory")).hits.length,3);
});
test("personal mistakes count only tagged sessions in the selection",()=>{
  const notes=new Map([["0",{tag:"size"}],["1",{tag:"size"}],["2",{tag:""}]]);
  const [p]=journal.patterns(runs,"buy",notes);
  assert.equal(p.source,"Your tags");
  assert.equal(p.hits.length,2);
  assert.equal(p.pool.length,2);
  assert.ok(!journal.patterns(runs.slice(1),"buy",notes).some(x=>x.source==="Your tags"));
});
test("every repeated tag suggests a matching scored drill without sending private text",()=>{
  for(const [desk,keys] of Object.entries({buy:["entry","exit","size","cash"],sell:["response","inventory","hedge","spread"]})){
    for(const key of keys){
      const rows=runs.slice(0,3).map((r,i)=>({...r,desk,seed:12+i,difficulty:"hard"}));
      const notes=new Map(rows.map(r=>[r.id,{tag:key,note:"private"}]));
      const found=journal.patterns(rows,desk,notes);
      const rec=journal.recommend(desk,rows,found);
      assert.equal(rec.plan.key,key);
      assert.equal(rec.plan.seed,12);
      assert.equal(rec.plan.difficulty,"hard");
      assert.equal(rec.plan.desk,desk);
      assert.ok(!JSON.stringify(rec.plan).includes("private"));
    }
  }
});
test("recent repeats outrank stale patterns and explicit selection takes priority",()=>{
  const old={hits:runs.slice(10),drill:"exit"},recent={hits:runs.slice(0,2),drill:"size"};
  assert.equal(journal.recommend("buy",runs,[old]),null);
  assert.equal(journal.recommend("buy",runs,[old,recent]).plan.key,"size");
  assert.equal(journal.recommend("buy",runs,[recent,old],old).plan.key,"exit");
  assert.equal(journal.recommend("sell",runs,[recent]),null);
});
test("unfilled dealer quotes lead to spread practice without any tagged entries",()=>{
  const rows=runs.slice(0,2).map(r=>({...r,desk:"sell",quotes:3,fills:0}));
  assert.equal(journal.recommend("sell",rows,journal.patterns(rows,"sell",new Map())).plan.key,"spread");
  assert.equal(journal.recommend("sell",rows,journal.patterns(rows.slice(0,1),"sell",new Map())),null);
});
for(const [desk,tag,other] of [["buy","size","entry"],["sell","hedge","spread"]]){
  test(desk+" compares only tagged sessions and updates after edits",()=>{
    const rows=runs.map(r=>({...r,desk}));
    const notes=new Map([other,other,tag,tag].map((tag,i)=>[String(i),{tag}]));
    const pattern=()=>journal.patterns(rows,desk,notes).find(p=>p.drill===tag&&p.source==="Your tags");
    assert.equal(pattern().track.status,"Improving");
    assert.equal(pattern().track.since,2);
    assert.match(journal.tracker(pattern()),/100% → 0%/);
    notes.set("0",{tag});
    notes.set("2",{tag:other});
    assert.equal(pattern().track.status,"Unchanged");
    notes.delete("1");
    assert.equal(pattern().track.needed,1);
    assert.match(journal.tracker(pattern()),/Building baseline/);
  });
  test(desk+" measures worsening risk with bounded windows and retains old patterns",()=>{
    const rows=runs.map((r,i)=>({...r,desk,seed:i+1,drawdown:i<3?2500000:1,exposure:i<3?3000000:1}));
    const get=list=>journal.patterns(list,desk,new Map())[0].track;
    const t=get(rows);
    assert.equal(t.status,"More frequent");
    assert.equal(t.size,5);
    assert.equal(t.now,3);
    assert.equal(t.before,0);
    assert.equal(t.history.length,10);
    assert.equal(t.history.at(-1),true);
    assert.equal(get(rows.slice(0,5)).before,1);
    assert.equal(get(rows.reverse()).since,9);
  });
}
for(const [desk,a,b] of [["buy","size","entry"],["sell","hedge","spread"]]){
  test(desk+" prioritises rising rates over more frequent improving tags and keeps manual overrides",()=>{
    const rows=runs.slice(0,10).map((r,i)=>({...r,desk,seed:i+1}));
    const tags=[a,a,a,b,b,a,a,a,a,a];
    const find=()=>journal.patterns(rows,desk,new Map(rows.map((r,i)=>[r.id,{tag:tags[i]}])));
    const found=find(),rec=journal.recommend(desk,rows,found);
    assert.equal(rec.plan.key,b);
    assert.equal(rec.plan.approach,"correct");
    assert.equal(rec.plan.seed,4);
    assert.equal(journal.instructions(rec.plan).reason,rec.reason);
    const manual=journal.recommend(desk,rows,found,found.find(f=>f.drill===a));
    assert.equal(manual.plan.approach,"maintain");
    assert.equal(manual.plan.key,a);
    tags.reverse();
    assert.equal(journal.recommend(desk,rows,find()).plan.key,a);
  });
  test(desk+" adapts measured risk practice from baseline to steady to maintenance",()=>{
    const recommend=flags=>{
      const rows=flags.map((flag,i)=>({...runs[i],desk,seed:i+1,drawdown:flag?2500000:0,exposure:flag?3000000:0}));
      return journal.recommend(desk,rows,journal.patterns(rows,desk,new Map())).plan.approach;
    };
    assert.equal(recommend([1,1]),"baseline");
    assert.equal(recommend([1,0,1,0]),"refine");
    assert.equal(recommend([0,0,1,1]),"confirm");
    assert.equal(recommend([1,1,0,0]),"correct");
    assert.equal(recommend([1,0,1,1]),"maintain");
  });
}

const home=require("node:vm").runInNewContext(["coach","drills","journal-view","account-summary"].map(read).join("\n")+"\naccountSummary");
for(const [desk,tag] of [["buy","size"],["sell","hedge"]]){
  test(desk+" account card matches the default coach and omits reflections",()=>{
    const rows=runs.slice(0,5).map((r,i)=>({...r,desk,drawdown:0,seed:i+1}));
    const notes=rows.slice(0,2).map(r=>({id:r.id,tag,note:"private details"}));
    assert.equal(home.recommend(desk,rows,[]),null);
    assert.equal(home.recommend(desk,rows,notes.slice(0,1)),null);
    const expected=journal.recommend(desk,rows,journal.patterns(rows,desk,new Map(notes.map(n=>[n.id,n]))));
    const actual=home.recommend(desk,rows,notes);
    assert.equal(JSON.stringify(actual.plan),JSON.stringify(expected.plan));
    assert.equal(actual.plan.key,tag);
    assert.equal(actual.plan.approach,"baseline");
    assert.ok(!JSON.stringify(actual).includes("private details"));
  });
}
test("a change in duration, market version or difficulty starts a new trend baseline",()=>{
 for(const desk of ["buy","sell"])for(const key of ["duration","version","difficulty"]){
   const rows=runs.map((r,i)=>({...r,desk,drawdown:3000000,exposure:3000000,[key]:i?r[key]:key==="difficulty"?"hard":4}));
   assert.equal(journal.progress(rows),null);
   assert.deepEqual(journal.patterns(rows,desk,new Map()).length,0);
 }
});

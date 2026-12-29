const test=require("node:test"),assert=require("node:assert/strict");
const read=name=>require("node:fs").readFileSync(require("node:path").join(__dirname,"../deploy/"+name+".js"),"utf8");
const journal=require("node:vm").runInNewContext(read("coach")+"\n"+read("journal-view")+"\npersonalJournal");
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
  assert.equal(p.pool.length,3);
  assert.ok(!journal.patterns(runs.slice(1),"buy",notes).some(x=>x.source==="Your tags"));
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {recent,subscribe,interval}=require('../src/news');
const story={title:'Results',time:Date.now()-100,url:'https://example.org/earnings',tickers:['nke']};
test('rejects unsafe, unrelated, old and future news and merges duplicates',()=>{
 const rows=recent([story,...[{time:Date.now()+60000},{time:0},{url:'javascript:alert(1)'},{tickers:['abc']},{url:'https://example.org/mirror'},{title:'Duplicate'}].map(x=>({...story,...x}))]);
 assert.equal(rows.length,1);assert.deepEqual(rows[0].tickers,['NKE']);
});
test('polling, background suspension, resume, offline cache and cleanup',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let hits=0,view,saved;
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 const service=subscribe({read:async()=>null,write:async v=>{saved=v},update:v=>view=v,request:async()=>{
  hits++;
  if(hits===3)throw Error('offline');
  return {ok:true,json:async()=>({stories:[{...story,title:'Results '+hits,url:story.url+hits,time:story.time+hits}]})};
 }});
 await flush();assert.equal(hits,1);assert.ok(saved);
 t.mock.timers.tick(interval);await flush();assert.equal(hits,2);assert.equal(view.items[0].title,'Results 2');
 service.foreground(false);t.mock.timers.tick(interval);await flush();assert.equal(hits,2);
 service.foreground(true);await flush();assert.equal(view.status,'Feed unavailable');assert.equal(view.items.length,2);
 service.stop();t.mock.timers.tick(interval);await flush();assert.equal(hits,3);
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createSession}=require('../src/engine.generated');
test('portfolio cash, average cost, fees, long-only and validation',()=>{
 const e=createSession(), start=e.snapshot();
 assert.equal(start.nav,20e6);assert.equal(e.trade('GOOGL','sell',1).ok,false);
 for(const qty of [0,-1,1.5,Infinity,1000001])assert.equal(e.trade('GOOGL','buy',qty).ok,false);
 assert.equal(e.trade('FAKE','buy',1).ok,false);
 const ex=e.estimate('GOOGL','buy',1000);
 assert.equal(e.trade('GOOGL','buy',1000).ok,true);
 const after=e.snapshot();assert.equal(after.buy.pos.GOOGL.qty,1000);
 assert.equal(after.buy.cash,start.buy.cash-ex.price*1000-ex.fee);
 assert.equal(after.buy.pos.GOOGL.cost,ex.price);
 assert.equal(e.trade('GOOGL','sell',1001).ok,false);
 assert.equal(e.trade('GOOGL','sell',1000).ok,true);
 assert.equal(e.snapshot().buy.pos.GOOGL.qty,0);
});
test('dealer RFQ execution, signed inventory and hedge accounting',()=>{
 const e=createSession();const v=e.snapshot(),r=v.rfqs[0],m=v.stocks.find(k=>k.id===r.idTicker);
 assert.equal(e.quote(r.id,m.ask,m.bid,1000,0).ok,false);
 assert.equal(e.quote(r.id,m.bid,m.ask,1000,0).ok,true);
 const after=e.snapshot(),pos=after.bank.pos[r.idTicker].qty;
 assert.equal(after.bank.fills,1);assert.ok(pos!==0);
 assert.equal(Math.sign(pos),r.side==='buy'?-1:1);
 assert.equal(e.quote(r.id,m.bid,m.ask,1000,0).ok,false);
 assert.equal(e.hedge(r.idTicker,pos>0?'sell':'buy',Math.abs(pos)).ok,true);
 assert.equal(e.snapshot().bank.pos[r.idTicker].qty,0);
 assert.ok(e.snapshot().bank.fees>0);
});
test('firm portfolio quote expires; accepted quote settles',()=>{
 const e=createSession();let r;
 for(let i=0;i<8;i++){r=e.requestQuote('GOOGL','buy',100);if(r.ok)break;}
 assert.ok(r.ok);e.advance(11);assert.equal(e.acceptQuote().ok,false);
 for(let i=0;i<8;i++){r=e.requestQuote('GOOGL','buy',100);if(r.ok)break;}
 assert.ok(r.ok);assert.equal(e.acceptQuote().ok,true);assert.equal(e.snapshot().buy.pos.GOOGL.qty,100);
});
test('limit and TWAP orders, cancellations and risk checks',()=>{
 const e=createSession();assert.equal(e.algo('buy','GOOGL','buy',1000,'limit',150,120,250).ok,true);
 assert.equal(e.algo('sell','BA','buy',1000000,'twap',0,120,250).ok,false);
 e.advance(10);assert.equal(e.snapshot().orders[0].status,'filled');
 assert.equal(e.algo('buy','NKE','buy',1000,'twap',0,120,250).ok,true);
 e.advance(15);let order=e.snapshot().orders[0];assert.ok(order.filled>0&&order.remaining>0);
 e.cancel(order.oid);assert.equal(e.snapshot().orders[0].status,'cancelled');
});
test('seeded market, independent instances, RNG-preserving save restore',()=>{
 const a=createSession(2026),b=createSession(2026);assert.deepEqual(a.snapshot(),b.snapshot());
 a.advance(105);assert.equal(b.snapshot().t,0);
 b.advance(105);assert.deepEqual(a.snapshot(),b.snapshot());
 const restored=createSession(2026,'normal',a.save());a.advance(90);restored.advance(90);
 assert.deepEqual(a.snapshot(),restored.snapshot());
});
test('full session produces finite ranks and locks both books',()=>{
 const e=createSession();e.trade('GOOGL','buy',1000);e.advance(1800);
 const v=e.snapshot();assert.equal(v.done,true);assert.equal(v.t,1800);
 for(const d of ['buy','sell'])for(const r of v.standings[d].rows){assert.ok(Number.isFinite(r.pnl));assert.ok(r.score>=0&&r.score<=100);}
 assert.equal(v.standings.buy.rows.length,3);assert.equal(e.trade('GOOGL','buy',100).ok,false);
 const before=e.save();e.advance(10);e.finish();assert.equal(e.save(),before);
});
test('native and web engines agree on identical seeded market and trade path',()=>{
 const fs=require('node:fs'),path=require('node:path');
 // Reuse the upstream DOM test harness without running its test cases.
 const harnessPath=path.resolve(__dirname,'../../tests/traderlab.test.cjs');
 const harnessSrc=fs.readFileSync(harnessPath,'utf8');
 const prefix=harnessSrc.slice(0,harnessSrc.indexOf('test("a full market'));
 const harness=new Function('require','__dirname',prefix+'\nreturn terminal;')(require,path.dirname(harnessPath));
 const web=harness(),native=createSession(2026);
 web.run("reset();matchState();buyTrade('buy','GOOGL',1000);advance(105)");
 native.trade('GOOGL','buy',1000);native.advance(105);
 const local=native.snapshot();
 const remote=JSON.parse(web.run("JSON.stringify({nav:navBuy(),bankPnl:navBank(),benchmark:bench(),stocks:STOCKS.map(k=>mid(k.id)),rfqs:s.rfqs.filter(r=>r.state==='open')})"));
 assert.equal(local.nav,remote.nav);assert.equal(local.bankPnl,remote.bankPnl);assert.equal(local.benchmark,remote.benchmark);
 assert.deepEqual(local.stocks.map(k=>k.price),remote.stocks);assert.deepEqual(local.rfqs,remote.rfqs);
});

const {test}=require("node:test");
const assert=require("node:assert/strict");
const {aggregate}=require("../docs/traderlab/candles.js");
test("Opening mark, intrabar extremes, exact boundaries and partial candles",()=>{
  assert.deepEqual(aggregate([140],5),[]);
  assert.throws(()=>aggregate([1,2],0),RangeError);
  assert.deepEqual(aggregate([100,110,90,96,98,101],5),[
    {t:0,end:5,open:100,high:110,low:90,close:101}
  ]);
  assert.deepEqual(aggregate([100,110,90,96,98,101,108,99],5)[1],
    {t:5,end:7,open:101,high:108,low:99,close:99});
});
test("All intervals cover every second of a full session without altering prices",()=>{
  const data=Object.freeze(Array.from({length:1801},(_,i)=>100+Math.sin(i)));
  for(const seconds of [5,15,30,60]){
    const bars=aggregate(data,seconds);
    assert.equal(bars.length,1800/seconds);
    assert.equal(bars.at(-1).close,data.at(-1));
    for(const [i,b] of bars.entries()){
      assert.equal(b.open,i?bars[i-1].close:data[0]);
      assert.equal(b.high,Math.max(...data.slice(b.t,b.end+1)));
      assert.equal(b.low,Math.min(...data.slice(b.t,b.end+1)));
    }
  }
});
test("incremental candles reproduce full aggregation across jumps and resets",()=>{
  const {aggregate,extend}=require("../docs/traderlab/candles.js");
  for(const period of [5,15,30,60]){
    let bars=[];
    const prices=Array.from({length:1801},(_,i)=>10+Math.sin(i));
    for(const end of [1,3,6,9,31,66,1000,1801,4]){
      const series=prices.slice(0,end);
      bars=extend(bars,series,period);
      assert.deepEqual(bars,aggregate(series,period));
    }
  }
});

const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const fs=require("node:fs"),path=require("node:path");
const read=name=>fs.readFileSync(path.join(__dirname,"../docs/"+name+".js"),"utf8");
const context=vm.createContext({URL,DOMParser:class{parseFromString(s){return {body:{textContent:s.replaceAll("&amp;","&")}}}}});
vm.runInContext(["instruments","instrument-news","market-update"].map(read).join("\n"),context);
const {profiles,rank,extend}=vm.runInContext("({profiles:instrumentProfiles,rank:instrumentNews.rankStories,extend:marketUpdate.extend})",context);
test("refresh universe matches the existing watchlist, including fund classifications",()=>{
 const manifest=require("../deploy/market_symbols.json");
 assert.deepEqual(Object.keys(manifest).sort(),Object.keys(profiles).sort());
 for(const [symbol,stock] of Object.entries(manifest))assert.equal(stock,["Stock","Depositary receipt"].includes(profiles[symbol].kind));
});
test("relevance removes accessories, stale items and syndication while retaining ETF benchmarks",()=>{
 const now=Date.now(),story=(title,i)=>({title,time:now,url:"https://example.com/"+i});
 const title="Apple reports higher earnings";
 const rows=[story("48 Best iPhone Cases for Apple",1),story(title,2),story(title+"!",3),story("Earnings from another firm",4),{...story("AAPL sales",5),time:0}];
 assert.equal(rank(rows,"AAPL",now).length,1);
 assert.equal(rank(rows,"AAPL",now)[0].title,title);
 assert.equal(rank([story("S&P 500 gains on Fed outlook",1)],"SPY",now).length,1);
 assert.equal(rank([story("Visa stock rises",1),story("V shaped market recovery",2)],"V",now).length,1);
});
test("OHLCV refresh keeps long ranges, respects date order and never mutates history",()=>{
 const base=Date.parse("2026-09-01T13:30:00Z")/1000;
 const row=t=>[t,10,12,9,11,30],old={"1d":[row(base)],"1mo":[row(base)],"1wk":[row(base)]};
 const daily=Array.from({length:80},(_,i)=>row(base+i*86400));
 const minute=Array.from({length:30},(_,i)=>row(daily.at(-1)[0]+i*60));
 const out=extend(old,{daily,minute});
 assert.equal(out.history.length,2);assert.equal(out.history[0][5],450);
 assert.equal(out.data["5m"].length,6);assert.equal(old["1d"].length,1);
 assert.equal(extend(old,{daily,minute:[row(base)]}),null);
});
const {triggered,multiples}=vm.runInContext('marketUpdate',context);
test("daily move, stale closes, missing windows and seven day boundary",()=>{
 const now=new Date().toISOString().slice(0,10),q={date:now,close:20,change:-4};
 for(const [mode,target] of [["above",20],["below",20],["move",4]])
   assert.ok(triggered(q,{mode,target},now));
 assert.equal(triggered({...q,date:"2020-01-01"},{mode:"above",target:10},now),false);
 const earnings={mode:"earnings"};
 assert.ok(!triggered(q,earnings,now));
 q.calendar={start:"2027-01-10",finish:"2027-01-24"};
 assert.ok(triggered(q,earnings,"2027-01-03"));
 for(const day of ["2027-01-02","2027-01-25"])assert.ok(!triggered(q,earnings,day));
});
test("annual valuation excludes negative or missing earnings",()=>{
 assert.deepEqual([...multiples({close:80,year:{eps:4,sales:100,net:12}})],["20.0×","5.00%","12.0%"]);
 for(const eps of [-1,0,undefined])assert.deepEqual([...multiples({close:80,year:{eps}})],["—","—","—"]);
});

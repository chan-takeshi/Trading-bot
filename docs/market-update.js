"use strict";
const marketUpdate=(()=>{
  const day=t=>new Date(t*1000).toISOString().slice(0,10);
  const date=iso=>new Date(iso+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  const money=n=>"$"+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const pct=n=>(n>0?"+":"")+n.toFixed(2)+"%";
  const aged=iso=>Date.now()-Date.parse(iso+"T21:00:00Z")>4*86400000;
  let quotes={},current=null;
  async function load(symbol,signal){
    let data=null;
    try{
      const r=await fetch("/api/market"+(symbol?"?symbol="+encodeURIComponent(symbol):""),{cache:"no-store",signal:AbortSignal.any([signal,AbortSignal.timeout(5000)])});
      if(r.ok)data=await r.json();
    }catch{}
    if(signal.aborted)return;
    if(!symbol){quotes=data||quotes;return;}
    current=data?.quote?.symbol===symbol?data:null;
  }
  function group(rows,key){
    const result=[];let prev;
    for(const r of rows){
      const k=key(r[0]);
      if(k!==prev){result.push(r.slice());prev=k;continue;}
      const bar=result.at(-1);
      bar[2]=Math.max(bar[2],r[2]);bar[3]=Math.min(bar[3],r[3]);bar[4]=r[4];bar[5]+=r[5];
    }
    return result;
  }
  function extend(data,update){
    const daily=update.daily;
    if(!daily?.length||!update.minute?.length||day(daily.at(-1)[0])!==day(update.minute.at(-1)[0])||
       day(daily.at(-1)[0])<day(data["1d"].at(-1)[0]))return null;
    const month=t=>day(t).slice(0,7);
    const week=t=>Math.floor((t/86400+3)/7);
    const merged={...data,"1d":daily,"1m":update.minute,"5m":group(update.minute,t=>Math.floor(t/300))};
    for(const [id,key] of [["1wk",week],["1mo",month]]){
      const recent=group(daily,key);
      if(recent.length<2)return null;
      const boundary=key(recent[1][0]);
      merged[id]=data[id].filter(r=>key(r[0])<boundary).concat(recent.slice(1));
    }
    return {data:merged,history:group(update.minute,t=>Math.floor(t/900))};
  }
  function latest(symbol){return current?.quote.symbol===symbol?current:null;}
  function list(){
    for(const link of document.querySelectorAll(".ticker-link[data-ticker]")){
      const q=quotes[link.dataset.ticker];
      if(!q||link.querySelector(".qh-close"))continue;
      const line=document.createElement("small");
      line.className="qh-close";
      line.textContent=money(q.close)+" · "+pct(q.change)+" · "+date(q.date)+(aged(q.date)?" · delayed":"");
      link.querySelector("span").append(line);
    }
  }
  function mount(main,symbol){
    if(!symbol){
      const groups=main.querySelector("#groups");
      if(!groups)return;
      const info=document.createElement("p");
      info.className="qh-stamp";
      info.textContent=Object.keys(quotes).length?"USD · Last close and change from previous session · Yahoo Finance":"Closing prices unavailable. Open a profile for archived data.";
      groups.before(info);list();
      new MutationObserver(list).observe(groups,{childList:true});
      return;
    }
    const data=latest(symbol),intro=main.querySelector(".profile-intro");
    if(!intro)return;
    const card=document.createElement("section");card.className="qh-brief";
    intro.after(card);
    function add(tag,copy,cls){
      const el=document.createElement(tag);el.textContent=copy;if(cls)el.className=cls;card.append(el);return el;
    }
    if(!data){add("p","Refresh unavailable. The dated archive is shown below.");return;}
    const q=data.quote,rows=data.daily;
    add("p",(aged(q.date)?"Delayed close":"Session close")+" · "+date(q.date)+" · Yahoo Finance","qh-stamp");
    add("h2",money(q.close)+"  "+pct(q.change));
    const sample=rows.slice(-252),peak=Math.max(...sample.map(r=>r[4]));
    const change=n=>100*(q.close/rows.at(-1-n)[4]-1);
    if(rows.length>20){
      const recent=change(20);
      add("p","Over 20 sessions, "+symbol+(recent<0?" fell ":" gained ")+Math.abs(recent).toFixed(2)+"%. It closed "+(100*(1-q.close/peak)).toFixed(2)+"% below its highest close in the last "+sample.length+" sessions.");
    }
    if(Number.isFinite(data.relative)){
      add("p","Against SPY over the same dates, "+symbol+" "+(data.relative<0?"trailed by ":"led by ")+Math.abs(data.relative).toFixed(2)+" percentage points. Price returns exclude distributions.");
    }
    if(!data.minute)add("p","Intraday update unavailable. The chart uses the dated archive.");
    const f=data.report;
    if(!f)return;
    add("h3",f.disclosure?"Latest issuer disclosure":(f.form==="10-Q"?"Quarter":"Year")+" ended "+date(f.end));
    const usd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:2});
    for(const [label,pair] of [["Revenue",f.sales],["Net income",f.net]]){
      if(!pair)continue;
      const [old,value]=pair;
      add("p",label+" "+usd.format(value)+(old>0?" · "+pct(100*(value/old-1))+" year on year":old!==null?" · previously "+usd.format(old):""));
    }
    if(f.net&&f.sales?.[1]>0){
      const margin=100*f.net[1]/f.sales[1];
      const delta=f.sales[0]>0&&f.net[0]!==null?margin-100*f.net[0]/f.sales[0]:null;
      add("p","Net margin was "+margin.toFixed(1)+"%"+(delta===null?".":", "+(delta>=0?"up ":"down ")+Math.abs(delta).toFixed(1)+" percentage points year on year."));
    }
    const a=add("a","SEC "+f.form+" · filed "+date(f.filed)+" ↗");
    a.href=f.link;a.target="_blank";a.rel="noopener noreferrer";
  }
  return {load,latest,extend,list,mount};
})();

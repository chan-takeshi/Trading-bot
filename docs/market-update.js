"use strict";
const marketUpdate=(()=>{
  const day=t=>new Date(t*1000).toISOString().slice(0,10);
  const date=iso=>new Date(iso+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  const money=n=>"$"+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const pct=n=>(n>0?"+":"")+n.toFixed(2)+"%";
  const aged=iso=>Date.now()-Date.parse(iso+"T21:00:00Z")>4*86400000;
  let quotes={},current=null;
  async function load(symbol,signal){
    const summary=symbol?load(null,signal):null;
    let data=null;
    try{
      const r=await fetch("/api/market"+(symbol?"?symbol="+encodeURIComponent(symbol):""),{cache:"no-store",signal:AbortSignal.any([signal,AbortSignal.timeout(5000)])});
      if(r.ok)data=await r.json();
    }catch{}
    await summary;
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
  function add(parent,tag,text,cls){
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    parent.append(el);
    return el;
  }
  function select(parent,label,items){
    const box=add(parent,"label",label);
    const input=add(box,"select");
    for(const [key,name] of items)add(input,"option",name).value=key;
    return input;
  }
  const compact=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:2});
  const margin=y=>y.sales>0&&Number.isFinite(y.net)?100*y.net/y.sales:null;
  function multiples(q){
    const y=q.year,valid=y.eps>0&&q.close>0;
    return [valid?(q.close/y.eps).toFixed(1)+"×":"—",valid?(100*y.eps/q.close).toFixed(2)+"%":"—",
      margin(y)!=null?margin(y).toFixed(1)+"%":"—"];
  }
  function financials(box,years){
    add(box,"h3","Annual financials");
    const metrics=[["sales","Revenue"],["net","Net income"],["eps","Diluted EPS"],["margin","Net margin"]];
    const metric=select(box,"Chart metric",metrics.filter(([k])=>years.some(y=>Number.isFinite(k==="margin"?margin(y):y[k]))));
    const value=add(box,"output","","q4-value");
    const plot=add(box,"div",null,"q4-plot");
    let selected=years.length-1;
    function draw(){
      plot.replaceChildren();
      const k=metric.value;
      const nums=years.map(y=>k==="margin"?margin(y):y[k]);
      const points=nums.filter(Number.isFinite);
      const hi=Math.max(0,...points),lo=Math.min(0,...points),span=hi-lo||1;
      const baseline=100*hi/span;
      const fmt=n=>!Number.isFinite(n)?"Unavailable":k==="margin"?n.toFixed(1)+"%":k==="eps"?money(n):compact.format(n);
      function inspect(i){
        selected=i;
        value.textContent=date(years[i].end)+" · "+fmt(nums[i]);
        Array.from(plot.children).forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
      }
      years.forEach((y,i)=>{
        const n=nums[i],b=add(plot,"button");
        b.type="button";b.setAttribute("aria-label",date(y.end)+" · "+fmt(n));
        const area=add(b,"span",null,"q4-area");
        area.style.setProperty("--zero",baseline+"%");
        if(Number.isFinite(n)){
          const bar=add(area,"span",null,n<0?"q4-neg":"q4-pos");
          bar.style.top=(baseline-100*Math.max(0,n)/span)+"%";
          bar.style.height=(100*Math.abs(n)/span)+"%";
        }else area.textContent="—";
        add(b,"span",y.end.slice(0,4));
        b.onclick=b.onfocus=b.onpointerenter=()=>inspect(i);
      });
      inspect(selected);
    }
    metric.onchange=draw;draw();
    add(box,"p","SEC annual filings · Select a fiscal year to inspect its value. Dashes indicate missing data.");
  }
  function compare(box,symbol){
    const options=Object.keys(quotes).filter(k=>k!==symbol&&quotes[k].year).sort();
    if(!options.length)return;
    add(box,"h3","Valuation comparison");
    const peer=select(box,"Compare with",options.map(k=>[k,k]));
    peer.value=options.includes("MSFT")?"MSFT":options.includes("AAPL")?"AAPL":options[0];
    const grid=add(box,"div",null,"q4-grid");
    function draw(){
      grid.replaceChildren();
      const column=q=>[q.symbol,money(q.close),date(q.date),date(q.year.end),Number.isFinite(q.year.eps)?money(q.year.eps):"—",...multiples(q)];
      const left=column(quotes[symbol]),right=column(quotes[peer.value]);
      ["Company","Close","Close date","Year ended","Diluted EPS","P/E","Earnings yield","Net margin"].forEach((label,i)=>{
        add(grid,"span",label);add(grid,"strong",left[i]);add(grid,"strong",right[i]);
      });
    }
    peer.onchange=draw;draw();
    add(box,"p","P/E uses the latest annual diluted EPS. Yield is its inverse. Losses and missing EPS have no multiple. Fiscal years differ and subsequent splits can distort comparisons.");
  }
  const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"America/New_York"});
  function calendar(box,symbol){
    const events=Object.values(quotes).filter(q=>q.calendar&&(!symbol||q.symbol===symbol));
    if(!events.length)return;
    const section=add(box,symbol?"section":"details");
    add(section,symbol?"h3":"summary","Earnings calendar");
    add(section,"p","Estimated windows use last year’s SEC results filing date plus 52 weeks, ±7 days. Filing dates can differ from earnings announcements.");
    const list=add(section,"div",null,"q4-events");
    events.sort((a,b)=>(a.calendar.start||"z").localeCompare(b.calendar.start||"z"));
    for(const {symbol:key,calendar:c} of events){
      const row=add(list,"a");row.href="#watchlist/"+key;
      add(row,"strong",key);
      add(row,"span",c.finish>=today()?"Est. "+date(c.start)+" – "+date(c.finish):"Next window unavailable");
      add(row,"span","Last 8-K results filing · "+date(c.last));
    }
  }
  function triggered(q,rule,now){
    if(!q)return false;
    if(rule.mode==="earnings"){
      const c=q.calendar;
      return !!c&&c.finish>=now&&Date.parse(c.start)<=Date.parse(now)+7*86400000;
    }
    if(aged(q.date))return false;
    if(rule.mode==="above")return q.close>=rule.target;
    if(rule.mode==="below")return q.close<=rule.target;
    return rule.mode==="move"&&Math.abs(q.change)>=rule.target;
  }
  async function alerts(box,symbol,scope,signal){
    const panel=add(box,"section");
    add(panel,"h3","My alerts");
    const status=add(panel,"p","Loading your rules…");
    status.setAttribute("role","status");
    async function request(key,value){
      const r=await fetch("/api/workspace?kind=alerts"+(key?"&slot="+encodeURIComponent(key):""),{
        method:key?"POST":"GET",cache:"no-store",headers:{"X-Signal-Desk-Scope":scope,"Content-Type":"application/json"},
        body:key?JSON.stringify({value}):undefined,signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])});
      if(!r.ok)throw Error();
      const data=await r.json();
      if(data.scope!==scope)throw Error();
      return data.value;
    }
    let rules;
    try{rules=await request();}catch{status.textContent="Alerts unavailable. Reopen the watchlist to retry.";return;}
    const form=add(panel,"form",null,"q4-form");
    const names={above:"Close ≥",below:"Close ≤",move:"Daily move ±",earnings:"Earnings window within 7 days"};
    const tickers=Object.keys(quotes).sort();
    if(!tickers.length){status.textContent="Waiting for prices.";return;}
    const ticker=select(form,"Symbol",tickers.map(k=>[k,k]));
    const mode=select(form,"Alert condition",Object.entries(names));
    const label=add(form,"label"),caption=add(label,"span"),amount=add(label,"input");
    amount.type="number";amount.step="0.01";amount.min="0.01";amount.max="1000000";amount.required=true;
    const submit=add(form,"button","Save alert");submit.type="submit";
    function sync(){
      caption.textContent=mode.value==="move"?"Magnitude (%)":"Price (USD)";
      amount.disabled=label.hidden=mode.value==="earnings";
    }
    function edit(k){
      ticker.value=k;
      mode.lastElementChild.disabled=!quotes[k].calendar;
      mode.value=rules[k]?.mode||"above";
      amount.value=rules[k]?.target??"";
      sync();
    }
    edit(quotes[symbol]?symbol:tickers[0]);
    ticker.onchange=()=>edit(ticker.value);mode.onchange=sync;
    add(panel,"p","One rule per symbol. In-app alerts check the latest saved close or estimated earnings window when you open the watchlist or a profile.");
    const rows=add(panel,"div",null,"q4-events");
    let busy=false;
    async function save(k,v){
      if(busy)return;
      busy=true;submit.disabled=true;
      try{
        await request(k,v);
        if(v)rules[k]=v;else delete rules[k];
        render(v?"Saved "+k+". ":"Removed "+k+". ");
        if(ticker.value===k)edit(k);
      }catch{status.textContent="Could not confirm the change. Reload to check your alerts.";}
      finally{busy=false;submit.disabled=false;}
    }
    form.onsubmit=e=>{e.preventDefault();save(ticker.value,{mode:mode.value,target:amount.disabled?null:Number(amount.value)});};
    function render(message=""){
      rows.replaceChildren();
      const now=today(),keys=Object.keys(rules);
      const hit=k=>triggered(quotes[k],rules[k],now);
      status.textContent=message+(keys.length?keys.filter(hit).length+" triggered · "+keys.length+" saved":"No alerts saved yet.");
      for(const k of keys.sort((a,b)=>Number(hit(b))-Number(hit(a)))){
        const q=quotes[k],r=rules[k],row=add(rows,"div",null,hit(k)?"q4-hit":"");
        const link=add(row,"a",k+" · "+names[r.mode]+(r.target===null?"":r.mode==="move"?r.target+"%":money(r.target)));
        link.href="#watchlist/"+k;
        const text=r.mode==="earnings"?(q?.calendar?.finish>=now?date(q.calendar.start)+" – "+date(q.calendar.finish):"Window unavailable"):
          q?(aged(q.date)?"Delayed · ":"")+money(q.close)+" · "+pct(q.change)+" · "+date(q.date):"No price";
        add(row,"span",(hit(k)?"Triggered · ":"")+text);
        const actions=add(row,"span");
        if(q)add(actions,"button","Edit").onclick=()=>{edit(k);ticker.focus();};
        add(actions,"button","Remove").onclick=()=>save(k,null);
      }
    }
    render();
  }
  function research(anchor,symbol,scope,signal){
    const box=document.createElement("section");box.className="qh-brief q4";
    anchor.after(box);
    if(symbol&&latest(symbol)?.annual?.length){
      financials(box,current.annual);
      if(quotes[symbol]?.year)compare(box,symbol);
    }
    if(symbol)calendar(box,symbol);
    alerts(box,symbol,scope,signal);
    if(!symbol)calendar(box);
  }
  function mount(main,symbol,scope,signal){
    if(!symbol){
      const groups=main.querySelector("#groups");
      if(!groups)return;
      const info=document.createElement("p");
      info.className="qh-stamp";
      info.textContent=Object.keys(quotes).length?"USD · Last close and change from previous session · Yahoo Finance":"Closing prices unavailable. Open a profile for archived data.";
      groups.before(info);list();research(info,null,scope,signal);
      new MutationObserver(list).observe(groups,{childList:true});
      return;
    }
    const data=latest(symbol),intro=main.querySelector(".profile-intro");
    if(!intro)return;
    const card=document.createElement("section");card.className="qh-brief";
    intro.after(card);research(card,symbol,scope,signal);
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
  return {load,latest,extend,list,mount,triggered,multiples};
})();

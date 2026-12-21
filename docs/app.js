
"use strict";
const $=q=>document.querySelector(q), main=$("#main");
const cash=(n,d=2)=>n.toLocaleString("en-US",{style:"currency",currency:"USD",minimumFractionDigits:d,maximumFractionDigits:d});
const pct=n=>(n>0?"+":"")+n.toFixed(2)+"%";
const tone=n=>n<0?"negative":n>0?"positive":"";
const date=(s,opts={day:"numeric",month:"short",year:"numeric"})=>new Date(s+"T12:00Z").toLocaleDateString("en-GB",{...opts,timeZone:"UTC"});
const esc=s=>String(s).replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&#39;"}[c]));
const repo="https://github.com/chan-takeshi/Trading-bot";
const icon=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const options=(pairs,current)=>pairs.map(([k,v])=>`<option value="${k}"${current===k?" selected":""}>${esc(v)}</option>`).join("");
let chosen="memory", period="daily", range="All", showRef=true, cleanup=()=>{};
let query="", group="All", filter="", family="All", sort="default";
let pins=["SPY","QQQ","AAPL","MSFT","GLD","JPM"];
try{
  const list=JSON.parse(localStorage.getItem("signal-lab.pins"));
  if(Array.isArray(list))pins=[...new Set(list)].filter(s=>typeof s==="string"&&Object.hasOwn(watchPrices,s));
}catch{}
const study=()=>comparison[period], model=id=>study().models.find(m=>id===m.id);
const heading=(h,sub,controls="")=>`<div class="heading"><div><h1>${h}</h1><p>${sub}</p></div>${controls}</div>`;
function intro(h){
  const {dates}=study();
  return heading(h,`${period==="daily"?"Daily closes":"Weekly bars by start date"} &nbsp; · &nbsp; ${date(dates[0])} – ${date(dates.at(-1))}`,
    `<div class="actions"><label>${icon("M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18")}<select id="period" aria-label="Study frequency">${options([["daily","Daily replay"],["weekly","Weekly study"]],period)}</select></label><button class="primary btn" id="export">${icon("M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4")}Export CSV</button></div>`);
}
function download(){
  const {models,dates,split}=study();
  const rows=[["Strategy","Family","Frequency","Start","Split","Last bar","Start USD","End USD","Return %","Drawdown %","Volatility %","Sharpe","Fills","Avg exposure %","Early %","Late %","Double cost %"],
    ...models.map(m=>[m.name,m.family,period,dates[0],dates[split],dates.at(-1),comparison.capital,m.end,m.total,m.drawdown,m.volatility,m.sharpe,m.fills,m.exposure,m.early.total,m.late.total,m.stress.total])];
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([rows.map(row=>row.join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  a.download=`signal-lab-${period}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function numbers(pairs){
  return pairs.map(([k,v,c=""])=>`<div><dt>${k}</dt><dd class="${c}">${v}</dd></div>`).join("");
}
function draw(){
  const m=model(chosen), ref=model(chosen==="spy"?"memory":"spy"), {dates}=study();
  const months=range==="All"?0:parseInt(range)*(range.endsWith("Y")?12:1);
  const cut=new Date(dates.at(-1)+"T00:00Z");
  cut.setUTCMonth(cut.getUTCMonth()-months);
  const start=months?dates.findIndex(d=>d>=cut.toISOString().slice(0,10)):0;
  const base=start?m.curve[start-1]:comparison.capital, b=start?ref.curve[start-1]:comparison.capital;
  const data=[base,...m.curve.slice(start)], other=[base,...ref.curve.slice(start).map(n=>n*base/b)];
  const times=[dates[Math.max(0,start-1)],...dates.slice(start)];
  let peak=base,worst=0;
  for(const v of data){peak=Math.max(peak,v);worst=Math.min(worst,(v/peak-1)*100);}
  const diff=data.at(-1)-base;
  $("#balance").textContent=cash(m.end);
  $("#change").className="tag "+tone(diff);
  $("#change").textContent=pct(100*diff/base);
  $("#benchmark").innerHTML=`<i></i>${ref.name} <b>${pct((other.at(-1)/base-1)*100)}</b>`;
  $("#stats").innerHTML=numbers([["Starting value",cash(base,0)],["Net change",(diff>0?"+":"")+cash(diff),tone(diff)],["Max drawdown",pct(worst)],["Exposure (full)",m.exposure.toFixed(1)+"%"]]);
  const box=$("#graph"),svg=$("#plot"),tip=$("#tip");
  const w=box.clientWidth,h=box.clientHeight;
  if(!w||!h)return;
  const right=w-49, bottom=h-30;
  const vals=showRef?[...data,...other]:data;
  const min=Math.min(...vals),max=Math.max(...vals);
  const rough=Math.max(1,(max-min)/4), mag=10**Math.floor(Math.log10(rough));
  const step=mag*([1,1.5,2,2.5,3,4,5,6,8,10].find(f=>f*mag>=rough)||10);
  const lo=Math.floor(min/step-.08)*step,hi=Math.ceil(max/step+.08)*step;
  const x=i=>4+i*(right-4)/(data.length-1),y=v=>14+(hi-v)/(hi-lo)*(bottom-14);
  const path=series=>series.map((v,i)=>(i?"L":"M")+x(i).toFixed(2)+" "+y(v).toFixed(2)).join("");
  let grid="";
  for(let v=lo;v<=hi+.01;v+=step)grid+=`<path stroke="#e1e7f0" stroke-dasharray="3 4" d="M4 ${y(v)}H${right}"/><text x="${w-1}" text-anchor="end" y="${y(v)+4}">$${Number((v/1000).toFixed(2))}k</text>`;
  const ticks=w<460?4:7;
  for(let k=0;k<ticks;k++){
    const i=Math.round((data.length-1)*k/(ticks-1));
    const opts=months&&months<=3?{month:"short",day:"numeric"}:{month:"short",year:"2-digit"};
    grid+=`<text x="${x(i)}" y="${h-5}" text-anchor="${k===0?"start":k===ticks-1?"end":"middle"}">${date(times[i],opts)}</text>`;
  }
  svg.setAttribute("viewBox",`0 0 ${w} ${h}`);
  svg.innerHTML=`<defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#225fff" stop-opacity=".23"/><stop offset="1" stop-color="#225fff" stop-opacity=".012"/></linearGradient></defs>${grid}
    <path fill="url(#wash)" d="${path(data)}L${right} ${bottom}H4Z"/>
    ${showRef?`<path class="reference" d="${path(other)}" fill="none" stroke="#8496b4" stroke-width="1.8" stroke-dasharray="5 4"/>`:""}
    <path class="equity" d="${path(data)}" stroke="#225ffc" fill="none" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${right}" cy="${y(data.at(-1))}" r="5" fill="#225ffc" stroke="white" stroke-width="2"/>
    <g id="marker" visibility="hidden"><path stroke="#8396b6" stroke-dasharray="3 3" d="M0 14V${bottom}"/><circle r="5" fill="#225ffc" stroke="white" stroke-width="2"/></g>`;
  const marker=$("#marker");let current=data.length-1;
  function inspect(i){
    current=Math.max(0,Math.min(i,data.length-1));
    const pos=x(current);
    marker.setAttribute("visibility","visible");marker.setAttribute("transform",`translate(${pos},0)`);
    marker.querySelector("circle").setAttribute("cy",y(data[current]));
    tip.hidden=false;
    tip.innerHTML=`<b>${date(times[current])}${!current&&!start?" · Open":""}</b><span>${m.name} <strong>${cash(data[current])}</strong></span>${showRef?`<span>${ref.name} <strong>${cash(other[current])}</strong></span>`:""}`;
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,pos>w/2?pos-tip.offsetWidth-12:pos+12))+"px";
    box.setAttribute("aria-valuenow",current);box.setAttribute("aria-valuetext",tip.innerText);
  }
  const hide=()=>{marker.setAttribute("visibility","hidden");tip.hidden=true;};
  hide();
  box.setAttribute("aria-valuemax",current);box.setAttribute("aria-valuenow",current);
  box.setAttribute("aria-valuetext",`${date(times.at(-1))} ${cash(data.at(-1))}`);
  box.onpointermove=box.onpointerdown=e=>inspect(Math.round((e.clientX-box.getBoundingClientRect().left-4)/(right-4)*(data.length-1)));
  box.onpointerleave=box.onblur=hide;box.onfocus=()=>inspect(current);
  box.onkeydown=e=>{
    const moves={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:data.length-1};
    if(Object.hasOwn(moves,e.key)){e.preventDefault();inspect(moves[e.key]);}
    if(e.key==="Escape")hide();
  };
}

function quote(s,compact=false){
  const p=instrumentProfiles[s],prices=watchPrices[s],latest=prices.at(-1);
  const change=(latest/prices[0]-1)*100,low=Math.min(...prices),spread=Math.max(...prices)-low||1;
  const pts=prices.map((v,i)=>`${(i*78/(prices.length-1)).toFixed(1)},${(28-24*(v-low)/spread).toFixed(1)}`).join(" ");
  const short={SPY:"S&P 500 ETF",QQQ:"Nasdaq-100",GLD:"SPDR Gold",JPM:"JPMorgan",IWM:"Russell 2000"};
  const pin=`<button data-pin="${s}" aria-label="${pins.includes(s)?"Unpin":"Pin"} ${s}" aria-pressed="${pins.includes(s)}">${icon("m12 2 3.1 6.3 7 1-5 4.9 1.2 6.9-6.3-3.3-6.3 3.3 1.2-6.9-5-4.9 7-1z")}</button>`;
  return `<div class="instrument">${compact?"":pin}<a href="#watchlist/${s}" class="quote">
    <span class="asset"><b>${s}</b><small>${esc(compact?(short[s]||p.name):p.name)}</small></span>
    ${compact?"":`<span class="kind">${p.kind}</span>`}
    <svg class="spark ${tone(change)}" viewBox="0 0 78 32" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/></svg>
    <span class="prices"><b>${cash(latest)}</b><small class="${tone(change)}">${pct(change)}</small></span></a></div>`;
}
function results(rows,compact=false){
  const headings=compact?["Strategy","Return","Max drawdown","Sharpe","Double cost"]:["Strategy","Return","Max drawdown","Sharpe","Fills","Early","Late","Double cost"];
  return `<div class="scroller"><table class="${compact?"compact":""}"><thead><tr>${headings.map(k=>`<th scope="col">${k}</th>`).join("")}<th aria-label="Details"></th></tr></thead><tbody>${rows.map(m=>`<tr data-model="${m.id}">
    <th scope="row"><button class="model-name">${m.name}</button><small>${m.family}</small></th><td class="${tone(m.total)}">${pct(m.total)}</td><td>${pct(m.drawdown)}</td><td>${m.sharpe?.toFixed(2)??"—"}</td>
    ${compact?"":`<td>${m.fills}</td><td>${pct(m.early.total)}</td><td>${pct(m.late.total)}</td>`}
    <td>${pct(m.stress.total)}</td><td>${icon("m9 6 6 6-6 6")}</td></tr>`).join("")}</tbody></table></div>`;
}
function details(id){
  const m=model(id), d=$("#details");
  d.innerHTML=`<div class="row"><span>${m.family} · ${period==="daily"?"Daily replay":"Weekly study"}</span><button aria-label="Close" id="close">×</button></div><h2>${m.name}</h2><p>${m.rule}</p>
  <dl>${numbers([["Total return",pct(m.total)],["Max drawdown",pct(m.drawdown)],["Ending value",cash(m.end)],["Fills",m.fills],["Annual volatility",m.volatility.toFixed(2)+"%"],["Sharpe ratio",m.sharpe?.toFixed(2)??"—"],["Early return",pct(m.early.total)],["Late return",pct(m.late.total)],["Double cost",pct(m.stress.total)],["Avg. exposure",m.exposure.toFixed(1)+"%"]])}</dl>
  <p class="note">Later period starts ${date(study().dates[study().split])}. ${id==="memory"?`${m.skipped} entries blocked by memory.`:""}</p><button class="btn primary" id="load-model">View on chart</button>`;
  $("#close").onclick=()=>d.close();
  $("#load-model").onclick=()=>{d.close();chosen=id;range="All";showRef=true;if(location.hash==="#overview")render();else location.hash="overview";};
  d.showModal();
}
function overview(){
  const ranges=period==="daily"?["1M","3M","6M","All"]:["1Y","3Y","5Y","All"];
  const featured=[...new Set([chosen,"memory","raw","spy","active","balanced"])].slice(0,5);
  main.innerHTML=intro("Portfolio overview")+`
  <div class="layout">
    <section class="panel performance">
      <div class="row top"><span>Portfolio value</span><div class="ranges" aria-label="Chart range" role="group">${ranges.map(r=>`<button data-range="${r}" aria-pressed="${r===range}">${r}</button>`).join("")}</div></div>
      <div class="amount"><strong id="balance"></strong><span id="change"></span></div>
      <div class="legend"><label><i></i><select id="picker" aria-label="Chart strategy">${options(study().models.map(m=>[m.id,m.name]),chosen)}</select></label>
      <button id="benchmark" aria-pressed="${showRef}" title="Toggle comparison"></button></div>
      <div id="graph" role="slider" tabindex="0" aria-valuemin="0" aria-label="Portfolio value. Use left and right keys to inspect values."><svg id="plot" aria-hidden="true"></svg><div id="tip" hidden></div></div>
      <dl id="stats"></dl>
    </section>
    <aside class="panel focus-list">
      <div class="row"><h2>Watchlist</h2><a href="#watchlist">View all</a></div>
      <div class="row light"><span>Symbol</span><span>Last close / 1M</span></div>
      <div class="quotes">${pins.slice(0,6).map(s=>quote(s,true)).join("")||'<p>Pin symbols from the <a href="#watchlist">full watchlist</a> to see them here.</p>'}</div>
      <p class="note">Prices as of 7 Dec 2026</p>
    </aside>
  </div>
  <section class="panel compare"><div class="row section-head"><h2>Strategy comparison</h2><a href="#backtests">View all 28</a></div>
    ${results(featured.map(model),true)}
    <p class="context">${period==="daily"?"Daily results start at $50,000 and include 0.05% per fill.":"Weekly rules use different indicator periods. Dates mark the first session of each week."} Double cost uses 0.10% per fill. <a href="#strategy">How it works</a></p></section>
  <dialog id="details" aria-label="Strategy details"></dialog>`;
  const picker=$("#picker"), measure=document.createElement("span");
  measure.textContent=picker.selectedOptions[0].text;measure.className="measure";
  picker.parentNode.append(measure);picker.style.width=(Math.ceil(measure.getBoundingClientRect().width)+32)+"px";measure.remove();
  picker.onchange=()=>{chosen=picker.value;cleanup();overview();$("#picker").focus({preventScroll:true});};
  $("#benchmark").onclick=e=>{showRef=!showRef;e.currentTarget.setAttribute("aria-pressed",showRef);draw();};
  const buttons=document.querySelectorAll(".ranges button");
  buttons.forEach(btn=>btn.onclick=()=>{range=btn.dataset.range;buttons.forEach(b=>b.setAttribute("aria-pressed",btn===b));draw();});
  const observer=new ResizeObserver(()=>{if($("#graph"))draw();});
  observer.observe($("#graph"));cleanup=()=>observer.disconnect();draw();
}
function search(placeholder,value){
  return `<label class="search">${icon("M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6")}<input id="find" type="search" placeholder="${placeholder}" aria-label="${placeholder}" value="${esc(value)}"></label>`;
}
function backtests(){
  const {dates,split,models}=study();
  const families=["All",...new Set(models.map(m=>m.family))];
  main.innerHTML=intro("Backtests")+`<section class="panel compare">
    <div class="filters">${search("Find a strategy",filter)}
    <select id="family" aria-label="Strategy family">${options(families.map(f=>[f,f==="All"?"All families":f]),family)}</select>
    <select id="sort" aria-label="Sort results">${options(Object.entries({default:"Default order",total:"Highest return",drawdown:"Smallest drawdown",sharpe:"Highest Sharpe",late:"Highest late return",stress:"Highest double-cost return"}),sort)}</select></div>
    <p class="context" id="count" aria-live="polite"></p><div id="matrix"></div>
    <p class="context">Early and late returns split at ${date(dates[split])}, carrying holdings forward. Double cost uses 0.10% per fill. Select a model for its rules and chart. <a href="#strategy">Methodology</a></p>
  </section><dialog id="details" aria-label="Strategy details"></dialog>`;
  function update(){
    const rows=models.filter(m=>(family==="All"||family===m.family)&&`${m.name} ${m.family} ${m.rule}`.toLowerCase().includes(filter.trim().toLowerCase()));
    const metric=m=>m[sort]?.total??m[sort]??-Infinity;
    if(sort!=="default")rows.sort((a,b)=>metric(b)-metric(a));
    $("#matrix").innerHTML=rows.length?results(rows):'<p class="context">No matches. Try another filter.</p>';
    $("#count").textContent=`${rows.length} of 28 models · $50,000 start · 0.05% per fill · Later period from ${date(dates[split])}`;
  }
  $("#find").oninput=e=>{filter=e.target.value;update();};
  $("#sort").onchange=e=>{sort=e.target.value;update();};
  $("#family").onchange=e=>{family=e.target.value;update();};
  update();
}
function watchlist(){
  main.innerHTML=heading("Watchlist","60 symbols · 7 Dec 2026 close · One-month price change")+`
    <section class="panel catalogue"><div class="filters">${search("Search by ticker or name",query)}
      <select id="group" aria-label="Filter instruments">${options(["All","Pinned","Stocks","Funds"].map(k=>[k,k==="All"?"All instruments":k]),group)}</select></div>
      <p class="context" id="count" aria-live="polite"></p><div id="instruments"></div></section>`;
  function update(){
    const symbols=Object.keys(instrumentProfiles).filter(s=>{
      const p=instrumentProfiles[s],stock=["Stock","Depositary receipt"].includes(p.kind);
      return (group==="All"||(group==="Pinned"?pins.includes(s):(group==="Stocks")===stock))&&`${s} ${p.name} ${p.focus}`.toLowerCase().includes(query.trim().toLowerCase());
    });
    if(group==="Pinned")symbols.sort((a,b)=>pins.indexOf(a)-pins.indexOf(b));
    $("#instruments").innerHTML=symbols.map(s=>quote(s)).join("")||'<p class="context">No matching instruments. Try another filter.</p>';
    $("#count").textContent=`${symbols.length} instruments · Your first six stars appear on Overview.`;
  }
  $("#find").oninput=e=>{query=e.target.value;update();};
  $("#group").onchange=e=>{group=e.target.value;update();};
  $("#instruments").onclick=e=>{
    const btn=e.target.closest("[data-pin]");if(!btn)return;
    const s=btn.dataset.pin;
    if(pins.includes(s))pins=pins.filter(p=>p!==s);else pins.unshift(s);
    update();
    try{localStorage.setItem("signal-lab.pins",JSON.stringify(pins));}catch{$("#count").textContent="Pinned in this tab only. Browser storage is unavailable.";}
    ($(`[data-pin="${s}"]`)||$("#group")).focus({preventScroll:true});
  };
  update();
}

let loading;
function loadCharts(){
  const script=src=>new Promise((ok,fail)=>{
    const node=document.createElement("script");
    node.src=src;node.onload=ok;node.onerror=fail;document.head.append(node);
  });
  if(!loading)loading=(async()=>{
    if(typeof instrumentBars==="undefined")await script("instrument-bars.js");
    if(typeof instrumentChart==="undefined")await script("instrument-chart.js?v=5");
  })().catch(error=>{loading=null;throw error;});
  return loading;
}
function instrument(s){
  const p=instrumentProfiles[s];
  main.innerHTML='<a class="trail" href="#watchlist">All instruments</a>'+
    heading(`${s} <span>${cash(watchPrices[s].at(-1))}</span>`,`${esc(p.name)} · ${p.kind} · 7 Dec 2026`)+`
    <section class="panel" id="candles">Loading price history…</section>
    <div class="layout profile"><article class="panel prose"><h2>About ${s}</h2><p>${esc(p.about)}</p><h3>What moves the price</h3><p>${esc(p.drivers)}</p>
    <h3>Role in the strategy</h3><p>${esc(p.role)}</p>
    <a href="${esc(p.reference)}" target="_blank" rel="noopener noreferrer">Instrument reference</a></article>
    <section class="panel news"><div class="row"><h2>News</h2><button id="news-refresh" class="btn">Refresh</button></div>
    <p id="news-status" class="note" role="status"></p><ul id="news-list"></ul></section></div>`;
  const target=$("#candles");let dispose;
  loadCharts().then(()=>{if(target.isConnected)dispose=instrumentChart.mount(target,s);}).catch(()=>{
    target.textContent="Price history could not load. ";const retry=document.createElement("button");retry.textContent="Try again";retry.onclick=render;target.append(retry);
  });
  $("#news-refresh").onclick=()=>instrumentNews.load(s,true);instrumentNews.load(s);
  cleanup=()=>{instrumentNews.stop();dispose?.();};
}
function guide(){
  main.innerHTML=heading("Strategy guide","How the daily paper bot makes decisions.")+`
    <div class="guide"><article class="panel prose"><h2>Portfolio allocation</h2>
      <div class="allocation"><span>50% SPY</span><span>50% active</span></div>
      <p>Half the account tracks SPY. The bot rebalances when the weight drifts by more than five percentage points. The other half can buy stocks and ETFs or stay in cash.</p>
      <h3>Find an entry</h3><p>Rank eligible symbols by their 252-session return. In the top half, look for a close above the 200-day average that has just recovered above the lower Bollinger band. The band sits two standard deviations below the 20-day average.</p>
      <h3>Limit the order</h3><p>Use the smallest of available cash, a 20% active position cap and the size that risks 1% of active capital at a stop three average true ranges below entry. A gap through the stop can cause a larger loss.</p>
      <h3>Consult memory</h3><p>Wait 20 calendar days after the latest closed loss on a symbol. Skip a similar setup with at least four losses, more losses than wins and negative combined profit. The replay reads only baseline trades closed before the signal date.</p>
      <h3>Exit</h3><p>Sell on a stop, a close below the long average or a downward cross of the 20-day and 50-day exponential averages. The core is exempt from these exits.</p>
    </article>
    <aside><section class="panel prose"><h2>Run the paper bot</h2><p>Use Python 3.11 or later. Install the project dependencies and run a dry check before connecting an Alpaca paper account.</p>
      <pre>python -m pip install -r requirements.txt
python bot.py --dry-run</pre>
      <a class="btn primary" href="${repo}#getting-started" target="_blank" rel="noopener">Setup on GitHub</a></section>
      <section class="panel prose"><h2>Try the simulator</h2><p>Manage a portfolio or quote prices to clients. Practice uses fictional prices and local session saves.</p><a class="btn" href="#simulator">Open simulator</a></section>
    </aside></div>
    <article class="panel prose method"><h2>Reading the results</h2>
      <p>Every model starts with $50,000. Signals use completed bars and orders fill at the next open. The study charges 0.05% per fill, then repeats at 0.10%. Returns include open positions at their final close. Cash earns no interest. There is no separate dividend or tax adjustment.</p>
      <details open><summary>Daily and weekly studies</summary><p>The daily study has 251 sessions after warm-up. The weekly study uses 471 completed weeks, with 40 weeks for the trend, 4 and 10 for the EMA pair and 52 for ranking. Bands and volatility stops keep 20 and 14 observations respectively. Weekly results cannot establish how a daily strategy traded between weekly closes.</p></details>
      <details><summary>Risk and performance</summary><p>Max drawdown is the largest decline from a prior peak, including starting cash. Sharpe divides average returns by their standard deviation and scales by the square root of 252 or 52, assuming a zero risk-free rate. Exposure is the average fraction invested at each close. The benchmark is rebased to the selected model’s opening value when you zoom.</p></details>
      <details><summary>Limitations</summary><p>Positions carry across each historical split. The fixed watchlist, short daily sample and number of comparisons can make a lucky outcome look stronger. Historical simulations do not forecast future profits. The dashboard has no connection to a brokerage account.</p></details>
      <details><summary>Earlier allocation and memory studies</summary><p>These previously reported 2016–2026 annualised returns and drawdowns use a different daily price history.</p>
      <label>SPY weight <select id="allocation">${options([0,25,50,75,100].map((n,i)=>[i,n+"%"]),2)}</select></label><p id="old" aria-live="polite"></p>
      <p>The separate November 2017 to November 2026 report recorded $156,999 with memory and $148,697 without, from $50,000. Those figures were not reproduced in this study.</p></details>
      <p><a href="${repo}/tree/main/research" target="_blank" rel="noopener">Study notes and reproducible code</a></p></article>`;
  const allocation=$("#allocation");
  allocation.onchange=()=>{const i=+allocation.value;$("#old").textContent=`Annualised return ${[9.8,11.4,12.8,14.1,15.2][i]}% · Max drawdown −${[13,17,22,28,34][i]}%`;};
  allocation.onchange();
}
const routes={overview,backtests,watchlist,strategy:guide,simulator:()=>{}};
const aliases={home:"overview",method:"strategy",replays:"backtests",start:"strategy",charts:"watchlist",plan:"strategy",faq:"strategy",tour:"strategy"};
function render(){
  cleanup();cleanup=()=>{};
  const [key,requested]=location.hash.slice(1).split("/");
  const page=Object.hasOwn(routes,key)?key:Object.hasOwn(aliases,key)?aliases[key]:"overview";
  const symbol=page==="watchlist"&&requested&&Object.hasOwn(instrumentProfiles,requested.toUpperCase())?requested.toUpperCase():null;
  document.title=(symbol||({overview:"Portfolio overview",backtests:"Backtests",watchlist:"Watchlist",strategy:"Strategy guide",simulator:"Simulator"})[page])+" · Signal Lab";
  document.querySelectorAll("header a").forEach(a=>{
    if(a.hash==="#"+page&&!a.classList.contains("brand"))a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
  const sim=$("#sim"),playing=page==="simulator";
  sim.hidden=!playing;main.hidden=playing;
  document.body.classList.toggle("playing",playing);
  if(playing){
    if(!sim.firstElementChild)sim.innerHTML='<iframe src="traderlab/index.html" title="Signal Lab market simulator"></iframe>';
  }else{
    if(sim.firstElementChild)sim.firstElementChild.contentWindow.postMessage("signal-lab:pause",location.origin==="null"?"*":location.origin);
    if(symbol)instrument(symbol);else routes[page]();
    main.focus({preventScroll:true});
  }
  window.scrollTo(0,0);
}
main.addEventListener("click",e=>{
  const row=e.target.closest("[data-model]");
  if(row)details(row.dataset.model);
  if(e.target.closest("#export"))download();
});
main.addEventListener("change",e=>{
  if(e.target.id==="period"){period=e.target.value;range="All";render();$("#period").focus({preventScroll:true});}
});
window.addEventListener("message",e=>{
  if(e.source===$("#sim iframe")?.contentWindow&&e.origin===location.origin&&e.data==="signal-lab:home")location.hash="overview";
});
$(".skip").onclick=e=>{e.preventDefault();(main.hidden?$("#sim iframe"):main).focus();};
window.addEventListener("hashchange",render);
render();

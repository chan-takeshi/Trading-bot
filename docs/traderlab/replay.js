"use strict";

const newTape = () => ({fills:[],marks:[[0,0,0]]});
function recordDecision(desk,fill,cost) {
  const tape=s.decisionTape?.[desk];
  if(!tape) return;
  if(tape.fills.length===0) labMilestone("first-fill");
  tape.fills.push({t:fill.t,id:fill.id,side:fill.side,qty:fill.qty,price:fill.price,cost,source:fill.source});
  // Inventory and cash have both settled when the execution is recorded.
  const book=desk==="buy"?s.buy:s.bank;
  observeBook(matchState().user[desk],book,desk,false);
}
function recordDecisionMark(desk,pnl) {
  const tape=s.decisionTape?.[desk];
  if(!tape) return;
  const prev=tape.marks.at(-1);
  if(prev[0]!==s.t || prev[1]!==tape.fills.length) tape.marks.push([s.t,tape.fills.length,pnl]);
  else prev[2]=pnl;
}
function worstFall(points) {
  let peak=0,from=0,to=0,loss=0;
  for(let i=1;i<points.length;i++){
    if(points[i][2]>=points[peak][2]) peak=i;
    const drop=points[peak][2]-points[i][2];
    if(drop>loss){loss=drop;from=peak;to=i;}
  }
  return {from,to,loss};
}
function replayLedger(desk,tape,fall,selected=-1,percent=100) {
  let peakGross=0;
  let cash=desk==="buy"?CAPITAL:0,cursor=0,clipped=0;
  const holdings=Object.fromEntries(STOCKS.map(k=>[k.id,{shares:0,cash:0}]));
  const points=[],at={};
  for(const [i,[time,count]] of tape.marks.entries()){
    while(cursor<count){
      const f=tape.fills[cursor],position=holdings[f.id];
      const original=cursor===selected?Math.floor(f.qty*percent/100):f.qty;
      let qty=original;
      const unitCost=f.cost/f.qty;
      if(desk==="buy" && selected>=0 && percent!==100){
        if(f.side==="sell") qty=Math.min(qty,position.shares);
        else qty=Math.min(qty,Math.max(0,Math.floor((cash+.000001)/(f.price+unitCost))));
      }
      if(qty<original) clipped++;
      const signedQty=f.side==="buy"?qty:-qty;
      const flow=-signedQty*f.price-qty*unitCost;
      position.shares+=signedQty;position.cash+=flow;cash+=flow;
      cursor++;
    }
    let value=cash,gross=0;
    const snap={};
    for(const k of STOCKS){
      const mark=s.stocks[k.id].history[time],pos=holdings[k.id],stockValue=pos.shares*mark;
      value+=stockValue;gross+=Math.abs(stockValue);
      if(i===fall.from || i===fall.to) snap[k.id]={shares:pos.shares,mark,pnl:pos.cash+stockValue};
    }
    if(i===fall.from || i===fall.to) at[i]=snap;
    peakGross=Math.max(peakGross,gross);
    points.push([time,count,value-(desk==="buy"?CAPITAL:0)]);
  }
  return {points,at,peakGross,worst:worstFall(points).loss,closing:points.at(-1)[2],window:points[fall.to][2]-points[fall.from][2],clipped};
}
function replayChoices(tape,fall,base) {
  const peak=tape.marks[fall.from],low=tape.marks[fall.to];
  const symbolLoss=k=>base.at[fall.from][k].pnl-base.at[fall.to][k].pnl;
  const worst=STOCKS.map(k=>k.id).sort((a,b)=>symbolLoss(b)-symbolLoss(a))[0];
  // FIFO attribution identifies older fills still contributing to the position at the peak.
  const lots=new Map(STOCKS.map(k=>[k.id,[]]));
  for(let i=0;i<peak[1];i++){
    const f=tape.fills[i],open=lots.get(f.id);
    let qty=f.qty;
    while(qty && open.length && open[0].side!==f.side){
      const used=Math.min(open[0].qty,qty);qty-=used;open[0].qty-=used;
      if(!open[0].qty) open.shift();
    }
    if(qty) open.push({i,side:f.side,qty});
  }
  const indices=[...lots.values()].flat().map(l=>l.i);
  for(let i=peak[1];i<low[1];i++) indices.push(i);
  // Show the largest contributing symbol first; favour orders that added the losing exposure.
  const priority=i=>{
    const f=tape.fills[i],a=base.at[fall.from][f.id],b=base.at[fall.to][f.id];
    const entry=i<peak[1]?a.mark:f.price, sign=f.side==="buy"?1:-1;
    return sign*f.qty*(entry-b.mark)+(i>=peak[1]?f.cost:0);
  };
  indices.sort((a,b)=>Number(tape.fills[b].id===worst)-Number(tape.fills[a].id===worst)||priority(b)-priority(a)||b-a);
  return {indices,worst,symbolLoss};
}
const replayUI={desk:null,session:null,open:false,order:-1,percent:50};
function reviewReplayLink(desk){
  const tape=s.decisionTape?.[desk];
  if(!s.done || !tape?.fills.length) return "";
  return '<button type="button" data-review-fall>Replay decisions</button>';
}
function replayCard(desk) {
  const tape=s.decisionTape?.[desk];
  if(!s.done) return '<div class="lab-help"><h2>Decision replay</h2><p>Finish the session to inspect your largest drawdown and test a smaller order.</p></div>';
  if(!tape) return '<div class="lab-help"><h2>Decision replay</h2><p>This saved run predates decision recording. A new market will record both desks.</p></div>';
  if(replayUI.session!==s || replayUI.desk!==desk) Object.assign(replayUI,{session:s,desk,order:-1,open:false,percent:50});
  const fall=worstFall(tape.marks);
  if(!tape.fills.length) return '<div class="lab-help"><h2>Decision replay</h2><p>There were no fills and no peak-to-trough loss on this desk. Complete a trade or hedge to replay it here.</p></div>';
  const loss=fall.loss>=.005,high=tape.marks[fall.from],low=tape.marks[fall.to];
  const head=`<section class="decision-review qr"><p class="lab-kicker">Decision replay / ${desk==="buy"?"Buy side":"Sell side"}</p>
    <button type="button" class="fall-toggle" data-fall aria-controls="fall-detail" aria-expanded="${replayUI.open}">
    <span>${tape.fills.length} executed ${tape.fills.length===1?"fill":"fills"} · ${loss?"Largest drawdown "+money(fall.loss,2):"No drawdown"}</span><b>${replayUI.open?"Close replay −":"Open replay +"}</b></button>`;
  if(!replayUI.open) return head+'<div id="fall-detail" hidden></div></section>';
  const actual=replayLedger(desk,tape,fall),choices=replayChoices(tape,fall,actual);
  if(tape.marks.at(-1)[1]!==tape.fills.length || !actual.points.every((p,i)=>Math.abs(p[2]-tape.marks[i][2])<.005))
    return head+'<div id="fall-detail">The saved fills do not reproduce this scorecard. Replay is unavailable.</div></section>';
  const focus=choices.indices[0]??0;
  if(!tape.fills[replayUI.order]) replayUI.order=focus;
  const order=replayUI.order,f=tape.fills[order],size=replayUI.percent;
  const alt=replayLedger(desk,tape,fall,order,size);
  const options=tape.fills.map((item,i)=>`<option value="${i}" ${i===order?"selected":""}>#${i+1} · ${formatTime(item.t)} · ${item.side} ${n(item.qty,0)} ${item.id} · ${escapeHTML(item.source)}</option>`).join("");
  const metrics=[["Closing net P&L",actual.closing,alt.closing],["Worst drawdown in full session",actual.worst,alt.worst],
    [desk==="buy"?"Peak gross exposure":"Peak gross inventory",actual.peakGross,alt.peakGross]];
  if(loss) metrics.push(["P&L from original peak to trough",actual.window,alt.window]);
  const comparison=metrics.map(([label,a,b])=>`<tr><th scope="row">${label}</th><td>${money(a,2)}</td><td>${money(b,2)}</td></tr>`).join("");
  const dd=alt.worst-actual.worst,end=alt.closing-actual.closing;
  const reason=Math.abs(dd)<.005?"The worst drawdown was unchanged":`The worst drawdown ${dd<0?"fell":"rose"} by ${money(Math.abs(dd),2)}`;
  const outcome=Math.abs(end)<.005?"Closing P&L was unchanged.":`Closing P&L ${end>0?"rose":"fell"} by ${money(Math.abs(end),2)}.`;
  const tip=size===100?"Choose a smaller size to test how much risk this fill added.":dd<-.005?"On your next run, try splitting a similar order into smaller fills and compare the drawdown.":dd>.005?"This fill helped limit the worst loss. Test a different fill before reducing a similar position.":"Try another fill or review the stock with the largest negative contribution in the table.";
  const jump=(label,i)=>`<button type="button" data-qr-order="${i}" ${tape.fills[i]?"":"disabled"}>${label}</button>`;
  const qty=Math.floor(f.qty*size/100);
  const key=desk==="buy"?"Portfolio trade":f.cost<0?"Client fill":"Dealer execution";
  return head+`<div id="fall-detail"><div class="qr-steps">${jump("← Previous",order-1)}${loss?jump("Largest drop",focus):""}${jump("Next →",order+1)}</div>
    <div class="replay-controls"><label>${key} · ${order+1} of ${tape.fills.length}<select id="decision-order">${options}</select></label>
    <label>Replay size<select id="decision-size">${[0,25,50,75,100].map(v=>`<option value="${v}" ${v===size?"selected":""}>${v===0?"Skip fill":v===100?"100% · Original":v+"%"}</option>`).join("")}</select></label></div>
    <p>${escapeHTML(f.source)} · ${f.side} ${f.id} at ${money(f.price,2)} · <b>${f.qty} → ${qty} shares</b> · ${f.cost<0?"commission earned":"fees paid"} ${money(Math.abs(f.cost),2)} → ${money(Math.abs(f.cost)*qty/f.qty,2)}</p>
    ${decisionPlot(actual.points,alt.points,order,fall)}
    <p aria-live="polite"><b>${reason}.</b> ${outcome} ${tip}</p>
    <div class="replay-scroll"><table><thead><tr><th>Session comparison</th><th>Recorded</th><th>Replayed</th></tr></thead><tbody>${comparison}</tbody></table></div>
    ${loss?decisionContext(actual,choices,fall,high,low):""}
    <p class="replay-note">What if only this fill changed? Prices and later requests stay fixed. Costs and commissions scale with shares, rounded down to whole shares. ${desk==="buy"?"Cash and holdings limited "+alt.clipped+" later fills.":"Later hedges and client fills stay fixed, even if that reverses inventory."} Your score and journal stay unchanged.</p>${feedbackPrompt(desk)}</div></section>`;
}
function decisionContext(actual,choices,fall,high,low){
  const rows=STOCKS.filter(k=>actual.at[fall.from][k.id].shares||actual.at[fall.to][k.id].shares||Math.abs(choices.symbolLoss(k.id))>.0001)
    .sort((a,b)=>choices.symbolLoss(b.id)-choices.symbolLoss(a.id)).map(k=>{
      const a=actual.at[fall.from][k.id],b=actual.at[fall.to][k.id];
      return `<tr><th scope="row">${k.id}</th><td>${n(a.shares,0)}</td><td>${n(b.shares,0)}</td><td>${money(b.pnl-a.pnl,2)}</td></tr>`;
    }).join("");
  const releases=s.news.filter(e=>Number.isFinite(e.shock) && e.t>high[0] && e.t<=low[0]).slice().reverse();
  const headlines=releases.length?'<h2>News during the drawdown</h2><ul>'+releases.map(e=>`<li>${formatTime(e.t)} · ${escapeHTML(e.headline)}</li>`).join("")+'</ul>':'';
  return `<details><summary>Largest drawdown · ${formatTime(high[0])} – ${formatTime(low[0])}</summary><h2>Positions behind the fall</h2><div class="replay-scroll"><table><thead><tr><th>Stock</th><th>Peak shares</th><th>Trough shares</th><th>P&L in interval</th></tr></thead><tbody>${rows}</tbody></table></div>${headlines}</details>`;
}

// Keep chart interaction outside the simulation and its serialised journal.
let decisionSeries;
function decisionPlot(base,trial,order,fall){
  const last=base.length-1,entry=base.findIndex(p=>p[1]>order);
  const values=[0,...base.map(p=>p[2]),...trial.map(p=>p[2])];
  const high=Math.max(...values),low=Math.min(...values);
  const x=i=>1000*i/Math.max(last,1),y=v=>12+196*(high-v)/(high-low||1);
  const line=points=>points.map((p,i)=>x(i).toFixed(2)+","+y(p[2]).toFixed(2)).join(" ");
  decisionSeries={base,trial};
  return `<div class="qr-chart"><div class="qr-key"><b>Net P&L</b><span>━ Recorded</span><span>┅ Replay</span></div>
    <div class="qr-plot"><svg viewBox="0 0 1000 220" preserveAspectRatio="none" role="img" aria-label="Recorded and replayed profit and loss by market update">
      <rect x="${x(fall.from)}" width="${x(fall.to)-x(fall.from)}" height="220" fill="#ffab4614"/>
      <path d="M0 ${y(0)}H1000 M${x(entry)} 0V220" stroke="#8295a8" stroke-dasharray="4 4"/>
      <polyline points="${line(base)}" stroke="#58e0b6"/>
      <polyline points="${line(trial)}" stroke="#ffad4e" stroke-dasharray="6 4"/>
    </svg><i id="qr-marker" style="left:100%"></i></div>
    <input id="qr-time" type="range" min="0" max="${last}" value="${last}" aria-label="Inspect market update">
    <output id="qr-values" for="qr-time">${decisionReading(last)}</output>
    <div class="qr-steps"><button type="button" data-qr-time="${entry}">Fill · ${formatTime(base[entry][0])}</button>${fall.loss>=.005?`<button type="button" data-qr-time="${fall.to}">Trough · ${formatTime(base[fall.to][0])}</button>`:""}<button type="button" data-qr-time="${last}">Close</button></div></div>`;
}
function decisionReading(i){
  const {base,trial}=decisionSeries,a=base[i],b=trial[i];
  return `${formatTime(a[0])} · Recorded ${money(a[2],2)} · Replay ${money(b[2],2)} · Change ${money(b[2]-a[2],2)}`;
}
function inspectDecision(i){
  const slider=$("qr-time");
  slider.value=i;
  $("qr-values").textContent=decisionReading(i);
  $("qr-marker").style.left=(100*i/Math.max(1,slider.max))+"%";
}
document.addEventListener("input",e=>{
  if(e.target.id==="qr-time") inspectDecision(+e.target.value);
});
document.addEventListener("click",e=>{
  const button=e.target.closest?.("[data-qr-order],[data-qr-time]");
  if(!button) return;
  if(button.dataset.qrTime!==undefined) return inspectDecision(+button.dataset.qrTime);
  const select=$("decision-order");
  select.value=button.dataset.qrOrder;
  select.dispatchEvent(new Event("change",{bubbles:true}));
});

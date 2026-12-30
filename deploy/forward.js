"use strict";

// This read-only view uses the same frozen model snapshots as Backtests.
function forwardDashboard(view,account,current){
  view.className="forward";
  view.innerHTML=`<header><div><small>QuantHangar / Paper portfolios</small>
    <h1>Forward testing</h1></div><button class="refresh-btn" type="button">Refresh</button></header>
    <p>These model portfolios follow rules fixed before tracking began. They are separate from your QuantLab scores and any brokerage account.</p>
    <div class="seg" role="group" aria-label="Strategy group"><button type="button" aria-pressed="true">Original</button><button type="button" aria-pressed="false">Challenger</button></div>
    <div role="status"></div><div class="forward-body"></div>
    <a href="#backtests">View historical backtests →</a>`;
  const status=view.querySelector("[role=status]"),body=view.querySelector(".forward-body");
  const refresh=view.querySelector(".refresh-btn"),tabs=[...view.querySelectorAll(".seg button")];
  let data,selected=0;
  function show(){
    body.replaceChildren();
    if(!data)return;
    const group=selected?data.revised:data;
    if(!group){
      status.textContent="Challenger portfolios have not started tracking yet.";
      return;
    }
    try{
      body.innerHTML=forwardReport(group,account.profile.risk);
      status.textContent="";
    }catch{
      status.textContent="This snapshot is incomplete. Refresh to try again.";
    }
  }
  tabs.forEach((button,index)=>button.onclick=()=>{
    selected=index;
    tabs.forEach((tab,i)=>tab.setAttribute("aria-pressed",String(i===index)));
    show();
  });
  async function load(){
    refresh.disabled=true;
    data=null;
    body.replaceChildren();
    status.textContent="Checking for completed sessions…";
    try{
      const response=await fetch("/api/forward",{credentials:"same-origin",cache:"no-store",headers:{"X-Signal-Desk-Scope":account.scope}});
      if(!response.ok)throw Error();
      const snapshot=await response.json();
      if(!current())return;
      if(!snapshot||snapshot.scope && snapshot.scope!==account.scope)throw Error();
      data=snapshot;
      show();
    }catch{
      if(current())status.textContent="Forward results are unavailable. Check your connection and sign-in, then refresh.";
    }finally{refresh.disabled=false;}
  }
  refresh.onclick=load;
  return load();
}

function forwardReport(group,risk){
  const date=value=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error();
    const d=new Date(value+"T00:00:00Z");
    if(d.toISOString().slice(0,10)!==value)throw Error();
    return d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  };
  const ids=["low","medium","high"];
  const rows=ids.map(id=>{
    const p=group.profiles[id];
    if(!Number.isSafeInteger(p.sessions)||p.sessions<0)throw Error();
    if(p.sessions && ![p.roi,p.drawdown,p.equity].every(Number.isFinite))throw Error();
    if(p.missedIntents!=null&&(!Number.isSafeInteger(p.missedIntents)||p.missedIntents<0||p.missedIntents>p.sessions))throw Error();
    return {...p,id};
  });
  const measured=rows.some(p=>p.sessions);
  if(measured && group.asOf<group.start)throw Error();
  const pct=v=>(v>0?"+":"")+v.toFixed(2)+"%";
  const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2});
  const scale=Math.max(.01,...rows.map(p=>p.sessions?Math.abs(p.roi):0));
  const card=p=>{
    const [label,name]=deskAccount.profiles[p.id];
    const selected=p.id===risk;
    const width=p.sessions?50*Math.abs(p.roi)/scale:0;
    return `<section class="card${selected?" matching":""}"><small class="stamp">${label}${selected?" · Your risk setting":""}</small>
      <h3>${name}</h3>
      <dl class="numbers">
        <div><dt>Total return</dt><dd>${p.sessions?pct(p.roi):"Pending"}</dd></div>
        <div><dt>Drawdown</dt><dd>${p.sessions?pct(p.drawdown):"—"}</dd></div>
        <div><dt>Equity</dt><dd>${p.sessions?money.format(p.equity):"—"}</dd></div>
        <div><dt>Sessions</dt><dd>${p.sessions}</dd></div>
      </dl>
      ${p.sessions?`<div class="return-bar" aria-hidden="true"><i class="${p.roi<0?"loss":"gain"}" style="width:${width}%"></i></div>`:""}
      ${p.missedIntents?`<p class="warning">Missed observations · ${p.missedIntents}. New entries were skipped for those sessions.</p>`:""}
    </section>`;
  };
  return `<p class="stamp">Tracking from ${date(group.start)} · ${measured?"Through "+date(group.asOf):"Awaiting the first completed session"}</p>
    <p>${measured?"Returns use a shared scale within this group. The centre line marks zero. ":""}Compare portfolios over matching dates and session counts. Refresh to check for a newer snapshot.</p>
    ${rows.map(card).join("")}
    <details><summary>How to read the results</summary><p>Equity is the simulated portfolio value in US dollars. Total return measures change since tracking began. Drawdown measures decline from a peak. The challenger group tests revised rules and may have a different start date. Missing sessions are never shown as zero returns.</p></details>`;
}

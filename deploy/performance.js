const deskPerformance = (() => {
  const {money,levels,count}=quantCoach;
  const stamp = new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
  const date = r=>stamp.format(new Date(r.finishedAt));
  const tone = n=>n<0?"negative":n>0?"positive":"";
  const activity = r=>r.desk==="buy" ? (count(r.trades)?r.trades:"—") :
    (count(r.quotes)&&count(r.fills)?r.fills+" / "+r.quotes:"—");
  const metric=(label,value,note,cls="")=>`<div><dt>${label}</dt><dd class="${cls}">${value}</dd><small>${note}</small></div>`;
  function show(desk,runs,preferences,scope) {
    const buy=desk==="buy",name=buy?"Buy side":"Sell side",risk=buy?"Peak exposure":"Peak inventory";
    const rows=quantCoach.records(runs,desk);
    const root=document.getElementById("plan");
    document.title=name+" performance · QuantLab";
    root.innerHTML=`<section class="qp"><header><div><a href="#account">← My account</a>
      <h1>Performance<span>.</span></h1></div><div class="qp-toolbar"><button type="button" id="qj-jump" hidden>Trading journal ↓</button><a class="qp-go" href="#simulator">Open QuantLab ↗</a></div></header>
      <div class="qp-tools"><nav aria-label="Performance by desk">${["buy","sell"].map(d=>`<a href="#performance/${d}" ${desk===d?'aria-current="page"':""}>${d==="buy"?"Buy side":"Sell side"}</a>`).join("")}</nav>
      <label>Difficulty <select id="perf-level"><option value="all">All levels</option>${Object.entries(levels).map(([key,v])=>`<option value="${key}">${v}</option>`).join("")}</select></label>
      <label>Sessions <select id="qp-limit"><option value="100">All available</option><option value="10">Last 10</option><option value="5">Last 5</option></select></label></div>
      <div id="qp-results"></div><p class="qp-foot">Simulated results · Up to 100 recent synced sessions per desk. Guided walkthroughs and inactive desks are excluded. A dash means the journal has no count. P&L totals add separate sessions, not a compounded return.</p></section>`;
    const get=id=>root.querySelector("#"+id);
    const level=get("perf-level"),limit=get("qp-limit"),results=get("qp-results");
    const launch=(r,i)=>r.recorded===true?`<button class="qa-open" type="button" data-replay="${i}" aria-label="Replay ${name} session from ${date(r)}">Replay ↗</button>`:'<span class="qa-missing">No recording</span>';
    results.addEventListener("click",event=>{
      const button=event.target.closest("[data-replay]");
      if(button){
        const run=rows[+button.dataset.replay];
        if(run?.recorded) openRecording(run,scope,date(run));
      }
    });
    const mountJournal=personalJournal.create(desk,scope,date,launch,rows);
    const jump=get("qj-jump");
    let series="score";
    function draw() {
      const selected=rows.filter(r=>level.value==="all"||r.difficulty===level.value).slice(0,Number(limit.value));
      jump.hidden=!selected.length;
      if(!selected.length){
        results.innerHTML=rows.length?'<div class="qp-empty"><h2>No sessions at this difficulty</h2><p>Select another difficulty to review your results.</p></div>':
          `<div class="qp-empty"><span class="qc-label">Trading coach / ${name}</span><h2>Build your first ${buy?"portfolio":"dealer"} scorecard.</h2>
          <p>${buy?"Execute a trade and check its weight in Holdings.":"Respond to a client request and review your inventory."} Finish the market and let the journal sync to see your first coaching review.</p><a class="qp-go" href="#simulator">Open QuantLab ↗</a></div>`;
        return;
      }
      const m=quantCoach.summary(selected),n=selected.length;
      const coverage=m.measured+" of "+n+" with counts";
      const fields={score:"Score",pnl:"Net P&L",drawdown:"Drawdown",exposure:risk};
      const line=selected.slice().reverse();
      results.innerHTML=`<dl class="qp-metrics">
        ${metric("Total P&L",money(m.total),n+" synced "+(n===1?"session":"sessions"),tone(m.total))}
        ${metric("Average score",m.mean.toFixed(1)+" / 100",m.wins+" profitable of "+n)}
        ${metric("Worst drawdown",money(m.worst),"Largest single-session dip")}
        ${buy?metric("Executed trades",m.trades??"—",coverage):metric("Quote fill rate",m.fillRate===null?"—":m.fillRate.toFixed(1)+"%",(m.measured?m.fills+" / "+m.quotes+" · ":"")+coverage)}
      </dl><div class="qp-grid"><section class="qp-plot"><div class="qp-toolbar"><h2>Session trend</h2>
        <select id="qp-field" aria-label="Chart metric">${Object.entries(fields).map(([key,label])=>`<option value="${key}" ${key===series?"selected":""}>${label}</option>`).join("")}</select></div>
        <div id="qp-readout"></div><div id="qp-graph"></div>
        <input type="range" min="0" max="${n-1}" value="${n-1}" ${n===1?"disabled":""} id="qp-cursor" aria-label="Select session, oldest to latest">
        <div class="qp-axis"><span>${n===1?"First result":"Oldest"}</span><span>Latest</span></div>
        <div id="qp-detail"></div></section><div><div id="qp-coach"></div><div id="qd-coach"></div></div></div>
        <section class="qj" id="qj" tabindex="-1" aria-label="Personal trading journal"></section>
        <div class="qp-log"><h2>Session history</h2><p>Choose a date for coaching. Replay opens the saved market without changing your score. Older sessions and sessions without fills may have no recording.</p>
        <div class="qp-table" tabindex="0" role="region" aria-label="Session results"><table>
        <thead><tr><th>Finished</th><th>Decision replay</th><th>Level</th><th>P&L</th><th>Score</th><th>Drawdown</th><th>${risk}</th><th>${buy?"Trades":"Fills / quotes"}</th></tr></thead><tbody>
        ${selected.map((r,i)=>`<tr><td><button data-run="${n-1-i}" type="button">${date(r)}</button></td><td>${launch(r,rows.indexOf(r))}</td><td>${levels[r.difficulty]}</td><td class="${tone(r.pnl)}">${money(r.pnl)}</td><td>${r.score}</td><td>${money(r.drawdown)}</td><td>${money(r.exposure)}</td><td>${activity(r)}</td></tr>`).join("")}
        </tbody></table></div></div>`;
      const cursor=get("qp-cursor"),graph=get("qp-graph"),buttons=[...results.querySelectorAll("[data-run]")];
      function inspect(index){
        const current=line[index],values=line.map(r=>r[series]);
        const lo=Math.min(0,...values),hi=series==="score"?100:Math.max(0,...values);
        const x=i=>n===1?50:3+94*i/(n-1), y=v=>hi===lo?50:94-88*(v-lo)/(hi-lo);
        const format=v=>series==="score"?v+"/100":money(v);
        cursor.value=index;
        cursor.setAttribute("aria-valuetext",date(current)+" · "+format(values[index]));
        get("qp-readout").innerHTML=`<b>${format(values[index])}</b><small>${date(current)} · ${index+1} of ${n}</small>`;
        graph.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${fields[series]} by session, oldest to newest">
          <path d="M0 6H100M0 50H100M0 94H100" stroke="#283949"/>
          <path d="M0 ${y(0)}H100" stroke="#72808c" stroke-dasharray="4 4"/>
          <polyline points="${values.map((v,i)=>x(i)+","+y(v)).join(" ")}"/>
          <path d="M${x(index)} 0V100" stroke="#ffab46" stroke-dasharray="3 3"/></svg>
          <i style="left:${x(index)}%;top:${y(values[index])}%"></i><small>${format(hi)}</small><small>${format(lo)}</small>`;
        get("qp-detail").innerHTML=`${launch(current,rows.indexOf(current))} <button type="button" data-journal-open>Journal entry ↓</button> <span class="qc-label">Scenario ${current.seed} / ${levels[current.difficulty]}</span>
          <dl>${[["Score",current.score+"/100"],["P&L",money(current.pnl)],["Drawdown",money(current.drawdown)],[risk,money(current.exposure)],[buy?"Trades":"Fills / quotes",activity(current)],["Time",Math.floor(current.duration/60)+"m "+current.duration%60+"s"]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
        get("qp-coach").innerHTML=quantCoach.panel(current,rows,preferences);
        buttons.forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.run===index)));
      }
      get("qp-field").onchange=e=>{series=e.target.value;inspect(+cursor.value);};
      cursor.oninput=()=>inspect(+cursor.value);
      function pick(e){
        const box=graph.getBoundingClientRect();
        const index=Math.round(((e.clientX-box.left)/box.width-.03)/.94*(n-1));
        const next=Math.max(0,Math.min(n-1,index));
        if(next!==+cursor.value) inspect(next);
      }
      graph.onclick=pick;
      graph.onpointermove=e=>{if(e.pointerType==="mouse")pick(e);};
      buttons.forEach(b=>b.onclick=()=>{
        inspect(+b.dataset.run);
        results.querySelector(".qp-grid").scrollIntoView({block:"start",behavior:"instant"});
        get("qp-field").focus({preventScroll:true});
      });
      const journal=get("qj");
      mountJournal(journal,selected,line[n-1]);
      jump.onclick=()=>{
        journal.scrollIntoView({block:"start"});
        journal.focus({preventScroll:true});
      };
      get("qp-detail").onclick=e=>{
        if(!e.target.closest("[data-journal-open]")) return;
        mountJournal(journal,selected,line[+cursor.value]);jump.click();
      };
      inspect(n-1);
    }
    level.onchange=limit.onchange=draw;
    draw();
  }
  return {show};
})();

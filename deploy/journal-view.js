const personalJournal=(()=>{
  const tags={
    buy:{size:"Position sizing",entry:"Entry timing",exit:"Exit timing",cash:"Cash allocation"},
    sell:{spread:"Quote width",hedge:"Hedge timing",inventory:"Inventory sizing",response:"Missed request"}
  };
  // Runs arrive newest first. Use disjoint windows and preserve missing counts.
  function comparable(rows){
    const recent=rows[0];
    return rows.filter(r=>r.difficulty===recent.difficulty&&r.version===recent.version&&r.duration===recent.duration);
  }
  function progress(rows){
    rows=comparable(rows);
    const size=Math.min(5,Math.floor(rows.length/2));
    if(size<2) return null;
    const mean=(a,key)=>a.reduce((s,r)=>s+r[key],0)/a.length;
    const before=rows.slice(size,size*2),after=rows.slice(0,size);
    const pair=key=>[mean(before,key),mean(after,key)];
    return {size,score:pair("score"),drawdown:pair("drawdown"),pnl:pair("pnl")};
  }
  // Newest first. Keep each rule separate even if two rules use the same drill.
  function recurrence(pool,hits){
    const flagged=new Set(hits);
    const history=pool.slice(0,10).map(r=>flagged.has(r)).reverse();
    const since=pool.findIndex(r=>flagged.has(r));
    const size=Math.floor(history.length/2);
    if(size<2) return {history,since,status:"Building baseline",trend:"",needed:4-pool.length};
    const count=start=>pool.slice(start,start+size).filter(r=>flagged.has(r)).length;
    const before=count(size),now=count(0);
    const status=now<before?"Improving":now>before?"More frequent":"Unchanged";
    const trend=`Previous ${before} of ${size} → Latest ${now} of ${size}`;
    return {history,since,status,trend,size,before,now};
  }
  function tracker(choice){
    const {history,since,status,trend,size,before,now,needed}=choice.track;
    const tagged=choice.source==="Your tags";
    const unit=tagged?"tagged sessions":"eligible sessions";
    const rate=n=>Math.round(100*n/size)+"%";
    const message=needed?`Add ${needed} more ${tagged?"tagged":"eligible"} session${needed===1?"":"s"} to compare periods.`:
      `${rate(before)} → ${rate(now)} · ${trend}`;
    const goal=needed?"":now===0?`Aim for another ${size} without a repeat.`:
      `Aim for ${now===1?"no repeats":(now-1)+" or fewer repeats"} in the next ${size}.`;
    const marks=history.map(hit=>hit?"Repeat":"No repeat");
    return `<div class="qd-trend">
      <b>Repeat rate · ${status}</b><p>${message}</p>
      <div class="qd-history" role="img" aria-label="Oldest to newest. ${marks.join(", ")}">
      ${history.map((hit,i)=>`<span title="${marks[i]}" aria-hidden="true">${hit?"×":"–"}</span>`).join("")}</div>
      <small>Last ${history.length} ${unit} · oldest to newest · × repeat</small>
      <p>${since===0?"Repeated in the latest session counted.":since+" since the last repeat."} ${goal}</p>
      <small>${tagged?"Only sessions with a mistake tag count. A different tag does not confirm the mistake was avoided.":"This tracks a session flag. Markets and durations can vary."}</small>
    </div>`;
  }
  function patterns(rows,desk,notes){
    rows=comparable(rows);
    const findings=[];
    function add(drill,label,pool,check,exercise,source="Session data"){
      const hits=pool.filter(check);
      if(hits.length>=2){
        const track=recurrence(pool,hits);
        findings.push({drill,label,pool,hits,exercise,source,track,trend:track.trend});
      }
    }
    const reviewed=rows.filter(r=>Object.hasOwn(tags[desk],notes.get(r.id)?.tag));
    for(const [key,label] of Object.entries(tags[desk])){
      add(key,label,reviewed,r=>notes.get(r.id).tag===key,"Review your last action point before the next run.","Your tags");
    }
    if(desk==="sell"){
      add("spread","Quotes without fills",rows.filter(r=>quantCoach.count(r.quotes)&&r.quotes>0&&
        quantCoach.count(r.fills)&&r.fills<=r.quotes),r=>r.fills===0,
        "Compare your spread with the market on the first unfilled request. Change one side on the next attempt.");
      add("inventory","Inventory above $2m",rows,r=>r.exposure>2000000,
        "The dealer guide is $2m gross. Review the first large fill and test an earlier partial hedge.");
    }else{
      add("dip","Drawdown reached 12%",rows,r=>r.drawdown>=2400000,
        "A $2.4m drawdown uses the full drawdown allowance on $20m. Test a smaller order before the trough.");
      add("dip","Drawdown exceeded profit",rows,r=>r.pnl>0 && r.drawdown>r.pnl+.005,
        "The largest dip exceeded your closing profit. Replay a smaller order before the trough.");
    }
    const pairs=new Map(rows.map((r,i)=>[r,quantCoach.compare(r,rows.slice(i+1))]));
    const matched=rows.filter(r=>pairs.get(r));
    add(desk==="buy"?"size":"inventory",desk==="buy"?"More exposure, lower P&L":"More inventory, lower P&L",matched,
      r=>r.exposure>pairs.get(r).exposure+.005 && r.pnl<pairs.get(r).pnl-.005,
      "Peak risk rose while profit fell on the same market, difficulty and clock. Compare sizes across those attempts.");
    add(desk==="buy"?"dip":"hedge","Larger repeat drawdown",matched,r=>r.drawdown>pairs.get(r).drawdown+.005,
      "Drawdown grew on the same market, difficulty and clock. Review the fills around the largest drop.");
    return findings;
  }
  let pending;
  function launchDrill(scope,plan){
    pending={scope,plan};
    location.hash="simulator";
  }
  function enter(frame,scope){
    const request=pending;pending=null;
    if(!request||request.scope!==scope) return;
    const start=()=>{
      if(location.hash==="#simulator" && frame.contentWindow.startJournalDrill)
        void frame.contentWindow.startJournalDrill(request.plan,scope);
    };
    if(frame.contentWindow.startJournalDrill) start();
    else frame.addEventListener("load",start,{once:true});
  }
  const clean=f=>({tag:f.tag||"",note:f.note||"",next:f.next||""});
  function create(desk,scope,date,launch,all){
    const notes=new Map(),drafts=new Map();
    let state="loading",root,rows,active,subset,patternIndex=-1,busy=false,message="";
    const url="/api/workspace?kind=reflection&desk="+desk;
    const headers={"X-Signal-Desk-Scope":scope,"Content-Type":"application/json"};
    async function request(payload){
      const res=await fetch(url,{headers,signal:AbortSignal.timeout(15000),cache:"no-store",method:payload?"POST":"GET",body:payload?JSON.stringify(payload):undefined});
      if(!res.ok) throw Error();
      const d=await res.json();
      if(d.scope!==scope||d.desk!==desk) throw Error();
      return d;
    }
    async function load(){
      state="loading";
      try{
        const data=await request();
        for(const entry of data.notes) notes.set(entry.id,clean(entry));
        state="ready";
      }catch{state="error";}
      if(root?.isConnected) draw();
    }
    const fmt=quantCoach.money;
    function comparison(){
      const trend=progress(rows);
      if(!trend) return '<p>Complete at least four sessions matching the latest difficulty, version and duration to compare two periods.</p>';
      const card=(label,[old,current],format,lower=false)=>{
        const change=+(current-old).toFixed(2);
        const good=lower?change<0:change>0;
        return `<div><small>${label}</small><strong>${format(current)}</strong><span class="${change===0?"":good?"positive":"negative"}">${change===0?"Unchanged":(change>0?"+":"−")+format(Math.abs(change))}</span> <small>from ${format(old)}</small></div>`;
      };
      return `<p>Latest ${trend.size} sessions vs previous ${trend.size} · matched on difficulty, simulation version and duration. Markets may vary.</p>
        <div class="qj-stats">${card("Score",trend.score,v=>v.toFixed(1))}${card("Net P&L",trend.pnl,fmt)}${card("Drawdown",trend.drawdown,fmt,true)}</div>`;
    }
    function draw(){
      const found=patterns(rows,desk,notes);
      const current=found[patternIndex];
      const recommendation=coachDrills.recommend(desk,rows,found,current);
      const coach=document.getElementById("qd-coach");
      const begin=()=>{
        launchDrill(scope,recommendation.plan);
      };
      if(recommendation){
        const {choice,title,task,target,plan,focus,reason}=recommendation;
        coach.innerHTML=`<aside class="qd-card"><span class="qd-kicker">Trading coach / ${current?"Selected pattern":"Recommended practice"}</span>
          <h3>${title}</h3><p><b>${choice.label}</b> · ${choice.hits.length} of ${choice.pool.length} eligible sessions · ${choice.source}</p>
          <p><b>${focus}</b> · ${reason}</p>
          ${tracker(choice)}
          <p>${task}</p><strong>${target}</strong>
          <small>Scenario ${plan.seed} · ${quantCoach.levels[plan.difficulty]} · Full market with journal scoring</small>
          <button type="button">Start ${desk==="buy"?"buy-side":"sell-side"} drill ↗</button></aside>`;
        coach.querySelector("button").onclick=begin;
      }else{
        coach.innerHTML=state==="loading"?"":'<p class="qd-empty">Trading coach · No recent repeat in this selection. Review two sessions with the same tag to get a targeted drill.</p>';
      }
      subset=current?.hits||rows;
      if(!subset.includes(active)) active=subset[0];
      const options=(arr)=>arr.map((r,i)=>`<option value="${i}" ${r===active?"selected":""}>${date(r)} · ${r.score}/100${notes.has(r.id)?" · Reviewed":""}${drafts.has(r.id)?" · Draft":""}</option>`).join("");
      const saved=notes.get(active.id),value=drafts.get(active.id)||saved||clean({});
      const control=(p,i)=>`<button type="button" data-pattern="${i}" aria-pressed="${i===patternIndex}">
        <small>${p.source}</small><strong>${p.label}</strong><span>${p.hits.length} of ${p.pool.length}</span><small>${p.track.status} ${p.trend}</small></button>`;
      root.innerHTML=`<div class="qj-top"><span class="qc-label">${desk==="buy"?"Buy side":"Sell side"} / ${rows.length} ${rows.length===1?"session":"sessions"}</span><h2>Trading journal</h2></div>
        ${comparison()}
        <div class="qj-grid"><section><h3>Recurring patterns</h3>
        <p>Shown after two occurrences at the latest difficulty, simulation version and duration. Select a pattern to see its repeat rate. Tag trends count only sessions with a mistake tag. Market outcomes alone don’t prove a mistake.</p>
        ${found.map(control).join("")||'<p>No recurring patterns yet. Tag your decisions below to track what comes up again.</p>'}
        ${current?`<p class="qj-tip">${current.exercise}</p>${recommendation?`<button type="button" id="qd-selected">Practise · ${recommendation.title} ↗</button>`:""}`:""}</section>
        <section><div class="qp-toolbar"><h3>${current?"Matching sessions":"Session notes"}</h3>
        ${current?'<button type="button" data-pattern="-1">Show all</button>':""}</div>
        <label>Session<select id="qj-run">${options(subset)}</select></label>
        <div class="qp-toolbar"><p>${quantCoach.levels[active.difficulty]} · Scenario ${active.seed} · ${fmt(active.pnl)}</p>${launch(active,all.indexOf(active))}</div>
        ${state!=="ready"?(state==="loading"?"Loading notes…":'<button id="qj-retry" type="button">Retry loading notes</button>'):`
        <form><label>Mistake to track<select name="tag"><option value="">No tag</option>${Object.entries(tags[desk]).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
        <label>What happened?<textarea name="note" rows="3" maxlength="600" placeholder="What did you notice about this decision?"></textarea></label>
        <label>Next time<textarea name="next" rows="2" maxlength="240" placeholder="One change to test in your next session"></textarea></label>
        <div class="qp-toolbar"><button type="submit">Save entry</button>${saved?'<button id="qj-delete" type="button">Delete entry</button>':""}</div>
        <p role="status"></p></form>`}</section></div>`;
      const get=q=>root.querySelector(q);
      root.querySelectorAll("[data-pattern]").forEach(b=>b.onclick=()=>{
        patternIndex=Number(b.dataset.pattern);active=null;message="";draw();
        const select=get("#qj-run");select.focus({preventScroll:true});select.scrollIntoView({block:"nearest"});
      });
      get("#qj-run").onchange=e=>{active=subset[+e.target.value];message="";draw();get("#qj-run").focus({preventScroll:true});};
      if(get("#qd-selected")) get("#qd-selected").onclick=begin;
      if(get("#qj-retry")) get("#qj-retry").onclick=load;
      const form=get("form");
      if(!form) return;
      for(const [key,v] of Object.entries(value)) form.elements.namedItem(key).value=v;
      if(busy) for(const item of form.elements) item.disabled=true;
      const id=active.id,status=get('[role="status"]');
      status.textContent=message||(drafts.has(id)?"Unsaved draft":"Private to your account");
      form.oninput=()=>{
        drafts.set(id,clean(Object.fromEntries(new FormData(form))));
        status.textContent="Unsaved draft";message="";
      };
      async function save(remove){
        if(busy) return;
        const entry=remove?clean({}):clean(Object.fromEntries(new FormData(form)));
        if(!remove&&!entry.tag&&!entry.note.trim()&&!entry.next.trim()){status.textContent="Add a tag or a note first.";return;}
        busy=true;status.textContent="Saving…";
        for(const item of form.elements) item.disabled=true;
        try{
          const res=await request({id,...entry});
          if(res.id!==id||!res.ok) throw Error();
          if(remove) notes.delete(id);else notes.set(id,entry);
          drafts.delete(id);
          patternIndex=-1;
          message=remove?"Entry deleted":"Entry saved";
        }catch{message="Could not save. Check your connection and retry.";}
        finally{busy=false;if(root?.isConnected) draw();}
      }
      form.onsubmit=e=>{e.preventDefault();save(false);};
      if(saved) get("#qj-delete").onclick=()=>{if(confirm("Delete this journal entry? The simulation and its replay will stay.")) save(true);};
    }
    load();
    return (target,selection,run)=>{
      root=target;rows=selection;active=run;patternIndex=-1;message="";draw();
    };
  }
  return {create,progress,patterns,enter,tracker,launchDrill};
})();

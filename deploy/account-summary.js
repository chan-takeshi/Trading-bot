// Runs inside the protected performance bundle. Keep private notes out of the DOM.
const accountSummary=(()=>{
  function recommend(desk,rows,notes){
    const tags=new Map(notes.map(n=>[n.id,{tag:n.tag}]));
    const findings=personalJournal.patterns(rows,desk,tags);
    return coachDrills.recommend(desk,rows,findings);
  }
  async function read(url,scope,desk,key){
    const response=await fetch(url,{cache:"no-store",headers:{"X-Signal-Desk-Scope":scope},signal:typeof navigationRequest!=="undefined"&&navigationRequest?AbortSignal.any([navigationRequest.signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)});
    if(!response.ok) throw Error();
    const data=await response.json();
    if(data.scope!==scope||data.desk!==desk||!Array.isArray(data[key])) throw Error();
    return data[key];
  }
  function mount(hub,scope){
    if(!hub?.isConnected||!scope) return;
    const grid=document.createElement("div");
    grid.className="qh-results";
    hub.querySelector(".member-workspaces").after(grid);
    for(const desk of ["buy","sell"]){
      const buy=desk==="buy",name=buy?"Buy side":"Sell side";
      const card=document.createElement("section");
      card.dataset.desk=desk;
      card.innerHTML=`<header><h3>${name}</h3><a href="#performance/${desk}" aria-label="View ${name} performance and journal">View performance →</a></header><div aria-live="polite"></div>`;
      grid.append(card);
      const body=card.lastElementChild;
      async function load(){
        body.innerHTML='<p class="qh-wait">Loading synced sessions…</p>';
        const retry=message=>{
          body.insertAdjacentHTML("beforeend",`<p>${message}</p><button type="button">Retry</button>`);
          body.querySelector("button").onclick=load;
        };
        try{
          const runs=await read("/api/performance/"+desk,scope,desk,"runs");
          if(!body.isConnected) return;
          const rows=quantCoach.records(runs,desk).slice(0,100);
          const m=quantCoach.summary(rows);
          if(!m){
            body.innerHTML=`<p>No synced sessions yet. ${buy?"Place a trade":"Quote a client"} and finish a market to see your results.</p><a href="#simulator">Open QuantLab →</a>`;
            return;
          }
          const metric=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
          body.innerHTML=`<p>${rows.length} synced session${rows.length===1?"":"s"} · All levels</p><dl>
            ${metric("Total P&L",quantCoach.money(m.total))}${metric("Avg score",m.mean.toFixed(1)+"/100")}
            ${buy?metric("Trades",m.trades??"—"):metric("Fill rate",m.fillRate===null?"—":m.fillRate.toFixed(1)+"%")}
            </dl><h4>Recommended practice</h4>`;
          const notes=await read("/api/workspace?kind=reflection&desk="+desk,scope,desk,"notes");
          if(!body.isConnected) return;
          const drill=recommend(desk,rows,notes);
          if(!drill){
            body.insertAdjacentHTML("beforeend",'<p>No recent recurring pattern. Review your sessions and tag repeated mistakes to unlock a drill.</p>');
            return;
          }
          body.insertAdjacentHTML("beforeend",`<strong>${drill.title}</strong><p>${drill.choice.label} · ${drill.reason}</p>
            <button type="button">Start ${buy?"buy-side":"sell-side"} drill ↗</button>`);
          body.querySelector("button").onclick=()=>personalJournal.launchDrill(scope,drill.plan);
        }catch{
          const partial=body.querySelector("dl");
          if(!partial) body.replaceChildren();
          retry(partial?"Practice suggestions are unavailable.":"Could not load this desk.");
        }
      }
      void load();
    }
  }
  return {mount,recommend};
})();

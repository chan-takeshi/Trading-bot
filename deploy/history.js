// The scorecard engine runs in a separate lexical scope with only the requested book.
function reviewRecording(document,run,tape){
  const desk=run.desk, CAPITAL=20_000_000;
  const STOCKS=Object.keys(tape.prices).map(id=>({id}));
  const s={done:true,news:[],decisionTape:{[desk]:tape},
    stocks:Object.fromEntries(STOCKS.map(({id})=>[id,{history:tape.prices[id]}]))};
  const $=id=>document.querySelector("#"+id),money=quantCoach.money,n=v=>v.toLocaleString("en-US");
  const formatTime=t=>[Math.floor(t/60),t%60].map(x=>String(x).padStart(2,"0")).join(":");
  const escapeHTML=t=>String(t).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const feedbackPrompt=()=>"";
  // SHARED_REPLAY
  Object.assign(replayUI,{desk,session:s,open:true,percent:50,order:-1});
  function draw(){
    $("qa-body").innerHTML=replayCard(desk);
    const toggle=document.querySelector("[data-fall]");
    if(toggle){toggle.disabled=true;toggle.querySelector("b").remove();}
  }
  document.addEventListener("change",e=>{
    const id=e.target.id;
    if(id==="decision-order") replayUI.order=+e.target.value;
    else if(id==="decision-size") replayUI.percent=+e.target.value;
    else return;
    draw();$(id)?.focus({preventScroll:true});
  });
  draw();
}

async function openRecording(run,scope,stamp){
  const dialog=document.createElement("dialog"),cancel=new AbortController();
  dialog.className="qa-archive";
  dialog.setAttribute("aria-label","Saved decision replay");
  dialog.innerHTML='<div class="qa-bar"><strong></strong><button autofocus type="button">Close ×</button></div><div id="qa-body" role="region" aria-label="Decision replay">Loading recording…</div>';
  const body=dialog.querySelector("#qa-body");
  dialog.querySelector("strong").textContent=(run.desk==="buy"?"Buy side":"Sell side")+" · "+stamp;
  const close=()=>dialog.close();
  dialog.querySelector("button").onclick=close;
  dialog.addEventListener("close",()=>{cancel.abort();dialog.remove();},{once:true});
  window.addEventListener("hashchange",close,{signal:cancel.signal});
  window.addEventListener("pagehide",close,{signal:cancel.signal});
  document.addEventListener("visibilitychange",()=>{if(document.hidden) close();},{signal:cancel.signal});
  document.querySelector("#plan").append(dialog);
  dialog.showModal();
  try{
    const response=await fetch("/api/recording?"+new URLSearchParams({desk:run.desk,id:run.id}),
      {cache:"no-store",headers:{"X-Signal-Desk-Scope":scope},signal:cancel.signal});
    if(!response.ok) throw Error();
    const data=await response.json();
    if(!dialog.open) return;
    if(data.scope!==scope||!["desk","id","finishedAt","seed","duration","version","difficulty","pnl"].every(k=>data.run[k]===run[k])||
       !validRecording(data.recording,run)) throw Error();
    reviewRecording(dialog,run,data.recording);
  }catch{body.textContent="This recording could not be loaded. Close this window and refresh your session history.";}
}

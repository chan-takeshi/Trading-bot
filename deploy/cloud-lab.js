// One explicit resume slot was used before slot 2 and 3. Keep the empty key for slot 1.
const marketRevisions=new Map();
function sessionStatus(message){
  const status=document.getElementById("qh-session-status");
  if(status) status.textContent=message;
  toast(message);
}
async function boundedSync(task){
  for(let attempt=0;;attempt++){
    const controller=new AbortController();
    let timer;
    try{
      return await Promise.race([task(controller.signal),new Promise((_,reject)=>{
        timer=setTimeout(()=>{controller.abort();reject(Error("Timed out"));},15000);
      })]);
    }catch(error){
      if(error.permanent||attempt>=1) throw error;
      await new Promise(resolve=>setTimeout(resolve,700));
    }finally{clearTimeout(timer);}
  }
}
async function labItem(owner,kind,value,slot="",expected=null){
  if(!owner?.startsWith("account.")) throw Error("Sign in required");
  const scope=owner.slice(8),session=kind==="session";
  const body=value===undefined?undefined:JSON.stringify({value,...(session?{expected,requestId:crypto.randomUUID()}:{})});
  return boundedSync(async signal=>{
    const response=await fetch("/api/workspace?kind="+kind+(slot?"&slot="+encodeURIComponent(slot):""),{
      method:body?"POST":"GET",cache:"no-store",credentials:"same-origin",signal,
      headers:{"Content-Type":"application/json","X-Signal-Desk-Scope":scope},body
    });
    if(!response.ok) throw Object.assign(Error("Sync failed"),{permanent:response.status<500,status:response.status});
    const data=await response.json();
    if(data.scope!==scope) throw Object.assign(Error("Account changed"),{permanent:true});
    return session?data:data.value;
  });
}
let savingMarket=false;
function slotKey(slot){return "traderlab-v2"+(slot?"-"+slot:"");}
function setBusy(value){
  savingMarket=value;
  for(const id of ["qh-slot","v2Save","v2Load","qh-recover"]){
    const el=document.getElementById(id);
    if(el) el.disabled=value;
  }
}
async function v2Save(){
  if(savingMarket) return;
  const slot=$("qh-slot").value;
  setBusy(true);
  let local=false;
  try{
    const resume={desk:reviewDesk,ticker:selected,request:selectedRFQ};
    const raw=JSON.stringify({version:2,seed:seedBase,rng:random.state(),difficulty:$("difficulty").value,data:s,extended:v2,resume});
    readSession(raw);
    sessionStatus("Saving slot "+(slot||1)+"…");
    const owner=await boundedSync(()=>labAccount.verify());
    if(!owner) throw Error();
    const key=owner+":"+slot;
    try{labAccount.storage().setItem(slotKey(slot),raw);local=true;}catch{}
    if(!marketRevisions.has(key)){
      const current=await labItem(owner,"session",undefined,slot);
      if(current.revision&&!confirm("Replace slot "+(slot||1)+" saved "+new Date(current.updated).toLocaleString()+"? Cancel to use another slot.")){
        sessionStatus("Account save cancelled.");return;
      }
      marketRevisions.set(key,current.revision);
    }
    const saved=await labItem(owner,"session",JSON.parse(raw),slot,marketRevisions.get(key));
    marketRevisions.set(key,saved.revision);
    sessionStatus("Slot "+(slot||1)+" saved · "+new Date(saved.updated).toLocaleString());
  }catch(e){
    sessionStatus((e.status===409?"Save conflict. Load the latest slot or save to a different one.":"Account save failed.")+
      (local?" Device copy available.":" Export this session to keep a copy."));
  }finally{setBusy(false);}
}
async function v2Load(device=false){
  if(savingMarket) return;
  const slot=$("qh-slot").value;
  setBusy(true);
  const previous=s;
  try {
    sessionStatus("Loading slot "+(slot||1)+"…");
    const owner=await boundedSync(()=>labAccount.verify());
    if(!owner) throw Error();
    const cloud=device===true?null:await labItem(owner,"session",undefined,slot);
    if(owner!==await boundedSync(()=>labAccount.verify())||previous!==s) return sessionStatus("Market or account changed. Please retry.");
    const raw=cloud?.value?JSON.stringify(cloud.value):labAccount.storage().getItem(slotKey(slot));
    if(!raw) return sessionStatus("No saved market in this slot.");
    const file=readSession(raw);
    if(file.version!==2||!file.data?.stocks||!file.extended?.orders) throw Error();
    if(!s.done && (s.t||s.buy.trades||s.bank.trades||s.bank.quotes||s.run||v2.orders.length) && !confirm("Replace the current market with your saved session?")) return sessionStatus("Load cancelled.");
    clearInterval(timer);timer=null;seedBase=file.seed;$("seed").value=seedBase;$("difficulty").value=file.difficulty;
    s=file.data;s.run=false;random=seeded(seedBase+s.t*7919+1,file.rng);v2Init();Object.assign(v2,file.extended);
    const resume=file.resume;
    const fallback=s.practice?.desk || (!s.buy.trades && (s.bank.quotes||s.bank.fills) ? "sell" : "buy");
    reviewDesk=(resume?.desk ?? fallback)==="sell" ? "sell" : "buy";
    selected=STOCKS.find(k=>k.id===resume?.ticker)?.id || STOCKS[0].id;
    const active=s.rfqs.filter(x=>x.state==="open");
    selectedRFQ=(active.find(x=>x.id===resume?.request) || active[0])?.id ?? null;
    $("toggle").textContent=s.done?"Finished":"▶ Start";
    populateSelectors();
    showPage(s.done?"match":reviewDesk);
    if(s.done) await tradeJournal.restoreRecording?.();
    if(cloud?.value) marketRevisions.set(owner+":"+slot,cloud.revision);
    else marketRevisions.delete(owner+":"+slot);
    sessionStatus(cloud?.value?"Loaded slot "+(slot||1)+" · "+new Date(cloud.updated).toLocaleString():"Device copy loaded. Save to sync.");
  }catch{sessionStatus("Load failed. Retry or recover a device copy.");}
  finally{setBusy(false);}
}
$("qh-recover").onclick=()=>v2Load(true);

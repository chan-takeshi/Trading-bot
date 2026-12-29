// One explicit resume slot per signed-in account. A completed market has its own replay.
async function labItem(owner,kind,value){
  if(!owner?.startsWith("account.")) throw Error("Sign in required");
  const scope=owner.slice(8);
  const response=await fetch("/api/workspace?kind="+kind,{
    method:value===undefined?"GET":"POST",cache:"no-store",credentials:"same-origin",
    headers:{"Content-Type":"application/json","X-Signal-Desk-Scope":scope},
    body:value===undefined?undefined:JSON.stringify({value})
  });
  if(!response.ok) throw Error("Sync failed");
  const data=await response.json();
  if(data.scope!==scope) throw Error("Account changed");
  return data.value;
}
let savingMarket=false;
async function v2Save(){
  if(savingMarket) return;
  savingMarket=true;
  try {
    const raw=JSON.stringify({version:2,seed:seedBase,rng:random.state(),difficulty:$("difficulty").value,data:s,extended:v2});
    const owner=await labAccount.verify();
    if(!owner) throw Error();
    readSession(raw);
    await labItem(owner,"session",JSON.parse(raw));
    try{labAccount.storage().setItem("traderlab-v2",raw);}catch{}
    toast("Market saved to your account. Use Load on either device.");
  }catch{toast("Account save failed. Retry or export this session.");}
  finally{savingMarket=false;}
}
async function v2Load(){
  if(savingMarket) return;
  savingMarket=true;
  try {
    const owner=await labAccount.verify();
    if(!owner) throw Error();
    const previous=s;
    const snapshot=await labItem(owner,"session");
    if(previous!==s||owner!==await labAccount.verify()) return;
    const raw=snapshot?JSON.stringify(snapshot):labAccount.storage().getItem("traderlab-v2");
    if(!raw) return toast("There is no saved market for this account.");
    const file=readSession(raw);
    if(file.version!==2||!file.data?.stocks||!file.extended?.orders) throw Error();
    if(!s.done && (s.t||s.buy.trades||s.bank.trades||s.run) && !confirm("Replace the current market with your saved session?")) return;
    clearInterval(timer);timer=null;seedBase=file.seed;$("seed").value=seedBase;$("difficulty").value=file.difficulty;
    s=file.data;s.run=false;random=seeded(seedBase+s.t*7919+1,file.rng);v2Init();Object.assign(v2,file.extended);
    selectedRFQ=s.rfqs.find(x=>x.state==="open")?.id||null;
    $("toggle").textContent="▶ Start";populateSelectors();showPage(s.done?"match":"buy");
    if(s.done) await tradeJournal.restoreRecording?.();
    if(!snapshot) await labItem(owner,"session",file);
    toast("Saved market loaded.");
  }catch{toast("Could not sync the saved session. Check your connection and retry.");}
  finally{savingMarket=false;}
}

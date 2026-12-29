  async function syncedFeed(symbol,feed,signal){
    const scope=newsAccount;
    if(!scope) return null;
    try {
      const res=await fetch("/api/workspace?kind=news&slot="+encodeURIComponent(symbol),{
        method:feed?"POST":"GET",headers:{"Content-Type":"application/json","X-Signal-Desk-Scope":scope},
        body:feed?JSON.stringify({value:feed}):undefined,cache:"no-store",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(3000)]):AbortSignal.timeout(6000)
      });
      if(!res.ok||scope!==newsAccount) return null;
      const data=await res.json();
      if(data.scope!==scope||!data.value||!Number.isFinite(data.value.checked)) return null;
      const items=freshItems(data.value.items,Date.now());
      return items.length?{items,checked:data.value.checked}:null;
    }catch{return null;}
  }

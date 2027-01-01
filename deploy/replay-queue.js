// Keep recordings separate from the small localStorage score index.
const replayQueue=(()=>{
  let opening;
  function open(){
    if(!opening) opening=new Promise((resolve,reject)=>{
      const r=indexedDB.open("quanthangar-pending",1);
      r.onupgradeneeded=()=>r.result.createObjectStore("replays");
      r.onsuccess=()=>resolve(r.result);
      r.onerror=r.onblocked=()=>reject(Error("Offline storage unavailable"));
    }).catch(e=>{opening=null;throw e;});
    return opening;
  }
  async function access(key,op,value){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("replays",op==="get"?"readonly":"readwrite");
      const store=tx.objectStore("replays");
      const r=op==="put"?store.put(value,key):store[op](key);
      tx.oncomplete=()=>resolve(r.result);
      tx.onabort=tx.onerror=()=>reject(Error("Replay storage failed"));
    });
  }
  return {access};
})();
let retryTimer,attempts=0;
function reportSync(text){
  const el=document.getElementById("qh-journal-status");
  if(el){el.hidden=false;el.textContent=text;}
}
function queueRecording(run){
  const replay=recordings.get(run);
  if(!replay||!scope.startsWith("account.")) return;
  run.replayPending=true;
  const key=scope+"/"+run.id;
  const write=replayQueue.access(key,"put",{run,replay}).then(()=>true,()=>false);
  recordingWrites.set(run,write);
}
const recordingWrites=new WeakMap();
async function sendPending() {
  if(!connected||!scope.startsWith("account."))return;
  const owner=scope;
  for(const id of [...pending]){
    const token=owner+"/"+id,run=archive.get(id);
    if(!run||sending.has(token)||scope!==owner)continue;
    sending.add(token);
    reportSync("Syncing journal…");
    try{
      const durable=await recordingWrites.get(run);
      let replay=recordings.get(run);
      if(!replay && run.replayPending){
        const saved=await replayQueue.access(token,"get");
        if(saved?.run.finishedAt!==run.finishedAt||!saved.replay)throw Error("Pending tape unavailable");
        replay=saved.replay;
      }
      if(scope!==owner||archive.get(id)!==run)continue;
      const {replayPending,...score}=run;
      const response=await fetch("/api/journal",{method:"POST",credentials:"same-origin",signal:AbortSignal.timeout(15000),
        headers:{"Content-Type":"application/json","X-Signal-Desk-Scope":owner.slice(8)},
        body:JSON.stringify({...score,replay})});
      if(!response.ok)throw Error();
      const ack=await response.json();
      if(!ack.ok||replay&&!ack.recorded)throw Error();
      if(scope===owner&&archive.get(id)===run){
        delete run.replayPending;
        storeRecord(run,false);
        if(replay&&durable!==false)await replayQueue.access(token,"delete").catch(()=>{});
        recordings.delete(run);
      }
    }catch{
      if(scope===owner){
        const unsafe=await recordingWrites.get(run)===false;
        reportSync(unsafe?"Replay waiting · keep this tab open":"Sync pending · retry when online");
        if(!retryTimer&&attempts<4)retryTimer=setTimeout(()=>{retryTimer=null;void sendPending();},2000*2**attempts++);
      }
    }finally{sending.delete(token);}
  }
  if(scope===owner&&!pending.size){
    attempts=0;clearTimeout(retryTimer);retryTimer=null;
    reportSync("Journal synced");
  }
  refreshPanel();
}

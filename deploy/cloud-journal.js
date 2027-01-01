  const recordings=new WeakMap();
  function capture(run){
    const tape=s.decisionTape?.[run.desk];
    if(!tape?.fills.length) return;
    const ids=[...new Set(tape.fills.map(f=>f.id))];
    const replay={version:1,marks:tape.marks,fills:tape.fills,
      prices:Object.fromEntries(ids.map(id=>[id,s.stocks[id].history.slice(0,run.duration+1)]))};
    if(new TextEncoder().encode(JSON.stringify(replay)).length<=920000) recordings.set(run,replay);
  }
  async function restoreRecording(){
    if(!s.done || !s.journal || s.practice || !connected) return;
    for(const desk of ["buy","sell"]){
      const run=record(desk),old=archive.get(run.id);
      if(!old || !["seed","duration","version","finishedAt","desk","difficulty","pnl","score"].every(k=>run[k]===old[k])) continue;
      capture(old);
      if(recordings.has(old)){queueRecording(old);storeRecord(old,true);}
    }
    await sendPending();
  }
  let changedSettings=false,writeQueue=Promise.resolve();
  function savePreferences(){
    changedSettings=true;
    const owner=scope;
    if(!owner.startsWith("account.")) return;
    const value={speed:$("speed").value,difficulty:$("difficulty").value,goal:nextGoal};
    writeQueue=writeQueue.then(()=>labItem(owner,"preferences",value)).catch(()=>toast("Preferences could not sync. Try again when connected."));
  }
  for(const id of ["difficulty","speed"]) $(id).addEventListener("change",savePreferences);
  async function restorePreferences(owner){
    try{
      const value=await labItem(owner,"preferences");
      if(scope!==owner||changedSettings||goalChangedHere||!value||!unopened()||s.practice||s.run) return;
      nextGoal=value.goal;write(scope+".goal",nextGoal);
      $("speed").value=value.speed;$("difficulty").value=value.difficulty;
      if(s.journal) Object.assign(s.journal,{difficulty:value.difficulty,goal:nextGoal});
      refreshPanel();
    }catch{ /* Local settings remain available if sync is interrupted. */ }
  }

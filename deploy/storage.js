// Called inside the existing authenticated API after registration and scope checks.
async function workspaceItem(db,user,url,scope,body,ts){
  const kind=url.searchParams.get("kind"),slot=url.searchParams.get("slot")||"";
  if(kind==="alerts"){
    if(!body){
      const {results}=await db.prepare("SELECT slot,value FROM workspace_items WHERE owner=? AND kind='alerts'").bind(user).all();
      return outcome({scope,value:Object.fromEntries(results.map(r=>[r.slot,JSON.parse(r.value)]))});
    }
    if(!/^[A-Z]{1,5}$/.test(slot)||!Object.hasOwn(assets,"/history/"+slot+".json"))fail(400,"Unknown symbol.");
    if(body.value===null){
      await db.prepare("DELETE FROM workspace_items WHERE owner=? AND kind='alerts' AND slot=?").bind(user,slot).run();
    }else{
      const {mode,target}=body.value||{};
      if(!["above","below","move","earnings"].includes(mode)||
         (mode==="earnings"?target!==null:!Number.isFinite(target)||target<=0||target>1000000))
        fail(400,"Invalid alert.");
      await db.prepare("INSERT INTO workspace_items(owner,kind,slot,value,updated) VALUES(?,?,?,?,?) ON CONFLICT(owner,kind,slot) DO UPDATE SET value=excluded.value,updated=excluded.updated")
        .bind(user,kind,slot,JSON.stringify({mode,target}),ts).run();
    }
    return outcome({scope,ok:true});
  }
  if(kind==="reflection") return reflections(db,user,url,scope,body,ts);
  const news=kind==="news";
  const session=kind==="session";
  if(session?!/^(?:2|3)?$/.test(slot):news?!/^[A-Z][A-Z0-9.-]{0,11}$/.test(slot):!["session","preferences"].includes(kind)||slot)
    fail(400,"Unknown workspace item.");
  if(!body){
    const row=await db.prepare("SELECT value,updated FROM workspace_items WHERE owner=? AND kind=? AND slot=?").bind(user,kind,slot).first();
    const value=row?JSON.parse(row.value):null;
    return outcome({scope,...(session?{revision:row?.updated??null,updated:row?.updated?.split("|")[0]??null}:{}),value:news && value?.checked<Date.now()-2592000000?null:value});
  }
  let value=body.value;
  if(!value || typeof value!=="object" || Array.isArray(value)) fail(400,"Invalid item.");
  if(news){
    if(!Number.isFinite(value.checked)||value.checked>Date.now()+300000||value.checked<Date.now()-2592000000||
       !Array.isArray(value.items)||value.items.length>6||!value.items.length) fail(400,"Invalid feed.");
    const items=value.items.map(item=>{
      if(!item || typeof item.title!=="string" || item.title.length>600 || !Number.isFinite(item.time) ||
        typeof item.url!=="string" || !/^https?:\/\//i.test(item.url) || item.url.length>4096) fail(400,"Invalid story.");
      return {title:item.title,url:item.url,time:item.time,publisher:String(item.publisher||"").slice(0,160),context:String(item.context||"").slice(0,250)};
    });
    value={checked:value.checked,items};
  }else if(kind==="preferences"){
    const {difficulty,speed,goal}=value;
    if(!["normal","easy","hard"].includes(difficulty)||!["1","3","8"].includes(speed)||
       !["","Reduce peak exposure","Limit drawdown","Improve closing profit"].includes(goal)) fail(400,"Invalid preferences.");
    value={difficulty,speed,goal};
  }else if(value.version!==2 || !Number.isSafeInteger(value.seed)||!value.data?.stocks||
       !Array.isArray(value.extended?.orders)||!["easy","normal","hard"].includes(value.difficulty)){
    fail(400,"Invalid saved market.");
  }
  if(session){
    // An atomic compare-and-set also covers two devices creating the same slot.
    const expected=body.expected??null;
    const nonce=body.requestId;
    if((expected!==null && (typeof expected!=="string"||expected.length>128))||
       typeof nonce!=="string"||!/^[a-f0-9-]{36}$/i.test(nonce)) fail(400,"Refresh QuantLab before saving.");
    const revision=ts+"|"+nonce;
    const args=[user,kind,slot,JSON.stringify(value),revision];
    const result=expected===null
      ? await db.prepare("INSERT OR IGNORE INTO workspace_items(owner,kind,slot,value,updated) VALUES(?,?,?,?,?)").bind(...args).run()
      : await db.prepare("UPDATE workspace_items SET value=?,updated=? WHERE owner=? AND kind=? AND slot=? AND updated=?").bind(args[3],revision,user,kind,slot,expected).run();
    if(result.meta.changes) return outcome({scope,revision,updated:ts});
    const row=await db.prepare("SELECT updated FROM workspace_items WHERE owner=? AND kind=? AND slot=?").bind(user,kind,slot).first();
    if(row?.updated?.endsWith("|"+nonce)) return outcome({scope,revision:row.updated,updated:row.updated.split("|")[0]});
    fail(409,"This save has changed. Load it or use another slot.");
  }
  await db.prepare(`INSERT INTO workspace_items(owner,kind,slot,value,updated) VALUES(?,?,?,?,?)
    ON CONFLICT(owner,kind,slot) DO UPDATE SET value=excluded.value,updated=excluded.updated
    WHERE excluded.kind!='news' OR json_extract(excluded.value,'$.checked')>=json_extract(workspace_items.value,'$.checked')`)
    .bind(user,kind,slot,JSON.stringify(value),ts).run();
  if(news) await db.prepare("DELETE FROM workspace_items WHERE owner=? AND kind='news' AND slot IN (SELECT slot FROM workspace_items WHERE owner=? AND kind='news' ORDER BY updated DESC LIMIT -1 OFFSET 100)").bind(user,user).run();
  return outcome({scope,ok:true});
}

function validRecording(r,run){
  const integer=Number.isSafeInteger;
  if(!r || r.version!==1 || !Array.isArray(r.fills)||!r.fills.length||r.fills.length>5000||
     !Array.isArray(r.marks)||r.marks.length<2||r.marks.length>7500||
     !r.prices||Array.isArray(r.prices)||typeof r.prices!=="object") return false;
  const symbols=Object.keys(r.prices);
  if(!symbols.length||symbols.length>100||!symbols.every(id=>/^[A-Z][A-Z0-9.-]{0,15}$/.test(id)&&
    Array.isArray(r.prices[id])&&r.prices[id].length===run.duration+1&&r.prices[id].every(v=>Number.isFinite(v)&&v>0))) return false;
  if(!r.fills.every(f=>f&&integer(f.t)&&f.t>=0&&f.t<=run.duration&&typeof f.id==="string"&&symbols.includes(f.id)&&
    ["buy","sell"].includes(f.side)&&integer(f.qty)&&f.qty>0&&Number.isFinite(f.price)&&f.price>0&&
    Number.isFinite(f.cost)&&typeof f.source==="string"&&f.source.length<=160)) return false;
  let t=0,n=0;
  for(const mark of r.marks){
    if(!Array.isArray(mark)||mark.length!==3||!integer(mark[0])||mark[0]<t||mark[0]>run.duration||
       !integer(mark[1])||mark[1]<n||mark[1]>r.fills.length||!Number.isFinite(mark[2])) return false;
    t=mark[0];
    while(n<mark[1]) if(r.fills[n++].t!==t) return false;
  }
  return r.marks[0].every(v=>v===0)&&n===r.fills.length&&t===run.duration&&Math.abs(r.marks.at(-1)[2]-run.pnl)<.005;
}

async function readRecording(db,user,url,scope){
  const id=url.searchParams.get("id"),desk=url.searchParams.get("desk");
  if(!identifier(id)||!["buy","sell"].includes(desk)) fail(400,"Invalid recording.");
  const row=await db.prepare("SELECT entry,replay FROM journal WHERE owner=? AND id=? AND json_extract(entry,'$.desk')=? AND replay IS NOT NULL").bind(user,id,desk).first();
  if(!row) return outcome({error:"Recording unavailable."},404);
  return outcome({scope,run:JSON.parse(row.entry),recording:JSON.parse(row.replay)});
}
// Notes use the authenticated owner and an existing journal entry, never a supplied owner.
async function reflections(db,user,url,scope,body,ts){
  const desk=url.searchParams.get("desk");
  if(!["buy","sell"].includes(desk)) fail(400,"Unknown desk.");
  if(!body){
    const {results}=await db.prepare(`SELECT j.id,w.value FROM journal j
      JOIN workspace_items w ON w.owner=j.owner AND w.slot=j.id AND w.kind='reflection'
      WHERE j.owner=? AND json_extract(j.entry,'$.desk')=?
      ORDER BY j.finished_at DESC,j.id DESC LIMIT 100`).bind(user,desk).all();
    return outcome({scope,desk,notes:results.map(r=>({id:r.id,...JSON.parse(r.value)}))});
  }
  const {id,tag,note,next}=body;
  const tags=desk==="buy"?["size","entry","exit","cash"]:["spread","hedge","inventory","response"];
  if(!identifier(id)||![...tags,""].includes(tag)||typeof note!=="string"||note.length>600||
     typeof next!=="string"||next.length>240) fail(400,"Invalid journal note.");
  const owned=await db.prepare("SELECT 1 FROM journal WHERE owner=? AND id=? AND json_extract(entry,'$.desk')=?").bind(user,id,desk).first();
  if(!owned) return outcome({error:"Session unavailable."},404);
  const value={tag,note:note.trim(),next:next.trim()};
  if(!value.tag&&!value.note&&!value.next){
    await db.prepare("DELETE FROM workspace_items WHERE owner=? AND kind='reflection' AND slot=?").bind(user,id).run();
  }else{
    await db.prepare(`INSERT INTO workspace_items(owner,kind,slot,value,updated) VALUES(?,'reflection',?,?,?)
      ON CONFLICT(owner,kind,slot) DO UPDATE SET value=excluded.value,updated=excluded.updated`)
      .bind(user,id,JSON.stringify(value),ts).run();
  }
  return outcome({scope,desk,id,ok:true});
}

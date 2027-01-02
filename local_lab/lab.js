"use strict";
const $ = id => document.getElementById(id);
const paths = {
  upload:'M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5',
  download:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  play:'M6 4v16l13-8z', gain:'M2 18l7-8 5 4 8-10m-7 0h7v7',
  loss:'M2 5l7 8 5-4 8 10m-7 0h7v-7',
  wallet:'M20 7H4V4h14v3M4 7v13h16V7m0 5h-6v4h6',
  bars:'M5 20v-7m7 7V4m7 16V9'
};
const icon = name => '<svg width="17" height="17" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const usd = n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
const pct = n=>(n>0?'+':'')+n.toFixed(2)+'%';
const modelFor = id=>cases.find(m=>m.id===id);
const requireThat = (ok,message)=>{if(!ok) throw Error(message)};
function notice(message=''){
  $('notice').hidden=!message;
  $('notice').textContent=message;
}
function read(key, fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function persist(key,value){
  try{localStorage.setItem(key,JSON.stringify(value))}
  catch{notice('Browser storage unavailable. Export your results or save your session before closing.')}
}
let source=archive, forward=false, session=read('qh-forward-v1',null), result;
let log=read('qh-history-v1',[]), tab='trades', drawdown=false;
for(const m of cases) $('model').add(new Option(m.name,m.id));
function describe(){
  $('rule').textContent=modelFor($('model').value).rule;
}
$('model').onchange=describe;
function limits(){
  const freq=$('freq').value, list=source.SPY[freq];
  const start=iso(list[freq==='1d'?253:53][0]), end=iso(list.at(freq==='1d'?-1:-2)[0]);
  for(const id of ['from','to']){
    $(id).min=start;
    $(id).max=end;
    $(id).value=id==='from'?start:end;
  }
  $('source').textContent=(source===archive?'Bot archive':'Imported data')+' · '+Object.keys(source).length+' symbols · through '+end;
}
$('freq').onchange=limits;
function settings(){
  return {id:$('model').value, freq:$('freq').value, from:$('from').value, to:$('to').value,
          amount:+$('money').value, bps:+$('cost').value};
}
function simulateRange(bars,cfg){
  const data=prepare(bars,cfg.freq);
  data.start=Math.max(data.start,data.days.findIndex(d=>d>=cfg.from));
  data.days=data.days.filter(d=>d<=cfg.to);
  requireThat(data.days.at(-1)>=cfg.from && data.start<data.days.length,'Choose a range containing a trading session after warm-up.');
  const dates=data.days.slice(data.start);
  const cache=new Map();
  function run(id){
    if(cache.has(id))return cache.get(id);
    const needs={growth:['QQQ'],rotation:['IEF','GLD','TLT'],dual:basket,inverse:basket,balanced:basket}[id]||[];
    requireThat(needs.every(s=>data.frames[s]?.[data.start-1]?.score!=null && Number.isFinite(data.frames[s][data.start-1].score)),
      'This strategy requires a full warm-up for '+needs.join(', ')+'.');
    const sim=simulate(data,modelFor(id),cfg.bps,id==='memory'?run('raw').outcomes:[],cfg.amount);
    const report={...sim,...metrics(sim.curve,data.year,cfg.amount)};
    cache.set(id,report);
    return report;
  }
  return {data,cfg,dates,run,main:run(cfg.id),spy:run('spy')};
}
function show(r,record=false){
  result=r;
  const {cfg,main:m,spy,dates}=r;
  const name=modelFor(cfg.id).name;
  if(record){
    log.unshift({name,first:dates[0],last:dates.at(-1),...cfg,total:m.total,dd:m.drawdown,end:m.end,
      source:source===archive?'Archive':'CSV',count:r.data.symbols.length});
    log=log.slice(0,100);
    persist('qh-history-v1',log);
  }
  const blocks=[
    ['Ending equity',usd(m.end),'wallet','From '+usd(cfg.amount)],
    ['Total return',pct(m.total),'gain','SPY '+pct(spy.total),m.total>=0?'up':'down'],
    ['Max drawdown',pct(m.drawdown),'loss','Peak to trough','down'],
    ['Sharpe ratio',m.sharpe?.toFixed(2)??'—','bars','Annualized']
  ];
  $('stats').innerHTML=blocks.map(([title,value,i,note,color])=>
    '<div class="panel"><p class="row">'+title+icon(i)+'</p><b class="'+(color||'')+'">'+value+'</b><small>'+note+'</small></div>').join('');
  $('series').textContent=name;
  $('period').textContent=dates[0]+' – '+dates.at(-1)+'  ·  '+dates.length+(cfg.freq==='1d'?' sessions':' weeks')+'  ·  '+cfg.bps+' bps per fill  ·  '+m.fills.length+' fills';
  $('exportBtn').disabled=false;
  $('trades').click();
  plot();
}
function grid(head,rows){
  return '<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function renderTable(){
  if(!result){$('table').textContent='';return}
  const {main,data,run}=result;
  if(tab==='trades'){
    $('table').innerHTML=grid(['Date','Symbol','Side','Shares','Fill price','Value'],main.fills.slice().reverse().map(([i,s,n,p])=>
      [data.days[i],s,n>0?'<span class="up">Buy</span>':'<span class="down">Sell</span>',Math.abs(n),usd(p),usd(Math.abs(n)*p)]));
    if(!main.fills.length)$('table').innerHTML+='<p style="padding:20px">No fills in this period.</p>';
  }else if(tab==='positions'){
    const held={};
    for(const [,s,n] of main.fills)held[s]=(held[s]||0)+n;
    let cash=main.curve.at(-1);
    const rows=Object.entries(held).filter(([,n])=>n).map(([s,n])=>{
      const price=data.frames[s][data.days.length-1].c;
      cash-=n*price;
      return [s,n,usd(price),usd(price*n)];
    });
    $('table').innerHTML=grid(['Symbol','Shares','Last close','Value'],[...rows,['Cash','—','—',usd(cash)]]);
  }else{
    const rows=cases.map(m=>{
      try{const r=run(m.id);return [m.name,r.total,pct(r.drawdown),r.sharpe?.toFixed(2)??'—',r.fills.length]}
      catch{return [m.name,null,'—','—','—']}
    }).sort((a,b)=>(b[1]??-Infinity)-(a[1]??-Infinity));
    $('table').innerHTML=grid(['Strategy','Return','Drawdown','Sharpe','Fills'],rows.map(([name,n,...rest])=>[name,n===null?'Unavailable':pct(n),...rest]));
  }
  $('table').scrollTop=0;
}
for(const id of ['trades','positions','compare']) $(id).onclick=()=>{
  tab=id;
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('active',b.id===id));
  renderTable();
};
function plot(hover){
  const canvas=$('graph'), ctx=canvas.getContext('2d'), w=canvas.clientWidth,h=canvas.clientHeight;
  const scale=devicePixelRatio;
  canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale);
  $('tip').hidden=true;
  if(!result)return;
  const {dates,main,spy,cfg}=result;
  const curves=[main,spy].map(m=>{
    let peak=cfg.amount;
    return m.curve.map(v=>{peak=Math.max(peak,v);return drawdown?100*(v/peak-1):v});
  });
  const low=curves.reduce((a,c)=>c.reduce((x,v)=>Math.min(x,v),a),drawdown?0:cfg.amount);
  const high=curves.reduce((a,c)=>c.reduce((x,v)=>Math.max(x,v),a),drawdown?0:cfg.amount);
  const gap=(high-low||1)/5;
  const step=10**Math.floor(Math.log10(gap));
  const tick=([1,2,2.5,5,10].find(n=>n*step>=gap)||10)*step;
  const bottom=Math.floor(low/tick)*tick,top=Math.max(bottom+tick,Math.ceil(high/tick)*tick);
  const left=w>500?80:60,right=w-24,base=h-33;
  const x=i=>left+(right-left)*i/Math.max(1,dates.length-1),y=v=>base-(base-12)*(v-bottom)/(top-bottom);
  ctx.font='12px Arial';ctx.fillStyle='#737d95';ctx.textAlign='right';
  for(let i=0;i<=Math.round((top-bottom)/tick);i++){
    const v=bottom+i*tick;
    ctx.fillText(drawdown?round(v)+'%':'$'+v.toLocaleString('en-US',{notation:w<500||high>=1e6?'compact':'standard',maximumFractionDigits:2}),left-10,y(v)+4);
    ctx.fillStyle='#ebedf4';ctx.fillRect(left,y(v),right-left,1);ctx.fillStyle='#737d95';
  }
  ctx.textAlign='center';
  const count=Math.min(dates.length,Math.max(2,Math.floor((right-left)/95)));
  for(let i=0;i<count;i++){
    const j=Math.round(i*(dates.length-1)/Math.max(count-1,1));
    const fmt=dates.length<70&&cfg.freq==='1d'?{month:'short',day:'numeric'}:{month:'short',year:'2-digit'};
    ctx.fillText(new Date(dates[j]).toLocaleDateString('en-US',{...fmt,timeZone:'UTC'}),x(j),h-8);
  }
  for(const k of [1,0]){
    ctx.beginPath();curves[k].forEach((v,i)=>ctx.lineTo(x(i),y(v)));
    ctx.strokeStyle=k?'#95a1b8':'#6749ec';ctx.lineWidth=k?1.7:2.5;ctx.lineJoin='round';ctx.setLineDash(k?[5,4]:[]);ctx.stroke();
    if(!k){
      ctx.lineTo(x(dates.length-1),base);ctx.lineTo(left,base);
      const gradient=ctx.createLinearGradient(0,0,0,base);
      gradient.addColorStop(0,'#7658ff40');gradient.addColorStop(1,'#7658ff04');ctx.fillStyle=gradient;ctx.fill();
    }
    ctx.beginPath();ctx.arc(x(dates.length-1),y(curves[k].at(-1)),3,0,7);ctx.fillStyle=ctx.strokeStyle;ctx.fill();
  }
  if(hover>=left&&hover<=right){
    const i=Math.round((hover-left)/(right-left)*(dates.length-1));
    ctx.fillStyle='#8186a5';ctx.fillRect(x(i),10,1,base-10);
    const tip=$('tip'),fmt=drawdown?pct:usd;
    tip.innerHTML=dates[i]+'<br>Strategy '+fmt(curves[0][i])+'<br>SPY '+fmt(curves[1][i]);
    tip.hidden=false;tip.style.top='12px';tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)+(hover>w/2?-tip.offsetWidth-10:10)))+'px';
  }
}
$('graph').onpointermove=e=>plot(e.offsetX);
$('graph').onpointerleave=()=>plot();
new ResizeObserver(()=>plot()).observe($('graph'));
for(const id of ['dd','value'])$(id).onclick=()=>{
  drawdown=id==='dd';$('dd').classList.toggle('active',drawdown);$('value').classList.toggle('active',!drawdown);plot();
};
function download(filename,body){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([body],{type:'application/octet-stream'}));a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('exportBtn').onclick=()=>{
  const {cfg,main,spy,dates,data}=result;
  const rows=[['date','strategy','timeframe','capital','bps','equity','spy_equity','symbol','shares_signed','fill_price']];
  const fills=new Map();
  for(const [i,...fill] of main.fills){
    if(!fills.has(i))fills.set(i,[]);
    fills.get(i).push(fill);
  }
  dates.forEach((date,i)=>{
    for(const fill of fills.get(i+data.start)||[['','','']])
      rows.push([date,cfg.id,cfg.freq,cfg.amount,cfg.bps,round(main.curve[i]),round(spy.curve[i]),...fill]);
  });
  download('signal-'+cfg.id+'-'+dates.at(-1)+'.csv',rows.map(r=>r.join(',')).join('\r\n'));
};
function modal(title,html){
  $('modalTitle').textContent=title;
  $('body').innerHTML=html;
  $('modal').showModal();
}
$('historyBtn').onclick=()=>{
  modal('Run history','<p>Last 100 backtests saved in this browser.</p><div class="scroll" id="past"></div>');
  // Text nodes keep saved metadata separate from markup.
  for(const r of log){
    const p=document.createElement('p');
    p.textContent=r.name+' · '+r.source+' ('+r.count+') · '+r.freq+' · '+r.first+' to '+r.last+' · '+usd(r.amount)+' at '+r.bps+' bps · '+pct(r.total)+' return · '+pct(r.dd)+' drawdown';
    $('past').append(p);
  }
  if(!log.length)$('past').textContent='Run a backtest to save its summary.';
};
const header='date,symbol,open,high,low,close,volume';
const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&iso(Date.parse(d)/1000)===d;
function parseCSV(text){
  const lines=text.trim().split(/\r?\n/);
  const clean=line=>line.split(',').map(s=>s.trim().replace(/^"(.*)"$/,'$1'));
  requireThat(clean(lines.shift()).join(',').toLowerCase()===header,'Expected CSV header '+header);
  const bars=Object.create(null);
  for(const [i,line] of lines.entries()){
    if(!line.trim())continue;
    const [date,s,...values]=clean(line);
    requireThat(validDate(date)&&/^[A-Z][A-Z0-9.-]{0,11}$/.test(s||'')&&values.length===5&&values.every(v=>v&&Number.isFinite(+v)),'Invalid CSV row '+(i+2));
    (bars[s]??={'1d':[]})['1d'].push([Date.parse(date)/1000,...values.map(Number)]);
  }
  requireThat(bars.SPY?.['1d'].length>=254,'Include SPY with at least 254 daily bars for the benchmark and warm-up.');
  for(const series of Object.values(bars))series['1d'].sort((a,b)=>a[0]-b[0]);
  prepare(bars,'1d');
  return bars;
}
function csv(bars){
  const lines=[header];
  for(const [s,series] of Object.entries(bars))
    for(const [t,...row] of series['1d'])lines.push([iso(t),s,...row].join(','));
  return lines.join('\n');
}
function chooseBars(bars){
  if(!forward){
    const cfg=settings();
    try{
      simulateRange(bars,{...cfg,freq:'1d',from:'0001-01-01',to:'9999-12-31'});
    }catch{
      $('model').value='memory';
      describe();
      notice('Switched to Dip recovery because this data cannot run your previous settings.');
    }
  }
  source=bars;
  $('freq').value='1d';
  $('freq').disabled=forward||source!==archive;
  limits();
  if(!forward)show(simulateRange(source,settings()));
  else switchMode(true);
}
$('importBtn').onclick=()=>{
  modal('Market data','<p>Import daily OHLCV prices in USD. Use consistent split adjustments, one row per symbol per session, and include SPY. Symbols may start later but must match the SPY calendar thereafter. The first 253 sessions warm up indicators.</p><code>'+header+'</code><p>Use completed sessions only. Check your provider for missing days. Weekly tests use the bundled archive.</p><button id="sample">Export current daily bars</button> <button id="reset">Use bot archive</button><label>Load daily CSV<input type="file" accept=".csv" id="file"></label><label>Restore saved forward test<input type="file" accept=".json" id="restore"></label><p id="error" class="down"></p>');
  $('sample').onclick=()=>download('daily.csv',csv(session&&forward?session.bars:source));
  $('reset').disabled=$('file').disabled=!!(forward&&session);
  $('restore').disabled=!!session;
  $('reset').onclick=()=>{chooseBars(archive);$('modal').close()};
  for(const id of ['restore','file'])$(id).onchange=async e=>{
    try{
      const text=await e.target.files[0].text();
      if(id==='file')chooseBars(parseCSV(text));
      else{
        const {id,amount,bps,start,rows}=JSON.parse(text);
        requireThat(modelFor(id)&&validDate(start)&&typeof amount==='number'&&amount>=1&&amount<=1e9&&typeof bps==='number'&&bps>=0&&bps<=500,'Invalid session settings.');
        requireThat(start<=nyDate(),'Session lock date is in the future.');
        const bars=parseCSV(rows);
        requireThat(iso(bars.SPY['1d'].at(-1)[0])<=nyDate(),'Future prices are not allowed.');
        requireThat(iso(bars.SPY['1d'][252][0])<=start,'Missing warm-up.');
        update({id,amount,bps,start,bars});
      }
      $('modal').close();
    }catch(err){$('error').textContent=err.message}
  };
};
function nyDate(){
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
}
function nextDate(d){return iso(Date.parse(d)/1000+86400)}
function forwardResult(s){
  const to=iso(s.bars.SPY['1d'].at(-1)[0]);
  if(to<=s.start)return null;
  return simulateRange(s.bars,{id:s.id,amount:s.amount,bps:s.bps,freq:'1d',from:nextDate(s.start),to});
}
function update(s){
  forwardResult(s);
  session=s;
  switchMode(true);
  persist('qh-forward-v1',s);
}
function append(previous,incoming){
  const revised=[];
  const last=previous.SPY['1d'].at(-1)[0];
  requireThat(Object.keys(previous).sort().join()===Object.keys(incoming).sort().join(),'Refresh with the same symbols as the original session.');
  requireThat(incoming.SPY['1d'].at(-1)[0]>last,'No new sessions found.');
  const combined={};
  for(const [s,series] of Object.entries(previous)){
    const rows=incoming[s]['1d'], prior=rows.find(r=>r[0]===last);
    requireThat(prior,'Missing overlapping close for '+s+'.');
    // Adjusted providers can revise history after a distribution or split.
    // Keep a continuous price basis without changing already recorded fills.
    const ratio=series['1d'].at(-1)[4]/prior[4];
    if(Math.abs(ratio-1)>.0001)revised.push(s);
    const extra=rows.filter(r=>r[0]>last).map(([t,o,h,l,c,v])=>
      [t,o*ratio,h*ratio,l*ratio,c*ratio,v]);
    combined[s]={'1d':series['1d'].concat(extra)};
  }
  if(revised.length)requireThat(confirm('Revised overlap prices for '+revised.join(', ')+'. Continue only if these are adjustments from the same provider. New prices will be scaled to the saved closing price basis.'),'Update cancelled.');
  prepare(combined,'1d');
  return combined;
}
function switchMode(isForward){
  forward=isForward;
  notice();
  $('back').classList.toggle('active',!forward);
  $('forward').classList.toggle('active',forward);
  $('title').textContent=forward?'Forward test':'Strategy lab';
  $('subtitle').textContent=forward?'Track a fixed strategy on new daily bars. No orders are sent.':'Backtest your trading strategies against historical market data.';
  $('range').hidden=forward;
  $('session').hidden=!forward||!session;
  $('options').disabled=!!(forward&&session);
  $('freq').disabled=forward||source!==archive;
  $('compare').hidden=forward;
  $('run').innerHTML=icon('play')+(forward?(session?'Update from CSV':'Start forward test'):'Run backtest');
  if(forward)$('freq').value='1d';
  limits();
  if(!forward){
    if(!$('config').checkValidity()){
      $('money').value=50000;$('cost').value=5;
    }
    try{show(simulateRange(source,settings()))}
    catch(err){
      $('model').value='memory';describe();show(simulateRange(source,settings()));notice(err.message+' Showing Dip recovery.');
    }
    return;
  }
  if(session){
    $('model').value=session.id;$('money').value=session.amount;$('cost').value=session.bps;describe();
    const last=iso(session.bars.SPY['1d'].at(-1)[0]);
    $('source').textContent=Object.keys(session.bars).length+' symbols · through '+last;
    notice('Settings locked on '+session.start+'. Load a refreshed daily CSV with the same symbols and overlapping history. Only sessions after the lock date count. Save a session file for backup.');
    const r=forwardResult(session);
    if(r){show(r);return}
  }else notice('Load recent daily data under Market data before starting. Settings lock today in New York. Use a fresh CSV after each subsequent market close.');
  result=null;
  $('exportBtn').disabled=true;
  $('stats').innerHTML=$('table').innerHTML='';
  $('series').textContent='Strategy';
  $('period').textContent=session?'Waiting for new closed sessions.':'Start a test to track future results.';
  plot();
}
$('forward').onclick=()=>switchMode(true);
$('back').onclick=()=>switchMode(false);
$('save').onclick=()=>{
  const {bars,...cfg}=session;
  download('forward-'+cfg.start+'.json',JSON.stringify({...cfg,rows:csv(bars)}));
};
$('end').onclick=()=>{
  if(confirm('Remove the active session from this browser? Save a session file first to resume it later.')){
    session=null;persist('qh-forward-v1',null);switchMode(true);
  }
};
$('config').onsubmit=e=>{
  e.preventDefault();
  try{
    notice();
    if(!forward){show(simulateRange(source,settings()),true);notice('Backtest complete. Summary saved in Run history.');return}
    if(!session){
      const {id,amount,bps}=settings(),start=nyDate();
      requireThat(iso(source.SPY['1d'].at(-1)[0])<=start,'Use completed data through today or earlier.');
      simulateRange(source,settings());
      update({id,amount,bps,start,bars:parseCSV(csv(source))});
    }else{
      modal('Update forward test','<p>Choose a full daily CSV through the most recent completed session. Previously saved bars stay fixed.</p><input type="file" accept=".csv" id="refresh"><p class="down" id="error"></p>');
      $('refresh').onchange=async e=>{
        try{
          const incoming=parseCSV(await e.target.files[0].text());
          requireThat(iso(incoming.SPY['1d'].at(-1)[0])<=nyDate(),'Future prices are not allowed.');
          update({...session,bars:append(session.bars,incoming)});
          $('modal').close();
        }catch(err){$('error').textContent=err.message}
      };
    }
  }catch(err){notice(err.message+' Previous results are unchanged.')}
};
describe();switchMode(false);

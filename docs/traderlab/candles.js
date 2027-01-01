"use strict";
// Index zero is the opening mark. Each following sample closes one simulated second.
// Consecutive bars share the boundary price, with no extra bar at an exact boundary.
const deskCandles = (() => {
  function aggregate(prices, seconds) {
    if (!Number.isInteger(seconds) || seconds < 1) throw RangeError("Invalid candle duration");
    const bars=[];
    for (let t=0;t<prices.length-1;t+=seconds) {
      const end=Math.min(t+seconds,prices.length-1);
      let high=prices[t],low=high;
      for(let i=t+1;i<=end;i++) {
        high=Math.max(high,prices[i]);
        low=Math.min(low,prices[i]);
      }
      bars.push({t,end,open:prices[t],high,low,close:prices[end]});
    }
    return bars;
  }

  // Price histories append one mark per second. Only the unfinished bar can change.
  function extend(bars,prices,seconds){
    if(!bars.length)return aggregate(prices,seconds);
    const last=bars.at(-1);
    if(last.end>=prices.length||prices[last.end]!==last.close)return aggregate(prices,seconds);
    if(last.end===prices.length-1)return bars;
    const start=last.end-last.t===seconds?last.end:bars.pop().t;
    for(const b of aggregate(prices.slice(start),seconds))bars.push({...b,t:b.t+start,end:b.end+start});
    return bars;
  }
  const mounts=new WeakMap();
  const stamp=t=>String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
  const money=n=>"$"+n.toFixed(2);
  const up="#58e0b6",down="#ff797f",gold="#ffb351";

  function mount(canvas) {
    const wrap=canvas.parentElement;
    const controls=document.createElement("div");
    controls.className="dc-controls";
    controls.innerHTML='<div role="group" aria-label="Candle interval">'+
      [5,15,30,60].map(n=>'<button type="button" data-seconds="'+n+'" aria-pressed="'+(n===5)+'">'+(n===60?"1m":n+"s")+'</button>').join("")+
      '</div><button type="button" class="dc-average" aria-pressed="true" title="Five-bar simple moving average">SMA 5</button>';
    wrap.before(controls);
    const readout=document.createElement("div");
    readout.className="dc-values";
    wrap.before(readout);
    const nav=document.createElement("div");
    nav.className="dc-nav";
    nav.innerHTML='<button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Zoom in">+</button>'+
      '<input type="range" min="0" max="0" value="0" aria-label="Inspect candle"><button type="button">Latest</button>';
    wrap.after(nav);
    // In the hosted portfolio desk the next sibling is the live holdings
    // table. Only write into a chart caption owned by this component.
    let help=nav.nextElementSibling;
    if (!help?.matches("#dealerChartNote, [data-chart-help]")) {
      help=document.createElement("p");
      help.className="tiny muted";
      help.dataset.chartHelp="";
      nav.after(help);
    }
    const note=document.createElement("details");
    note.className="dc-note";
    help.after(note);
    const slider=nav.querySelector("input");
    const [minus,plus,latest]=nav.querySelectorAll("button");
    const average=controls.querySelector(".dc-average");
    const ctx=canvas.getContext("2d");
    let prices, ticker, bars=[], interval=5, selection=null, hover=null, count=40, showMean=true;
    let left=0,step=1,first=0,last=0;
    function research(id) {
      const data=companyCoverage[id];
      const fallback={title:"Can higher ad prices offset rising costs?",
        idea:"Alphabet earns advertising revenue from both the number of paid interactions and the price of each interaction. A higher price can mask slowing demand.",
        test:"Compare changes in paid clicks and cost per click with the costs of serving ads and running computing infrastructure.",
        risk:"Higher spending on AI can reduce cash flow before new services generate revenue."};
      const x=data||(id==="GOOGL"?fallback:null);
      if(!x){note.hidden=true;return;}
      note.hidden=false;
      note.replaceChildren();
      for(const [tag,value] of [["summary","QuantHangar research note · "+id],["h3",x.title],["p",x.idea],
        ["h4","What to check"],["p",x.test],["h4","Risk"],["p",x.risk],["small","Research context only. Session prices and news are fictional."]]){
        const el=document.createElement(tag);
        el.textContent=value;
        note.append(el);
      }
    }
    let previousReadout;
    function paint() {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!prices||!w||!h) return;
      const ratio=Math.min(2,window.devicePixelRatio||1);
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      }
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,w,h);
      ctx.font="11px monospace";
      const right=w-65,top=14,bottom=h-25;
      const n=bars.length;
      const focus=selection??n-1;
      const size=Math.max(4,Math.min(count,Math.floor(right/4)));
      first=Math.max(0,Math.min(n-size,focus-Math.floor(size/2)));
      last=Math.min(n-1,first+size-1);
      step=(right-8)/Math.max(8,last-first+1);
      left=right-step*(last-first+1);
      const x=i=>left+step*(i-first+.5);
      const visible=bars.slice(first,last+1);
      const mean=i=>(bars[i].close+bars[i-1].close+bars[i-2].close+bars[i-3].close+bars[i-4].close)/5;
      const means=showMean?visible.flatMap((_,i)=>i+first>=4?[mean(i+first)]:[]):[];
      const endPrice=n?bars[last].close:prices[0];
      const low=Math.min(endPrice,...visible.map(b=>b.low),...means);
      const high=Math.max(endPrice,...visible.map(b=>b.high),...means);
      const pad=Math.max(.02,(high-low)*.17);
      const y=p=>top+(high+pad-p)*(bottom-top)/(high-low+2*pad);
      function line(x1,y1,x2,y2,color,dash=[]){
        ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
      }
      ctx.textAlign="left";
      for(let i=0;i<=4;i++){
        const level=low-pad+(high-low+2*pad)*i/4;
        line(0,y(level),right,y(level),"#23323e");
        ctx.fillStyle="#b5c6d2";
        if(Math.abs(y(level)-y(endPrice))>16)ctx.fillText(level.toFixed(2),right+7,y(level)+4);
      }
      if(prices[0]>=low-pad && prices[0]<=high+pad)line(0,y(prices[0]),right,y(prices[0]),"#8396a3",[4,5]);
      const inspected=hover??focus;
      const bw=Math.max(2,Math.min(step*.67,22));
      for(let i=first;i<=last;i++){
        const b=bars[i],color=b.close>=b.open?up:down;
        if(i===inspected&&(hover!==null||selection!==null)){
          ctx.fillStyle="#ffffff0d";ctx.fillRect(x(i)-step/2,0,step,bottom);
          line(x(i),0,x(i),bottom,gold,[2,4]);
        }
        line(x(i),y(b.high),x(i),y(b.low),color);
        ctx.fillStyle=color;
        ctx.fillRect(x(i)-bw/2,Math.min(y(b.open),y(b.close)),bw,Math.max(1.5,Math.abs(y(b.close)-y(b.open))));
        if(showMean && i>first && i>=5)line(x(i-1),y(mean(i-1)),x(i),y(mean(i)),gold);
      }
      line(0,y(endPrice),right,y(endPrice),gold,[2,4]);
      if(bars[inspected] && (hover!==null||selection!==null)){
        const closeY=y(bars[inspected].close);
        line(0,closeY,right,closeY,"#cce8f0",[3,5]);
        ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x(inspected),closeY,3,0,2*Math.PI);ctx.fill();
      }
      ctx.fillStyle=gold;ctx.fillRect(right,y(endPrice)-10,65,20);
      ctx.fillStyle="#071019";ctx.fillText(money(endPrice),right+6,y(endPrice)+4);
      ctx.fillStyle="#afc3d4";ctx.fillText(stamp(bars[first]?.t||0),2,h-6);
      if(n){
        ctx.textAlign="right";ctx.fillText(stamp(bars[last].end),right,h-6);
      }else{
        ctx.textAlign="center";ctx.fillText("Start or advance 10 sec",right/2,h*.32);
      }
      const b=bars[inspected];
      const label=b?stamp(b.t)+"–"+stamp(b.end)+(b.end-b.t<interval?" · forming":""):"00:00 · Open";
      const parts=[ticker+"  "+label,...(b?["O "+money(b.open),"H "+money(b.high),"L "+money(b.low),"C "+money(b.close)]:[money(endPrice)])];
      const key=parts.join("|");
      if(key!==previousReadout){
        previousReadout=key;
        if(readout.childElementCount!==parts.length)
          readout.replaceChildren(...parts.map(()=>document.createElement("span")));
        parts.forEach((part,i)=>{
          if(readout.children[i].textContent!==part) readout.children[i].textContent=part;
        });
      }
      slider.max=String(Math.max(0,n-1));slider.value=String(Math.max(0,focus));
      slider.disabled=n<2;
      const summary=ticker+" · "+label+(b?" · Open "+money(b.open)+", high "+money(b.high)+", low "+money(b.low)+", close "+money(b.close):" "+money(endPrice));
      slider.setAttribute("aria-valuetext",summary);
      canvas.setAttribute("aria-label",summary);
      latest.disabled=selection===null;
      plus.disabled=size<=5||n<=5;
      minus.disabled=count>=Math.floor(right/4)||count>=n;
      help.textContent="Simulated mid-price · USD · "+(n? "Inspect with the slider or pointer.":"Advance the clock to form the first candle.")+(showMean?" SMA 5 averages five closes.":"");
    }
    function inspect(event){
      if(!bars.length)return;
      const i=Math.max(first,Math.min(last,first+Math.floor((event.clientX-canvas.getBoundingClientRect().left-left)/step)));
      if(event.type==="click"){selection=i;hover=null;}
      else if(hover===i) return;
      else hover=i;
      paint();
    }
    canvas.setAttribute("role","img");
    canvas.onclick=inspect;
    canvas.onpointermove=e=>{if(e.pointerType==="mouse") inspect(e);};
    canvas.onpointerleave=()=>{if(hover!==null){hover=null;paint();}};
    slider.oninput=()=>{selection=+slider.value;hover=null;paint();};
    latest.onclick=()=>{selection=hover=null;paint();};
    plus.onclick=()=>{count=Math.max(5,Math.floor(Math.min(count,bars.length,(canvas.clientWidth-65)/4)/2));paint();};
    minus.onclick=()=>{count*=2;paint();};
    average.onclick=()=>{showMean=!showMean;average.setAttribute("aria-pressed",String(showMean));paint();};
    for(const button of controls.querySelectorAll("[data-seconds]"))button.onclick=()=>{
      interval=+button.dataset.seconds;selection=hover=null;
      for(const other of controls.querySelectorAll("[data-seconds]"))other.setAttribute("aria-pressed",String(button===other));
      bars=aggregate(prices,interval);paint();
    };
    new ResizeObserver(()=>{hover=null;paint();}).observe(canvas);
    return stock=>{
      if(ticker!==stock.id||prices!==stock.history){
        ticker=stock.id;selection=hover=null;bars=[];research(ticker);
      }
      prices=stock.history;
      bars=extend(bars,prices,interval);
      paint();
    };
  }
  function render(canvas,stock){
    if(!canvas.getBoundingClientRect().width)return;
    if(!mounts.has(canvas))mounts.set(canvas,mount(canvas));
    mounts.get(canvas)(stock);
  }
  return {aggregate,extend,render};
})();
if(typeof module!=="undefined")module.exports=deskCandles;

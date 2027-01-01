(() => {
  const root = document.querySelector(".lab-tour");
  const screen = root.querySelector(".lab-screen");
  const steps = [...root.querySelectorAll(".lab-step")];
  const tape = root.querySelector(".lab-tape");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = screen.querySelector("canvas");
  const ctx = canvas.getContext("2d",{alpha:false});
  const usd = n => "$"+n.toFixed(2);
  const pause = tape.querySelector("button");
  const green="#58e0b6", red="#ff737d", orange="#ffb351";
  const clamp = n=> Math.min(1,Math.max(0,n));
  const values = Array.from({length:160},(_,i)=>{
    const wave = .48*Math.sin(i*.43)+.2*Math.sin(i*1.9)+.34*Math.cos(i*.16);
    if (i<76) return 140+wave;
    if (i<98) return 140+wave*clamp((98-i)/6);
    if (i<121) return 140-3.98*clamp((i-101)/9)+wave*clamp((121-i)/8)*clamp((i-98)/3);
    return 136.02+2*clamp((i-121)/20)+wave*clamp((144-i)/5)*clamp((i-121)/4);
  });
  const names=["Market depth","Order filled","News alert","Replay"];
  const wire=["OPENING SESSION","100 SHARES BOUGHT AT $140.02","AD SALES MISS EXPECTATIONS","SOLD AT $138.00"];
  const book=screen.querySelector(".lab-depth");
  let stage=-1, paused=false, frame, lastTime=0, clock=0, lastQuote;
  const averages=values.map((_,i)=>{
    const segment=values.slice(Math.max(0,i-6),i+1);
    return segment.reduce((sum,v)=>sum+v,0)/segment.length;
  });
  const offsets=[12,7,4,2,-2,-4,-7,-12];
  const levels=offsets.map(offset=>{
    const row=document.createElement("div"),span=document.createElement("span");
    const price=document.createTextNode(""),quantity=document.createElement("b");
    row.style.color=offset>0?red:green;
    span.append(price,quantity);row.append(span);
    return {row,price,quantity};
  });
  const spread=document.createElement("p");
  spread.textContent="Spread $0.04 / shares";
  const phone=matchMedia("(max-width:760px)");
  let pendingTape,settle;
  function flushTape(){
    if(pendingTape){
      tape.firstElementChild.textContent=pendingTape.repeat(6);
      pendingTape=null;
    }
  }
  function quote(price) {
    const text=usd(price);
    if (lastQuote===text) return;
    lastQuote=text;
    screen.querySelector("strong").textContent=text;
    const bid=usd(price-.02),ask=usd(price+.02);
    const line="   GOOGL  "+text+"     BID  "+bid+"     ASK  "+ask+"     SPREAD  $0.04     //     SIMULATED NEWS   "+wire[stage]+"     //     QUANTLAB   05 EQUITIES    02 RIVALS    30 MIN     +++   ";
    pendingTape=line;
    if(!scrolling||!phone.matches) flushTape();
    if(stage<2) {
      if(book.firstChild!==levels[0].row){
        const rows=levels.map(level=>level.row);
        rows.splice(4,0,spread);
        book.replaceChildren(...rows);
      }
      levels.forEach((level,i)=>{
        const size=50+Math.round(70*(1+Math.sin(i*13+price*4)));
        level.price.data=usd(price+offsets[i]/100);
        if(level.size!==size){
          level.size=size;
          if(level.quantity.firstChild) level.quantity.firstChild.data=String(size);
          else level.quantity.textContent=size;
          level.row.style.setProperty("--amount",size/2+"%");
        }
      });
    }
  }
  // Bake the fade into the chart when it changes. A full-screen CSS mask
  // would otherwise need compositing even on scrolls between stages.
  let fade;
  function paint(cursor,w,h) {
    const gap=Math.max(11,w/54), edge=w*.72;
    const x=i=>edge+(i-cursor)*gap;
    const y=n=>h*((w < 761 ? .37 : .58)+(140-n)*.046);
    const index=Math.floor(cursor), fraction=cursor-index;
    const last=values[index]+fraction*(values[index+1]-values[index]);
    const start=Math.max(1,index-Math.ceil(edge/gap));
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle="#0a161e";ctx.fillRect(0,0,w,h);
    ctx.font="bold 11px monospace";
    for(let p=132;p<=150;p+=2) {
      ctx.fillStyle="#a5becc12";ctx.fillRect(0,y(p),w,1);
      ctx.fillStyle="#ffbd6988";ctx.fillText(usd(p),w-53,y(p)-4);
    }
    for(let i=start;i<=cursor+25;i++){
      if(i%6===0){ctx.fillStyle="#a5becc12";ctx.fillRect(x(i),0,1,h);}
    }
    ctx.beginPath();
    for(let i=start;i<=index;i++){
      const a=y(values[i-1]), b=y(values[i]);
      const color=b<a?green:red;
      ctx.fillStyle=color;
      ctx.fillRect(x(i)-1,Math.min(a,b)-4,2,8+Math.abs(b-a));
      ctx.fillRect(x(i)-gap*.31,Math.min(a,b),gap*.62,Math.max(2,Math.abs(b-a)));
      ctx.fillStyle=color+"33";
      ctx.fillRect(x(i)-gap*.31,h*.89,gap*.62,-h*(.018+.06*Math.abs(values[i]-values[i-1])));
      const avg=averages[i];
      ctx.lineTo(x(i),y(avg));
    }
    ctx.strokeStyle="#ffb351a0";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle=orange;
    for(let i=.29*h;i<.81*h;i+=5)ctx.fillRect(edge,i,1,2);
    ctx.beginPath();ctx.arc(edge,y(last),4,0,Math.PI*2);ctx.fill();
    ctx.fillRect(edge+8,y(last)-10,60,20);ctx.fillStyle="#060b12";ctx.fillText(usd(last),edge+14,y(last)+4);
    ctx.fillStyle=fade;
    ctx.fillRect(0,0,w,h);
    quote(last);
  }
  let lastCursor, idle, scrolling=false;
  function update(time){
    frame=0;
    if(document.hidden) return;
    // Read all geometry before changing the ticker, order book or canvas.
    const bounds=root.getBoundingClientRect();
    const h=canvas.clientHeight,w=canvas.clientWidth;
    if(!h||!w||bounds.bottom<=0||bounds.top>=innerHeight){
      tape.hidden=true;
      return;
    }
    const tops=steps.map(el=>el.getBoundingClientRect().top);
    const next=tops.filter(top=>top<h*.75).length;
    const hideTape=bounds.bottom<h*.5;
    if(tape.hidden!==hideTape) tape.hidden=hideTape;
    // This is a decorative background. Keep high-DPI phones sharp without
    // allocating a multi-megapixel backing store on large Retina displays.
    const ratio=Math.min(phone.matches&&scrolling&&!reduced.matches?1:2,devicePixelRatio,Math.sqrt(1500000/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height||w!==cssWidth||h!==cssHeight){
      cssWidth=w;cssHeight=h;
      canvas.width=width;canvas.height=height;
      ctx.setTransform(width/w,0,0,height/h,0,0);
      fade=ctx.createLinearGradient(0,0,w,0);
      fade.addColorStop(0,"#060b12df");
      fade.addColorStop(.35,"#060b1299");
      fade.addColorStop(.75,"#060b1200");
      lastCursor=undefined;
    }
    if(next!==stage){
      stage=next;
      screen.dataset.stage=stage;
      screen.querySelector(".tour-label b").textContent="GOOGL / "+names[stage];
      lastQuote=null;
      lastCursor=undefined;
      if(stage===2) book.innerHTML='<p>09:42 / Company wire</p><p class="event">Ad sales fall short of forecasts</p><p>Bid $136.00</p>';
      if(stage===3) book.innerHTML='<p>10:00 / Realised loss</p><p class="event">100 shares　−$202</p><p>50 shares　−$101</p>';
    }
    const moving=!paused&&!reduced.matches&&stage===0;
    if(moving&&!scrolling) clock+=Math.min(60,time-lastTime);
    lastTime=time;
    const anchors=[64+Math.sin(clock/4800)*5,98,121,144];
    let cursor=anchors[0];
    for(let i=0;i<tops.length;i++){
      const t=clamp((h*1.09-tops[i])/(.34*h));
      if(t===1) cursor=anchors[i+1];
      else if(t>0) cursor+=(anchors[i+1]-cursor)*t*t*(3-2*t);
    }
    if(reduced.matches) cursor=anchors[stage];
    if(cursor!==lastCursor){
      paint(cursor,w,h);
      lastCursor=cursor;
    }
    // Native scrolling drives the story. Only animate idle quotes at the top.
    if(moving&&!scrolling) idle=setTimeout(schedule,phone.matches?66:40);
  }
  let cssWidth,cssHeight;
  function schedule(){
    clearTimeout(idle);
    if(!frame) frame=requestAnimationFrame(update);
  }
  pause.onclick=()=>{
    paused=!paused;
    root.classList.toggle("paused",paused);
    pause.textContent=paused?"▶":"Ⅱ";
    pause.setAttribute("aria-label",paused?"Resume market animation":"Pause market animation");
    schedule();
  };
  root.querySelector("#walkTrade").onclick=()=>{
    steps[0].focus({preventScroll:true});
    steps[0].scrollIntoView({behavior:reduced.matches?"instant":"smooth"});
  };
  for(const button of root.querySelectorAll("[data-enter]")){
    button.onclick=()=>document.getElementById(button.dataset.enter).click();
  }
  const sizes=root.querySelectorAll("[data-size]");
  for(const button of sizes) button.onclick=()=>{
    for(const other of sizes) other.setAttribute("aria-pressed",String(other===button));
    root.querySelector("output").textContent="−"+usd((140.02-138)*Number(button.dataset.size));
  };
  new ResizeObserver(schedule).observe(root);
  document.addEventListener("visibilitychange",schedule);
  // Keep the decorative canvas light while swiping. Restore full detail
  // and refresh the long ticker once after momentum scrolling ends.
  function settleScroll(){
    scrolling=false;
    root.classList.remove("is-scrolling");
    flushTape();
    schedule();
  }
  const follow=()=>{
    if(!scrolling&&phone.matches) root.classList.add("is-scrolling");
    scrolling=true;
    clearTimeout(settle);
    settle=setTimeout(settleScroll,160);
    schedule();
  };
  new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting) window.addEventListener("scroll",follow,{passive:true});
    else window.removeEventListener("scroll",follow);
    schedule();
  }).observe(root);
  window.addEventListener("resize",schedule);
  reduced.addEventListener("change",schedule);
  schedule();
})();

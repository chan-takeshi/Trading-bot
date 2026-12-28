(() => {
  const root = document.querySelector(".lab-tour");
  const screen = root.querySelector(".lab-screen");
  const steps = [...root.querySelectorAll(".lab-step")];
  const tape = root.querySelector(".lab-tape");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = screen.querySelector("canvas");
  const ctx = canvas.getContext("2d");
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
  function quote(price) {
    const text=usd(price);
    if (lastQuote===text) return;
    lastQuote=text;
    screen.querySelector("strong").textContent=text;
    const bid=usd(price-.02),ask=usd(price+.02);
    const line="   GOOGL  "+text+"     BID  "+bid+"     ASK  "+ask+"     SPREAD  $0.04     //     SIMULATED NEWS   "+wire[stage]+"     //     QUANTLAB   05 EQUITIES    02 RIVALS    30 MIN     +++   ";
    tape.firstElementChild.textContent=line.repeat(6);
    if(stage<2) {
      const row=(offset,i)=>{
        const size=50+Math.round(70*(1+Math.sin(i*13+price*4)));
        return '<div style="color:'+(offset>0?red:green)+';--amount:'+size/2+'%"><span>'+usd(price+offset/100)+'<b>'+size+'</b></span></div>';
      };
      book.innerHTML=[12,7,4,2].map(row).join("")+"<p>Spread $0.04 / shares</p>"+[-2,-4,-7,-12].map(row).join("");
    }
  }
  function paint(cursor,w,h) {
    const gap=Math.max(11,w/54), edge=w*.72;
    const x=i=>edge+(i-cursor)*gap;
    const y=n=>h*((w < 761 ? .37 : .58)+(140-n)*.046);
    const index=Math.floor(cursor), fraction=cursor-index;
    const last=values[index]+fraction*(values[index+1]-values[index]);
    const start=Math.max(1,index-Math.ceil(edge/gap));
    ctx.clearRect(0,0,w,h);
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
      const avg=values.slice(i-6,i+1).reduce((sum,v)=>sum+v,0)/7;
      ctx.lineTo(x(i),y(avg));
    }
    ctx.strokeStyle="#ffb351a0";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle=orange;
    for(let i=.29*h;i<.81*h;i+=5)ctx.fillRect(edge,i,1,2);
    ctx.beginPath();ctx.arc(edge,y(last),4,0,Math.PI*2);ctx.fill();
    ctx.fillRect(edge+8,y(last)-10,60,20);ctx.fillStyle="#060b12";ctx.fillText(usd(last),edge+14,y(last)+4);
    quote(last);
  }
  function update(time=performance.now()){
    cancelAnimationFrame(frame);
    const bounds=root.getBoundingClientRect();
    const h=canvas.clientHeight,w=canvas.clientWidth;
    if(!h||!w||bounds.bottom<=0||document.hidden) return;
    tape.hidden=bounds.bottom<h*.5;
    const ratio=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
    const next=steps.filter(el=>el.getBoundingClientRect().top<h*.75).length;
    if(next!==stage){
      stage=next;
      screen.dataset.stage=stage;
      screen.querySelector(".tour-label b").textContent="GOOGL / "+names[stage];
      lastQuote=null;
      if(stage===2) book.innerHTML='<p>09:42 / Company wire</p><p class="event">Ad sales fall short of forecasts</p><p>Bid $136.00</p>';
      if(stage===3) book.innerHTML='<p>10:00 / Realised loss</p><p class="event">100 shares　−$202</p><p>50 shares　−$101</p>';
    }
    const moving=!paused&&!reduced.matches;
    if(moving&&stage===0) clock+=Math.min(60,time-lastTime);
    lastTime=time;
    const anchors=[64+Math.sin(clock/4800)*5,98,121,144];
    let cursor=anchors[0];
    steps.forEach((step,i)=>{
      const t=clamp((h*1.09-step.getBoundingClientRect().top)/(.34*h));
      cursor+=(anchors[i+1]-anchors[i])*t*t*(3-2*t);
    });
    paint(reduced.matches?anchors[stage]:cursor,w,h);
    if(moving&&stage===0)frame=requestAnimationFrame(t=>t-lastTime>=32?update(t):schedule());
  }
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(update);}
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
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule);
  reduced.addEventListener("change",schedule);
  schedule();
})();

"use strict";
(() => {
  const el = id => document.getElementById(id);
  const hero = document.querySelector(".scene-stage");
  const relief = document.querySelector(".terrain-image");
  const motion = matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)");
  let hoverFrame=0;
  hero.addEventListener("pointermove", event => {
    if (!motion.matches || hoverFrame || event.pointerType==="touch") return;
    hoverFrame=requestAnimationFrame(()=>{
      hoverFrame=0;
      const r=hero.getBoundingClientRect();
      if(r.width && r.height) relief.style.translate=((event.clientX-r.left)/r.width-.5)*22+"px "+((event.clientY-r.top)/r.height-.5)*16+"px";
    });
  });
  const reset = () => {cancelAnimationFrame(hoverFrame);hoverFrame=0;relief.style.translate="";};
  motion.addEventListener("change", reset);
  hero.addEventListener("pointerleave", reset);

  const {dates, models} = comparison.daily;
  const curves = Object.fromEntries(models.map(m => [m.id, m.curve]));
  const chart = el("equity"), slider = el("sample"), overlay = el("show-loss");
  const last = dates.length - 1;
  const money = new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",maximumFractionDigits:0});
  const dateFormat=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  const day=i=>dateFormat.format(new Date(dates[i]+"T00:00:00Z"));
  el("study-start").textContent = day(0);
  el("study-end").textContent = day(last);
  slider.max = last;
  slider.value = last;
  let model = "memory", width, x, y, losses;
  const values = [...curves.memory,...curves.raw,...curves.spy];
  const low = Math.floor(Math.min(...values)/1000)*1000;
  const high = Math.ceil(Math.max(...values)/1000)*1000;
  function inspect() {
    const i = slider.valueAsNumber;
    const date = el("sample-date");
    date.dateTime = dates[i];
    date.textContent = day(i);
    el("model-value").textContent = money.format(curves[model][i]);
    el("spy-value").textContent = money.format(curves.spy[i]);
    const loss = overlay.checked ? "Drawdown "+losses[i].toFixed(2)+"%" : "";
    el("loss-value").textContent = loss;
    slider.setAttribute("aria-valuetext", [day(i),"Strategy "+el("model-value").textContent,"SPY "+el("spy-value").textContent,loss].join(" "));
    el("cursor").setAttribute("transform","translate("+x(i)+" 0)");
    el("dot-a").setAttribute("cy",y(curves[model][i]));
    el("dot-b").setAttribute("cy",y(curves.spy[i]));
  }
  function draw() {
    width = chart.clientWidth;
    if (!width) return;
    const bottom = overlay.checked ? 166 : 222;
    x = i => 8 + (width-65)*i/last;
    y = v => 16 + (bottom-16)*(high-v)/(high-low);
    let peak = comparison.capital;
    losses = curves[model].map(v => {
      peak = Math.max(v,peak);
      return 100*(v/peak-1);
    });
    const path = (series, scale=y) => series.map((v,i) => (i?"L":"M")+x(i).toFixed(1)+" "+scale(v).toFixed(1)).join("");
    let grid = "";
    for (let k=0;k<=4;k++) {
      const v = low+(high-low)*k/4;
      grid += '<path d="M8 '+y(v)+'H'+x(last)+'" stroke="#304557"/><text x="'+(width-2)+'" y="'+(y(v)+4)+'">'+money.format(v)+'</text>';
    }
    const dd = overlay.checked ? '<path d="M8 182H'+x(last)+'" stroke="#824f41"/><path fill="#ff956a77" d="'+path(losses,v=>182-v*4)+'L'+x(last)+' 182Z"/>' : "";
    chart.innerHTML = grid + dd +
      '<path class="qh-line" pathLength="1" stroke="#afc3e9" d="'+path(curves.spy)+'"/>'+
      '<path class="qh-line" pathLength="1" stroke="#72e3cd" d="'+path(curves[model])+'"/>'+
      '<g id="cursor"><path d="M0 10V225" stroke="#effaff80" stroke-dasharray="3 4"/><circle r="4" id="dot-b" fill="#afc3e9"/><circle r="4" id="dot-a" fill="#72e3cd"/></g>';
    inspect();
  }
  overlay.parentElement.insertAdjacentHTML("afterend",'<span id="loss-value"></span>');
  document.querySelectorAll("[data-model]").forEach(btn => btn.onclick = () => {
    model = btn.dataset.model;
    document.querySelectorAll("[data-model]").forEach(b => b.setAttribute("aria-pressed",b===btn));
    draw();
  });
  overlay.onchange = draw;
  slider.oninput = inspect;
  chart.onpointerdown = chart.onpointermove = event => {
    if(event.type==="pointermove" && event.pointerType==="touch") return;
    const index=Math.round((event.clientX-chart.getBoundingClientRect().left-8)*last/(width-65));
    if(index===slider.valueAsNumber) return;
    slider.value=index;
    inspect();
  };
  new ResizeObserver(draw).observe(chart);
  draw();
})();

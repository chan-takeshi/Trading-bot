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

  const {dates, models, split} = publicStudy.daily;
  const results = Object.fromEntries(models.map(m => [m.id, m]));
  const curves = Object.fromEntries(models.map(m => [m.id, m.curve]));
  const chart = el("equity"), slider = el("sample"), overlay = el("show-loss");
  const last = dates.length - 1;
  const money = new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",maximumFractionDigits:0});
  const dateFormat=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  const days=dates.map(d=>dateFormat.format(new Date(d+"T00:00:00Z")));
  const day=i=>days[i];
  el("study-start").textContent = day(0);
  el("study-end").textContent = day(last);
  slider.max = last;
  slider.value = last;
  let model = "memory", width, x, y, losses;
  const percent = n => (n>0?"+":"")+n.toFixed(2)+"%";
  const exact = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
  function reading() {
    const change = Math.round(100*(curves.memory[last]-curves.raw[last]))/100;
    const effect = change ? (change>0 ? "raised" : "lowered")+" the ending balance by "+exact.format(Math.abs(change)) : "left the ending balance unchanged";
    const other = model==="memory" ? "raw" : "memory";
    const label = id => id==="memory" ? "on" : "off";
    const later = results[model].late;
    const result = later ? (later<0?"lost ":"gained ")+Math.abs(later).toFixed(2)+"%" : "broke even";
    return "On "+money.format(publicStudy.capital)+" in this sample, memory "+effect+
      ". From "+day(split)+", the strategy "+result+" with memory "+label(model)+
      ", compared with "+percent(results[other].late)+" with memory "+label(other)+".";
  }
  function summary() {
    el("memory-reading").textContent = reading();
    const run = results[model];
    el("summary-dates").textContent = "Full study · "+day(0)+" – "+day(last)+" · "+(model==="memory"?"Memory on":"Memory off");
    el("strategy-return").textContent = percent(run.total);
    el("spy-return").textContent = percent(results.spy.total);
    el("strategy-drawdown").textContent = percent(run.drawdown);
    el("strategy-late").textContent = percent(run.late);
    el("spy-drawdown").textContent = percent(results.spy.drawdown);
    el("late-period").textContent = "Later period · "+day(split)+" – "+day(last);
    el("spy-late").textContent = percent(results.spy.late);
    const gap = Math.round((run.late-results.spy.late)*100)/100;
    el("late-gap").textContent = (gap>0?"+":"")+gap.toFixed(2)+" pp";
    el("late-gap").title = "Difference in percentage points";
  }
  const values = [...curves.memory,...curves.raw,...curves.spy];
  const low = Math.floor(Math.min(...values)/1000)*1000;
  const high = Math.ceil(Math.max(...values)/1000)*1000;
  function inspect() {
    if (!width) return;
    const i = slider.valueAsNumber;
    const date = el("sample-date");
    date.dateTime = dates[i];
    date.textContent = day(i);
    el("last-date").disabled = i === last;
    el("model-value").textContent = money.format(curves[model][i]);
    el("spy-value").textContent = money.format(curves.spy[i]);
    const loss = overlay.checked ? "Drawdown "+losses[i].toFixed(2)+"%" : "";
    el("loss-value").textContent = loss;
    slider.setAttribute("aria-valuetext", [day(i),"Strategy "+el("model-value").textContent,"SPY "+el("spy-value").textContent,loss].join(" "));
    el("cursor").setAttribute("transform","translate("+x(i)+" 0)");
    el("dot-a").setAttribute("cy",y(curves[model][i]));
    el("dot-b").setAttribute("cy",y(curves.spy[i]));
  }
  function draw(force=false) {
    const nextWidth = chart.clientWidth;
    if (!force && width === nextWidth) return;
    width = nextWidth;
    if (!width) return;
    const bottom = overlay.checked ? 166 : 222;
    x = i => 8 + (width-65)*i/last;
    y = v => 16 + (bottom-16)*(high-v)/(high-low);
    let peak = publicStudy.capital;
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
    const ddScale = Math.max(1,Math.ceil(-Math.min(...losses)));
    const dd = overlay.checked ? '<path d="M8 182H'+x(last)+'" stroke="#824f41"/><path fill="#ff956a77" d="'+path(losses,v=>182-v*40/ddScale)+'L'+x(last)+' 182Z"/><text x="'+(width-2)+'" y="186">0%</text><text x="'+(width-2)+'" y="226">−'+ddScale+'%</text>' : "";
    chart.setAttribute("aria-label","Strategy and SPY equity in US dollars"+(overlay.checked?" with strategy drawdown in percent":""));
    chart.innerHTML = grid + dd +
      '<path class="qh-line" pathLength="1" stroke="#afc3e9" d="'+path(curves.spy)+'"/>'+
      '<path class="qh-line" pathLength="1" stroke="#72e3cd" d="'+path(curves[model])+'"/>'+
      '<g id="cursor"><path d="M0 10V225" stroke="#effaff80" stroke-dasharray="3 4"/><circle r="4" id="dot-b" fill="#afc3e9"/><circle r="4" id="dot-a" fill="#72e3cd"/></g>';
    inspect();
  }
  document.querySelectorAll("[data-model]").forEach(btn => btn.onclick = () => {
    if (model === btn.dataset.model) return;
    model = btn.dataset.model;
    document.querySelectorAll("[data-model]").forEach(b => b.setAttribute("aria-pressed",b===btn));
    summary();
    draw(true);
  });
  overlay.onchange = () => draw(true);
  el("last-date").onclick = () => {
    slider.value = last;
    inspect();
    slider.focus({preventScroll:true});
  };
  slider.oninput = inspect;
  chart.onclick = chart.onpointermove = event => {
    if(event.type==="pointermove" && event.pointerType==="touch") return;
    const index=Math.max(0,Math.min(last,Math.round((event.clientX-chart.getBoundingClientRect().left-8)*last/(width-65))));
    if(index===slider.valueAsNumber) return;
    slider.value=index;
    inspect();
  };
  new ResizeObserver(()=>draw()).observe(chart);
  summary();
  draw();
})();

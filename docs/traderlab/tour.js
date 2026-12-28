(() => {
  const root = document.querySelector(".lab-tour");
  const screen = root.querySelector(".lab-screen");
  const steps = [...root.querySelectorAll(".lab-step")];
  const tape = root.querySelector(".lab-tape");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const prices = [137,137.65,137.35,138.1,138.8,138.5,138,138.7,139,138.6,139.5,140,139.7,140.8,141.3,140.8,140.4,139.7,140.2,140,140.1,139.6,139.9,140.4,140.2,140,138,137.3,137.7,136.4,135.6,136,135.3,136.2,136.6,136,136.8,137.6,137.2,138.5,138.02];
  const stages = [
    [19,"Opening quote","09:30　 Market opens"],
    [25,"100 shares","09:35　 Bought at $140.02"],
    [31,"−$402.00","09:42　 Ad sales disappoint"],
    [40,"Exit","10:00　 Sold at $138.00"]
  ];
  const svg = screen.querySelector("svg");
  const y = p => 210 - (p-135)*29;
  const usd = n => "$"+n.toFixed(2);
  let current = -1;
  function draw(stage) {
    if (stage === current) return;
    current = stage;
    screen.dataset.stage = stage;
    const [end,label,news] = stages[stage];
    const price = prices[end];
    screen.querySelector("strong").textContent = usd(price);
    screen.querySelector(".lab-quote span").textContent = label;
    screen.querySelector(".lab-wire").textContent = news;
    screen.querySelectorAll(".lab-depth b").forEach((b,i)=> b.textContent=usd([price-.02,price+.02,.04][i]));
    tape.children[1].textContent = "GOOGL " + usd(price);
    tape.children[2].textContent = news.slice(0,5);
    tape.children[3].textContent = ["OPEN","BUY","NEWS","EXIT"][stage];
    let chart = "";
    for(let i=1;i<=end;i++){
      const a=y(prices[i-1]), b=y(prices[i]), x=i*12;
      const color=b<a?"var(--lime)":"var(--orange)";
      const top=Math.min(a,b),height=Math.max(2,Math.abs(a-b));
      chart += `<g fill="${color}"><path stroke="${color}" d="M${x} ${top-7}v${height+15}"/><rect x="${x-4}" y="${top}" width="8" height="${height}" rx="1"/></g>`;
    }
    svg.innerHTML=chart+`<path d="M0 ${y(price)}H520" stroke="#fff8" stroke-dasharray="5 5"/><circle cx="${end*12}" cy="${y(price)}" fill="white" r="4"/>`;
    if (!reduced.matches) {
      const from = stage ? stages[stage-1][0] : 0;
      svg.animate([{clipPath:"inset(0 "+(100-from*12/5.2)+"% 0 0)"},{clipPath:"inset(0 0% 0 0)"}],{duration:stage?480:900,easing:"ease-out"});
    }
  }
  function update(){
    const bounds=root.getBoundingClientRect();
    if(!bounds.height) return;
    tape.hidden=bounds.bottom<innerHeight && innerHeight>620;
    draw(steps.filter(el=>el.getBoundingClientRect().top<innerHeight*.69).length);
  }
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
  new ResizeObserver(update).observe(root);
  window.addEventListener("scroll",update,{passive:true});
  window.addEventListener("resize",update);
  update();
})();

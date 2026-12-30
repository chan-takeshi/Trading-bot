"use strict";

const guidedPath = (() => {
  const byId = id => document.getElementById(id);
  const landing = byId("landing");
  const page = byId("plan");
  const notice = byId("storage-notice");
  const noticeKey = "signal-desk.storage-notice.v1";
  let dismissed = false;
  let opener = null;
  try { dismissed = localStorage.getItem(noticeKey) === "1"; } catch { /* Storage is optional. */ }

  const symbols = [
    ["SPY","S&P 500"], ["MSFT","Microsoft"], ["GLD","Gold"], ["BA","Boeing"],
    ["QQQ","Nasdaq 100"], ["KO","Coca-Cola"], ["TLT","US Treasuries"], ["AAPL","Apple"]
  ];
  const ticker = byId("ribbon-track");
  function symbolGroup(copy) {
    const links = symbols.map(([symbol, label]) => `<a ${copy ? 'tabindex="-1"' : ''} href="#watchlist/${symbol}"><b>${symbol}</b><span>${label}</span></a>`);
    return `<div class="ribbon-group" ${copy ? 'aria-hidden="true"' : ''}>${links.join("")}</div>`;
  }
  ticker.innerHTML = symbolGroup(false) + symbolGroup(true);
  const tickerButton = byId("ribbon-toggle");
  tickerButton.onclick = () => {
    const paused = ticker.classList.toggle("ribbon-paused");
    tickerButton.textContent = paused ? "Play" : "Pause";
    tickerButton.setAttribute("aria-label", tickerButton.textContent + " watchlist ticker");
  };

  // Published Yahoo Finance regular-session snapshot for SPY, 7 Dec 2026.
  // Each plotted point after the 09:30 ET open is a completed 15-minute close.
  const opening = 724.86;
  const closes = [
    723.12,723.47,722.88,723.78,722.75,721.56,721.495,720.3299,720.42,
    721.48,722.06,719.96,719.94,719.15,720.94,720.73,721.21,719.595,
    720.4,719.6,719.5,719.02,720.26,719.89,720.35,721.11
  ];
  const shares = 50;
  const closing = closes.at(-1);
  const money = new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"});
  const pnl = (closing - opening) * shares;
  const steps = [
    {title:"Read the market", hint:"Start with the opening price.", label:"Session open", value:money.format(opening), detail:"09:30 ET · Opening 15-minute bar"},
    {title:"Size the position", hint:"Price a 50-share paper order.", label:"Position cost", value:money.format(shares * opening), detail:`${shares} shares at ${money.format(opening)} per share`},
    {title:"Review the move", hint:"Compare the entry with the close.", label:"Price-only P/L", value:money.format(pnl), detail:`Close ${money.format(closing)} · Before fees and slippage`}
  ];
  function chart(index) {
    const values = index === 2 ? [opening, ...closes] : [opening];
    const low = Math.min(opening, ...closes), high = Math.max(opening, ...closes);
    const y = price => 80 - 64 * (price - low) / (high - low || 1);
    const x = i => 9 + 232 * i / closes.length;
    const points = values.map((price, i) => x(i) + "," + y(price)).join(" ");
    return `<svg viewBox="0 0 250 96" role="img" aria-label="${index === 2 ? "SPY from its opening trade to its closing price" : "SPY opening price reference"}">
      <path class="tour-grid" d="M8 16h234M8 48h234M8 80h234"/>
      <path class="tour-reference" d="M8 ${y(opening)}H242"/>
      <polyline class="tour-price" points="${points}"/>
      <circle class="tour-point" cx="${x(values.length-1)}" cy="${y(values.at(-1))}" r="3.5"/>
    </svg>`;
  }
  function reading(index) {
    const step = steps[index];
    const visual = index === 1
      ? `<dl class="tour-ticket"><div><dt>Quantity</dt><dd>${shares} shares</dd></div><div><dt>Entry price</dt><dd>${money.format(opening)}</dd></div></dl>`
      : chart(index);
    return `<div class="tour-reading"><small>7 Dec 2026 · Historical illustration</small>
      <h3>${step.label}</h3><strong class="${index === 2 && pnl < 0 ? "tour-loss" : ""}">${step.value}</strong>
      <div class="tour-visual">${visual}</div><p>${step.detail}</p></div>`;
  }

  const track = document.querySelector("#tour .tour-track");
  const scroller = track.querySelector(".tour-scroll");
  const layout = track.querySelector(".tour-layout");
  const chooser = byId("tour-choices");
  const screen = byId("tour-screen");
  chooser.innerHTML = steps.map((step,i) =>
    `<button type="button" data-tour-step="${i}" aria-controls="tour-screen"><i>0${i+1}</i><span><b>${step.title}</b><small>${step.hint}</small></span></button>`
  ).join("");
  const buttons = [...chooser.querySelectorAll("button")];
  const sequential = document.createElement("ol");
  sequential.className = "tour-sequence";
  sequential.setAttribute("aria-label", "Historical trade walkthrough");
  sequential.innerHTML = steps.map((step,i) =>
    `<li><p class="tour-step-name"><span>0${i+1}</span> ${step.title}</p>${reading(i)}</li>`
  ).join("");
  track.append(sequential);

  let slide = -1;

  function show(index) {
    if (index === slide) return;
    slide = index;
    buttons.forEach((button,i) => button.setAttribute("aria-pressed", String(i === index)));
    screen.innerHTML = reading(index);
    byId("tour-counter").textContent = `${index + 1} of ${steps.length}`;
  }
  let frame = 0;
  let inset = 0;
  function syncSlide() {
    frame = 0;
    if (!track.classList.contains("follow")) return;
    const distance = track.offsetHeight - scroller.offsetHeight;
    if (distance <= 0) return;
    const progress = (inset - track.getBoundingClientRect().top) / distance;
    show(Math.max(0, Math.min(steps.length - 1, Math.round(progress * (steps.length - 1)))));
  }
  function queueSlide() {
    if (!frame) frame = requestAnimationFrame(syncSlide);
  }
  function sizePanel() {
    const height = layout.offsetHeight;
    // Keep the board clear of the mast. For zoomed text use the buttons alone.
    const room = window.innerHeight - height;
    inset = Math.round((room + 70) / 2);
    track.style.setProperty("--board-top", inset + "px");
    track.classList.toggle("follow", height > 0 && room >= 86);
    queueSlide();
  }
  function selectStep(index) {
    show(index);
    if (!track.classList.contains("follow")) return;
    const distance = track.offsetHeight - scroller.offsetHeight;
    const top = window.scrollY + track.getBoundingClientRect().top - inset;
    window.scrollTo({top:top + distance * index / (steps.length - 1),behavior:"instant"});
  }
  chooser.onclick = event => {
    const button = event.target.closest("button[data-tour-step]");
    if (button) selectStep(Number(button.dataset.tourStep));
  };
  scroller.onkeydown = event => {
    const current = slide;
    const destination = {ArrowDown:current + 1, ArrowRight:current + 1,
      ArrowUp:current - 1, ArrowLeft:current - 1, Home:0, End:steps.length - 1}[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(steps.length - 1, destination));
    if (buttons.includes(event.target)) buttons[index].focus({preventScroll:true});
    selectStep(index);
  };
  show(0);
  new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){
      window.addEventListener("scroll",queueSlide,{passive:true});
      queueSlide();
    }else window.removeEventListener("scroll",queueSlide);
  },{rootMargin:"160px 0px"}).observe(track);
  window.addEventListener("resize", sizePanel);
  new ResizeObserver(sizePanel).observe(layout);
  sizePanel();

  function closeNotice() {
    notice.hidden = true;
    dismissed = true;
    try { localStorage.setItem(noticeKey, "1"); } catch { /* Dismiss for this visit. */ }
    if (opener?.isConnected) opener.focus();
    opener = null;
  }
  byId("storage-ok").onclick = byId("storage-close").onclick = closeNotice;
  document.querySelectorAll("[data-storage]").forEach(button => {
    button.onclick = () => {
      opener = button;
      notice.hidden = false;
      notice.querySelector("details").open = true;
      byId("storage-close").focus();
    };
  });
  notice.addEventListener("keydown", event => { if (event.key === "Escape") closeNotice(); });
  function route(base) {
    const accountPage = base === "plan" || base === "signin";
    landing.classList.toggle("planning", accountPage);
    page.hidden = !accountPage;
    notice.hidden = dismissed || base === null || accountPage;
    if (!accountPage && base !== null) sizePanel();
  }
  return {route};
})();

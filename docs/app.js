"use strict";
const replays = {
  on: { annual: "13.6%", drawdown: "−26.6%", equity: "$156,999" },
  off: { annual: "12.9%", drawdown: "−27.8%", equity: "$148,697" }
};
const icons = {
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  chart: '<path d="M3 4v16h18M6 15l4-5 4 3 6-8"/>',
  sliders: '<path d="M3 7h5m6 0h7M3 17h9m6 0h3"/><circle cx="11" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12"/><circle cx="4" cy="5" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="19" r="1"/>',
  terminal: '<path d="m5 7 5 5-5 5m8 1h6"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  github: '<path d="M9 20c-4 1-4-2-6-2m13 4v-3.6c0-1-.3-1.7-.8-2.2 2.7-.3 5.6-1.3 5.6-6.1a4.8 4.8 0 0 0-1.3-3.3c.2-.8.5-2.1-.1-3.5 0 0-1.1-.3-3.6 1.3a12.7 12.7 0 0 0-6.6 0C6.6 3 5.5 3.3 5.5 3.3c-.6 1.4-.3 2.7-.1 3.5a4.8 4.8 0 0 0-1.3 3.3c0 4.8 2.9 5.8 5.6 6.1-.5.5-.8 1.1-.8 2.2V22"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  wave: '<path d="M2 13h4l3-8 5 14 3-8h5"/>',
  rise: '<path d="m3 16 6-6 4 4 8-9m-6 0h6v6"/>',
  fall: '<path d="m3 8 6 6 4-4 8 9m-6 0h6v-6"/>',
  wallet: '<path d="M4 8V6l12-3v5"/><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M21 12h-6v5h6"/><circle cx="17.5" cy="14.5" r=".5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}
document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); });
const main = document.getElementById("main-content");
const landing = document.getElementById("landing");
const labHost = document.getElementById("lab-host");
const labFrame = document.getElementById("lab-frame");
window.addEventListener("message",event=>{
  if(event.source===labFrame.contentWindow && event.data==="signal-lab:home") location.hash="home";
});
const homeMain = document.getElementById("home-main");
const skipLink = document.querySelector(".skip");
const homeRoutes = new Set(["", "home", "method", "replays", "charts", "faq", "tour"]);
const scene = document.querySelector(".zoom-scene");
const mast = document.querySelector(".site-mast");
const stage = document.querySelector(".scene-stage");
const allocationOptions = document.querySelectorAll(".allocation-options button");
const allocationDollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0
});
allocationOptions.forEach(option => {
  option.addEventListener("click", () => {
    const total = Number(option.value);
    allocationOptions.forEach(button => button.setAttribute("aria-pressed", String(button === option)));
    document.getElementById("allocation-total").textContent = allocationDollars.format(total);
    document.querySelectorAll(".allocation-split dd").forEach(amount => {
      amount.textContent = allocationDollars.format(total / 2);
    });
  });
});

const replayFigure = document.querySelector(".replay-figure");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0;

function drawLandingMotion() {
  frame = 0;
  if (landing.hidden || reduceMotion.matches) return;
  const box = scene.getBoundingClientRect();
  // The hero scrolls with the document. Its distance past the mast controls the image.
  const progress = Math.max(0, Math.min(1, (mast.offsetHeight - box.top) / Math.max(1, stage.offsetHeight * .85)));
  const equityBox = replayFigure.getBoundingClientRect();
  // Start when the top enters the screen. Finish when both centres align.
  const fillDistance = (innerHeight + equityBox.height) / 2;
  const fill = Math.min(1, Math.max(0, (innerHeight - equityBox.top) / Math.max(1, fillDistance)));
  replayFigure.style.setProperty("--replay-fill", fill.toFixed(4));
  stage.style.setProperty("--terrain-scale", (1 + progress * (innerWidth < 760 ? .85 : 1.25)).toFixed(4));
  stage.style.setProperty("--terrain-x", (-5 * progress).toFixed(2) + "%");
  stage.style.setProperty("--terrain-y", (8 * progress).toFixed(2) + "%");
  stage.style.setProperty("--track-offset", (progress * 65).toFixed(1) + "%");
}
function queueLandingMotion() {
  if (!landing.hidden && !reduceMotion.matches && !frame) frame = requestAnimationFrame(drawLandingMotion);
}
window.addEventListener("scroll", queueLandingMotion, { passive: true });
window.addEventListener("resize", queueLandingMotion);
reduceMotion.addEventListener("change", queueLandingMotion);

function showReplayBars() {
  const container = document.getElementById("replay-bars");
  if (container.childElementCount) return;
  const numericEquity = run => Number(run.equity.replace(/[^0-9.]/g, ""));
  const largest = Math.max(...Object.values(replays).map(numericEquity));
  container.innerHTML = Object.entries(replays).map(([mode, run]) =>
    '<div class="replay-row"><p><span>Memory ' + mode + '</span><b>' + run.equity +
    '</b></p><div class="replay-track" aria-hidden="true"><i style="width:' +
    (numericEquity(run) / largest * 100) + '%"></i></div></div>'
  ).join("");
}

const privateScripts = new Map();
let routeVersion = 0;
function loadScript(name) {
  if (!privateScripts.has(name)) {
    const promise = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = name;
      el.onload = resolve;
      el.onerror = () => { el.remove(); privateScripts.delete(name); reject(Error("Workspace script unavailable")); };
      document.head.appendChild(el);
    });
    privateScripts.set(name,promise);
  }
  return privateScripts.get(name);
}

function surface(type, section) {
  const home = type === "home" || type === "account";
  if (!labHost.hidden && type !== "lab") labFrame.contentWindow?.postMessage("signal-lab:pause","*");
  labHost.hidden = type !== "lab";
  skipLink.hidden = !labHost.hidden;
  landing.hidden = !home;
  document.querySelector(".shell").hidden = type !== "workspace";
  mast.hidden = type === "lab";
  skipLink.href = home ? "#home-main" : "#main-content";
  guidedPath.route(home ? section : null);
}
function routeFocus(type, base) {
  if (type === "lab") labFrame.focus();
  else if (type === "workspace") {
    if (workspaceDashboard.focusReturn()) return;
    main.focus({preventScroll:true});
  } else {
    const anchor = type === "home" && document.getElementById(base);
    if (anchor && anchor.matches(".method-section,.results-section,.market-section,.desk-faq,.desk-tour")) {
      anchor.focus({preventScroll:true});
      anchor.scrollIntoView();
      return;
    }
    homeMain.focus({preventScroll:true});
  }
  window.scrollTo(0,0);
}
async function render(focus = false) {
  const version = ++routeVersion;
  if (typeof workspaceDashboard !== "undefined") workspaceDashboard.leave();
  const [path, search] = location.hash.slice(1).split("?");
  const [hash, symbol] = path.split("/");
  const base = hash.toLowerCase();
  if (homeRoutes.has(base)) {
    surface("home",base);
    document.title = "Signal Desk | SPY strategy research";

    showReplayBars();
    queueLandingMotion();
    if (focus || (base && base !== "home")) routeFocus("home", base);
    return;
  }
  if (["account","signin","signup","risk","plan","performance"].includes(base)) {
    location.assign("https://spy-signal-desk-tc.keencamel2048.chatgpt.site/#"+base);
    return;
  }
  try {
    if (base === "simulator") {
      if (!labFrame.hasAttribute("src")) labFrame.src=labFrame.dataset.src;
      surface("lab");
      document.title="SignalLab · Signal Desk";
      if(focus) routeFocus("lab",base);
      return;
    }
    for (const name of ["instrument-bars.js","instrument-chart.js","instruments.js","instrument-news.js","dashboard.js"]) {
      await loadScript(name+"?v=desk25");
      if(version!==routeVersion)return;
    }
    surface("workspace");
    workspaceDashboard.draw(base,symbol);
    if(focus)routeFocus("workspace",base);
  } catch (error) {
    console.error(error);
    surface("workspace");
    main.innerHTML='<p>Workspace unavailable. <a href="#home">Return home</a></p>';
  }
}
skipLink.addEventListener("click",event=>{event.preventDefault();(landing.hidden ? main : homeMain).focus();});
window.addEventListener("hashchange",()=>render(true));
render();

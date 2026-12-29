"use strict";
// Pages has no account session. Only the hosted app can open the trading desks.
(() => {
  const byId = id => document.getElementById(id);
  const openLab = () => {
    window.top.location.href = "https://quanthangar.duckdns.org/#simulator";
  };
  document.querySelectorAll("#chooseBuy, #chooseSell, [data-member], [data-practice], #weekly-brief")
    .forEach(button => button.addEventListener("click", openLab));
  byId("findPractice").onclick = () => {
    const practice = byId("practice-start");
    practice.querySelector("button").focus({preventScroll:true});
    practice.scrollIntoView({block:"center"});
  };
  byId("leaveLab").onclick = () => {
    if (parent === window) location.href = "../index.html#home";
    else parent.postMessage("signal-lab:home", location.origin);
  };
})();

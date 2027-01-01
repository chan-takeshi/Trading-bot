"use strict";
(() => {
  const byId=id=>document.getElementById(id);
  const origin="https://quanthangar.duckdns.org";
  let member=false;
  function openLab({currentTarget:b}){
    const desk=b.dataset.practice?"practice-"+b.dataset.practice:
      ({chooseBuy:"buy",chooseSell:"sell","weekly-brief":"weekly"})[b.id];
    window.top.location.href=origin+"/"+(desk?"?desk="+desk+"#simulator":member?"#account":"#simulator");
  }
  document.querySelectorAll("#chooseBuy, #chooseSell, [data-member], [data-practice], #weekly-brief")
    .forEach(button=>button.addEventListener("click",openLab));
  if(location.origin===origin){
    const copy=document.querySelector(".entry-actions")?.previousElementSibling;
    const update=async()=>{
      let state;
      try{
        const r=await fetch("/api/account",{cache:"no-store",signal:AbortSignal.timeout(6000)});
        if(r.ok)state=await r.json();
      }catch{}
      member=!!state?.authenticated;
      document.querySelector("[data-member]").textContent=member?"My account":state?"Sign in":"Open QuantLab";
      document.querySelectorAll("[data-practice]").forEach(b=>b.textContent=member||!state?"Start walkthrough":"Sign in to practise");
      byId("weekly-brief").textContent=member||!state?"Open challenge":"Sign in to play";
      if(copy?.matches("p"))copy.textContent=(!member&&state?"Sign in with Google to play. ":"")+"Try a 2-minute practice or play 30 simulated minutes. Pick a stock to buy or set a bid and ask for a client.";
    };
    window.addEventListener("pageshow",update);
  }
  byId("findPractice").onclick=()=>{
    const practice=byId("practice-start");
    practice.querySelector("button").focus({preventScroll:true});
    practice.scrollIntoView({block:"center"});
  };
  byId("leaveLab").onclick=()=>{
    if(parent===window) location.href="../index.html#home";
    else parent.postMessage("signal-lab:home",location.origin);
  };
})();

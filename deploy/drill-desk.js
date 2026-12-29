// Runs inside the signed-in QuantLab frame, after the built-in practice controls.
(()=>{
  let active;
  const render=practiceRender;
  practiceRender=function(){
    render();
    if(!active) return;
    const {market,plan,panel}=active;
    if(market!==s || s.done){
      panel.remove();active=null;
      return;
    }
    panel.hidden=uiPage!==plan.desk;
  };
  window.startJournalDrill=async(plan,scope)=>{
    if(!plan || !["buy","sell"].includes(plan.desk)||!Object.hasOwn(coachDrills.drills[plan.desk],plan.key)||
       !["easy","normal","hard"].includes(plan.difficulty)||!Number.isSafeInteger(plan.seed)||plan.seed<1||plan.seed>4294967295) return;
    if(await labAccount.verify()!=="account."+scope || window.frameElement?.closest("[hidden]")) return;
    const underway=s.run||s.t||s.weekly||s.practice||s.buy.trades||s.bank.quotes||s.bank.trades||v2.orders.length||active||uiPage!=="brief";
    if(!s.done && underway && !confirm("Start this drill and replace the active market on both desks? Cancel to keep playing or save your session first.")) return;
    $("seed").value=plan.seed;$("difficulty").value=plan.difficulty;
    reset();matchState();chartMeasure=1;
    const {title,task,target,focus,reason}=coachDrills.instructions(plan);
    const panel=document.createElement("aside");
    panel.className="qd-card";
    panel.innerHTML='<span class="qd-kicker"></span><h3></h3><p></p><strong></strong><small></small>';
    panel.querySelector("span").textContent=focus+" / "+plan.difficulty+" / "+plan.seed;
    panel.querySelector("h3").textContent=title;
    panel.querySelector("p").textContent=reason+" "+task;
    panel.querySelector("strong").textContent=target;
    panel.querySelector("small").textContent=plan.duration>0&&plan.version===s.scenarioVersion?
      "Finish at "+formatTime(plan.duration)+" to compare with your previous attempt.":"Complete this market to save a new baseline.";
    $("practice-"+plan.desk).before(panel);
    active={market:s,plan,panel};
    showPage(plan.desk);window.scrollTo(0,0);
  };
})();

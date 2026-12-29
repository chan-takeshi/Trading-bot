  // Use only known values. Never put account identifiers or raw answers in a URL.
  function learningPlan(values) {
    const experience=["new","practice","regular"].find(x=>x===values?.experience);
    const selected=["research","strategy","desks"].find(x=>x===values?.goal);
    if (!experience && !selected) return null;
    const goal=selected || (experience==="regular"?"strategy":"desks");
    const tier=experience==="regular"?2:experience==="practice"?1:0;
    const guided=tier===0;
    const [topic,route,action,title,detail,buy,sell]={
      research:["Stock research","watchlist","Open watchlist",
        ["Read a company note","Test a company thesis","Challenge the downside case"][tier],
        ["Pick a company. Find what drives its revenue and one risk that could hurt it.",
         "Choose a company and compare its next catalyst with the price chart. What would change your view?",
         "Compare two companies exposed to the same risk. Which thesis depends more on a single assumption?"][tier],
        ["Open the stock note and name one risk before placing an order.",
         "Read the note, then check whether the next headline supports your thesis.",
         "Set a condition that invalidates your thesis. Review the position when a headline hits."][tier],
        ["Check the latest headline before replying to a quote request.",
         "Compare your quote with the market after a headline changes the price.",
         "Track whether fills just after a headline move against your inventory."][tier]],
      strategy:["Strategy testing","backtests","Compare backtests",
        ["Read your first drawdown","Compare the two runs","Test the value of trade memory"][tier],
        ["Find the largest drop from a previous peak. Compare it with the final return.",
         "Switch trade memory on and off. Which run had the smaller drawdown? How much did returns change?",
         "Compare drawdown and ending equity with memory on and off. Check whether the difference warrants the extra rule."][tier],
        ["See how the cost of an order changes when you change the share count.",
         "Replay a decision with a smaller order. Compare the loss with the original trade.",
         "Hold the market path fixed and replay your largest drawdown with a smaller position."][tier],
        ["Compare the bid and ask. The gap is the spread you are quoting.",
         "Compare how two spread widths affect client fills and inventory.",
         "Review spread earned against inventory P&L and hedging costs after the session."][tier]],
      desks:["Trading desks","simulator","Open QuantLab",
        ["Practise a first trade","Work a client order","Manage a two-sided book"][tier],
        ["Start a two-minute buy-side walkthrough. Watch how the share price affects your portfolio.",
         "Quote a client on the sell side, then check what the fill did to your inventory.",
         "Compare the spread you earned with the risk you carried. Review the result on the dealer scorecard."][tier],
        ["Check the order cost before you buy. Watch your cash and position after the fill.",
         "Compare a market order with a limit order and review the execution price.",
         "Split a large order and compare execution costs with the initial quote."][tier],
        ["Read the client’s side and quantity before setting your bid and ask.",
         "Quote one client, check the fill and hedge the resulting exposure.",
         "Adjust your quotes as inventory builds. Compare spread earnings with hedge costs."][tier]]
    }[goal];
    const side=goal==="desks" && !guided?"sell":"buy";
    return {topic,route,action,title,detail,buy,sell,side,guided,
      mode:["Guided","Practice","Advanced"][tier]};
  }

  function performanceLinks(doc) {
    const nav=doc.createElement("nav");
    nav.className="qh-perf-links";
    nav.setAttribute("aria-label","QuantLab results");
    nav.innerHTML='<b>Performance &amp; coach</b><a href="#performance/buy">Buy side ↗</a><a href="#performance/sell">Sell side ↗</a>';
    for (const link of nav.querySelectorAll("a")) link.href=location.pathname+link.hash;
    if (doc!==document) {
      for (const link of nav.querySelectorAll("a")) link.target="_top";
    }
    return nav;
  }

  function personaliseDashboard(root,values) {
    root.querySelector(".qh-perf-links")?.remove();
    const links=performanceLinks(document);
    const head=root.querySelector(".page-head");
    if (head) head.after(links);
    else root.prepend(links);
    root.querySelector(".qh-next")?.remove();
    const plan=learningPlan(values);
    if (!plan) return;
    const box=document.createElement("section");
    box.className="qh-next";
    box.setAttribute("aria-label","Your suggested activity");
    box.innerHTML=`<div><span>${plan.topic} / ${plan.mode}</span>
      <h2>${plan.title}</h2><p>${plan.detail}</p></div>
      <div class="qh-actions"><a href="#${plan.route}">${plan.action} ↗</a>
      <a href="#account">Edit preferences</a></div>`;
    const heading=root.querySelector(".page-head");
    if (heading) heading.after(box);
    else root.prepend(box);
  }

  function personaliseLab(frame,values) {
    const plan=learningPlan(values);
    function apply() {
      const doc=frame.contentDocument;
      const lead=doc?.querySelector("#view-brief .tour-lead");
      if (!lead) return;
      lead.querySelector(".qh-exercise")?.remove();
      lead.querySelector(".qh-perf-links")?.remove();
      lead.append(performanceLinks(doc));
      for(const side of ["buy","sell"]) {
        const line=doc.querySelector("#view-"+side+" .page-title p");
        if(!line) continue;
        if(!line.hasAttribute("data-standard")) line.dataset.standard=line.textContent;
        line.textContent=plan?plan[side]:line.dataset.standard;
      }
      if (!plan) return;
      const target=doc.querySelector(plan.guided?'#practice-start [data-practice="buy"]':
        plan.side==="buy"?"#chooseBuy":"#chooseSell");
      if(!target) return;
      const box=doc.createElement("div");
      box.className="qh-exercise";
      const label=plan.guided?"Start 2 min walkthrough":plan.side==="buy"?"Open portfolio desk":"Open dealer desk";
      box.innerHTML=`<span>${plan.topic} / ${plan.mode}</span><p>${plan[plan.side]}</p>
        <button type="button">${label} →</button>`;
      // Reuse native controls so practice confirmations and existing sessions are respected.
      box.querySelector("button").onclick=()=>target.click();
      lead.append(box);
    }
    frame.onload=apply;
    apply();
  }

  function signup(state,next) {
    document.title="Create an account · QuantHangar";
    const verified=state.authenticated;
    const canSave=Object.hasOwn(state,"learning");
    const steps=["Google sign-in","Your interests","Bot settings"];
    page.innerHTML=`<div class="account-grid qh-join">
      <section>
        <p class="kicker">QuantHangar / Account setup</p>
        <ol class="join-progress">${steps.map((label,i)=>`<li ${i===Number(verified)?'aria-current="step"':""}>0${i+1} <span>${label}</span></li>`).join("")}</ol>
        ${verified?`<h1>Make it <em>yours.</em></h1>
        <p class="identity-label">Signed in with Google <strong data-current-email hidden></strong></p>
        <form id="join-form">
          ${learningFields()}
          <p class="join-note">Both questions are optional. ${canSave?"We save your choices with your account to suggest a starting point. You can change or clear them in My account.":"Your answers only update the suggestion on this page. They aren’t sent to the server or saved."} They never set your bot’s risk.</p>
          <button type="submit" class="account-cta">Create account and continue →</button>
          <p role="status"></p>
        </form>`:`<h1>Create your<br> <em>account.</em></h1>
        <p class="account-intro">Explore company research, compare strategies and practise on both QuantLab trading desks with one Google sign-in.</p>
        <a class="account-cta" target="_top" href="${authLink(stepLink("signup",next).slice(1))}">Continue with Google <span aria-hidden="true">↗</span></a>
        <p class="account-alternate">Already registered? <a href="${stepLink("signin",next)}">Sign in</a></p>`}
      </section>
      <aside class="join-panel">
        <p class="kicker">${verified?"Your starting point":"Inside QuantHangar"}</p>
        <div id="join-suggestion" aria-live="polite"></div>
        <div class="join-foot">Simulated trading only. No deposits or broker credentials needed.</div>
      </aside>
    </div>`;
    const form=page.querySelector("#join-form");
    const preview=page.querySelector("#join-suggestion");
    if (!form) {
      preview.innerHTML='<h2>Research</h2><p>Read the thesis and risks behind each company in the watchlist.</p><h2>QuantLab</h2><p>Run a simulated portfolio or quote prices to clients, then replay your decisions.</p>';
      return;
    }
    accountEmail(state);
    const update=()=>{preview.innerHTML=learningTip(learningValues(form),false);};
    form.onchange=update;
    update();
    bindSave(form,state,"/api/account/register",()=>canSave?{learning:learningValues(form)}:{},saved=>{
      location.hash=saved.profile ? next : stepLink("risk",next);
    });
  }
  const prompts=[
    ["experience","How familiar are you with trading?",[["new","Just starting"],["practice","Some practice"],["regular","Trade regularly"]]],
    ["goal","What would you like to explore first?",[["research","Stock research"],["strategy","Backtests"],["desks","Trading desks"]]]
  ];
  function learningFields(values={}) {
    return prompts.map(([key,label,options])=>`<fieldset class="join-options">
      <legend>${label}</legend>
      ${[...options,["","Skip"]].map(([id,title])=>`<label><input type="radio" name="${key}" value="${id}" ${(values?.[key]||"")===id?"checked":""}><span>${title}</span></label>`).join("")}
    </fieldset>`).join("");
  }
  function learningValues(form) {
    const data=new FormData(form);
    return {experience:data.get("experience")||null,goal:data.get("goal")||null};
  }
  function learningTip(values,link) {
    const level=values?.experience;
    const goal=values?.goal || (level==="new"?"desks":level==="regular"?"strategy":"overview");
    const [route,title,body]=({
      research:["watchlist","Read a research note",level==="regular"?"Compare the downside case with the assumptions behind the thesis.":"Choose a stock and find one risk that could change its outlook."],
      strategy:["backtests","Compare two backtests",level==="new"?"Look for the biggest fall from a previous peak. That’s the maximum drawdown.":"Compare the drawdowns and final equity with trade memory on and off."],
      desks:["simulator",level==="regular"?"Try the dealer desk":"Take a guided trade",level==="regular"?"Quote both sides, then review how inventory affected your result.":"Start with the two-minute walkthrough. Replay your first trade with a smaller order."],
      overview:["overview","Explore the dashboard","Compare the strategy with SPY, then open a company note or try a simulated trade."]
    })[goal];
    return `<h2>${title}</h2><p>${body}</p>${link?'<a href="#'+route+'">Open →</a>':""}`;
  }
  function learningSettings(state) {
    if (!Object.hasOwn(state,"learning")) return;
    const box=document.createElement("section");
    box.className="join-panel join-settings";
    box.innerHTML=`<p class="kicker">Suggested next step</p><div class="join-tip">${learningTip(state.learning,true)}</div>
      <details><summary>Learning preferences</summary><form>${learningFields(state.learning)}
        <p class="join-note">Choose Skip to remove an answer. These preferences only affect this suggestion.</p>
        <button type="submit" class="account-cta">Save preferences</button><p role="status"></p>
      </form></details>`;
    page.querySelector(".member-hub").append(box);
    const form=box.querySelector("form");
    bindSave(form,state,"/api/account/learning",()=>({learning:learningValues(form)}),saved=>{
      box.querySelector(".join-tip").innerHTML=learningTip(saved.learning,true);
      form.querySelector("button").disabled=false;
      form.querySelector("[role=status]").textContent="Preferences saved.";
    });
  }

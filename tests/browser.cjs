"use strict";
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const url = "http://127.0.0.1:4173/docs/";
async function check(browser,width) {
  const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>r.request().url().startsWith(url)?r.continue():r.abort());
  page.setDefaultTimeout(10000);
  async function fits(view=page) {
    const dims=await view.locator("body").evaluate(el=>[el.scrollWidth,el.clientWidth]);
    assert.ok(dims[0]<=dims[1]+1,"Page overflow at "+width+" "+dims);
  }
  page.on("pageerror",e=>console.error(e.message));
  await page.goto(url);
  const landingScripts=await page.locator('script[src]').evaluateAll(nodes=>nodes.map(n=>n.src.split("?")[0].split("/").pop()));
  assert.ok(landingScripts.includes("public-study.js"));
  assert.ok(!landingScripts.some(name=>["comparison.js","company.js","company-data.js"].includes(name)));
  assert.equal(await page.locator(".scene-actions .enter-button").getAttribute("href"),"#research");
  assert.ok((await page.locator("#storage-notice").boundingBox()).height<120);
  await page.locator("#storage-ok").click();
  // Follow the trade with the page in both directions, without a nested scrollbar.
  const track=page.locator(".tour-track.follow");
  await track.waitFor();
  const board=page.locator(".tour-scroll");
  assert.equal(await board.evaluate(e=>getComputedStyle(e).overflowY),"visible");
  for(const [fraction,index] of [[0.1,1],[0.5,2],[0.9,3],[0.5,2],[0.1,1]]){
    await track.evaluate((e,f)=>{
      const panel=e.querySelector(".tour-scroll");
      const inset=parseFloat(getComputedStyle(panel).top);
      window.scrollBy({top:e.getBoundingClientRect().top-inset+f*(e.offsetHeight-panel.offsetHeight),behavior:"instant"});
    },fraction);
    await page.locator("#tour-counter").filter({hasText:index+" of 3"}).waitFor();
    assert.ok(await board.evaluate(e=>Math.abs(e.getBoundingClientRect().top-parseFloat(getComputedStyle(e).top))<8));
  }
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  if(width<=760){
    const signIn=page.locator(".phone-plan-action");
    const brand=await page.locator(".site-mast .wordmark").boundingBox();
    assert.ok(brand.x+brand.width<=(await signIn.boundingBox()).x);
    assert.match(await signIn.getAttribute("href"),/duckdns.org\/#signin$/);
    await page.locator("#phone-menu-toggle").click();
    assert.equal(await page.locator(".tour-scroll").evaluate(e=>getComputedStyle(e).overflowY),"visible");
  }
  await page.locator('a[href="#research"]').first().click();
  await page.locator("#equity").waitFor();
  assert.equal(await page.locator("#model-value").innerText(),"$55,194");
  assert.equal(await page.locator("#strategy-return").innerText(),"+10.39%");
  assert.equal(await page.locator("#strategy-drawdown").innerText(),"-7.85%");
  assert.equal(await page.locator("#strategy-late").innerText(),"-2.74%");
  assert.equal(await page.locator("#spy-return").innerText(),"+4.93%");
  assert.equal(await page.locator("#spy-late").innerText(),"-2.42%");
  assert.equal(await page.locator("#late-gap").innerText(),"-0.32 pp");
  assert.equal(await page.locator("#spy-drawdown").innerText(),"-11.35%");
  const reading=page.locator("#memory-reading");
  assert.match(await reading.innerText(),/\$50,000.*raised.*\$54\.30.*lost 2\.74%.*-3\.18%/);
  const rawToggle=page.locator('[data-model="raw"]');
  await rawToggle.evaluate(el=>el.addEventListener("click",()=>performance.mark("memory-click"),{once:true}));
  await rawToggle.click();
  assert.equal(await page.locator("#late-gap").innerText(),"-0.76 pp");
  assert.match(await reading.innerText(),/lost 3\.18% with memory off.*-2\.74%/);
  if(width<=390){
    const times=await page.evaluate(async()=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return [performance.getEntriesByType("navigation")[0].loadEventEnd,performance.measure("toggle","memory-click").duration].map(Math.round);
    });
    console.log(width+"px local Chromium load "+times[0]+"ms, memory switch through two frames "+times[1]+"ms");
  }
  assert.equal(await page.locator("#model-value").innerText(),"$55,140");
  assert.equal(await page.locator("#strategy-return").innerText(),"+10.28%");
  await page.locator("#show-loss").check();
  await page.locator("#sample").press("Home");
  assert.match(await page.locator("#loss-value").innerText(),/-0.24%/);
  assert.equal(await page.locator("#sample-date").getAttribute("datetime"),"2025-12-08");
  await page.locator("#last-date").click();
  assert.equal(await page.locator("#sample-date").getAttribute("datetime"),"2026-12-07");
  assert.ok(await page.locator("#last-date").isDisabled());
  await fits();
  await page.goto(url+"#method");
  for (const [label,half,shares] of [["$10k","$5,000",10],["$100k","$50,000",100],["$50k","$25,000",50]]) {
    const button=page.getByRole("button",{name:label,exact:true});
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    assert.deepEqual(await page.locator(".allocation-split dd").allTextContents(),[half,half]);
    assert.ok((await page.locator("#trade-example").innerText()).includes("· "+shares+" shares"));
  }
  await page.selectOption("#stop-distance","10");
  assert.match(await page.locator("#trade-example").innerText(),/25 shares/);
  await page.selectOption("#stop-distance","3");
  assert.match(await page.locator("#trade-example").innerText(),/50 shares.*cap reached/);
  await fits();
  await page.locator('.method-links a[href="#charts"]').click();
  assert.equal(page.url(),url+"#charts");
  await page.goto(url+"#method");
  await page.locator(".site-mast .wordmark").click();
  await page.waitForURL(url+"#home");
  assert.equal(await page.locator(".shell,#main-content").count(),0);
  const hosted="https://quanthangar.duckdns.org/";
  const forbidden=[];
  page.on("request",r=>{if(r.url().startsWith(url+"dashboard.js"))forbidden.push(r.url());});
  // The server owns authentication. Stop the browser at the origin boundary.
  await page.route(hosted+"**",r=>r.fulfill({contentType:"text/html",body:"Hosted sign-in"}));
  for (const path of width===1440 ? ["overview","backtests","watchlist","watchlist/AAPL","strategy","start","dashboard"] : ["overview"]) {
    if (path==="overview") await page.locator(".scene-access a").click();
    else await page.goto(url+"#"+path,{waitUntil:"commit"});
    await page.waitForURL(hosted+"#"+(path==="dashboard"?"overview":path));
    if(path==="overview") await page.goBack();
  }
  assert.deepEqual(forbidden,[]);

  // Exercise the former static renderer only in a local fixture outside the Pages site.
  const fixture=url+"workspace-test.html";
  const fs=require("node:fs"),path=require("node:path");
  const read=name=>fs.readFileSync(path.join(__dirname,"fixtures",name),"utf8");
  const styles=fs.readFileSync(path.join(__dirname,"../docs/index.html"),"utf8").match(/<link rel="stylesheet"[^>]*>/g);
  styles.push('<link rel="stylesheet" href="company.css?v=notes3">');
  const scripts=["comparison","company-data","company","instrument-bars","instrument-chart","instruments","instrument-news"];
  await page.route(fixture+"*",r=>r.fulfill({contentType:"text/html",body:
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+styles.join("")+
    read("workspace.html").replace('class="shell" hidden','class="shell"')+
    scripts.map(name=>'<script src="'+name+'.js"></script>').join("")+
    '<script src="fixture-renderer.js"></script><script>function show(){const [route,ticker]=location.hash.slice(1).split("/");workspaceDashboard.draw(route,ticker);if(ticker)companyResearch.mount(document.querySelector("main"),ticker)}window.onhashchange=show;show()</script>'}));
  await page.route(url+"fixture-renderer.js",r=>r.fulfill({contentType:"text/javascript",body:read("dashboard.js")}));
  await page.goto(fixture+"#strategy");
  await page.locator('[data-route="strategy"][aria-current="page"]').waitFor();
  await fits();
  await page.locator('[data-route="overview"]').click();
  await page.locator('[data-measure="drawdown"]').click();
  const allocation=page.locator('[data-point="2"]');
  await allocation.focus();
  await allocation.press("ArrowRight");
  assert.match(await page.locator("#ring-label").innerText(),/75/);
  await page.locator('[data-measure="annual"]').click();
  await fits();
  const profiles=page.locator(".selected-bot select");
  await profiles.selectOption("growth");
  assert.match(await page.locator(".profile-rules").textContent(),/Growth breakout/);
  await profiles.selectOption("memory");
  await page.locator('[data-route="backtests"]').click();
  for (const mode of ["off","on","off"]) {
    await page.locator('[data-memory="'+mode+'"]').click();
    assert.match(await page.locator("tr.highlight").innerText(),new RegExp("Memory "+mode,"i"));
    await fits();
  }
  await fits();
  await page.locator('[data-route="watchlist"]').click();
  await page.locator("#search").fill("no-such-ticker");
  await page.locator("#groups .empty").waitFor();
  await page.locator("#search").fill("Boeing");
  await page.locator('[data-ticker="BA"]').click();
  await page.locator(".cr-report").waitFor();
  assert.match(await page.locator(".cr-report").innerText(),/deliveries release cash/);
  await page.locator('button[data-range="5Y"]:enabled').click();
  if(width<=390){
    const result=await page.locator(".instrument-plot").evaluate(svg=>{
      const slider=document.querySelector(".history-inspect input");
      const before=slider.value;
      const clientX=svg.getBoundingClientRect().left+6;
      svg.dispatchEvent(new PointerEvent("pointerdown",{pointerType:"touch",clientX}));
      svg.dispatchEvent(new PointerEvent("pointercancel",{pointerType:"touch",clientX}));
      const swipe=slider.value;
      svg.dispatchEvent(new MouseEvent("click",{clientX}));
      return {before,swipe,tap:slider.value};
    });
    assert.equal(result.before,result.swipe);
    assert.notEqual(result.before,result.tap);
  }
  assert.doesNotMatch(await page.locator(".instrument-history").textContent(), /\uFFFD/);
  await fits();
  for (const ticker of ["AAPL","MSFT","JNJ"]) {
    await page.goto(fixture+"#watchlist/"+ticker);
    await page.locator(".symbol-id").filter({hasText:ticker}).waitFor();
    await page.locator('button[data-range="5Y"]:enabled').waitFor();
    assert.match(await page.locator(".cr-date").first().innerText(),/Archived close \$.*7 Dec 2026.*filed/);
    await page.getByText("Earnings and revenue breakdown",{exact:true}).click();
    await page.locator(".cr-report table").waitFor();
    // Opening the earnings table moves the next disclosure below the viewport.
    const valuation=page.getByText("Test a valuation",{exact:true});
    await valuation.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await valuation.click();
    const result=page.locator(".cr-scenario");
    const oldValue=await result.innerText();
    await page.locator(".cr-inputs input").first().press("ArrowRight");
    assert.notEqual(await result.innerText(),oldValue);
    await fits();
  }
  await page.goto(fixture+"#watchlist/SPY");
  await page.locator(".symbol-id").filter({hasText:"SPY"}).waitFor();
  assert.equal(await page.locator(".cr-report").count(),1);
  await page.getByText("Price performance",{exact:true}).click();
  assert.equal(await page.locator(".cr-stats dd").count(),2);
  await page.goto(fixture+"#watchlist/TLT");
  await page.locator(".cr-report").filter({hasText:"long bonds"}).waitFor();
  await page.getByText("Price performance vs SPY",{exact:true}).click();
  assert.equal(await page.locator(".cr-stats dd").count(),3);
  await fits();
  await page.goto(url+"#home");
  await page.locator(".hero-lab").click();
  const sim=page.frameLocator("#lab-frame");
  const motion=sim.locator(".lab-tape button");
  await motion.click();
  assert.equal(await motion.getAttribute("aria-label"),"Resume market animation");
  await motion.click();
  await sim.locator("#walkTrade").click();
  await sim.locator('.lab-screen[data-stage="1"]').waitFor();
  await sim.locator(".lab-quote strong").filter({hasText:"$140.00"}).waitFor();
  await fits(sim);
  await sim.locator('[data-size="50"]').click();
  assert.equal(await sim.locator(".lab-step output").innerText(),"−$101.00");
  await sim.locator('[data-size="100"]').click();
  assert.equal(await sim.locator(".lab-step output").innerText(),"−$202.00");
  // No redraws on a stationary part of the story. Verify reverse scrolling
  // and reduced motion without depending on a specific monitor refresh rate.
  if(width===390 || width===1440){
    await page.emulateMedia({reducedMotion:"reduce"});
    const screen=sim.locator(".lab-screen");
    for(const index of [2,3,2,1]){
      await sim.locator(".lab-step").nth(index-1).evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
      await sim.locator('.lab-screen[data-stage="'+index+'"]').waitFor();
    }
    const redraws=await screen.evaluate(async el=>{
      const ctx=el.querySelector("canvas").getContext("2d");
      const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      await tick();await tick();
      const clear=ctx.clearRect;
      let count=0;
      ctx.clearRect=function(...args){count++;return clear.apply(this,args);};
      try{
        for(let n=0;n<5;n++){window.scrollBy({top:2,behavior:"instant"});await tick();}
        await tick();
      }finally{ctx.clearRect=clear;}
      return count;
    });
    assert.equal(redraws,0);
    await page.emulateMedia({reducedMotion:"no-preference"});
  }
  await sim.locator("#findPractice").click();
  await sim.locator("#practice-start button:focus").waitFor();
  // Pages contains the tour only, including when loaded outside the iframe.
  const preview=url+"traderlab/index.html";
  for (const selector of width===1440 ?
      ["#chooseBuy","#chooseSell","[data-enter=chooseBuy]","[data-enter=chooseSell]",
       "[data-practice=buy]","[data-practice=sell]","#weekly-brief"] : ["#chooseBuy","#chooseSell"]) {
    assert.equal(await sim.locator("#view-buy,#view-sell,#toggle,script[src*='terminal.js']").count(),0);
    await sim.locator(selector).click();
    const desk=selector.includes("weekly")?"weekly":(selector.includes("practice")?"practice-":"")+(/sell/i.test(selector)?"sell":"buy");
    await page.waitForURL(hosted+"?desk="+desk+"#simulator");
    await page.goto(url+"#simulator");
  }
  await page.goto(preview+"#sell");
  assert.equal(await page.locator("#view-buy,#view-sell").count(),0);
  await page.locator("#chooseSell").click();
  await page.waitForURL(hosted+"?desk=sell#simulator");
  // Mount the full desk template only in the test browser.
  await page.route(preview+"*",r=>r.fulfill({contentType:"text/html",
    // Production puts a live position summary directly after the chart.
    body:fs.readFileSync(path.join(__dirname,"../deploy/traderlab.html"),"utf8")
      .replace('<div class="tiny muted" data-chart-help>Simulated mid-price · USD</div>',
        '<dl class="trade-position"><dt>Shares held</dt><dd id="buyOwned">0</dd></dl>')}));
  await page.goto(url+"#simulator");
  await sim.locator("#chooseBuy").click();
  await sim.locator("#buyWatch tr").first().waitFor();
  async function checkDeskTabs(side, tabs) {
    for (const tab of tabs) {
      const control = sim.locator('#view-'+side+' [data-section="'+tab+'"]');
      await control.click();
      assert.equal(await control.getAttribute("aria-pressed"),"true");
      await sim.locator("#"+await control.getAttribute("aria-controls")).waitFor();
      await fits(sim);
    }
  }
  async function checkChart(side) {
    const panel=sim.locator("#view-"+side);
    const step=sim.locator(width<=760?"#phone-clock-step":"#step");
    await step.click();
    const slider=panel.locator(".dc-nav input");
    assert.equal(await slider.getAttribute("max"),"1");
    await slider.press("Home");
    assert.match(await slider.getAttribute("aria-valuetext"),/00:00–00:05/);
    await panel.locator(".dc-nav button").last().click();
    await panel.locator('[data-seconds="15"]').click();
    assert.match(await slider.getAttribute("aria-valuetext"),/00:00–00:10/);
    await panel.locator(".dc-average").click();
    await panel.locator(".dc-note summary").click();
    await panel.locator(".dc-note h3").waitFor();
    await fits(sim);
    await panel.locator(".dc-note summary").click();
  }
  await checkChart("buy");
  assert.equal(await sim.locator("#buyOwned").textContent(),"0");
  assert.match(await sim.locator("#view-buy [data-chart-help]").textContent(),/Simulated mid-price/);
  await checkDeskTabs("buy",["holdings","research","trade"]);
  const ticket = sim.locator("#buyQty");
  await ticket.focus();
  assert.ok(await ticket.evaluate(input=>{
    const before=input.value;
    const doc=input.ownerDocument;
    doc.getElementById("step").click();
    return doc.activeElement===input && before===input.value;
  }));
  await sim.locator("#buyBtn").click();
  assert.equal(await sim.locator("#buyOwned").count(),1);
  await fits(sim);
  await sim.locator("#leaveLab").click();
  await page.locator(".hero-lab").waitFor();
  await page.goto(url+"#simulator");
  await page.reload();
  await sim.locator("#chooseSell").click();
  await sim.locator("#sellChart").waitFor();
  await checkChart("sell");
  await checkDeskTabs("sell",["inventory","clients","quotes"]);
  await sim.locator("#useStreet").click();
  assert.ok(Number(await sim.locator("#quoteAsk").inputValue()) > Number(await sim.locator("#quoteBid").inputValue()));
  await fits(sim);
  if(width===390){
    // An interrupted tour download must not strand the main router.
    await page.route(url+"guided-path.js*",r=>r.abort());
    await page.goto(url+"?partial#research");
    await page.locator("#memory-reading").filter({hasText:"$54.30"}).waitFor();
    await page.locator(".hero-lab").click();
    await sim.locator("#chooseBuy").waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log("QuantHangar and both simulator desks OK at "+width+"px");
  await page.close();
}
(async()=>{
  const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'});
  try{for(const width of [1440,1024,768,390,320])await check(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

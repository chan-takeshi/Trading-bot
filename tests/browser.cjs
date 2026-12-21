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
  await page.locator(".equity").waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await fits();
  const baseline=await page.evaluate(()=>comparison.daily.models.find(m=>m.id==="memory").end);
  assert.equal(await page.locator("#balance").innerText(),baseline.toLocaleString("en-US",{style:"currency",currency:"USD"}));
  assert.equal(await page.locator(".quotes .quote").count(),6);
  await page.locator("#graph").press("Home");
  await page.locator("#tip").waitFor();
  await page.locator("#graph").press("Escape");
  await page.locator('[data-range="3M"]').click();
  await page.locator("#benchmark").click();
  assert.equal(await page.locator(".reference").count(),0);
  await page.locator("#picker").selectOption("inverse");
  await fits();
  await page.locator("#period").selectOption("weekly");
  await page.locator('[data-range="5Y"]').waitFor();
  const [file]=await Promise.all([page.waitForEvent("download"),page.locator("#export").click()]);
  assert.equal(file.suggestedFilename(),"signal-lab-weekly.csv");
  await page.locator('nav a[href="#backtests"]').click();
  await page.locator("#sort").selectOption("drawdown");
  assert.equal(await page.locator("tr[data-model]").count(),28);
  await fits();
  await page.locator("#find").fill("growth breakout");
  await page.locator(".model-name").click();
  await page.locator("#load-model").click();
  assert.equal(await page.locator("#picker").inputValue(),"growth");
  await page.locator('nav a[href="#watchlist"]').click();
  await page.locator("#group").waitFor();
  assert.equal(await page.locator(".quote").count(),60);
  await page.locator("#find").fill("Boeing");
  await page.locator('[data-pin="BA"]').click();
  await fits();
  await page.locator('a[href="#watchlist/BA"]').click();
  await page.locator('button[data-range="5Y"]:enabled').click();
  await page.locator("#news-list a").waitFor();
  await fits();
  await page.locator('.tools a[href="#strategy"]').click();
  await page.locator(".allocation").waitFor();
  await fits();
  await page.locator('nav a[href="#simulator"]').click();
  const sim=page.frameLocator("#sim iframe");
  await sim.locator("#chooseBuy").waitFor();
  await fits(sim);
  await sim.locator("#chooseBuy").click();
  await sim.locator("#buyWatch tr").first().waitFor();
  await fits(sim);
  await sim.locator("#leaveLab").click();
  await page.locator('.quotes a[href="#watchlist/BA"]').waitFor();
  assert.deepEqual(errors,[]);
  console.log("Dashboard, chart, CSV, filters, watchlist and simulator OK at "+width+"px");
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const width of [1440,1024,768,390,320])await check(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

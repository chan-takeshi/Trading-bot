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
  await page.locator("#storage-ok").click();
  await fits();
  await page.locator('.enter-button[href="#overview"]').click();
  await page.locator('[data-measure="drawdown"]').click();
  await fits();
  const profiles=page.locator(".selected-bot select");
  await profiles.selectOption("growth");
  assert.match(await page.locator(".profile-rules").innerText(),/Growth breakout/);
  await profiles.selectOption("memory");
  await page.locator('[data-route="backtests"]').click();
  await page.locator('[data-memory="off"]').click();
  await fits();
  await page.locator('[data-route="watchlist"]').click();
  await page.locator("#search").fill("Boeing");
  await page.locator('[data-ticker="BA"]').click();
  await page.locator('button[data-range="5Y"]:enabled').click();
  await fits();
  await page.goto(url+"#home");
  await page.locator(".hero-lab").click();
  const sim=page.frameLocator("#lab-frame");
  await sim.locator("#chooseBuy").click();
  await sim.locator("#buyWatch tr").first().waitFor();
  await sim.locator("#buyBtn").click();
  await fits(sim);
  await sim.locator("#leaveLab").click();
  await page.locator(".hero-lab").waitFor();
  await page.goto(url+"#simulator");
  await page.reload();
  await sim.locator("#chooseSell").click();
  await sim.locator("#sellChart").waitFor();
  await fits(sim);
  assert.deepEqual(errors,[]);
  console.log("Signal Desk and both simulator desks OK at "+width+"px");
  await page.close();
}
(async()=>{
  const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'});
  try{for(const width of [1440,1024,768,390,320])await check(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

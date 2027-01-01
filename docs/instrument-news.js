"use strict";

const instrumentNews = (() => {
  const day = 86400000;
  const cacheTime = 10 * 60 * 1000;
  const editionDate = "7 Dec 2026";
  const cachedFeeds = new Map();
  const dayFormat = new Intl.DateTimeFormat("en-GB", { day:"numeric", month:"short", year:"numeric", timeZone:"UTC" });
  const clockFormat = new Intl.DateTimeFormat("en-GB", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit", timeZone:"UTC" });
  let active = null, timer;

  function decodeFeedText(value) {
    // Escape literal markup before parsing entities. Render the result only as text.
    const parser = new DOMParser();
    let decoded = String(value || "");
    for (let pass = 0; pass < 2; pass++) {
      if (!/&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);/i.test(decoded)) break;
      decoded = parser.parseFromString(decoded.replaceAll("<", "&lt;"), "text/html").body.textContent;
    }
    return decoded.trim();
  }

  function webLink(value) {
    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
      return url;
    } catch { return null; }
  }

  const benchmarks = {
      SPY:["s&p 500","s&p500"], QQQ:["nasdaq-100","nasdaq 100"], IWM:["russell 2000"],
      DIA:["dow jones","dow industrials"], MDY:["s&p midcap","s&p mid cap"],
      XLK:["technology sector"], XLF:["financial sector","banking sector"], XLE:["energy sector"],
      XLV:["health care sector","healthcare sector"], XLI:["industrial sector","industrials sector"],
      XLY:["consumer discretionary"], XLP:["consumer staples"], XLU:["utilities sector"],
      XLB:["materials sector"], XLRE:["real estate sector"], XLC:["communication services sector"],
      SMH:["semiconductor index","semiconductor etf"], IBB:["biotechnology index","biotech etf"],
      VNQ:["real estate investment trust","reit index"], EFA:["msci eafe"], EEM:["msci emerging"],
      EWJ:["msci japan","japanese equities"], FXI:["china 50","hong kong stocks"],
      TLT:["long-dated treasur","long-term treasur","30-year treasury"], IEF:["10-year treasury","10-year u.s. treasury"],
      HYG:["high-yield bond","high yield bond"], LQD:["investment-grade corporate","investment grade corporate"],
      GLD:["gold price","gold bullion"], SLV:["silver price","silver bullion"], USO:["wti crude","oil futures"]
    };
  const aliases={AAPL:["apple"],MSFT:["microsoft"],SKHY:["sk hynix"],JNJ:["johnson & johnson","johnson and johnson"],
    CSCO:["cisco"],JPM:["jpmorgan","jp morgan"],UNH:["unitedhealth"],MRK:["merck"],MMM:["3m"],DIS:["disney"],
    XOM:["exxon"],VZ:["verizon"],TRV:["travelers"],RTX:["raytheon"],PG:["procter"],KO:["coca-cola","coca cola"]};
  const finance=/\b(earnings|stock|shares?|revenue|sales|dividends?|margin|profit|outlook|guidance|valuation|analysts?|forecast|investors?|price target|upgrade|downgrade|quarter|buyback|merger|acquisition|deal|lawsuit|tariffs?|etfs?|inflation|yield|interest rates?|fed|market|trading|production|demand|supply|exports?|regulators?|approval|contract|orders?)\b/i;
  const retail=/\b(coupon|promo code|best deals|gift guide|unboxing|discount code|wallpapers?|how to|cases for|phone cases|iphone.{0,20}cases|accessories|shopping guide|free shipping|black friday|giveaway)\b/i;
  function rankStories(rows,symbol,now) {
    const p=instrumentProfiles[symbol];
    const names=[p.name,...(aliases[symbol]||[]),...(benchmarks[symbol]||[])];
    const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    const matchName=names.map(s=>new RegExp("\\b"+escape(s.toLowerCase().replace(/\.$/,""))+"\\b","i"));
    const matchTicker=new RegExp(symbol.length===1?"\\$"+symbol+"\\b|\\("+symbol+"\\)":"\\b"+symbol+"\\b");
    const seen=new Set(),publishers=new Map(),ranked=[];
    for(const row of rows){
      if(!row||typeof row.title!=="string"||!Number.isFinite(row.time)||row.time<now-30*day||row.time>now+300000)continue;
      const url=webLink(row.url);if(!url)continue;
      const title=decodeFeedText(row.title);
      if(!title||retail.test(title)||title.length>600||url.href.length>4096)continue;
      const ticker=matchTicker.test(title),named=matchName.some(r=>r.test(title)),financial=finance.test(title);
      if(!ticker&&!named&&!(row.marketMatch&&financial&&p.kind!=="Stock"&&p.kind!=="Depositary receipt"))continue;
      if(!financial&&!ticker&&["Stock","Depositary receipt"].includes(p.kind))continue;
      const age=Math.max(0,now-row.time)/day;
      ranked.push({row,title,url,score:(ticker?4:0)+(named?5:0)+(financial?5:0)-age*1.4});
    }
    const picks=[];
    for(const {row,title,url} of ranked.sort((a,b)=>b.score-a.score)){
      const key=title.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      for(const k of [...url.searchParams.keys()])if(/^(utm_|gclid|fbclid|[.]tsrc)/i.test(k))url.searchParams.delete(k);
      const link=url.origin+url.pathname+url.search,host=url.hostname.replace(/^www\./,"");
      if(seen.has(key)||seen.has(link)||(publishers.get(host)||0)>=2)continue;
      seen.add(key);seen.add(link);publishers.set(host,(publishers.get(host)||0)+1);
      picks.push(row);if(picks.length===6)break;
    }
    return picks;
  }

  function freshItems(rows, now) {
    if (!Array.isArray(rows)) return [];
    const seen = new Set();
    return rows.filter(row => {
      if (!row || typeof row.title !== "string" || !row.title.trim() || !webLink(row.url)) return false;
      if (!Number.isFinite(row.time) || row.time < now - 30 * day || row.time > now + 5 * 60000) return false;
      return true;
    }).sort((a,b) => b.time - a.time).filter(row => {
      const headline = decodeFeedText(row.title).toLowerCase();
      const url = new URL(row.url);
      const address = url.origin + url.pathname + url.search;
      if (seen.has(headline) || seen.has(address)) return false;
      seen.add(headline); seen.add(address);
      return true;
    }).slice(0,6);
  }

  function readCache(symbol) {
    let cached = cachedFeeds.get(symbol);
    if (!cached) {
      try { cached = JSON.parse(localStorage.getItem("signaldesk.news.v1." + symbol)); }
      catch { return null; }
    }
    const now = Date.now();
    if (!cached || !Number.isFinite(cached.checked) || cached.checked > now + 300000) return null;
    const items = freshItems(cached.items, now);
    return items.length ? {checked:cached.checked, items} : null;
  }

  function saveCache(symbol, feed) {
    cachedFeeds.set(symbol, feed);
    try { localStorage.setItem("signaldesk.news.v1." + symbol, JSON.stringify(feed)); }
    catch { /* Downloads opened in a private window can still use the in-memory cache. */ }
  }

  function showStories(items) {
    const list = document.getElementById("news-list");
    list.replaceChildren();
    for (const item of items) {
      const row = document.createElement("li");
      const title = document.createElement("a");
      title.href = item.url;
      title.target = "_blank";
      title.rel = "noopener noreferrer";
      title.textContent = decodeFeedText(item.title);
      const meta = document.createElement("p");
      const details = [item.publisher || webLink(item.url).hostname];
      if (item.time) details.push(dayFormat.format(item.time));
      if (item.context) details.push(item.context);
      meta.textContent = details.join(" · ");
      row.append(meta, title);
      list.append(row);
    }
  }

  function showSaved(symbol, cached) {
    if (cached) {
      showStories(cached.items);
      return "Saved headlines · checked " + clockFormat.format(cached.checked) + " UTC.";
    }
    const reading = instrumentProfiles[symbol].reading;
    showStories([{...reading, time:reading.published ? Date.parse(reading.published + "T12:00:00Z") : null}]);
    return "Saved headlines · selected on " + editionDate + ".";
  }

  async function getJson(url, signal) {
    const request = new AbortController();
    const cancel = () => request.abort();
    if (signal.aborted) request.abort();
    signal.addEventListener("abort", cancel, { once:true });
    const timer = setTimeout(cancel, 6000);
    try {
      const response = await fetch(url, {signal:request.signal, credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer"});
      if (!response.ok) throw Error("News service unavailable");
      return await response.json();
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    }
  }

  async function tickerFeed(symbol, signal) {
    const url = new URL("https://api.tickertick.com/feed");
    url.searchParams.set("q", "z:" + symbol.toLowerCase());
    url.searchParams.set("n", "20");
    const result = await getJson(url, signal);
    if (!Array.isArray(result.stories)) throw Error("Unexpected ticker feed");
    return result.stories.filter(Boolean).map(story => ({
      title:story.title, url:story.url, time:story.time, publisher:story.site
    }));
  }

  async function yahooFeed(symbol, signal) {
    const rss = new URL("https://feeds.finance.yahoo.com/rss/2.0/headline");
    rss.search = new URLSearchParams({s:symbol,region:"US",lang:"en-US"});
    const url = new URL("https://api.rss2json.com/v1/api.json");
    url.searchParams.set("rss_url", rss.href);
    const result = await getJson(url, signal);
    if (result.status !== "ok" || !Array.isArray(result.items)) throw Error("Unexpected finance feed");
    // Yahoo also tags broad roundups. Look for the instrument or its underlying market.
    const names = [instrumentProfiles[symbol].name,...(benchmarks[symbol] || [])];
    const ticker = new RegExp(symbol.length === 1 ? "\\$" + symbol + "\\b|\\(" + symbol + "\\)" : "\\b" + symbol + "\\b");
    return result.items.filter(story => {
      if (!story) return false;
      const copy = decodeFeedText(story.title) + " " + decodeFeedText(story.description);
      return ticker.test(copy) || names.some(name => copy.toLowerCase().includes(name.toLowerCase()));
    }).map(story => {
      // rss2json normally supplies UTC without a zone. Preserve explicit offsets.
      let stamp = String(story.pubDate || "").trim();
      if (/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d$/.test(stamp)) stamp = stamp.replace(" ","T") + "Z";
      return {marketMatch:true,title:story.title, url:story.link, time:Date.parse(stamp), publisher:webLink(story.link)?.hostname.replace(/^www\./,"")};
    });
  }

  function stop() {
    clearTimeout(timer);
    active?.abort();
    active = null;
  }

  async function load(symbol, force = false) {
    stop();
    const owner = new AbortController();
    active = owner;
    const status = document.getElementById("news-status");
    const refresh = document.getElementById("news-refresh");
    const saved = readCache(symbol);
    if(saved)saved.items=rankStories(saved.items,symbol,Date.now());
    const cached=saved?.items.length?saved:null;
    const label = showSaved(symbol, cached);
    function schedule(){
      if(active!==owner||!status.isConnected)return;
      timer=setTimeout(()=>{
        if(document.hidden)schedule();
        else if(status.isConnected)void load(symbol,true);
      },document.hidden?60000:cacheTime);
    }
    schedule();
    if (navigator.onLine === false || (!force && cached && cached.items.length>=3 && Date.now() - cached.checked < cacheTime)) {
      status.textContent = (navigator.onLine === false ? "Offline. " : "") + label;
      return;
    }
    refresh.disabled = true;
    status.textContent = "Checking for new headlines. " + label;
    const isStock = ["Stock","Depositary receipt"].includes(instrumentProfiles[symbol].kind);
    const providers = isStock ? [tickerFeed,yahooFeed] : [yahooFeed,tickerFeed];
    let receivedFeed = false;
    try {
      const feeds=await Promise.allSettled(providers.map(provider=>provider(symbol,owner.signal)));
      if(owner.signal.aborted)return;
      const valid=feeds.filter(f=>f.status==="fulfilled");
      receivedFeed=valid.length>0;
      const checked=Date.now();
      const items=rankStories(valid.flatMap(f=>f.value),symbol,checked);
      if(items.length){
        saveCache(symbol, {items, checked});
        showStories(items);
        status.textContent="Checked "+clockFormat.format(checked)+" UTC · Ranked by relevance and date";
        return;
      }
      if (!owner.signal.aborted) status.textContent = (receivedFeed
        ? "No relevant headlines in the past 30 days. "
        : "News feeds are currently unavailable. ") + label;
    } finally {
      if (owner === active) refresh.disabled = false;
    }
  }
  return {load, stop, rankStories};
})();

"""Build a staged Google-host worker using the public Pages UI and existing account services."""
import json
import re
from pathlib import Path
import sys

DOCS = Path(__file__).resolve().parents[1] / "docs"
ORIGIN = "https://quanthangar.duckdns.org"
TOUR = "/tour/index.html"


def replace(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Unexpected template for {old[:55]!r}")
    return text.replace(old, new)


def section(text, start, end):
    first = text.index(start)
    return text[first:text.index(end, first)]


def source(name):
    return (DOCS / name).read_text(encoding="utf-8")


def versioned(html, names):
    for name in names:
        version = {"terminal.js":"slots1", "traderlab/index.html":"slots1", "journal.js":"slots1",
                   "candles.js":"slots1", "app.js":"funds1",
                   "account.js":"history1", "floor.css":"funds1","instrument-news.js":"markets1", "dashboard.js":"history1"}.get(name, "compare4")
        html = re.sub(r'("'+re.escape(name)+r')(?:\?v=[\w-]+)?"', rf'\1?v={version}"', html)
    return html


def landing_html(old):
    """Share the public landing page while keeping the signed-in workspace."""
    shell = '<div class="shell" hidden>'
    notice = '<aside id="storage-notice"'
    html = source("index.html")
    html = replace(html, section(html, "<!-- Hosted workspace -->", notice), section(old, shell, notice))
    html = html.replace("https://quanthangar.duckdns.org/#", "#").replace("SKHY-trading-bot", "Trading-bot")
    html = html.replace("<span>Workspace</span>", "<span>Dashboard</span>").replace("<span>QuantDesk</span>", "<span>Dashboard</span>")
    html = replace(html, "Progress saved on this device", "How your data is saved")
    html = replace(html, '<!-- Hosted company profiles -->',
                   '<script src="account.js?v=coach1" defer></script>\n'
                   '  <link rel="stylesheet" href="company.css?v=notes3">\n'
                   '  <!-- Company research loads on instrument detail pages -->')
    html = html.replace("mobile.css?v=quant28", "landing-mobile.css?v=qh28")
    html = html.replace("mobile.js?v=quant28", "landing-mobile.js?v=qh28")
    html = html.replace("guided-path.js?v=scroll1", "landing-path.js?v=scroll1")
    html = html.replace("guided-path.css?v=flow1", "landing-path.css?v=flow1")
    html = html.replace("experience.css?v=method1", "landing-experience.css?v=method1")
    html = html.replace("style.css?v=quant28", "landing-base.css?v=qh28")
    html = html.replace("v=quant28", "v=qh28")
    landing, workspace = html.split(shell, 1)
    workspace = re.sub(r'<a href="#forward" data-forward>[^<]*</a> *', '', workspace)
    # Only the QuantLab tour has a public destination. Dashboard links stay on this origin.
    landing = landing.replace('href="#simulator"', 'data-demo="simulator" href="'+TOUR+'"')
    html = landing + shell + workspace
    html = replace(html, '<a data-account-link class="mast-enter"', '<a data-login href="#signin">Sign in</a><a data-account-link class="mast-enter"')
    marker = "<details><summary>Storage details"
    html = replace(html, section(html, marker, "</details>"), marker + """</summary><p>Your account saves your profile, practice settings, three manual simulator saves, recent ticker headlines, journal entries and private notes. Up to 100 decision recordings per desk are kept for replay. Cached headlines expire after 30 days. Clearing this browser removes local copies only. Challenges, feedback and usage milestones can also be sent to QuantHangar.</p>""")
    return versioned(html, ("app.js", "account.js", "floor.css", "traderlab/index.html"))


def merge(assets):
    def read(key):
        return assets["/" + key][1].replace("\r\n", "\n")

    def put(key, data):
        kind = {".css": "text/css", ".js": "application/javascript", ".html": "text/html", ".svg": "image/svg+xml"}
        assets["/" + key] = [kind[Path(key).suffix], data]

    old = read("index.html")
    if "signout-with-google" not in old or "Google" not in read("account.js"):
        raise ValueError("Expected the Google-hosted application")
    html = landing_html(old)
    put("mark.svg", source("mark.svg"))
    # Only publish the inert tour, never the private simulator or its account code.
    for name in ("terminal.css", "desk.css", "weekly-ui.css", "workspace.css",
                 "hangar.css", "tour.css", "tour.js", "candles.css", "preview.js"):
        put("tour/" + name, source("traderlab/" + name))
    put("tour/mobile.css",source("mobile.css"))
    put("tour/index.html",source("traderlab/index.html").replace("../mobile.css", "mobile.css"))
    for name in ("feedback.css","feedback.js","terms.html"):
        put(name,source(name))
    put("index.html", html)
    put("market-charts.js", source("market-charts.js"))
    put("floor.css", source("floor.css"))
    put("method.js", source("method.js"))
    for asset in ("company-data.js", "company.js", "company.css"):
        put(asset, source(asset))
    for name in ["mobile.css", "mobile.js", "guided-path.js", "guided-path.css", "experience.css", "style.css"]:
        dest = name.replace("guided-path", "path").replace("style.css", "base.css")
        put("landing-"+dest, source(name))
    put("public-study.js", source("public-study.js"))
    put("research.js", source("research.js"))
    put("hangar.css", source("hangar.css") + """
.site-mast [data-login][hidden]{display:none}
@media(max-width:760px){.site-mast .site-navigation [data-login]{display:none}}
@media(min-width:761px) and (max-width:1020px){.site-mast .site-navigation a[href="#faq"]{display:none}.site-mast .site-navigation{gap:10px}.site-mast .site-navigation a{font-size:13px}}
""")
    app = read("app.js")
    if '"home", "research"' not in app:
        app = replace(app, '"home", "method"', '"home", "research", "method"')
        app = replace(app, '.method-section,.results-section', '.qh-study,.method-section,.results-section')
    # Use the same motion code on Pages and the authenticated site.
    start = "const terrain = stage.querySelector" if "const terrain = stage.querySelector" in app else "function drawLandingMotion()"
    end = 'window.addEventListener("scroll", queueLandingMotion'
    app = replace(app,section(app,start,end),section(source("app.js"),"const terrain = stage.querySelector",end))
    if "companyResearch.mount" not in app:
        draw = "workspaceDashboard.draw(route,ticker,account.profile.risk);"
        app = replace(app, draw, draw + '\n      if (route === "watchlist" && ticker) companyResearch.mount(main,ticker);')
    if "/instrument-chart.js" in assets:
        chart = source("instrument-chart.js")
        put("instrument-chart.js", chart.replace('"#ff823d"', '"var(--orange, #ff823d)"'))
    if "deskAccount.personaliseDashboard" not in app:
        draw = "workspaceDashboard.draw(route,ticker,account.profile.risk);"
        app = replace(app, draw, draw + '\n      if (route === "overview") deskAccount.personaliseDashboard(main,account.learning);')
        start_lab = 'if (!labFrame.hasAttribute("src")) labFrame.src = labFrame.dataset.src;'
        app = replace(app, start_lab, start_lab + '\n      deskAccount.personaliseLab(labFrame,account.learning);')
        app = replace(app, "state.profile?.risk ?? null]", "state.profile?.risk ?? null,state.learning?.experience,state.learning?.goal]")
    coach = Path(__file__).with_name("coach.js").read_text(encoding="utf-8")
    performance = Path(__file__).with_name("performance.js").read_text(encoding="utf-8")
    def module(name):
        return Path(__file__).with_name(name).read_text()
    validator = section(module("storage.js"), "function validRecording", "async function readRecording")
    shared = source("traderlab/replay.js")
    history = replace(module("history.js"), "// SHARED_REPLAY", shared[shared.index("function worstFall"):])
    put("performance.js", '"use strict";\n' + coach + validator + history + module("drills.js") + module("journal-view.js") + module("account-summary.js") + performance)
    if "deskPerformance.show(desk,result.runs);" in app:
        app = replace(app, "deskPerformance.show(desk,result.runs);",
                      "deskPerformance.show(desk,result.runs,account.learning);")
    app = app.replace('loadScript("performance.js")', 'loadScript("performance.js?v=coach1")')
    app = app.replace("performance.js?v=coach1","performance.js?v=history1")
    app = app.replace("deskPerformance.show(desk,result.runs,account.learning);",
                      "deskPerformance.show(desk,result.runs,account.learning,account.scope);")
    if "let newsAccount" not in app:
        app = replace(app, "function loadScript(name)", "let newsAccount=null;\nfunction loadScript(name)")
        app = replace(app, "labOwner = owner;", "labOwner = owner;newsAccount=owner;")
        app = replace(app, '"instrument-news.js"', '"instrument-news.js?v=history1"')
    app = app.replace("performance.js?v=history1","performance.js?v=journal2")
    app = app.replace("performance.js?v=journal2","performance.js?v=drills1")
    if "personalJournal.enter(" not in app:
        app = replace(app, 'surface("lab");', 'surface("lab");\n      if(typeof personalJournal!=="undefined") personalJournal.enter(labFrame,account.scope);')
    app = app.replace("performance.js?v=drills1","performance.js?v=trend1")
    app = app.replace("performance.js?v=trend1","performance.js?v=adaptive1")
    app = app.replace("performance.js?v=adaptive1","performance.js?v=summary1")
    if "accountSummary.mount" not in app:
        entry = "deskAccount.accountPage(account,next);"
        app = replace(app, entry, entry + """
      if (account.profile) {
        const hub=document.querySelector("#plan .member-hub");
        loadScript("performance.js?v=summary1").then(()=>{
          if(version===routeVersion) accountSummary.mount(hub,account.scope);
        }).catch(()=>{ /* Original performance links remain available. */ });
      }""")
    app = app.replace("QuantHangar | SPY strategy research", "QuantHangar | SPY research and QuantLab")
    app = app.replace("Signal Lab · SPY strategy research | QuantHangar","QuantHangar | SPY research and QuantLab")
    app = app.replace('if(event.source===labFrame.contentWindow && event.data==="signal-desk:home")',
                      'if(event.origin===location.origin && event.source===labFrame.contentWindow && event.data==="signal-desk:home")')
    app = app.replace('postMessage("signal-desk:pause","*")','postMessage("signal-desk:pause",location.origin)')
    if "const privateScripts" in app and "function showReplayBars()" in app:
        app = replace(app,section(app,"function showReplayBars()", "const privateScripts"),
                      section(source("app.js"),"function showReplayBars()","function surface("))
    legacy = '} else if (next === "forward") {'
    if legacy in app:
        app = replace(app, section(app, legacy, '} else if (next.startsWith("performance/")) {'), "")
    app = app.replace('document.querySelector("[data-forward]")?.removeAttribute("aria-current");', '')
    # Stock candles are only needed on instrument detail pages. Preserve
    # sequential loading for the scripts that depend on those globals.
    app = app.replace('for (const script of ["instrument-bars.js","instrument-chart.js",',
                      'const chartAssets = next.startsWith("watchlist/") ? ["instrument-bars.js","instrument-chart.js"] : [];\n      for (const script of [...chartAssets,')
    if "qh-tour-choice" not in app:
        start = app.find("const privateScripts = new Map();")
        if start >= 0:
            app = app[:start]+"""let navigationRequest;
try{
  const u=new URL(location.href),desk=u.searchParams.get("desk");
  if(["buy","sell","practice-buy","practice-sell","weekly"].includes(desk)&&u.hash==="#simulator"){
    sessionStorage.setItem("qh-tour-choice",JSON.stringify({desk,at:Date.now()}));
    u.searchParams.delete("desk");history.replaceState(history.state,"",u);
  }
}catch{}
""" + app[start:]
            if "navigationRequest?.abort()" not in app:
                app = app.replace("const version = ++routeVersion;", "const version = ++routeVersion; navigationRequest?.abort(); navigationRequest=new AbortController();")
            app = app.replace('cache:"no-store",headers:{"X-Signal-Desk-Scope":account.scope}', 'cache:"no-store",signal:AbortSignal.any([navigationRequest.signal,AbortSignal.timeout(15000)]),headers:{"X-Signal-Desk-Scope":account.scope}')
    app = app.replace('["instrument-bars.js","instrument-chart.js"]','["instrument-bars.js","instrument-chart.js?v=slots1","company-data.js?v=notes4","company.js?v=notes4"]')
    app = app.replace('performance.js?v=summary1','performance.js?v=slots1')
    if "/traderlab/competition.js" in assets:
        competition = read("traderlab/competition.js")
        competition = competition.replace('postMessage("signal-desk:home","*")','postMessage("signal-desk:home",location.origin)')
        put("traderlab/competition.js",competition)
    assets.pop("/forward.js", None)
    if "/dashboard.js" in assets:
        put("dashboard.js", historical_dashboard(read("dashboard.js")))
        app = versioned(app, ("dashboard.js",))
    app = app.replace("QuantLab · QuantHangar", "QuantLab · Trading simulator | QuantHangar")
    call = "guidedPath.route(home ? section : null);"
    if 'typeof guidedPath' not in app:
        app = app.replace(call, 'if (typeof guidedPath !== "undefined") ' + call)
    put("market-update.js",source("market-update.js"))
    if "await marketUpdate.load(" not in app and 'const [route,ticker] = next.split("/");' in app:
        anchor='const [route,ticker] = next.split("/");'
        app = replace(app,anchor,anchor+"""
      if(route==="watchlist"){
        await loadScript("market-update.js?v=markets1");
        if(version!==routeVersion)return;
        await marketUpdate.load(ticker?.toUpperCase(),navigationRequest.signal);
        if(version!==routeVersion)return;
      }""")
        anchor='if (route === "watchlist" && ticker) companyResearch.mount(main,ticker);'
        app = replace(app,anchor,anchor+'\n      if(route==="watchlist")marketUpdate.mount(main,ticker?.toUpperCase());')
    app=app.replace("instrument-chart.js?v=slots1","instrument-chart.js?v=markets1")
    app=app.replace("market-update.js?v=markets1","market-update.js?v=funds1")
    app=app.replace("marketUpdate.mount(main,ticker?.toUpperCase());","marketUpdate.mount(main,ticker?.toUpperCase(),account.scope,navigationRequest.signal);")
    put("app.js", versioned(app, ("instrument-news.js",)))
    if "/instrument-news.js" in assets:
        news = source("instrument-news.js")
        if "async function syncedFeed" not in news:
            news = replace(news, section(news,"  function readCache(","  function showStories("),module("cloud-news.js"))
            news = replace(news, "const saved = readCache(symbol);", """const saved = await syncedFeed(symbol,null,owner.signal);
    if(owner.signal.aborted || active!==owner) return;""")
            news = replace(news, "saveCache(symbol, {items, checked});","void syncedFeed(symbol,{items,checked});")
            news = news.replace("const cachedFeeds = new Map();","")
        else:
            news = replace(news,section(news,"  async function syncedFeed","  function showStories("),module("cloud-news.js"))
        put("instrument-news.js",news)
    account = read("account.js")
    # Sign-in, state cookie and callback must all use the request's origin.
    if "const googleLoginOrigin" in account:
        account = replace(account,section(account, "const googleLoginOrigin", 'document.getElementById("account-signout")'),
                          'const authLink = route => identityLink("signin", route);\n  ')
    preview = "https://spy-signal-desk-tc.keencamel2048.chatgpt.site/"
    account = account.replace(preview, ORIGIN + "/")
    if "data-demo" not in account:
        account = replace(account, 'link.textContent=state.registered ? "My account" : "Create account";',
                          'const phone=link.classList.contains("phone-plan-action");\n      link.textContent=state.registered ? (phone?"Account":"My account") : (phone?"Sign in":"Create account");')
        account = replace(account, 'link.href=state.registered ? "#account" : "#signup";',
                          'link.href=state.registered ? "#account" : (phone?"#signin":"#signup");')
    # Replace earlier dynamic guest links as well as the initial HTML destinations.
    start = 'document.querySelector("[data-login]").hidden'
    end = 'document.querySelectorAll("[data-account-link]")'
    navigation = """
    document.querySelector("[data-login]").hidden = state.registered;
    const access=document.querySelector(".scene-access a");
    if(access) access.textContent=state.registered?"Open your dashboard":"Sign in for the dashboard";
    document.querySelectorAll('[data-demo="simulator"]').forEach(link => {
      link.href=state.authenticated && state.registered ? "#simulator" : "PUBLIC_TOUR";
      if (link.matches(".hero-lab")) link.querySelector("span").textContent=state.registered?"Open QuantLab":"Tour QuantLab";
    });
    """.strip().replace("PUBLIC_TOUR", TOUR)
    if start in account:
        account = replace(account, section(account, start, end), navigation + "\n    ")
    else:
        account = replace(account, end, navigation + "\n    " + end)
    signup = Path(__file__).with_name("signup.js").read_text(encoding="utf-8")
    signup += Path(__file__).with_name("personalise.js").read_text(encoding="utf-8")
    if "standalone,validRoute,personaliseDashboard" not in account:
        account = replace(account, "standalone,validRoute};", "standalone,validRoute,personaliseDashboard,personaliseLab};")
    account = replace(account, section(account, "  function signup(", "  function accountPage("), signup)
    account = account.replace("Step 2 of 2 · Risk preference", "Step 3 of 3 · Bot settings")
    if "    learningSettings(state);" not in account:
        account = replace(account, "    accountEmail(state);\n  }\n  function choose(",
                          "    accountEmail(state);\n    learningSettings(state);\n  }\n  function choose(")
    account = account.replace("overview|forward|strategy|backtests", "overview|strategy|backtests")
    put("account.js", account.replace("Open QuantDesk", "Open dashboard"))
    lab = read("traderlab/index.html").replace("QuantLab · QuantHangar", "QuantLab · Trading simulator | QuantHangar")
    if "hangar.css" not in lab:
        lab = replace(lab, "</head>", '<link rel="stylesheet" href="hangar.css?v=qh28"></head>')
    template = Path(__file__).with_name("traderlab.html").read_text(encoding="utf-8")
    start = '<div class="lab-tour">'
    end = '<header class="practice-heading">'
    previous = start if start in lab else '<header class="floor-hero">'
    lab = replace(lab, section(lab, previous, end), section(template, start, end))
    lab = lab.replace("tour.css?v=1", "tour.css?v=2").replace("tour.js?v=1", "tour.js?v=2")
    if "tour.js" not in lab:
        lab = replace(lab, "</head>", section(template, '<link rel="stylesheet" href="tour.css', "</head>") + "</head>")
    for file in ("tour.css", "tour.js"):
        put("traderlab/" + file, source("traderlab/" + file))
    if "../floor.css" not in lab:
        lab = replace(lab, "</head>", '<link rel="stylesheet" href="../floor.css?v=1"></head>')
    lab = lab.replace("../floor.css?v=1", "../floor.css?v=coach1").replace("../floor.css?v=focus1", "../floor.css?v=coach1")
    lab = lab.replace('src="terminal.js"', 'src="terminal.js?v=desks1"')
    if "candles.js" not in lab:
        lab = replace(lab, "</head>", '<link rel="stylesheet" href="candles.css?v=1"></head>')
        lab = replace(lab, '<script src="terminal.js?v=desks1"></script>',
                      section(template, '<script src="../company-data.js', '<script src="market.js') +
                      '<script src="terminal.js"></script>')
    for file in ("candles.js", "candles.css"):
        put("traderlab/" + file, source("traderlab/" + file))
    # Keep the hosted terminal's own session and account code.
    if "/traderlab/terminal.js" in assets:
        terminal = read("traderlab/terminal.js")
        for old_color, new_color in (("#bdc9b7", "#bccad7"), ("#374335", "#283541"),
                                     ("#c4f177", "#58e0b6"), ("#ff8545", "#ffab46")):
            terminal = terminal.replace(old_color, new_color)
        if "deskCandles.render" not in terminal:
            terminal = replace(terminal, "draw('buyChart',st.history);", "deskCandles.render($('buyChart'),st);")
            start, end = "function drawDealerMarket(", "function renderBank()"
            terminal = replace(terminal, section(terminal, start, end),
                               section(source("traderlab/desk-render.js"), start, end))
        if "function renderEventLog(" not in terminal:
            start = "$('eventLog').innerHTML=s.log.slice(0,65)"
            end = ".join('');"
            terminal = replace(terminal, section(terminal, start, end) + end, "renderEventLog();")
            terminal = source("traderlab/event-log.js") + "\n" + terminal
        put("traderlab/terminal.js", terminal)
    lab = lab.replace('src="journal.js"', 'src="journal.js?v=coach1"')
    put("traderlab/replay.js", source("traderlab/replay.js"))
    lab = lab.replace('src="replay.js"', 'src="replay.js?v=replay1"')
    lab = lab.replace("../floor.css?v=coach1", "../floor.css?v=replay1")
    for old in ("terminal.js?v=candles1","journal.js?v=coach1","floor.css?v=replay1"):
        lab = lab.replace(old,old.split("?")[0]+"?v=history1")
    lab = lab.replace("Save in browser","Save to account").replace("Save a snapshot in this browser","Save a snapshot to your account")
    lab = lab.replace("Browser saves stay on this device.", "Save replaces your previous account snapshot. Load resumes it on any signed-in device.")
    lab = lab.replace("../floor.css?v=history1","../floor.css?v=drills1")
    lab = lab.replace('src="practice.js"', 'src="practice.js?v=drills1"')
    lab = lab.replace("practice.js?v=drills1","practice.js?v=adaptive1")
    marker = "// QuantLab journal drills"
    practice = read("traderlab/practice.js") if "/traderlab/practice.js" in assets else source("traderlab/practice.js")
    put("traderlab/practice.js", practice.split(marker)[0].rstrip()+"\n"+marker+"\n"+module("drills.js")+module("drill-desk.js")+"\n"+module("tour-entry.js"))
    lab = lab.replace("tour.js?v=2","tour.js?v=3").replace("tour.css?v=2","tour.css?v=3")
    lab = lab.replace("tour.js?v=4","tour.js?v=5").replace("tour.js?v=3","tour.js?v=5").replace("tour.css?v=3","tour.css?v=4")
    lab = lab.replace("../floor.css?v=drills1","../floor.css?v=mobile2")
    lab = lab.replace("candles.js?v=1", "candles.js?v=scroll1")
    if "/traderlab/lab-account.js" in assets:
        put("traderlab/lab-account.js",read("traderlab/lab-account.js").replace(preview, "/"))
        lab = lab.replace('src="lab-account.js"', 'src="lab-account.js?v=origin1"')
    lab = re.sub(r'(\.\./feedback\.(?:css|js))(?:\?v=[\w-]+)?"', r'\1?v=contact1"', lab)
    lab = re.sub(r'"hangar.css(?:\?v=[\w-]+)?"','"hangar.css?v=slots1"',lab)
    if 'id="qh-slot"' not in lab:
        lab = lab.replace('Save replaces your previous account snapshot. Load resumes it on any signed-in device.', 'Choose a slot to save or load across devices. Recover device copy opens the last local snapshot for that slot.')
        lab = lab.replace('<button class="primary" id="v2Save">Save v2</button><button id="v2Load">Restore v2</button>',"""<label>Save slot <select id="qh-slot"><option value="">1</option><option value="2">2</option><option value="3">3</option></select></label>
        <button class="primary" id="v2Save">Save to account</button><button id="v2Load">Load slot</button>
        <button id="qh-recover">Recover device copy</button><span role="status" id="qh-session-status"></span>""")
        lab = lab.replace('<div class="session-tools">','<div class="session-tools"><p id="qh-journal-status" role="status" hidden></p>')
    put("traderlab/index.html", versioned(lab.replace(preview, "/"), ("terminal.js", "candles.js","journal.js","practice.js")))
    if "/traderlab/terminal.js" in assets:
        terminal = read("traderlab/terminal.js")
        if "function renderWatch" in terminal:
            first = "function deskCell(" if "function deskCell(" in terminal else "function renderWatch"
            terminal = replace(terminal,section(terminal,first,"let thesisBook"),section(source("traderlab/desk-render.js"),"function deskCell(","let thesisBook"))
            if "$('bankPositions').innerHTML=STOCKS" in terminal:
                terminal=replace(terminal,section(terminal,"$('bankPositions').innerHTML=STOCKS","$('bankRisk').innerHTML"),"renderInventory();")
        start = "// One explicit resume slot" if "// One explicit resume slot" in terminal else "function v2Save()"
        put("traderlab/terminal.js",replace(terminal,section(terminal,start,"function v2Export()"),module("cloud-lab.js")))
    put("traderlab/hangar.css", source("traderlab/hangar.css"))
    # Keep the hosted journal sync code, replacing only the presentation of session scores.
    journal = read("traderlab/journal.js")
    if "function progressHTML()" not in journal:
        start, end = "  function briefHTML()", "  function renderBrief()"
        journal = replace(journal, section(journal,start,end),
                          section(source("traderlab/journal.js"),"  function progressHTML()",end))
    # The existing scorecard already has the unsynced run. Coach it immediately.
    marker = "// QuantLab coach start"
    end_marker = "// QuantLab coach end"
    if marker in journal:
        journal = replace(journal, section(journal, marker, end_marker), marker+"\n"+coach)
    else:
        journal += "\n"+marker+"\n"+coach+end_marker+"\n"
    if "quantCoach.panel(current" not in journal:
        heading = '<article class="result-block" data-journal-results>'
        journal = replace(journal, heading, heading + "'+quantCoach.panel(current,quantCoach.records(previous,desk))+'")
    if "const recordings=new WeakMap" not in journal:
        journal = replace(journal,"  function valid(run)",module("cloud-journal.js")+"  function valid(run)")
        journal = replace(journal,"body:JSON.stringify(run)","body:JSON.stringify({...run,replay:recordings.get(run)})")
        journal = replace(journal,"      storeRecord(run,true);","      capture(run);storeRecord(run,true);")
        journal = replace(journal,"goalChangedHere=true;","goalChangedHere=true;savePreferences();")
        journal = replace(journal,"connected=true;","connected=true;void restorePreferences(key);")
        journal = replace(journal,"html,finish,handle,sync};","html,finish,handle,sync,restoreRecording};")
    else:
        journal = replace(journal,section(journal,"  const recordings=new WeakMap","  function valid(run)"),module("cloud-journal.js"))
    if "async function sendPending()" in journal:
        first = "// Keep recordings separate" if "// Keep recordings separate" in journal else "async function sendPending()"
        journal = replace(journal,section(journal,first,"function sync()"),module("replay-queue.js")+"\n  ")
        journal = journal.replace("capture(run);storeRecord(run,true);","capture(run);queueRecording(run);storeRecord(run,true);")
        journal = journal.replace('fetch("/api/journal",{headers:', 'fetch("/api/journal",{signal:AbortSignal.timeout(15000),headers:')
    put("traderlab/journal.js", journal)


def learning_api(body):
    """Upgrade the authenticated account routes without altering the Google session layer."""
    code = body.decode()
    query = "SELECT p.risk FROM accounts a"
    if query in code:
        code = replace(code, query, "SELECT p.risk,a.experience,a.goal FROM accounts a")
        code = replace(code, "registered:!!record,scope,profile:",
                       "registered:!!record,scope,learning:record ? {experience:record.experience,goal:record.goal} : null,profile:")
        code = replace(code, "accountState({risk:b.risk},scope)", "accountState(await accountFor(db,user),scope)")
    start = "  // Called only after the Google session"
    if start not in code:
        start = "if(registration){"
    end = 'if(route==="/account"){'
    handler = Path(__file__).with_name("learning.js").read_text(encoding="utf-8")
    old = section(code, start, end)
    if "INSERT INTO accounts" not in old or len(old)>2000:
        raise ValueError("Unrecognised registration handler")
    return replace(code, old, handler).encode()


def workspace_api(body):
    code = body.decode()
    marker = "// QuantLab workspace routes"
    helpers = Path(__file__).with_name("storage.js").read_text()
    if marker in code:
        return (code.split(marker)[0] + marker + "\n" + helpers).encode()
    get = 'if(route==="/forward"){'
    code = replace(code, get, '''if(route==="/workspace" || route==="/recording"){
      if(!expectedScope) fail(409,"Account scope required.");
      if(route==="/workspace") return workspaceItem(db,user,url,expectedScope);
      return readRecording(db,user,url,expectedScope);
    }
    ''' + get)
    code = replace(code, 'const raw=await readTextLimited(req,8192);', '''const kind=url.searchParams.get("kind");
    const limit=route==="/workspace" ? (kind==="session"?12500000:kind==="news"?48000:8192) : route==="/journal"?950000:8192;
    const raw=await readTextLimited(req,limit);''')
    start = "  // Called only after the Google session"
    code = replace(code, start, '  if(route==="/workspace") return workspaceItem(db,user,url,scope,b,ts);\n'+start)
    code = replace(code, 'SELECT entry FROM journal\n', 'SELECT entry,replay IS NOT NULL AS recorded FROM journal\n')
    code = replace(code, 'desk,runs:results.map(r=>JSON.parse(r.entry))',
                   'desk,runs:results.map(r=>({...JSON.parse(r.entry),recorded:!!r.recorded}))')
    code = replace(code, 'INSERT INTO journal(owner,id,finished_at,entry,received_at) SELECT ?,?,?,?,?',
                   'INSERT INTO journal(owner,id,finished_at,entry,received_at,replay) SELECT ?,?,?,?,?,?')
    code = replace(code, 'UPDATE SET entry=excluded.entry,finished_at=excluded.finished_at',
                   'UPDATE SET entry=excluded.entry,finished_at=excluded.finished_at,replay=COALESCE(excluded.replay,CASE WHEN journal.entry=excluded.entry THEN journal.replay END)')
    code = replace(code, 'JSON.stringify(entry),ts,user,b.id,user,ts.slice(0,10)',
                   'JSON.stringify(entry),ts,validRecording(b.replay,entry)?JSON.stringify(b.replay):null,user,b.id,user,ts.slice(0,10)')
    anchor = 'if (!saved.meta.changes) fail(429,"Daily journal limit reached.");'
    code = replace(code, anchor, anchor+'''
    if(b.replay) await db.prepare("UPDATE journal SET replay=NULL WHERE owner=? AND id IN (SELECT id FROM journal WHERE owner=? AND replay IS NOT NULL AND json_extract(entry,'$.desk')=? ORDER BY finished_at DESC,id DESC LIMIT -1 OFFSET 100)").bind(user,user,b.desk).run();''')
    return (code+"\n"+marker+"\n"+helpers).encode()


def historical_dashboard(code):
    """Remove the hosted trial while retaining both historical windows in risk-results."""
    if "function forwardTable(" in code:
        code = replace(code, section(code, "function forwardTable(", "function riskSetupGuide("), "")
    code = code.replace('if (route==="backtests") forwardPanel();', '')
    code = code.replace(' Newly observed returns appear in the prospective test below.', '')
    code = code.replace('research variants tracked alongside them', 'research variants')
    panel = """'<section class="card prospective">"""
    if panel in code:
        code = replace(code, section(code, panel, "'<section class=\"default-study"), "")
    if 'const forward = "python risk_bot.py forward' in code:
        code = replace(code, section(code, 'const folder = "paper-"', 'return `<section class="card setup-guide"'), "")
        code = replace(code, section(code, "<h3>3. Start your local paper account", "</section>`;"), "")
        code = code.replace("Start with a local $50,000 simulation. Connecting an Alpaca paper account is optional.",
                            "Check the historical results locally with $50,000 starting capital.")
        code = code.replace('Use the <code>\'+p.id+\'</code> commands', 'Use the commands')
    if re.search(r"forwardPanel|forwardTable|/api/forward|forward-account-results|risk_bot.py forward", code):
        raise ValueError("Unrecognised trial dashboard")
    return code


def retire_trial(body):
    """Migrate legacy hosted workers without changing the database or weekly challenges."""
    code = body.decode()
    for first, following in [
        ("const forwardSeed=", "// The build prepends the shared Weekly"),
        ("const forwardCohort =", "async function alias(id)"),
        ('if(url.pathname==="/api/forward/refresh")', 'const user=req.headers.get("oai-authenticated-user-id")'),
        ('if(route==="/forward"){', 'if(route==="/weekly")'),
        ("// Google paper publisher", "// QuantLab workspace routes"),
    ]:
        if first in code:
            code = replace(code, section(code, first, following), "")
    if re.search(r"forward_trials|forward_deliveries|ForwardModel|startForwardPublisher|/api/forward", code):
        raise ValueError("Unrecognised trial worker")
    return code.encode()


def build(worker, target, preview_only=False, assets_only=False):
    line, body = worker.read_bytes().split(b"\n", 1)
    prefix = b"const assets="
    if not line.startswith(prefix) or not line.rstrip().endswith(b";"):
        raise ValueError("Unexpected worker format")
    assets = json.loads(line.rstrip()[len(prefix):-1])
    merge(assets)
    if assets_only:
        if preview_only or b"// QuantLab workspace routes" not in body:
            raise ValueError("Asset refresh requires the existing workspace API")
    elif preview_only:
        if b"SELECT p.risk,a.experience" in body:
            raise ValueError("Preview mode requires the original account API")
        assets["/index.html"][1] = assets["/index.html"][1].replace(
            "Your risk profile and optional learning preferences are saved to your account. Clear your answers in My account.",
            "Your risk profile is saved to your account. Learning questions only update the preview.")
    else:
        body = workspace_api(learning_api(body))
    if not preview_only and b"async function workspaceItem(" in body:
        body = workspace_api(body)
        code = body.decode()
        if 'Daily journal limit reached.' in code and 'recorded:validRecording(b.replay,entry)' not in code:
            start = code.index('Daily journal limit reached.')
            finish = code.index('return outcome({ok:true});',start)
            code = code[:finish]+'return outcome({ok:true,recorded:validRecording(b.replay,entry)});'+code[finish+len('return outcome({ok:true});'):]
        body = code.encode()
    if not preview_only and b"async function workspaceItem(" in body:
        code=body.decode()
        anchor='if(route==="/weekly")'
        if "// Market data only." in code:
            code=replace(code,section(code,"// Market data only.",anchor),"")
        market=Path(__file__).with_name("market-api.js").read_text()
        body=replace(code,anchor,market+"    "+anchor).encode()
    body = retire_trial(body)
    with target.open("xb") as output:
        output.write(prefix + json.dumps(assets, separators=(",", ":")).encode() + b";\n" + body)


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(sys.argv[2]), "--preview-only" in sys.argv[3:],
          "--assets-only" in sys.argv[3:])

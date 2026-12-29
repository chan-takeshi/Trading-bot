"""Build a staged Google-host worker using the public Pages UI and existing account services."""
import json
from pathlib import Path
import sys

DOCS = Path(__file__).resolve().parents[1] / "docs"
GUEST = "https://chan-takeshi.github.io/Trading-bot/"


def replace(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Unexpected template for {old[:55]!r}")
    return text.replace(old, new)


def section(text, start, end):
    first = text.index(start)
    return text[first:text.index(end, first)]


def merge(assets):
    def read(key):
        return assets["/" + key][1].replace("\r\n", "\n")

    def put(key, data):
        kind = {".css": "text/css", ".js": "application/javascript", ".html": "text/html", ".svg": "image/svg+xml"}
        assets["/" + key] = [kind[Path(key).suffix], data]

    def source(name):
        return (DOCS / name).read_text(encoding="utf-8")

    old = read("index.html")
    if "signout-with-google" not in old or "Google" not in read("account.js"):
        raise ValueError("Expected the Google-hosted application")
    shell = '<div class="shell" hidden>'
    notice = '<aside id="storage-notice"'
    html = source("index.html")
    html = replace(html, section(html, "<!-- Hosted workspace -->", notice), section(old, shell, notice))
    html = html.replace("https://quanthangar.duckdns.org/#", "#").replace("SKHY-trading-bot", "Trading-bot")
    html = html.replace("<span>Workspace</span>", "<span>Dashboard</span>").replace("<span>QuantDesk</span>", "<span>Dashboard</span>")
    html = replace(html, "Progress saved on this device", "How your data is saved")
    if "Your risk profile" not in old[old.index(notice):]:
        html = replace(html, section(html, "<details><summary>Storage details", "</details>"),
                   section(old[old.index(notice):], "<details>", "</details>").replace("See storage details", "Storage details").replace("<p>", "<p>Your risk profile is saved to your account. Simulator saves and preferences stay in this browser. ",1))
    else:
        begin = "<details><summary>Storage details"
        html = replace(html, section(html, begin, "</details>"), section(old, begin, "</details>"))
    html = replace(html, '<script src="comparison.js?v=quant28" defer></script>',
                   '<script src="account.js?v=coach1" defer></script>\n  <script src="public-study.js?v=qh28" defer></script>')
    html = html.replace("mobile.css?v=quant28", "landing-mobile.css?v=qh28")
    html = html.replace("mobile.js?v=quant28", "landing-mobile.js?v=qh28")
    html = html.replace("guided-path.js?v=flow1", "landing-path.js?v=flow1")
    html = html.replace("guided-path.css?v=flow1", "landing-path.css?v=flow1")
    html = html.replace("experience.css?v=method1", "landing-experience.css?v=method1")
    html = html.replace("style.css?v=quant28", "landing-base.css?v=qh28")
    html = html.replace("v=quant28", "v=qh28")
    # Isolate the public tour on the public origin. Never expose account-only assets.
    landing, workspace = html.split(shell, 1)
    # Only the QuantLab tour has a public destination. Dashboard links stay on this origin.
    landing = landing.replace('href="#simulator"', 'data-demo="simulator" href="'+GUEST+'#simulator"')
    html = landing + shell + workspace
    html = replace(html, '<a data-account-link class="mast-enter"', '<a data-login href="#signin">Sign in</a><a data-account-link class="mast-enter"')
    html = html.replace('data-src="traderlab/index.html"', 'data-src="traderlab/index.html?v=desks1"')
    html = html.replace("traderlab/index.html?v=desks1", "traderlab/index.html?v=candles1")
    html = html.replace("Your risk profile is saved to your account.", "Your risk profile and optional learning preferences are saved to your account. Clear your answers in My account.")
    html = html.replace("app.js?v=signin1", "app.js?v=coach1").replace("floor.css?v=join1", "floor.css?v=coach1")
    html = html.replace("traderlab/index.html?v=candles1", "traderlab/index.html?v=coach1")
    for version in ("coach1", "focus1"):
        html = html.replace("traderlab/index.html?v="+version, "traderlab/index.html?v=replay1")
    put("mark.svg", source("mark.svg"))
    put("index.html", html)
    put("floor.css", source("floor.css"))
    put("method.js", source("method.js"))
    for asset in ("company-data.js", "company.js", "company.css"):
        put(asset, source(asset))
    for name in ["mobile.css", "mobile.js", "guided-path.js", "guided-path.css", "experience.css", "style.css"]:
        dest = name.replace("guided-path", "path").replace("style.css", "base.css")
        put("landing-"+dest, source(name))
    put("public-study.js", source("comparison.js").replace("const comparison =", "const publicStudy ="))
    put("research.js", source("research.js").replace("comparison.", "publicStudy."))
    put("hangar.css", source("hangar.css") + """
.site-mast [data-login][hidden]{display:none}
@media(max-width:760px){.site-mast .site-navigation [data-login]{display:none}}
@media(min-width:761px) and (max-width:1020px){.site-mast .site-navigation a[href="#faq"]{display:none}.site-mast .site-navigation{gap:10px}.site-mast .site-navigation a{font-size:13px}}
""")
    app = read("app.js")
    if '"home", "research"' not in app:
        app = replace(app, '"home", "method"', '"home", "research", "method"')
        app = replace(app, '.method-section,.results-section', '.qh-study,.method-section,.results-section')
    if "const splitBox = allocationImage." in app and "if (!allocationImage)" not in app:
        app = replace(app, "const splitBox = allocationImage.", "if (!allocationImage) return;\n  const splitBox = allocationImage.")
    if "companyResearch.mount" not in app:
        draw = "workspaceDashboard.draw(route,ticker,account.profile.risk);"
        app = replace(app, draw, draw + '\n      if (route === "watchlist" && ticker) companyResearch.mount(main,ticker);')
    if "/instrument-chart.js" in assets:
        chart = read("instrument-chart.js").replace(" \ufffd ", " · ")
        put("instrument-chart.js", chart.replace('"#ff823d"', '"var(--orange, #ff823d)"'))
    if "deskAccount.personaliseDashboard" not in app:
        draw = "workspaceDashboard.draw(route,ticker,account.profile.risk);"
        app = replace(app, draw, draw + '\n      if (route === "overview") deskAccount.personaliseDashboard(main,account.learning);')
        start_lab = 'if (!labFrame.hasAttribute("src")) labFrame.src = labFrame.dataset.src;'
        app = replace(app, start_lab, start_lab + '\n      deskAccount.personaliseLab(labFrame,account.learning);')
        app = replace(app, "state.profile?.risk ?? null]", "state.profile?.risk ?? null,state.learning?.experience,state.learning?.goal]")
    coach = Path(__file__).with_name("coach.js").read_text(encoding="utf-8")
    performance = Path(__file__).with_name("performance.js").read_text(encoding="utf-8")
    put("performance.js", '"use strict";\n' + coach + performance)
    if "deskPerformance.show(desk,result.runs,account.learning)" not in app:
        app = replace(app, "deskPerformance.show(desk,result.runs);",
                      "deskPerformance.show(desk,result.runs,account.learning);")
    app = app.replace('loadScript("performance.js")', 'loadScript("performance.js?v=coach1")')
    put("app.js", app)
    account = read("account.js")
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
    document.querySelectorAll('[data-demo="simulator"]').forEach(link => {
      link.href=(state.authenticated && state.registered ? "" : "GUEST_ORIGIN")+"#simulator";
      if (link.matches(".hero-lab")) link.querySelector("span").textContent=state.registered?"Open QuantLab":"Try QuantLab";
    });
    """.strip().replace("GUEST_ORIGIN", GUEST)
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
    put("account.js", account.replace("Open QuantDesk", "Open dashboard"))
    lab = read("traderlab/index.html")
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
                      section(template, '<script src="../company-data.js', '<script src="../feedback.js'))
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
                               section(source("traderlab/terminal.js"), start, end))
        put("traderlab/terminal.js", terminal)
    lab = lab.replace('src="journal.js"', 'src="journal.js?v=coach1"')
    put("traderlab/replay.js", source("traderlab/replay.js"))
    lab = lab.replace('src="replay.js"', 'src="replay.js?v=replay1"')
    lab = lab.replace("../floor.css?v=coach1", "../floor.css?v=replay1")
    put("traderlab/index.html", lab)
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


def build(worker, target, preview_only=False):
    line, body = worker.read_bytes().split(b"\n", 1)
    prefix = b"const assets="
    if not line.startswith(prefix) or not line.rstrip().endswith(b";"):
        raise ValueError("Unexpected worker format")
    assets = json.loads(line.rstrip()[len(prefix):-1])
    merge(assets)
    if preview_only:
        if b"SELECT p.risk,a.experience" in body:
            raise ValueError("Preview mode requires the original account API")
        assets["/index.html"][1] = assets["/index.html"][1].replace(
            "Your risk profile and optional learning preferences are saved to your account. Clear your answers in My account.",
            "Your risk profile is saved to your account. Learning questions only update the preview.")
    else:
        body = learning_api(body)
    with target.open("xb") as output:
        output.write(prefix + json.dumps(assets, separators=(",", ":")).encode() + b";\n" + body)


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(sys.argv[2]), "--preview-only" in sys.argv[3:])

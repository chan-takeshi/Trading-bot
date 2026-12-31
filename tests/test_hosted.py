"""A synthetic existing Google bundle. Contains no production API or account data."""
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from unittest import TestCase

from deploy import hosted


def fixture():
    account = """// Google data-demo standalone,validRoute,personaliseDashboard
function validRoute(route){return /^(overview|strategy|backtests)$/.test(route)}
function links(state){
    document.querySelectorAll("[data-account-link]");
}
  function signup(){}
  function accountPage(state){
    learningSettings(state);
  }
"""
    app = hosted.source("app.js") + """
async function secure(next){
    if(false) {
    } else if (next.startsWith("performance/")) {
    }
}

// companyResearch.mount deskAccount.personaliseDashboard let newsAccount
// personalJournal.enter( accountSummary.mount
"""
    shell = '<div class="shell" hidden><a href="#backtests" data-route="backtests">Backtests</a><button id="signout-with-google"></button></div><aside id="storage-notice">'
    terminal = """function updateUI(){$('eventLog').innerHTML=s.log.slice(0,65).join('');}
function draw(){deskCandles.render();}
function v2Save(){}
function v2Export(){}
"""
    lab = Path(hosted.__file__).with_name("traderlab.html").read_text()
    texts = {"index.html": shell, "app.js": app, "account.js": account, "instrument-news.js": "",
             "traderlab/index.html": lab, "traderlab/terminal.js": terminal,
             "traderlab/journal.js": hosted.source("traderlab/journal.js")}
    texts["dashboard.js"] = """function forwardTable(cohort) {
  const ids = ["low","medium","high"];
  return ids.map(id=>{
    const p = cohort.profiles[id];
    return [p.sessions ? pc(p.roi) : 'Pending',p.sessions ? pc(p.drawdown) : '—'];
  });
}
function forwardPanel() {}
"""
    return {"/"+k: ["text/plain", v] for k, v in texts.items()}


class HostedTest(TestCase):
    def test_google_publisher_preserves_http_validation_and_is_repeatable(self):
        prefix = b"""function prices(){return Object.freeze({fetchBars,completedThrough,fromVendorResponses});}
async function refreshForward(req, env, url, now = new Date()) {
  if (!allowed(req)) return rejected();
  const db = env.DB.withSession?.("first-primary") ?? env.DB;
"""
        core = b"""  const epoch = Math.floor(now.getTime()/1000);
  return ForwardModel.advance(await ForwardPrices.fetchBars(db,epoch));
}
"""
        suffix = b"// QuantLab workspace routes\nexport default {};\n"
        original = prefix + core + suffix
        built = hosted.google_forward(original)
        self.assertTrue(built.startswith(prefix.replace(b"fromVendorResponses}",b"fromVendorResponses,expectedDates}") + b"  return updatePaperTrial(db, now);\n}\n"))
        self.assertTrue(built.endswith(suffix))
        self.assertEqual(built.count(core), 1)
        self.assertEqual(hosted.google_forward(built), built)
        subprocess.run(["node", "--input-type=module", "--check"], input=built, check=True)
        for wrong in [original.replace(b"db,epoch", b"req,epoch"), original.replace(b"epoch =", b"timestamp =")]:
            with self.assertRaises(ValueError):
                hosted.google_forward(wrong)

    def test_staged_refresh_preserves_routes_and_account_shell(self):
        with TemporaryDirectory() as tmp:
            old, new = (Path(tmp)/n for n in ("old.mjs", "new.mjs"))
            api = b'// QuantLab workspace routes\nexport default {};\n'
            old.write_bytes(b"const assets="+json.dumps(fixture()).encode()+b";\n"+api)
            hosted.build(old, new, assets_only=True)
            header, backend = new.read_bytes().split(b"\n", 1)
            self.assertEqual(backend, api)
            assets = json.loads(header[len(b"const assets="):-1])
            home = assets["/index.html"][1]
            for value in ("signout-with-google", 'href="#signin"', "memory-reading", 'href="/tour/index.html"',
                          "public-study.js", "research.js", "company-data.js?v=notes4"):
                self.assertIn(value, home)
            self.assertEqual(home.count("data-forward"),1)
            self.assertIn('next === "forward"',assets["/app.js"][1])
            self.assertIn("forward.js?v=tracking2",assets["/app.js"][1])
            self.assertIn("overview|forward|strategy",assets["/account.js"][1])
            self.assertIn("/api/forward",assets["/forward.js"][1])
            self.assertNotIn("terminal.js", assets["/tour/index.html"][1])
            self.assertIn("renderEventLog()", assets["/traderlab/terminal.js"][1])
            self.assertIn("terminal.js?v=resume1", assets["/traderlab/index.html"][1])
            self.assertIn("candles.js?v=holdings1", assets["/traderlab/index.html"][1])
            self.assertIn("const resume=file.resume", assets["/traderlab/terminal.js"][1])
            self.assertIn("Saved headlines", assets["/instrument-news.js"][1])
            self.assertIn("syncedFeed", assets["/instrument-news.js"][1])
            self.assertNotIn("localStorage", assets["/instrument-news.js"][1])
            for name, (_, script) in assets.items():
                if name.endswith(".js"):
                    subprocess.run(["node", "--check"], input=script, text=True, check=True)
            hosted.merge(assets)
            self.assertEqual(assets["/index.html"][1], home)
            table = assets["/dashboard.js"][1]
            self.assertEqual(table.count("function timelyCount("),1)
            self.assertIn("Insufficient data",table)
            self.assertNotIn("p.sessions ? pc",table)
            self.assertEqual(assets["/traderlab/terminal.js"][1].count("function renderEventLog("), 1)

    def test_incompatible_shell_rejected(self):
        with self.assertRaises(ValueError):
            hosted.landing_html("<aside></aside>")

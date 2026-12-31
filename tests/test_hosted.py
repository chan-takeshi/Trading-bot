"""A synthetic existing Google bundle. Contains no production API or account data."""
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from unittest import TestCase

from deploy import hosted


def fixture():
    account = """// Google data-demo standalone,validRoute,personaliseDashboard
function validRoute(route){return /^(overview|forward|strategy|backtests)$/.test(route)}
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
    } else if (next === "forward") {
      await loadScript("forward.js?v=tracking2");
    } else if (next.startsWith("performance/")) {
    }
}

// companyResearch.mount deskAccount.personaliseDashboard let newsAccount
// personalJournal.enter( accountSummary.mount
"""
    shell = '<div class="shell" hidden><a href="#forward" data-forward>Forward test</a> <a href="#backtests" data-route="backtests">Backtests</a><button id="signout-with-google"></button></div><aside id="storage-notice">'
    terminal = """function updateUI(){$('eventLog').innerHTML=s.log.slice(0,65).join('');}
function draw(){deskCandles.render();}
function v2Save(){}
function v2Export(){}
"""
    lab = Path(hosted.__file__).with_name("traderlab.html").read_text()
    texts = {"index.html": shell, "app.js": app, "account.js": account, "instrument-news.js": "",
             "traderlab/index.html": lab, "traderlab/terminal.js": terminal,
             "traderlab/journal.js": hosted.source("traderlab/journal.js")}
    texts["forward.js"] = "obsolete"
    texts["dashboard.js"] = """function forwardTable(cohort) {}
function forwardPanel() { fetch('/api/forward'); }
function riskSetupGuide(p) {}
function draw(route) {
    if (route==="backtests") forwardPanel();
    return compareBots()+'<section class="card prospective">Test</section>'+
    '<section class="default-study">History</section>';
}
"""
    return {"/"+k: ["text/plain", v] for k, v in texts.items()}


class HostedTest(TestCase):
    def test_retire_publisher_preserves_weekly(self):
        body = b"""const forwardSeed=[];
// The build prepends the shared Weekly model
const forwardCohort = "old";
async function alias(id){}
if(route==="/forward"){return forwardSummary(db);}
if(route==="/weekly") weeklyView();
// Google paper publisher
export function startForwardPublisher(db){}
// QuantLab workspace routes
"""
        clean = hosted.retire_trial(body)
        self.assertNotIn(b"forward",clean.lower())
        self.assertIn(b"weeklyView()",clean)
        self.assertEqual(hosted.retire_trial(clean),clean)
        with self.assertRaises(ValueError):
            hosted.retire_trial(b"unknown forward_trials")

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
            self.assertNotIn("data-forward",home)
            self.assertIn('href="#backtests"',home)
            self.assertNotIn("forward",assets["/app.js"][1])
            self.assertIn("overview|strategy|backtests",assets["/account.js"][1])
            self.assertNotIn("/forward.js",assets)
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
            self.assertNotIn("forward",table.lower())
            self.assertIn("compareBots()",table)
            self.assertIn("default-study",table)
            self.assertEqual(assets["/traderlab/terminal.js"][1].count("function renderEventLog("), 1)

    def test_incompatible_shell_rejected(self):
        with self.assertRaises(ValueError):
            hosted.landing_html("<aside></aside>")

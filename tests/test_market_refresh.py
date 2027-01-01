import unittest
from datetime import datetime
from deploy.market_refresh import ET, bars, filing


class MarketTest(unittest.TestCase):
    def test_completed_only(self):
        now=datetime(2026,12,31,16,tzinfo=ET)
        times=[int(now.replace(day=d,hour=h).timestamp()) for d,h in [(29,10),(30,10),(30,16),(31,10)]]
        quote=dict(open=[1]*4,high=[2]*4,low=[1]*4,close=[2]*4,volume=[4]*4)
        data={"chart":{"result":[dict(meta=dict(symbol="SPY",currency="USD",dataGranularity="1m"),timestamp=times,indicators={"quote":[quote]})]}}
        self.assertEqual(len(bars(data,"SPY",True,now)),2)
        self.assertEqual(len(bars(data,"SPY",True,now.replace(hour=18))),3)
        with self.assertRaises(ValueError):
            bars(data,"QQQ",True,now)
        quote["high"][1]=0
        with self.assertRaises(ValueError):
            bars(data,"SPY",True,now)

    def test_quarter_uses_matching_duration_and_accession(self):
        entry=dict(form="10-Q",accn="0000320193-26-000026",filed="2026-10-28")
        rows=[dict(entry,start="2026-01-01",end="2026-09-30",val=400),
              dict(entry,start="2026-07-01",end="2026-09-30",val=120),
              dict(entry,start="2025-07-01",end="2025-09-30",val=100)]
        data={"cik":320193,"facts":{"us-gaap":{"NetIncomeLoss":{"units":{"USD":rows}}}}}
        report=filing(data,320193,"2026-12-31")
        self.assertEqual(report["net"],[100,120])
        self.assertIsNone(report["sales"])
        with self.assertRaises(ValueError):
            filing(data,1,"2026-12-31")

    def test_financials_restatements_and_units(self):
        from deploy.market_refresh import annual_history
        row=dict(form="10-K",filed="2025-02-01",start="2024-01-01",end="2024-12-31",val=6)
        rows=[row,dict(row,filed="2026-02-01",val=5),dict(row,start="2024-10-01",val=2)]
        data={"facts":{"us-gaap":{"EarningsPerShareDiluted":{"units":{"USD/shares":rows}}}}}
        self.assertEqual(annual_history(data,"2026-01-01")[0]["eps"],6)
        self.assertEqual(annual_history(data,"2026-03-01"),[{"end":"2024-12-31","eps":5}])

    def test_estimate_excludes_unrelated_and_already_reported_events(self):
        from deploy.market_refresh import results_calendar
        events=dict(form=["8-K"]*3,items=["2.02,9.01","5.02","2.02"],
                    filingDate=["2026-01-29","2026-12-22","2027-01-25"])
        self.assertEqual(results_calendar(events,"2027-01-01"),
                         dict(last="2026-01-29",start="2027-01-21",finish="2027-02-04"))
        self.assertEqual(results_calendar(events,"2027-01-26"),dict(last="2027-01-25"))

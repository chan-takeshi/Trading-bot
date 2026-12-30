"use strict";
const companyResearch = (() => {
  const fmt = (n, digits=1) => n.toLocaleString("en-US", {
    minimumFractionDigits:digits, maximumFractionDigits:digits
  });
  const signed = n => (n>0?"+":"")+fmt(n)+"%";
  const change = ([prior,latest]) => signed(100*(latest/prior-1));
  const date = iso => new Date(iso+"T00:00:00Z").toLocaleDateString("en-GB", {
    day:"numeric",month:"short",year:"numeric",timeZone:"UTC"
  });
  const text = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const stat = (label,value) => '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  const section = (label,body) => '<details><summary>'+label+'</summary><div class="cr-body">'+body+'</div></details>';
  const note = (label,body) => '<h3>'+text(label)+'</h3><p>'+text(body)+'</p>';
  const source = ([name,href]) => '<a href="'+text(href)+'" target="_blank" rel="noopener noreferrer">'+text(name)+' ↗</a>';

  const context = {
    AAPL: ["What a change in sales mix can do",
      "In the quarter ended 26 September 2026, services generated 27.6% of sales but 43.7% of gross profit. Product gross margin was 37.2%, against 76.0% for services. Moving two percentage points of sales from products to services at unchanged margins and revenue would add about $887 million in quarterly gross profit. That calculation holds device demand and costs constant.",
      "A larger services business could support earnings even if upgrades slow. Compare that benefit with any fall in device volumes or increase in operating expenses."],
    MSFT: ["What drove the increase in sales?",
      "Azure added $10.78 billion of the $14.61 billion increase in quarterly revenue. That is roughly 74% of the increase, not 74% of Microsoft’s sales. Windows OEM and devices fell by $1 billion, partly offsetting the cloud gains.",
      "If new capacity fills quickly, more customers share the cost of each server. Test that case against cash spending on equipment and the depreciation recorded after new sites open."],
    JNJ: ["Why did earnings and sales move apart?",
      "Innovative Medicine added $1.19 billion and MedTech added $212 million in quarterly sales. Yet reported net income fell from $5.15 billion to $210 million. The revenue split alone cannot explain the earnings change. Reconcile the income statement and expense notes before treating this quarter as typical.",
      "Separate pricing from prescription volume and compare device demand with procedure volumes. Check whether the costs depressing earnings are recurring before selecting an earnings multiple."]
  };

  function financials(t,x) {
    const r=x.report;
    const rows=[...r.items,["Total revenue",...r.sales],["Net income",...r.net]];
    const table=rows.map(([label,a,b])=>'<tr><th scope="row">'+text(label)+'</th><td>'+fmt(a,0)+'</td><td>'+fmt(b,0)+'</td><td>'+change([a,b])+'</td></tr>').join("");
    const [heading,analysis,upside]=context[t];
    return section("Earnings and revenue breakdown",
      '<p>'+ (r.form==="10-K"?"Years":"Quarters")+' ended '+date(r.prior)+' and '+date(r.end)+'. USD millions, compared with the same period a year earlier.</p>'+
      '<table><thead><tr><th scope="col">Business</th><th scope="col">Prior</th><th scope="col">Latest</th><th scope="col">YoY</th></tr></thead><tbody>'+table+'</tbody></table>'+
      note(heading,analysis)+note("What would support the case",upside))+
      section("Industry and competitive position",note(x.sector,x.sectorView)+note("Company position",x.advantage))+
      section("Test a valuation",
        '<p>PitchDesk snapshot · '+date(x.asof)+' · $'+fmt(x.spot,2)+' per share · $'+fmt(x.eps,2)+' trailing earnings per share. The starting multiple is rounded to one decimal.</p>'+
        '<div class="cr-inputs"><label>EPS growth <output></output><input type="range" min="-40" max="60" step="1" value="0"></label>'+
        '<label>Exit P/E <output></output><input type="range" min="5" max="70" step="0.1" value="'+(x.spot/x.eps).toFixed(1)+'"></label></div>'+
        '<p class="cr-scenario" role="status"></p><p>Illustrative one-year value = trailing EPS × (1 + growth) × exit P/E. This excludes dividends and trading costs. The inputs are assumptions, not a price forecast.</p>');
  }

  function priceHistory(x,t){
    const h=x.history;
    return section(t==="SPY"?"Price performance":"Price performance vs SPY",
      '<p>Archived closes · '+date(h.from)+' – '+date(h.end)+'</p><dl class="cr-stats">'+
      stat(text(x.name),signed(h.gain))+(t==="SPY"?"":stat("SPY",signed(h.benchmark)))+stat("Max drawdown",signed(h.dd))+
      '</dl><p>Drawdown measures the largest fall from a previous closing high in this window. Distributions and trading costs are excluded.</p>');
  }

  function mount(main,ticker) {
    const t=(ticker||"").toUpperCase();
    if(!Object.hasOwn(companyCoverage,t)||main.querySelector(".cr-report"))return;
    const x=companyCoverage[t],r=x.report;
    const element=document.createElement("section");
    element.className="cr-report";
    element.setAttribute("aria-labelledby","cr-title");
    const links=[[x.name+" · Stock Analysis",x.source]];
    if(r)links.unshift([r.form+" filed "+date(r.filed)+" · SEC",r.link],...x.links);
    element.innerHTML='<header><span>QuantHangar research note</span><span>'+text(x.kind?x.kind+" · "+x.sector:x.sector)+'</span></header>'+
      '<h2 id="cr-title">'+text(x.title)+'</h2>'+
      '<p class="cr-date">Archived close $'+fmt(x.history.close,2)+' · '+date(x.history.end)+
      (r?' · '+text(r.form)+' filed '+date(r.filed):'')+'</p><p>'+text(x.idea)+'</p>'+
      (r?'<p class="cr-date">PitchDesk research · '+(r.form==="10-K"?"Year":"Quarter")+' ended '+date(r.end)+' · Year-on-year comparison</p>'+
       '<dl class="cr-stats">'+stat("Revenue",change(r.sales))+stat("Net income",change(r.net))+stat("Net margin",fmt(100*r.net[1]/r.sales[1])+"%")+'</dl>'+financials(t,x):"")+
      section("Catalysts and risks",note("What to check next",x.test)+note("What could go wrong",x.risk))+
      priceHistory(x,t)+section("Sources and scope",'<div class="cr-sources">'+links.map(source).join("")+
      '</div><p>'+(r?"Adapted from the December 2026 PitchDesk research snapshot. Financial figures are historical.":x.kind?"QuantHangar fund research examines the underlying exposure and its risks. Fund holdings may change.":"QuantHangar research questions based on the company’s business model. No company valuation is assumed.")+
      ' Price comparisons use QuantHangar’s archived daily bars. Research does not affect the trading rules.</p>');
    const intro=main.querySelector(".profile-intro");
    if(intro)intro.after(element);
    else main.append(element);
    if(!r)return;
    const [growth,multiple]=element.querySelectorAll("input");
    function calculate(){
      const g=growth.valueAsNumber, pe=multiple.valueAsNumber;
      const value=x.eps*(1+g/100)*pe;
      growth.previousElementSibling.textContent=signed(g);
      multiple.previousElementSibling.textContent=fmt(pe)+"×";
      element.querySelector(".cr-scenario").textContent="$"+fmt(value,2)+" per share · "+signed(100*(value/x.spot-1))+" vs the snapshot";
    }
    element.addEventListener("input",calculate);
    calculate();
  }
  return {mount};
})();

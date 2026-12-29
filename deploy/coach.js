// All inputs are simulator results. Do not infer fills or costs from a P&L sign.
const quantCoach = (() => {
  const usd = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2});
  const money = n => usd.format(n);
  const count = n => Number.isSafeInteger(n) && n>=0;
  const levels = {easy:"Easy",normal:"Normal",hard:"Hard"};
  function records(rows,desk) {
    return rows.filter(r=>r && r.desk===desk && Object.hasOwn(levels,r.difficulty) &&
      count(r.version) && count(r.duration) && r.duration<=1800 &&
      typeof r.finishedAt==="string" && Number.isFinite(Date.parse(r.finishedAt)) &&
      [r.score,r.exposure,r.drawdown,r.pnl].every(Number.isFinite) && r.score>=0 && r.score<=100 &&
      r.drawdown>=0 && r.exposure>=0 && Number.isSafeInteger(r.seed) &&
      [r.trades,r.quotes,r.pnl,r.score,r.exposure,r.drawdown].some(n=>Number.isFinite(n)&&n!==0))
      .sort((a,b)=>Date.parse(b.finishedAt)-Date.parse(a.finishedAt));
  }
  function summary(rows) {
    if(!rows.length) return null;
    const buy=rows[0].desk==="buy";
    const measured=rows.filter(r=>buy?count(r.trades):count(r.quotes)&&count(r.fills)&&r.quotes>=r.fills);
    const sum=(key,list=rows)=>list.reduce((a,b)=>a+b[key],0);
    const quotes=sum("quotes",buy?[]:measured), fills=sum("fills",buy?[]:measured);
    return {total:sum("pnl"),mean:sum("score")/rows.length,wins:rows.filter(r=>r.pnl>0).length,
      worst:Math.max(...rows.map(r=>r.drawdown)),peak:Math.max(...rows.map(r=>r.exposure)),
      measured:measured.length,trades:buy&&measured.length?sum("trades",measured):null,
      quotes,fills,fillRate:quotes?100*fills/quotes:null};
  }
  function compare(r,older) {
    // Only grade changes against an earlier attempt on the identical market and clock.
    return older.find(p=>p.id!==r.id && p.desk===r.desk && p.seed===r.seed &&
      p.version===r.version && p.difficulty===r.difficulty && p.duration===r.duration &&
      Date.parse(p.finishedAt)<Date.parse(r.finishedAt));
  }
  function review(r,older,preferences) {
    const buy=r.desk==="buy",prior=compare(r,older);
    const exposure=buy?"gross exposure":"inventory";
    const amount=money(r.exposure);
    const known=count(r.quotes)&&count(r.fills)&&r.fills<=r.quotes;
    let title,evidence,exercise;
    if(!buy && known && r.fills===0){
      title=r.quotes?"Review missed quotes":"Start with a client request";
      evidence=r.quotes?"None of your "+r.quotes+" quotes resulted in a client fill.":"You submitted no client quotes.";
      exercise="Respond to one request before advancing the clock. Compare both sides with the market, then check whether the client traded.";
    } else if(buy && r.trades===0){
      title="Review your first execution";
      evidence="No portfolio trades were recorded.";
      exercise="Check available cash and order size. Submit one simulated order and verify the fill in Holdings.";
    } else if(r.goal==="Reduce peak exposure" || (prior && r.exposure>prior.exposure && r.pnl<=prior.pnl)){
      title=buy?"Test a smaller position":"Control inventory after a fill";
      evidence="Peak "+exposure+" reached "+amount+(prior?", compared with "+money(prior.exposure)+" on the previous attempt.":".");
      exercise=buy?"Halve the largest order on the same scenario. Compare peak exposure and closing P&L.":"Hedge part of your first fill before quoting again. Compare peak inventory and net P&L after fees.";
    } else if(r.goal==="Limit drawdown" || (r.goal!=="Improve closing profit" && r.drawdown>0 &&
      (r.pnl<0 || r.drawdown>Math.abs(r.pnl) || (prior && r.drawdown>prior.drawdown)))){
      title=buy?"Investigate the largest dip":"Review inventory risk";
      evidence="Your largest peak-to-trough loss was "+money(r.drawdown)+". You closed at "+money(r.pnl)+".";
      exercise=buy?"Replay the order before the largest decline at half size. Check the new drawdown and the return you gave up or gained.":"Replay the market with an earlier hedge after your first fill. Compare the new drawdown and hedging costs.";
    } else if(!buy){
      title=r.pnl<0?"Check what each fill cost":"Test your quoting spread";
      evidence=(known?r.fills+" fills from "+r.quotes+" quotes. ":"")+"Closing P&L was "+money(r.pnl)+" with peak inventory of "+amount+".";
      exercise="Change the spread on one client quote. Keep the size fixed and compare client fills, peak inventory and net P&L.";
    } else {
      title=r.pnl<0?"Review your entry":"Test the timing of one order";
      evidence="You finished at "+money(r.pnl)+(count(r.trades)?" across "+r.trades+" executed "+(r.trades===1?"trade":"trades"):"")+".";
      exercise="Replay the same scenario. Delay one entry by a single clock step and compare closing P&L and drawdown.";
    }
    const delta=prior?r.score-prior.score:0;
    const comparison=prior?"Same scenario, difficulty and duration · "+(delta>0?"+":"")+delta+" score points · P&L change "+money(r.pnl-prior.pnl):
      "No earlier attempt matches this scenario, difficulty and duration.";
    const extra=preferences?.experience==="new"?"Change one decision at a time so you can see its effect.":
      preferences?.goal==="research"?"Check the news timeline around that decision.":preferences?.goal==="strategy"?"Keep the original run as a baseline.":preferences?.experience==="regular"?"Repeat on a second seed to test consistency.":"";
    return {title,evidence,exercise,comparison,extra};
  }
  function panel(r,older,preferences) {
    const c=review(r,older,preferences);
    return `<section class="qc-panel" aria-label="Trading coach"><span class="qc-label">Trading coach / ${r.desk==="buy"?"Buy side":"Sell side"}</span>
      <h3>${c.title}</h3><p>${c.evidence}</p><div class="qc-task"><b>Next exercise</b><p>${c.exercise} ${c.extra}</p></div><small>${c.comparison}</small></section>`;
  }
  return {records,summary,compare,review,panel,levels,money,count};
})();

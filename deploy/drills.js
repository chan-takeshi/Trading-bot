// Shared by the performance screen and QuantLab. Only a rule ID, coaching mode and scenario
// metadata cross the frame boundary. Reflections stay on the journal screen.
const coachDrills=(()=>{
  const drills={
    buy:{
      size:["Split the opening order","Preview half your intended size. Check the weight before adding the rest.","Keep each holding at or below 30% of equity."],
      entry:["Delay one entry","Watch the first price move. Advance one clock step before placing your first buy.","Compare closing P&L and drawdown at the original finish time."],
      exit:["Plan a partial exit","Set an exit condition before entry. Reduce part of the holding when it occurs.","Review your exit in replay and compare drawdown."],
      cash:["Balance the portfolio","Build the portfolio in stages. Check cash and each position after every fill.","Aim for cash and each holding at or below 30% of equity."],
      dip:["Reduce the largest dip","Halve the order that preceded your largest dip. Keep other decisions consistent.","Compare drawdown and closing P&L at the original finish time."]
    },
    sell:{
      spread:["Test a tighter spread","Check the market bid and ask. Move one side closer while keeping size fixed.","Compare client fills and net P&L after fees."],
      hedge:["Hedge the first fill","After a client fill, hedge part of the inventory before your next quote.","Compare peak inventory and net P&L after hedge costs."],
      inventory:["Control the next fill","Preview gross inventory before quoting. Reduce size or hedge if it would exceed the guide.","Keep gross inventory at or below $2m."],
      response:["Answer the opening request","Inspect the first open request and submit a two-sided quote before advancing time.","Check whether it filled and review the resulting inventory."]
    }
  };
  const modes={
    correct:[4,"Correct a setback","The repeat rate rose. Pause before the decision and check the target before acting."],
    refine:[3,"Try one change","The repeat rate held steady. Change one decision and keep the rest of the run consistent."],
    baseline:[2,"Build a baseline","There are fewer than four eligible sessions. Practise the task and review the result."],
    maintain:[1,"Maintain progress","The repeat rate fell. Repeat the routine without pausing and check the target at the end."],
    confirm:[0,"Check consistency","No repeats in the latest group. Test the routine again and review the result afterwards."]
  };
  function mode({track}){
    if(!track?.size) return "baseline";
    if(!track.now) return "confirm";
    if(track.now>track.before) return "correct";
    return track.now===track.before?"refine":"maintain";
  }
  function instructions({desk,key,approach}){
    const [title,task,target]=drills[desk][key];
    const [,focus,reason]=modes[Object.hasOwn(modes,approach)?approach:"baseline"];
    return {title,task,target,focus,reason};
  }
  function recommend(desk,rows,findings,selected){
    const recent=rows.slice(0,10);
    const rank=f=>f.hits.reduce((sum,r)=>{
      const i=recent.indexOf(r);
      return sum+(i<0?0:10-i);
    },0);
    const priority=f=>modes[mode(f)][0];
    const choice=selected||findings.filter(f=>rank(f)>0)
      .sort((a,b)=>priority(b)-priority(a)||rank(b)-rank(a))[0];
    if(!choice) return null;
    const run=choice.hits[0],key=choice.drill;
    if(run.desk!==desk||!Object.hasOwn(drills[desk],key)||!Number.isSafeInteger(run.seed)||run.seed<1||run.seed>4294967295) return null;
    const plan={desk,key,approach:mode(choice),seed:run.seed,difficulty:run.difficulty,duration:run.duration,version:run.version};
    return {choice,plan,...instructions(plan)};
  }
  return {drills,recommend,instructions};
})();

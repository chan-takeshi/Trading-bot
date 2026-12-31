// The Google Node server imports startForwardPublisher from ./build/worker.mjs
// and calls it once with its DB adapter after migrations. No HTTP route or
// credentials are needed by this process-local job. The model owns the cutoff,
// trial end, input validation, missed openings and revision checks.
function nextPaperCheck(now, status, through, end) {
  const complete = ["updated","current","verified-seed","no-new-session","already-updated"].includes(status);
  const valid = typeof through==="string" && /^\d{4}-\d{2}-\d{2}$/.test(through) &&
    Number.isFinite(Date.parse(through)) && new Date(through).toISOString().slice(0,10)===through;
  if (complete && valid && through >= end) return null;
  const cutoff = new Date(now);
  cutoff.setUTCHours(22, 35, 0, 0); // Five minutes after the model's 22:30 UTC cutoff.
  if (cutoff <= now) cutoff.setUTCDate(cutoff.getUTCDate()+1);
  const daily = cutoff.getTime()-now.getTime();
  const retry=Math.min(daily,20*60_000);
  if(!complete || !valid)return retry;
  const closed=ForwardPrices.completedThrough(now);
  const target=closed<end?closed:end;
  if(through>=target)return daily;
  // An empty or partial response is only final when no trading date is due.
  const due=ForwardPrices.expectedDates(Date.parse(through)+86400000,Date.parse(target));
  return due.length ? retry : daily;
}

export function startForwardPublisher(db) {
  async function publish() {
    let status="failed", through;
    try {
      const result=await updatePaperTrial(db,new Date());
      ({status,through}=await result.json());
      console.info("Paper trial",status,through??"");
    } catch {
      console.error("Paper trial update failed. Retrying after the cooldown.");
    }
    const now=new Date();
    let delay;
    try { delay=nextPaperCheck(now,status,through,trialEnd); }
    catch { console.error("Paper trial calendar unavailable"); delay=20*60_000; }
    console.info("Paper trial next check",delay===null?"finished":new Date(now.getTime()+delay).toISOString());
    if (delay!==null) setTimeout(publish,delay).unref();
  }
  return publish();
}

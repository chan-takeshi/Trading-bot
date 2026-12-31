// The Google Node server imports startForwardPublisher from ./build/worker.mjs
// and calls it once with its DB adapter after migrations. No HTTP route or
// credentials are needed by this process-local job. The model owns the cutoff,
// trial end, input validation, missed openings and revision checks.
function nextPaperCheck(now, status, through, end) {
  if (through >= end && ["updated","current","already-updated"].includes(status)) return null;
  const cutoff = new Date(now);
  cutoff.setUTCHours(22, 35, 0, 0); // Five minutes after the model's 22:30 UTC cutoff.
  if (cutoff <= now) cutoff.setUTCDate(cutoff.getUTCDate()+1);
  const daily = cutoff.getTime()-now.getTime();
  const complete = ["updated","current","verified-seed","no-new-session","already-updated"].includes(status);
  return complete ? daily : Math.min(daily, 20*60_000);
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
    const delay=nextPaperCheck(new Date(),status,through,trialEnd);
    if (delay!==null) setTimeout(publish,delay).unref();
  }
  return publish();
}

// Market data only. This handler runs after Google account validation.
if(route==="/market"){
  if(!account.risk)return outcome({error:"Choose your risk profile first."},403);
  const ticker=url.searchParams.get("symbol");
  if(ticker!==null&&!Object.hasOwn(assets,"/history/"+ticker+".json"))return outcome({error:"Unknown instrument"},404);
  if(ticker!==null&&!/^[A-Z]{1,5}$/.test(ticker))return outcome({error:"Unknown instrument"},404);
  try{
    const {readFile}=await import("node:fs/promises");
    const file=(ticker||"quotes")+".json";
    return outcome(JSON.parse(await readFile("/var/lib/quanthangar-markets/"+file,"utf8")));
  }catch{return outcome({error:"Market refresh unavailable"},503);}
}

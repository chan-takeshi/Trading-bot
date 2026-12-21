const symbols=['GOOGL','NKE','BA','KO','PFE'];
const url='https://api.tickertick.com/feed?q='+encodeURIComponent('(or '+symbols.map(s=>'z:'+s.toLowerCase()).join(' ')+')')+'&n=80';
const interval=300000;
const archive=[
 ['NKE','17','Nike reports its second-quarter results for fiscal 2027','https://investors.nike.com/news-events/press-releases/detail/581/nike-inc-reports-fiscal-2027-second-quarter-results'],
 ['KO','17','Coca-Cola proposes moving Danish and Finnish bottling rights to Europacific Partners','https://www.coca-colacompany.com/media-center/coca-cola-europacific-partners-denmark-finland-franchise'],
 ['GOOGL','16','FTC announces $1 billion Google settlement over children’s privacy and Gemini','https://www.ftc.gov/news-events/news/press-releases/2026/12/ftc-will-require-google-pay-record-1-billion-settle-charges-it-violated-childrens-privacy-law'],
 ['BA','15','Southwest takes delivery of Boeing’s first 737-7','https://boeing.mediaroom.com/2026-12-15-Boeing-delivers-first-737-7-to-Southwest-Airlines'],
 ['PFE','15','Pfizer maintains its 2026 forecast and releases its outlook for 2027','https://www.pfizer.com/news/press-release/press-release-detail/pfizer-reaffirms-full-year-2026-guidance-and-provides-full']
].map(([ticker,day,title,url])=>({tickers:[ticker],title,url,time:Date.parse('2026-12-'+day+'T00:00:00Z'),dateOnly:true}));
function recent(items,now=Date.now()){
 const seen=new Set(),out=[];
 for(const item of [...items].sort((a,b)=>b?.time-a?.time)){
  if(!item||!Number.isFinite(item.time)||item.time>now||now-item.time>604800000||typeof item.title!=='string'||!Array.isArray(item.tickers))continue;
  const title=item.title.trim().replace(/\s+/g,' ').slice(0,280);
  const tickers=symbols.filter(s=>item.tickers.some(t=>String(t).toUpperCase()===s));
  let link;try{link=new URL(item.url)}catch{continue}
  if(link.protocol!=='https:'||link.username||link.password||!tickers.length||!title)continue;
  const key=title.toLowerCase().replace(/[^a-z0-9]/g,''),path=link.host+link.pathname;
  if(!key||seen.has(key)||seen.has(path))continue;
  seen.add(key);seen.add(path);
  out.push({title,tickers,time:item.time,url:link.href,site:link.hostname.replace(/^www\./,''),dateOnly:!!item.dateOnly});
  if(out.length===80)break;
 }
 return out;
}
function subscribe({read,write,update,request=fetch}){
 let stopped=false,active=true,timer,controller,items=[],checked=0;
 function emit(status){if(!stopped)update({items:recent(items),checked,status})}
 async function refresh(){
  if(stopped||!active||controller)return;
  clearTimeout(timer);
  const current=controller=new AbortController();
  const deadline=setTimeout(()=>current.abort(),12000);
  emit('Checking');
  try{
   const res=await request(url,{signal:current.signal,credentials:'omit',cache:'no-store'});
   if(!res.ok)throw Error();
   const data=await res.json();
   if(!Array.isArray(data.stories))throw Error();
   if(stopped||current!==controller)return;
   const incoming=recent(data.stories);
   items=recent([...incoming,...items]);checked=Date.now();
   emit(incoming.length?'Updated':'No recent results');
   write(JSON.stringify({items,checked})).catch(()=>{});
  }catch{if(current===controller)emit('Feed unavailable')}
  finally{
   clearTimeout(deadline);
   if(current===controller){controller=null;if(active&&!stopped)timer=setTimeout(refresh,interval)}
  }
 }
 read().then(raw=>{if(raw&&!checked&&!stopped){const saved=JSON.parse(raw);items=recent(saved.items);checked=Number(saved.checked)||0;emit('Saved headlines')}}).catch(()=>{}).finally(refresh);
 function pause(){clearTimeout(timer);controller?.abort();controller=null}
 return {refresh,foreground(value){active=value;if(active)refresh();else pause()},stop(){stopped=true;pause()}};
}
module.exports={subscribe,recent,archive,symbols,interval,url};

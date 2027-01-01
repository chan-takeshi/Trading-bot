// Consume a single tour choice only after the protected frame verifies the account.
window.addEventListener("load",async()=>{
  try{
    const key="qh-tour-choice",intent=JSON.parse(sessionStorage.getItem(key));
    if(!intent)return;
    sessionStorage.removeItem(key);
    const actions={buy:"#chooseBuy",sell:"#chooseSell","practice-buy":"[data-practice=buy]","practice-sell":"[data-practice=sell]",weekly:"#weekly-brief"};
    if(!Object.hasOwn(actions,intent.desk)||Date.now()-intent.at>600000||!await labAccount.verify())return;
    if(uiPage==="brief")document.querySelector(actions[intent.desk])?.click();
  }catch{}
},{once:true});

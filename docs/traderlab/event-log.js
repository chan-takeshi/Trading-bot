"use strict";
// log() replaces the array on each event. Loading a session also replaces it.
let renderedLog, renderedTarget;
function renderEventLog(){
  const target = $('eventLog');
  if (renderedLog === s.log && renderedTarget === target) return;
  target.innerHTML=s.log.slice(0,65).map(l=>`<div class="logline"><span class="muted">${formatTime(l.t)}</span> <span class="${l.type==='risk'?'negative':l.type==='success'?'positive':l.type==='news'?'warn':''}">${escapeHTML(l.msg)}</span></div>`).join('');
  renderedLog = s.log;
  renderedTarget = target;
}

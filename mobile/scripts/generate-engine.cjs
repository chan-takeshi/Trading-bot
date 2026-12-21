// Build a static, no-eval native adapter from the checked-in browser engine.
// Delimit by unique source markers, failing loudly when upstream changes.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'../../docs/traderlab');
const read = name => fs.readFileSync(path.join(root,name+'.js'),'utf8');
function section(src, start, end) {
  const a=src.indexOf(start), b=end?src.indexOf(end,a+start.length):src.length;
  if(a<0||b<a) throw Error('Engine source changed: '+start+' / '+end);
  return src.slice(a,b);
}
const t=read('terminal'), c=read('competition'), r=read('replay');
const parts=[
 section(read('scenario'),'// Stable IDs'),
 section(r,'const newTape','const replayUI'),
 section(t,'const STOCKS','function showPage'),
 section(t,'const V2_VERSION','function v2SendAlgo'),
 section(t,'const __v2OriginalSpawn','const __v2OriginalReset'),
 section(c,'const CAPITAL','function lineChart'),
 section(c,'function finishMatch','const terminalUpdate')
];
// UI functions in the original code are intentionally replaced, not executed.
const adapter=fs.readFileSync(path.join(__dirname,'adapter.js.txt'),'utf8');
const output="'use strict';\n// Generated from docs/traderlab. Do not edit.\nfunction createSession(seed=2026,difficulty='normal',saved=null) {\n"+parts.join('\n')+'\n'+adapter+'\n}\nmodule.exports={createSession};\n';
fs.writeFileSync(path.join(__dirname,'../src/engine.generated.js'),output);

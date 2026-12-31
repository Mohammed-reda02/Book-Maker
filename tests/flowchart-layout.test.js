// Run: node tests/flowchart-layout.test.js
const assert=require('assert');
const el=t=>({t,a:{},kids:[],setAttribute(k,v){this.a[k]=v},append(...n){this.kids.push(...n)},get outerHTML(){return this}});
global.document={createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
const {BMDiagramEngine}=require('../diagram-flow.js');
const root=BMDiagramEngine.renderFlowchart('flowchart TD\nA -->|"yes"| B["a fairly long label number one"]\nA --> C["a fairly long label number two"]\nA --> D["a fairly long label number three"]',{width:600,fontPx:13}).svg;
const mid=root.kids.filter(k=>k.t==='rect').slice(1).map(r=>Math.round(+r.a.y+ +r.a.height/2));
assert.strictEqual(new Set(mid).size,1,'siblings stay on one row');
assert.ok(root.kids.some(k=>k.textContent==='yes'),'edge label quotes stripped');
console.log('ok flowchart layout');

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
// A wide group inside a long chain folds locally: the chain stays centred.
const chain=BMDiagramEngine.renderFlowchart('flowchart TD\nS --> P\nP --> A\nP --> B\nP --> C\nP --> D\nP --> E\nP --> T\nT --> U\nU --> V',{width:376,fontPx:13}).svg;
const rects=chain.kids.filter(k=>k.t==='rect'),centred=rects.filter(r=>Math.abs(+r.a.x+ +r.a.width/2-188)<1);
assert.strictEqual(centred.length,5,'S, P, T, U, V stay in the middle');
console.log('ok local wrap');

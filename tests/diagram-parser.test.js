// Run: node tests/diagram-parser.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const helpers=src.slice(src.indexOf('const strongDirection'),src.indexOf('const TERM'));
const code=helpers+src.slice(src.indexOf('function diagramSvg'),src.indexOf('/* One content model'));
const el=(tag,attrs={})=>({tag,attrs,kids:[],setAttribute(k,v){this.attrs[k]=v},append(...n){this.kids.push(...n)}});
const document={createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
const draw=new Function('document','h','ARABIC',code+';return diagramSvg')(document,(t,a,...k)=>({...el(t,a),kids:k}),/[\u0600-\u06FF]/);
const count=body=>{const root=draw('flowchart TD\n'+body).kids[0];
  return root?[root.kids.filter(k=>k.tag==='g').length,root.kids.filter(k=>k.tag==='path').length]:[0,0]};
const cases=[['B --> C',[2,1]],['B -->|No| C',[2,1]],['B --> No --> C',[3,2]],
  ['A["Start"] --> B{"Q?"}',[2,1]],['B{"Q?"} -->|"Yes"| C("End");',[2,1]],['A["x --> y"]',[1,0]]];
for(const [input,want] of cases)assert.deepStrictEqual(count(input),want,input);
console.log('ok',cases.length);
const labels=draw('flowchart TD\nA -->|Yes| B\nA -->|لا| C').kids[0].kids.filter(k=>k.attrs.class==='diagram-edge-label');
const textOf=node=>node?.textContent??(node?.kids||[]).map(textOf).join('');
assert.deepStrictEqual(labels.map(k=>[textOf(k),k.attrs.direction]),[['Yes','ltr'],['لا','rtl']]);
console.log('ok labels');
// Flowchart routes keep their orthogonal clearance but soften corners with quadratic curves.
const routed=draw('flowchart TD\nA["Start"] --> B["A much longer label with several words"]\nA --> C["Another target"]').kids[0];
const routedPath=routed.kids.find(k=>k.attrs?.class==='diagram-edge');
assert.ok(routedPath.attrs.d.includes(' Q '),'route corners should be rounded');
assert.ok(!routedPath.attrs.d.includes(' H '),'rendered route should not retain sharp horizontal commands');
// Short labels stay on one line rather than wrapping inside a fixed-width node.
const shortNode=draw('flowchart TD\nA["Go now"]').kids[0].kids.find(k=>k.attrs?.class==='diagram-node');
const shortText=shortNode.kids.find(k=>k.tag==='text');
assert.strictEqual(shortText.kids.length,1);
// Arrows leaving a diamond start on its outline, not on its bounding box.
const kids=draw('flowchart TD\nA{"Q?"} --> B\nA --> C').kids[0].kids;
const d=kids.find(k=>k.tag==='g').kids[0].attrs.d.split(' ').map(Number),top=d[2],left=d[10],w=d[4]-d[10],hh=d[8]-d[2];
for(const e of kids.filter(k=>k.attrs.class==='diagram-edge')){
  const [x,y]=e.attrs.d.match(/-?\d+(?:\.\d+)?/g).map(Number);
  assert.ok(Math.abs(Math.abs(x-left-w/2)/(w/2)+Math.abs(y-top-hh/2)/(hh/2)-1)<.01,'edge off diamond');
}
console.log('ok diamond');
// Raw SVG is shown as an image, never injected into the page.
const pic=draw('<svg viewBox="0 0 10 20"><script>alert(1)</script></svg>').kids[0];
assert.strictEqual(pic.tag,'img');
assert.ok(pic.attrs.src.startsWith('data:image/svg+xml')&&!pic.attrs.src.includes('<'));
assert.ok(pic.attrs.src.includes('xmlns')&&pic.attrs.style==='aspect-ratio:10/20;max-height:none');
console.log('ok svg');

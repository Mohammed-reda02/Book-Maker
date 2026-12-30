// Run: node tests/mindmap-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const helpers=src.slice(src.indexOf('const strongDirection'),src.indexOf('const TERM'));
const code=helpers+src.slice(src.indexOf('function diagramSvg'),src.indexOf('/* One content model'));
const el=(tag,attrs={})=>({tag,attrs,kids:[],style:{setProperty(){}},setAttribute(k,v){this.attrs[k]=v},append(...n){this.kids.push(...n)},replaceChildren(...n){this.kids=n}});
const document={documentElement:{clientWidth:720},createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
const draw=new Function('document','h','getComputedStyle','ARABIC',code+';return diagramSvg')(
  document,(tag,attrs={},...kids)=>({...el(tag,attrs),kids}),()=>({fontSize:'16px'}),/[\u0600-\u06FF]/
);
const short=draw('mindmap\n  root((Central idea))\n    Study\n    Work',360,16,false);
assert.ok(short.attrs.className.includes('mindmap-compact'));
const long=['mindmap','  root((Central idea))',...Array.from({length:14},(_,i)=>'    Category '+(i+1)+' with a longer explanatory label')].join('\n');
const tree=draw(long,360,16,false);
assert.ok(tree.attrs.className.includes('mindmap-tree'));
const svg=tree.kids[0];
assert.ok(svg.attrs.viewBox.startsWith('0 0 360 '));
assert.strictEqual(svg.kids.filter(x=>x.attrs?.class==='diagram-node').length,15);
assert.strictEqual(svg.kids.filter(x=>x.attrs?.class==='diagram-edge mindmap-tree-edge').length,14);
const wrapped=svg.kids.filter(x=>x.attrs?.class==='diagram-node').some(g=>g.kids.some(k=>k.tag==='text'&&k.kids.length>1));
assert.ok(wrapped,'long category labels should wrap into multiple lines');
console.log('ok compact layout, vertical tree, responsive width, wrapped labels');

// a wide flowchart tree is listed downwards, parents before their own branch; a merging one is left alone
const wide=['flowchart TD','A["Root"]',...['B','C','D','E'].map(x=>'A --> '+x+'["Branch '+x+'"]'),'B --> F["Leaf"]'].join('\n');
const listed=draw(wide,360,16,false).kids[0];
assert.ok(listed.attrs.viewBox.startsWith('0 0 360 '));
assert.deepStrictEqual(listed.kids.filter(x=>x.attrs?.class==='diagram-node').map(g=>g.attrs['data-node-id']),['A','B','F','C','D','E']);
assert.ok(!draw(wide+'\nC --> F',360,16,false).kids[0].attrs.viewBox.startsWith('0 0 360 '));
console.log('ok wide flowchart tree');

const deep=['mindmap','  root((جذر PSA))'];
for(let i=1;i<=24;i++)deep.push('  '+'  '.repeat(i)+'فرع '+i+' PSA 5-alpha reductase');
const deepTree=draw(deep.join('\n'),280,16,false);
const deepSvg=deepTree.kids[0];
const deepNodes=deepSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
assert.strictEqual(deepNodes.length,25,'all deeply nested nodes remain present');
const rects=deepNodes.map(g=>g.kids.find(x=>x.tag==='rect'));
assert.ok(rects.every(r=>Number(r.attrs.x)>=8&&Number(r.attrs.x)+Number(r.attrs.width)<=272),'deep nodes stay inside the available width');
assert.ok(deepNodes.some(g=>g.kids.find(x=>x.tag==='text')?.kids.some(t=>t.attrs.direction==='ltr'&&t.attrs['unicode-bidi']==='isolate')),'mixed Arabic/Latin map labels isolate Latin runs');
console.log('ok deep mindmap bounds and mixed-script labels');



// Adaptive sibling rows use the available width rather than a fixed column ceiling.
// Every row keeps at least two siblings, all nodes stay in bounds, and all edges remain connected.
const adaptive=['mindmap','  Root',...Array.from({length:12},(_,i)=>'    فرع '+(i+1)+' short label')].join('\n');
for(const width of [320,480,720,1024,1440]){
  const result=draw(adaptive,width,16,false).kids[0];
  const nodes=result.kids.filter(x=>x.attrs?.class==='diagram-node');
  const edges=result.kids.filter(x=>x.attrs?.class==='diagram-edge mindmap-tree-edge');
  const rects=nodes.map(g=>g.kids.find(x=>x.tag==='rect'));
  const rowCounts=[...new Set(nodes.slice(1).map(g=>g.kids.find(x=>x.tag==='rect').attrs.y))]
    .map(y=>nodes.slice(1).filter(g=>g.kids.find(x=>x.tag==='rect').attrs.y===y).length);
  assert.strictEqual(nodes.length,13,'all adaptive map nodes remain present');
  assert.strictEqual(edges.length,12,'all adaptive parent-child edges remain present');
  assert.ok(rowCounts.every(n=>n>=2),'adaptive rows do not leave a singleton sibling');
  assert.ok(rects.every(r=>Number(r.attrs.x)>=8&&Number(r.attrs.x)+Number(r.attrs.width)<=width-8),
    'adaptive nodes remain inside the available width at '+width);
}
console.log('ok adaptive sibling rows at five viewport widths');

// Nested sibling groups are packed too, not just terminal leaves.
const nested=['mindmap','  Root','    A','      A1','      A2','    B','      B1','      B2','    C','      C1','      C2'].join('\n');
const nestedSvg=draw(nested,720,16,false).kids[0];
assert.strictEqual(nestedSvg.kids.filter(x=>x.attrs?.class==='diagram-node').length,10);
assert.strictEqual(nestedSvg.kids.filter(x=>x.attrs?.class==='diagram-edge mindmap-tree-edge').length,9);
assert.ok(nestedSvg.kids.filter(x=>x.attrs?.class==='diagram-edge mindmap-tree-bus').length>=2,
  'each nested sibling group retains its own connector bus');
console.log('ok nested adaptive sibling groups');

// Long labels are wrapped to at most four lines in responsive tree nodes.
const longLabels=['mindmap','  Root',...Array.from({length:14},(_,i)=>
  '    فرع '+(i+1)+' يحتوي على شرح طويل ومعلومات إضافية للتأكد من وضوح النص داخل المستطيل')].join('\n');
const longSvg=draw(longLabels,360,16,false).kids[0];
const longTexts=longSvg.kids.filter(x=>x.attrs?.class==='diagram-node').map(g=>g.kids.find(x=>x.tag==='text'));
assert.ok(longTexts.every(t=>t.kids.length<=4),'tree node labels stay within four lines');
console.log('ok four-line limit for long labels');

// The compact (non-tree) layout applies the same line limit.
const compactLong=['mindmap','  Root',
  '    First branch with a detailed explanation and several additional words',
  '    Second branch with another detailed explanation and several additional words'].join('\n');
const compactSvg=draw(compactLong,1200,16,false).kids[0];
assert.ok(compactSvg.attrs.class.includes('mindmap-compact'));
assert.ok(compactSvg.kids.filter(x=>x.attrs?.class==='diagram-node')
  .every(g=>g.kids.find(x=>x.tag==='text').kids.length<=4),'compact labels stay within four lines');
console.log('ok four-line limit in compact layout');

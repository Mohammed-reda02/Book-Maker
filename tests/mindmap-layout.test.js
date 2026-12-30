// Run: node tests/mindmap-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const helpers=src.slice(src.indexOf('const strongDirection'),src.indexOf('const TERM'));
const code=helpers+src.slice(src.indexOf('function diagramSvg'),src.indexOf('/* One content model'));
const el=(tag,attrs={})=>({tag,attrs,kids:[],style:{values:{},setProperty(k,v){this.values[k]=v}},setAttribute(k,v){this.attrs[k]=v},append(...n){this.kids.push(...n)},replaceChildren(...n){this.kids=n}});
const document={documentElement:{clientWidth:720},body:{},createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
const draw=new Function('document','h','getComputedStyle','ARABIC',code+';return diagramSvg')(
  document,(tag,attrs={},...kids)=>({...el(tag,attrs),kids}),()=>({fontSize:'16px',fontFamily:'sans-serif'}),/[\u0600-\u06FF]/);
const nodes=svg=>svg.kids.filter(x=>x.attrs?.class==='diagram-node');
const edges=svg=>svg.kids.filter(x=>x.attrs?.class==='diagram-edge mindmap-tree-edge');
const short=draw('mindmap\n  root((Central idea))\n    Study\n    Work',360,16,false);
assert.ok(short.attrs.className.includes('mindmap-adaptive'),'all mind maps use the adaptive tree');
assert.strictEqual(nodes(short.kids[0]).length,3);
assert.strictEqual(edges(short.kids[0]).length,2);
const seven=['mindmap','  root((Central idea))',...Array.from({length:7},(_,i)=>'    '+String.fromCharCode(65+i))].join('\n');
const wide=draw(seven,1400,16,false).kids[0],wideNodes=nodes(wide);
assert.strictEqual(wideNodes.length,8);
const leafY=wideNodes.slice(1).map(g=>Number(g.kids.find(x=>x.tag==='rect').attrs.y));
assert.strictEqual(new Set(leafY).size,1,'seven short siblings should share one row when the screen has room');
const narrow=draw(seven,360,16,false).kids[0];
assert.strictEqual(nodes(narrow).length,8);
const narrowLeafY=nodes(narrow).slice(1).map(g=>Number(g.kids.find(x=>x.tag==='rect').attrs.y));
assert.ok(new Set(narrowLeafY).size>1,'narrow screens should wrap siblings into additional rows');
const longLabel='A very long category label containing enough words to require careful wrapping without losing any information from the original node';
const wrapped=draw('mindmap\n  root((Central idea))\n    '+longLabel,360,16,false).kids[0];
const text=nodes(wrapped).find(g=>g.attrs['data-node-id']==='m1').kids.find(x=>x.tag==='text');
assert.ok(text.kids.length<=4,'node labels must wrap to no more than four visual lines');
assert.ok(text.kids.map(x=>x.textContent||'').join('').length>0,'node text must remain present');
assert.strictEqual(text.style.values['font-size'],'16px','mind map font must match the selected writing size');
const extraLong='Supercalifragilisticexpialidocious'.repeat(5);
const longSvg=draw(['mindmap','  root((Root))','    '+extraLong].join('\n'),360,18,false).kids[0];
const longText=nodes(longSvg).find(g=>g.attrs['data-node-id']==='m1').kids.find(x=>x.tag==='text');
assert.strictEqual(longText.style.values['font-size'],'18px','very long labels must not silently shrink the font');
assert.ok(longText.kids.length>=4,'long labels expand vertically rather than losing text or shrinking');
const deep=['mindmap','  root((جذر PSA))'];
for(let i=1;i<=24;i++)deep.push('  '+'  '.repeat(i)+'فرع '+i+' PSA 5-alpha reductase');
const deepSvg=draw(deep.join('\n'),320,16,false).kids[0],deepNodes=nodes(deepSvg);
assert.strictEqual(deepNodes.length,25,'all deeply nested nodes remain present');
assert.strictEqual(edges(deepSvg).length,24,'all parent-child connectors remain present');
const rects=deepNodes.map(g=>g.kids.find(x=>x.tag==='rect'));
assert.ok(rects.every(r=>Number(r.attrs.x)>=0&&Number(r.attrs.x)+Number(r.attrs.width)<=320),'deep nodes stay inside available width');
assert.ok(deepNodes.some(g=>g.kids.find(x=>x.tag==='text')?.kids.some(t=>t.attrs.direction==='rtl'&&t.attrs['unicode-bidi']==='plaintext'&&t.textContent?.includes('PSA'))),'mixed Arabic/Latin labels are kept whole for Unicode bidi resolution');
console.log('ok adaptive rows, screen-width packing, four-line labels, tree connectors, deep mixed-script bounds');

// Flowcharts remain on their existing renderer path.
const flow=draw('flowchart TD\nA["Root"]\nA --> B["Branch B"]\nA --> C["Branch C"]',360,16,false).kids[0];
assert.strictEqual(nodes(flow).length,3);
console.log('ok flowchart rendering remains intact');

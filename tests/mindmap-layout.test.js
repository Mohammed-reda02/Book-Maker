// Run: node tests/mindmap-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const helpers=src.slice(src.indexOf('const strongDirection'),src.indexOf('const TERM'));
const fontHelpers=src.slice(src.indexOf('const MINDMAP_FONT_KEY'),src.indexOf('function diagramSvg'));
const code=helpers+'const pref=()=>null;'+fontHelpers+src.slice(src.indexOf('function diagramSvg'),src.indexOf('/* One content model'));
const el=(tag,attrs={})=>({tag,attrs,kids:[],style:{setProperty(){}},setAttribute(k,v){this.attrs[k]=v},append(...n){this.kids.push(...n)},replaceChildren(...n){this.kids=n}});
const document={documentElement:{clientWidth:720},createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
const draw=new Function('document','h','getComputedStyle','ARABIC',code+';return diagramSvg')(
  document,(tag,attrs={},...kids)=>({...el(tag,attrs),kids}),()=>({fontSize:'16px'}),/[\u0600-\u06FF]/
);
const short=draw('mindmap\n  root((Central idea))\n    Study\n    Work',360,16,false);
assert.ok(short.attrs.className.includes('mindmap-tree'));
assert.ok(!short.attrs.className.includes('mindmap-compact'),'all mind maps use the same tree layout');
const long=['mindmap','  root((Central idea))',...Array.from({length:14},(_,i)=>'    Category '+(i+1)+' with a longer explanatory label')].join('\n');
const tree=draw(long,360,16,false);
assert.ok(tree.attrs.className.includes('mindmap-tree'));
const svg=tree.kids[0];
assert.ok(svg.attrs.viewBox.startsWith('0 0 360 '));
assert.strictEqual(svg.kids.filter(x=>x.attrs?.class==='diagram-node').length,15);
assert.strictEqual(svg.kids.filter(x=>x.attrs?.class==='diagram-edge mindmap-tree-edge').length,14);
const wrapped=svg.kids.filter(x=>x.attrs?.class==='diagram-node').some(g=>g.kids.some(k=>k.tag==='text'&&k.kids.length>1));
assert.ok(wrapped,'long category labels should wrap into multiple lines');
console.log('ok unified tree layout, responsive width, wrapped labels');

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



const narrow=['mindmap','  root((Root))',...Array.from({length:10},(_,i)=>'    فرع '+(i+1)+' with a long explanation')].join('\n');
const narrowTree=draw(narrow,240,20,false);
const narrowSvg=narrowTree.kids[0];
assert.ok(narrowTree.attrs.className.includes('mindmap-tree'),'narrow screens retain the tree layout');
const narrowNodes=narrowSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
assert.strictEqual(narrowNodes.length,11,'all narrow-screen nodes remain present');
const narrowRects=narrowNodes.map(g=>g.kids.find(x=>x.tag==='rect'));
assert.ok(narrowRects.every(r=>Number(r.attrs.x)>=8&&Number(r.attrs.x)+Number(r.attrs.width)<=232),'narrow-screen nodes stay within the available width');

const wideMap=draw('mindmap\n  root((Root))\n    First\n    Second',900,20,false);
assert.ok(wideMap.attrs.className.includes('mindmap-tree'),'wide screens retain the same tree layout');
assert.ok(wideMap.kids[0].attrs.viewBox.startsWith('0 0 900 '),'wide layout uses the actual available width');

const smallFont=draw('mindmap\n  root((Root))\n    A very long label that needs wrapping',360,12,false).kids[0];
const largeFont=draw('mindmap\n  root((Root))\n    A very long label that needs wrapping',360,26,false).kids[0];
assert.ok(Number(largeFont.attrs.viewBox.split(' ')[3])>Number(smallFont.attrs.viewBox.split(' ')[3]),'larger font reflows and grows the map vertically');
console.log('ok no horizontal overflow at narrow and wide widths, plus adjustable font reflow');


const rowPressure=['mindmap','  root((Root))','    Alpha branch','    Bravo branch','    Charlie branch','    Delta branch'].join('\n');
const pressure=draw(rowPressure,360,16,false).kids[0];
const pressureNodes=pressure.kids.filter(x=>x.attrs?.class==='diagram-node');
const pressureRects=pressureNodes.map(g=>g.kids.find(x=>x.tag==='rect'));
const childY=pressureRects.slice(1).map(r=>Number(r.attrs.y));
assert.ok(new Set(childY).size>1,'children must stack rather than squeeze labels when the natural row does not fit');
assert.ok(pressureRects.every(r=>Number(r.attrs.width)>=76),'node widths must not be squeezed below the readable minimum');
console.log('ok children stack vertically instead of squeezing unreadably');


// on a phone screen the map keeps the laptop layout and is only scaled down
document.documentElement.clientWidth=390;
assert.strictEqual(draw(long,360,16,false).kids[0].attrs.viewBox,draw(long,720,16,false).kids[0].attrs.viewBox);
assert.ok(draw(long,360,16,false).kids[0].attrs.viewBox.startsWith('0 0 720 '));
assert.strictEqual(draw(wide,360,16,false).kids[0].attrs.viewBox,draw(wide,720,16,false).kids[0].attrs.viewBox,'flowcharts too');
document.documentElement.clientWidth=720;
console.log('ok phone diagrams match laptop');

// LR/RL flowcharts use horizontal ranks, not a vertical list, at every viewport size.
const lr=['flowchart LR','R["Root"]',...['S1','S2','A1','A2','W1'].map(x=>'R --> '+x+'["Branch '+x+'"]'),'S1 --> C1["Detail"]'].join('\\n');
document.documentElement.clientWidth=390;
const phoneLr=draw(lr,360,16,false).kids[0];
document.documentElement.clientWidth=1440;
const laptopLr=draw(lr,1200,16,false).kids[0];
assert.strictEqual(phoneLr.attrs.viewBox,laptopLr.attrs.viewBox,'LR flowchart geometry is independent of phone vs laptop width');
const lrNodes=phoneLr.kids.filter(x=>x.attrs?.class==='diagram-node');
const lrRoot=lrNodes.find(x=>x.attrs['data-node-id']==='R');
const lrChild=lrNodes.find(x=>x.attrs['data-node-id']==='S1');
assert.ok(Number(lrRoot.kids[0].attrs.x)<Number(lrChild.kids[0].attrs.x),'LR root is left of its child');
assert.ok(Number(phoneLr.attrs.viewBox.split(' ')[2])>Number(phoneLr.attrs.viewBox.split(' ')[3]),'LR diagram uses a landscape canvas');
const rl=['flowchart RL','R["Root"]','R --> A["First"]','R --> B["Second"]','A --> C["Detail"]'].join('\\n');
const rlSvg=draw(rl,360,16,false).kids[0];
const rlNodes=rlSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
const rlRoot=rlNodes.find(x=>x.attrs['data-node-id']==='R');
const rlChild=rlNodes.find(x=>x.attrs['data-node-id']==='A');
assert.ok(Number(rlRoot.kids[0].attrs.x)>Number(rlChild.kids[0].attrs.x),'RL root is right of its child');
assert.ok(Number(rlSvg.attrs.viewBox.split(' ')[2])>Number(rlSvg.attrs.viewBox.split(' ')[3]),'RL diagram uses a landscape canvas');
document.documentElement.clientWidth=720;
console.log('ok LR and RL flowcharts keep horizontal branching on phones and laptops');

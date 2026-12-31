// Run: node tests/mindmap-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const helpers=src.slice(src.indexOf('const strongDirection'),src.indexOf('const TERM'));
const fontHelpers=src.slice(src.indexOf('const MINDMAP_FONT_KEY'),src.indexOf('function diagramSvg'));
const code=helpers+'const pref=()=>null;'+fontHelpers+src.slice(src.indexOf('function diagramSvg'),src.indexOf('/* One content model'));
const el=(tag,attrs={})=>({tag,attrs,kids:[],style:{setProperty(){}},setAttribute(k,v){this.attrs[k]=v},append(...n){this.kids.push(...n)},replaceChildren(...n){this.kids=n}});
const document={documentElement:{clientWidth:400},createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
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

// TD flowcharts preserve sibling ranks and connected branches on every screen size.
const wide=['flowchart TD','A["Root"]',...['B','C','D','E'].map(x=>'A --> '+x+'["Branch '+x+'"]'),'B --> F["Leaf"]'].join('\n');
const wideSvg=draw(wide,360,16,false).kids[0],wideNodes=wideSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
const shapeCenter=g=>{const shape=g.kids[0];if(shape.tag==='rect')return Number(shape.attrs.y)+Number(shape.attrs.height)/2;const values=shape.attrs.d.replace(/[MLZ]/g,' ').trim().split(/\s+/).map(Number),ys=values.filter((_,i)=>i%2===1);return (Math.min(...ys)+Math.max(...ys))/2};
const nodeCenter=(list,id)=>shapeCenter(list.find(g=>g.attrs['data-node-id']===id));
assert.ok(nodeCenter(wideNodes,'A')<nodeCenter(wideNodes,'B'),'root remains above children');
assert.strictEqual(new Set(['B','C','D','E'].map(id=>nodeCenter(wideNodes,id))).size,2,'direct siblings wrap into two visual rows on a phone-width canvas');
assert.ok(nodeCenter(wideNodes,'F')>Math.max(...['B','C','D','E'].map(id=>nodeCenter(wideNodes,id))),'nested child remains below every row of its parent rank');

const branching=['flowchart TD','A["Ear Foreign Body"] --> B{"نوع الجسم الغريب؟"}',
 'B -->|"Animate (حشرة)"| C["Animate"]','C --> D["Ear wash"]','D --> E["Viotic"]',
 'B -->|"Inanimate"| F{"نوعه إيه؟"}','F -->|"Non-vegetable"| G["Ear wash"]','G --> H["Viotic"]',
 'F -->|"Vegetable"| I["ممنوع Ear wash"]','I --> J{"Cooperative؟"}',
 'J -->|"Yes"| K["Hook أو Suction"]','J -->|"No"| L["Refer"]].join('\n');
const branchSvg=draw(branching,360,16,false).kids[0],branchNodes=branchSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
for(const [ids,rows] of [[['C','F'],1],[['D','G','I'],2],[['E','H','J'],2],[['K','L'],1]])
 assert.strictEqual(new Set(ids.map(id=>nodeCenter(branchNodes,id))).size,rows,'direct siblings wrap into '+rows+' visual row(s): '+ids.join(','));

const first=['flowchart TD','R["Ear Foreign Body"]','S1["العيان"]','S2["الأعراض"]','S3["Otoscope"]','D1{"نوع الجسم الغريب؟"}',
 'R --> S1','R --> S2','R --> S3','R --> D1','D1 --> A1["Animate"]','D1 --> D2{"Vegetable ولا Non-vegetable؟"}',
 'D2 --> A4["Non-vegetable"]','D2 --> A6["Vegetable"]'].join('\n');
const firstSvg=draw(first,360,16,false).kids[0],firstNodes=firstSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
assert.strictEqual(new Set(['S1','S2','S3','D1'].map(id=>nodeCenter(firstNodes,id))).size,2,'the four direct children remain one graph rank while wrapping into two rows');

const denseRank=['flowchart TD','R["Root"]',...['A','B','C','D','E','F'].map(id=>'R --> '+id+'["'+id+'"]')].join('\n');
const denseSvg=draw(denseRank,360,16,false).kids[0];
const denseNodes=denseSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
const denseRects=new Map(denseNodes.map(g=>[g.attrs['data-node-id'],g.kids.find(x=>x.tag==='rect')]));
const firstRowY=Number(denseRects.get('A').attrs.y);
const firstRowCount=['A','B','C','D','E','F'].filter(id=>Number(denseRects.get(id).attrs.y)===firstRowY).length;
assert.ok(firstRowCount>=3,'phone ranks with at least three siblings reserve at least three columns');
assert.ok(firstRowCount<6,'the next box wraps only when the current row has no room for it');
document.documentElement.clientWidth=768;
const tabletDenseSvg=draw(denseRank,720,16,false).kids[0];
const tabletDenseNodes=tabletDenseSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
const tabletDenseRects=new Map(tabletDenseNodes.map(g=>[g.attrs['data-node-id'],g.kids.find(x=>x.tag==='rect')]));
const tabletFirstY=Number(tabletDenseRects.get('A').attrs.y);
const tabletFirstRowCount=['A','B','C','D','E','F'].filter(id=>Number(tabletDenseRects.get(id).attrs.y)===tabletFirstY).length;
assert.ok(tabletFirstRowCount>=4,'tablet and laptop ranks with at least four siblings reserve at least four columns');
document.documentElement.clientWidth=400;

const loneRank=draw('flowchart TD\nR["Single node stays on one line"]',360,16,false).kids[0];
const loneGroup=loneRank.kids.find(x=>x.attrs?.class==='diagram-node');
const loneText=loneGroup.kids.find(x=>x.tag==='text');
assert.strictEqual(loneText.kids.filter(x=>Number(x.attrs.dy)>0).length,0,'a lone node uses its natural width and keeps its label on one line');

console.log('ok TD flowcharts preserve branching and sibling ranks');

// Long direct children may occupy their own visual row while short siblings share later rows.
const contentAware=['flowchart TD','A["Root"]','A --> B["A long explanatory sentence that needs substantial width to stay readable"]','A --> C["Short"]','A --> D["Short"]','A --> E["Short"]'].join('\n');
const contentSvg=draw(contentAware,360,16,false).kids[0],contentNodes=contentSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
const contentY=id=>nodeCenter(contentNodes,id);
assert.ok(contentY('B')!==contentY('C'),'long direct child gets its own visual row');
assert.strictEqual(new Set(['C','D','E'].map(contentY)).size,2,'short siblings use the remaining rows without changing their parent');
console.log('ok content-aware sibling rows');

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


// Narrow screens use their real content width. SVGs retain their calculated physical size;
// overflow is handled by the wrapper, never by shrinking the complete drawing.
document.documentElement.clientWidth=400;
const phoneMap=draw(long,360,16,false).kids[0],laptopMap=draw(long,720,16,false).kids[0];
assert.ok(phoneMap.attrs.viewBox.startsWith('0 0 360 '),'phone mindmap uses the actual available width');
assert.ok(laptopMap.attrs.viewBox.startsWith('0 0 720 '),'laptop mindmap uses the actual available width');
assert.strictEqual(Number(phoneMap.attrs.width),360,'phone mindmap keeps its calculated physical width');
const phoneFlowWrap=draw(wide,360,16,false),phoneFlow=phoneFlowWrap.kids[0];
assert.ok(phoneFlowWrap.attrs.className.includes('illustration'),'flowcharts span the full content area instead of staying in a text column');
assert.ok(phoneFlowWrap.attrs.style.includes('font-size:15px'),'400px viewport uses the calibrated 15px flowchart font');
document.documentElement.clientWidth=800;
const laptopFlowWrap=draw(wide,720,16,false),laptopFlow=laptopFlowWrap.kids[0];
assert.ok(laptopFlowWrap.attrs.style.includes('font-size:15.8px'),'800px viewport scales the flowchart font up gently from the 15px phone baseline');
assert.notStrictEqual(phoneFlow.attrs.viewBox,laptopFlow.attrs.viewBox,'flowchart layout adapts to the available screen width');
assert.strictEqual(Number(phoneFlow.attrs.width),360,'phone flowchart uses its real content width');
document.documentElement.clientWidth=720;
console.log('ok actual viewport layout and natural SVG sizing');

// LR/RL flowcharts use horizontal ranks, not a vertical list, at every viewport size.
const lr=['flowchart LR','R["Root"]',...['S1','S2','A1','A2','W1'].map(x=>'R --> '+x+'["Branch '+x+'"]'),'S1 --> C1["Detail"]'].join('\n');
document.documentElement.clientWidth=400;
const phoneLr=draw(lr,360,16,false).kids[0];
document.documentElement.clientWidth=1440;
const laptopLr=draw(lr,1200,16,false).kids[0];
assert.notStrictEqual(phoneLr.attrs.viewBox,laptopLr.attrs.viewBox,'LR flowchart dimensions adapt to the viewport and readable type scale');
assert.strictEqual(Number(phoneLr.attrs.width),Number(phoneLr.attrs.viewBox.split(' ')[2]),'LR drawing retains its natural canvas width');
const lrNodes=phoneLr.kids.filter(x=>x.attrs?.class==='diagram-node');
const lrRoot=lrNodes.find(x=>x.attrs['data-node-id']==='R');
const lrChild=lrNodes.find(x=>x.attrs['data-node-id']==='S1');
assert.ok(Number(lrRoot.kids[0].attrs.x)<Number(lrChild.kids[0].attrs.x),'LR root is left of its child');
assert.ok(Number(phoneLr.attrs.viewBox.split(' ')[2])>Number(phoneLr.attrs.viewBox.split(' ')[3]),'LR diagram uses a landscape canvas');
const rl=['flowchart RL','R["Root"]','R --> A["First"]','R --> B["Second"]','A --> C["Detail"]'].join('\n');
const rlSvg=draw(rl,360,16,false).kids[0];
const rlNodes=rlSvg.kids.filter(x=>x.attrs?.class==='diagram-node');
const rlRoot=rlNodes.find(x=>x.attrs['data-node-id']==='R');
const rlChild=rlNodes.find(x=>x.attrs['data-node-id']==='A');
assert.ok(Number(rlRoot.kids[0].attrs.x)>Number(rlChild.kids[0].attrs.x),'RL root is right of its child');
assert.ok(Number(rlSvg.attrs.viewBox.split(' ')[2])>Number(rlSvg.attrs.viewBox.split(' ')[3]),'RL diagram uses a landscape canvas');
document.documentElement.clientWidth=720;
console.log('ok LR and RL flowcharts keep horizontal branching on phones and laptops');

// Every orthogonal connector must route around unrelated boxes, not underneath them.
function assertEdgesAvoidUnrelatedNodes(svg,pairs){
 const nodeGroups=svg.kids.filter(x=>x.attrs?.class==='diagram-node');
 const edgePaths=svg.kids.filter(x=>x.attrs?.class==='diagram-edge');
 const bounds=new Map(nodeGroups.map(g=>{
  const shape=g.kids[0];let x,y,w,h;
  if(shape.tag==='rect'){x=+shape.attrs.x;y=+shape.attrs.y;w=+shape.attrs.width;h=+shape.attrs.height}
  else{const ns=shape.attrs.d.match(/-?\d+(?:\.\d+)?/g).map(Number),xs=ns.filter((_,i)=>i%2===0),ys=ns.filter((_,i)=>i%2===1);x=Math.min(...xs);y=Math.min(...ys);w=Math.max(...xs)-x;h=Math.max(...ys)-y}
  return [g.attrs['data-node-id'],{x,y,w,h}];
 }));
 assert.strictEqual(edgePaths.length,pairs.length,'every graph edge is rendered');
 const intersects=(a,b,r)=>{
  if(Math.abs(a.y-b.y)<.01)return a.y>r.y&&a.y<r.y+r.h&&Math.max(Math.min(a.x,b.x),r.x)<Math.min(Math.max(a.x,b.x),r.x+r.w);
  if(Math.abs(a.x-b.x)<.01)return a.x>r.x&&a.x<r.x+r.w&&Math.max(Math.min(a.y,b.y),r.y)<Math.min(Math.max(a.y,b.y),r.y+r.h);
  return true;
 };
 edgePaths.forEach((path,i)=>{
  const nums=path.attrs.d.match(/-?\d+(?:\.\d+)?/g).map(Number),pts=[];
  for(let j=0;j<nums.length;j+=2)pts.push({x:nums[j],y:nums[j+1]});
  assert.ok(path.attrs.d.includes(' L '),'edge uses routed orthogonal segments');
  for(const [id,r] of bounds)if(id!==pairs[i][0]&&id!==pairs[i][1])
   for(let j=1;j<pts.length;j++)assert.ok(!intersects(pts[j-1],pts[j],r),'edge '+pairs[i].join('→')+' must not cross node '+id);
 });
}
const collisionFlow=['flowchart TD','A["Ear Foreign Body"] --> B{"نوع الجسم الغريب؟"}',
 'B -->|"Animate"| C["Animate"]','C --> D["Ear wash"]','D --> E["Viotic"]',
 'B -->|"Inanimate"| F{"نوعه إيه؟"}','F -->|"Non-vegetable"| G["Ear wash"]','G --> H["Viotic"]',
 'F -->|"Vegetable"| I["ممنوع Ear wash"]','I --> J{"Cooperative؟"}',
 'J -->|"Yes"| K["Hook أو Suction"]','J -->|"No"| L["Refer"]'].join('\n');
const collisionSvg=draw(collisionFlow,360,16,false).kids[0];
assertEdgesAvoidUnrelatedNodes(collisionSvg,[['A','B'],['B','C'],['C','D'],['D','E'],['B','F'],['F','G'],['G','H'],['F','I'],['I','J'],['J','K'],['J','L']]);
const horizontalCollision=['flowchart LR','A["Root"]','A --> B["First"]','A --> C["Second"]','A --> D["Third"]','B --> E["Leaf"]'].join('\n');
assertEdgesAvoidUnrelatedNodes(draw(horizontalCollision,360,16,false).kids[0],[['A','B'],['A','C'],['A','D'],['B','E']]);
document.documentElement.clientWidth=768;
assert.ok(draw(wide,720,16,false).attrs.style.includes('font-size:15.7px'),'tablet typography grows gently from the 13px phone baseline');
document.documentElement.clientWidth=1024;
assert.ok(draw(wide,984,16,false).attrs.style.includes('font-size:16.2px'),'large tablets stay moderate');
document.documentElement.clientWidth=1440;
assert.ok(draw(wide,1200,16,false).attrs.style.includes('font-size:17px'),'1440px viewport reaches the 17px laptop cap');
document.documentElement.clientWidth=720;
console.log('ok routed TD/LR edges avoid unrelated nodes and responsive font steps');



// Flowchart labels must wrap with a safety margin inside the fixed node width.
const longLabel='Foreign body removal requires careful assessment and appropriate instrumentation';
const labelFlow=draw(['flowchart TD','A["'+longLabel+'"]','A --> B["نوع الجسم الغريب؟ Foreign body type and management"]'].join('\n'),360,16,false);
const labelNodes=labelFlow.kids[0].kids.filter(x=>x.attrs?.class==='diagram-node');
for(const node of labelNodes){
 const rect=node.kids.find(x=>x.tag==='rect');
 const text=node.kids.find(x=>x.tag==='text');
 const lineCount=1+text.kids.filter(span=>Number(span.attrs.dy)>0).length;
 assert.ok(lineCount>1,'long flowchart labels wrap to multiple lines');
 assert.ok(Number(rect.attrs.height)>=lineCount*17+28,'node height reserves room for every rendered text line');
}
console.log('ok flowchart labels wrap with vertical room inside their boxes');

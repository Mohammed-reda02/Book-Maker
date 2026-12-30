// Run: node tests/mindmap-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const readerCss=fs.readFileSync(path.join(__dirname,'..','styles-reader.css'),'utf8');
const readerJs=fs.readFileSync(path.join(__dirname,'..','app-reader.js'),'utf8');
const helpers=src.slice(src.indexOf('const strongDirection'),src.indexOf('const TERM'));
const code=helpers+src.slice(src.indexOf('function diagramSvg'),src.indexOf('/* One content model'));
const el=(tag,attrs={})=>({tag,attrs,kids:[],style:{values:{},setProperty(k,v){this.values[k]=v}},setAttribute(k,v){this.attrs[k]=v},append(...n){this.kids.push(...n)},replaceChildren(...n){this.kids=n}});
const document={documentElement:{clientWidth:720},body:{},createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
const draw=new Function('document','h','getComputedStyle','ARABIC',code+';return diagramSvg')(
  document,(tag,attrs={},...kids)=>({...el(tag,attrs),kids}),()=>({fontSize:'16px',fontFamily:'sans-serif'}),/[\u0600-\u06FF]/);
const nodes=svg=>svg.kids.filter(x=>x.attrs?.class==='diagram-node');
const edges=svg=>svg.kids.filter(x=>x.attrs?.class==='diagram-edge mindmap-tree-edge');
assert.ok(readerCss.includes('main.reader{width:100%;max-width:1680px'), 'reader canvas should use the wider responsive shell');
assert.ok(readerCss.includes('.reader .page:has(.mindmap-adaptive){max-width:1600px;padding-inline:clamp(12px,2vw,32px)}'), 'mind maps should use the expanded reading page width');
assert.ok(readerCss.includes('.reader .diagram-wrap.mindmap-adaptive{font-size:var(--rs-mind,var(--rs-body))}'), 'mind maps should use their own reader font size');
assert.ok(readerJs.includes("mind:[7,27]"), 'mind map control should use the same 7–27px range as body text');
assert.ok(readerJs.includes("sizeRow('mind',t('mindMapSize'))"), 'reader menu should expose the dedicated mind map font control');
assert.ok(src.includes("document.querySelector('#main')||document.body"), 'font-size observer must attach to a stable ancestor, not a detached wrapper');
const short=draw('mindmap\n  root((Central idea))\n    Study\n    Work',360,16,false);
assert.ok(short.attrs.className.includes('mindmap-adaptive'),'all mind maps use the adaptive tree');
assert.strictEqual(nodes(short.kids[0]).length,3);
assert.strictEqual(edges(short.kids[0]).length,1,'siblings in one row share a single routed connector bus');
assert.strictEqual((edges(short.kids[0])[0].attrs.d.match(/M /g)||[]).length,3,'the shared bus keeps one parent trunk and a separate drop to each child');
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
const larger=draw('mindmap\n  root((Central idea))\n    Study\n    Work',360,24,false).kids[0];
const largerText=nodes(larger)[1].kids.find(x=>x.tag==='text');
assert.strictEqual(largerText.style.values['font-size'],'24px','changing mind map font must update SVG text');
const smallRect=nodes(short)[1].kids.find(x=>x.tag==='rect'),largeRect=nodes(larger)[1].kids.find(x=>x.tag==='rect');
assert.ok(Number(largeRect.attrs.height)>Number(smallRect.attrs.height),'changing mind map font must recalculate node dimensions');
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
const symbolLabel='→ PSA 5-alpha (مثال) — العلاج';
const symbolSvg=draw(['mindmap','  root((Root))','    '+symbolLabel].join('\n'),420,16,false).kids[0];
const symbolText=nodes(symbolSvg).find(g=>g.attrs['data-node-id']==='m1').kids.find(x=>x.tag==='text');
assert.strictEqual(symbolText.kids[0].textContent,symbolLabel,'leading symbols and mixed-script text stay in one SVG text run');
assert.strictEqual(symbolText.kids[0].attrs.direction,'ltr','direction follows the first strong character, not the leading symbol');
assert.strictEqual(symbolText.kids[0].attrs['unicode-bidi'],'plaintext','SVG delegates mixed-script ordering to the Unicode bidi algorithm');

// Each reading control has exactly ten 1px steps below and above its default.
for (const [key,min,max] of Object.entries({body:[7,27],sub:[9,29],head:[12,32],main:[18,38],mind:[7,27]})) {
  assert.ok(readerJs.includes(key+':['+min+','+max+']'), key+' control must expose ten steps in each direction');
}
assert.ok(!readerJs.includes("btn('↺'"),'mind map reset/follow-size button must be removed');
assert.ok(!readerJs.includes('followBodySize'),'no reset action remains in the reader controls');

console.log('ok adaptive rows, screen-width packing, four-line labels, tree connectors, deep mixed-script bounds');

// Flowcharts remain on their existing renderer path.
const flow=draw('flowchart TD\nA["Root"]\nA --> B["Branch B"]\nA --> C["Branch C"]',360,16,false).kids[0];
assert.strictEqual(nodes(flow).length,3);
console.log('ok flowchart rendering remains intact');

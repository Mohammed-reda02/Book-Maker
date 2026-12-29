// Run: node tests/mindmap-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const code=src.slice(src.indexOf('function diagramSvg'),src.indexOf('/* One content model'));
const el=(tag,attrs={})=>({tag,attrs,kids:[],style:{setProperty(){}},setAttribute(k,v){this.attrs[k]=v},append(...n){this.kids.push(...n)},replaceChildren(...n){this.kids=n}});
const document={documentElement:{clientWidth:720},createElementNS:(_,t)=>el(t),createElement:()=>({getContext:()=>null})};
const draw=new Function('document','h','getComputedStyle',code+';return diagramSvg')(
  document,(tag,attrs={},...kids)=>({...el(tag,attrs),kids}),()=>({fontSize:'16px'})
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

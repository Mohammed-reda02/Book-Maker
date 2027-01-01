// Run: node tests/mind-cards.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const h=(tag,attrs,...kids)=>({tag,attrs,style:{},kids:kids.flat().filter(Boolean)});
const draw=new Function('h','textDir',cut('function mindmapEntries(','function mindmapAddNode(')+cut('function mindCards(','function diagramSvg(')+';return mindCards')(h,()=>'ltr');
const [title,flow,tip]=draw('mindmap\n%% cards\n  root((T<br/>Sub))\n    A\n      one:::ok\n    B\n    Tip:::tip\n      why').kids;
assert.deepStrictEqual(title.kids.map(k=>k.kids[0]),['T','Sub']);
assert.deepStrictEqual(flow.kids.map(c=>c.kids[0].kids[0]),['A','B']);
assert.strictEqual(flow.kids[0].kids[1].attrs.className,'mc-item ok');
assert.strictEqual(tip.attrs.className,'mc-tip');
console.log('ok mind cards');

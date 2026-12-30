// Run: node tests/image-gallery.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const editor=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const reader=fs.readFileSync(path.join(__dirname,'..','app-reader.js'),'utf8');
const editorCss=fs.readFileSync(path.join(__dirname,'..','styles-editor.css'),'utf8');
const readerCss=fs.readFileSync(path.join(__dirname,'..','styles-reader.css'),'utf8');
const source=editor.slice(editor.indexOf('function sectionItems'),editor.indexOf('function sectionEl'));
const h=(tag,attrs={},...children)=>({tag,attrs,children});
const sectionItems=new Function('h',source+';return sectionItems')(h);
const items=[
  {b:{type:'paragraph',text:'before'},i:0},
  {b:{type:'image',text:'one'},i:1},
  {b:{type:'image',text:'two'},i:2},
  {b:{type:'paragraph',text:'between'},i:3},
  {b:{type:'image',text:'three'},i:4}
];
const rendered=sectionItems(items,(b,i)=>({id:i,type:b.type}));
assert.deepStrictEqual(rendered.map(x=>x.tag==='div'?'gallery':x.id),[0,'gallery',3,'gallery']);
assert.deepStrictEqual(rendered[1].children[0].map(x=>x.id),[1,2]);
assert.deepStrictEqual(rendered[3].children[0].map(x=>x.id),[4]);
assert.ok(editor.includes("className:'image-gallery'"),'editor and reader use gallery grouping');
assert.ok(reader.includes("className:'image-gallery print-gallery'"),'paper layout groups consecutive images');
assert.ok(reader.includes("k:{type:'image-gallery'}"),'grouped images retain a pagination type marker');
assert.ok(reader.includes("sheetCols=chapterSections.some(section=>section.items.some(item=>item.b.type==='image'))?1:setup.cols;"),'illustration chapters use the full paper width');
assert.ok(/@media\(max-width:560px\)\{\.image-gallery\{grid-template-columns:minmax\(0,1fr\)/.test(editorCss),'mobile uses one image per row');
assert.ok(readerCss.includes('.sheet .image-gallery{display:grid;'),'print layout has a dedicated responsive gallery');
assert.ok(editorCss.includes('object-fit:contain')&&readerCss.includes('object-fit:contain'),'images are not cropped');
console.log('ok consecutive image grouping, content order, mobile single-column layout, print galleries and uncropped images');

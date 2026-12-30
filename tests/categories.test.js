// Run: node tests/categories.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-library.js'),'utf8');
const code=src.slice(src.indexOf('const allTags='),src.indexOf('function tagDialog('));
const store={},books=[{tag:'study'},{tag:'imported'},{tag:''}];
const api=new Function('pref','books','TAGS','t','toast','snap','touch',"let tag='';"+code+';return {allTags,addTag,deleteTag}')(
  (k,v)=>v===undefined?store[k]??null:(store[k]=v),books,['study','work'],x=>x,()=>{},()=>{},()=>{});
assert.deepStrictEqual(api.allTags(),['study','work','imported']);
assert.ok(api.addTag(' Surgery ')&&!api.addTag('surgery')&&!api.addTag('  '));
api.deleteTag('study');
assert.ok(!api.allTags().includes('study'));
assert.deepStrictEqual(books.map(b=>b.tag),['','imported','']);
console.log('ok categories');

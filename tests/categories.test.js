// Run: node tests/categories.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-library.js'),'utf8');
const code=src.slice(src.indexOf('const allTags='),src.indexOf('function tagDialog('));
const store={},books=[{tag:'study'},{tag:'imported'},{tag:''}];
const api=new Function('pref','books','TAGS','t','toast','snap','touch',"let tag='';"+code+';return {allTags,addTag,deleteTag,moveTag,toggleSolo,soloTags}')(
  (k,v)=>v===undefined?store[k]??null:(store[k]=v),books,['study','work'],x=>x,()=>{},()=>{},()=>{});
assert.deepStrictEqual(api.allTags(),['study','work','imported']);
assert.ok(api.addTag(' Surgery ')&&!api.addTag('surgery')&&!api.addTag('  '));
api.deleteTag('study');
assert.ok(!api.allTags().includes('study'));
assert.deepStrictEqual(books.map(b=>b.tag),['','imported','']);
api.moveTag('imported',-1);
assert.deepStrictEqual(api.allTags(),['imported','work','Surgery']);
api.moveTag('imported',-1);
assert.strictEqual(api.allTags()[0],'imported');
api.toggleSolo('work'); assert.deepStrictEqual(api.soloTags(),['work']);
api.deleteTag('work'); assert.deepStrictEqual(api.soloTags(),[]);
console.log('ok categories');

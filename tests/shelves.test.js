// Run: node tests/shelves.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-library.js'),'utf8');
const pack=new Function(src.slice(src.indexOf('function packShelves('),src.indexOf('/* Books slide from'))+';return packShelves')();
const books=n=>Array.from({length:n},(_,i)=>i);
const shape=s=>s.map(shelf=>shelf.map(c=>c.x+':'+c.books.length));
const sets=[['a',books(5)],['b',books(3)],['c',books(2)],['',books(2)]];
assert.deepStrictEqual(shape(pack(sets,330,'')),[['a:5','b:3'],['c:2'],[':2']]);
assert.deepStrictEqual(shape(pack(sets,330,'b')),[['a:5'],['b:3'],['c:2'],[':2']]);
assert.deepStrictEqual(shape(pack([['a',books(20)]],330,'a')),[['a:15'],['a:5']]);
assert.deepStrictEqual(pack([],330,''),[]);
assert.deepStrictEqual(shape(pack([['a',books(15)]],330,'')),[['a:15']]); // 15 are squeezed, not split
console.log('ok shelves');

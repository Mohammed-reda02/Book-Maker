// Run: node tests/shelves.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-library.js'),'utf8');
const pack=new Function(src.slice(src.indexOf('function packShelves('),src.indexOf('/* Books slide from'))+';return packShelves')();
const pair=new Function(src.slice(src.indexOf('function pairHalves('),src.indexOf('/* Books slide from'))+';return pairHalves')();
const books=n=>Array.from({length:n},(_,i)=>i);
const shape=s=>s.map(shelf=>shelf.map(c=>c.x+':'+c.books.length));
const sign=x=>x?96:0;
const sets=[['a',books(2)],['b',books(3)],['c',books(9)],['',books(2)]];
// small categories share a shelf, with each other and with uncategorised books
assert.deepStrictEqual(shape(pack(sets,342,[],sign)),[['a:2','b:3'],['c:9',':2']]);
assert.deepStrictEqual(shape(pack(sets,342,['b'],sign)),[['a:2'],['b:3'],['c:9',':2']]);
// more than 15 splits, and the rest shares; an own-shelf category never splits
assert.deepStrictEqual(shape(pack([['a',books(18)],['b',books(2)]],342,[],sign)),[['a:15'],['a:3','b:2']]);
assert.deepStrictEqual(shape(pack([['a',books(30)]],342,['a'],sign)),[['a:30']]);
assert.deepStrictEqual(pack([],342,[]),[]);
// wide screens: no 15-book limit, and a category carries on to fill the shelf
assert.deepStrictEqual(shape(pack([['a',books(20)],['b',books(20)]],1000,[],sign,true)),[['a:20','b:7'],['b:13']]);
// halves pair up in order; one too long for a half takes a whole shelf
const part=n=>[{books:books(n)}];
assert.deepStrictEqual(pair([part(5),part(5),part(40),part(3)],360).map(r=>r.map(s=>s.length?s[0].books.length:0)),[[5,5],[40],[3,0]]);
console.log('ok shelves');

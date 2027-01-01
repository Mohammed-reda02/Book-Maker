// Run: node tests/book-move.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-library.js'),'utf8');
const code=src.slice(src.indexOf('function moveBook('),src.indexOf('/* One bookcase.'));
const books=[{id:1,tag:'a'},{id:2,tag:'a'},{id:3,tag:'b'}], no=()=>{};
const move=new Function('books','snap','touch','render','toast','t','tagName',code+';return moveBook')(books,no,no,no,no,x=>x,x=>x);
const ids=()=>books.map(b=>b.id).join();
move(books[0],2,true); assert.strictEqual(ids(),'2,1,3');
move(books[2],2,false); assert.strictEqual(ids(),'3,2,1'); assert.strictEqual(books[0].tag,'a'); // takes the target's category
move(books[0],99,true); move(books[0],3,true); assert.strictEqual(ids(),'3,2,1'); // unknown target, or itself
console.log('ok book move');

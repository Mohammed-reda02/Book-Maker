// Run: node tests/import-ids.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-io.js'),'utf8');
const start=src.indexOf('function uniqueImportedBooks(');
const end=src.indexOf('/* Import only ever adds books;',start);
assert.ok(start>=0&&end>start,'import ID helper must exist');
let sequence=0;
const uniqueImportedBooks=new Function('uid',src.slice(start,end)+';return uniqueImportedBooks')(
  ()=> 'generated-'+(++sequence)
);
const makeBook=(id,chapterId,blockId)=>({
  id,cover:{title:id},chapters:[{id:chapterId,title:'Chapter',blocks:[{id:blockId,type:'paragraph',text:'Text'}]}],
  marks:[blockId]
});
const existing=[makeBook('book-1','chapter-1','block-1')];
const collision=makeBook('book-1','chapter-2','block-2');
const imported=uniqueImportedBooks([collision],existing);
assert.strictEqual(imported[0],collision);
assert.notStrictEqual(collision.id,'book-1','colliding book ID is regenerated');
assert.notStrictEqual(collision.chapters[0].id,'chapter-2','all IDs in a colliding book are regenerated');
assert.notStrictEqual(collision.chapters[0].blocks[0].id,'block-2','block ID is regenerated');
assert.deepStrictEqual(collision.marks,[collision.chapters[0].blocks[0].id],'bookmark references follow the regenerated block ID');
const allIds=[...existing.flatMap(b=>[b.id,...b.chapters.flatMap(c=>[c.id,...c.blocks.map(k=>k.id)])]),
  ...collision.chapters.flatMap(c=>[collision.id,c.id,...c.blocks.map(k=>k.id)])];
assert.strictEqual(new Set(allIds).size,allIds.length,'IDs remain unique across the whole library');
const clean=makeBook('book-2','chapter-3','block-3');
uniqueImportedBooks([clean],existing);
assert.strictEqual(clean.id,'book-2','non-colliding IDs are preserved');
assert.strictEqual(clean.chapters[0].blocks[0].id,'block-3');
console.log('ok imported book IDs, bookmarks and non-colliding imports');

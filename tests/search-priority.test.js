// Run: node tests/search-priority.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-library.js'),'utf8');
const findStart=src.indexOf('function findIn('), searchStart=src.indexOf('function searchBooks(');
const searchEnd=src.indexOf('function searchBox(',searchStart);
assert.ok(findStart>=0&&searchStart>findStart&&searchEnd>searchStart,'search functions must exist');
const isolated=new Function('books','MARKS',
  src.slice(findStart,searchStart)+src.slice(searchStart,searchEnd)+';return searchBooks');
const makeSearch=books=>isolated(books,/[\\u064B-\\u065F\\u0670\\u0640]/);
const block=text=>({id:text,type:'paragraph',text});
const chapter=(title,...blocks)=>({id:title,title,blocks});
const book=(id,title,chapters)=>({id,cover:{title,subtitle:'',author:''},chapters});

const books=[
  book('book-a','needle in book title',[
    chapter('Needle chapter A',block('needle in first block'),block('needle in second block')),
    chapter('Other chapter',block('needle in later chapter'))
  ]),
  book('book-b','Another book',[
    chapter('Needle chapter B',block('needle in another book'))
  ])
];
const hits=makeSearch(books)('needle',false);
assert.deepStrictEqual(hits.map(x=>x.type),[
  'chapter','chapter','content','content','content','content','book'
]);
assert.deepStrictEqual(hits.slice(0,2).map(x=>x.c.id),['Needle chapter A','Needle chapter B']);
assert.deepStrictEqual(hits.slice(2,6).map(x=>[x.b.id,x.c.id,x.k.text]),[
  ['book-a','Needle chapter A','needle in first block'],
  ['book-a','Needle chapter A','needle in second block'],
  ['book-a','Other chapter','needle in later chapter'],
  ['book-b','Needle chapter B','needle in another book']
]);
assert.strictEqual(hits[6].b.id,'book-a','book metadata remains searchable after chapter content');
const contentOnly=makeSearch([book('only','No title match',[chapter('No chapter match',block('needle only in content'))])])('needle',false);
assert.deepStrictEqual(contentOnly.map(x=>x.type),['content']);
console.log('ok search priority, original ordering, and fallback');

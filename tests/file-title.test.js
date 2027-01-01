// Run: node tests/file-title.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-io.js'),'utf8');
const title=new Function(src.match(/const titleFromFile=.*\n/)[0]+'return titleFromFile')();
assert.strictEqual(title('10_-_Seborrheic_Blepharitis.md'),'10 - Seborrheic Blepharitis');
assert.strictEqual(title('الجفن v1.2.txt'),'الجفن v1.2');
console.log('ok file title');

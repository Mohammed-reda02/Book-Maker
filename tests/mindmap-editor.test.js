// Run: node tests/mindmap-editor.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const start=src.indexOf('function mindmapEntries');
const end=src.indexOf('function mindmapEditorTools',start);
const api=new Function(src.slice(start,end)+';return {mindmapEntries,mindmapAddNode,mindmapDeleteNode}')();
const source=[
  'mindmap',
  '  root((Central idea))',
  '    Study',
  '      Reading',
  '      Writing',
  '    Work',
  '      Planning',
  '    Life'
].join('\n');
const entries=api.mindmapEntries(source);
assert.deepStrictEqual(entries.map(x=>[x.label,x.depth]),[
  ['Central idea',0],['Study',1],['Reading',2],['Writing',2],
  ['Work',1],['Planning',2],['Life',1]
]);
const study=entries.find(x=>x.label==='Study');
const added=api.mindmapAddNode(source,study.index,'Speaking');
assert.ok(added.includes('      Speaking'));
assert.ok(added.indexOf('      Speaking')>added.indexOf('      Writing'));
const deleted=api.mindmapDeleteNode(added,study.index);
assert.ok(!deleted.includes('Study'));
assert.ok(!deleted.includes('Reading'));
assert.ok(!deleted.includes('Writing'));
assert.ok(!deleted.includes('Speaking'));
assert.ok(deleted.includes('  Work'));
assert.strictEqual(api.mindmapDeleteNode(source,entries[0].index),source);
console.log('ok mindmap hierarchy, add child, delete subtree, protect root');

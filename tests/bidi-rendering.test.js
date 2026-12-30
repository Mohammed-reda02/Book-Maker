// Run: node tests/bidi-rendering.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const helpers=src.slice(src.indexOf('const strongDirection'),src.indexOf('const TERM'));
const h=(tag,attrs={},...children)=>({tag,attrs,children});
const api=new Function('h','ARABIC',helpers+';return {rich,firstStrongDirection}')(h,/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/);
const cases=[
  ['→ PSA 5-alpha (مثال) — العلاج','ltr'],
  ['✓ (English / Latin) ثم العربية','ltr'],
  ['العلاج (PSA 5-alpha) — مثال','rtl'],
  ['#2 — علاج عربي / PSA','rtl'],
  ['(A/B) → اختبار PSA','ltr'],
  ['★ علاج عربي — PSA 5-alpha','rtl']
];
for(const [value,direction] of cases){
  assert.strictEqual(api.firstStrongDirection(value),direction,'first strong direction: '+value);
  const out=api.rich(value);
  assert.strictEqual(out.length,1,'keep mixed scripts in one isolated fragment');
  assert.strictEqual(out[0].tag,'bdi');
  assert.strictEqual(out[0].attrs.dir,'auto');
  assert.strictEqual(out[0].children[0],value,'do not reorder, drop or split source characters');
}
console.log('ok mixed Arabic/Latin text, leading symbols, brackets, punctuation and numbers');

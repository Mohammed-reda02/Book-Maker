// Run: node tests/illustration-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const app=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'..','styles-editor.css'),'utf8');

// The cap belongs to each illustration's aspect ratio, never to a fixed column count.
const start=app.indexOf('function illustrationWidth('),end=app.indexOf('function sizeIllustrationBlock(',start);
assert.ok(start>=0&&end>start,'illustration width helper exists');
const widthFor=new Function(app.slice(start,end)+';return illustrationWidth')();
assert.strictEqual(widthFor(200,500),240,'portrait drawings get a narrower individual cap');
assert.strictEqual(widthFor(300,300),300,'square drawings get a medium individual cap');
assert.strictEqual(widthFor(640,210),360,'wide drawings get a wider individual cap');

assert.ok(app.includes("className:'illustration'"),'uploaded images are marked as illustrations');
assert.ok(app.includes("className:'diagram-wrap illustration'"),'raw SVG drawings are marked as illustrations');
assert.ok(app.includes('img.naturalWidth')&&app.includes('img.naturalHeight'),'uploaded image dimensions are measured after load');

assert.ok(css.includes('.blocks.cols:has(.illustration){column-count:1'), 'illustration chapters leave text multi-columns');
assert.ok(css.includes('.sec-body:has(> .block .illustration){display:flex;flex-wrap:wrap'), 'illustrations use adaptive wrapping');
assert.ok(css.includes('flex:0 1 var(--drawing-max-width,360px)'), 'each drawing controls its own flex width');
assert.ok(css.includes('flex-basis:100%'), 'phone illustrations occupy separate rows');
assert.ok(!css.includes('.blocks.cols:has(figure){column-count:1'), 'old forced single-column rule is removed');

console.log('ok adaptive per-illustration widths, flexible rows, and one-per-row phone layout');

// Run: node tests/illustration-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const app=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'..','styles-editor.css'),'utf8');

// The cap belongs to each illustration's aspect ratio, never to a fixed column count.
const start=app.indexOf('function illustrationWidth('),end=app.indexOf('function sizeIllustrationBlock(',start);
assert.ok(start>=0&&end>start,'illustration width helper exists');
const widthFor=new Function(app.slice(start,end)+';return illustrationWidth')();
assert.strictEqual(widthFor(200,500),220,'portrait drawings get a narrower individual cap');
assert.strictEqual(widthFor(300,300),280,'square drawings get a medium individual cap');
assert.strictEqual(widthFor(640,210),360,'wide drawings get a wider individual cap');

assert.ok(app.includes("className:'illustration'"),'uploaded images are marked as illustrations');
assert.ok(app.includes("className:'diagram-wrap illustration'"),'raw SVG drawings are marked as illustrations');
assert.ok(app.includes("root.querySelectorAll(':scope > rect')"),'SVG top-level panel backgrounds are detected');
assert.ok(app.includes('panels.length>1'),'multi-panel SVGs are split into separate crops');
assert.ok(app.includes("className:'illustration-panel'"),'each detected SVG panel becomes its own layout item');
assert.ok(app.includes("clone.setAttribute('viewBox',[p.x,p.y,p.w,p.h].join(' '))"),'each panel is cropped using its own original SVG coordinates');
assert.ok(css.includes('.block .illustration.illustration-panels{')&&css.includes('display:flex;flex-wrap:wrap'),'the panel wrapper owns its own wrapping layout');
assert.ok(!css.includes('illustration-panels{display:contents}'),'panel layout does not depend on display:contents');
assert.ok(css.includes('.illustration-panel{')&&css.includes('flex:0 1 var(--drawing-max-width,360px)'),'each SVG panel has its own capped width');
assert.ok(app.includes('img.naturalWidth')&&app.includes('img.naturalHeight'),'uploaded image dimensions are measured after load');

assert.ok(css.includes('.blocks.cols:has(.illustration){column-count:1'), 'illustration chapters leave text multi-columns');
assert.ok(css.includes('.block .illustration.illustration-panels{')&&css.includes('display:flex;flex-wrap:wrap'), 'panel wrapper uses adaptive wrapping independently of its ancestors');
assert.ok(css.includes('flex:0 1 var(--drawing-max-width,360px)'), 'each drawing controls its own flex width');
assert.ok(css.includes('@media(max-width:900px)')&&css.includes('flex-direction:column'), 'phone and narrow-tablet panels occupy separate rows');
assert.ok(!css.includes('.blocks.cols:has(figure){column-count:1'), 'old forced single-column rule is removed');

console.log('ok adaptive per-illustration widths, flexible rows, and one-per-row phone layout');

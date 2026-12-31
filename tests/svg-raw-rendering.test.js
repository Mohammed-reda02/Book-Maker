// Run: node tests/svg-raw-rendering.test.js
const fs=require('fs');
const assert=require('assert');
const editor=fs.readFileSync('app-editor.js','utf8');
const css=fs.readFileSync('styles-editor.css','utf8');

const rawStart=editor.indexOf("if(/^<svg[\\s>]/i.test(raw)){");
const rawEnd=editor.indexOf("// Flowcharts use the dedicated responsive engine.",rawStart);
assert.ok(rawStart>=0&&rawEnd>rawStart,'raw SVG branch exists');
const rawBranch=editor.slice(rawStart,rawEnd);
assert.ok(rawBranch.includes("className:'diagram-wrap illustration diagram-raw-wrap'"),'raw SVG uses the dedicated single-image wrapper');
assert.strictEqual((rawBranch.match(/className:'svg-drawing'/g)||[]).length,1,'one raw SVG produces exactly one image');
assert.ok(!rawBranch.includes('illustration-panel'),'raw SVG is never split into cropped panels');
assert.ok(!editor.includes('function fitPanelRow('),'shared panel-height equalization is removed');
assert.ok(!editor.includes('function illustrationWidth('),'aspect-ratio width caps are removed');
assert.ok(css.includes('.block .illustration.diagram-raw-wrap .svg-drawing{max-height:none}'),'tall raw SVGs are not clipped by a viewport-height cap');
assert.ok(css.includes('.block .illustration .svg-drawing{width:100%;max-width:100%;height:auto;'),'raw SVG scales proportionally to the available width');
console.log('ok raw SVG remains one complete, proportionally scaled image; no panel splitting or shared panel height');

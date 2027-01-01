// Run: node tests/illustration-layout.test.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const app=fs.readFileSync(path.join(__dirname,'..','app-editor.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'..','styles-editor.css'),'utf8');

// A supplied SVG stays one image: splitting it into panels duplicated overlapping artwork.
assert.ok(app.includes("className:'diagram-wrap illustration diagram-raw-wrap'"),'raw SVG drawings are marked as illustrations');
assert.ok(!app.includes("className:'illustration-panel'"),'SVG drawings are not split into panels');
assert.ok(app.includes("className:'illustration'"),'uploaded images are marked as illustrations');

// Drawings sit side by side on large screens and keep their own row below that.
assert.ok(css.includes('@media(min-width:700px)')&&css.includes('flex-basis:240px;max-width:340px'),'tablets and large screens place consecutive drawings side by side');
assert.ok(css.includes('.blocks.cols:has(.illustration){column-count:1'),'illustration chapters leave text multi-columns');
assert.ok(!css.includes('.blocks.cols:has(figure){column-count:1'),'old forced single-column rule is removed');

console.log('ok one image per drawing, side by side on large screens');

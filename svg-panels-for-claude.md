# مهمة لكلود — رسم الـ SVG في Book-Maker

## الفرع

اشتغل على `V2`. الملفين اللي هيتغيروا:

- `app-editor.js`
- `styles-editor.css`

مفيش أي تغيير في ملفات الكتب (`.md`) ولا في `data.js`.

---

# ١) صف الرسمات: نفس الطول، العرض بيتغير

## المطلوب

- **تابلت ولابتوب:** الرسمات في صف واحد، كلهم بنفس الارتفاع، وكل واحدة بعرضها على قد نسبتها، فالطول يبدأ وينتهي مع بعض.
- **فون:** رسمة واحدة في الصف، بعرض المحتوى كامل.

## قبل — `styles-editor.css` (حوالين سطر 140)

```css
.block .illustration.illustration-panels{
  display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),420px));
  justify-content:center;align-items:start;gap:16px;width:100%;max-width:100%;margin:0;text-align:center
}
.illustration-panel{
  display:flex;justify-self:center;justify-content:center;align-items:flex-start;
  width:100%;max-width:min(100%,var(--drawing-max-width,420px));min-width:0;margin:0;text-align:center
}
.illustration-panel .svg-drawing{
  display:block;width:100%;max-width:100%;height:auto;max-height:55vh;
  object-fit:contain;margin-inline:auto
}
```

## بعد

```css
/* Each detected SVG panel is its own item. In one row every panel shares the same
   height and keeps its own proportions, so the widths differ and the drawings all
   start and end on the same line. A narrow screen drops to one panel per row. */
.block .illustration.illustration-panels{
  display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;
  gap:16px;width:100%;max-width:100%;margin:0;text-align:center
}
.illustration-panel{
  display:flex;justify-content:center;align-items:flex-start;
  height:var(--row-h,auto);width:auto;max-width:100%;min-width:0;margin:0;text-align:center
}
.illustration-panel .svg-drawing{
  display:block;height:100%;width:auto;max-width:100%;
  object-fit:contain;object-position:top center;margin-inline:auto
}
@media(max-width:760px){
  .illustration-panel{height:auto;width:100%}
  .illustration-panel .svg-drawing{height:auto;width:100%}
}
```

## قبل — `app-editor.js`، آخر بلوك في فرع البانلات

```js
        return h('div',{className:'illustration illustration-panels',
          style:'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),360px));justify-content:center;align-items:start;gap:16px;width:100%;max-width:100%;'},
          items);
```

## بعد

```js
        const row=h('div',{className:'illustration illustration-panels'},items);
        fitPanelRow(row,panels.map(p=>p.w/p.h));
        return row;
```

## الدالة الجديدة

حطها في `app-editor.js` جنب `illustrationWidth()` (حوالين سطر 873)، أو في أي مكان قبل `diagramSvg`:

```js
/* One row of panels shares one height; each panel keeps its own proportions, so the
   widths differ and every drawing starts and ends on the same line. The height is
   the largest that still lets the whole row fit the page width. */
function fitPanelRow(row,aspects){
  if(!aspects||!aspects.length)return;
  const GAP=16,MIN_H=200,MAX_H=460;
  const fit=()=>{
    const width=row.clientWidth;
    if(!width)return;
    const sum=aspects.reduce((a,b)=>a+b,0);
    const height=Math.max(MIN_H,Math.min(MAX_H,(width-GAP*(aspects.length-1))/sum));
    row.style.setProperty('--row-h',height+'px');
  };
  fit();
  if(typeof ResizeObserver==='undefined')return;
  let last=0;
  new ResizeObserver(()=>{
    const width=row.clientWidth;
    if(Math.abs(width-last)<2)return;
    last=width;fit();
  }).observe(row);
}
```

`fitPanelRow` بتحسب الارتفاع اللي يخلي مجموع العروض = عرض الصفحة:

`height = (pageWidth - 16×(n-1)) / Σ(panelWidth/panelHeight)`

وبتحطها في `--row-h` على الصف. الـ CSS بيخلي كل صورة `height:100%; width:auto`، فالعرض بيتحسب لوحده من نسبة كل رسمة.

---

# ٢) باج: البانلات بتطلع فاضية

## المشكلة

`diagramSvg()` بتقسّم أي `<svg>` فيه أكتر من بانل لصور منفصلة، وكل بانل بياخد العناصر اللي بتتقاطع معاه.

بس `getBBox()` بيرجّع إحداثيات العنصر **في مساحته الخاصة، من غير الـ transform بتاعه**. فـ `<g transform="translate(310,70)">` بيرجّع `x = 24..331` بدل `334..641`.

النتيجة: البانل التالت بيطلع فاضي تمامًا، لأن مجموعته إحداثياتها 40..184 ومش بتوصل للبانل اللي بيبدأ من 770.

## قبل — `app-editor.js`، جوه `diagramSvg()`، بلوك قياس `childBounds`

```js
          childBounds=[...measureRoot.children].map(child=>{
            try{
              const b=child.getBBox();
              return {x:b.x,y:b.y,w:b.width,h:b.height};
            }catch(_){return null}
          });
```

## بعد

```js
          // getBBox() reports an element in its own coordinate space, so a
          // <g transform="translate(...)"> comes back with the coordinates it had
          // before the move. Measure the painted box instead and map it back into
          // viewBox units, so a group lands in the panel it is actually drawn in.
          const hostRect=measureRoot.getBoundingClientRect();
          const scaleX=vw/(hostRect.width||vw),scaleY=vh/(hostRect.height||vh);
          childBounds=[...measureRoot.children].map(child=>{
            try{
              const r=child.getBoundingClientRect();
              return {
                x:vx+(r.left-hostRect.left)*scaleX,
                y:vy+(r.top-hostRect.top)*scaleY,
                w:r.width*scaleX,
                h:r.height*scaleY
              };
            }catch(_){return null}
          });
```

---

# معايير القبول

## أ) الرسمة اللي فيها ٣ بانلات (Anal fissure)

- **لابتوب (1400px):** التلاتة في صف واحد، نفس الارتفاع بالظبط، البانل الأول أضيق من التانيين (لأنه طولي)، وكلهم بيبدأوا وينتهوا على نفس الخط.
- **تابلت (900px):** نفس الشكل، الصف بيضيق بس.
- **فون (390px):** كل رسمة لوحدها في صف، بعرض الشاشة كامل.
- التلات بانلات فيهم محتواهم. مفيش بانل فاضي.

## ب) أي رسمة تانية

- الرسمة اللي فيها بانل واحد: بتفضل زي ما هي، بعرض المحتوى.

---

# ملاحظات

- غيّر رقم `760` في `@media(max-width:760px)` لو عايز الفون يبقى صف واحد عند عرض تاني.
- `MAX_H=460` أقصى ارتفاع للصف. لو عايز الرسمات أكبر على اللابتوب، زوّده.
- بعد التعديل اعمل hard refresh، أو غيّر رقم الكاش في `sw.js`، عشان الـ service worker ميفضلش على النسخة القديمة.

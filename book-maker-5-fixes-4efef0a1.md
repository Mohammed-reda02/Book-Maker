# Book Maker — ٥ تعديلات جاهزة للتنفيذ

**إيه اللي كل تعديل بيحله:** التعديلات ١ و٢ بيصلحوا قلب الأسطر المختلطة عربي/لاتيني في القارئ (سطر يبدأ بكلمة لاتينية كان بيتقلب كله LTR، والكلام بين `' '` كان بيطلع نص عادي). التعديل ٣ بيصلح المايند ماب: صناديق بعرض السطر الكامل لنص قصير، وخط أصغر من خط المحتوى، ونص مش في وسط الصندوق. التعديل ٤ بيمنع رسمتين إنهم يبقوا جنب بعض في فصل بعمودين. التعديل ٥ بيكبّر صفحة الكتب على اللاب والتابلت بدل ما تفضل بمقاس موبايل.

**الملفات المتغيرة:** `styles-editor.css` · `styles-reader.css` · `styles-base.css` · `app-editor.js` · `app-reader.js` · `app-library.js` — ومفيش أي حاجة تانية اتلمست.

**الاختبارات:** `node tests/*.test.js` كلها بتعدّي بعد التعديلات (categories, diagram-parser, mindmap-editor, mindmap-layout, search-priority, shelves).

---

## ١. اتجاه النص المختلط (RTL/LTR)

**الملف:** `styles-editor.css`
**المكان:** أول قسم «block content, shared by editor, reader and paper pages» (حوالي السطر ٣١)

**المشكلة:** القاعدة القديمة كانت بتحط `unicode-bidi:plaintext` على `p` و`li`، و`plaintext` بيتجاهل `dir` ويستنتج اتجاه السطر من أول حرف قوي — فأي سطر عربي يبدأ بـ inline code أو كلمة لاتينية أو رقم كان بيتقلب LTR بالكامل.

**القديم:**
~~~~css
.block :is(p,li,td,blockquote,.card,.ct,h3,figcaption,[dir=auto]){unicode-bidi:plaintext}
.block :is(p,li,td,blockquote,.card,.ct,h3,figcaption)[dir=auto]{text-align:start}
~~~~

**الجديد:**
~~~~css
/* A paragraph or a list item keeps the direction its own dir attribute names, even when the
   line opens with a Latin word, a number or an inline code: `isolate`, never `plaintext`
   (plaintext re-derives the base direction from the first strong letter and flips the line).
   Headings and table cells are short and self-contained, so they may still auto-detect. */
.block :is(p,li,blockquote,figcaption,.card,.ct){unicode-bidi:isolate}
.block :is(p,li,blockquote,figcaption,.card,.ct)[dir=rtl]{direction:rtl;text-align:right}
.block :is(p,li,blockquote,figcaption,.card,.ct)[dir=ltr]{direction:ltr;text-align:left}
.block :is(h3,td,[dir=auto]){unicode-bidi:plaintext}
.block :is(h3,td,figcaption,.card,.ct)[dir=auto]{text-align:start}
~~~~

`plaintext` فضل بس على `h3` و`td` (العناوين والجداول) زي ما طلبت.

**نفس الملف — سطور القوائم المرقمة/النقطية (حوالي السطر ٤٧):**

**القديم:**
~~~~css
.block ul[dir="rtl"]>li{direction:rtl;text-align:right;unicode-bidi:plaintext}
~~~~

**الجديد:**
~~~~css
.block ul[dir="rtl"]>li{direction:rtl;text-align:right;unicode-bidi:isolate}
.block ul[dir="ltr"]>li{direction:ltr;text-align:left;unicode-bidi:isolate}
~~~~

**نفس الملف — `inline code` والـ bold/italic (`.term`، حوالي السطر ٥٥):**

`display:inline-block` كان بيخلي الكود والكلمة اللاتينية صندوق منفصل، فالنقطتين أو الفاصلة اللي بعدهم كانوا بيتفصلوا عنهم بمسافة، والسطر كان بيتقطع بشكل غريب. بقى `inline` مع `unicode-bidi:isolate`، والـ padding اتقلل من `8px` لـ `.22em` عشان علامة الترقيم تفضل لازقة في اللي قبلها.

**القديم:**
~~~~css
.term{display:inline-block;background:var(--blue-soft);border:1px solid color-mix(in srgb,var(--blue) 30%,var(--card));border-radius:6px;
padding:0 8px;color:var(--blue);font-weight:650;line-height:1.5}
~~~~

**الجديد:**
~~~~css
.term{display:inline;unicode-bidi:isolate;background:var(--blue-soft);border:1px solid color-mix(in srgb,var(--blue) 30%,var(--card));border-radius:6px;
padding:0 .22em;color:var(--blue);font-weight:650;line-height:1.5;-webkit-box-decoration-break:clone;box-decoration-break:clone}
~~~~

> **ملاحظة:** `bdi` اللي بيتولّد في `app-editor.js` (`rich()` و`highlighted()`) سايب زي ما هو — هو أصلاً بيلفّ الكلام اللاتيني والكود في `<bdi>`، والقاعدة `.block bdi{unicode-bidi:isolate}` موجودة. المشكلة كانت في `plaintext` على الأب مش في الـ `bdi`.

---

## ٢. الكلام اللي بين علامات `' '`

**إيه اللي الكود الحالي بيعمله بالظبط:** مفيش أي حاجة. `MARKED` في `app-editor.js` كان بيعرف `**bold**` و`*italic*` و`` `code` `` بس، فأي كلام بين `' '` كان بيطلع نص عادي بخط المحتوى وبدون تظليل (اتأكدت من الرندر قبل التعديل: `'sharp agonizing pain'` طلع نص عادي).

**الملف:** `app-editor.js` — السطر اللي فيه `const MARKED=`

**القديم:**
~~~~js
const MARKED=/(\*\*[^*\n]+?\*\*|(?<!\*)\*[^*\n]+?\*(?!\*)|`[^`\n]+`)/g;
~~~~

**الجديد:**
~~~~js
/* bold, italic, inline code, and a phrase the author wrapped in ' ' or ‘ ’ */
const MARKED=/(\*\*[^*\n]+?\*\*|(?<!\*)\*[^*\n]+?\*(?!\*)|`[^`\n]+`|(?<![\p{L}\p{N}])'[^'\n]{1,120}'(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])‘[^’\n]{1,120}’(?![\p{L}\p{N}]))/gu;
~~~~

**نفس الملف — دالة `inline()` كاملة بالنسخة الجديدة:**

~~~~js
function inline(x,rtl=isRtl(x)){
  let shade=0;
  const highlighted=part=>{
    // text the author put between quotes takes the ADLaM Display face and its own highlight
    if(part.length>2&&(/^'[^']*'$/.test(part)||/^‘[^’]*’$/.test(part)))
      return h('bdi',{className:'term term-quote',dir:isRtl(part)?'rtl':'ltr'},part);
    const code=part.startsWith('`')&&part.endsWith('`');
    const value=code?part.slice(1,-1):part.replace(/^\*\*?|\*\*?$/g,'');
    const english=code&&/[A-Za-zÀ-ɏ]/.test(value);
    return h('bdi',{className:'term '+(english?'term-en':'hl-'+(shade++%6)),dir:english?'ltr':'auto'},value);
  };
  return x.split(MARKED).flatMap((part,i)=>i%2?highlighted(part):inlineRest(part,rtl,highlighted));
}
~~~~

**الملف:** `styles-editor.css` — بعد `.term-en`

**القديم:**
~~~~css
.term-en{font-family:"ADLaM","Inter",sans-serif;direction:ltr;unicode-bidi:isolate;
background:#fff0ad;border-color:#e5c45a;color:#493711;font-weight:700}
~~~~

**الجديد:**
~~~~css
.term-en{font-family:"ADLaM","Inter",sans-serif;direction:ltr;unicode-bidi:isolate;
background:#fff0ad;border-color:#e5c45a;color:#493711;font-weight:700}
/* text between ' ' or ‘ ’ takes the ADLaM Display face and its own highlight, whatever the line does */
.term-quote{font-family:"ADLaM","Inter",sans-serif;font-weight:400;unicode-bidi:isolate;
background:var(--hl-q);border-color:var(--hl-q-line);color:var(--hl-q-ink)}
:root{--hl-q:#bfe8cf;--hl-q-line:#7fc79b;--hl-q-ink:#12402a}
:root[data-mode=dark]{--hl-q:#24563b;--hl-q-line:#3f7f5c;--hl-q-ink:#d7f5e2}
.sheet{--hl-q:#cdeed8;--hl-q-line:#86c9a1;--hl-q-ink:#12402a}
~~~~

> الخط: `ADLaM Display` متسجّل أصلاً في `styles-base.css` كـ `@font-face` من `prototype/fonts/adlam.woff2` (نفس الـ `fonts/ADLaMDisplay-Regular.ttf`، مضموم). عربي مالوش glyphs في ADLaM، فالكلام العربي بين `' '` بياخد التظليل الأخضر ويرجع لخط Cairo تلقائيًا — ده سلوك المتصفح ومش عيب.

---

## ٣. المايند ماب

**الملف:** `app-editor.js` — دالة `diagramSvg()` كاملة بالنسخة الجديدة.

**اللي اتغير جواها (٤ حاجات):**
1. **القياس:** `measure()` بقى بيقيس بخط المحتوى وحجمه (`textFont = fontPx` للمايند ماب، و`.84` للـ flowchart زي الأول).
2. **حجم المستطيل:** كل صندوق بقى بيتحسب من كلامه هو — عرض = عرض أطول سطر بعد اللف + هامش أمان من الناحيتين، بارتفاع أدنى `fontPx*2.2`، ومش بيعدي المساحة اللي الصفحة سايباها.
3. **شكل العرض (هجين):** الشجرة العمودية بقت بتحط أولاد الأب اللي كلهم أوراق على **صف واحد جنب بعض** لو المساحة تكفي (نفس فكرة العرض القديم المضغوط)، ولو ما تكفيش (أو واحد منهم عنده أولاد) يرجع للقائمة العمودية. كمان الصف المضغوط بيضغط المسافات شوية (بحد أدنى `scale >= .72`) بدل ما يلفّ سطر تاني.
4. **النص:** في وسط المستطيل أفقيًا ورأسيًا (`text-anchor:middle` + توسيط رأسي)، وهامش أمان حقيقي بين النص والحدود (`margin`)، والعرض بيتكيّف مع عرض الجهاز (`layoutWidth` جاي من `clientWidth`).

**القديم (أول جزء اتغير — القياس):**
~~~~js
  let canvas=null,ctx=null;
  try{canvas=document.createElement('canvas');ctx=canvas.getContext('2d');if(ctx)ctx.font='600 '+(fontPx*.84)+'px '+(getComputedStyle(document.body).fontFamily||'sans-serif')}catch(_){}
  const measure=s=>ctx?ctx.measureText(s).width:s.length*fontPx*.52;
~~~~

**الجديد:**
~~~~js
  // A mind map is drawn in the book's own content face at the content size, so it is measured
  // at that size; a flowchart keeps its smaller label size.
  const textFont=mind?fontPx:fontPx*.84;
  let canvas=null,ctx=null;
  try{canvas=document.createElement('canvas');ctx=canvas.getContext('2d');if(ctx)ctx.font=(mind?'400 ':'600 ')+textFont+'px '+(getComputedStyle(document.body).fontFamily||'sans-serif')}catch(_){}
  const measure=s=>ctx?ctx.measureText(s).width:s.length*textFont*.52;
~~~~

**الدالة كاملة (استبدل من `function diagramSvg(source,availableWidth,fontSize,observe=true){` لحد آخر `}` قبل تعليق `/* One content model`):**

~~~~js
function diagramSvg(source,availableWidth,fontSize,observe=true){
  // A raw SVG drawing is shown as an image: the browser then runs no script and loads nothing from outside.
  let raw=String(source||'').trim().replace(/^```svg\s*|\s*```$/gi,'').replace(/^(?:\s*<(?:\?xml|!)[^>]*>)*\s*/i,'').replace(/\p{Surrogate}/gu,'');
  if(/^<svg[\s>]/i.test(raw)){
    const tag=raw.match(/^<svg[^>]*>/i)?.[0]||'';
    const box=tag.match(/\sviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
      ||[null,tag.match(/\swidth\s*=\s*["']([\d.]+)/i)?.[1],tag.match(/\sheight\s*=\s*["']([\d.]+)/i)?.[1]];
    if(!/\sxmlns\s*=/i.test(tag))raw=raw.replace(/^<svg/i,'<svg xmlns="http://www.w3.org/2000/svg"');
    // the ratio is set up front so paper pages measure the right height before the image loads
    return h('div',{className:'diagram-wrap'},h('img',{className:'svg-drawing',alt:'SVG',
      src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(raw),style:box[1]&&box[2]?'aspect-ratio:'+box[1]+'/'+box[2]:''}));
  }
  const ns='http://www.w3.org/2000/svg';
  const svg=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));return n};
  const clean=s=>String(s||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/?b>/gi,'').replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  const lines=String(source||'').split(/\r?\n/),nodes=new Map(),edges=[],edgeKeys=new Set();
  const layoutWidth=Math.max(280,Math.min(1200,Number(availableWidth)||document.documentElement?.clientWidth||720));
  let inheritedFont=14;
  try{inheritedFont=parseFloat(getComputedStyle(document.querySelector('.reader')||document.querySelector('.page')||document.body).fontSize)||14}catch(_){}
  const fontPx=Math.max(11,Math.min(40,Number(fontSize)||inheritedFont));
  const makeMindWrap=(root,mode)=>{
    const wrap=h('div',{className:'diagram-wrap '+mode,style:'font-size:inherit'},root);
    if(!observe||typeof ResizeObserver==='undefined')return wrap;
    let lastWidth=0,lastFont=0,ro=null,mo=null,busy=false;
    const refresh=()=>{
      if(busy)return;
      if(!wrap.isConnected){ro?.disconnect();mo?.disconnect();return}
      const w=Math.max(280,Math.min(1200,wrap.clientWidth||layoutWidth));
      let fs=fontPx;try{fs=parseFloat(getComputedStyle(wrap).fontSize)||fontPx}catch(_){}
      if(Math.abs(w-lastWidth)<3&&Math.abs(fs-lastFont)<.5)return;
      lastWidth=w;lastFont=fs;busy=true;
      try{const fresh=diagramSvg(source,w,fs,false);wrap.className=fresh.className;wrap.replaceChildren(...fresh.childNodes)}
      finally{busy=false}
    };
    ro=new ResizeObserver(refresh);ro.observe(wrap);
    // boxes are sized by measuring the text, so measure again once the web fonts have arrived
    document.fonts?.ready.then(()=>{if(wrap.isConnected){lastWidth=0;refresh()}});
    const target=wrap.closest('.reader')||wrap.closest('.page')||wrap.parentElement;
    if(typeof MutationObserver!=='undefined'&&target){mo=new MutationObserver(refresh);mo.observe(target,{attributes:true,attributeFilter:['style','class']})}
    return wrap;
  };
  const add=(id,label=id,shape='rect',classes=[])=>{
    if(!nodes.has(id))nodes.set(id,{id,label:clean(label),shape,classes:[...classes]});
    else{
      const node=nodes.get(id);
      if(label!==id)node.label=clean(label);
      node.classes.push(...classes);
    }
  };
  const link=(a,b,label='')=>{const key=a+'\u0000'+b;if(!edgeKeys.has(key)){edgeKeys.add(key);edges.push([a,b,clean(label),{}])}};
  const mind=lines.some(x=>/^\s*mindmap\s*$/i.test(x));
  const classDefs=new Map(),nodeStyles=new Map(),nodeClasses=new Map(),edgeStyles=new Map();
  const safeColor=value=>{
    const color=String(value||'').trim().toLowerCase();
    return /^(?:#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|red|green|blue|yellow|orange|purple|pink|black|white|gray|grey|teal|cyan|magenta|navy|maroon|lime|olive|aqua|fuchsia|silver|transparent)$/.test(color)?color:null;
  };
  const parseStyle=value=>{
    const result={};
    for(const item of String(value||'').split(',')){
      const m=item.trim().match(/^(fill|stroke|color)\s*:\s*(#[0-9a-fA-F]{3,4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|[a-zA-Z]+)$/);
      if(!m)continue;
      const color=safeColor(m[2]);
      if(color&&(color!=='transparent'||m[1]==='fill'))result[m[1]]=color;
    }
    return result;
  };
  // Read Mermaid style directives first, so class declarations can appear before or after nodes.
  for(const raw of lines){
    const line=raw.trim();
    let m=line.match(/^classDef\s+([\w-]+)\s+(.+)$/i);
    if(m){classDefs.set(m[1],parseStyle(m[2]));continue}
    m=line.match(/^style\s+([\w-]+)\s+(.+)$/i);
    if(m){nodeStyles.set(m[1],{...(nodeStyles.get(m[1])||{}),...parseStyle(m[2])});continue}
    m=line.match(/^class\s+([\w,-]+)\s+([\w-]+)\s*;?$/i);
    if(m){for(const id of m[1].split(',')){if(!nodeClasses.has(id))nodeClasses.set(id,[]);nodeClasses.get(id).push(m[2])}continue}
    m=line.match(/^linkStyle\s+(default|[\d,]+)\s+(.+)$/i);
    if(m){
      const style=parseStyle(m[2]);
      if(m[1].toLowerCase()==='default')edgeStyles.set('default',style);
      else for(const index of m[1].split(',').map(Number))if(Number.isInteger(index)&&index>=0)edgeStyles.set(index,style);
    }
  }
  const classesFor=id=>nodeClasses.get(id)||[];
  const styleForNode=node=>{
    const style={};
    for(const name of node.classes||[])Object.assign(style,classDefs.get(name)||{});
    for(const name of classesFor(node.id))Object.assign(style,classDefs.get(name)||{});
    Object.assign(style,nodeStyles.get(node.id)||{});
    return style;
  };
  if(mind){
    const stack=[];
    for(const raw of lines){
      if(!raw.trim()||/^\s*mindmap\s*$/i.test(raw)||/^\s*(?:classDef|style|class|linkStyle)\s+/i.test(raw))continue;
      const indent=(raw.match(/^\s*/)||[''])[0].replace(/\t/g,'  ').length;
      const depth=Math.floor(indent/2),id='m'+nodes.size;
      const content=raw.trim().replace(/^[+*\-]\s*/,'');
      const classMatch=content.match(/:::([\w-]+)$/),classNames=classMatch?[classMatch[1]]:[];
      const label=content.replace(/:::[\w-]+$/,'').replace(/^[A-Za-z0-9_-]+\(\((.*)\)\)$/,'$1');
      add(id,label,'rect',classNames);
      while(stack.length>depth)stack.pop();
      if(stack.length)link(stack[stack.length-1],id);
      stack[depth]=id;
    }
  }else{
    for(const raw of lines){
      const line=raw.trim();
      if(!line||/^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b/i.test(line)||line.startsWith('%%')||
        /^(?:classDef|style|class|linkStyle)\s+/i.test(line))continue;
      for(const m of line.matchAll(/([A-Za-z]\w*):::([\w-]+)/g)){
        if(!nodeClasses.has(m[1]))nodeClasses.set(m[1],[]);
        nodeClasses.get(m[1]).push(m[2]);
        add(m[1]);
      }
      const sourceLine=line.replace(/:::([\w-]+)/g,'');
      for(const m of sourceLine.matchAll(/([A-Za-z]\w*)\s*\{\s*"([^"]*)"\s*\}/g))add(m[1],m[2],'diamond');
      for(const m of sourceLine.matchAll(/([A-Za-z]\w*)\s*\[\s*"([^"]*)"\s*\]/g))add(m[1],m[2],'rect');
      for(const m of sourceLine.matchAll(/([A-Za-z]\w*)\s*\(\s*"([^"]*)"\s*\)/g))add(m[1],m[2],'round');
      // Drop node shapes, then split chains like A -->|Yes| B --> C into id,label,id,label,id.
      const parts=sourceLine.replace(/([A-Za-z]\w*)\s*(?:\{\s*"[^"]*"\s*\}|\[\s*"[^"]*"\s*\]|\(\s*"[^"]*"\s*\))/g,'$1').split(/\s*-->\s*(?:\|([^|]*)\|)?\s*/);
      for(let i=2;i<parts.length;i+=2){
        const from=parts[i-2].match(/^[A-Za-z]\w*/),to=parts[i].match(/^[A-Za-z]\w*/);
        if(!from||!to)continue;
        add(from[0]);add(to[0]);link(from[0],to[0],(parts[i-1]||'').trim().replace(/^"(.*)"$/,'$1'));
      }
    }
  }
  if(!nodes.size)return h('div',{className:'diagram-fallback',dir:'auto'},'Unsupported Mermaid syntax. Edit the source to use flowchart TD or indented mindmap.');

  const list=[...nodes.values()],incoming=new Map(),outgoing=new Map(),indegree=new Map();
  for(const n of list){incoming.set(n.id,[]);outgoing.set(n.id,[]);indegree.set(n.id,0)}
  for(let edgeIndex=0;edgeIndex<edges.length;edgeIndex++){
    const edge=edges[edgeIndex],a=edge[0],b=edge[1];
    if(!outgoing.has(a)||!incoming.has(b))continue;
    outgoing.get(a).push(b);incoming.get(b).push(a);indegree.set(b,indegree.get(b)+1);
    edge[3]={...(edgeStyles.get('default')||{}),...(edgeStyles.get(edgeIndex)||{})};
  }
  // Longest-path ranks keep every parent above its children, unlike shortest-path BFS.
  const degree=new Map(indegree),queue=list.filter(n=>degree.get(n.id)===0).map(n=>n.id),rank=new Map(list.map(n=>[n.id,0])),topo=[];
  while(queue.length){
    const id=queue.shift();topo.push(id);
    for(const child of outgoing.get(id)){
      rank.set(child,Math.max(rank.get(child),rank.get(id)+1));
      degree.set(child,degree.get(child)-1);
      if(degree.get(child)===0)queue.push(child);
    }
  }
  // A cycle cannot be topologically ranked; retain every node and use a safe BFS fallback.
  if(topo.length!==list.length){
    rank.clear();
    const seen=new Set();
    for(const n of list){
      if(seen.has(n.id))continue;
      rank.set(n.id,0);const q=[n.id];seen.add(n.id);
      while(q.length){const id=q.shift();for(const child of outgoing.get(id)){if(!seen.has(child)){seen.add(child);rank.set(child,(rank.get(id)||0)+1);q.push(child)}}}
    }
  }
  const groups=new Map();
  for(const n of list){const r=rank.get(n.id)||0;if(!groups.has(r))groups.set(r,[]);groups.get(r).push(n)}
  const rankKeys=[...groups.keys()].sort((x,y)=>x-y);
  const order=new Map();
  rankKeys.forEach(r=>order.set(r,groups.get(r).map(n=>n.id)));
  // Barycentric ordering reduces crossings between adjacent levels.
  for(let pass=0;pass<4;pass++){
    for(let ri=1;ri<rankKeys.length;ri++){
      const r=rankKeys[ri],prev=order.get(rankKeys[ri-1]),current=order.get(r);
      const index=new Map(prev.map((id,i)=>[id,i]));
      current.sort((a,b)=>{
        const avg=id=>{const ps=incoming.get(id).filter(x=>index.has(x));return ps.length?ps.reduce((s,x)=>s+index.get(x),0)/ps.length:current.indexOf(id)};
        return avg(a)-avg(b);
      });
    }
  }

  // A mind map is drawn in the book's own content face at the content size, so it is measured
  // at that size; a flowchart keeps its smaller label size.
  const textFont=mind?fontPx:fontPx*.84;
  let canvas=null,ctx=null;
  try{canvas=document.createElement('canvas');ctx=canvas.getContext('2d');if(ctx)ctx.font=(mind?'400 ':'600 ')+textFont+'px '+(getComputedStyle(document.body).fontFamily||'sans-serif')}catch(_){}
  const measure=s=>ctx?ctx.measureText(s).width:s.length*textFont*.52;
  const wrapLine=(text,max=184)=>{
    const result=[];
    for(const original of String(text).split('\n')){
      const words=original.split(/\s+/).filter(Boolean);
      if(!words.length){result.push('');continue}
      let line='';
      for(const word of words){
        if(measure(word)>max){
          if(line){result.push(line);line=''}
          let part='';
          for(const ch of word){if(part&&measure(part+ch)>max){result.push(part);part=ch}else part+=ch}
          line=part;continue;
        }
        const next=line?line+' '+word:word;
        if(line&&measure(next)>max){result.push(line);line=word}else line=next;
      }
      if(line)result.push(line);
    }
    return result;
  };
  const maxDepth=Math.max(0,...rankKeys),maxBreadth=Math.max(1,...rankKeys.map(r=>order.get(r).length));
  const nodeMargin=mind?Math.max(8,Math.round(fontPx*.62)):15; // the safety margin a box keeps around its words
  const estimatedNodeWidth=mind?Math.max(96,Math.min(200,(layoutWidth-34-(maxBreadth-1)*12)/maxBreadth)):220;
  // what a rank would really need once every box is sized by its own words
  const estimateRow=ids=>ids.reduce((sum,id)=>sum+Math.min(estimatedNodeWidth,Math.max(96,Math.ceil(measure(nodes.get(id).label))+nodeMargin*2)),0)+Math.max(0,ids.length-1)*12;
  const estimatedDiagramWidth=mind?24+Math.max(...rankKeys.map(r=>estimateRow(order.get(r)))):24+maxBreadth*estimatedNodeWidth+(maxBreadth-1)*12;
  const useTree=mind&&(list.length>=13||maxBreadth>=4||maxDepth>=5||estimatedDiagramWidth>layoutWidth*1.12);
  // A flowchart that is a plain tree but far wider than the page would shrink to unreadable: list it downwards too.
  const flowTree=!mind&&edges.length>0&&topo.length===list.length&&list.every(n=>incoming.get(n.id).length<2)
    &&40+maxBreadth*220+(maxBreadth-1)*24>layoutWidth*1.35;
  if(useTree||flowTree){
    const width=layoutWidth,pad=8;
    const margin=Math.max(9,Math.round(fontPx*(mind?.7:.68))); // a safety margin: the words never touch the border
    const lineHeight=Math.max(16,Math.round(fontPx*1.42));
    const minW=Math.max(76,Math.round(fontPx*4.4));
    const indent=Math.min(26,Math.max(14,(width-132)/Math.max(1,maxDepth+1)));
    const gap=Math.max(6,Math.round(fontPx*.5)), groupGap=Math.round(fontPx*.8);
    const arabic=/[\u0600-\u06FF]/, startsArabic=s=>/^[^A-Za-zÀ-ɏ\u0600-\u06FF]*[\u0600-\u06FF]/.test(s);
    const mirror=list.filter(n=>startsArabic(n.label)).length*2>list.length; // an Arabic map indents from the right
    // each parent is followed by its own branch
    const sequence=[],seen=new Set();
    const visit=n=>{if(seen.has(n.id))return;seen.add(n.id);sequence.push(n);outgoing.get(n.id).forEach(id=>visit(nodes.get(id)))};
    list.filter(n=>!incoming.get(n.id).length).forEach(visit); list.forEach(visit);
    const labelOf=n=>{const via=edges.find(e=>e[1]===n.id&&e[2]);return via?via[2]+': '+n.label:n.label}; // a "yes / no" on the arrow stays with its box
    // A box is measured from its own words and never passes the room the page leaves it.
    const boxOf=(n,depth)=>{
      const room=Math.max(minW,width-pad*2-depth*indent);
      const wanted=Math.min(room,Math.max(minW,Math.ceil(measure(labelOf(n)))+margin*2));
      const lines=wrapLine(labelOf(n),Math.max(56,wanted-margin*2));
      const textWidth=Math.max(0,...lines.map(measure));
      const w=Math.min(room,Math.max(minW,Math.ceil(textWidth)+margin*2));
      const h=Math.max(Math.round(fontPx*2.2),lines.length*lineHeight+margin*2);
      return {w,h,lines};
    };
    const pos=new Map(),prepared=new Map(),rows=new Map();let cursorY=10;
    const layout=(n,depth)=>{
      const box=boxOf(n,depth);
      const x=mirror?width-pad-depth*indent-box.w:pad+depth*indent;
      pos.set(n.id,{x,y:cursorY,w:box.w,h:box.h});prepared.set(n.id,{lines:box.lines});
      cursorY+=box.h;
      const kids=outgoing.get(n.id).map(id=>nodes.get(id)).filter(Boolean);
      if(!kids.length){cursorY+=gap;return}
      // A parent whose children are all leaves keeps them on one row beside each other, the compact
      // way of the old map, as long as the page has room for the row: short labels stay short, and
      // the map does not grow a line per leaf.
      const room=width-pad*2-(depth+1)*indent, small=Math.max(8,Math.round(fontPx*.5));
      const allLeaves=mind&&kids.length>1&&kids.every(k=>!outgoing.get(k.id).length);
      const fitsRow=list=>list.reduce((sum,w)=>sum+w,0)+gap*(list.length-1)<=room;
      let widths=allLeaves?kids.map(k=>Math.min(room,Math.max(minW,Math.ceil(measure(labelOf(k)))+small*2+2))):null;
      if(widths&&!fitsRow(widths)){
        const sum=widths.reduce((a,b)=>a+b,0), scale=(room-gap*(widths.length-1))/sum;
        const squeezed=widths.map(w=>Math.max(minW,Math.floor(w*scale)));
        widths=scale>=.72&&fitsRow(squeezed)?squeezed:null;
      }
      if(widths){
        const busY=cursorY+Math.round(groupGap*.7),top=busY+Math.round(groupGap*.6);
        const drawn=kids.map((k,i)=>{
          const w=widths[i], lines=wrapLine(labelOf(k),Math.max(48,w-small*2+2));
          return {k,w,lines,h:Math.max(Math.round(fontPx*2.2),lines.length*lineHeight+small*2)};
        });
        const rowH=Math.max(...drawn.map(d=>d.h));
        let x0=mirror?width-pad-(depth+1)*indent:pad+(depth+1)*indent;
        for(const d of drawn){
          const cx=mirror?x0-d.w:x0;
          pos.set(d.k.id,{x:cx,y:top+(rowH-d.h)/2,w:d.w,h:d.h});prepared.set(d.k.id,{lines:d.lines});
          x0=mirror?cx-gap:cx+d.w+gap;
        }
        rows.set(n.id,{busY,kids:kids.map(k=>k.id)});
        cursorY=top+rowH+gap;
        return;
      }
      cursorY+=Math.round(groupGap*.5);
      kids.forEach(k=>layout(k,depth+1));
    };
    list.filter(n=>!incoming.get(n.id).length).forEach(n=>layout(n,0));
    list.forEach(n=>{if(!pos.has(n.id))layout(n,rank.get(n.id)||0)});
    const height=cursorY+6,root=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Mindmap',class:'diagram-svg mindmap-svg',preserveAspectRatio:'xMidYMin meet'});
    const defs=svg('defs');root.append(defs);
    for(const [a,b] of edges){
      const p=pos.get(a),q=pos.get(b);if(!p||!q)continue;
      const row=rows.get(a);
      if(row){ // a child on the shared row hangs from the bus above it
        root.append(svg('path',{d:'M '+(q.x+q.w/2)+' '+row.busY+' V '+q.y,class:'diagram-edge mindmap-tree-edge'}));
        continue;
      }
      // down a rail beside the parent, then across into the child
      const rail=mirror?p.x+p.w-6:p.x+6, side=mirror?q.x+q.w:q.x;
      root.append(svg('path',{d:'M '+rail+' '+(p.y+p.h)+' V '+(q.y+q.h/2)+' H '+side,class:'diagram-edge mindmap-tree-edge'}));
    }
    for(const [id,row] of rows){ // the bus that joins a parent to its row of children
      const p=pos.get(id),xs=row.kids.map(k=>pos.get(k)).filter(Boolean).map(c=>c.x+c.w/2);
      if(!p||xs.length<2)continue;
      // the bus runs from the parent's own line across to the outermost children
      const from=Math.min(...xs,p.x+p.w/2),to=Math.max(...xs,p.x+p.w/2);
      root.append(svg('path',{d:'M '+(p.x+p.w/2)+' '+(p.y+p.h)+' V '+row.busY+' M '+from+' '+row.busY+' H '+to,
        class:'diagram-edge mindmap-tree-bus'}));
    }
    for(const n of sequence){
      const p=pos.get(n.id),data=prepared.get(n.id),g=svg('g',{class:'diagram-node','data-node-id':n.id});
      const shape=svg('rect',{x:p.x,y:p.y,width:p.w,height:p.h,rx:9});
      const nodeStyle=styleForNode(n);
      if(nodeStyle.fill)shape.style.setProperty('fill',nodeStyle.fill);
      if(nodeStyle.stroke)shape.style.setProperty('stroke',nodeStyle.stroke);
      g.append(shape);
      // the words sit in the middle of the box, across and down
      const rtl=startsArabic(n.label),tx=p.x+p.w/2;
      const total=data.lines.length*lineHeight,startY=p.y+p.h/2-(total-lineHeight)/2+lineHeight*.34;
      const txt=svg('text',{x:tx,y:startY,'text-anchor':'middle',direction:rtl?'rtl':'ltr'});
      data.lines.forEach((value,i)=>{
        const t=svg('tspan',{x:tx,dy:i?lineHeight:0});
        t.textContent=value;
        if(measure(value)>p.w-margin*2){t.setAttribute('textLength',String(p.w-margin*2));t.setAttribute('lengthAdjust','spacingAndGlyphs')}
        txt.append(t);
      });
      if(nodeStyle.color)txt.style.setProperty('fill',nodeStyle.color);
      g.append(txt);root.append(g);
    }
    return makeMindWrap(root,'mindmap-tree');
  }
  const nw=mind?estimatedNodeWidth:220,pad=mind?12:20,gx=mind?12:24,gy=edges.some(e=>e[2])?72:(mind?32:48),prepared=new Map();
  for(const n of list){
    const diamond=n.shape==='diamond',lineHeight=mind?Math.round(fontPx*1.42):18;
    if(!mind){
      const linesOut=diamond?wrapLine(n.label,130):wrapLine(n.label,184);
      // A w×t text box fits inside a diamond only if w/nw + t/height <= 1.
      const height=diamond
        ?Math.max(112,Math.ceil((linesOut.length*lineHeight+8)/(1-(Math.max(0,...linesOut.map(measure))+12)/nw)))
        :Math.max(76,linesOut.length*lineHeight+30);
      prepared.set(n.id,{lines:linesOut,height,w:nw});
      continue;
    }
    // A mind map box is sized by its own words: short label, short box, and a margin around the text.
    const room=Math.min(nw,Math.max(96,Math.ceil(measure(n.label))+nodeMargin*2));
    const linesOut=wrapLine(n.label,Math.max(56,room-nodeMargin*2));
    const textWidth=Math.max(0,...linesOut.map(measure));
    const w=Math.min(nw,Math.max(96,Math.ceil(textWidth)+nodeMargin*2));
    const height=Math.max(Math.round(fontPx*2.2),linesOut.length*lineHeight+nodeMargin*2);
    prepared.set(n.id,{lines:linesOut,height,w});
  }
  const rankWidth=r=>order.get(r).reduce((sum,id)=>sum+prepared.get(id).w,0)+Math.max(0,order.get(r).length-1)*gx;
  const rankHeights=rankKeys.map(r=>Math.max(...order.get(r).map(id=>prepared.get(id).height)));
  const rankY=new Map();let cursorY=pad;
  rankKeys.forEach((r,i)=>{rankY.set(r,cursorY);cursorY+=rankHeights[i]+gy});
  const width=Math.max(280,pad*2+Math.max(...rankKeys.map(rankWidth))),height=cursorY-gy+pad;
  const pos=new Map();
  for(const r of rankKeys){
    const ids=order.get(r);let x=(width-rankWidth(r))/2;
    const rowH=rankHeights[rankKeys.indexOf(r)],y0=rankY.get(r);
    for(const id of ids){
      const p=prepared.get(id);
      pos.set(id,{x,y:y0+(rowH-p.height)/2,w:p.w,h:p.height});
      x+=p.w+gx;
    }
  }

  const root=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Mermaid flowchart',class:'diagram-svg'+(mind?' mindmap-svg mindmap-compact':''),preserveAspectRatio:'xMidYMin meet'});
  const defs=svg('defs'),marker=svg('marker',{id:'diagram-arrow',viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto'});
  marker.append(svg('path',{d:'M 0 0 L 10 5 L 0 10 z',class:'diagram-arrowhead'}));defs.append(marker);root.append(defs);

  // Give each branch its own connection port to prevent lines stacking at node centers.
  const outIndex=new Map(),inIndex=new Map();
  for(const [a,b] of edges){
    const oi=outgoing.get(a).indexOf(b),ii=incoming.get(b).indexOf(a);
    outIndex.set(a+'\\u0000'+b,oi);inIndex.set(a+'\\u0000'+b,ii);
  }
  // Distance from a node's top or bottom to its outline at x: zero for boxes, sloped for diamonds.
  const inset=(id,p,x)=>nodes.get(id).shape==='diamond'?Math.abs(x-p.x-p.w/2)/(p.w/2)*p.h/2:0;
  const edgeLabels=[];
  for(let edgeIndex=0;edgeIndex<edges.length;edgeIndex++){
    const [a,b,label,edgeStyle]=edges[edgeIndex];
    const p=pos.get(a),q=pos.get(b);if(!p||!q)continue;
    const oi=outIndex.get(a+'\\u0000'+b)||0,ii=inIndex.get(a+'\\u0000'+b)||0;
    const oc=Math.max(1,outgoing.get(a).length),ic=Math.max(1,incoming.get(b).length);
    const x1=p.x+p.w*(0.25+0.5*(oi+1)/(oc+1)),y1=p.y+p.h-inset(a,p,x1);
    const x2=q.x+q.w*(0.25+0.5*(ii+1)/(ic+1)),y2=q.y+inset(b,q,x2);
    const mid=p.y+p.h+Math.max(12,(q.y-p.y-p.h)/2);
    let markerEnd='url(#diagram-arrow)';
    if(edgeStyle?.stroke){
      const markerId='diagram-arrow-'+edgeIndex,customMarker=svg('marker',{id:markerId,viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto'});
      const arrow=svg('path',{d:'M 0 0 L 10 5 L 0 10 z'});arrow.style.setProperty('fill',edgeStyle.stroke);
      customMarker.append(arrow);defs.append(customMarker);markerEnd='url(#'+markerId+')';
    }
    const path=svg('path',{d:'M '+x1+' '+y1+' V '+mid+' H '+x2+' V '+y2,class:'diagram-edge','marker-end':markerEnd});
    if(edgeStyle?.stroke)path.style.setProperty('stroke',edgeStyle.stroke);
    root.append(path);
    if(label){
      const t=svg('text',{x:x2,y:y2-22,'text-anchor':'middle',class:'diagram-edge-label',direction:/^[^A-Za-zÀ-ɏ]*[\u0600-\u06FF]/.test(label)?'rtl':'ltr'});
      if(edgeStyle?.color)t.style.setProperty('fill',edgeStyle.color);
      t.textContent=label;edgeLabels.push(t);
    }
  }
  root.append(...edgeLabels); // after all paths, so no line crosses a label

  const arabic=/[\u0600-\u06FF]/,labelCounts=new Map();
  for(const n of list){const key=n.label.trim().toLocaleLowerCase();labelCounts.set(key,(labelCounts.get(key)||0)+1)}
  for(const n of list){
    const p=pos.get(n.id),data=prepared.get(n.id),g=svg('g',{class:'diagram-node','data-node-id':n.id,'data-duplicate-label':labelCounts.get(n.label.trim().toLocaleLowerCase())>1?'true':'false'});
    const shape=n.shape==='diamond'
      ?svg('path',{d:'M '+(p.x+p.w/2)+' '+p.y+' L '+(p.x+p.w)+' '+(p.y+p.h/2)+' L '+(p.x+p.w/2)+' '+(p.y+p.h)+' L '+p.x+' '+(p.y+p.h/2)+' Z'})
      :svg('rect',{x:p.x,y:p.y,width:p.w,height:p.h,rx:n.shape==='round'?24:12});
    const nodeStyle=styleForNode(n);
    if(nodeStyle.fill)shape.style.setProperty('fill',nodeStyle.fill);
    if(nodeStyle.stroke)shape.style.setProperty('stroke',nodeStyle.stroke);
    g.append(shape);
    const anchor='middle',lineHeight=mind?fontPx*1.22:18,total=data.lines.length*lineHeight,startY=p.y+p.h/2-(total-lineHeight)/2+(mind?lineHeight*.34:5);
    const txt=svg('text',{x:p.x+p.w/2,y:startY,'text-anchor':anchor});
    data.lines.forEach((value,i)=>{
      const firstStrong=value.match(/[\u0600-\u06FF]|[A-Za-zÀ-ɏ]/),rtl=firstStrong?/[\u0600-\u06FF]/.test(firstStrong[0]):false;
      const t=svg('tspan',{x:p.x+p.w/2,dy:i?lineHeight:0,dir:rtl?'rtl':'ltr','unicode-bidi':'plaintext'});
      t.textContent=value;
      if(mind&&measure(value)>p.w-nodeMargin*2){t.setAttribute('textLength',String(p.w-nodeMargin*2));t.setAttribute('lengthAdjust','spacingAndGlyphs')}
      txt.append(t);
    });
    if(nodeStyle.color)txt.style.setProperty('fill',nodeStyle.color);
    g.append(txt);
    if(labelCounts.get(n.label.trim().toLocaleLowerCase())>1){
      const title=svg('title');title.textContent='Duplicate label in source; retained as a separate node.';g.append(title);
    }
    root.append(g);
  }
  return makeMindWrap(root,mind?'mindmap-compact':'');
}
~~~~

**الملف:** `styles-editor.css` (حوالي السطر ١٦٤)

**القديم:**
~~~~css
.mindmap-svg .diagram-node text{font:600 .84em var(--sans);fill:var(--ink)}
~~~~

**الجديد:**
~~~~css
.mindmap-svg .diagram-node text{font:inherit;fill:var(--ink)}
~~~~

**الملف:** `styles-reader.css` (آخر سطرين)

**القديم:**
~~~~css
.reader .mindmap-svg .diagram-node text{font:600 .84em var(--sans)}
~~~~

**الجديد:**
~~~~css
.reader .mindmap-svg .diagram-node text{font:inherit}
~~~~

---

## ٤. الرسمتين تحت بعض مش جنب بعض

**السبب:** في فصل بعمودين (`.blocks.cols`) أو في صفحات الورق بأكتر من عمود، رسمتين كانوا بيقعوا في عمودين متجاورين = جنب بعض.

**الملف:** `styles-editor.css` — بعد قاعدة `.blocks.cols`

**القديم:**
~~~~css
.blocks.cols{column-count:var(--cols,2);column-width:230px;column-gap:28px;column-rule:1px dashed var(--line)}
~~~~

**الجديد:**
~~~~css
.blocks.cols{column-count:var(--cols,2);column-width:230px;column-gap:28px;column-rule:1px dashed var(--line)}
/* An illustration never sits beside another one: a chapter that carries a drawing reads in one flow. */
.blocks.cols:has(figure){column-count:1;column-width:auto}
~~~~

**الملف:** `app-reader.js` — دالة `paginate()` (صفحات الورق). اتغير سطرين جواها:

**القديم:**
~~~~js
  const nextColumn=()=>{placed=[];if(++at<columns.length)body=columns[at];else newSheet(setup.cols)};
~~~~

**الجديد:**
~~~~js
  let sheetCols=setup.cols; // per chapter: a chapter that carries a drawing always gets one column
  const nextColumn=()=>{placed=[];if(++at<columns.length)body=columns[at];else newSheet(sheetCols)};
~~~~

**القديم:**
~~~~js
  for(const c of bk.chapters){
    const heading=chapterHeading(c);
    newSheet(setup.cols,heading&&h('h2',{dir:'auto'},heading)).dataset.ch=c.id;
~~~~

**الجديد:**
~~~~js
  for(const c of bk.chapters){
    const heading=chapterHeading(c);
    // an illustration takes the full page width: two drawings never sit side by side
    sheetCols=c.blocks.some(k=>k.type==='image')?1:setup.cols;
    newSheet(sheetCols,heading&&h('h2',{dir:'auto'},heading)).dataset.ch=c.id;
~~~~

**الدالة كاملة (لو تحب تستبدلها كلها):**

~~~~js
async function paginate(box){
  const [w,l]=PAPER[setup.size], width=setup.land?l:w, height=(setup.land?w:l)-1, zoom=Math.min(1,box.clientWidth/width);
  let body, columns, at, placed=[];
  const newSheet=(cols=1,...heading)=>{
    columns=Array.from({length:cols},()=>h('div',{className:'body'})); at=0; body=columns[0]; placed=[];
    const el=h('div',{className:'sheet cols'+cols},h('div',{className:'inner'},heading,h('div',{className:'columns'},columns)),h('small',{},num(box.children.length+1)));
    el.style.cssText=`width:${width}px;height:${height}px;zoom:${zoom};--ps-body:${setup.body}pt;--ps-head:${setup.head}pt;--ps-sub:${setup.sub}pt`;
    box.append(el); return el;
  };
  let sheetCols=setup.cols; // per chapter: a chapter that carries a drawing always gets one column
  const nextColumn=()=>{placed=[];if(++at<columns.length)body=columns[at];else newSheet(sheetCols)};
  const fits=()=>body.scrollHeight<=body.clientHeight+1;
  box.classList.add('busy'); box.setAttribute('aria-busy','true');
  await Promise.all([...document.fonts].map(f=>f.load().catch(()=>{}))); // measure with the real fonts
  if(!box.isConnected)return;
  box.replaceChildren();
  const front=newSheet(); front.classList.add('front'); body.append(coverEl(bk.cover));
  if(bk.toc){
    newSheet(1,h('h2',{},t('contents')));
    const list=h('div',{className:'tocPrint'});
    bk.chapters.forEach((c,i)=>{
      list.append(h('div',{className:'pch'},
        h('span',{className:'pnum'},num(i+1)),
        h('span',{className:'ptt',dir:'auto'},title(bareTitle(c.title)||t('chapter'))),
        h('span',{className:'ppage','data-ch':c.id},'—')));
      const secs=topics(c);
      if(tocSections()&&secs.length)list.append(h('div',{className:'pchips'},
        secs.map(b=>h('span',{className:'pchip','data-toc':b.id,dir:'auto'},title(bareTitle(b.text)||t('heading'))))));
    });
    body.append(list);
  }
  for(const c of bk.chapters){
    const heading=chapterHeading(c);
    // an illustration takes the full page width: two drawings never sit side by side
    sheetCols=c.blocks.some(k=>k.type==='image')?1:setup.cols;
    newSheet(sheetCols,heading&&h('h2',{dir:'auto'},heading)).dataset.ch=c.id;
    const queue=sections(c).flatMap(x=>[...(x.head?[x.head]:[]),...x.items.map(i=>i.b)].map(k=>({k,x})));
    let sec=null, owner=null;
    while(queue.length){
      const q=queue.shift(), {k,x}=q, isHead=k===x.head;
      const el=plainBlock(k);
      const fresh=!sec||!body.contains(sec)||owner!==x.owner;
      if(fresh){sec=sectionEl({...x,head:isHead?k:null,index:0,items:[]},()=>el,false);owner=x.owner;body.append(sec)}
      if(!isHead)sec.lastChild.append(el);
      await el.querySelector('img')?.decode().catch(()=>{});
      if(!box.isConnected)return;
      fitTable(el);
      if(fits()){placed.push({q,node:isHead?sec:el});continue}
      const rest=!isHead&&splitToFit(k,el,fits);
      if(rest){queue.unshift({k:rest,x});nextColumn();sec=null;continue}
      el.remove(); if(fresh)sec.remove();
      if(body.children.length){
        const carry=[q];
        while(placed.at(-1)?.q.k.type==='heading'&&placed.some(p=>p.q.k.type!=='heading')){const last=placed.pop();last.node.remove();carry.unshift(last.q)}
        queue.unshift(...carry); nextColumn(); sec=null; continue;
      }
      el.replaceChildren(blockBody(k)); if(fresh)body.append(sec); if(!isHead)sec.lastChild.append(el);
      body.closest('.sheet').classList.add('tall'); placed.push({q,node:isHead?sec:el});
    }
  }
  box.dataset.done='1'; box.classList.remove('busy'); box.removeAttribute('aria-busy');
  if(bk){buildPageMap(box);fillTocPages(box)}
  if(jump){box.querySelector(`[data-ch="${jump}"],[data-id="${jump}"]`)?.scrollIntoView({block:'start'});jump=null}
  else restoreSessionScroll();
}
~~~~

---

## ٥. صفحة الكتب على اللاب والتابلت

**السبب:** شبكة الأغلفة كانت `minmax(104px,1fr)` — على شاشة ١٤٤٠ بتعمل ١٠ أعمدة صغيرة (~١٠٧px للغلاف). والرف (`--spine-h`) كان مثبّت على ٢٠٠px والـ `.case` على ٩٠٠px، فالعرض بيطلع زي الموبايل في نص الشاشة.

**الملف:** `styles-base.css` — قاعدة `.shelf` (حوالي السطر ١٥٩)

**القديم:**
~~~~css
.shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));row-gap:28px}
~~~~

**الجديد:**
~~~~css
.shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(112px,17vw,210px),1fr));row-gap:28px}
~~~~

**نفس الملف — قاعدة `@media(min-width:600px)` بتاعة الرف (حوالي السطر ٣٤٣)**

**القديم:**
~~~~css
@media(min-width:600px){.racks{--spine-h:200px;--grow:1.3;--max-font:16px}.case{width:100%;max-width:900px;margin-inline:auto}}
~~~~

**الجديد:**
~~~~css
@media(min-width:600px){.racks{--spine-h:clamp(200px,23vw,330px);--grow:1.3;--max-font:18px}.case{width:100%;max-width:1120px;margin-inline:auto}}
~~~~

**الملف:** `app-library.js` — دالة `racks()`: العرض الأقصى للرف لازم يطابق `.case` الجديد.

**القديم:**
~~~~js
  const width=Math.min(900,main.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))-28; // 900: widest bookcase, 28: its frame
~~~~

**الجديد:**
~~~~js
  const width=Math.min(1120,main.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))-28; // 1120: widest bookcase (matches .case), 28: its frame
~~~~

**الدالة كاملة:**

~~~~js
function racks(list){
  const sets=[...allTags(),''].map(x=>[x,list.filter(b=>(b.tag||'')===x)]).filter(([,group])=>group.length);
  const main=$('#main'), css=getComputedStyle(main);
  const width=Math.min(1120,main.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))-28; // 1120: widest bookcase (matches .case), 28: its frame
  let i=0;
  const label=({x})=>{ // a small sign over the category; uncategorised books get none
    if(!x)return null;
    if(tag===x)return h('h2',{className:'rackName'},h('span',{className:'sign'},h('bdi',{},tagName(x)))); // nothing to fold
    return h('h2',{className:'rackName'},btn(h('bdi',{},tagName(x)),()=>toggleSet(x),{className:'sign','data-set':x,'aria-expanded':String(openSet===x)}));
  };
  const signWidth=x=>x?96:0;
  const solo=[...soloTags(),openSet,tag].filter(Boolean);
  const shelves=packShelves(sets,width,solo,signWidth).map(shelf=>{
    const crowded=shelf.reduce((n,c)=>n+c.books.length,0)>10; // the whole shelf, so neighbours keep one height
    return h('div',{className:'rack'+(crowded?' crowded':'')},shelf.map(c=>
      h('section',{className:'bay'+(c.books.length<4?' few':''),style:`--n:${c.books.length};flex:${c.need} 1 ${c.need}px`},
        c.first?label(c):c.x&&h('div',{className:'rackName','aria-hidden':'true'}),
        h('div',{className:'row-books'},c.books.map(b=>spine(b,i++))))));
  });
  return h('div',{className:'case'},shelves);
}
~~~~

---

## ملاحظات التنفيذ

**ترتيب التطبيق:** مفيش ترتيب إجباري — التعديلات مستقلة. الأنضف: CSS الأول (`styles-editor.css` ثم `styles-reader.css` ثم `styles-base.css`) وبعدهم JS (`app-editor.js` ثم `app-reader.js` ثم `app-library.js`). لو بتنسخ `diagramSvg` كاملة، خد بالك إنها بتستبدل من `function diagramSvg(` لحد تعليق `/* One content model` — متسيبش جزء من النسخة القديمة.

**بعد التعديل اتأكد من:**
1. `node tests/*.test.js` — ٦ ملفات كلها `ok` (بالأخص `mindmap-layout.test.js`: عرض `viewBox` بيبدأ بـ `0 0 360`، ١٥ عقدة، ١٤ ضلع، ولفّ النص).
2. سطر عربي يبدأ بكود: `` `anal pain` — ألم حاد `` لازم يطلع الكود على اليمين (بداية السطر في RTL) — قبل التعديل كان بيطلع على الشمال.
3. `**وصفة ايه:** 'sharp agonizing pain'` لازم الكلام بين `' '` يطلع بتظليل أخضر وخط ADLaM.
4. مايند ماب فيه ٣ تصنيفات قصيرة تحت نفس الأب → لازم يطلعوا في صف واحد؛ ومايند ماب بعناوين طويلة → قائمة عمودية عادية.
5. فصل بعمودين فيه رسمتين → لازم يتحول لعمود واحد والرسمتين تحت بعض.
6. صفحة الكتب على ١٤٤٠ → ٤–٥ أغلفة كبيرة في الصف، وعلى ٣٩٠ → ٣ أغلفة زي الأول.

**حاجات محتاجة قرار (متعمّلة عن قصد):**
- **النقطتين في آخر سطر فيه كود:** `` هيبدأ يشتكي من `anal pain`: `` النقطتين بيقعدوا في آخر السطر من الشمال (بعد الكود) — ده سلوك bidi القياسي مع `isolate`. لو عايزهم لازقين في الكود نفسه، الحل إن علامة الترقيم اللي بعد الكود تتشال جوه الـ `bdi` — قول لو تحب أعملها.
- **`scale >= .72` في ضغط صف المايند ماب:** ده حد اختياري. لو الصناديق بتتضغط أكتر من اللازم عندك، ارفع الرقم لـ `.8`؛ لو مش بتضغط خالص، نزّله لـ `.65`.
- **الفصل اللي فيه صورة بيبقى عمود واحد:** قاعدة `.blocks.cols:has(figure)` بتلغي الأعمدة للفصل كله مش للصورة بس (CSS ما بتسمحش لصورة جوه عمود إنها تاخد العرض الكامل). لو عايز الأعمدة تفضل للنص، الحل الأكبر إني أفصل الصور برة تدفق الأعمدة.
- **الكلام العربي بين `' '`:** بياخد التظليل بس وخط Cairo (ADLaM مالوش عربي).

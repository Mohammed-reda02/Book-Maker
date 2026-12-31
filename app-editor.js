'use strict';
/* Book Maker v2 - text rendering shared by editor, reader and paper pages,
   plus the editor screen and the cover studio. */

/* In an Arabic line, keep a Latin phrase together with its own punctuation ("… : Wie alt bist du?"). */
const LATIN=/([A-Za-zÀ-ɏ](?:[A-Za-zÀ-ɏ0-9 ,'’\-]*[A-Za-zÀ-ɏ0-9])?(?:(?<=[A-Za-zÀ-ɏ0-9] [A-Za-zÀ-ɏ0-9]+)[.?!…]+)?)/;
const ARABIC=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
// Match the script-run isolation strategy used by Spektrum A2.
const strongDirection=ch=>ARABIC.test(ch)||/[\u0590-\u05FF]/.test(ch)?'rtl':/\p{Script=Latin}/u.test(ch)?'ltr':null;
const firstStrongDirection=value=>{
  for(const ch of String(value??'')){const dir=strongDirection(ch);if(dir)return dir}
  return 'ltr';
};
const isRtl=value=>firstStrongDirection(value)==='rtl';
const textDir=value=>firstStrongDirection(value);
function directionalRuns(value,baseDir=firstStrongDirection(value)){
  const runs=[];let direction=null,text='',neutral='';
  const flush=()=>{if(direction&&text)runs.push({direction,text});direction=null;text=''};
  const opening=/[([{«‹“‘„「『【〔〈《]/u,closing=/[)\]}»›”’」』】〕〉》]/u,quotes=/["'“”‘’«»‹›„]/u;
  for(const ch of String(value??'')){
    const next=strongDirection(ch);
    if(!next){if(direction)neutral+=ch;else text+=ch;continue}
    if(!direction){direction=next;text+=ch;continue}
    if(next===direction){text+=neutral+ch;neutral='';continue}
    const startsGroup=opening.test(neutral),endsGroup=closing.test(neutral),hasQuote=quotes.test(neutral);
    if((startsGroup&&!endsGroup)||(hasQuote&&direction==='rtl')){flush();direction=next;text=neutral+ch}
    else{text+=neutral;neutral='';flush();direction=next;text=ch}
    neutral='';
  }
  text+=neutral;flush();
  if(!runs.length&&String(value??''))return [{direction:baseDir,text:String(value)}];
  return runs;
}
function rich(x,rtl=isRtl(x)){
  const baseDir=rtl?'rtl':'ltr';
  return directionalRuns(x,baseDir).map(run=>run.direction===baseDir
    ?run.text
    :h('bdi',{dir:run.direction,className:run.direction==='rtl'?'mixed-rtl':'mixed-ltr'},run.text));
}
const TERM=/(„[^“”]+[“”]|\([A-Za-zÀ-ɏ][^()\u0600-\u06FF]*\))/;
const W='[A-Za-zÀ-ɏ(.][A-Za-zÀ-ɏ0-9().]*';
const FORMULA=new RegExp('^\\s*('+W+'(?:\\s*\\+\\s*'+W+')+)\\s*$');
/* bold, italic, inline code, and a phrase wrapped in straight or curly single quotes */
const MARKED=/(\*\*[^*\n]+?\*\*|(?<!\*)\*[^*\n]+?\*(?!\*)|`[^`\n]+`|(?<![\p{L}\p{N}])'[^'\n]{1,120}'(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])‘[^’\n]{1,120}’(?![\p{L}\p{N}]))/gu;
/* Use a compact, recognizable label while preserving the original destination. */
function friendlyLinkLabel(href){
  try{
    const url=new URL(href),host=url.hostname.toLowerCase().replace(/^www\./,'');
    const parts=url.pathname.split('/').filter(Boolean).map(part=>{try{return decodeURIComponent(part)}catch(_){return part}});
    if(host==='github.com'){
      if(parts.length>=2&&!/^\.git$/i.test(parts[1]))return parts[1].replace(/\.git$/i,'');
      if(parts.length===1)return '@'+parts[0];
      return 'GitHub';
    }
    const brands={
      'youtube.com':'YouTube','youtu.be':'YouTube','m.youtube.com':'YouTube',
      'drive.google.com':'Google Drive','docs.google.com':'Google Docs','calendar.google.com':'Google Calendar',
      'maps.google.com':'Google Maps','mail.google.com':'Gmail','photos.google.com':'Google Photos',
      'wikipedia.org':'Wikipedia','stackoverflow.com':'Stack Overflow','stackexchange.com':'Stack Exchange',
      'medium.com':'Medium','linkedin.com':'LinkedIn','instagram.com':'Instagram','facebook.com':'Facebook',
      'x.com':'X','twitter.com':'X','reddit.com':'Reddit','t.me':'Telegram','telegram.org':'Telegram',
      'discord.com':'Discord','discord.gg':'Discord','npmjs.com':'npm','pypi.org':'PyPI',
      'notion.so':'Notion','notion.site':'Notion','figma.com':'Figma','canva.com':'Canva',
      'tiktok.com':'TikTok','twitch.tv':'Twitch','github.io':'GitHub Pages'
    };
    if(brands[host])return brands[host];
    const labels=host.split('.');
    const compound=labels.length>=3&&/^(co|com|org|net|gov|ac)\.[a-z]{2}$/i.test(labels.at(-2)+'.'+labels.at(-1));
    const domain=labels[compound?labels.length-3:labels.length-2]||labels[0];
    return domain.replace(/[-_]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  }catch(_){return href}
}
/* Turn plain URLs and Markdown links into safe, clickable links without interpreting HTML. */
function linkedText(text,rtl){
  const pattern=/\[([^\]]+)\]\((https?:\/\/[^\s)]+|www\.[^\s)]+)\)|(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;
  const out=[]; let last=0, match;
  while((match=pattern.exec(text))){
    const markdown=!!match[1], rawUrl=markdown?match[2]:match[3];
    let url=rawUrl, trailing='';
    if(!markdown){
      const clean=url.replace(/[.,!?;:،؛)\]}]+$/,'');
      trailing=url.slice(clean.length); url=clean;
    }
    if(!url)continue;
    if(match.index>last)out.push(rich(text.slice(last,match.index),rtl));
    const href=url.startsWith('www.')?'https://'+url:url;
    const label=markdown?match[1]:friendlyLinkLabel(href);
    out.push(h('a',{href,target:'_blank',rel:'noopener noreferrer',className:'book-link',title:href,
      'aria-label':'Open '+label,onclick:e=>e.stopPropagation()},h('bdi',{dir:'ltr'},label)));
    if(trailing)out.push(rich(trailing,rtl));
    last=match.index+match[0].length;
  }
  if(last<text.length)out.push(rich(text.slice(last),rtl));
  return out.length?out:rich(text,rtl);
}
function inlineRest(x,rtl,highlighted){
  const formula=String(x).match(FORMULA);
  if(formula)return [h('bdi',{dir:'ltr',className:'formula'},formula[1].split(/\s*\+\s*/).map((word,n)=>h('span',{className:'c'+n%6},word)))];
  return x.split(TERM).flatMap((part,j)=>j%2?[highlighted(part)]:linkedText(part,rtl));
}
function inline(x,rtl=isRtl(x)){
  let shade=0;
  const highlighted=part=>{
    // A quoted phrase gets its own highlight and the ADLaM display face for Latin glyphs.
    if(part.length>2&&(/^'[^']*'$/.test(part)||/^‘[^’]*’$/.test(part))){
      const value=part.slice(1,-1),rtl=isRtl(value);
      return h('bdi',{className:'term term-quote',dir:rtl?'rtl':'ltr'},rich(value,rtl));
    }
    const code=part.startsWith('`')&&part.endsWith('`');
    const value=code?part.slice(1,-1):part.replace(/^\*\*?|\*\*?$/g,'');
    const english=code&&/[A-Za-zÀ-ɏ]/.test(value);
    return h('bdi',{className:'term '+(english?'term-en':'hl-'+(shade++%6)),dir:english?'ltr':'auto'},value);
  };
  return x.split(MARKED).flatMap((part,i)=>i%2?highlighted(part):inlineRest(part,rtl,highlighted));
}
/* labelled boxes: kind, icon, words that start them */
const KINDS=[['rule','info','القاعدة|قاعدة|grammatikregel|regel'],['explain','bulb','الشرح|شرح|erklärung|الفكرة|تعريف'],['tip','spark','merktipp|shortcut|tipp|tip|الخلاصة|خلاصة|summary'],
  ['warn','warn','تنبيه|تحذير|مهم|هام|warning|important|hinweis'],['note','note','ملاحظات مهمة|ملاحظات|ملاحظة|ملحوظة|note'],['example','list','أمثلة|مثال|beispiele|beispiel']];
const LABEL=new RegExp('^\\**((?:'+KINDS.map(k=>k[2]).join('|')+')(?:\\s*[/(][^:：]{0,40})?)\\s*[:：]\\**\\s*(.*)$','i');
const kindOf=label=>KINDS.find(k=>new RegExp('^(?:'+k[2]+')','i').test(label));
/* a Latin sentence followed by its Arabic meaning is shown side by side */
function rows(lines,draw){
  const out=[];
  for(let i=0;i<lines.length;i++){
    let j=i+1; while(lines[j]==='')j++;
    const a=lines[i], b=(lines[j]||'').replace(/^(?:الترجمة|المعنى)\s*[:：]\s*/,'');
    if(a&&!ARABIC.test(a)&&/[.?!]$/.test(a)&&isRtl(b)){out.push(draw([h('div',{dir:'ltr'},inline(a)),h('div',{dir:'rtl'},inline(b))],'pair'));i=j}
    else out.push(draw(a?line(a):'',a?'':'gap',a));
  }
  return out;
}
function callout(text,cont){ // cont: kind of a box that was split over two pages
  const lines=text.split('\n'), m=lines[0].match(LABEL);
  if(!m)return h('div',{className:'card'+(cont?' k-'+cont:'')},rows(lines,(kids,cls)=>h('div',{dir:textDir(lines.join(' ')),className:cls},kids)));
  const [kind,mark]=kindOf(m[1]);
  return h('div',{className:'card k-'+kind},h('div',{className:'ct',dir:textDir(m[1])},icon(mark),inline('**'+m[1]+'**')),
    rows([m[2],...lines.slice(1)].filter((x,i)=>x||i),(kids,cls)=>h('div',{dir:textDir([m[2],...lines.slice(1)].join(' ')),className:cls},kids)));
}
function paragraph(text){
  if(LABEL.test(text))return callout(text);
  if(/[:：]$/.test(text)&&text.length<50)return h('p',{dir:textDir(text),className:'sub'},'▸ ',inline(text));
  return h('p',{dir:textDir(text)},line(text));
}
/* "Deutsch – عربي" titles go on two lines */
function title(text){
  const p=text.split(/\s+[–—]\s+/);
  return p.length===2&&ARABIC.test(p[0])!==ARABIC.test(p[1])?[h('span',{dir:textDir(p[0])},rich(p[0])),h('small',{dir:textDir(p[1])},rich(p[1]))]:rich(text);
}
/* Keep each line in one bidi context; rich() isolates Latin runs without splitting the sentence. */
function line(x){
  return inline(x,isRtl(x));
}
/* A section is a heading plus what follows it. The colour lives on the heading, or on the chapter
   for the part before any heading. A box starts at a main heading; sub-headings stay inside it. */
function sections(c){
  const list=[];
  c.blocks.forEach((b,i)=>{
    const head=b.type==='heading', fresh=!list.length||(head&&(b.level||1)===1);
    if(fresh)list.push({head:head?b:null,owner:head?b:c,index:i,items:[]});
    if(!fresh||!head)list.at(-1).items.push({b,i});
  });
  return list.map((x,n)=>({...x,n,color:x.owner.color??n%COLORS}));
}
/* "Chapter 1" is only a placeholder; do not print it over a one-chapter book. */
const PLACEHOLDER=/^(?:الفصل|Chapter)\s*[\d٠-٩]*$/;
const chapterHeading=c=>(bk.chapters.length>1||!PLACEHOLDER.test(c.title))?c.title:'';

/* Local Mermaid subset renderer. Labels are SVG text nodes, never HTML. */
// Font controls are retained for possible future re-enabling, but are currently disabled.
const DIAGRAM_FONT_CONTROLS_ENABLED=false;
const MINDMAP_FONT_KEY='bm2-mindmap-font',MINDMAP_FONT_MIN=12,MINDMAP_FONT_MAX=26,MINDMAP_FONT_DEFAULT=16;
const FLOWCHART_FONT_KEY='bm2-flowchart-font',FLOWCHART_FONT_MIN=5,FLOWCHART_FONT_MAX=48,FLOWCHART_FONT_DEFAULT=14;
function getFlowchartFontSize(){
  const raw=pref(FLOWCHART_FONT_KEY),saved=raw==null||raw===''?NaN:Number(raw);
  return Number.isFinite(saved)?Math.min(FLOWCHART_FONT_MAX,Math.max(FLOWCHART_FONT_MIN,Math.round(saved))):FLOWCHART_FONT_DEFAULT;
}
function setFlowchartFontSize(value){
  const next=Math.min(FLOWCHART_FONT_MAX,Math.max(FLOWCHART_FONT_MIN,Math.round(Number(value)||FLOWCHART_FONT_DEFAULT)));
  pref(FLOWCHART_FONT_KEY,String(next));
  render();
  const output=document.getElementById('flowchart-font-value');
  if(output)output.textContent=next+'px';
  return next;
}
function getMindmapFontSize(){
  const raw=pref(MINDMAP_FONT_KEY),saved=raw==null||raw===''?NaN:Number(raw);
  return Number.isFinite(saved)?Math.min(MINDMAP_FONT_MAX,Math.max(MINDMAP_FONT_MIN,Math.round(saved))):MINDMAP_FONT_DEFAULT;
}
function setMindmapFontSize(value){
  const next=Math.min(MINDMAP_FONT_MAX,Math.max(MINDMAP_FONT_MIN,Math.round(Number(value)||MINDMAP_FONT_DEFAULT)));
  pref(MINDMAP_FONT_KEY,String(next));
  const y=window.scrollY||0;
  render();
  requestAnimationFrame(()=>scrollTo(0,y));
  return next;
}
function flowchartFontTools(){
  const slider=h('input',{id:'flowchart-font-range',type:'range',min:FLOWCHART_FONT_MIN,max:FLOWCHART_FONT_MAX,step:1,value:getFlowchartFontSize(),'aria-label':lang==='ar'?'حجم خط Flowchart':'Flowchart font size',oninput:event=>{
    const next=setFlowchartFontSize(event.target.value);
    const output=document.getElementById('flowchart-font-value');
    if(output)output.textContent=next+'px';
  }});
  return h('div',{className:'mindmap-font-tools flowchart-font-tools'},
    h('label',{className:'mindmap-font-label',htmlFor:'flowchart-font-range'},lang==='ar'?'حجم خط Flowchart':'Flowchart font size'),
    slider,
    h('b',{id:'flowchart-font-value'},getFlowchartFontSize()+'px'));
}
function mindmapFontTools(){
  return h('div',{className:'mindmap-font-tools'},
    h('span',{className:'mindmap-font-label'},lang==='ar'?'حجم خط الخريطة':'Mind map font size'),
    btn('−',()=>setMindmapFontSize(getMindmapFontSize()-1),{'aria-label':'Decrease mind map font',disabled:getMindmapFontSize()<=MINDMAP_FONT_MIN}),
    h('b',{id:'mindmap-font-value'},getMindmapFontSize()+'px'),
    btn('+',()=>setMindmapFontSize(getMindmapFontSize()+1),{'aria-label':'Increase mind map font',disabled:getMindmapFontSize()>=MINDMAP_FONT_MAX}));
}
function diagramSvg(source,availableWidth,fontSize,observe=true){
  // Resolve values used by the responsive flowchart path before its early return.
  // Keeping these declarations here avoids temporal-dead-zone errors.
  const mind=String(source||'').split(/\r?\n/).some(x=>/^\s*mindmap\s*$/i.test(x));
  let inheritedFont=14;
  try{inheritedFont=parseFloat(getComputedStyle(document.querySelector('.reader')||document.querySelector('.page')||document.body).fontSize)||14}catch(_){}
  const fontPx=Math.max(8,Math.min(40,Number(fontSize)||inheritedFont));
  // A raw SVG drawing is shown as an image: the browser then runs no script and loads nothing from outside.
  let raw=String(source||'').trim().replace(/^```svg\s*|\s*```$/gi,'').replace(/^(?:\s*<(?:\?xml|!)[^>]*>)*\s*/i,'').replace(/\p{Surrogate}/gu,'');
  if(/^<svg[\s>]/i.test(raw)){
    const tag=raw.match(/^<svg[^>]*>/i)?.[0]||'';
    const box=tag.match(/\sviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
      ||[null,tag.match(/\swidth\s*=\s*["']([\d.]+)/i)?.[1],tag.match(/\sheight\s*=\s*["']([\d.]+)/i)?.[1]];
    if(!/\sxmlns\s*=/i.test(tag))raw=raw.replace(/^<svg/i,'<svg xmlns="http://www.w3.org/2000/svg"');
    // Split a multi-panel SVG into independent, content-cropped SVGs.
    // The whitespace separator must be a real \s regex escape; a double-escaped
    // version silently made viewBox parsing fail for the common "0 0 W H" form.
    try{
      const parsed=new DOMParser().parseFromString(raw,'image/svg+xml'),root=parsed.documentElement;
      const vb=(root.getAttribute('viewBox')||'0 0 '+(parseFloat(root.getAttribute('width'))||0)+' '+(parseFloat(root.getAttribute('height'))||0)).trim().split(/[\s,]+/).map(Number);
      const [vx,vy,vw,vh]=vb;
      const panels=[...root.children].map((r,index)=>({
        index,element:r,x:parseFloat(r.getAttribute('x')||0),y:parseFloat(r.getAttribute('y')||0),
        w:parseFloat(r.getAttribute('width')||0),h:parseFloat(r.getAttribute('height')||0)
      })).filter(p=>p.element.localName.toLowerCase()==='rect'&&p.w>0&&p.h>0&&
        Number.isFinite(vw)&&Number.isFinite(vh)&&vw>0&&vh>0&&
        p.w*p.h<vw*vh*.75&&p.w*p.h>vw*vh*.04);
      if(!parsed.querySelector('parsererror')&&panels.length>1){
        // Measure top-level SVG elements in the browser so each output keeps
        // only artwork intersecting its panel. Keep defs/styles even without a bbox.
        let childBounds=[];
        let measureHost=null;
        try{
          measureHost=document.createElement('div');
          measureHost.style.cssText='position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none;overflow:hidden';
          const measureRoot=root.cloneNode(true);
          measureRoot.setAttribute('width',String(vw));measureRoot.setAttribute('height',String(vh));
          measureHost.append(measureRoot);document.body.append(measureHost);
          // getBoundingClientRect includes the complete transform chain. Convert the
          // painted client-space bounds back to the SVG viewBox coordinate system.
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
        }catch(_){childBounds=[]}
        finally{measureHost?.remove()}
        const keepAlways=new Set(['defs','style','title','desc','metadata']);
        const items=panels.map((p,i)=>{
          const clone=root.cloneNode(true);
          const children=[...clone.children];
          const kept=children.filter((child,index)=>{
            if(keepAlways.has(child.localName.toLowerCase()))return true;
            const b=childBounds[index];
            if(!b)return true;
            if(!b.w&&!b.h)return true;
            return b.x<=p.x+p.w&&b.x+b.w>=p.x&&b.y<=p.y+p.h&&b.y+b.h>=p.y;
          });
          clone.replaceChildren(...kept);
          clone.setAttribute('viewBox',[p.x,p.y,p.w,p.h].join(' '));
          clone.setAttribute('width',p.w);clone.setAttribute('height',p.h);
          const serialized=new XMLSerializer().serializeToString(clone);
          return h('div',{className:'illustration-panel',style:'--drawing-max-width:'+illustrationWidth(p.w,p.h)+'px'},
            h('img',{className:'svg-drawing',alt:'SVG panel '+(i+1),
              src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(serialized),
              style:'aspect-ratio:'+p.w+'/'+p.h}));
        });
        const row=h('div',{className:'illustration illustration-panels'},items);
        fitPanelRow(row,panels.map(p=>p.w/p.h));
        return row;
      }
    }catch(_){}
    // No panel structure found: keep the original SVG as one illustration.
    return h('div',{className:'diagram-wrap illustration'},h('img',{className:'svg-drawing',alt:'SVG',
      src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(raw),style:box[1]&&box[2]?'aspect-ratio:'+box[1]+'/'+box[2]:''}));
  }
  // Flowcharts use the dedicated responsive engine. Mind maps and raw SVGs
  // deliberately continue through the existing renderer below.
  if(!mind&&typeof BMDiagramEngine!=='undefined'){
    const page=document.querySelector('.reader .page')||document.querySelector('.page')||document.querySelector('#main');
    const pageStyle=page?getComputedStyle(page):null;
    const pagePadding=(parseFloat(pageStyle?.paddingLeft)||0)+(parseFloat(pageStyle?.paddingRight)||0);
    const fallbackWidth=Math.max(160,Math.min(1200,Number(availableWidth)||(page?.clientWidth||document.documentElement.clientWidth||720)-pagePadding));
    const wrap=h('div',{className:'diagram-wrap illustration flowchart-wrap',style:'font-size:inherit'});
    const draw=()=>{
      const w=Math.max(160,Math.min(1200,wrap.clientWidth||fallbackWidth));
      let fs=fontPx;
      try{fs=parseFloat(getComputedStyle(wrap).fontSize)||fontPx}catch(_){}
      wrap.innerHTML=BMDiagramEngine.renderFlowchart(source,{width:w,fontPx:fs}).svg;
    };
    draw();
    if(observe&&typeof ResizeObserver!=='undefined'){
      let lastWidth=0,lastFont=0,busy=false;
      const observer=new ResizeObserver(()=>{
        if(busy||!wrap.isConnected)return;
        const w=wrap.clientWidth;
        let fs=fontPx;try{fs=parseFloat(getComputedStyle(wrap).fontSize)||fontPx}catch(_){}
        if(Math.abs(w-lastWidth)<3&&Math.abs(fs-lastFont)<.5)return;
        lastWidth=w;lastFont=fs;busy=true;
        try{draw()}finally{busy=false}
      });
      observer.observe(wrap);
      document.fonts?.ready.then(()=>{if(wrap.isConnected){lastWidth=0;draw()}else observer.disconnect()});
    }
    return wrap;
  }
  const ns='http://www.w3.org/2000/svg';
  const svg=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));return n};
  const appendSvgMixedLine=(parent,value,x,dy,baseDir=firstStrongDirection(value))=>{
    const runs=directionalRuns(value,baseDir);
    runs.forEach((run,i)=>{
      const attrs={direction:run.direction,'unicode-bidi':run.direction===baseDir?'normal':'isolate'};
      if(i===0){attrs.x=x;attrs.dy=dy}
      const span=svg('tspan',attrs);span.textContent=run.text;parent.append(span);
    });
  };
  const clean=s=>String(s||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/?b>/gi,'').replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  const lines=String(source||'').split(/\r?\n/),direction=(lines.map(x=>x.match(/^\s*(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)\b/i)?.[1]?.toUpperCase()).find(Boolean)||'TD'),horizontalFlow=!mind&&(direction==='LR'||direction==='RL'),nodes=new Map(),edges=[],edgeKeys=new Set();
  let initialWidth=Number(availableWidth);
  if(!initialWidth){
    try{
      const host=document.querySelector('.reader .page')||document.querySelector('.page')||document.querySelector('#main');
      const style=host?getComputedStyle(host):null;
      const horizontalPadding=(parseFloat(style?.paddingLeft)||0)+(parseFloat(style?.paddingRight)||0);
      initialWidth=(host?.clientWidth||document.documentElement?.clientWidth||720)-horizontalPadding;
    }catch(_){initialWidth=document.documentElement?.clientWidth||720}
  }
  const screenWidth=document.documentElement?.clientWidth||720;
  // Use the real content width. Wide drawings scroll instead of being scaled down to fit.
  const layoutWidth=Math.max(160,Math.min(1200,initialWidth||screenWidth));
  // Every diagram is drawn 1:1 at the width it is shown in, with the same text size as the book around it.
  const scaledFlow=!mind&&!horizontalFlow;
  const textFont=fontPx;
  const makeMindWrap=(root,mode)=>{
    // Treat Mermaid diagrams like other illustrations so multi-column book layouts give them the full content width.
    const wrap=h('div',{className:'diagram-wrap illustration '+mode,style:'font-size:inherit'},root);
    if(!observe||typeof ResizeObserver==='undefined')return wrap;
    let lastWidth=0,lastFont=0,ro=null,mo=null,busy=false;
    const refresh=()=>{
      if(busy)return;
      if(!wrap.isConnected){ro?.disconnect();mo?.disconnect();return}
      const w=Math.max(160,Math.min(1200,wrap.clientWidth||layoutWidth));
      let fs=textFont;try{fs=parseFloat(getComputedStyle(wrap).fontSize)||textFont}catch(_){}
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

  // Mind maps inherit book typography; flowcharts use the responsive viewport-relative face above.
  let canvas=null,ctx=null;
  try{canvas=document.createElement('canvas');ctx=canvas.getContext('2d');if(ctx)ctx.font=(mind?'400 ':'600 ')+textFont+'px '+(getComputedStyle(document.body).fontFamily||'sans-serif')}catch(_){}
  const measure=s=>{
    if(!ctx)return String(s).length*textFont*.52;
    try{ctx.direction=firstStrongDirection(s);return ctx.measureText(s).width}
    catch(_){return String(s).length*textFont*.52}
  };
  const wrapLine=(text,max=184)=>{
    const result=[];
    for(const original of String(text).split('\n')){
      const words=original.split(/\s+/).filter(Boolean);
      if(!words.length){result.push('');continue}
      let line='';
      for(const word of words){
        if(measure(word)>max){
          // Never split a word: let its box grow to fit the complete token.
          if(line){result.push(line);line=''}
          result.push(word);
          continue;
        }
        const next=line?line+' '+word:word;
        if(line&&measure(next)>max){result.push(line);line=word}else line=next;
      }
      if(line)result.push(line);
    }
    return result;
  };
  const maxDepth=Math.max(0,...rankKeys);
  const maxBreadth=Math.max(1,...rankKeys.map(r=>order.get(r).length));
  const nodeMargin=mind?Math.max(8,Math.round(fontPx*.62)):15; // the safety margin a box keeps around its words
  const estimatedNodeWidth=mind?Math.max(96,Math.min(200,(layoutWidth-34-(maxBreadth-1)*12)/maxBreadth)):220;
  // Mind maps use their compact tree renderer; flowcharts always preserve their graph ranks and branches.
  if(mind){
    const width=layoutWidth,pad=8;
    const minW=Math.min(width-pad*2,Math.max(76,Math.round(fontPx*4.4)));
    const margin=Math.min(Math.max(8,Math.round(fontPx*.72)),Math.max(5,(minW-40)/2));
    const lineHeight=Math.max(16,Math.round(fontPx*1.46));
    // Reserve enough width for the deepest node so indentation cannot push it outside the SVG.
    const indent=maxDepth?Math.max(0,Math.min(26,(width-pad*2-minW)/maxDepth)):0;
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
      const room=Math.max(48,width-pad*2-depth*indent);
      const nodeMinW=Math.min(minW,room);
      const wanted=Math.min(room,Math.max(nodeMinW,Math.ceil(measure(labelOf(n)))+margin*2));
      const lines=wrapLine(labelOf(n),Math.max(32,wanted-margin*2));
      const textWidth=Math.max(0,...lines.map(measure));
      const w=Math.min(room,Math.max(nodeMinW,Math.ceil(textWidth)+margin*2));
      const h=Math.max(Math.round(fontPx*2.2),lines.length*lineHeight+margin*2);
      return {w,h,lines};
    };
    const pos=new Map(),prepared=new Map(),rows=new Map();let cursorY=10;
    const layout=(n,depth)=>{
      const box=boxOf(n,depth);
      const rawX=mirror?width-pad-depth*indent-box.w:pad+depth*indent;
      const x=Math.max(pad,Math.min(width-pad-box.w,rawX));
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
      // Keep the chosen font readable: if the natural boxes do not fit, stack the
      // children vertically instead of squeezing every label into narrow columns.
      if(widths&&!fitsRow(widths))widths=null;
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
    const height=cursorY+6,root=svg('svg',{width,height,viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Mindmap',class:'diagram-svg mindmap-svg',preserveAspectRatio:'xMidYMin meet'});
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
      const tx=p.x+p.w/2,baseDir=firstStrongDirection(n.label);
      const total=data.lines.length*lineHeight,startY=p.y+p.h/2-(total-lineHeight)/2+lineHeight*.34;
      const txt=svg('text',{x:tx,y:startY,'text-anchor':'middle',direction:baseDir,'unicode-bidi':'plaintext'});
      data.lines.forEach((value,i)=>appendSvgMixedLine(txt,value,tx,i?lineHeight:0,firstStrongDirection(value)));
      if(nodeStyle.color)txt.style.setProperty('fill',nodeStyle.color);
      g.append(txt);root.append(g);
    }
    return makeMindWrap(root,'mindmap-tree');
  }
  const pad=mind?12:scaledFlow?10:Math.max(16,Math.round(textFont*.9)),
    nw=mind?estimatedNodeWidth:(horizontalFlow?Math.max(180,Math.min(320,Math.round(layoutWidth*.62))):Math.max(96,Math.min(320,layoutWidth-pad*2))),
    gx=mind?12:scaledFlow?18:Math.max(18,Math.round(textFont*1.5)),
    gy=edges.some(e=>e[2])?Math.max(60,Math.round(textFont*4.2)):(mind?32:Math.max(40,Math.round(textFont*3))),
    prepared=new Map();
  // Siblings share one row while every label still reads well: no broken word, and at least three words
  // (or all of them, if fewer) on its first line. A box that would break that starts the next row.
  const words=text=>text.split(/\s+/).filter(x=>/[\p{L}\p{N}]/u.test(x)).length;
  const fitBox=(id,share)=>{
    const n=nodes.get(id),diamond=n.shape==='diamond',lineHeight=Math.round(textFont*1.38);
    // a long question in a narrow column becomes a hexagon: a diamond would have to be several times taller
    const hex=diamond&&wrapLine(n.label,share*.55).length>2;
    const inner=hex?share-36:diamond?share*.55:share-16,lines=wrapLine(n.label,inner),textWidth=Math.ceil(Math.max(0,...lines.map(measure)));
    const arrowWidth=isTree?0:Math.ceil( // tree layout wraps its arrow words instead
      Math.max(0,...edges.filter(e=>e[1]===id).map(e=>measure(e[2]))));
    const ok=textWidth<=inner&&arrowWidth<=share+gx-4&&words(lines[0])>=Math.min(3,words(n.label.split('\n')[0]));
    const w=hex?share:Math.min(share,Math.max(arrowWidth,diamond?Math.max(110,Math.ceil(textWidth/.55)+8):Math.max(56,textWidth+16)));
    const height=diamond&&!hex
      ?Math.max(56,Math.ceil(lines.length*lineHeight/(1-Math.min(.7,textWidth/w)))+8)
      :lines.length*lineHeight+18;
    return {ok,lines,w,height,hex};
  };
  const flowRows=new Map(),pos=new Map(),treeRoutes=new Map();
  // A tree (one parent per box) keeps every branch in its own column, so no connector ever crosses another.
  const isTree=scaledFlow&&topo.length===list.length&&list.every(n=>incoming.get(n.id).length<2);
  let treeHeight=0;
  if(isTree){
    const lineHeight=Math.round(textFont*1.38),indent=14,gap=12;
    const arrow=id=>edges.find(e=>e[1]===id&&e[2])?.[2]||'';
    const arrowLines=(id,w)=>arrow(id)?wrapLine(arrow(id),w-4):[];
    // children side by side (share each) while every label still reads well; the rest drop to the next row
    const pack=(kids,room)=>{
      const rows=[];let row=[];
      const share=count=>(room-gap*(count-1))/count;
      const good=(id,w)=>fitBox(id,w).ok&&(!outgoing.get(id).length||w>=Math.min(130,room));
      for(const id of kids){
        const next=[...row,id];
        if(row.length&&!next.every(k=>good(k,share(next.length)))){rows.push(row);row=[id]}else row=next;
      }
      rows.push(row);
      return rows.map(ids=>({ids,w:share(ids.length)}));
    };
    // places one box and its whole branch inside [x, x+room]; returns where the branch ends
    const place=(id,x,y,room,tall=0)=>{
      const box=fitBox(id,room);box.height=Math.max(box.height,tall);
      const cx=x+room/2,bottom=y+box.height;
      prepared.set(id,box);pos.set(id,{x:cx-box.w/2,y,w:box.w,h:box.height});
      const kids=outgoing.get(id);if(!kids.length)return bottom;
      let rows=pack(kids,room);
      // more than one row: a spine runs down the left margin, clear of every box
      const spine=rows.length>1?x+4:null;
      if(spine!==null)rows=pack(kids,room-indent);
      let cursor=bottom;
      for(const {ids,w} of rows){
        const labelRows=Math.max(0,...ids.map(id=>arrowLines(id,w).length));
        const busY=cursor+10,top=busY+14+labelRows*lineHeight;
        let end=top,left=x+(spine===null?0:indent);
        const tall=Math.max(...ids.map(child=>fitBox(child,w).height)); // one level, one height
        for(const child of ids){
          const childX=left+w/2;
          end=Math.max(end,place(child,left,top,w,tall));
          const path=spine===null
            ?[[cx,bottom],[cx,busY],[childX,busY],[childX,top]]
            :[[cx,bottom],[cx,bottom+5],[spine,bottom+5],[spine,busY],[childX,busY],[childX,top]];
          treeRoutes.set(id+'\u0000'+child,{d:'M '+path.map(p=>p.join(' ')).join(' L '),x:childX,y:top-8,lines:arrowLines(child,w),lineHeight});
          left+=w+gap;
        }
        cursor=end;
      }
      return cursor;
    };
    let y=pad;
    for(const n of list)if(!incoming.get(n.id).length)y=place(n.id,pad,y,layoutWidth-pad*2)+gx;
    treeHeight=y-gx+pad;
  }
  if(scaledFlow&&!isTree)for(const r of rankKeys){
    const share=count=>(layoutWidth-pad*2-gx*(count-1))/count,rows=[];
    let row=[];
    for(const id of order.get(r)){
      const next=[...row,id];
      if(row.length&&!next.every(i=>fitBox(i,share(next.length)).ok)){rows.push(row);row=[id]}else row=next;
    }
    rows.push(row);flowRows.set(r,rows);
    for(const ids of rows)for(const id of ids)prepared.set(id,fitBox(id,share(ids.length)));
  }
  for(const n of scaledFlow?[]:list){
    const diamond=n.shape==='diamond',lineHeight=mind?Math.round(fontPx*1.42):Math.round(textFont*1.38);
    if(!mind){
      const horizontalPadding=Math.round(textFont*2.2),nodeWidth=nw,
        shortLabel=!horizontalFlow&&n.label.trim().split(/\s+/).filter(Boolean).length<=2,
        labelWidth=diamond?nodeWidth:shortLabel
          ?Math.min(320,Math.max(110,Math.ceil(measure(n.label))+32),layoutWidth-pad*2)
          :nodeWidth;
      const linesOut=diamond
        ?wrapLine(n.label,Math.max(28,Math.round(nodeWidth*.48)-textFont))
        :shortLabel?[n.label]:wrapLine(n.label,Math.max(32,nodeWidth-horizontalPadding));
      // A w×t text box fits inside a diamond only if w/nodeWidth + t/height <= 1.
      const height=diamond
        ?Math.max(Math.round(textFont*7.5),Math.ceil((linesOut.length*lineHeight+textFont)/(1-(Math.max(0,...linesOut.map(measure))+textFont)/nodeWidth)))
        :Math.max(Math.round(textFont*5.2),linesOut.length*lineHeight+Math.round(textFont*2.2));
      prepared.set(n.id,{lines:linesOut,height,w:labelWidth});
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
  const rankStackHeight=r=>order.get(r).reduce((sum,id)=>sum+prepared.get(id).height,0)+Math.max(0,order.get(r).length-1)*gx;
  let width,height;
  if(isTree){width=layoutWidth;height=treeHeight}
  else if(horizontalFlow){
    const rankHeights=rankKeys.map(r=>Math.max(...order.get(r).map(id=>prepared.get(id).height)));
    const columnWidths=rankKeys.map(r=>Math.max(...order.get(r).map(id=>prepared.get(id).w)));
    const columnX=new Map();let cursorX=pad;
    rankKeys.forEach((r,i)=>{columnX.set(r,cursorX);cursorX+=columnWidths[i]+gy});
    width=Math.max(280,cursorX-gy+pad);
    height=Math.max(180,pad*2+Math.max(...rankKeys.map(rankStackHeight)));
    for(const r of rankKeys){
      const ids=order.get(r),columnH=rankStackHeight(r);
      let y=pad+(height-pad*2-columnH)/2;
      for(const id of ids){
        const p=prepared.get(id),x=direction==='RL'?width-pad-columnX.get(r)-p.w:columnX.get(r);
        pos.set(id,{x,y,w:p.w,h:p.height});
        y+=p.height+gx;
      }
    }
  }else{
    const rankRows=flowRows;
    const rankHeights=rankKeys.map(r=>rankRows.get(r).reduce((sum,ids,i)=>sum+Math.max(...ids.map(id=>prepared.get(id).height))+(i?gx:0),0));
    const rankY=new Map();let cursorY=pad;
    rankKeys.forEach((r,i)=>{rankY.set(r,cursorY);cursorY+=rankHeights[i]+gy});
    width=layoutWidth;height=cursorY-gy+pad;
    for(const r of rankKeys){
      let y=rankY.get(r);
      for(const ids of rankRows.get(r)){
        const rowH=Math.max(...ids.map(id=>prepared.get(id).height));
        const rowW=ids.reduce((sum,id)=>sum+prepared.get(id).w,0)+Math.max(0,ids.length-1)*gx;
        let x=(width-rowW)/2;
        for(const id of ids){
          const p=prepared.get(id);
          pos.set(id,{x,y:y+(rowH-p.height)/2,w:p.w,h:p.height});
          x+=p.w+gx;
        }
        y+=rowH+gx;
      }
    }
  }

  const root=svg('svg',{width,height,viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Mermaid flowchart',class:'diagram-svg'+(mind?' mindmap-svg mindmap-compact':''),preserveAspectRatio:'xMidYMin meet'});
  if(scaledFlow)root.setAttribute('style','max-height:none');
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
  // Route orthogonal edges through clear corridors. Nodes are expanded slightly so a
  // connector never touches or disappears beneath an unrelated rectangle.
  const routeAroundNodes=(start,end,fromId,toId)=>{
    const obstacles=[...pos.entries()].filter(([id])=>id!==fromId&&id!==toId).map(([id,p])=>({
      left:p.x-8,right:p.x+p.w+8,top:p.y-8,bottom:p.y+p.h+8
    }));
    const blocked=(x,y)=>obstacles.some(r=>x>r.left&&x<r.right&&y>r.top&&y<r.bottom);
    const clear=(a,b)=>{
      if(Math.abs(a.y-b.y)<.01)return !obstacles.some(r=>a.y>r.top&&a.y<r.bottom&&Math.max(Math.min(a.x,b.x),r.left)<Math.min(Math.max(a.x,b.x),r.right));
      if(Math.abs(a.x-b.x)<.01)return !obstacles.some(r=>a.x>r.left&&a.x<r.right&&Math.max(Math.min(a.y,b.y),r.top)<Math.min(Math.max(a.y,b.y),r.bottom));
      return false;
    };
    if(blocked(start.x,start.y)||blocked(end.x,end.y))return null;
    const xs=[start.x,end.x],ys=[start.y,end.y];
    obstacles.forEach(r=>{xs.push(r.left-2,r.right+2);ys.push(r.top-2,r.bottom+2)});
    const unique=a=>[...new Set(a.map(v=>Math.round(v*100)/100))].sort((x,y)=>x-y);
    const X=unique(xs),Y=unique(ys),key=(i,j)=>i+','+j;
    const si=X.indexOf(Math.round(start.x*100)/100),sj=Y.indexOf(Math.round(start.y*100)/100);
    const ti=X.indexOf(Math.round(end.x*100)/100),tj=Y.indexOf(Math.round(end.y*100)/100);
    const queue=[[si,sj]],previous=new Map([[key(si,sj),null]]);let found=false;
    for(let qi=0;qi<queue.length&&!found;qi++){
      const [i,j]=queue[qi],k=key(i,j);
      if(i===ti&&j===tj){found=true;break}
      for(const [ni,nj] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){
        if(ni<0||nj<0||ni>=X.length||nj>=Y.length)continue;
        const nk=key(ni,nj);if(previous.has(nk))continue;
        const a={x:X[i],y:Y[j]},b={x:X[ni],y:Y[nj]};
        if(blocked(b.x,b.y)||!clear(a,b))continue;
        previous.set(nk,k);queue.push([ni,nj]);
      }
    }
    if(!found)return null;
    const points=[];let k=key(ti,tj);
    while(k){const [i,j]=k.split(',').map(Number);points.push({x:X[i],y:Y[j]});k=previous.get(k)}
    points.reverse();
    const compact=[];
    for(const p of points){
      if(compact.length>=2){
        const a=compact[compact.length-2],b=compact[compact.length-1];
        if((Math.abs(a.x-b.x)<.01&&Math.abs(b.x-p.x)<.01)||(Math.abs(a.y-b.y)<.01&&Math.abs(b.y-p.y)<.01)){compact[compact.length-1]=p;continue}
      }
      compact.push(p);
    }
    return 'M '+compact.map(p=>p.x+' '+p.y).join(' L ');
  };
  // Round orthogonal corners without tracing the full outline of nearby boxes.
  // A small radius stays inside the routing clearance while keeping each turn smooth.
  const smoothOrthogonalPath=d=>{
    const tokens=String(d).match(/[MLHV]|-?\d+(?:\.\d+)?/g)||[],points=[];
    let x=0,y=0,command='';
    for(let i=0;i<tokens.length;){
      if(/[MLHV]/.test(tokens[i])){command=tokens[i++];continue}
      if(command==='M'||command==='L'){x=Number(tokens[i++]);y=Number(tokens[i++]);points.push({x,y})}
      else if(command==='H'){x=Number(tokens[i++]);points.push({x,y})}
      else if(command==='V'){y=Number(tokens[i++]);points.push({x,y})}
      else i++;
    }
    if(points.length<3)return d;
    let out='M '+points[0].x+' '+points[0].y;
    for(let i=1;i<points.length-1;i++){
      const a=points[i-1],b=points[i],c=points[i+1],
        before=Math.hypot(b.x-a.x,b.y-a.y),after=Math.hypot(c.x-b.x,c.y-b.y);
      if(before<.1||after<.1)continue;
      const radius=Math.min(8,before*.32,after*.32);
      const entry={x:b.x+(a.x-b.x)*radius/before,y:b.y+(a.y-b.y)*radius/before},
        exit={x:b.x+(c.x-b.x)*radius/after,y:b.y+(c.y-b.y)*radius/after};
      out+=' L '+entry.x+' '+entry.y+' Q '+b.x+' '+b.y+' '+exit.x+' '+exit.y;
    }
    const last=points[points.length-1];
    return out+' L '+last.x+' '+last.y;
  };
  const edgeLabels=[];
  for(let edgeIndex=0;edgeIndex<edges.length;edgeIndex++){
    const [a,b,label,edgeStyle]=edges[edgeIndex];
    const p=pos.get(a),q=pos.get(b);if(!p||!q)continue;
    const oi=outIndex.get(a+'\\u0000'+b)||0,ii=inIndex.get(a+'\\u0000'+b)||0;
    const oc=Math.max(1,outgoing.get(a).length),ic=Math.max(1,incoming.get(b).length);
    const x1=horizontalFlow?(direction==='RL'?p.x:p.x+p.w):p.x+p.w*(0.25+0.5*(oi+1)/(oc+1));
    const y1=horizontalFlow?p.y+p.h*(0.25+0.5*(oi+1)/(oc+1)):p.y+p.h-inset(a,p,x1);
    const x2=horizontalFlow?(direction==='RL'?q.x+q.w:q.x):q.x+q.w*(0.25+0.5*(ii+1)/(ic+1));
    const y2=horizontalFlow?q.y+q.h*(0.25+0.5*(ii+1)/(ic+1)):q.y+inset(b,q,x2);
    const mid=horizontalFlow?(direction==='RL'?(p.x+q.x+q.w)/2:(p.x+p.w+q.x)/2):p.y+p.h+Math.max(12,(q.y-p.y-p.h)/2);
    let markerEnd='url(#diagram-arrow)';
    if(edgeStyle?.stroke){
      const markerId='diagram-arrow-'+edgeIndex,customMarker=svg('marker',{id:markerId,viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto'});
      const arrow=svg('path',{d:'M 0 0 L 10 5 L 0 10 z'});arrow.style.setProperty('fill',edgeStyle.stroke);
      customMarker.append(arrow);defs.append(customMarker);markerEnd='url(#'+markerId+')';
    }
    const branch=treeRoutes.get(a+'\u0000'+b);
    const routed=branch?branch.d:routeAroundNodes({x:x1,y:y1},{x:x2,y:y2},a,b);
    const fallback=horizontalFlow?'M '+x1+' '+y1+' H '+mid+' V '+y2+' H '+x2:'M '+x1+' '+y1+' V '+mid+' H '+x2+' V '+y2;
    const path=svg('path',{d:smoothOrthogonalPath(routed||fallback),class:'diagram-edge','marker-end':markerEnd});
    if(edgeStyle?.stroke)path.style.setProperty('stroke',edgeStyle.stroke);
    root.append(path);
    if(label){
      const direction=firstStrongDirection(label);
      const labelX=branch?branch.x:horizontalFlow?mid:x2;
      const t=svg('text',{x:labelX,y:branch?branch.y:horizontalFlow?Math.min(y1,y2)-8:y2-22,'text-anchor':'middle',class:'diagram-edge-label',direction,'unicode-bidi':'plaintext'});
      if(edgeStyle?.color)t.style.setProperty('fill',edgeStyle.color);
      if(branch){t.setAttribute('y',branch.y-(branch.lines.length-1)*branch.lineHeight);branch.lines.forEach((line,i)=>appendSvgMixedLine(t,line,labelX,i?branch.lineHeight:0,direction))}
      else appendSvgMixedLine(t,label,labelX,0,direction);edgeLabels.push(t);
    }
  }
  root.append(...edgeLabels); // after all paths, so no line crosses a label

  const arabic=/[\u0600-\u06FF]/,labelCounts=new Map();
  for(const n of list){const key=n.label.trim().toLocaleLowerCase();labelCounts.set(key,(labelCounts.get(key)||0)+1)}
  for(const n of list){
    const p=pos.get(n.id),data=prepared.get(n.id),g=svg('g',{class:'diagram-node','data-node-id':n.id,'data-duplicate-label':labelCounts.get(n.label.trim().toLocaleLowerCase())>1?'true':'false'});
    const shape=data.hex
      ?svg('path',{d:'M '+(p.x+14)+' '+p.y+' L '+(p.x+p.w-14)+' '+p.y+' L '+(p.x+p.w)+' '+(p.y+p.h/2)+' L '+(p.x+p.w-14)+' '+(p.y+p.h)+' L '+(p.x+14)+' '+(p.y+p.h)+' L '+p.x+' '+(p.y+p.h/2)+' Z'})
      :n.shape==='diamond'
      ?svg('path',{d:'M '+(p.x+p.w/2)+' '+p.y+' L '+(p.x+p.w)+' '+(p.y+p.h/2)+' L '+(p.x+p.w/2)+' '+(p.y+p.h)+' L '+p.x+' '+(p.y+p.h/2)+' Z'})
      :svg('rect',{x:p.x,y:p.y,width:p.w,height:p.h,rx:n.shape==='round'?24:12});
    const nodeStyle=styleForNode(n);
    if(nodeStyle.fill)shape.style.setProperty('fill',nodeStyle.fill);
    if(nodeStyle.stroke)shape.style.setProperty('stroke',nodeStyle.stroke);
    g.append(shape);
    const anchor='middle',lineHeight=mind?fontPx*1.22:textFont*1.38,total=data.lines.length*lineHeight,startY=p.y+p.h/2-(total-lineHeight)/2+(mind?lineHeight*.34:lineHeight*.36);
    const txt=svg('text',{x:p.x+p.w/2,y:startY,'text-anchor':anchor,direction:firstStrongDirection(n.label),'unicode-bidi':'plaintext'});
    data.lines.forEach((value,i)=>appendSvgMixedLine(txt,value,p.x+p.w/2,i?lineHeight:0,firstStrongDirection(value)));
    if(nodeStyle.color)txt.style.setProperty('fill',nodeStyle.color);
    g.append(txt);
    if(labelCounts.get(n.label.trim().toLocaleLowerCase())>1){
      const title=svg('title');title.textContent='Duplicate label in source; retained as a separate node.';g.append(title);
    }
    root.append(g);
  }
  return makeMindWrap(root,mind?'mindmap-compact':'');
}
/* Keep each illustration's own maximum width. The row layout then fits as many
   drawings as their individual dimensions allow, instead of imposing a fixed count. */
/* Fit all SVG panels to one shared row height without forcing overflow on narrow
   tablets. The computed height is capped, but never raised above the width-fit value. */
function fitPanelRow(row,aspects){
  if(!row||!Array.isArray(aspects)||!aspects.length)return;
  const ratios=aspects.map(Number);
  if(ratios.some(r=>!Number.isFinite(r)||r<=0))return;
  const GAP=16,MAX_H=460;
  let observer=null,lastWidth=-1;
  const fit=()=>{
    if(!row.isConnected){observer?.disconnect();return}
    const width=row.clientWidth;
    if(!width)return;
    const sum=ratios.reduce((a,b)=>a+b,0);
    const height=Math.max(1,Math.min(MAX_H,(width-GAP*(ratios.length-1))/sum));
    row.style.setProperty('--row-h',height+'px');
    lastWidth=width;
  };
  fit();
  if(typeof ResizeObserver==='undefined')return;
  observer=new ResizeObserver(()=>{
    if(!row.isConnected){observer.disconnect();return}
    const width=row.clientWidth;
    if(Math.abs(width-lastWidth)<2)return;
    fit();
  });
  observer.observe(row);
}
function illustrationWidth(width,height){
  const ratio=Number(width)/Number(height);
  // Portrait panels need room too: do not squeeze tall drawings into a narrow cap.
  return ratio<.85?420:ratio<1.6?380:420;
}
function sizeIllustrationBlock(el,b){
  if(b.type==='diagram'){
    const raw=String(b.text||'').trim().replace(/^\x60{3}svg\s*|\s*\x60{3}$/gi,'');
    if(!/^<svg[\s>]/i.test(raw))return;
    const tag=raw.match(/^<svg[^>]*>/i)?.[0]||'';
    const vb=tag.match(/\sviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    const width=vb?.[1]||tag.match(/\swidth\s*=\s*["']([\d.]+)/i)?.[1];
    const height=vb?.[2]||tag.match(/\sheight\s*=\s*["']([\d.]+)/i)?.[1];
    if(width&&height)el.style.setProperty('--drawing-max-width',illustrationWidth(width,height)+'px');
    return;
  }
  if(b.type==='image'){
    const img=el.querySelector('.illustration img');
    if(!img)return;
    const apply=()=>{
      if(!img.naturalWidth||!img.naturalHeight)return;
      const cap=illustrationWidth(img.naturalWidth,img.naturalHeight);
      el.style.setProperty('--drawing-max-width',Math.min(cap,img.naturalWidth)+'px');
    };
    if(img.complete)apply();else img.addEventListener('load',apply,{once:true});
  }
}
/* One content model, used by the editor page, the reader and paper pages. */
function blockBody(b){
  const lines=b.text.split('\n').filter(x=>x.trim());
  if(b.kind)return callout(b.text,b.kind);
  switch(b.type){
    case 'heading':return h('h3',{dir:textDir(b.text),className:'lv'+(b.level||1)},title(b.text||t('heading')));
    case 'list':if(lines.every(x=>/^[A-Da-d][.)]\s/.test(x)))return h('ul',{className:'options'},lines.map(x=>h('li',{},h('b',{},x[0].toUpperCase()),h('span',{dir:textDir(x.slice(2).trim())},inline(x.slice(2).trim())))));
      return h('ul',{dir:textDir(lines.join(' '))},rows(lines,(kids,cls)=>h('li',{dir:textDir(lines.join(' ')),className:cls},kids)));
    case 'table':return h('div',{className:'tbl'},h('table',{dir:textDir(b.text)},h('tbody',{},lines.map(r=>h('tr',{},r.split('|').map(c=>h('td',{dir:textDir(c.trim())},inline(c.trim()))))))));
    case 'quote':return h('blockquote',{dir:textDir(b.text)},inline(b.text||t('quote')));
    case 'card':return callout(b.text||t('card'));
    case 'image':return h('figure',{className:'illustration'},b.src?h('img',{src:b.src,alt:b.text}):h('div',{className:'empty'},t('image')),b.text&&h('figcaption',{dir:textDir(b.text)},rich(b.text)));
    case 'diagram':return diagramSvg(b.text);
    default:return paragraph(b.text||t('paragraph'));
  }
}
const plainBlock=b=>{
  const el=h('div',{className:'block','data-id':b.id},blockBody(b));
  sizeIllustrationBlock(el,b);
  return el;
};

function sectionEl(x,wrap,paint=true){
  return h('section',{className:'sec c'+x.color},
    h('div',{className:'sec-head'+(x.head?'':' slim')},
      h('div',{className:'sec-title'},x.head&&wrap(x.head,x.index)),
      paint&&btn(icon('palette'),()=>pickColor(x.owner),{className:'paint','aria-label':t('sectionColour')})),
    h('div',{className:'sec-body'},x.items.map(({b,i})=>wrap(b,i))));
}
function pickColor(owner){
  sheet(t('sectionColour'),h('div',{className:'row'},Array.from({length:COLORS},(_,i)=>btn('',()=>{
    owner.color=i;touch();$('#dlg').close();const y=scrollY;render();scrollTo(0,y);
  },{className:'swatch c'+i,'aria-label':t('sectionColour')+' '+(i+1)}))));
}
/* bottom sheet used for small choices */
function sheet(heading,...kids){
  const dlg=$('#dlg'); dlg.className='bottom';
  dlg.replaceChildren(h('div',{className:'fields'},h('h3',{dir:'auto'},heading),kids,btn(t('cancel'),()=>dlg.close())));
  if(!dlg.open)dlg.showModal();
}

/* ---------------- the editor ---------------- */
function move(from,to){
  if(to<0||to>=ch.blocks.length||from<0)return;
  snap(t('drag'));
  ch.blocks.splice(to,0,...ch.blocks.splice(from,1)); touch(); render();
}
function remove(i){
  snap(t('deleted'));
  const list=ch.blocks,[gone]=list.splice(i,1); sel=null; touch(); render();
  toast(t('deleted'));
}
function drop(list,item,msg,after){
  const i=list.indexOf(item); if(i<0)return;
  list.splice(i,1); sel=null; touch(); after(i); render();
  toast(msg,()=>{list.splice(i,0,item);render()});
}
const fileField=done=>h('label',{},t('chooseImage'),h('input',{type:'file',accept:'image/png,image/jpeg,image/webp,image/gif',onchange:e=>readImage(e.target,done)}));
function readImage(input,done){
  const f=input.files[0]; if(!f)return;
  if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type))return toast(t('badImage'));
  if(f.size>5e6)return toast(t('tooBig'));
  const r=new FileReader(); r.onload=()=>done(r.result); r.onerror=()=>toast(t('badImage')); r.readAsDataURL(f);
}
function mindmapEntries(source){
  const entries=[],stack=[],lines=String(source||'').split(/\r?\n/);
  const first=lines.find(raw=>raw.trim()&&!/^\s*mindmap\s*$/i.test(raw)&&!/^\s*(?:classDef|style|class|linkStyle)\s+/i.test(raw));
  const baseIndent=first?(first.match(/^\s*/)||[''])[0].replace(/\t/g,'  ').length:0;
  lines.forEach((raw,index)=>{
    if(!raw.trim()||/^\s*mindmap\s*$/i.test(raw)||/^\s*(?:classDef|style|class|linkStyle)\s+/i.test(raw))return;
    const indent=(raw.match(/^\s*/)||[''])[0].replace(/\t/g,'  ').length,depth=Math.max(0,Math.floor((indent-baseIndent)/2));
    const content=raw.trim().replace(/:::[\w-]+$/,'');
    const label=content.replace(/^[A-Za-z0-9_-]+\(\((.*)\)\)$/,'$1').replace(/^[A-Za-z0-9_-]+\[\[(.*)\]\]$/,'$1');
    while(stack.length>depth)stack.pop();
    const entry={index,depth,indent,label,parentIndex:depth&&stack[depth-1]?stack[depth-1].index:null};
    entries.push(entry);stack[depth]=entry;stack.length=depth+1;
  });
  return entries;
}
function mindmapAddNode(source,parentIndex,label){
  const lines=String(source||'').split(/\r?\n/),entries=mindmapEntries(source);
  const parent=entries.find(x=>x.index===parentIndex)||entries[0];
  if(!parent)return lines.concat('  '+label).join('\n');
  let at=parent.index+1;
  while(at<lines.length){
    const raw=lines[at];
    if(/^\s*(?:classDef|style|class|linkStyle)\s+/i.test(raw))break;
    if(!raw.trim()){at++;continue}
    const depth=Math.max(0,Math.floor(((raw.match(/^\s*/)||[''])[0].replace(/\t/g,'  ').length-(entries[0]?.indent||0))/2));
    if(depth<=parent.depth)break;
    at++;
  }
  lines.splice(at,0,' '.repeat(parent.indent+2)+label);
  return lines.join('\n');
}
function mindmapDeleteNode(source,index){
  const lines=String(source||'').split(/\r?\n/),entry=mindmapEntries(source).find(x=>x.index===index);
  if(!entry||entry.depth===0)return source;
  let end=entry.index+1;
  while(end<lines.length){
    const raw=lines[end];
    if(/^\s*(?:classDef|style|class|linkStyle)\s+/i.test(raw))break;
    if(raw.trim()){
      const depth=Math.max(0,Math.floor(((raw.match(/^\s*/)||[''])[0].replace(/\t/g,'  ').length-(entry.indent-entry.depth*2))/2));
      if(depth<=entry.depth)break;
    }
    end++;
  }
  lines.splice(entry.index,end-entry.index);
  return lines.join('\n');
}
function mindmapEditorTools(b){
  const entries=mindmapEntries(b.text);
  if(entries.length<1)return null;
  const parent=h('select',{'aria-label':t('mindmapParent')},
    entries.map(e=>h('option',{value:String(e.index)},'　'.repeat(Math.min(6,e.depth))+e.label)));
  parent.value=String(entries[0].index);
  const name=h('input',{type:'text',placeholder:t('mindmapNewCategory'),'aria-label':t('mindmapNewCategory')});
  const add=btn(t('mindmapAddCategory'),()=>{
    const label=name.value.trim().replace(/[\r\n]+/g,' ');
    if(!label)return toast(t('mindmapNameRequired'));
    snap(t('mindmapEdit'));b.text=mindmapAddNode(b.text,Number(parent.value),label);touch();render();
  },{className:'primary'});
  const remove=btn(t('mindmapDeleteCategory'),()=>{
    const selected=entries.find(e=>e.index===Number(parent.value));
    if(!selected||selected.depth===0)return;
    snap(t('mindmapEdit'));b.text=mindmapDeleteNode(b.text,selected.index);touch();render();
  },{className:'danger'});
  parent.addEventListener('change',()=>{const selected=entries.find(e=>e.index===Number(parent.value));remove.disabled=!selected||selected.depth===0});
  remove.disabled=true;
  return h('div',{className:'mindmap-tools'},parent,name,add,remove,...(DIAGRAM_FONT_CONTROLS_ENABLED?[mindmapFontTools()]:[]));
}
function blockEl(b,i){
  const on=sel===b.id;
  const el=h('div',{className:'block'+(on?' on':''),tabIndex:0,'data-id':b.id},blockBody(b));
  sizeIllustrationBlock(el,b);
  el.addEventListener('click',()=>{if(!on){snap(t('edit'));sel=b.id;render()}});
  el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===el){snap(t('edit'));sel=b.id;render();$('.block.on textarea')?.focus()}});
  el.addEventListener('dragover',e=>e.preventDefault());
  el.addEventListener('drop',e=>{e.preventDefault();move(ch.blocks.findIndex(x=>x.id===e.dataTransfer.getData('text/plain')),i)});
  if(on){
    const hint=b.type==='list'?t('listHint'):b.type==='table'?t('tableHint'):b.type==='image'?t('captionHint'):t(b.type);
    let mindTools=null;
    const area=h('textarea',{value:b.text,dir:'auto','aria-label':hint,placeholder:hint,
      oninput:e=>{b.text=e.target.value;touch();el.replaceChild(blockBody(b),el.firstChild);
        sizeIllustrationBlock(el,b);if(mindTools){const fresh=mindmapEditorTools(b);if(fresh){mindTools.replaceWith(fresh);mindTools=fresh}else{mindTools.remove();mindTools=null}}}});
    mindTools=b.type==='diagram'&&/^\s*mindmap\s*$/im.test(b.text)?mindmapEditorTools(b):null;
    el.append(h('div',{className:'tools'},area,mindTools,b.type==='image'&&fileField(src=>{b.src=src;touch();render()}),
      h('div',{className:'row'},
        b.type==='heading'&&h('select',{'aria-label':t('level'),style:'width:auto;min-height:40px',onclick:e=>e.stopPropagation(),
          onchange:e=>{b.level=+e.target.value;touch();render()}},[1,2,3].map(v=>h('option',{value:v,selected:(b.level||1)===v},t('lv'+v)))),
        h('span',{className:'handle',draggable:true,title:t('drag'),ondragstart:e=>e.dataTransfer.setData('text/plain',b.id)},'⠿'),
        btn('↑',e=>{e.stopPropagation();move(i,i-1)},{'aria-label':t('up'),disabled:i===0}),
        btn('↓',e=>{e.stopPropagation();move(i,i+1)},{'aria-label':t('down'),disabled:i===ch.blocks.length-1}),
        btn(t('del'),e=>{e.stopPropagation();remove(i)},{className:'danger'}),
        bk.chapters.length>1&&h('select',{'aria-label':t('moveTo'),style:'width:auto;min-height:40px',onclick:e=>e.stopPropagation(),
          onchange:e=>{
            const dest=bk.chapters.find(c=>c.id===e.target.value),from=ch.blocks;
            if(!dest)return;
            snap(t('moveTo'));
            from.splice(from.indexOf(b),1);dest.blocks.push(b);sel=null;touch();render();
            toast(t('moved'))}},
          h('option',{value:''},t('moveTo')),bk.chapters.filter(c=>c!==ch).map(c=>h('option',{value:c.id},c.title||t('chapter')))),
        btn(t('done'),e=>{e.stopPropagation();sel=null;render()},{className:'primary'}))));
  }
  return el;
}

function deleteDialog(){
  const book=bk, boxes=book.chapters.map(c=>h('input',{type:'checkbox',value:c.id,checked:c===ch,onchange:()=>count()}));
  const ok=btn('',()=>{
    snap(t('delChapters'));
    const gone=new Set(boxes.filter(x=>x.checked).map(x=>x.value)), old=book.chapters, was=ch;
    book.chapters=old.filter(c=>!gone.has(c.id));
    if(!book.chapters.length)book.chapters=[chapter(t('chapter')+' 1')];
    if(!book.chapters.includes(ch))ch=book.chapters[0];
    sel=null; touch(); $('#dlg').close(); render();
    toast(t('chaptersDeleted')+num(gone.size));
  },{className:'danger'});
  const count=()=>{const n=boxes.filter(x=>x.checked).length;ok.textContent=t('delSelected')+' ('+num(n)+')';ok.disabled=!n};
  count();
  sheet(t('delChapters'),
    btn(t('selectAll'),()=>{const all=boxes.some(x=>!x.checked);for(const x of boxes)x.checked=all;count()}),
    h('div',{className:'fields'},book.chapters.map((c,i)=>h('label',{className:'pick'},boxes[i],h('bdi',{},c.title||t('chapter'))))),ok);
}
/* Older imports split every big heading into a chapter; this puts them back into one. */
function mergeChapters(b){
  snap(t('merge'));
  const old=b.chapters, one=chapter(t('chapter')+' 1');
  for(const c of old){
    const named=c.title&&!PLACEHOLDER.test(c.title);
    if(named){const head={...block('heading',c.title),level:1};if(c.color!=null)head.color=c.color;one.blocks.push(head)}
    one.blocks.push(...c.blocks.map(k=>named&&k.type==='heading'&&(k.level||1)===1?{...k,level:2}:k));
  }
  b.chapters=[one]; if(bk===b)ch=one; touch(); render();
  toast(t('merged'));
}

function chapbarEl(){
  const add=btn('＋',()=>{snap(t('newChapter'));const c=chapter(t('chapter')+' '+(bk.chapters.length+1));bk.chapters.splice(bk.chapters.indexOf(ch)+1,0,c);ch=c;sel=null;touch();render()},{className:'ic','aria-label':t('newChapter'),title:t('newChapter')});
  const del=btn('🗑',()=>deleteChapter(),{className:'ic del','aria-label':t('delChapter'),title:t('delChapter'),disabled:bk.chapters.length<2});
  const merge=btn('⇄',()=>mergeDialog(),{className:'ic merge','aria-label':t('merge'),title:t('merge'),disabled:bk.chapters.length<2});
  const cols=h('div',{className:'seg',role:'group','aria-label':t('columns')},[1,2,3].map(n=>
    btn(t('cols'+n),()=>{snap(t('columns'));ch.cols=n;touch();render()},{'aria-pressed':String((ch.cols||1)===n),'aria-label':t('columns')+' '+n})));
  const status=h('select',{id:'status',onchange:e=>{snap(t('status'));ch.status=e.target.value;touch();render()}},
    Object.keys(STATUS).map(k=>h('option',{value:k,selected:k===(ch.status||'not_started')},t(k))));
  const title=h('input',{id:'chapterTitle',value:ch.title,dir:'auto','aria-label':t('chapterTitle'),onfocus:()=>snap(t('chapterTitle')),
    oninput:e=>{ch.title=e.target.value;touch();const cur=$('.chapters [aria-current] bdi');if(cur)cur.textContent=ch.title||t('chapter')}});
  return h('div',{className:'chapbar'},title,add,del,merge,h('div',{className:'spacer'}),cols,status);
}
function blocksEl(){
  const inner=ch.blocks.length?sections(ch).map(x=>sectionEl(x,blockEl)):h('div',{className:'empty'},t('empty'));
  return h('div',{className:'blocks'+(ch.cols>1?' cols':''),style:ch.cols>1?'--cols:'+ch.cols:null},inner);
}
views.editor=()=>{
  const railItems=[]; let railDoor=null;
  bk.chapters.forEach(c=>{
    if(c.doorTitle&&c.doorTitle!==railDoor){railItems.push(h('div',{className:'doorLabel',dir:'auto'},c.doorTitle));railDoor=c.doorTitle}
    else if(!c.doorTitle)railDoor=null;
    railItems.push(btn([h('span',{title:t(c.status||'not_started')},STATUS[c.status||'not_started']+' '),h('bdi',{},c.title||t('chapter'))],()=>{ch=c;sel=null;render()},{'aria-current':c===ch&&'true'}));
  });
  const rail=h('div',{className:'chapters'},railItems);
  const adder=h('div',{className:'adder'},['heading','paragraph','card','quote','list','table','image','diagram'].map(type=>
    btn('＋ '+t(type),()=>{snap(t('addContent'));const b=block(type);ch.blocks.push(b);sel=b.id;touch();render();$('.block.on textarea')?.focus()})));
  return [
    head(bk.cover.title||t('untitled'),btn(t('editCover'),()=>go('cover')),btn(t('addContent'),importDialog),btn(t('read'),()=>go('reader'),{className:'primary'})),
    h('div',{className:'work'},rail,h('div',{},h('article',{className:'page editing'},chapbarEl(),blocksEl()),adder))
  ];
};
/* one chapter goes away; the book always keeps at least one */
function deleteChapter(){
  if(bk.chapters.length<2)return;
  snap(t('delChapter'));
  const i=bk.chapters.indexOf(ch);
  bk.chapters.splice(i,1);
  ch=bk.chapters[Math.max(0,i-1)]||bk.chapters[0];
  sel=null; touch(); render(); toast(t('chaptersDeleted')+'1');
}
/* merge several chapters into the first one picked */
function mergeDialog(){
  const picked=new Set([ch.id]);
  const boxes=bk.chapters.map(c=>h('input',{type:'checkbox',checked:c===ch,onchange:e=>{e.target.checked?picked.add(c.id):picked.delete(c.id);count()}}));
  const ok=btn('',()=>{
    const list=bk.chapters.filter(c=>picked.has(c.id));
    if(list.length<2)return;
    snap(t('merge'));
    const target=list[0];
    for(const c of list.slice(1)){
      if(c.title&&!PLACEHOLDER.test(c.title))target.blocks.push({...block('heading',c.title),level:1});
      target.blocks.push(...c.blocks);
    }
    target.title=target.title||t('chapter');
    bk.chapters=bk.chapters.filter(c=>c===target||!picked.has(c.id));
    ch=target; sel=null; touch(); $('#dlg').close(); render(); toast(t('mergeSel')+' '+num(list.length));
  },{className:'primary'});
  const count=()=>{ok.textContent=t('mergeSel')+' ('+num(picked.size)+')';ok.disabled=picked.size<2};
  count();
  sheet(t('merge'),h('p',{className:'muted'},t('mergeHint')),
    h('div',{className:'fields'},bk.chapters.map((c,i)=>h('label',{className:'pick'},boxes[i],h('bdi',{},c.title||t('chapter'))))),ok);
}


/* ---------------- cover studio: optional, never in the way of writing ---------------- */
views.cover=()=>{
  draft=draft||{...bk.cover};
  const stage=h('div',{className:'stage'},coverEl(draft));
  const redraw=()=>stage.replaceChildren(coverEl(draft));
  const set=(k,v,full)=>{draft[k]=v;full?render():redraw()};
  const text=k=>h('label',{},t(k),h('input',{value:draft[k],dir:'auto',maxLength:90,oninput:e=>set(k,e.target.value)}));
  const seg=(k,opts,label=k)=>h('div',{},h('label',{},t(label)),h('div',{className:'row seg'},opts.map(([v,key])=>btn(t(key),()=>set(k,v,true),{'aria-pressed':String(draft[k]===v)}))));
  const range=(k,label,min,max)=>h('label',{},t(label),h('input',{type:'range',min,max,value:draft[k],oninput:e=>set(k,+e.target.value)}));
  const leave=()=>{
    if(fresh===bk){const i=books.indexOf(bk);if(i>=0)books.splice(i,1);bk=books[0]||null;ch=bk&&bk.chapters[0];touch()}
    fresh=null; go('library');
  };
  return [
    head(t('cover'),
      btn(t('cancel'),leave),
      btn(t('save'),()=>{snap(t('editCover'));fresh=null;bk.cover={...draft};touch();go('editor');toast(t('saved'))},{className:'primary'})),
    h('div',{className:'studio'},stage,
      h('div',{className:'fields'},
        text('title'),text('subtitle'),text('author'),
        seg('mode',[['color','colorStyle'],['image','imageStyle']],'style'),
        draft.mode==='image'
          ?[fileField(src=>{if(draft)set('src',src,true)}),range('x','posX',0,100),range('y','posY',0,100),range('zoom','zoom',100,250)]
          :[h('div',{},h('label',{},t('colour')),
              h('div',{className:'row'},['#2d47d6','#172033','#0f7b6c','#8a3b5c','#c2502e','#4a2c6d','#14505c','#5a3a29','#2b2b2e','#e9ecf2'].map(c=>btn('',()=>{
                draft.color=c;draft.ink=c==='#e9ecf2'?'#172033':'#ffffff';render()
              },{className:'swatch',style:'background:'+c,'aria-label':c,'aria-pressed':String(draft.color===c)})),
                h('input',{type:'color',value:draft.color,'aria-label':t('colour'),oninput:e=>set('color',e.target.value)}))),
            seg('pattern',[['none','none'],['lines','lines'],['dots','dots'],['frame','frame'],...ORNAMENTS.map(p=>[p,p])])],
        h('label',{},t('textColour'),h('input',{type:'color',value:draft.ink,oninput:e=>set('ink',e.target.value)})),
        seg('font',[['modern','modern'],['classic','classic'],['adlam','adlam']]),
        seg('align',[['start','start'],['center','center']]),
        seg('place',[['top','top'],['middle','middle'],['bottom','bottom']])))]
};
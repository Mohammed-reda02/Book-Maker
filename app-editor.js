'use strict';
/* Book Maker v2 - text rendering shared by editor, reader and paper pages,
   plus the editor screen and the cover studio. */

/* In an Arabic line, keep a Latin phrase together with its own punctuation ("… : Wie alt bist du?"). */
const LATIN=/([A-Za-zÀ-ɏ](?:[A-Za-zÀ-ɏ0-9 ,'’\-]*[A-Za-zÀ-ɏ0-9])?(?:(?<=[A-Za-zÀ-ɏ0-9] [A-Za-zÀ-ɏ0-9]+)[.?!…]+)?)/;
const ARABIC=/[\u0600-\u06FF]/;
const isRtl=x=>ARABIC.test(x.match(/[A-Za-zÀ-ɏ\u0590-\u08FF]/)?.[0]||'');
function rich(x,rtl=isRtl(x)){
  return rtl?x.split(LATIN).map((part,i)=>i%2?h('bdi',{dir:'ltr'},part):part):x;
}
const TERM=/(\*\*[^*]+\*\*|„[^“”]+[“”]|\([A-Za-zÀ-ɏ][^()\u0600-\u06FF]*\))/;
const W='[A-Za-zÀ-ɏ(.][A-Za-zÀ-ɏ0-9().]*';
const FORMULA=new RegExp(`(${W}(?: ${W})*(?: \\+ ${W}(?: ${W})*)+)`); // spaces required, so there is one way to match
function inline(x,rtl=isRtl(x)){
  return (x.includes(' + ')?x.split(FORMULA):[x]).flatMap((f,i)=>i%2
    ?[h('bdi',{dir:'ltr',className:'formula'},f.split('+').map((w,n)=>h('span',{className:'c'+n%6},w.trim())))]
    :f.split(TERM).map((part,j)=>j%2?h('bdi',{className:'term'},part.replace(/^\*\*|\*\*$/g,'')):rich(part,rtl)));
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
  if(!m)return h('div',{className:'card'+(cont?' k-'+cont:'')},rows(lines,(kids,cls)=>h('div',{dir:'auto',className:cls},kids)));
  const [kind,mark]=kindOf(m[1]);
  return h('div',{className:'card k-'+kind},h('div',{className:'ct',dir:'auto'},icon(mark),rich(m[1])),
    rows([m[2],...lines.slice(1)].filter((x,i)=>x||i),(kids,cls)=>h('div',{dir:'auto',className:cls},kids)));
}
function paragraph(text){
  if(LABEL.test(text))return callout(text);
  if(/[:：]$/.test(text)&&text.length<50)return h('p',{dir:'auto',className:'sub'},'▸ ',rich(text));
  return h('p',{dir:'auto'},line(text));
}
/* "Deutsch – عربي" titles go on two lines */
function title(text){
  const p=text.split(/\s+[–—]\s+/);
  return p.length===2&&ARABIC.test(p[0])!==ARABIC.test(p[1])?[h('span',{dir:'auto'},p[0]),h('small',{dir:'auto'},p[1])]:rich(text);
}
/* "Label: rest" shows the label in bold */
function line(x){
  const m=x.match(/^([^:：.!?؟]{2,28}[:：])\s+(.+)$/);
  return m?[h('b',{},rich(m[1])),' ',h('bdi',{},inline(m[2]))]:inline(x);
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
function diagramSvg(source){
  const ns='http://www.w3.org/2000/svg';
  const svg=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));return n};
  const clean=s=>String(s||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/?b>/gi,'').replace(/&quot;/g,'\"').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  const lines=source.split(/\r?\n/),nodes=new Map(),edges=[];
  const add=(id,label=id,shape='rect')=>{if(!nodes.has(id))nodes.set(id,{id,label:clean(label),shape});else if(label!==id)nodes.get(id).label=clean(label)};
  const mind=lines.some(x=>/^\s*mindmap\s*$/i.test(x));
  if(mind){const stack=[];for(const raw of lines){if(!raw.trim()||/^\s*mindmap\s*$/i.test(raw))continue;const indent=(raw.match(/^\s*/)||[''])[0].replace(/\t/g,'  ').length;const label=raw.trim().replace(/^[+*\-]\s*/,'').replace(/^[A-Za-z0-9_-]+\(\((.*)\)\)$/,'$1');const depth=Math.floor(indent/2),id='m'+nodes.size;add(id,label);while(stack.length>depth)stack.pop();if(stack.length)edges.push([stack[stack.length-1],id]);stack[depth]=id;}}
  else{for(const raw of lines){const line=raw.trim();if(!line||/^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b/i.test(line)||line.startsWith('%%'))continue;for(const m of line.matchAll(/([A-Za-z]\w*)\s*\{\s*\"([^\"]*)\"\s*\}/g))add(m[1],m[2],'diamond');for(const m of line.matchAll(/([A-Za-z]\w*)\s*\[\s*\"([^\"]*)\"\s*\]/g))add(m[1],m[2],'rect');for(const m of line.matchAll(/([A-Za-z]\w*)\s*\(\s*\"([^\"]*)\"\s*\)/g))add(m[1],m[2],'round');for(const m of line.matchAll(/([A-Za-z]\w*)\s*-->\s*([A-Za-z]\w*)/g)){add(m[1]);add(m[2]);edges.push([m[1],m[2]]);}}}
  if(!nodes.size)return h('div',{className:'diagram-fallback',dir:'auto'},'Unsupported Mermaid syntax. Edit the source to use flowchart TD or indented mindmap.');
  const list=[...nodes.values()],rank=new Map(),outgoing=new Map();for(const [a,b] of edges){if(!outgoing.has(a))outgoing.set(a,[]);outgoing.get(a).push(b)}
  const visit=(start)=>{const queue=[start];if(!rank.has(start))rank.set(start,0);while(queue.length){const a=queue.shift();for(const b of outgoing.get(a)||[])if(!rank.has(b)){rank.set(b,(rank.get(a)||0)+1);queue.push(b)}}};
  if(list.length)visit(list[0].id);for(const n of list)if(!rank.has(n.id))visit(n.id);
  const groups=new Map();for(const n of list){const r=rank.get(n.id)||0;if(!groups.has(r))groups.set(r,[]);groups.get(r).push(n)}
  const maxRank=Math.max(...groups.keys()),nw=190,nh=116,gx=34,gy=46,pad=24,width=Math.max(280,...[...groups.values()].map(g=>g.length*nw+(g.length-1)*gx))+pad*2,height=pad*2+(maxRank+1)*nh+maxRank*gy,pos=new Map();
  for(const [r,g] of groups){const rw=g.length*nw+(g.length-1)*gx,start=(width-rw)/2;g.forEach((n,i)=>pos.set(n.id,{x:start+i*(nw+gx),y:pad+r*(nh+gy)}));}
  const root=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Mermaid diagram',class:'diagram-svg',preserveAspectRatio:'xMidYMin meet'}),defs=svg('defs'),marker=svg('marker',{id:'diagram-arrow',viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto-start-reverse'});marker.append(svg('path',{d:'M 0 0 L 10 5 L 0 10 z',class:'diagram-arrowhead'}));defs.append(marker);root.append(defs);
  for(const [a,b] of edges){const p=pos.get(a),q=pos.get(b);if(p&&q)root.append(svg('path',{d:'M '+(p.x+nw/2)+' '+(p.y+nh)+' L '+(q.x+nw/2)+' '+q.y,class:'diagram-edge','marker-end':'url(#diagram-arrow)'}));}
  for(const n of list){const p=pos.get(n.id),g=svg('g',{class:'diagram-node'}),shape=n.shape==='diamond'?svg('path',{d:'M '+(p.x+nw/2)+' '+p.y+' L '+(p.x+nw)+' '+(p.y+nh/2)+' L '+(p.x+nw/2)+' '+(p.y+nh)+' L '+p.x+' '+(p.y+nh/2)+' Z'}):svg('rect',{x:p.x,y:p.y,width:nw,height:nh,rx:n.shape==='round'?28:12});g.append(shape);const parts=n.label.split('\n'),lh=16,ty=p.y+nh/2-(parts.length-1)*lh/2+5,txt=svg('text',{x:p.x+nw/2,y:ty,'text-anchor':'middle'});parts.forEach((v,i)=>{const t=svg('tspan',{x:p.x+nw/2,dy:i?lh:0});t.textContent=v;txt.append(t)});g.append(txt);root.append(g);}
  return h('div',{className:'diagram-wrap'},root);
}
/* One content model, used by the editor page, the reader and paper pages. */
function blockBody(b){
  const lines=b.text.split('\n').filter(x=>x.trim());
  if(b.kind)return callout(b.text,b.kind);
  switch(b.type){
    case 'heading':return h('h3',{dir:'auto',className:'lv'+(b.level||1)},title(b.text||t('heading')));
    case 'list':if(lines.every(x=>/^[A-Da-d][.)]\s/.test(x)))return h('ul',{className:'options'},lines.map(x=>h('li',{},h('b',{},x[0].toUpperCase()),h('span',{dir:'auto'},inline(x.slice(2).trim())))));
      return h('ul',{dir:'auto'},rows(lines,(kids,cls)=>h('li',{dir:'auto',className:cls},kids)));
    case 'table':return h('div',{className:'tbl'},h('table',{dir:'auto'},h('tbody',{},lines.map(r=>h('tr',{},r.split('|').map(c=>h('td',{dir:'auto'},inline(c.trim()))))))));
    case 'quote':return h('blockquote',{dir:'auto'},rich(b.text||t('quote')));
    case 'card':return callout(b.text||t('card'));
    case 'image':return h('figure',{},b.src?h('img',{src:b.src,alt:b.text}):h('div',{className:'empty'},t('image')),b.text&&h('figcaption',{dir:'auto'},b.text));
    case 'diagram':return diagramSvg(b.text);
    default:return paragraph(b.text||t('paragraph'));
  }
}
const plainBlock=b=>h('div',{className:'block','data-id':b.id},blockBody(b));

function sectionEl(x,wrap,paint=true){
  return h('section',{className:'sec c'+x.color},
    h('div',{className:'sec-head'+(x.head?'':' slim')},
      x.head&&h('span',{className:'num'},num(x.n+1)),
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
function blockEl(b,i){
  const on=sel===b.id;
  const el=h('div',{className:'block'+(on?' on':''),tabIndex:0,'data-id':b.id},blockBody(b));
  el.addEventListener('click',()=>{if(!on){snap(t('edit'));sel=b.id;render()}});
  el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===el){snap(t('edit'));sel=b.id;render();$('.block.on textarea')?.focus()}});
  el.addEventListener('dragover',e=>e.preventDefault());
  el.addEventListener('drop',e=>{e.preventDefault();move(ch.blocks.findIndex(x=>x.id===e.dataTransfer.getData('text/plain')),i)});
  if(on){
    const hint=b.type==='list'?t('listHint'):b.type==='table'?t('tableHint'):b.type==='image'?t('captionHint'):t(b.type);
    const area=h('textarea',{value:b.text,dir:'auto','aria-label':hint,placeholder:hint,
      oninput:e=>{b.text=e.target.value;touch();el.replaceChild(blockBody(b),el.firstChild)}});
    el.append(h('div',{className:'tools'},area,b.type==='image'&&fileField(src=>{b.src=src;touch();render()}),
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
  const rail=h('div',{className:'chapters'},bk.chapters.map(c=>btn([h('span',{title:t(c.status||'not_started')},STATUS[c.status||'not_started']+' '),h('bdi',{},c.title||t('chapter'))],()=>{ch=c;sel=null;render()},{'aria-current':c===ch&&'true'})));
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
              h('div',{className:'row'},['#2d47d6','#172033','#0f7b6c','#8a3b5c','#c2502e','#e9ecf2'].map(c=>btn('',()=>{
                draft.color=c;draft.ink=c==='#e9ecf2'?'#172033':'#ffffff';render()
              },{className:'swatch',style:'background:'+c,'aria-label':c,'aria-pressed':String(draft.color===c)})),
                h('input',{type:'color',value:draft.color,'aria-label':t('colour'),oninput:e=>set('color',e.target.value)}))),
            seg('pattern',[['none','none'],['lines','lines'],['dots','dots'],['frame','frame']])],
        h('label',{},t('textColour'),h('input',{type:'color',value:draft.ink,oninput:e=>set('ink',e.target.value)})),
        seg('font',[['modern','modern'],['classic','classic']]),
        seg('align',[['start','start'],['center','center']]),
        seg('place',[['top','top'],['middle','middle'],['bottom','bottom']])))]
};

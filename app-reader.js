'use strict';
/* Book Maker v2 - reader: one menu, four pixel sizes, bookmarks, contents and paper pages. */

/* The four sizes the reader controls. Stored per device, applied the moment they change. */
const SIZE_LIMITS={body:[7,34],sub:[8,38],head:[9,44],main:[11,60],mind:[7,34]};
const rs=(()=>{
  const base={body:17,sub:19,head:22,main:28,mind:null};
  try{
    const saved=JSON.parse(pref(LS.reader)||'{}');
    for(const k of Object.keys(base))if(Number.isFinite(saved[k]))base[k]=Math.min(SIZE_LIMITS[k][1],Math.max(SIZE_LIMITS[k][0],Math.round(saved[k])));
  }catch{}
  return base;
})();
function applySizes(){
  const main=$('#main'); if(!main)return;
  main.style.setProperty('--rs-body',rs.body+'px');
  main.style.setProperty('--rs-sub',rs.sub+'px');
  main.style.setProperty('--rs-head',rs.head+'px');
  main.style.setProperty('--rs-main',rs.main+'px');
  main.style.setProperty('--rs-mind',(rs.mind??rs.body)+'px');
}
function setSize(key,value){
  const [min,max]=SIZE_LIMITS[key];
  rs[key]=Math.min(max,Math.max(min,Math.round(value)));
  pref(LS.reader,JSON.stringify(rs));
  applySizes();
  const out=$('#size-'+key); if(out)out.textContent=rs[key]+'px';
}

/* Where each book was left: chapter and block. */
const positions=()=>{try{return JSON.parse(pref('bm2-pos'))||{}}catch{return {}}};
function savePosition(){
  if(view!=='reader'||!bk)return;
  const top=$('header').offsetHeight;
  const el=$$('article [data-id]').find(x=>x.getBoundingClientRect().bottom>top+8);
  const offset=el?Math.round(el.getBoundingClientRect().top-top):0;
  try{
    localStorage.setItem('bm2-pos',JSON.stringify({
      ...positions(),
      [bk.id]:{c:ch.id,k:el?.dataset.id||null,offset,y:Math.max(0,scrollY)}
    }));
  }catch{}
}
function showBlock(id){
  const el=id&&document.querySelector(`article [data-id="${CSS.escape(id)}"]`);
  el?el.scrollIntoView({block:'start'}):scrollTo(0,0);
}
/* Restore the same visible block at the same offset, with scrollY as a fallback
   for older bookmarks or when the saved block no longer exists. */
function restorePosition(at){
  requestAnimationFrame(()=>{
    const top=$('header').offsetHeight;
    const el=at?.k&&document.querySelector(`article [data-id="${CSS.escape(at.k)}"]`);
    if(el){
      const offset=Number.isFinite(at.offset)?at.offset:0;
      scrollBy(0,el.getBoundingClientRect().top-top-offset);
    }else if(Number.isFinite(at?.y)){
      scrollTo(0,Math.max(0,at.y));
    }else{
      scrollTo(0,0);
    }
  });
}
function openReader(){
  const at=positions()[bk.id], c=at&&bk.chapters.find(x=>x.id===at.c);
  if(c)ch=c;
  view='reader'; sel=null; draft=null; fresh=null; readMode='reader';
  render(); restorePosition(at);
}
function markList(){
  const rows=bk.chapters.flatMap(c=>c.blocks.filter(k=>bk.marks?.includes(k.id)).map(k=>
    btn('★ '+(k.text.slice(0,40)||t(k.type)),()=>{ch=c;render();showBlock(k.id);savePosition()},{dir:'auto',className:'mark'})));
  return rows.length?[h('small',{},t('bookmarks')),...rows]:[];
}
function readerBlock(b){
  const isSectionHead=b.type==='heading'&&(b.level||1)===1;
  const on=!!bk.marks?.includes(b.id);
  const content=blockBody(b,rs.body,rs.mind??rs.body);
  const mark=isSectionHead?btn(on?'★':'☆',()=>{
    snap(t(on?'delMark':'addMark'));
    bk.marks=on?bk.marks.filter(x=>x!==b.id):[...(bk.marks||[]),b.id];touch();
    const y=scrollY;render();scrollTo(0,y);
  },{className:'mark','aria-label':t(on?'delMark':'addMark'),'aria-pressed':String(on)}):null;
  return h('div',{className:'block read'+(isSectionHead?' read-section-head':''),'data-id':b.id},
    ...(isSectionHead?[mark,h('div',{className:'read-content'},content)]:[content]));
}
function hasToc(b){return b.chapters.length>1||b.chapters.some(c=>c.blocks.some(k=>k.type==='heading'&&(k.level||1)<3))}

/* Chapters and their main headings, for the contents screen and the contents page. */
function tocEntries(){
  const many=bk.chapters.length>1;
  return bk.chapters.flatMap((c,i)=>[...(many?[{c,i,text:c.title||t('chapter')}]:[]),
    ...c.blocks.filter(b=>b.type==='heading'&&(b.level||1)===1).map((b,n)=>({c,id:b.id,sub:many,i:n,text:b.text||t('heading')}))]);
}
const topics=c=>c.blocks.filter(b=>b.type==='heading'&&(b.level||1)<3);

/* deleting from the reader asks first, and the existing undo brings the chapter back */
function confirmDeleteChapter(){
  const dlg=$('#dlg'); dlg.className='bottom';
  dlg.replaceChildren(h('div',{className:'fields'},
    h('h3',{dir:'auto'},t('delChapter')),
    h('p',{className:'muted',dir:'auto'},(ch.title||t('chapter'))+' — '+(bk.chapters.length-1?t('delChapterNote'):'')),
    btn(t('delChapter'),()=>{dlg.close();deleteChapter();toast(t('chaptersDeleted')+'1')},{className:'danger'}),
    btn(t('cancel'),()=>dlg.close(),{className:'primary'})));
  dlg.showModal();
}
/* The reader's one menu. */
function readerMenu(){
  const dlg=$('#dlg'); dlg.className='menu';
  const row=(ic,label,action,extra='')=>btn([icon(ic),h('span',{className:'lbl'},label)],()=>{dlg.close();action()},{className:'srow '+extra});
  const mode=(key,label)=>btn([icon(key==='reader'?'text':'page'),h('span',{className:'lbl'},label)],()=>{
    readMode=key; dlg.close(); key==='reader'?go('reader'):go('pages');
  },{className:'srow','aria-pressed':String(readMode===key),style:readMode===key?'background:#ffffff2e':''});
  const sizeRow=(key,label)=>{
    const [min,max]=SIZE_LIMITS[key],value=key==='mind'?(rs.mind??rs.body):rs[key];
    return h('div',{className:'srow',style:'gap:8px'},
      h('span',{className:'lbl'},label),
      btn('−',()=>setSize(key,value-1),{'aria-label':'-','disabled':value<=min}),
      h('b',{id:'size-'+key,style:'min-width:46px;text-align:center;font-variant-numeric:tabular-nums'},value+'px'),
      btn('+',()=>setSize(key,value+1),{'aria-label':'+','disabled':value>=max}),
      key==='mind'&&btn('↺',()=>{rs.mind=null;pref(LS.reader,JSON.stringify(rs));applySizes();const out=$('#size-mind');if(out)out.textContent=rs.body+'px'},{'aria-label':t('followBodySize'),title:t('followBodySize')}));
  };
  dlg.replaceChildren(
    h('h3',{dir:'auto'},bk.cover.title||t('untitled')),
    h('div',{className:'stitle',style:'padding-inline:16px'},t('readingMode')),
    mode('reader',t('htmlFlow')), mode('pages',t('paperPages')),
    h('hr',{}),
    h('div',{className:'stitle',style:'padding-inline:16px'},t('textSizes')),
    sizeRow('body',t('bodySize')), sizeRow('sub',t('subSize')), sizeRow('head',t('headSize')), sizeRow('main',t('mainSize')), sizeRow('mind',t('mindMapSize')),
    h('hr',{}),
    hasToc(bk)&&row('books',t('contents'),()=>{go('toc')}),
    row('page',t('print'),printBook),
    h('hr',{}),
    row('text',t('edit'),()=>go('editor')),
    bk.chapters.length>1&&row('trash',t('delChapter'),()=>confirmDeleteChapter(),'danger'),
    bk.chapters.length>1&&row('merge',t('merge'),mergeDialog),
    h('hr',{}),
    row('x',t('close'),()=>{}));
  dlg.showModal();
}

function readerArticle(){
  const inner=sections(ch).map(x=>sectionEl(x,readerBlock,false));
  const body=h('div',{className:'blocks'+(ch.cols>1?' cols':''),style:ch.cols>1?'--cols:'+ch.cols:null},inner);
  return h('article',{className:'page'},chapterHeading(ch)&&h('h2',{dir:'auto'},ch.title),body);
}
views.reader=()=>{
  // title, index, menu. The chapter list lives in the index now, so the page starts straight under it
  const top=h('div',{className:'head readHead'},h('h1',{dir:'auto'},bk.cover.title||t('untitled')),
    h('div',{className:'row'},
      btn([icon('books')],quickIndex,{'aria-label':t('contentsPages'),title:t('contentsPages')}),
      btn('⋮',readerMenu,{className:'primary','aria-label':t('options'),style:'font-weight:800'})));
  return [top,h('div',{className:'work readWork'},readerArticle())];
};

/* Where every chapter and section landed in the paper layout, so the contents can act as an index. */
let pageMap=null, pageMapFor='';
function buildPageMap(box){
  const map={};
  [...box.querySelectorAll('.sheet')].forEach((sheet,i)=>{
    if(i===0)return; // the cover is not a page number
    const page=i;
    const ch=sheet.dataset.ch; if(ch&&!map[ch])map[ch]=page;
    for(const el of sheet.querySelectorAll('[data-id]'))if(!map[el.dataset.id])map[el.dataset.id]=page;
  });
  pageMap=map; pageMapFor=bk.id;
}
async function computePages(){
  if(!bk)return;
  const host=$('#main');
  const box=h('div',{id:'sheets',style:'position:fixed;inset-inline-start:-9999px;top:0;width:'+Math.max(320,(host.clientWidth-48))+'px'});
  document.body.append(box);
  toast(t('calculating'));
  try{await paginate(box)}catch(e){console.warn(e)}
  buildPageMap(box); box.remove(); render();
}
/* the printed contents gets its page numbers once the layout knows them; the slots are fixed width, so nothing shifts */
function fillTocPages(box){
  if(!box||!pageMap)return;
  for(const el of box.querySelectorAll('.ppage[data-ch]')){const p=pageMap[el.dataset.ch];el.textContent=p?num(p):'—'}
  for(const el of box.querySelectorAll('.pchip[data-toc]')){const p=pageMap[el.dataset.toc];if(p)el.append(h('span',{className:'pg'},num(p)))}
}
const pageOf=id=>(pageMap&&pageMapFor===bk.id&&pageMap[id])?num(pageMap[id]):'—';

/* a quick index: chapters only, no sections, opened from the contents page itself */
function quickIndex(){
  const dlg=$('#dlg'); dlg.className='menu';
  dlg.replaceChildren(h('h3',{},t('contentsPages')),
    ...bk.chapters.map((c,i)=>btn([h('b',{},num(i+1)),h('span',{className:'lbl',dir:'auto'},title(c.title||t('chapter'))),h('b',{},pageOf(c.id))],
      ()=>{dlg.close();openChapter(c)},{className:'srow'})),
    h('hr',{}),btn(t('close'),()=>dlg.close(),{className:'srow'}));
  dlg.showModal();
}
/* a chapter title may already carry its own number ("2. Deutscher Text"): the list shows one number only */
const bareTitle=s=>String(s||'').replace(/^\s*(\d+|[\u0660-\u0669]+)\s*[.)\-\u2013:]\s*/,'');
const tocSections=()=>pref('bm2-tocsec')!=='0';
function toggleTocSections(){pref('bm2-tocsec',tocSections()?'0':'1');const y=scrollY;render();scrollTo(0,y)}

views.toc=()=>{
  const showSec=tocSections();
  return [
    h('div',{className:'head'},h('h1',{dir:'auto'},bk.cover.title||t('untitled')),
      h('div',{className:'row'},
        btn(t('pageNums'),computePages,{className:'ghosty'}),
        positions()[bk.id]&&btn(t('resume'),()=>go('reader'),{className:'primary'}),
        btn([icon('books')],quickIndex,{'aria-label':t('contentsPages'),title:t('contentsPages'),style:'font-weight:800'}),
        btn('⋮',readerMenu,{'aria-label':t('options'),style:'font-weight:800'}))),
    h('div',{className:'tocBar'},
      h('h3',{},t('contentsPages')),
      btn([icon(showSec?'eye':'eyeOff'),h('span',{className:'lbl'},showSec?t('sectionsToggle'):t('chaptersOnly'))],toggleTocSections,
        {'aria-pressed':String(showSec),className:'ghosty small'})),
    h('div',{className:'tocList'},bk.chapters.map((c,i)=>h('div',{className:'tocCh c'+i%6},
      h('div',{className:'tocHead'},
        h('span',{className:'num'},num(i+1)),
        btn(h('span',{dir:'auto',className:'ttl'},title(bareTitle(c.title)||t('chapter'))),()=>openChapter(c),{className:'open'}),
        h('span',{className:'pg'},pageOf(c.id))),
      showSec&&topics(c).length?h('div',{className:'chips'},topics(c).map(b=>
        btn([h('span',{dir:'auto'},title(bareTitle(b.text)||t('heading'))),h('span',{className:'pg'},pageOf(b.id))],
          ()=>openChapter(c,b.id),{className:'chip'+((b.level||1)>1?' sub':'')}))):null)))
  ];
};

function openChapter(c,id){
  ch=c;
  if(readMode==='pages'){jump=id||c.id;return go('pages')}
  view='reader'; sel=null; draft=null; fresh=null; render(); showBlock(id); savePosition();
}

/* ---------------- paper pages ----------------
   Real sheet sizes, filled block by block, in one to four columns, with a size per text level. */
const PAPER={A4:[794,1123,'210mm','297mm'],A5:[559,794,'148mm','210mm']}; // CSS pixels at 96dpi
const setup={size:'A4',land:false,body:11,head:18,sub:13,cols:1};
const SIZE_STEPS=[2,3,4,5,6,7,8,9,10,11,12,13,14,16,18,20,22,24];
try{
  const saved=JSON.parse(pref(LS.paper)||'{}');
  if(PAPER[saved.size])setup.size=saved.size;
  setup.land=saved.land===true;
  if([1,2,3,4].includes(saved.cols))setup.cols=saved.cols;
  if(saved.font>=2&&saved.font<=24)setup.body=saved.font; // older single size
  for(const k of ['body','head','sub'])if(saved[k]>=2&&saved[k]<=24)setup[k]=saved[k];
}catch{}
function setPaper(key,value){
  setup[key]=value; pref(LS.paper,JSON.stringify(setup));
  const y=scrollY; render(); scrollTo(0,y);
}
const pick=(key,label,options,read=v=>v)=>h('label',{},t(label),
  h('select',{id:'p-'+key,onchange:e=>setPaper(key,read(e.target.value))},
    options.map(([v,text])=>h('option',{value:v,selected:String(setup[key])===String(v)},text))));
function paperControls(){
  const sizes=k=>pick(k,k==='head'?'mainSize':k==='sub'?'subSize':'bodySize',SIZE_STEPS.map(v=>[v,num(v)]),Number);
  return h('div',{className:'paperBar'},
    pick('size','paperSize',['A4','A5'].map(v=>[v,v])),
    pick('land','orientation',[['false',t('portrait')],['true',t('landscape')]],v=>v==='true'),
    pick('cols','printCols',[1,2,3,4].map(v=>[v,num(v)]),Number),
    sizes('head'),sizes('sub'),sizes('body'),
    h('label',{className:'check'},h('input',{type:'checkbox',id:'toc',checked:!!bk.toc,onchange:e=>{bk.toc=e.target.checked;touch();render()}}),t('withToc')));
}
function stack(table){
  const [head,...rows]=table.rows, labels=[...head.cells].map(c=>c.textContent);
  if(!rows.length)return;
  table.classList.add('stack');
  for(const row of rows)[...row.cells].forEach((cell,i)=>cell.dataset.h=labels[i]||'');
}
function fitTable(el){
  const table=el.querySelector('table'); el.style.zoom='';
  if(table&&table.offsetWidth>el.clientWidth){
    const fit=el.clientWidth/table.offsetWidth;
    if(fit>=.8)el.style.zoom=fit; else stack(table);
  }
}
/* The pieces a block can be cut between: table rows (header repeated), list lines, or words. */
function pieces(k){
  if(k.type==='image'||k.type==='heading'||k.type==='diagram')return null;
  if(k.type==='table'){const [first,...rows]=k.text.split('\n').filter(x=>x.trim());return {units:rows,min:1,join:a=>[first,...a].join('\n')}}
  if(k.type==='list'){return {units:k.text.split('\n').filter(x=>x.trim()),min:1,join:a=>a.join('\n')}}
  return {units:k.text.match(/\S+\s*/g)||[],min:8,join:a=>a.join('').trim(),words:true};
}
/* Puts the longest start of k that fits into el; returns the rest, or null if nothing fits. */
function splitToFit(k,el,fits){
  const p=pieces(k); if(!p||p.units.length<=p.min)return null;
  const draw=n=>{el.replaceChildren(blockBody({...k,text:p.join(p.units.slice(0,n))}));fitTable(el);return fits()};
  let lo=0, hi=p.units.length-1;
  while(lo<hi){const mid=Math.ceil((lo+hi)/2); draw(mid)?lo=mid:hi=mid-1}
  let n=lo;
  if(p.words){ // prefer a line break, and never cut inside **…**
    for(let i=n;i>n*.75&&i>=p.min;i--)if(p.units[i-1].includes('\n')){n=i;break}
    while(n>=p.min&&(p.join(p.units.slice(0,n)).split('**').length%2===0))n--;
  }else if(k.type==='list'&&n>1&&!ARABIC.test(p.units[n-1])&&isRtl(p.units[n]))n--; // keep a sentence with its translation
  if(n<p.min||!draw(n))return null;
  const label=k.text.split('\n')[0].match(LABEL);
  return {...k,text:p.join(p.units.slice(n)),kind:k.kind||(p.words&&label?kindOf(label[1])[0]:undefined)};
}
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
  const paperBlock=k=>plainBlock(k,setup.body*96/72);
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
    const chapterSections=sections(c);
    // Chapters containing illustrations use the full paper width for readable image galleries.
    sheetCols=chapterSections.some(section=>section.items.some(item=>item.b.type==='image'))?1:setup.cols;
    newSheet(sheetCols,heading&&h('h2',{dir:'auto'},heading)).dataset.ch=c.id;
    const flat=chapterSections.flatMap(x=>[...(x.head?[x.head]:[]),...x.items.map(i=>i.b)].map(k=>({k,x})));
    const queue=[];
    for(const item of flat){
      if(item.k.type==='image'&&queue.at(-1)?.images&&queue.at(-1).x.owner===item.x.owner)queue.at(-1).images.push(item.k);
      else if(item.k.type==='image')queue.push({k:{type:'image-gallery'},images:[item.k],x:item.x});
      else queue.push(item);
    }
    let sec=null, owner=null;
    while(queue.length){
      const q=queue.shift(), {k,x}=q, isHead=k===x.head;
      const fresh=!sec||!body.contains(sec)||owner!==x.owner;
      if(q.images){
        const gallery=h('div',{className:'image-gallery print-gallery'},q.images.map(paperBlock));
        if(fresh){sec=sectionEl({...x,head:null,index:0,items:[]},()=>null,false);owner=x.owner;body.append(sec)}
        sec.lastChild.append(gallery);
        await Promise.all([...gallery.querySelectorAll('img')].map(img=>img.decode?.().catch(()=>{})));
        if(!box.isConnected)return;
        if(fits()){placed.push({q,node:gallery});continue}
        gallery.remove();if(fresh)sec.remove();
        if(body.children.length){queue.unshift(q);nextColumn();sec=null;continue}
        if(fresh){sec=sectionEl({...x,head:null,index:0,items:[]},()=>null,false);owner=x.owner;body.append(sec)}
        sec.lastChild.append(gallery);
        body.closest('.sheet').classList.add('tall');placed.push({q,node:gallery});continue;
      }
      const el=paperBlock(k);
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

views.pages=()=>{
  const box=h('div',{id:'sheets'});
  queueMicrotask(()=>paginate(box).catch(e=>{
    console.warn(e); box.classList.remove('busy'); box.removeAttribute('aria-busy');
    box.replaceChildren(h('p',{className:'danger',role:'alert'},t('pagesFail')),btn(t('retry'),render));
  }));
  return [
    h('div',{className:'head'},h('h1',{dir:'auto'},bk.cover.title||t('untitled')),
      h('div',{className:'row'},btn('⋮',readerMenu,{className:'primary','aria-label':t('options'),style:'font-weight:800'}))),
    paperControls(), box];
};

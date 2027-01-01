'use strict';
/* Book Maker v2 - library: shelf, search, the per-book menu, and starting a new book. */

const views={};

/* A cover draws itself from the book's own fields and scales with its width. */
/* Length of the longest word: CSS shrinks a title by it so a word never breaks in two. */
const longest=x=>Math.max(1,...String(x).split(/\s+/).map(w=>w.length));
function coverEl(c){
  const img=c.mode==='image'&&c.src;
  const art=h('div',{className:'art '+(img||c.pattern==='frame'?'':c.pattern)});
  if(!img)art.style.color=c.ink;
  if(img)Object.assign(art.style,{backgroundImage:`url("${c.src}")`,backgroundPosition:`${c.x}% ${c.y}%`,transform:`scale(${c.zoom/100})`,transformOrigin:`${c.x}% ${c.y}%`});
  const txt=h('div',{className:'txt '+(c.pattern==='frame'?'frame':''),dir:'auto'},
    h('div',{className:'t',style:'--w:'+longest(c.title||t('untitled'))},c.title||t('untitled')),c.subtitle&&h('div',{className:'s'},c.subtitle),c.author&&h('div',{className:'a'},c.author));
  const [title,sub,auth]=[txt.querySelector('.t'),txt.querySelector('.s'),txt.querySelector('.a')];
  if(c.place!=='top')title.style.marginTop='auto';
  if(c.place==='middle'){const last=sub||title;last.style.marginBottom='auto'}
  if(auth&&c.place==='middle')auth.style.marginTop='0';
  Object.assign(txt.style,{textAlign:c.align,color:c.ink,fontFamily:c.font==='classic'?'var(--classic)':c.font==='adlam'?'"ADLaM","Cairo",sans-serif':'var(--display)',textShadow:img?'0 1px 8px #000a':'none'});
  const el=h('div',{className:'cover'+(c.font==='adlam'?' adlam':'')+(img?'':' p-'+c.pattern)},art,txt); el.style.backgroundColor=c.color; return el;
}

function ago(ts){
  if(!ts)return '';
  const sec=(ts-Date.now())/1000, f=new Intl.RelativeTimeFormat(lang,{numeric:'auto'});
  const [unit,size]=[['day',86400],['hour',3600],['minute',60]].find(([,n])=>Math.abs(sec)>=n)||['second',1];
  return ' • '+f.format(unit==='second'?0:Math.round(sec/size),unit);
}

function bookTile(b){
  const name=b.cover.title||t('untitled');
  return h('div',{className:'slot'},
    h('div',{className:'stand'},btn(coverEl(b.cover),()=>openBook(b),{className:'book','aria-label':name})),
    h('div',{className:'name'},h('b',{style:'--w:'+longest(name)},h('bdi',{},name)),btn('⋮',()=>bookMenu(b),{className:'dots3','aria-label':t('options')+': '+name})),
    b.cover.author&&h('small',{dir:'auto'},b.cover.author),
    h('small',{},ago(b.updated).replace(' • ','')));
}

/* Reading opens the reader at once. Contents and everything else live inside the reader's menu. */
function openBook(b){
  bk=b; ch=b.chapters[0]||chapter(t('chapter')+' 1'); sel=null; draft=null; fresh=null;
  readMode='reader';
  // first visit lands on the contents; after that he resumes exactly where he stopped
  go(positions()[b.id]?'reader':'toc');
}

function bookMenu(b){
  const dlg=$('#dlg'); dlg.className='menu';
  const use=()=>{bk=b;ch=b.chapters[0]||chapter(t('chapter')+' 1')};
  const row=(ic,label,action,extra='')=>btn([icon(ic),h('span',{className:'lbl'},label)],()=>{dlg.close();action()},{className:'srow '+extra});
  // the same move without dragging, for the keyboard
  const peers=books.filter(x=>(x.tag||'')===(b.tag||'')), at=peers.indexOf(b), prev=peers[at-1], next=peers[at+1];
  dlg.replaceChildren(h('h3',{dir:'auto'},b.cover.title||t('untitled')),
    row('play',t('read'),()=>{use();readMode='reader';go('reader')}),
    row('text',t('edit'),()=>{use();go('editor')}),
    row('palette',t('editCover'),()=>{use();go('cover')}),
    h('hr',{}),
    row('star',b.fav?t('delFav'):t('addFav'),()=>{snap(b.fav?t('delFav'):t('addFav'));b.fav=!b.fav;touch();render()}),
    h('label',{style:'padding:8px 16px'},t('category'),h('select',{onchange:e=>{snap(t('category'));b.tag=e.target.value;touch();render()}},['',...allTags()].map(x=>h('option',{value:x,selected:(b.tag||'')===x},tagName(x))))),
    prev&&row('up',t('moveEarlier'),()=>moveBook(b,prev.id,false)),
    next&&row('down',t('moveLater'),()=>moveBook(b,next.id,true)),
    h('hr',{}),
    row('up',t('exportOne'),()=>exportBooks([b],b.cover.title||'book')),
    row('globe',t('share'),()=>shareBook(b)),
    row('down',t('scan'),()=>{use();scanDialog()}),
    row('trash',t('delBook'),()=>dropBook(b),'danger'),
    row('x',t('close'),()=>{}));
  dlg.showModal();
}
function dropBook(b){
  const i=books.indexOf(b); if(i<0)return;
  snap(t('delBook'));
  books.splice(i,1); touch();
  if(bk===b){bk=books[0]||null;ch=bk&&bk.chapters[0]}
  render(); toast(t('bookDeleted'));
}

/* New book: a title-less book with one empty chapter, opened straight in the editor.
   No cover form first - the cover is one button away when he wants it. */
function newBook(){
  snap(t('newBook'));
  const b=freshBook();
  books.unshift(b); bk=b; ch=b.chapters[0]; fresh=b; sel=null; draft=null;
  view='editor'; render(); scrollTo(0,0); touch();
  setTimeout(()=>{const el=$('#chapterTitle');if(el){el.focus();el.select?.()}},60);
}

/* Categories: his own list (kept on this device) plus any name a book already carries, e.g. after an import. */
const allTags=()=>{
  let own=null; try{own=JSON.parse(pref('bm3-tags'))}catch{}
  return [...new Set([...(Array.isArray(own)?own:TAGS),...books.map(b=>b.tag)].filter(x=>typeof x==='string'&&x))];
};
const tagName=x=>!x?t('noTag'):TAGS.includes(x)?t(x):x; // built-in keys are translated, his own names are shown as typed
const saveTags=list=>pref('bm3-tags',JSON.stringify(list));
/* Categories that keep one shelf to themselves and are never split. */
const soloTags=()=>{try{const list=JSON.parse(pref('bm3-solo'));return Array.isArray(list)?list:[]}catch{return []}};
function toggleSolo(x){const list=soloTags();pref('bm3-solo',JSON.stringify(list.includes(x)?list.filter(y=>y!==x):[...list,x]))}
function moveTag(x,step){
  const list=allTags(), i=list.indexOf(x), j=i+step;
  if(i<0||j<0||j>=list.length)return;
  [list[i],list[j]]=[list[j],list[i]]; saveTags(list);
}
function addTag(name){
  name=String(name).trim().slice(0,30); if(!name)return false;
  const low=name.toLocaleLowerCase();
  if(allTags().some(x=>tagName(x).toLocaleLowerCase()===low)){toast(t('tagExists'));return false}
  saveTags([...allTags(),name]); return true;
}
function deleteTag(x){
  const list=allTags().filter(y=>y!==x), used=books.filter(b=>b.tag===x);
  if(used.length){snap(t('category'));used.forEach(b=>b.tag='');touch()} // the books stay; undo brings the category back with them
  saveTags(list);
  if(soloTags().includes(x))toggleSolo(x);
  if(tag===x)tag='';
}
function tagDialog(){
  const input=h('input',{type:'text',maxLength:30,dir:'auto',placeholder:t('newTag'),'aria-label':t('newTag')});
  const add=()=>{if(addTag(input.value)){render();tagDialog()}};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add()}});
  const redo=()=>{render();tagDialog()};
  const tags=allTags(), solo=soloTags();
  const rows=tags.map((x,i)=>{
    let armed=false;
    const del=btn(icon('trash'),()=>{
      if(!armed){armed=true;del.replaceChildren(t('confirmTag'));return}
      deleteTag(x);redo();
    },{className:'danger','aria-label':t('del')+': '+tagName(x)});
    return h('div',{className:'tagRow'},h('bdi',{},tagName(x)),
      btn('↑',()=>{moveTag(x,-1);redo()},{disabled:!i,'aria-label':t('up')+': '+tagName(x)}),
      btn('↓',()=>{moveTag(x,1);redo()},{disabled:i===tags.length-1,'aria-label':t('down')+': '+tagName(x)}),
      btn(t('ownShelf'),()=>{toggleSolo(x);redo()},{'aria-pressed':String(solo.includes(x))}),
      del);
  });
  sheet(t('manageTags'),h('div',{className:'tagAdd'},input,btn(t('addTag'),add,{className:'primary'})),h('p',{className:'muted'},t('ownShelfHint')),rows);
  $('#dlg .fields > button:last-child').textContent=t('close');
}

/* Spine view: the same books standing side by side, one labelled shelf per category. */
let spineView=pref('bm2-shelf')==='spine', shelving=false; // shelving: play the move once, right after a switch
function toggleShelf(){
  spineView=!spineView; pref('bm2-shelf',spineView?'spine':'cover');
  shelving=true; sideLang=null; drawer(false);
  view==='library'?render():go('library');
}
function spine(b,i){
  const c=b.cover, name=c.title||t('untitled'), img=c.mode==='image'&&c.src;
  const hasContent=b.chapters.some(ch=>ch.blocks.some(block=>String(block.text||'').trim()||block.src));
  const thick=hasContent?34:28;
  const el=btn(h('span',{dir:'auto'},name),null,{'data-id':b.id,className:'spine'+(c.font==='classic'?' classic':c.font==='adlam'?' adlam':'')+(!hasContent?' spine-empty':''),'aria-label':name,title:name});
  el.style.cssText=`--len:${name.length};--i:${Math.min(i,20)};--th:${thick};background-color:${c.color};color:${c.ink}`;
  if(img)el.style.backgroundImage=`linear-gradient(#0006,#0006),url("${c.src}")`;
  holdable(el,()=>openBook(b),()=>bookMenu(b),(to,after)=>moveBook(b,to,after));
  return el;
}
/* One button, three gestures: a tap opens, press and drag moves the book, a longer still press opens its menu.
   A finger has to rest LIFT ms before it can drag, so a swipe still scrolls; a mouse drags at once. */
const LIFT=250, HOLD=800;
function holdable(el,tap,hold,drop){
  let down=false, armed=false, mouse=false;
  const swallow=e=>{e.preventDefault();e.stopPropagation()};
  // lifting the finger must not click whatever is under it after a menu or a drag
  const swallowClick=()=>{
    addEventListener('click',swallow,{capture:true,once:true});
    addEventListener('pointerdown',()=>removeEventListener('click',swallow,true),{capture:true,once:true});
  };
  el.addEventListener('touchmove',e=>{if(armed)e.preventDefault()},{passive:false});
  el.addEventListener('pointerdown',e=>{
    if(e.button||down)return;
    down=true; mouse=e.pointerType==='mouse'; armed=mouse;
    const id=e.pointerId, x=e.clientX, y=e.clientY;
    let px=x, py=y, ghost=null, aim=null, frame=0;
    const lift=mouse?0:setTimeout(()=>{armed=true;el.classList.add('lifted')},LIFT);
    const menu=setTimeout(()=>{end();swallowClick();hold()},HOLD);
    const unmark=()=>{aim?.el.classList.remove('drop-l','drop-r');aim=null};
    const look=()=>{
      unmark();
      const hit=document.elementFromPoint(px,py);
      let at=hit?.closest('.spine[data-id]'), onBook=!!at;
      if(!at)at=[...hit?.closest('.bay')?.querySelectorAll('.spine[data-id]')||[]].at(-1); // bare wood: the end of that section
      if(!at||at===el)return;
      const rtl=getComputedStyle(at.parentElement).direction==='rtl', r=at.getBoundingClientRect();
      const left=onBook?px<r.left+r.width/2:rtl;
      aim={el:at,after:left===rtl};
      at.classList.add(left?'drop-l':'drop-r');
    };
    const scroll=()=>{ // ponytail: fixed edge speed, ease it if it feels jumpy
      const by=py<90?-10:py>innerHeight-90?10:0;
      if(by){scrollBy(0,by);look()}
      frame=requestAnimationFrame(scroll);
    };
    const move=m=>{
      if(m.pointerId!==id)return;
      px=m.clientX; py=m.clientY;
      if(!ghost){
        if(Math.hypot(px-x,py-y)<=8)return;
        if(!armed)return end(); // a swipe, not a drag
        clearTimeout(menu);
        const r=el.getBoundingClientRect();
        ghost=el.cloneNode(true); ghost.removeAttribute('data-id'); ghost.setAttribute('aria-hidden','true');
        ghost.classList.add('ghost');
        Object.assign(ghost.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
        el.parentElement.append(ghost); // same parent, so it keeps the shelf's sizes
        el.classList.add('dragging');
        frame=requestAnimationFrame(scroll);
      }
      ghost.style.transform=`translate(${px-x}px,${py-y}px)`;
      look();
    };
    const up=u=>{
      if(u.pointerId!==id)return;
      const dragged=ghost, target=aim; end();
      if(!dragged)return;
      swallowClick();
      if(u.type==='pointerup'&&target)drop(target.el.dataset.id,target.after);
    };
    function end(){
      clearTimeout(lift); clearTimeout(menu); cancelAnimationFrame(frame);
      removeEventListener('pointermove',move); removeEventListener('pointerup',up); removeEventListener('pointercancel',up);
      ghost?.remove(); unmark(); el.classList.remove('lifted','dragging');
      down=armed=false;
    }
    addEventListener('pointermove',move); addEventListener('pointerup',up); addEventListener('pointercancel',up);
  });
  // right click and the menu key; a resting finger also sends this, but early, so the timer decides there
  el.addEventListener('contextmenu',e=>{e.preventDefault(); if(!(down&&!mouse)&&!$('#dlg').open)hold()});
  el.addEventListener('click',tap);
}
/* Shelf order is the order of `books`. Dropping beside a book in another section moves it to that category. */
function moveBook(b,targetId,after){
  const to=books.find(x=>x.id===targetId); if(!to||to===b||!books.includes(b))return;
  const category=to.tag||'', changed=(b.tag||'')!==category;
  snap(t('moveBook'));
  books.splice(books.indexOf(b),1);
  books.splice(books.indexOf(to)+(after?1:0),0,b);
  b.tag=category; touch(); render();
  if(changed)toast(t('category')+': '+tagName(category));
}

/* One bookcase. Categories share a shelf, parted by a wooden divider; shelves appear only as books need them. */
let openSet='';
/* sets: [[category, books]]. Returns shelves, each a list of compartments side by side.
   Compartments share a shelf while they fit (15 books at most); a bigger category carries on to the next one.
   A category in `solo`, or the one tapped open, takes a whole shelf and is never split. */
function packShelves(sets,width,solo,label=()=>0,fill=false){ // fill: wide screens pack each shelf end to end, with no 15-book limit
  const per=fill?36:24; // room a spine takes (34px spine + 2px gap on wide screens)
  const shelves=[];
  let shelf=null, used=0, count=0;
  for(const [x,group] of sets){
    if(solo.includes(x)){shelves.push([{x,books:group,first:true,need:width}]);shelf=null;continue}
    for(let i=0,n;i<group.length;i+=n){
      n=15;
      if(fill){
        if(shelf&&width-used-10<Math.max(per,label(x))+8)shelf=null;
        n=Math.max(1,Math.floor(((shelf?width-used-10:width)-8)/per));
      }
      const books=group.slice(i,i+n), need=Math.min(width,Math.max(books.length*per,label(x))+8);
      if(!shelf||used+10+need>width||(!fill&&count+books.length>15)){shelves.push(shelf=[]);used=-10;count=0}
      shelf.push({x,books,first:!i,need}); used+=10+need; count+=books.length; // 10: the wooden divider
    }
  }
  return shelves;
}
/* Wide screens: an upright splits each shelf in two, so packed halves go in pairs.
   A category too long for one half (solo, never split) keeps a whole shelf to itself. */
function pairHalves(shelves,half){
  const rows=[];
  let open=null; // a row still waiting for its second half
  for(const shelf of shelves){
    if(shelf.reduce((n,c)=>n+c.books.length,0)*36>half){rows.push([shelf]);open=null}
    else if(open){open[1]=shelf;open=null}
    else rows.push(open=[shelf,[]]);
  }
  return rows;
}
/* Books slide from where they stood to their new place, and the bookcase grows or shrinks with them. */
function toggleSet(x){
  const places=()=>new Map($$('.spine[data-id]').map(el=>[el.dataset.id,el.getBoundingClientRect()]));
  const before=places(), tall=$('.case')?.offsetHeight;
  openSet=openSet===x?'':x; render();
  $(`[data-set="${CSS.escape(x)}"]`)?.focus({preventScroll:true});
  if(calm())return;
  const after=places(), timing={duration:420,easing:'cubic-bezier(.22,1,.36,1)'};
  const box=$('.case');
  if(box&&tall)box.animate([{height:tall+'px'},{height:box.offsetHeight+'px'}],timing);
  for(const el of $$('.spine[data-id]')){
    const a=before.get(el.dataset.id), z=after.get(el.dataset.id); if(!a||!z)continue;
    el.animate([{transform:`translate(${a.left-z.left}px,${a.top-z.top}px) scaleX(${a.width/z.width})`,transformOrigin:'0 0'},
      {transform:'none',transformOrigin:'0 0'}],timing);
  }
}
function racks(list){
  const sets=[...allTags(),''].map(x=>[x,list.filter(b=>(b.tag||'')===x)]).filter(([,group])=>group.length);
  const main=$('#main'), css=getComputedStyle(main);
  const wide=innerWidth>=900; // same breakpoint as the wide-screen rules in styles-base.css
  if(wide)main.style.maxWidth='1776px'; // main:has(.racks) isn't in effect yet on the first render, so measure as if it were
  const inner=main.clientWidth; main.style.maxWidth='';
  const width=Math.min(wide?1728:1120,inner-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))-28; // widest bookcase (matches .case), 28: its frame
  let i=0;
  const label=({x})=>{ // a small sign over the category; uncategorised books get none
    if(!x)return null;
    if(tag===x)return h('h2',{className:'rackName'},h('span',{className:'sign'},h('bdi',{},tagName(x)))); // nothing to fold
    return h('h2',{className:'rackName'},btn(h('bdi',{},tagName(x)),()=>toggleSet(x),{className:'sign','data-set':x,'aria-expanded':String(openSet===x)}));
  };
  const signWidth=x=>x?96:0;
  const solo=[...soloTags(),openSet,tag].filter(Boolean);
  const half=(width-22)/2; // 22: the middle upright
  const bay=c=>h('section',{className:'bay'+(c.books.length<4?' few':''),style:`--n:${c.books.length};flex:${wide?0:c.need} 1 ${c.need}px`},
    c.first?label(c):c.x&&h('div',{className:'rackName','aria-hidden':'true'}),
    h('div',{className:'row-books'},c.books.map(b=>spine(b,i++))));
  const packed=packShelves(sets,wide?half:width,solo,signWidth,wide);
  const shelves=(wide?pairHalves(packed,half):packed.map(shelf=>[shelf])).map(row=>{
    const crowded=row.flat().reduce((n,c)=>n+c.books.length,0)>10; // the whole shelf, so neighbours keep one height
    return h('div',{className:'rack'+(crowded?' crowded':'')},wide?row.map(part=>h('div',{className:'half'},part.map(bay))):row[0].map(bay));
  });
  return h('div',{className:'case'},shelves);
}
/* The shelves are packed for the current width, so turning the phone packs them again. */
let shelfWidth=innerWidth;
addEventListener('resize',()=>{if(innerWidth===shelfWidth)return; shelfWidth=innerWidth; if(view==='library'&&spineView&&!searchState.q)render()});

views.library=()=>{
  const list=books.filter(b=>(tab!=='fav'||b.fav)&&(!tag||b.tag===tag));
  const move=shelving?' shelving':''; shelving=false;
  const shelf=list.length?h('div',{className:(spineView?'racks':'shelf')+move},spineView?racks(list):list.map(bookTile)):h('div',{className:'empty'},t(books.length?'noneHere':'noBooks'));
  return [
    searchBox(),
    h('div',{id:'shelfArea'},shelf)
  ];
};

/* Search scans the books directly; no index to go stale. */
const MARKS=/[\u064B-\u065F\u0670\u0640]/; // tashkeel and tatweel
/* Returns [start,end) in the ORIGINAL text, so highlighting stays right when marks are skipped. */
function findIn(text,query,noMarks){
  const fold=str=>{let out='';const at=[];for(let i=0;i<str.length;i++){
    if(noMarks&&MARKS.test(str[i]))continue;
    for(const u of str[i].toLowerCase()){out+=u;for(let k=0;k<u.length;k++)at.push(i)}}
    return {out,at}};
  const hay=fold(text), needle=fold(query).out; if(!needle)return null;
  const i=hay.out.indexOf(needle); if(i<0)return null;
  let end=hay.at[i+needle.length-1]+1; while(noMarks&&end<text.length&&MARKS.test(text[end]))end++;
  return [hay.at[i],end];
}
function searchBooks(query,noMarks){
  // Search in priority tiers, while preserving the library's natural book/chapter/block order.
  const chapterHits=[], contentHits=[], bookInfoHits=[];
  const add=(target,b,c,k,text,type)=>{
    if(!text)return;
    const m=findIn(text,query,noMarks);
    if(m)target.push({b,c,k,text,m,type});
  };
  for(const b of books){
    // Chapter names always outrank every other match.
    for(const c of b.chapters)add(chapterHits,b,c,null,c.title,'chapter');
    // Then search the actual chapter content in its original order.
    for(const c of b.chapters)for(const k of c.blocks)add(contentHits,b,c,k,k.text,'content');
    // Keep the previous ability to find book title/subtitle/author, but rank it last.
    for(const field of ['title','subtitle','author'])add(bookInfoHits,b,b.chapters[0],null,b.cover[field],'book');
  }
  return [...chapterHits,...contentHits,...bookInfoHits];
}
function searchBox(){
  const out=h('div',{'aria-live':'polite'});
  const run=()=>{
    searchState.q=input.value;
    const q=input.value.trim(); const area=$('#shelfArea'); if(area)area.hidden=!!q;
    if(!q)return out.replaceChildren();
    const hits=searchBooks(q,true);
    out.replaceChildren(h('p',{className:'muted'},hits.length?t('results')+num(hits.length):t('noResults')),
      ...hits.slice(0,100).map(({b,c,k,text,m:[a,z],type})=>btn([
        h('div',{className:'hitLocation'},
          h('span',{className:'hitBook'},h('small',{},t('searchBook')),h('bdi',{},b.cover.title||t('untitled'))),
          h('span',{className:'hitChapter '+(type==='book'?'hitBookInfo':'')},h('small',{},type==='book'?t('searchBookInfo'):t('searchChapter')),h('bdi',{},type==='book'?t('searchBookInfo'):c.title||t('chapter')))),
        h('div',{className:'hitPreview',dir:'auto'},(a>40?'…':'')+text.slice(Math.max(0,a-40),a),h('mark',{},text.slice(a,z)),text.slice(z,z+60)+(text.length>z+60?'…':''))],
        ()=>{bk=b;ch=c;readMode='reader';view='reader';sel=null;draft=null;render();showBlock(k&&k.id)},{className:'hit'})));
  };
  const input=h('input',{type:'search',id:'q',value:searchState.q,dir:'auto',placeholder:t('search'),'aria-label':t('search'),oninput:run});
  const current=tab==='fav'?t('favourites'):tag?tagName(tag):t('all');
  const option=(value,label,active)=>{
    const item=btn(label,()=>{
      tab=value==='fav'?'fav':'all';
      tag=value==='fav'?'':value;
      const menu=$('#bookFilters'); if(menu)menu.open=false;
      render();
    },{'aria-pressed':String(active),className:'filterOption'});
    return item;
  };
  const menu=h('details',{className:'filterMenu',id:'bookFilters'},
    h('summary',{'aria-label':t('category')},icon('tag'),h('span',{},current),icon('chev')),
    h('div',{className:'filterPopover','aria-label':t('filters')},
      option('all',t('all'),tab==='all'&&!tag),
      option('fav','★ '+t('favourites'),tab==='fav'),
      ...allTags().map(x=>option(x,tagName(x),tab==='all'&&tag===x)),
      btn('＋ '+t('manageTags'),()=>{$('#bookFilters').open=false;tagDialog()},{className:'filterOption'})));
  queueMicrotask(run);
  return h('div',{className:'libraryTools'},
    h('div',{className:'searchTools'},input,menu),out);
}

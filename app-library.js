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
  dlg.replaceChildren(h('h3',{dir:'auto'},b.cover.title||t('untitled')),
    row('play',t('read'),()=>{use();readMode='reader';go('reader')}),
    row('text',t('edit'),()=>{use();go('editor')}),
    row('palette',t('editCover'),()=>{use();go('cover')}),
    h('hr',{}),
    row('star',b.fav?t('delFav'):t('addFav'),()=>{snap(b.fav?t('delFav'):t('addFav'));b.fav=!b.fav;touch();render()}),
    h('label',{style:'padding:8px 16px'},t('category'),h('select',{onchange:e=>{snap(t('category'));b.tag=e.target.value;touch();render()}},['',...allTags()].map(x=>h('option',{value:x,selected:(b.tag||'')===x},tagName(x))))),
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
  if(tag===x)tag='';
}
function tagDialog(){
  const input=h('input',{type:'text',maxLength:30,dir:'auto',placeholder:t('newTag'),'aria-label':t('newTag')});
  const add=()=>{if(addTag(input.value)){render();tagDialog()}};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add()}});
  const rows=allTags().map(x=>{
    let armed=false;
    const del=btn(icon('trash'),()=>{
      if(!armed){armed=true;del.replaceChildren(t('confirmTag'));return}
      deleteTag(x);render();tagDialog();
    },{className:'danger','aria-label':t('del')+': '+tagName(x)});
    return h('div',{className:'tagRow'},h('bdi',{},tagName(x)),del);
  });
  sheet(t('manageTags'),h('div',{className:'tagAdd'},input,btn(t('addTag'),add,{className:'primary'})),rows);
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
  const el=btn(h('span',{dir:'auto'},name),()=>peek(b),{className:'spine'+(c.font==='classic'?' classic':c.font==='adlam'?' adlam':'')+(!hasContent?' spine-empty':''),'aria-label':name,title:name});
  el.style.cssText=`--len:${name.length};--i:${Math.min(i,20)};width:${thick}px;background-color:${c.color};color:${c.ink}`;
  if(img)el.style.backgroundImage=`linear-gradient(#0006,#0006),url("${c.src}")`;
  return el;
}
/* Tapping a spine pulls the book out: its cover, then read it or open its menu. */
function peek(b){
  const dlg=$('#dlg'); dlg.className='peek';
  const read=()=>{dlg.close();openBook(b)};
  dlg.replaceChildren(btn(coverEl(b.cover),read,{className:'peekCover','aria-label':t('read')+': '+(b.cover.title||t('untitled'))}),
    h('div',{className:'row'},btn(t('read'),read,{className:'primary'}),btn(t('options'),()=>{dlg.close();bookMenu(b)}),btn(t('close'),()=>dlg.close())));
  dlg.showModal();
}
/* A category stands as one pressed-together set; tapping it fans its spines out across the shelf. */
let openSet='', unfold=false;
function toggleSet(x){
  openSet=openSet===x?'':x; unfold=!!openSet;
  render(); $(`[data-set="${CSS.escape(x)}"]`)?.focus({preventScroll:true});
}
function bundle(x,group){
  return btn([
    ...group.slice(0,8).map(b=>h('i',{style:'background-color:'+b.cover.color})),
    h('span',{className:'bundleName'},h('bdi',{},tagName(x)),h('small',{},num(group.length)))
  ],()=>toggleSet(x),{className:'bundle','data-set':x,'aria-expanded':'false','aria-label':tagName(x)+' ('+num(group.length)+')'});
}
function racks(list){
  const of=x=>list.filter(b=>(b.tag||'')===x), spines=group=>group.map((b,i)=>spine(b,i));
  const sets=allTags().map(x=>[x,of(x)]).filter(([,group])=>group.length), loose=of('');
  const moving=unfold; unfold=false;
  return [
    ...sets.map(([x,group])=>{
      const open=openSet===x||tag===x; // filtering by a category shows it already spread out
      return h('section',{className:'set'+(open?' open':'')+(open&&moving?' shelving':'')},
        open&&h('h2',{className:'rackName'},btn([h('bdi',{},tagName(x)),icon('x')],()=>{tag='';openSet=x;toggleSet(x)},{'data-set':x,'aria-expanded':'true'})),
        h('div',{className:'rack'},open?spines(group):bundle(x,group)));
    }),
    loose.length&&h('section',{className:'loose'},h('h2',{className:'rackName'},t('noTag')),h('div',{className:'rack'},spines(loose)))
  ].filter(Boolean);
}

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

'use strict';
/* Book Maker v2 - core: DOM helpers, state, saving, migration, routing, the rail and the bottom bar. */

const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const WIDE=matchMedia('(min-width:900px)');

/* Text always goes in as a text node, never as HTML. */
function h(tag,props={},...kids){
  const el=document.createElement(tag);
  for(const [k,v] of Object.entries(props)){
    if(v===false||v==null)continue;
    if(k.startsWith('on'))el.addEventListener(k.slice(2),v);
    else if(k in el&&k!=='list')el[k]=v; else el.setAttribute(k,v);
  }
  el.append(...kids.flat(3).filter(x=>x!=null&&x!==false));
  return el;
}
const btn=(label,onclick,props={})=>h('button',{type:'button',onclick,...props},label);
const head=(title,...actions)=>h('div',{className:'head'},h('h1',{dir:'auto'},title),h('div',{className:'row'},actions));
function icon(name,extra=''){
  const box=document.createElement('template'); // constant markup only, never user text
  box.innerHTML=`<svg class="ic ${extra}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]||''}"/></svg>`;
  return box.content.firstChild;
}

/* ---------------- state ---------------- */
let books=[], bk=null, ch=null, view='library', sel=null, draft=null, fresh=null;
let tab='all', tag='', readMode='reader', jump=null, migratedFrom='';
let dirty=false, state='sSaved', stored=0, edits=0, db=null, saving=false, locked=false, saveTimer, toastTimer;
const searchState={q:''};
let backupOfferRestore=false; // true on a start with no saved library: offer to restore a backup
const pref=(key,value)=>{try{if(value===undefined)return localStorage.getItem(key);localStorage.setItem(key,value)}catch{}return null};

const legacyPref=k=>{try{return localStorage.getItem('bm2-'+k)||localStorage.getItem('bm-'+k)}catch{return null}};
const look={
  mode:['light','dark'].includes(legacyPref('mode'))?legacyPref('mode'):(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'),
  palette:legacyPref('palette')==='burgundy'||legacyPref('accent')==='burgundy'?'burgundy':'ocean'
};
let mini=pref('bm2-mini')==='1';
function applyLook(){
  const root=document.documentElement;
  root.dataset.mode=look.mode; root.dataset.theme=look.palette; root.lang=lang; root.dir=lang==='ar'?'rtl':'ltr';
  const meta=$('meta[name=theme-color]');
  if(meta)meta.content=getComputedStyle(root).getPropertyValue('--g1').trim()||'#f8f5ee';
}
/* A theme change grows as a circle from the button that was pressed.
   Browsers without view transitions, and readers who asked for less motion, just switch. */
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function setLook(key,value,origin){
  const apply=()=>{look[key]=value;pref(LS[key],value);render()};
  if(key!=='mode'||!document.startViewTransition||calm())return apply();
  const r=origin?.getBoundingClientRect?.();
  const x=r?r.left+r.width/2:innerWidth/2, y=r?r.top+r.height/2:innerHeight/2;
  const reach=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const flip=document.startViewTransition(apply);
  flip.ready.then(()=>{
    document.documentElement.animate(
      {clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${reach}px at ${x}px ${y}px)`]},
      {duration:400,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'}).finished.catch(()=>{});
  }).catch(()=>{});
}

function toast(msg){
  const el=$('#toast'); clearTimeout(toastTimer);
  el.replaceChildren(h('span',{},msg));
  el.hidden=false; toastTimer=setTimeout(()=>el.hidden=true,2600);
}

/* ---------------- undo ----------------
   A snapshot of the library is taken BEFORE a change, so undo never has to guess what to reverse.
   The button is on screen on every view; it is dimmed when there is nothing to undo. */
const undoStack=[];
let undoChars=0;
const UNDO_MAX=10, UNDO_HEAVY=4; // a book with big embedded pictures keeps fewer steps
/* A deep copy that keeps every id exactly as it is: undo must not mint new ids, or the book,
   chapter and reading position the user was on would no longer be found. */
const cloneBooks=list=>{
  try{return structuredClone(list)}
  catch{return JSON.parse(JSON.stringify(list))}
};
const heavyBooks=()=>books.some(b=>b.chapters.some(c=>c.blocks.some(k=>(k.src||'').length>2e5)));
function snap(label){
  if(!books)return;
  let state;
  try{state=cloneBooks(books)}catch{return}
  undoStack.push({label,state,bk:bk?.id||'',ch:ch?.id||'',view,scroll:scrollY,at:Date.now()});
  const cap=heavyBooks()?UNDO_HEAVY:UNDO_MAX;
  while(undoStack.length>cap)undoStack.shift();
  paintUndo();
}
function paintUndo(){
  const el=$('#undo'); if(!el)return;
  const last=undoStack.at(-1);
  el.disabled=!last;
  el.title=last?t('undo')+': '+last.label:t('nothingToUndo');
}
function undo(){
  const last=undoStack.pop(); if(!last)return;
  let restored=null;
  try{restored=cloneBooks(last.state)}catch{}
  if(!restored){paintUndo();return}
  const wasView=last.view, wasScroll=last.scroll||0;
  books=restored;
  // the same ids come back, so the book and chapter the user was reading are still there
  bk=books.find(b=>b.id===last.bk)||books[0]||null;
  ch=(bk&&(bk.chapters.find(c=>c.id===last.ch)||bk.chapters[0]))||null;
  if(!bk){view='library'}
  else if(wasView&&(wasView!=='cover'||bk))view=wasView;
  sel=null; draft=null; fresh=null;
  if(view==='editor'&&!ch)view='reader';
  touch(); render();
  scrollTo(0,wasScroll);
  toast(t('undone')+(last.label?' · '+last.label:''));
}

/* ---------------- saving ----------------
   v2 writes only to its own database. The old app's record is read once and never touched,
   so the live site still opens with every book if he ever wants to go back. */
function status(next){state=next;const el=$('#save');if(!el)return;el.textContent=t(state);el.className=state==='sError'?'danger':''}
function touch(){
  if(bk&&(view==='editor'||view==='cover'))bk.updated=Date.now();
  dirty=true; edits++; if(locked)return;
  status('sSaving'); clearTimeout(saveTimer); saveTimer=setTimeout(save,400);
}
function save(){
  clearTimeout(saveTimer);
  if(!dirty||saving||locked)return;
  if(!db){status('sError');return toast(t('saveFail'))}
  saving=true; const at=edits, savedBooks=cloneBooks(books);
  const fail=key=>{saving=false;status('sError');toast(t(key))};
  try{
    const tx=db.transaction('kv','readwrite'), store=tx.objectStore('kv'), get=store.get(DB.key);
    let conflict=false;
    get.onsuccess=()=>{ // one transaction, so another tab cannot slip in between check and write
      if((get.result?.rev||0)!==stored){conflict=true;return}
      store.put({rev:stored+1,books:savedBooks},DB.key);
    };
    tx.oncomplete=()=>{
      saving=false;
      if(conflict){locked=true;return fail('saveConflict')}
      stored++;
      if(typeof bmBackupOnSaved==='function')bmBackupOnSaved(savedBooks);
      if(edits===at){dirty=false;status('sSaved')}else save();
    };
    tx.onabort=()=>fail('saveFail');
  }catch{fail('saveFail')}
}
function saveNow(){if(dirty)save()}

/* One-time carry-over of the old app's library. */
async function readLegacy(){
  const found=[];
  const fromDb=await idbPeek(LEGACY.db,LEGACY.key);
  const a=fromDb&&asBooks(fromDb);
  if(a)found.push(a);
  if(!found.length){
    for(const key of LEGACY_LS){
      const raw=pref(key); if(!raw)continue;
      const b=asBooks(raw); if(b){found.push(b);break}
    }
  }
  if(!found.length)return null;
  return validateBooks(found[0]);
}

async function loadLibrary(){
  try{db=await idbOpen(DB.name,1)}catch(e){console.warn(e)}
  let rec=null;
  if(db){try{rec=await idbReq(db.transaction('kv').objectStore('kv').get(DB.key))}catch(e){console.warn(e)}}
  if(rec&&Array.isArray(rec.books)){
    const ok=validateBooks(rec.books);
    if(ok){books=ok;stored=rec.rev||0;if(JSON.stringify(ok)!==JSON.stringify(rec.books)){dirty=true;saveNow()}return}
  }
  if(!db){locked=true;status('sError');return}
  if(pref(LS.migrated)==='1'){books=sampleBooks();backupOfferRestore=true;return}
  const legacy=await readLegacy();
  if(legacy){
    books=legacy; migratedFrom='legacy'; stored=0; dirty=true; saveNow();
    pref(LS.migrated,'1');
    setTimeout(()=>toast(t('migrated')),600);
  }else{
    books=sampleBooks(); stored=0; dirty=true; saveNow(); pref(LS.migrated,'1'); backupOfferRestore=true;
  }
  if(!books.length)books=sampleBooks();
}

/* ---------------- the rail: four items, nothing else ---------------- */
let sideLang=null;
function drawer(open){
  document.body.classList.toggle('drawer',open);
  $('#menuBtn').setAttribute('aria-expanded',String(open));
  if(open)$('#side .srow')?.focus();
}
function showLibrary(nextTab='all',nextTag=''){
  tab=nextTab; tag=nextTag; searchState.q=''; drawer(false);
  view==='library'?render():go('library');
}
function buildSide(){
  const row=(ic,label,onclick,key)=>btn([icon(ic),h('span',{className:'lbl'},label)],onclick,{className:'srow','data-key':key||''});
  $('#side').replaceChildren(
    h('div',{className:'brand'},h('span',{className:'mk'},icon('books')),h('div',{},h('b',{},'My Books'),h('small',{},t('tagline'))),
      btn(icon('fold'),()=>{mini=!mini;pref('bm2-mini',mini?'1':'0');render()},{id:'fold','aria-label':t('menu')})),
    h('div',{className:'stitle'},t('library')),
    row('books',t('library'),()=>showLibrary('all'),'library'),
    row('plus',t('newBook'),()=>{drawer(false);newBook()},'new'),
    row('down',t('importFile'),()=>{drawer(false);pickProject()},'import'),
    row('gear',t('settings'),()=>{drawer(false);openSettings()},'settings'),
    themeSideButton(),
    btn([icon('undo'),h('span',{className:'lbl'},t('undo'))],undo,{className:'srow',id:'undo',disabled:!undoStack.length}),
    btn([icon('books'),h('span',{className:'lbl'},t(spineView?'coverView':'spineView'))],toggleShelf,{className:'srow'}),
    h('p',{className:'note'},t('session')));
}
/* One shared mode action keeps the header, sidebar and settings control in sync. */
function themeGlyph(){
  return h('span',{className:'themeGlyph'},icon(look.mode==='dark'?'sun':'moon'));
}
function toggleMode(origin){
  setLook('mode',look.mode==='dark'?'light':'dark',origin);
}
function themeSideButton(){
  return btn([themeGlyph(),h('span',{className:'lbl'},t('night'))],e=>toggleMode(e.currentTarget),
    {className:'srow themeSideBtn','aria-pressed':String(look.mode==='dark'),'aria-label':t('night'),title:t('night')});
}
function buildLook(){
  const night=btn(themeGlyph(),e=>toggleMode(e.currentTarget),
    {className:'lookBtn','aria-pressed':String(look.mode==='dark'),'aria-label':t('night'),title:t('night')});
  $('#look').replaceChildren(night);
}
function syncLook(){
  const n=$('#look')&&$('#look').firstElementChild;
  if(n){
    n.setAttribute('aria-pressed',String(look.mode==='dark'));
    n.replaceChildren(themeGlyph());
  }
  const side=$('#side .themeSideBtn');
  if(side){
    side.setAttribute('aria-pressed',String(look.mode==='dark'));
    side.replaceChildren(themeGlyph(),h('span',{className:'lbl'},t('night')));
  }
}
function buildNav(){
  const item=(ic,label,action,key)=>btn([h('i',{},icon(ic)),h('span',{className:'lbl'},label)],action,{'data-key':key});
  $('#nav').replaceChildren(
    item('books',t('library'),()=>showLibrary('all'),'library'),
    item('plus',t('newBook'),newBook,'new'),
    item('down',t('importFile'),pickProject,'import'),
    item('gear',t('settings'),()=>drawer(true),'settings'));
}
function updateChrome(){
  for(const el of $$('#side [data-key],#nav [data-key]')){
    const key=el.dataset.key, on=(key==='library'&&view==='library')||(key==='settings'&&$('#dlg').open);
    on?el.setAttribute('aria-current','page'):el.removeAttribute('aria-current');
  }
  $('#nav').hidden=view!=='library';
  document.body.classList.toggle('mini',mini);
}

/* settings: the only place the old sidebar's extras went */
/* one theme shown as what it is: a whole 13-tone scale plus the roles built from it */
function themeCard(key){
  const P=PALETTES[key], on=look.palette===key;
  const strip=(arr,cls)=>h('div',{className:'scale '+cls},arr.map(x=>h('i',{style:'background:'+x,title:x})));
  const roles=[['primary',P.role.primary],['container',P.role.soft],['secondary',P.role.accent],['ground',P.role.bg]];
  return btn([
    h('span',{className:'tc-top'},h('b',{},t(key==='ocean'?'paletteOcean':'paletteBurgundy')),
      h('small',{},t(key==='ocean'?'paletteNoteOcean':'paletteNoteBurgundy'))),
    h('span',{className:'scaleWrap'},h('span',{className:'scaleRow'},
      strip(P.tones,''),strip(P.sec,'sec'),
      h('span',{className:'hexes'},P.tones.map(x=>h('span',{},x.slice(1).toLowerCase()))))),
    h('span',{className:'tc-roles'},roles.map(([,x])=>h('span',{},h('i',{style:'background:'+x}),x)))],
    ()=>setLook('palette',key),{'aria-pressed':String(on),className:'themeCard'});
}
function openSettings(){
  const dlg=$('#dlg'); dlg.className='bottom';
  const seg=(key,opts)=>h('div',{className:'row seg'},opts.map(([v,label])=>btn(label,()=>setLook(key,v),{'aria-pressed':String(look[key]===v)})));
  const night=btn([h('span',{className:'lbl'},t('night')),themeGlyph()],e=>toggleMode(e.currentTarget),
    {className:'themeSettingBtn','aria-pressed':String(look.mode==='dark'),'aria-label':t('night')});
  const colourSystem=h('div',{className:'themeCards'},['ocean','burgundy'].map(k=>themeCard(k)));
  dlg.replaceChildren(h('div',{className:'fields'},
    h('h3',{},t('settings')),
    h('div',{},h('label',{},t('colourSystem')),colourSystem),
    night,
    btn(t('language'),()=>{lang=lang==='ar'?'en':'ar';pref(LS.lang,lang);sideLang=null;dlg.close();render()}),
    h('hr',{style:'border:0;border-top:1px solid var(--line);margin:0'}),
    btn(lang==='ar'?'النسخ الاحتياطي':'Backup',()=>{dlg.close();bmBackupDialog()}),
    btn(t('deleteBooks'),()=>{dlg.close();deleteBooksDialog()},{className:'danger'}),
    btn(t('export'),()=>{dlg.close();exportDialog()}),
    btn(t('importFile'),()=>{dlg.close();pickProject()}),
    h('p',{className:'muted'},t('session')),
    btn(t('close'),()=>dlg.close(),{className:'primary'})));
  dlg.showModal();
}

/* ---------------- routing and render ---------------- */
function track(){
  const key=[view,view==='library'?'':bk?.id,view==='library'?'':ch?.id].join('|');
  const state={app:'bm2',key,view,b:view==='library'?null:(bk?.id||null),c:view==='library'?null:(ch?.id||null)};
  const cur=history.state;
  if(cur?.app==='bm2'){
    if(cur.key===key)return;
    // Keep one app-entry above the library. Changes inside a book replace that entry,
    // so Back from any book screen returns to the library, never to an older book.
    if(cur.view==='library'&&view!=='library')history.pushState(state,'');
    else history.replaceState(state,'');
    return;
  }
  // Migrate older history states to a clean library base without carrying a book id.
  history.replaceState({app:'bm2',key:'library',view:'library',b:null,c:null},'');
  if(view!=='library')history.pushState(state,'');
}
function go(v){
  // Capture the reader's final position before any in-app or browser navigation.
  if(view==='reader'&&v!=='reader')savePosition();
  if(v==='library'){
    if(history.state?.app==='bm2'&&history.state.view!=='library'){
      history.back();
      return;
    }
    view='library'; sel=null; draft=null; fresh=null;
    render(); scrollTo(0,0);
    return;
  }
  if(!bk&&books.length){bk=books[0];ch=bk.chapters[0]}
  if(v==='reader'&&bk)return openReader();
  if(v!=='cover')fresh=null;
  view=bk?v:'library'; sel=null; draft=null;
  render(); scrollTo(0,0);
}
function render(){
  if(!bk&&books.length){bk=books[0];ch=bk.chapters[0]}
  if(!bk){view='library'}
  applyLook();
  if($('#look')&&!$('#look').childElementCount)buildLook();
  else syncLook();
  status(state);
  track();
  const home=view==='library';
  document.body.classList.toggle('home',home);
  // no back button: the phone's own gesture does that, and the header stays quiet
  $('#brand').replaceChildren(...(home?[h('h1',{},t('myBooks')),h('small',{},t('tagline'))]:[]));
  if(sideLang!==lang){sideLang=lang;buildSide();buildNav();buildLook();$('#menuBtn').replaceChildren(icon('menu'));$('#menuBtn').setAttribute('aria-label',t('menu'))}
  const main=$('#main'), key=view+'|'+(bk?.id||'');
  const oldRail=main.querySelector('.chapters');
  const railPosition=oldRail?{left:oldRail.scrollLeft,top:oldRail.scrollTop}:null;
  main.replaceChildren(...(views[view]||views.library)());
  if(typeof syncReaderHeaderActions==='function')syncReaderHeaderActions();
  if(railPosition){
    const nextRail=main.querySelector('.chapters');
    if(nextRail){nextRail.scrollLeft=railPosition.left;nextRail.scrollTop=railPosition.top}
  }
  main.classList.toggle('reader',view==='reader');
  if(view==='reader')applySizes();
  if(main.dataset.key!==key){main.dataset.key=key;main.classList.remove('enter');void main.offsetWidth;main.classList.add('enter')}
  updateChrome();
  paintUndo();
}
addEventListener('popstate',e=>{
  if(view==='reader')savePosition();
  const state=e.state;
  if($('#dlg').open)$('#dlg').close();
  const allowed=['reader','pages','toc','editor','cover'];
  const b=state?.app==='bm2'&&allowed.includes(state.view)?books.find(x=>x.id===state.b):null;
  if(b){
    bk=b; ch=b.chapters.find(c=>c.id===state.c)||b.chapters[0]; view=state.view;
  }else{
    // A library history entry deliberately carries no book/chapter reference.
    view='library'; bk=null; ch=null;
  }
  sel=null; draft=null; fresh=null;
  render(); scrollTo(0,0);
});
$('#menuBtn').addEventListener('click',()=>drawer(true));
$('#scrim').addEventListener('click',()=>drawer(false));
addEventListener('keydown',e=>{
  if(e.key==='Escape')drawer(false);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!$('#dlg').open&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||'')){e.preventDefault();undo()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('#dlg').open&&view==='library'){e.preventDefault();$('#q')?.focus()}
});
WIDE.addEventListener('change',()=>{if(matchMedia('print').matches)return;drawer(false);render()});
let resumeScrollY=null;
function restoreSessionScroll(){
  if(resumeScrollY===null)return;
  const y=resumeScrollY; resumeScrollY=null;
  requestAnimationFrame(()=>scrollTo(0,y));
}
function saveSession(){
  pref('bm2-session',JSON.stringify({view,b:view==='library'?null:bk?.id||null,c:view==='library'?null:ch?.id||null,y:Math.max(0,scrollY),at:Date.now()}));
}
let sessionSaveQueued=false;
addEventListener('scroll',()=>{
  if(sessionSaveQueued)return;
  sessionSaveQueued=true;
  requestAnimationFrame(()=>{
    sessionSaveQueued=false;
    saveSession();
    if(view==='reader')savePosition();
  });
},{passive:true});
addEventListener('beforeunload',e=>{
  saveSession();
  if(view==='reader')savePosition();
  if(dirty){saveNow();e.preventDefault()}
});
addEventListener('pagehide',()=>{
  saveSession();
  if(view==='reader')savePosition();
  if(dirty)saveNow();
});
addEventListener('visibilitychange',()=>{if(document.hidden){saveSession();if(view==='reader')savePosition();saveNow()}});

/* A tap outside a menu or sheet closes it. Forms stay open so typed text is not lost. */
$('#dlg').addEventListener('close',()=>updateChrome());
$('#dlg').addEventListener('click',e=>{
  const dlg=e.currentTarget; if(e.target!==dlg)return;
  const r=dlg.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
});

/* ---------------- automatic app updates ----------------
   New assets download in the background and are applied right away: the page reloads itself
   and returns to the same place. It waits while anything typed or open could be lost. */
function startAutoUpdates(registration){
  let activationRequested=false;
  let controllerChanged=false;
  let activationTimer=null;
  let reloadCheckTimer=null;

  // Never reload over unsaved data, a dialog, a search or a focused field. Undo history lives in memory,
  // so it holds the update back only while he is using the app: after IDLE with no touch or key it may go.
  // ponytail: the history is lost on that reload; persist undoStack if that ever matters.
  const IDLE=30*1000;
  let lastInput=Date.now();
  for(const type of ['pointerdown','keydown'])addEventListener(type,()=>{lastInput=Date.now()},{capture:true,passive:true});
  // A clean editor/cover session may update normally; the current book and chapter are restored by saveSession().
  const canSafelyReload=()=>!dirty&&!saving&&!locked&&(!undoStack.length||Date.now()-lastInput>IDLE)&&!searchState.q
    &&!$('#dlg').open&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');

  const finishReload=()=>{
    if(!activationRequested||!controllerChanged)return;
    if(!canSafelyReload()){
      if(dirty)saveNow();
      clearTimeout(reloadCheckTimer);
      reloadCheckTimer=setTimeout(finishReload,1000);
      return;
    }
    saveSession();
    if(view==='reader')savePosition();
    location.reload();
  };

  const requestActivation=()=>{
    const waiting=registration.waiting;
    if(!waiting)return;
    if(!canSafelyReload()){
      if(dirty)saveNow();
      clearTimeout(activationTimer);
      activationTimer=setTimeout(requestActivation,1000);
      return;
    }
    activationRequested=true;
    waiting.postMessage({type:'SKIP_WAITING'});
  };

  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!activationRequested)return;
    controllerChanged=true;
    finishReload();
  });

  const watchInstall=()=>{
    const worker=registration.installing;
    if(!worker)return;
    worker.addEventListener('statechange',()=>{
      if(worker.state==='installed'&&navigator.serviceWorker.controller) requestActivation();
    });
  };

  if(registration.waiting) requestActivation();
  registration.addEventListener('updatefound',watchInstall);

  const checkForUpdate=()=>{
    if(navigator.onLine&&document.visibilityState!=='prerender'){
      registration.update().then(()=>{
        if(registration.waiting)requestActivation();
      }).catch(()=>{});
    }
  };

  checkForUpdate();
  setInterval(checkForUpdate,60*1000);
  addEventListener('online',checkForUpdate);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)checkForUpdate();
  });
}

/* ---------------- start ---------------- */
function boot(){
  loadLibrary().then(()=>{
    let resume=null;
    try{resume=JSON.parse(pref('bm2-session')||'null')}catch{}
    if(resume&&resume.view&&resume.view!=='library'){
      const savedBook=books.find(b=>b.id===resume.b);
      const allowed=['reader','pages','toc','editor','cover'];
      if(savedBook&&allowed.includes(resume.view)){
        bk=savedBook;
        ch=bk.chapters.find(c=>c.id===resume.c)||bk.chapters[0]||null;
        view=resume.view;
      }
    }
    render();
    if(typeof bmBackupOnSaved==='function')bmBackupOnSaved(cloneBooks(books));
    if(typeof bmBackupStartupOffer==='function')bmBackupStartupOffer();
    if(resume){
      resumeScrollY=Math.max(0,Number(resume.y)||0);
      if(view!=='pages')restoreSessionScroll();
    }
    if(location.hash.startsWith('#b='))openShared(location.hash.slice(3));
    if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
        .then(startAutoUpdates)
        .catch(e=>console.warn('Service worker registration failed:', e));
      navigator.storage?.persist?.().catch(()=>{});
    }
  }).catch(e=>{console.warn(e);render()});
}
addEventListener('DOMContentLoaded',boot);

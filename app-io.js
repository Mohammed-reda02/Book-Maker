'use strict';
/* Book Maker v2 - input and output: import text or a project file, export, print and PDF. */

async function exportBooks(list,name){
  const data=projectJson(list), filename=(name.replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').trim()||'book')+'.json';
  if(new Blob([data]).size>MAX_PROJECT)return toast(t('tooBig50')); // never write a file we would refuse to import
  try{
    const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    h('a',{href:url,download:filename}).click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast(t('exported'));
  }catch(e){console.warn(e);toast(t('exportFail'))}
}
/* Pick which books go into one file. */
function exportDialog(){
  const picked=new Set();
  const go=btn('',()=>{
    const list=books.filter(b=>picked.has(b.id));
    $('#dlg').close();
    exportBooks(list,list.length===1?list[0].cover.title||'book':'book-maker-library');
  },{className:'primary'});
  const update=()=>{
    go.textContent=t('exportPicked')+' ('+num(picked.size)+')'; go.disabled=!picked.size;
    all.checked=picked.size===books.length; all.indeterminate=picked.size>0&&!all.checked;
  };
  const rows=books.map(b=>{
    const box=h('input',{type:'checkbox',onchange:()=>{box.checked?picked.add(b.id):picked.delete(b.id);update()}});
    return {box,b,row:h('label',{className:'pickRow'},box,h('bdi',{},b.cover.title||t('untitled')),b.tag&&h('small',{},h('bdi',{},tagName(b.tag))))};
  });
  const all=h('input',{type:'checkbox',onchange:()=>{
    for(const r of rows){r.box.checked=all.checked; all.checked?picked.add(r.b.id):picked.delete(r.b.id)}
    update();
  }});
  sheet(t('exportSome'),h('label',{className:'pickRow'},all,h('b',{},t('selectAll'))),h('div',{className:'pickList'},rows.map(r=>r.row)),go);
  update();
}
/* Select books to delete, then ask for confirmation before changing the library. */
function deleteBooksDialog(){
  if(!books.length)return toast(t('noBooks'));
  const picked=new Set();
  const confirm=btn('',()=>{
    const ids=new Set(picked),count=ids.size;
    if(!count)return;
    sheet(t('confirmDeleteBooks'),
      h('p',{className:'muted',dir:'auto'},t('confirmDeleteBooksNote')+' ('+num(count)+')'),
      btn(t('deletePicked')+' ('+num(count)+')',()=>{
        const removed=books.filter(b=>ids.has(b.id));
        if(!removed.length)return $('#dlg').close();
        snap(t('deleteBooks'));
        books=books.filter(b=>!ids.has(b.id));
        if(bk&&ids.has(bk.id)){
          bk=books[0]||null;ch=bk?.chapters[0]||null;
          view='library';readMode='reader';sel=null;draft=null;fresh=null;
        }
        touch();$('#dlg').close();render();
        toast(t('booksDeleted')+num(removed.length));
      },{className:'danger'}));
  },{className:'danger'});
  const update=()=>{
    confirm.textContent=t('deletePicked')+' ('+num(picked.size)+')';
    confirm.disabled=!picked.size;
    all.checked=picked.size===books.length;
    all.indeterminate=picked.size>0&&!all.checked;
  };
  const rows=books.map(b=>{
    const box=h('input',{type:'checkbox',onchange:()=>{box.checked?picked.add(b.id):picked.delete(b.id);update()}});
    return {box,b,row:h('label',{className:'pickRow'},box,h('bdi',{},b.cover.title||t('untitled')),b.tag&&h('small',{},h('bdi',{},tagName(b.tag))))};
  });
  const all=h('input',{type:'checkbox',onchange:()=>{
    for(const r of rows){r.box.checked=all.checked;all.checked?picked.add(r.b.id):picked.delete(r.b.id)}
    update();
  }});
  sheet(t('deleteBooks'),
    h('label',{className:'pickRow'},all,h('b',{},t('selectAll'))),
    h('div',{className:'pickList'},rows.map(r=>r.row)),confirm);
  update();
}
function pickProject(){$('#projectFile').click()}
/* Imported copies must not reuse IDs already present in this library.
   Book, chapter and block IDs anchor reading positions, bookmarks and backup history. */
function uniqueImportedBooks(incoming,existing){
  const used=new Set();
  const collect=book=>[book.id,...book.chapters.flatMap(c=>[c.id,...c.blocks.map(b=>b.id)])];
  existing.forEach(book=>collect(book).forEach(id=>used.add(id)));
  for(const book of incoming){
    const ids=collect(book);
    if(ids.some(id=>used.has(id))){
      const remap=new Map();
      const fresh=()=>{
        let id;
        do{id=uid()}while(used.has(id));
        used.add(id);
        return id;
      };
      let old=book.id;
      book.id=fresh(); remap.set(old,book.id);
      for(const chapter of book.chapters){
        old=chapter.id; chapter.id=fresh(); remap.set(old,chapter.id);
        for(const block of chapter.blocks){
          old=block.id; block.id=fresh(); remap.set(old,block.id);
        }
      }
      book.marks=(book.marks||[]).map(id=>remap.get(id)||id);
    }else{
      ids.forEach(id=>used.add(id));
    }
  }
  return incoming;
}

/* Import only ever adds books; it never replaces the ones already there. */
function importProject(input){
  const f=input.files[0]; input.value=''; if(!f)return;
  if(f.size>MAX_PROJECT)return toast(t('tooBig50'));
  f.text().then(async raw=>{
    const added=uniqueImportedBooks(parseProject(raw),books);
    if(typeof bmBackupCaptureQueued==='function')await bmBackupCaptureQueued(books);
    snap(t('importFile'));
    books.unshift(...added); touch(); view='library'; render(); toast(t('imported')+num(added.length));
  }).catch(e=>{console.warn(e);toast(t('badFile'))});
}

/* ---------------- adding content: pasted text, Markdown or JSON ---------------- */
const isJson=raw=>raw.trim().startsWith('{');
const readContent=(raw,split)=>isJson(raw)?parseImport(raw):autoFormat(raw,split||/(?:^|\n)\s*⟦[^⟧\n]+⟧\s*(?:\n|$)/.test(raw));

/* Returns blocks, or throws a message the user can act on. Input is untrusted. */
function parseImport(raw){
  let data; try{data=JSON.parse(raw)}catch(e){throw new Error(t('badJson')+e.message)}
  if(!data||!Array.isArray(data.content)||!data.content.length)throw new Error(t('badShape'));
  return data.content.map((it,i)=>{
    if(it?.type==='subheading')it={...it,type:'heading',level:2};
    if(typeof it==='string')return block('paragraph',it);
    const fail=()=>{throw new Error(t('badItem')+(i+1))};
    if(!it||!['heading','paragraph','card','quote','list','table','diagram'].includes(it.type))fail();
    let text=it.text;
    if(it.type==='list'&&Array.isArray(it.items))text=it.items.join('\n');
    if(it.type==='table'&&Array.isArray(it.rows))text=it.rows.map(r=>Array.isArray(r)?r.join(' | '):fail()).join('\n');
    if(typeof text!=='string')fail();
    const made=block(it.type,text);
    if(it.type==='heading'&&[1,2,3].includes(it.level))made.level=it.level;
    return made;
  });
}

const titleFromFile=name=>name.replace(/\.[^.]+$/,'').replace(/_+/g,' ').trim();

function importDialog(){
  const dlg=$('#dlg'); dlg.className=''; let parsed=null, fileTitle='';
  const out=h('div',{'aria-live':'polite'});
  const reset=()=>{parsed=null;ok.disabled=true;out.replaceChildren()};
  const area=h('textarea',{dir:'auto',style:'min-height:160px',oninput:()=>{fileTitle='';reset()},'aria-label':t('addContent')});
  const note=h('p',{className:'muted'},t('textHint'));
  const file=h('input',{type:'file',accept:'.md,.markdown,.txt,.json,.svg,image/svg+xml,text/markdown,text/plain,application/json',onchange:e=>{
    const f=e.target.files[0]; if(!f)return;
    if(f.size>5e6)return toast(t('tooBig'));
    f.text().then(x=>{area.value=x;fileTitle=titleFromFile(f.name);reset();check.click()}).catch(()=>toast(t('badFile')));
  }});
  const target=h('select',{},bk.chapters.map(c=>h('option',{value:c.id,selected:c===ch},c.title||t('chapter'))),h('option',{value:''},'＋ '+t('newChapter')));
  const split=h('input',{type:'checkbox',id:'split',onchange:reset});
  const ok=btn(t('add'),()=>{
    let dest=bk.chapters.find(c=>c.id===target.value);
    if(!dest){let name=t('newChapter');try{if(isJson(area.value)){const n=JSON.parse(area.value).title;if(typeof n==='string')name=n}}catch{}dest=chapter(name)}
    snap(t('addContent'));
    if(!bk.chapters.includes(dest))bk.chapters.push(dest);
    if(fileTitle&&!bk.cover.title.trim())bk.cover.title=fileTitle; // a title he typed is never replaced
    let into=dest, first=null, activeDoor=dest.doorTitle||'';
    for(const b of parsed){
      if(b.type==='door'){
        activeDoor=b.text.trim();
        if(into.blocks.length)into=null; else into.doorTitle=activeDoor;
        continue;
      }
      if(b.type==='chapter'){
        if(!into||into.blocks.length){into=chapter(b.text);if(activeDoor)into.doorTitle=activeDoor;bk.chapters.push(into)}
        else{into.title=b.text;if(activeDoor)into.doorTitle=activeDoor}
        first??=into;
        continue;
      }
      if(!into){into=chapter(t('newChapter'));if(activeDoor)into.doorTitle=activeDoor;bk.chapters.push(into)}
      into.blocks.push(b);first??=into;
    }
    ch=first||into; touch(); dlg.close(); render(); toast(t('added'));
  },{className:'primary',disabled:true});
  const check=btn(t('preview'),()=>{
    try{
      parsed=readContent(area.value,split.checked); ok.disabled=false;
      out.replaceChildren(h('div',{className:'page',style:'min-height:0;padding:12px;max-height:220px;overflow:auto'},
        parsed.map(b=>h('div',{className:'block'},b.type==='door'?h('h3',{dir:'auto',className:'doorPreview'},b.text):b.type==='chapter'?h('h2',{dir:'auto'},b.text):blockBody(b)))));
    }catch(e){reset();out.replaceChildren(h('p',{className:'danger'},e.message))}
  });
  dlg.replaceChildren(h('form',{method:'dialog'},note,h('label',{},t('chooseFile'),file),area,
    h('label',{style:'display:flex;gap:8px;align-items:center;font-weight:400'},split,t('splitChapters')),
    out,h('label',{},t('addTo'),target),
    h('div',{className:'row'},check,ok,btn(t('cancel'),()=>dlg.close()))));
  dlg.showModal();
}
$('#projectFile')?.addEventListener('change',e=>importProject(e.target));

/* Turns pasted text into blocks by the shape of its lines. No AI: the words are kept,
   only markers like "- " or "#" are dropped. The preview and the editor are the fix for a wrong guess. */
function autoFormat(raw,split=false){
  if(!raw.trim())throw new Error(t('nothing'));
  // SVG drawings are lifted out first so the line rules below never touch their code.
  // ponytail: an unfenced <svg> nested inside another ends at the first </svg>; fence it with ```svg.
  const drawings=[];
  raw=raw.replace(/```svg[^\n]*\n([\s\S]*?)\n[ \t]*```|(<svg[\s>][\s\S]*?<\/svg>)/gi,(_,fenced,bare)=>'\n\u0001'+(drawings.push(fenced||bare)-1)+'\n');
  let inMermaid=false;
  const lines=raw.replace(/\r/g,'').replace(/\\([.\-*#_()\[\]>|!+])/g,'$1').split('\n').map(x=>{
    const trimmed=x.trim();
    if(/^```mermaid\b/i.test(trimmed)){inMermaid=true;return trimmed}
    if(inMermaid){if(/^```\s*$/.test(trimmed)){inMermaid=false;return trimmed}return x.replace(/\t/g,'  ')}
    return trimmed;
  }).flatMap(x=>/(?:^|\s)A[.)]\s.*\sB[.)]\s/.test(x)?x.split(/\s+(?=[A-D][.)]\s)/):[x]);
  const md=lines.some(x=>/^#{1,6}\s/.test(x)); // headings are marked, so don't guess them
  const OPTION=/^[A-Da-d][.)]\s+/;
  const BULLET=/^(?:[-•▪●◦–]\s+|\*\s+|[\d٠-٩]{1,2}\s*[.)\-]\s+)/;
  const CHAPTER=/^(?:#\s+|(?:الفصل|الباب)\s+(?:ال\S+|[\d٠-٩]+)|(?:chapter|kapitel)\s+\d+)/i;
  const BOX=/^(?:\*\*)?(?:grammatikregel|erklärung|merktipp|shortcut|regel|hinweis|tipp|القاعدة|الفكرة|ملاحظة|ملحوظة|تنبيه|تحذير|مهم|هام|الخلاصة|خلاصة|تعريف|note|important|warning|tip|summary)(?:\s*[/(][^:：]{0,40})?(?:\*\*)?\s*[:：]/i;
  const short=x=>!!x&&x.length<=60&&x.split(/\s+/).length<=9&&!/[.!?؟،,؛;]$/.test(x);
  const cells=x=>x.includes('|')||x.includes('\t');
  const out=[]; let under=false, gap=true, last=null; // under: inside a headed section; last: block that may still grow
  const push=(type,text)=>{const b=block(type,text);out.push(b);last=b;return b};
  const heading=(x,level)=>{const b=push('heading',x.replace(/^#+\s*|\*\*/g,'').replace(/\s*[:：]$/,''));b.rank=x.match(/^#*/)[0].length;if(level)b.level=level;under=true;last=null};
  for(let i=0;i<lines.length;i++){
    const x=lines[i], next=lines.slice(i+1).find(Boolean);
    if(/^```mermaid\b/i.test(x)){
      const code=[]; let end=i+1;
      while(end<lines.length&&!/^```\s*$/.test(lines[end]))code.push(lines[end++]);
      if(end===lines.length)throw new Error('Unclosed Mermaid code fence');
      push('diagram',code.join('\n')); i=end; gap=true; last=null; continue;
    }
    const drawn=x.match(/^\u0001(\d+)$/);
    if(drawn){push('diagram',drawings[drawn[1]].trim());gap=true;last=null;continue}
    if(!x){gap=true;last=null;continue}
    const door=x.match(/^⟦\s*(.*?)\s*⟧$/);
    if(door&&door[1].trim()){push('door',door[1].trim());under=false;gap=true;last=null;continue}
    if(/^(?:-{3,}|\*{3,}|_{3,})$/.test(x))continue;
    if(CHAPTER.test(x)&&x.length<=80&&!/[.!?؟]$/.test(x))heading(x,1);
    else if(/^#{2,}\s/.test(x))heading(x);
    else if(cells(x)&&(last?.type==='table'||cells(lines[i+1]||''))){
      if(/^[|\s:\-]+$/.test(x))continue; // markdown divider row
      const row=x.replace(/^\||\|$/g,'').split(/[|\t]/).map(c=>c.trim()).join(' | ');
      last?.type==='table'?last.text+='\n'+row:push('table',row);
    }
    else if(BOX.test(x)){push('card',x);if(!/[:：]$/.test(x)||BULLET.test(next||''))last=null;else{gap=false;continue}}
    else if(/^[>«]/.test(x))push('quote',x.replace(/^>\s*/,''));
    else if(OPTION.test(x))out.at(-1)?.type==='list'?(last=out.at(-1)).text+='\n'+x:push('list',x);
    else if(/^[\d٠-٩]{1,2}[.)]\s/.test(x)&&next&&OPTION.test(next))heading(x,3); // quiz question
    else if(BULLET.test(x)){
      const item=x.replace(BULLET,'');
      if(!md&&last?.type!=='list'&&/^[\d٠-٩]/.test(x)&&short(item)&&next&&!BULLET.test(next))heading(x);
      else out.at(-1)?.type==='list'?(last=out.at(-1)).text+='\n'+item:push('list',item);
    }
    else if(md&&gap&&next&&(/^(?:aufgabe|frage|exercise)\s*\d/i.test(x)||(short(x)&&!/[:：]$/.test(x)&&next.length>60)))heading(x);
    else if(!md&&short(x)&&next&&(gap||/[:：]$/.test(x)||(!last&&out.at(-1)?.type==='heading'&&(!short(next)||BULLET.test(next)))||(last?.type==='card'&&/[.!?؟]$/.test(last.text))))heading(x);
    else if(!md&&under&&short(x)&&(last?.type==='list'||(short(lines[i+1]||'')&&!gap)))last?.type==='list'?last.text+='\n'+x:push('list',x);
    else{
      const type=under&&!(/[:：]$/.test(x)&&BULLET.test(next||''))?'card':'paragraph';
      if(last?.type===type&&!gap&&!/[.!?؟:]$/.test(last.text)&&last.text.length>=40)last.text+=' '+x;
      else if(type==='card'&&(last?.type==='card'||(under&&out.at(-1)?.type==='card'&&gap&&!BOX.test(out.at(-1).text)))){last=out.at(-1);last.text+=(gap?'\n\n':'\n')+x}
      else push(type,x);
    }
    gap=false;
  }
  setLevels(out,md);
  if(split)for(const b of out)if(b.type==='heading'&&b.rank===1){b.type='chapter';delete b.level}
  for(const b of out)delete b.rank;
  // a wall of text with no line breaks: cut at sentence ends
  return out.flatMap(b=>b.type==='paragraph'&&b.text.length>600?b.text.match(/[\s\S]{300,}?[.!?؟](?=\s)|[\s\S]+/g).map(x=>block('paragraph',x.trim())):[b]);
}
/* main → sub → small: from the # marks, or in plain text from headings that follow each other */
function setLevels(out,md){
  const heads=out.filter(b=>b.type==='heading');
  const numbered=b=>/^[\d٠-٩]+[.)]\s/.test(b.text), byNumber=heads.some(b=>b.rank&&numbered(b));
  const ranks=[...new Set(heads.map(b=>b.rank).filter(Boolean))].sort();
  let main=false;
  out.forEach((b,i)=>{
    if(b.type!=='heading')return;
    const prev=out[i-1];
    if(!b.level){
      if(md)b.level=b.rank===1||b.rank===2?1:b.rank===3?2:b.rank>=4?3:2;
      else if(prev?.type==='heading')b.level=Math.min(prev.level+1,3);
      else b.level=out[i+1]?.type==='heading'||!main?1:2;
    }
    if(!md&&b.level===1&&out[i+1]?.type==='heading')main=true;
  });
}

/* ---------------- print and PDF ----------------
   The sheets on screen are copied as they are, so paper matches the preview. */
const FIT=.935; // Android often prints on Letter whatever @page asks for
function buildPrint(){
  const [w,l,wmm,lmm]=PAPER[setup.size];
  const sheets=$$('#sheets>.sheet').map(x=>{const c=x.cloneNode(true);c.style.zoom=FIT;return c});
  $('#print').replaceChildren(h('style',{},`@page{size:${setup.land?lmm+' '+wmm:wmm+' '+lmm};margin:0}`),...sheets);
}
function printBook(){
  if(view!=='pages'){readMode='pages';go('pages')}
  const started=Date.now();
  const attempt=()=>{
    const box=$('#sheets');
    if(!box)return;
    if(!box.dataset.done){
      if(Date.now()-started>5000)return toast(t('pagesFail'));
      return setTimeout(attempt,120); // the pages are still being laid out
    }
    buildPrint();
    // wait for embedded images, otherwise they can print blank
    Promise.all($$('#print img').map(i=>i.decode().catch(()=>{}))).then(()=>print());
  };
  setTimeout(attempt,120);
}

/* ---------------- share by link ----------------
   A static host has no server, so the book travels inside the link itself: compressed, then
   base64url in the #fragment. Text-only books fit; a book full of pictures does not, and says so. */
const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=str=>{
  const s=str.replace(/-/g,'+').replace(/_/g,'/'), bin=atob(s+'='.repeat((4-s.length%4)%4));
  const out=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i); return out;
};
async function encodeBook(b){
  const bytes=new TextEncoder().encode(projectJson([b]));
  let packed=bytes;
  if('CompressionStream' in window){
    try{
      const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      packed=new Uint8Array(await new Response(stream).arrayBuffer());
    }catch(e){console.warn(e)}
  }
  return b64u(packed);
}
async function decodeBook(payload){
  const bytes=unb64u(payload);
  let raw;
  if('DecompressionStream' in window){
    try{
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      raw=await new Response(stream).text();
    }catch(e){raw=null}
  }
  if(!raw)raw=new TextDecoder().decode(bytes);
  return parseProject(raw);
}
async function shareBook(b){
  let payload;
  try{payload=await encodeBook(b)}catch(e){console.warn(e);return toast(t('exportFail'))}
  const base=location.origin&&location.origin!=='null'?location.origin+location.pathname:'';
  const link=base+'#b='+payload;
  if(link.length>16000)return toast(t('shareBig'));
  const dlg=$('#dlg'); dlg.className='bottom';
  const field=h('input',{value:link,readOnly:true,dir:'ltr',style:'font-size:12px',onfocus:e=>e.target.select()});
  const copy=btn(t('shareCopy'),async()=>{
    try{await navigator.clipboard.writeText(link);toast(t('shareCopy'))}
    catch{field.focus();field.select()}
  },{className:'primary'});
  dlg.replaceChildren(h('div',{className:'fields'},h('h3',{},t('share')),h('p',{className:'muted'},t('shareNote')),field,
    h('div',{className:'row'},copy,btn(t('close'),()=>dlg.close()))));
  dlg.showModal();
}
async function openShared(payload){
  let list=null;
  try{list=await decodeBook(payload)}catch(e){console.warn(e)}
  if(!list||!list.length)return toast(t('badFile'));
  const b=list[0];
  const dlg=$('#dlg'); dlg.className='bottom';
  const cover=coverEl(b.cover);
  cover.style.width='120px';
  dlg.replaceChildren(h('div',{className:'fields'},
    h('h3',{},t('shareOpen')),
    h('div',{className:'row'},cover,h('div',{},h('b',{dir:'auto'},b.cover.title||t('untitled')),
      h('p',{className:'muted'},num(b.chapters.length)+' '+t('chapter')+' · '+num(b.chapters.reduce((n,c)=>n+c.blocks.length,0))+' '+t('noBlocks')))),
    h('div',{className:'row'},
      btn(t('shareAdd'),()=>{snap(t('shareAdd'));books.unshift(b);bk=b;ch=b.chapters[0];touch();dlg.close();view='library';render();toast(t('shareAdded'))},{className:'primary'}),
      btn(t('close'),()=>{dlg.close();history.replaceState(null,'',location.pathname+location.search)})),
    h('p',{className:'muted'},t('session'))));
  dlg.showModal();
}

/* ---------------- scan import ----------------
   Each photo becomes a page: the picture goes into the book, and any text the browser can
   recognise is added above it. Recognition needs the on-device TextDetector; without it the
   pages arrive as pictures and the text is typed or corrected by hand. */
function scanDialog(){
  const dlg=$('#dlg'); dlg.className='bottom';
  const out=h('div',{className:'muted'},t('scanHint'));
  const input=h('input',{type:'file',accept:'image/*',multiple:true,onchange:async e=>{
    const files=[...e.target.files].slice(0,30); if(!files.length)return;
    out.textContent=t('calculating');
    const canRead='TextDetector' in window;
    const made=[];
    for(const f of files){
      if(!/^image\//.test(f.type))continue;
      if(f.size>8e6){toast(t('tooBig'));continue}
      const src=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ok('');r.readAsDataURL(f)});
      if(!src)continue;
      made.push({src,text:''});
    }
    if(canRead){
      try{
        const det=new window.TextDetector();
        for(const m of made){
          const img=new Image(); img.src=m.src; await img.decode().catch(()=>{});
          const found=await det.detect(img).catch(()=>[]);
          m.text=found.map(x=>x.rawValue).join('\n');
        }
      }catch(e){console.warn(e)}
    }
    if(!made.length)return out.textContent=t('scanHint');
    snap(t('scan'));
    const book=chapter(t('pageWord')+' 1');
    made.forEach((m,i)=>{
      if(m.text)book.blocks.push(block('paragraph',m.text));
      const img=block('image',t('pageWord')+' '+num(i+1)); img.src=m.src; book.blocks.push(img);
    });
    bk.chapters.push(book); ch=book; touch(); dlg.close(); view='editor'; render();
    toast(canRead?t('ocrDone')+' '+num(made.length):t('ocrMissing'));
  }});
  dlg.replaceChildren(h('div',{className:'fields'},h('h3',{},t('scan')),out,h('label',{},t('scan'),input),btn(t('cancel'),()=>dlg.close())));
  dlg.showModal();
}

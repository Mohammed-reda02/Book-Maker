'use strict';
/* External, portable backups. The file is independent of the app's IndexedDB. */
const BM_BACKUP_KEY='bm2-external-backup-history';
const BM_HANDLE_KEY='bm2-external-backup-file';
const BM_BACKUP_LIMIT=5;
const BM_BACKUP_MAX=250e6;
let bmBackupBusy=false;
let bmBackupNotice='';
let bmBackupHandle=null;
let bmBackupFailureShown=false;

const bmBackupText=(ar,en)=>lang==='ar'?ar:en;
const bmBackupIdb=()=>idbOpen(DB.name,1);
async function bmBackupRead(key){
  const d=await bmBackupIdb();
  try{return await idbReq(d.transaction(DB.store).objectStore(DB.store).get(key))}finally{d.close()}
}
async function bmBackupWrite(key,value){
  const d=await bmBackupIdb();
  try{
    await new Promise((ok,no)=>{
      const tx=d.transaction(DB.store,'readwrite');
      tx.objectStore(DB.store).put(value,key);
      tx.oncomplete=ok;tx.onabort=()=>no(tx.error||new Error('Backup storage failed'));
      tx.onerror=()=>no(tx.error||new Error('Backup storage failed'));
    });
  }finally{d.close()}
}
async function bmBackupDigest(value){
  if(!crypto?.subtle)throw new Error('Secure checksum is unavailable');
  const bytes=new TextEncoder().encode(value);
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function bmBackupCapture(list){
  if(!Array.isArray(list)||!list.length)return;
  const history=await bmBackupRead(BM_BACKUP_KEY)||{version:1,books:{}};
  const next={version:1,books:{...(history.books||{})}};
  for(const raw of list){
    const clean=parseProject(projectJson([raw]))[0];
    const json=projectJson([clean]);
    const hash=await bmBackupDigest(json);
    const versions=[...(next.books[clean.id]||[])];
    if(versions[versions.length-1]?.sha256===hash)continue;
    versions.push({at:Date.now(),sha256:hash,book:clean});
    next.books[clean.id]=versions.slice(-BM_BACKUP_LIMIT);
  }
  await bmBackupWrite(BM_BACKUP_KEY,next);
  return next;
}
let bmBackupQueue=Promise.resolve();
function bmBackupCaptureQueued(list){
  const task=bmBackupQueue.then(()=>bmBackupCapture(list));
  bmBackupQueue=task.catch(e=>{console.warn('Queued backup snapshot failed:',e)});
  return task;
}
async function bmBackupBuildFile(){
  const history=await bmBackupRead(BM_BACKUP_KEY);
  if(!history||!history.books)throw new Error(bmBackupText('لسه مفيش نسخ احتياطية محفوظة.','No backup snapshots are available yet.'));
  const snapshots=[];
  for(const [id,versions] of Object.entries(history.books)){
    for(const item of versions||[]){
      const json=projectJson([item.book]);
      if(await bmBackupDigest(json)!==item.sha256)throw new Error(bmBackupText('فشل فحص نسخة داخلية؛ أوقفت التصدير لحماية البيانات.','An internal snapshot failed verification. Export was stopped.'));
      snapshots.push({bookId:id,at:item.at,sha256:item.sha256,book:item.book});
    }
  }
  if(!snapshots.length)throw new Error(bmBackupText('مفيش نسخ احتياطية متاحة.','No backup snapshots are available.'));
  return JSON.stringify({app:'book-maker-backup',version:1,createdAt:Date.now(),snapshots:snapshots});
}
function bmBackupDownload(raw){
  const blob=new Blob([raw],{type:'application/vnd.book-maker.backup+json'});
  if(blob.size>BM_BACKUP_MAX)throw new Error(bmBackupText('حجم النسخة أكبر من الحد المدعوم.','Backup file exceeds the supported size.'));
  const url=URL.createObjectURL(blob);
  const a=h('a',{href:url,download:'Bookmaker Backup.bak'});
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function bmBackupWriteHandle(handle,raw){
  const blob=new Blob([raw],{type:'application/vnd.book-maker.backup+json'});
  if(blob.size>BM_BACKUP_MAX)throw new Error(bmBackupText('حجم النسخة أكبر من الحد المدعوم.','Backup file exceeds the supported size.'));
  let previous=null;
  try{const old=await handle.getFile();if(old.size<=BM_BACKUP_MAX)previous=await old.text()}catch{}
  const writable=await handle.createWritable();
  try{await writable.write(blob);await writable.close()}
  catch(e){try{await writable.abort()}catch{};throw e}
  try{
    const check=await handle.getFile();
    if(check.size!==blob.size)throw new Error('Backup size verification failed');
    await bmBackupValidate(await check.text());
  }catch(e){
    /* Best-effort rollback: preserve the previous known-good file if post-write validation fails. */
    if(previous!==null){
      try{const rollback=await handle.createWritable();await rollback.write(previous);await rollback.close()}catch(rollbackError){console.warn('External backup rollback failed:',rollbackError)}
    }
    throw new Error(bmBackupText('فشل التحقق بعد الحفظ؛ حاولت إعادة الملف السابق. النسخ الداخلية ما زالت محفوظة.','Post-save verification failed; the previous file was restored where possible. Internal snapshots remain available.'));
  }
}
async function bmBackupValidate(raw){
  if(typeof raw!=='string'||raw.length>BM_BACKUP_MAX)throw new Error(bmBackupText('ملف النسخة غير صالح أو حجمه كبير.','Invalid or oversized backup file.'));
  let data;try{data=JSON.parse(raw)}catch{throw new Error(bmBackupText('ملف النسخة تالف أو ليس بصيغة Book Maker.','The backup file is corrupted or not a Book Maker backup.'))}
  if(!data||data.app!=='book-maker-backup'||data.version!==1||!Array.isArray(data.snapshots)||!data.snapshots.length)throw new Error(bmBackupText('صيغة النسخة غير مدعومة.','Unsupported backup format.'));
  const checked=[];
  for(const item of data.snapshots){
    if(!item||!Number.isFinite(item.at)||typeof item.sha256!=='string'||!item.book)throw new Error(bmBackupText('بيانات إحدى النسخ غير مكتملة.','A snapshot entry is incomplete.'));
    const book=parseProject(projectJson([item.book]))[0];
    const digest=await bmBackupDigest(projectJson([book]));
    if(item.bookId!==book.id)throw new Error(bmBackupText('معرّف الكتاب لا يطابق بيانات النسخة.','Snapshot book ID does not match its data.'));
    if(digest!==item.sha256)throw new Error(bmBackupText('فشل التحقق من سلامة إحدى النسخ؛ لم يتم استيراد أي شيء.','A snapshot checksum failed. Nothing was imported.'));
    checked.push({bookId:book.id,at:item.at,sha256:digest,book:book});
  }
  return {createdAt:data.createdAt||0,snapshots:checked};
}
async function bmBackupMergeImported(data){
  const old=await bmBackupRead(BM_BACKUP_KEY)||{version:1,books:{}};
  const merged={version:1,books:{...(old.books||{})}};
  for(const item of data.snapshots){
    const versions=[...(merged.books[item.bookId]||[])];
    if(!versions.some(v=>v.sha256===item.sha256))versions.push({at:item.at,sha256:item.sha256,book:item.book});
    versions.sort((a,b)=>a.at-b.at);
    merged.books[item.bookId]=versions.slice(-BM_BACKUP_LIMIT);
  }
  await bmBackupWrite(BM_BACKUP_KEY,merged);
  return merged;
}
async function bmBackupImportFile(file){
  if(!file)return;
  if(file.size>BM_BACKUP_MAX){toast(bmBackupText('حجم الملف أكبر من الحد المدعوم.','Backup file is too large.'));return}
  try{
    const data=await bmBackupValidate(await file.text());
    await bmBackupMergeImported(data);
    bmBackupRestoreDialog(data);
  }catch(e){console.warn(e);toast(e.message||bmBackupText('تعذر قراءة النسخة.','Could not read backup.'))}
}
function bmBackupRestoreDialog(data){
  const dlg=$('#dlg');dlg.className='bottom';
  const groups=new Map();
  for(const item of data.snapshots){
    const list=groups.get(item.bookId)||[];
    list.push(item);groups.set(item.bookId,list);
  }
  const choices=[];
  const rows=[];
  for(const [id,versions] of groups){
    versions.sort((a,b)=>a.at-b.at);
    const book=versions[versions.length-1].book;
    const label=book.cover.title||bmBackupText('كتاب بدون عنوان','Untitled book');
    const select=h('select',{});
    versions.slice().reverse().forEach((item,i)=>select.append(h('option',{value:String(versions.length-1-i)},new Date(item.at).toLocaleString(lang==='ar'?'ar-EG':'en-US'))));
    choices.push({id,versions,select});
    rows.push(h('label',{className:'field'},h('span',{},label+' · '+versions.length+' '+bmBackupText('نسخ','versions')),select));
  }
  const restore=btn(bmBackupText('استعادة المكتبة','Restore library'),async()=>{
    if(bmBackupBusy)return;
    bmBackupBusy=true;restore.disabled=true;
    try{
      await bmBackupCaptureQueued(books);
      const selected=choices.map(c=>c.versions[Number(c.select.value)]?.book).filter(Boolean);
      const clean=validateBooks(selected);
      if(!clean||clean.length!==selected.length)throw new Error(bmBackupText('فشل فحص الكتب قبل الاستعادة.','Books failed validation before restore.'));
      const d=await bmBackupIdb();
      try{
        await new Promise((ok,no)=>{
          const tx=d.transaction(DB.store,'readwrite');
          const store=tx.objectStore(DB.store),get=store.get(DB.key);
          get.onsuccess=()=>{
            if((get.result?.rev||0)!==stored){tx.abort();return}
            store.put({rev:stored+1,books:clean},DB.key);
          };
          tx.oncomplete=ok;tx.onabort=()=>no(new Error(bmBackupText('لم يتم الاستبدال لأن بيانات المكتبة تغيرت. أعد المحاولة.','Restore stopped because the library changed. Try again.')));
          tx.onerror=()=>no(tx.error||new Error('Restore failed'));
        });
      }finally{d.close()}
      books=clean;stored++;dirty=false;state='sSaved';undoStack.length=0;
      bmBackupOnSaved(books);
      bk=books[0]||null;ch=bk?.chapters[0]||null;view='library';
      render();dlg.close();
      toast(bmBackupText('تمت الاستعادة والتحقق من المكتبة.','Library restored and validated.'));
    }catch(e){console.warn(e);toast(e.message||bmBackupText('فشلت الاستعادة؛ المكتبة الحالية لم يتم استبدالها.','Restore failed; the current library was not replaced.'))}
    finally{bmBackupBusy=false;restore.disabled=false}
  },{className:'primary'});
  dlg.replaceChildren(h('div',{className:'fields'},h('h3',{},bmBackupText('النسخ الموجودة','Available backups')),
    h('p',{className:'muted'},bmBackupText('اختار تاريخ النسخة لكل كتاب. الاستعادة هتستبدل المكتبة الحالية بعد حفظ نسخة أمان.','Choose a snapshot for each book. Restore replaces the current library after a safety snapshot.')),
    ...rows,h('div',{className:'row'},restore,btn(t('cancel'),()=>dlg.close()))));
  dlg.showModal();
}
async function bmBackupSelectFile(){
  if(!window.showSaveFilePicker){
    try{await bmBackupCapture(books);bmBackupDownload(await bmBackupBuildFile());toast(bmBackupText('تم تجهيز ملف النسخة. انقله إلى مجلد Bookmaker Backup في التنزيلات.','Backup file downloaded. Keep it in your Bookmaker Backup folder.'))}
    catch(e){console.warn(e);toast(e.message||t('exportFail'))}
    return;
  }
  try{
    const handle=await showSaveFilePicker({suggestedName:'Bookmaker Backup.bak',types:[{description:'Book Maker backup',accept:{'application/vnd.book-maker.backup+json':['.bak']}}]});
    await bmBackupCapture(books);
    const raw=await bmBackupBuildFile();
    await bmBackupWriteHandle(handle,raw);
    bmBackupHandle=handle;
    await bmBackupWrite(BM_HANDLE_KEY,handle);
    bmBackupNotice='';
    toast(bmBackupText('تم حفظ النسخة وربط الملف للتحديثات القادمة عند توفر الصلاحية.','Backup saved. This file can be refreshed when browser permission is available.'));
  }catch(e){if(e.name!=='AbortError'){console.warn(e);toast(e.message||t('exportFail'))}}
}
function bmBackupSync(){
  if(bmBackupBusy)return;
  /* Invoke the picker directly from the button gesture; awaiting IndexedDB first can lose activation. */
  if(!bmBackupHandle)return bmBackupSelectFile();
  return bmBackupUpdateLinkedFile();
}
async function bmBackupUpdateLinkedFile(){
  if(bmBackupBusy)return;
  bmBackupBusy=true;
  try{
    const handle=bmBackupHandle;
    let permission='granted';
    if(handle.requestPermission)permission=await handle.requestPermission({mode:'readwrite'});
    else if(handle.queryPermission)permission=await handle.queryPermission({mode:'readwrite'});
    if(permission!=='granted'){toast(bmBackupText('المتصفح محتاج إذن منك لتحديث ملف النسخة.','The browser needs your permission to update the backup file.'));return}
    await bmBackupCapture(books);
    const raw=await bmBackupBuildFile();
    await bmBackupWriteHandle(handle,raw);
    toast(bmBackupText('تم تحديث ملف النسخة الخارجية والتحقق منه.','External backup updated and verified.'));
  }catch(e){console.warn(e);toast(e.message||bmBackupText('تعذر تحديث الملف الخارجي.','Could not update the external file.'))}
  finally{bmBackupBusy=false}
}
async function bmBackupTryAutoSync(){
  try{
    const handle=bmBackupHandle||(await bmBackupRead(BM_HANDLE_KEY));
    if(!handle||!handle.queryPermission)return;
    bmBackupHandle=handle;
    if(await handle.queryPermission({mode:'readwrite'})!=='granted')return;
    await bmBackupCapture(books);
    const raw=await bmBackupBuildFile();
    await bmBackupWriteHandle(handle,raw);
  }catch(e){console.warn('External backup auto-update skipped:',e);bmBackupNotice=e.message||'External backup update skipped';}
}
async function bmBackupOnSaved(list){
  try{const stable=cloneBooks(list);await bmBackupCaptureQueued(stable);await bmBackupTryAutoSync()}
  catch(e){console.warn('Backup snapshot failed:',e);bmBackupNotice=e.message||'Backup failed';if(!bmBackupFailureShown){bmBackupFailureShown=true;toast(bmBackupText('تم حفظ الكتاب لكن النسخة الاحتياطية الداخلية فشلت. افتح النسخ الاحتياطي للمراجعة.','The book was saved, but its backup snapshot failed. Open Backup to review.'))}}
}
function bmBackupDialog(){
  const dlg=$('#dlg');dlg.className='bottom';
  const info=h('p',{className:'muted'},bmBackupText(
    'بيتم الاحتفاظ بآخر 5 نسخ لكل كتاب داخل التطبيق. علشان تفضل موجودة بعد حذف التطبيق، احفظ الملف الخارجي في Downloads/Bookmaker Backup. لو المتصفح بيدعم ربط الملف، هيحاول يحدثه تلقائيًا بعد الحفظ؛ على بعض أجهزة Android هتحتاج تضغط تحديث النسخة أو تحفظ الملف يدويًا.',
    'The app keeps the latest 5 snapshots per book internally. To keep them after uninstalling the app, save the external file in Downloads/Bookmaker Backup. If the browser supports a persistent file handle, it will try to update it after saves; on some Android devices you may need to refresh or download it manually.'
  ));
  const importInput=h('input',{type:'file',accept:'.bak,application/json',hidden:true,onchange:e=>{const file=e.target.files[0];e.target.value='';bmBackupImportFile(file)}});
  const warning=bmBackupNotice?h('p',{className:'danger'},bmBackupNotice):null;
  const actions=h('div',{className:'fields'},
    btn(bmBackupText('حفظ / تحديث النسخة الخارجية','Save / update external backup'),bmBackupSync,{className:'primary'}),
    btn(bmBackupText('اختيار ملف النسخة أو تغيير مكانه','Choose / change backup file'),bmBackupSelectFile),
    btn(bmBackupText('استيراد نسخة قديمة','Import an existing backup'),()=>importInput.click()),
    btn(bmBackupText('تنزيل ملف نسخة الآن','Download backup file now'),async()=>{try{await bmBackupCapture(books);bmBackupDownload(await bmBackupBuildFile());toast(bmBackupText('تم تنزيل النسخة.','Backup downloaded.'))}catch(e){toast(e.message||t('exportFail'))}}),
    importInput);
  dlg.replaceChildren(h('div',{className:'fields'},h('h3',{},bmBackupText('النسخ الاحتياطي','Backup')),info,warning,actions,btn(t('close'),()=>dlg.close())));
  dlg.showModal();
}
async function bmBackupStartupOffer(){
  if(!backupOfferRestore)return;
  backupOfferRestore=false;
  setTimeout(()=>{
    const dlg=$('#dlg');if(dlg.open)return;
    dlg.className='bottom';
    dlg.replaceChildren(h('div',{className:'fields'},
      h('h3',{},bmBackupText('هل عندك نسخة قديمة؟','Do you have an existing backup?')),
      h('p',{className:'muted'},bmBackupText('لو كنت مثبت Book Maker قبل كده، اختار ملف النسخة الخارجية لاستعادة كتبك.','If you used Book Maker before, choose your external backup file to restore your books.')),
      btn(bmBackupText('استيراد نسخة قديمة','Import backup'),()=>{dlg.close();bmBackupDialog()} ,{className:'primary'}),
      btn(bmBackupText('ابدأ بدون استعادة','Start without restoring'),()=>dlg.close())));
    dlg.showModal();
  },500);
}

'use strict';
/* Book Maker v2 - data layer: strings, icons, model helpers, storage and migration.
   No framework, no build step. Loaded before app.js. */

/* ---------------- interface strings: [English, Arabic] ---------------- */
const T={
library:['Library','المكتبة'],newBook:['New book','كتاب جديد'],importFile:['Import','استيراد'],settings:['Settings','الإعدادات'],
myBooks:['My books','كُتبي'],tagline:['Your notes library','مكتبة ملاحظاتك'],
all:['All','الكل'],personal:['Personal','شخصي'],study:['Study','دراسة'],work:['Work','عمل'],ideas:['Ideas','أفكار'],diary:['Diary','يوميات'],
untitled:['Untitled book','كتاب بدون عنوان'],chapter:['Chapter','الفصل'],newChapter:['New chapter','فصل جديد'],chapterTitle:['Chapter title','عنوان الفصل'],
read:['Read','قراءة'],edit:['Edit','تعديل'],editCover:['Cover','الغلاف'],cover:['Cover','الغلاف'],contents:['Contents','الفهرس'],openChapter:['Open chapter','افتح الفصل'],
addContent:['Add content','إضافة محتوى'],status:['Chapter status','حالة الفصل'],not_started:['Not started','لم يبدأ'],in_progress:['In progress','تحت الكتابة'],completed:['Completed','مكتمل'],
heading:['Heading','عنوان'],paragraph:['Paragraph','فقرة'],card:['Card','بطاقة'],quote:['Quote','اقتباس'],list:['List','قائمة'],table:['Table','جدول'],image:['Image','صورة'],
mindmapParent:['Add under','إضافة تحت'],mindmapNewCategory:['New category name','اسم التصنيف الجديد'],mindmapAddCategory:['Add category','إضافة تصنيف'],mindmapDeleteCategory:['Delete category','حذف التصنيف'],mindmapNameRequired:['Enter a category name first.','اكتب اسم التصنيف الأول.'],mindmapEdit:['Edit mindmap categories','تعديل تصنيفات الخريطة'],
empty:['This chapter is empty. Add a block below.','الفصل فاضي. ضيف عنصر من تحت.'],
listHint:['One item per line','عنصر في كل سطر'],tableHint:['One row per line, cells separated by |','صف في كل سطر، والخلايا بينها |'],captionHint:['Caption','وصف الصورة'],
chooseImage:['Choose image','اختيار صورة'],up:['Move up','لفوق'],down:['Move down','لتحت'],del:['Delete','حذف'],done:['Done','تم'],drag:['Drag to reorder','اسحب للترتيب'],
deleted:['Block deleted','اتحذف العنصر'],undo:['Undo','تراجع'],undone:['Undone','اتلغى'],nothingToUndo:['nothing to undo yet','مفيش حاجة تترجع'],moveTo:['Move to chapter','نقل لفصل'],moved:['Block moved','اتنقل العنصر'],
level:['Heading level','مستوى العنوان'],lv1:['Main heading','عنوان رئيسي'],lv2:['Sub-heading','عنوان فرعي'],lv3:['Small heading','عنوان صغير'],
bookmarks:['Bookmarks','العلامات المرجعية'],addMark:['Bookmark','إضافة علامة'],delMark:['Remove bookmark','إزالة العلامة'],favourites:['Favourites','المفضلة'],noMarks:['Bookmarks','العلامات'],
search:['Search all books','ابحث في كل الكتب'],searchBook:['Book','الكتاب'],searchChapter:['Chapter','الشابتر'],searchBookInfo:['Book details','بيانات الكتاب'],results:['Results: ','النتائج: '],noResults:['No matches. Try fewer letters.','مفيش نتايج. جرّب حروف أقل.'],
textSizes:['Text size','حجم الخط'],bodySize:['Body text','نص الكتابة'],subSize:['Sub-heading','عنوان فرعي'],headSize:['Heading','عنوان'],mainSize:['Main heading','عنوان رئيسي'],
readingMode:['Reading mode','وضع القراءة'],htmlFlow:['Flowing text','نص مرن'],paperPages:['Paper pages','صفحات ورق'],
print:['Print or save PDF','طباعة أو حفظ PDF'],paperSize:['Paper size','حجم الورق'],orientation:['Orientation','اتجاه الصفحة'],portrait:['Portrait','طولي'],landscape:['Landscape','عرضي'],printCols:['Page columns','أعمدة الصفحة'],fontSize:['Print text size','حجم خط الطباعة'],
withToc:['Include contents page','إضافة صفحة الفهرس'],pagesFail:['The pages could not be laid out.','تعذّر تجهيز الصفحات.'],retry:['Try again','حاول تاني'],
noPrint:['Printing is blocked in this preview. Open the app file in a browser.','الطباعة محجوبة في المعاينة دي. افتح ملف التطبيق في المتصفح.'],
back:['Back','رجوع'],cancel:['Cancel','إلغاء'],save:['Save cover','حفظ الغلاف'],saved:['Cover updated','اتحدّث الغلاف'],resume:['Continue reading','تابع القراءة'],
delChapters:['Delete chapters','حذف فصول'],delSelected:['Delete selected','احذف المحدد'],selectAll:['Select all','تحديد الكل'],chaptersDeleted:['Chapters deleted: ','الفصول المحذوفة: '],
delBook:['Delete book','حذف الكتاب'],bookDeleted:['Book deleted','اتحذف الكتاب'],noBooks:['No books yet. Start with a new one.','مفيش كتب. ابدأ كتاب جديد.'],noneHere:['Nothing here yet.','مفيش حاجة هنا لسه.'],
imported:['Books imported: ','الكتب المستوردة: '],badFile:['This is not a valid Book Maker project file.','الملف ده مش ملف مشروع Book Maker سليم.'],
export:['Export','تصدير'],exportSome:['Export books','تصدير كتب'],exportPicked:['Export','تصدير'],deleteBooks:['Delete books','حذف كتب'],deletePicked:['Delete selected','حذف المحدد'],confirmDeleteBooks:['Confirm deletion','تأكيد حذف الكتب'],confirmDeleteBooksNote:['The selected books will be removed from your library. You can undo this action.','الكتب المحددة هتتحذف من المكتبة، وتقدر تتراجع عن العملية.'],booksDeleted:['Books deleted: ','الكتب المحذوفة: '],selectAll:['Select all','تحديد الكل'],exportOne:['Export book','تصدير الكتاب'],exported:['File exported','اتصدّر الملف'],exportFail:['The file was not exported.','الملف ما اتصدّرش.'],
sSaved:['Saved','محفوظ'],sSaving:['Saving…','جاري الحفظ…'],sError:['Not saved','لم يُحفظ'],
saveFail:['Could not save. Storage may be full or blocked. Keep this page open.','الحفظ فشل. ممكن المساحة مليانة أو محجوبة. سيب الصفحة مفتوحة.'],
saveConflict:['Changed in another tab. Reload to get the latest version.','اتعدّل في تبويب تاني. حدّث الصفحة تاخد آخر نسخة.'],
loadFail:['Saved books could not be read. Saving is off so nothing gets overwritten.','تعذّر قراءة الكتب المحفوظة. الحفظ متوقف عشان مفيش حاجة تتمسح.'],
migrated:['Your saved books were carried over.','كتبك المحفوظة اتنقلت للنسخة الجديدة.'],
migrateFail:['Older saved books could not be read. They were left untouched.','تعذّر قراءة الكتب القديمة. سيبناهم زي ما هما.'],
session:['Your books are saved in this browser only. Clearing site data deletes them, so export a copy.','كتبك محفوظة في المتصفح ده بس. مسح بيانات الموقع بيمسحها، فصدّر نسخة.'],
paletteOcean:['Ocean blue','أزرق المحيط'],paletteBurgundy:['Burgundy','عنّاب'],paletteNoteOcean:['Deep sea blue, sea-teal secondary, cool off-white paper.','أزرق بحري غامق، ثانوي أخضر بحري، وورق أوف وايت بارد.'],paletteNoteBurgundy:['Burgundy, antique brass secondary, warm ivory paper.','عنّابي، ثانوي نحاسي عتيق، وورق عاجي دافئ.'],colourSystem:['Colour system','نظام اللون'],toneScale:['13 tones','١٣ درجة'],accentColour:['Colour','اللون'],blue:['Blue','أزرق'],burgundy:['Burgundy','عنّاب'],columns:['Columns','الأعمدة'],cols1:['One','١'],cols2:['Two','٢'],cols3:['Three','٣'],delChapter:['Delete chapter','حذف الفصل'],delChapterNote:['This chapter and its content will be removed. Undo brings it back.','الفصل ومحتواه هيتمسحوا. زر التراجع بيرجّعهم.'],mergeHint:['Pick the chapters to join. Their text goes into the first one picked, in order.','اختار الفصول اللي تتدمج. نصّها بيتجمّع في أول فصل مختار بالترتيب.'],mergeSel:['Merge selected','دمج المحدد'],contentsPages:['Contents','الفهرس'],pageNums:['Pages','الصفحات'],sectionsToggle:['Sections','الأقسام'],chaptersOnly:['Chapters only','فصول فقط'],calculating:['Laying out pages…','بنجهز الصفحات…'],share:['Share link','مشاركة بلينك'],shareCopy:['Copy link','انسخ اللينك'],shareBig:['This book is too big for a link. Export the file instead.','الكتاب كبير على اللينك. صدّره كملف بدل كده.'],shareNote:['Anyone with this link can open the book and add it to their library. No account needed.','أي حد معاه اللينك يفتح الكتاب ويضيفه لمكتبته. مش محتاج حساب.'],shareOpen:['A shared book','كتاب مشترك'],shareAdd:['Add to my library','أضف لمكتبتي'],shareAdded:['Book added','اتضاف الكتاب'],scan:['Import pages by scan','استيراد صفحات بالسكان'],scanHint:['Choose photos of the pages. Each photo becomes a page in a new chapter.','اختار صور الصفحات. كل صورة تبقى صفحة في فصل جديد.'],ocrMissing:['Text recognition is not available in this browser, so the pages arrive as images and you type the text.','التعرف على النص مش متاح في المتصفح ده، فالصفحات بتيجي صور وتكتب النص بنفسك.'],ocrDone:['Text recognised','اتقري النص'],pageWord:['Page','صفحة'],wine:['Burgundy','عنابي'],ocean:['Ocean','محيطي'],night:['Night mode','الوضع الليلي'],language:['عربي','English'],
menu:['Menu','القائمة'],close:['Close','إغلاق'],options:['Book options','خيارات الكتاب'],addFav:['Add to favourites','إضافة للمفضلة'],delFav:['Remove from favourites','إزالة من المفضلة'],
category:['Category','التصنيف'],moveBook:['Move book','نقل الكتاب'],moveEarlier:['Move one place earlier','قدّمه مكان'],moveLater:['Move one place later','أخّره مكان'],manageTags:['Categories','التصنيفات'],newTag:['New category name','اسم التصنيف الجديد'],addTag:['Add','إضافة'],confirmTag:['Tap again to delete','دوس تاني للحذف'],ownShelf:['Own shelf','رف لوحده'],ownShelfHint:['“Own shelf” keeps all of a category’s books on one shelf. Otherwise it shares shelves and splits after 15 books.','«رف لوحده» بيحط كل كتب التصنيف على رف واحد من غير تقسيم. من غيره بيشارك الرف مع غيره، ويتقسم بعد 15 كتاب.'],tagExists:['This category already exists','التصنيف ده موجود'],noTag:['No category','بدون تصنيف'],sectionColour:['Section colour','لون القسم'],
style:['Style','النمط'],colorStyle:['Colour','لون'],imageStyle:['Picture','صورة'],title:['Title','العنوان'],subtitle:['Subtitle','العنوان الفرعي'],author:['Author','المؤلف'],
colour:['Background colour','لون الخلفية'],pattern:['Pattern','النقشة'],none:['None','بدون'],lines:['Lines','خطوط'],dots:['Dots','نقط'],frame:['Frame','إطار'],double:['Double frame','إطار مزدوج'],corners:['Corners','زوايا'],star:['Stars','نجوم'],diamonds:['Diamonds','معينات'],waves:['Waves','أمواج'],bands:['Bands','شرائط'],
textColour:['Text colour','لون الكتابة'],font:['Font','الخط'],modern:['Modern','عصري'],classic:['Classic','كلاسيكي'],spineView:['Spines on a shelf','عرض كعب الكتاب على الرف'],coverView:['Covers','عرض الأغلفة'],adlam:['ADLaM','ADLaM'],align:['Alignment','المحاذاة'],start:['Start','البداية'],center:['Centre','الوسط'],
place:['Title position','مكان العنوان'],top:['Top','أعلى'],middle:['Middle','وسط'],bottom:['Bottom','أسفل'],posX:['Horizontal crop','القص الأفقي'],posY:['Vertical crop','القص الرأسي'],zoom:['Zoom','تكبير'],
textHint:['Paste text, Markdown or JSON, or choose a file. The format is detected automatically.','الصق نص أو Markdown أو JSON، أو اختار ملف. التنسيق بيتعرف لوحده.'],
chooseFile:['Choose a file (.md, .txt, .json)','اختار ملف (.md أو .txt أو .json)'],nothing:['Write or paste some content first.','اكتب أو الصق محتوى الأول.'],
badJson:['Invalid JSON: ','JSON غير صالح: '],badShape:['Expected an object with a "content" array.','لازم يكون object فيه مصفوفة "content".'],badItem:['Unsupported item number ','عنصر غير مدعوم رقم '],
added:['Content added','اتضاف المحتوى'],tooBig:['File is too large (limit 5 MB).','الملف كبير (الحد 5 ميجا).'],tooBig50:['Project file is over 50 MB. Export books one at a time.','ملف المشروع أكبر من 50 ميجا. صدّر الكتب واحد واحد.'],badImage:['Choose a PNG, JPG, WebP or GIF image.','اختار صورة PNG أو JPG أو WebP أو GIF.'],
splitChapters:['Make each main heading a separate chapter','اعمل كل عنوان رئيسي فصل مستقل'],merge:['Merge all chapters','دمج كل الفصول'],merged:['Chapters merged','اتدمجت الفصول'],
addTo:['Add to','الإضافة إلى'],preview:['Preview','معاينة'],add:['Add to chapter','إضافة للفصل'],
noBlocks:['No blocks','مفيش عناصر']
};

/* language: Arabic unless the reader chose English before */
let lang='ar'; try{ // the language and look the old app remembers carry over; the new keys win
  const saved=localStorage.getItem('bm2-lang')||localStorage.getItem('bm-lang');
  if(saved==='en')lang='en';
}catch{}
const t=k=>(T[k]||[k,k])[lang==='ar'?1:0];
const num=n=>n.toLocaleString(lang==='ar'?'ar-EG':'en-GB');

/* ---------------- icons: one path per name, stroked line icons ---------------- */
const ICONS={sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',undo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',books:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM19 19v2H6',star:'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z',
  plus:'M12 5v14M5 12h14',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',tag:'M3 12V4h8l10 10-8 8zM7.5 8h.01',up:'M12 15V3M7 8l5-5 5 5M4 15v6h16v-6',down:'M12 3v12M7 10l5 5 5-5M4 15v6h16v-6',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',eyeOff:'M4 4l16 16M10 6a9 9 0 0 1 2-.2c6 0 10 6 10 6a17 17 0 0 1-3.4 3.9M6.3 7.9A17 17 0 0 0 2 12s4 6 10 6a9 9 0 0 0 3.6-.7',
  moon:'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  gear:'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',menu:'M4 7h16M4 12h16M4 17h16',fold:'M15 6l-6 6 6 6',chev:'M6 9l6 6 6-6',dots:'M12 5h.01M12 12h.01M12 19h.01',
  trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',x:'M6 6l12 12M18 6L6 18',
  info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',bulb:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 2h6s0-1 1-2a6 6 0 0 0-4-10z',spark:'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z',
  warn:'M12 4l9 16H3zM12 10v4M12 17h.01',note:'M5 4h14v16H5zM8 9h8M8 13h8M8 17h4',list:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  palette:'M4 20l4-1 9-9-3-3-9 9zM14 6l3 3',
  text:'M5 6h14M12 6v13M8 19h8',page:'M6 3h9l4 4v14H6zM15 3v4h4',play:'M8 5l11 7-11 7z'};

/* ---------------- colour systems (generated from the same OKLCH ramps as the CSS) ---------------- */
const PALETTES={"ocean":{"tones":["#030546","#071F5D","#123574","#224D8C","#3063A2","#3F79B7","#4E8FCD","#67A6DD","#85C2F2","#B5DFFE","#D6EDFE","#EDF8FF","#FFFFFF"],"sec":["#011819","#012D2F","#044244","#045A5C","#1E6F70","#378484","#4E9998","#6CAEAB","#8DC7C4","#B2E5E1","#C5F5F1","#DAFFFB","#FFFFFF"],"neu":["#12171A","#1A1F22","#292F32","#3E4347","#53595D","#676D71","#7B8186","#93999E","#B2B8BD","#D1D5D8","#E3E7EA","#F3F7FA","#FFFFFF"],"role":{"primary":"#224D8C","soft":"#D6EDFE","accent":"#1E6F70","bg":"#F3F7FA"}},"burgundy":{"tones":["#2D000E","#4D011C","#6D0329","#88243C","#9F3A4D","#B74F5F","#CF6471","#E17F87","#F89EA2","#FECACA","#FEE2E1","#FFF2F2","#FFFFFF"],"sec":["#1D1100","#342301","#4D3401","#654917","#795C2C","#8F7041","#A58555","#B89B70","#D1B690","#EED5B3","#FDE6C6","#FFF4E6","#FFFFFF"],"neu":["#1B1511","#231D19","#332C28","#48413D","#5E5652","#726A66","#867E7A","#9F9692","#BEB5B0","#D8D3D0","#EAE5E2","#FBF6F3","#FEFFFF"],"role":{"primary":"#88243C","soft":"#FEE2E1","accent":"#795C2C","bg":"#FBF6F3"}}};

/* ---------------- model ---------------- */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const block=(type,text='')=>({id:uid(),type,text,src:''});
const chapter=(title,blocks=[],status='not_started')=>({id:uid(),title,blocks,status,cols:1});
const newCover=(title,color='#2d47d6',pattern='none')=>({mode:'color',title,subtitle:'',author:'',color,pattern,ink:'#ffffff',font:'modern',align:'start',place:'top',src:'',x:50,y:50,zoom:100});
const book=(cover,chapters)=>({id:uid(),cover,chapters});
const TAGS=['personal','study','work','ideas','diary'];
const STATUS={not_started:'○',in_progress:'◐',completed:'●'};
const COLORS=6;
const ORNAMENTS=['double','corners','star','diamonds','waves','bands'];
const PALETTE=['#7a2430','#1f3560','#a9553c','#2c5138','#8a6420','#6d4470','#4a2c6d','#14505c','#5a3a29','#2b2b2e'];

/* A brand new book: one empty chapter, a plain cover. Nothing to fill in before typing. */
function freshBook(){
  const b=book({...newCover('',PALETTE[Math.floor(Math.random()*PALETTE.length)],'frame'),ink:'#f3dca6',font:'classic',align:'center'},[chapter(t('chapter')+' 1')]);
  b.isNew=true; return b;
}

/* Sample shelf for a first visit only (no stored library and nothing migrated). */
function sampleBooks(){
  return [
    book(newCover('Everyday notes','#1f3560','lines'),[chapter('Getting started',[block('heading','Why keep a book'),block('paragraph','Notes scatter. A book keeps them in order, so you can come back and read them.'),block('quote','Write it once, read it many times.')])]),
    book(newCover('دفتر القراءة','#2c5138','dots'),[chapter('الفصل الأول',[block('paragraph','اقرأ النص مرة، وبعدين دوّن الكلمات الجديدة.'),block('list','كلمة جديدة\nمعناها\nمثال عليها')])]),
    book(newCover('Quick reference','#a9553c','frame'),[chapter('Tables',[block('table','Term | Meaning\nRTL | Right to left\nLTR | Left to right')])])
  ];
}

/* ---------------- project files ---------------- */
const MAX_PROJECT=50e6;
const projectJson=list=>JSON.stringify({app:'book-maker',version:1,books:list});

/* Upgrade older imported Mermaid fences without changing ordinary text blocks.
   Only a complete fenced block is migrated; incomplete or ambiguous content stays untouched. */
function upgradeLegacyDiagrams(blocks){
  const out=[];
  for(let i=0;i<blocks.length;i++){
    const first=blocks[i];
    if(first.type==='diagram'){out.push(first);continue}
    const text=String(first.text||'');
    if(!/^\s*```mermaid\b/i.test(text)){out.push(first);continue}
    const chunks=[text];let closed=/```\s*$/.test(text.trim()),j=i;
    while(!closed&&j+1<blocks.length){
      const next=blocks[j+1];
      if(next.type==='heading'||next.type==='image')break;
      chunks.push(next.text||'');j++;
      if(/(?:^|\n)\s*```\s*$/.test(next.text||''))closed=true;
    }
    if(!closed){out.push(first);continue}
    const source=chunks.join('\n').replace(/^\s*```mermaid\s*/i,'').replace(/\s*```\s*$/,'').trim();
    if(/^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b|^mindmap\b/im.test(source)){
      out.push({...first,type:'diagram',text:source});
      i=j;
    }else out.push(first);
  }
  return out;
}

/* Files are untrusted: rebuild every object from known fields and reject the rest. */
function parseProject(raw){
  const fail=()=>{throw new Error(t('badFile'))};
  const str=v=>typeof v==='string'?v:fail(), arr=v=>Array.isArray(v)?v:fail();
  const one=(v,...ok)=>ok.includes(v)?v:fail(), num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max?v:fail();
  const hex=v=>/^#[0-9a-f]{6}$/i.test(v)?v:fail();
  const src=v=>v===''||/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]*=*$/i.test(str(v))?v:fail();
  const d=JSON.parse(raw);
  if(!d||d.app!=='book-maker'||d.version!==1)fail();
  const isColor=v=>Number.isInteger(v)&&v>=0&&v<COLORS;
  const seen=new Set();
  /* Ids are kept when they are usable and unique: they key bookmarks, reading positions and undo,
     so minting new ones would lose where the reader was. */
  const keep=(v,fresh)=>{
    if(typeof v==='string'&&v.length>0&&v.length<=64&&!seen.has(v)){seen.add(v);return v}
    let id=fresh(); while(seen.has(id))id=fresh(); seen.add(id); return id;
  };
  return arr(d.books).map(b=>{
    const ids=new Map(), marks=arr(b.marks??[]).map(str);
    const c=b.cover;
    if(!c)fail();
    const chapters=arr(b.chapters).map(x=>{
      const blocks=arr(x.blocks).map(k=>{
        if(k?.type==='subheading')k={...k,type:'heading',level:2};
        const n={id:keep(k?.id,uid),type:one(k?.type,'heading','paragraph','card','quote','list','table','image','diagram'),text:str(k?.text),src:src(k?.src??'')};
        if(k&&k.id)ids.set(k.id,n.id);
        if(isColor(k?.color))n.color=k.color;
        if([1,2,3].includes(k?.level))n.level=k.level;
        return n;
      });
      const upgraded=upgradeLegacyDiagrams(blocks);
      const ch={id:keep(x?.id,uid),title:str(x?.title),blocks:upgraded,status:one(x?.status??'not_started',...Object.keys(STATUS)),cols:[1,2,3].includes(x?.cols)?x.cols:1};
      if(isColor(x?.color))ch.color=x.color;
      if(typeof x?.doorTitle==='string'&&x.doorTitle.trim())ch.doorTitle=x.doorTitle.trim().slice(0,200);
      return ch;
    });
    if(!chapters.length)fail();
    return {id:keep(b?.id,uid),
      cover:{mode:one(c.mode,'color','image'),title:str(c.title),subtitle:str(c.subtitle),author:str(c.author),color:hex(c.color),
        pattern:one(c.pattern,'none','lines','dots','frame',...ORNAMENTS),ink:hex(c.ink),font:one(c.font,'modern','classic','adlam'),align:one(c.align,'start','center'),
        place:one(c.place,'top','middle','bottom'),src:src(c.src),x:num(c.x,0,100),y:num(c.y,0,100),zoom:num(c.zoom,100,250)},
      chapters,toc:b.toc===true,fav:b.fav===true,tag:typeof b.tag==='string'?b.tag.trim().slice(0,30):'',updated:Number.isFinite(b.updated)?b.updated:0,
      marks:marks.map(x=>ids.get(x)).filter(Boolean)};
  });
}

/* ---------------- storage ----------------
   v2 keeps its own database. The old app's data is only ever READ, never written or deleted,
   so a rollback to the live site still finds every book. */
const DB={name:'book-maker-v2',store:'kv',key:'library'};
const LEGACY={db:'book-maker',store:'kv',key:'library'};
const LEGACY_LS=['bm-books','bm-library','book-maker-library','book-maker'];
const LS={lang:'bm2-lang',theme:'bm2-theme',palette:'bm2-palette',mode:'bm2-mode',reader:'bm2-reader',paper:'bm2-paper',migrated:'bm2-migrated'};

const idbReq=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function idbOpen(name,version){
  const open=indexedDB.open(name,version);
  open.onupgradeneeded=()=>{const db=open.result;if(!db.objectStoreNames.contains('kv'))db.createObjectStore('kv')};
  return idbReq(open);
}
/* Reads one key from a database without creating it. Resolves null when it is missing or blocked. */
async function idbPeek(name,key){
  try{
    const db=await new Promise((ok,no)=>{
      const req=indexedDB.open(name);
      req.onupgradeneeded=()=>{try{req.transaction.abort()}catch{};ok(null)};
      req.onsuccess=()=>ok(req.result);
      req.onerror=()=>no(req.error);
      req.onblocked=()=>ok(null);
      setTimeout(()=>ok(null),2500);
    });
    if(!db)return null;
    if(!db.objectStoreNames.contains('kv')){db.close();return null}
    const rec=await idbReq(db.transaction('kv').objectStore('kv').get(key));
    db.close(); return rec??null;
  }catch{return null}
}
/* Anything shaped like a library: {books:[...]}, a bare array of books, or a single book. */
function asBooks(value){
  try{
    const v=typeof value==='string'?JSON.parse(value):value;
    if(!v)return null;
    if(Array.isArray(v.books))return v.books;
    if(Array.isArray(v))return v;
    if(v.app==='book-maker'&&Array.isArray(v.books))return v.books;
    if(v.cover&&Array.isArray(v.chapters))return [v];
    return null;
  }catch{return null}
}
/* Normalises old records through the same validator the app uses for files. */
function validateBooks(list){
  try{return parseProject(projectJson(list))}catch{return null}
}

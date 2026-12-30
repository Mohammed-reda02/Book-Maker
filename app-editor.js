'use strict';
/* Book Maker v2 - text rendering shared by editor, reader and paper pages,
   plus the editor screen and the cover studio. */

/* In an Arabic line, keep a Latin phrase together with its own punctuation ("… : Wie alt bist du?"). */
const LATIN=/([A-Za-zÀ-ɏ](?:[A-Za-zÀ-ɏ0-9 ,'’\-]*[A-Za-zÀ-ɏ0-9])?(?:(?<=[A-Za-zÀ-ɏ0-9] [A-Za-zÀ-ɏ0-9]+)[.?!…]+)?)/;
const ARABIC=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
// Arabic anywhere in a text unit sets its base flow to RTL; Latin runs are isolated with BDI.
const isRtl=x=>ARABIC.test(String(x??''))||/[\u0590-\u05FF]/.test(String(x??''));
const textDir=x=>isRtl(x)?'rtl':'ltr';
function rich(x,rtl=isRtl(x)){
  const text=String(x??'');
  // Isolate every Latin phrase inside RTL text so punctuation and numbers stay with it.
  return rtl?text.split(LATIN).map((part,i)=>i%2?h('bdi',{dir:'ltr'},part):part):text;
}
const TERM=/(„[^“”]+[“”]|\([A-Za-zÀ-ɏ][^()\u0600-\u06FF]*\))/;
const W='[A-Za-zÀ-ɏ(.][A-Za-zÀ-ɏ0-9().]*';
const FORMULA=new RegExp('('+W+'(?: '+W+')*(?: \\+ '+W+'(?: '+W+')*)+)');
const MARKED=/(\*\*[^*\n]+?\*\*|(?<!\*)\*[^*\n]+?\*(?!\*))/g;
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
  return (x.includes(' + ')?x.split(FORMULA):[x]).flatMap((f,i)=>i%2
    ?[h('bdi',{dir:'ltr',className:'formula'},f.split('+').map((w,n)=>h('span',{className:'c'+n%6},w.trim())))]
    :f.split(TERM).flatMap((part,j)=>j%2?[highlighted(part)]:linkedText(part,rtl)));
}
function inline(x,rtl=isRtl(x)){
  let shade=0;
  const highlighted=part=>h('bdi',{className:'term hl-'+(shade++%6),dir:'auto'},part.replace(/^\*\*?|\*\*?$/g,''));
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
/* "Label: rest" shows the label in bold */
function line(x){
  // Leading Markdown markers (e.g. **label:**) must not change the paragraph's RTL base.
  const m=x.match(/^((?:\*\*)?[^:：.!?؟]{2,28}[:：](?:\*\*)?)\s+(.+)$/);
  if(!m)return inline(x);
  const rtl=isRtl(x);
  return [h('b',{dir:rtl?'rtl':'ltr'},inline(m[1],rtl)),' ',h('bdi',{dir:rtl?'rtl':'ltr'},inline(m[2],rtl))];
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

  let canvas=null,ctx=null;
  try{canvas=document.createElement('canvas');ctx=canvas.getContext('2d');if(ctx)ctx.font='600 '+(fontPx*.84)+'px '+(getComputedStyle(document.body).fontFamily||'sans-serif')}catch(_){}
  const measure=s=>ctx?ctx.measureText(s).width:s.length*fontPx*.52;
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
  const estimatedNodeWidth=Math.max(112,Math.min(180,(layoutWidth-34-(maxBreadth-1)*12)/maxBreadth));
  const estimatedDiagramWidth=24+maxBreadth*estimatedNodeWidth+(maxBreadth-1)*12;
  const useTree=mind&&(list.length>=13||maxBreadth>=4||maxDepth>=5||estimatedDiagramWidth>layoutWidth*1.12);
  // A flowchart that is a plain tree but far wider than the page would shrink to unreadable: list it downwards too.
  const flowTree=!mind&&edges.length>0&&topo.length===list.length&&list.every(n=>incoming.get(n.id).length<2)
    &&40+maxBreadth*220+(maxBreadth-1)*24>layoutWidth*1.35;
  if(useTree||flowTree){
    const width=layoutWidth,pad=8,nodePad=Math.max(9,fontPx*.68),lineHeight=fontPx*1.22;
    const indent=Math.min(22,Math.max(16,(width-132)/Math.max(1,maxDepth)));
    const arabic=/[\u0600-\u06FF]/, startsArabic=s=>/^[^A-Za-zÀ-ɏ\u0600-\u06FF]*[\u0600-\u06FF]/.test(s);
    const mirror=list.filter(n=>startsArabic(n.label)).length*2>list.length; // an Arabic map indents from the right
    // each parent is followed by its own branch
    const sequence=[],seen=new Set();
    const visit=n=>{if(seen.has(n.id))return;seen.add(n.id);sequence.push(n);outgoing.get(n.id).forEach(id=>visit(nodes.get(id)))};
    list.filter(n=>!incoming.get(n.id).length).forEach(visit); list.forEach(visit);
    const pos=new Map(),prepared=new Map();let cursorY=12;
    for(const n of sequence){
      const depth=rank.get(n.id)||0,w=Math.max(112,width-pad*2-depth*indent),x=mirror?width-pad-depth*indent-w:pad+depth*indent;
      const via=edges.find(e=>e[1]===n.id&&e[2]); // a "yes / no" on the arrow stays with its box
      const linesOut=wrapLine(via?via[2]+': '+n.label:n.label,Math.max(88,w-nodePad*2));
      const height=Math.max(fontPx*2.8,linesOut.length*lineHeight+nodePad*2);
      pos.set(n.id,{x,y:cursorY,w,h:height});prepared.set(n.id,{lines:linesOut});
      cursorY+=height+(outgoing.get(n.id).length?10:7);
    }
    const height=cursorY+8,root=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Mindmap',class:'diagram-svg mindmap-svg',preserveAspectRatio:'xMidYMin meet'});
    const defs=svg('defs');root.append(defs);
    for(const [a,b] of edges){
      const p=pos.get(a),q=pos.get(b);if(!p||!q)continue;
      // down a rail beside the parent, then across into the child
      const rail=mirror?p.x+p.w-8:p.x+8, side=mirror?q.x+q.w:q.x;
      root.append(svg('path',{d:'M '+rail+' '+(p.y+p.h)+' V '+(q.y+q.h/2)+' H '+side,class:'diagram-edge mindmap-tree-edge'}));
    }
    for(const n of sequence){
      const p=pos.get(n.id),data=prepared.get(n.id),g=svg('g',{class:'diagram-node','data-node-id':n.id});
      const shape=svg('rect',{x:p.x,y:p.y,width:p.w,height:p.h,rx:9});
      const nodeStyle=styleForNode(n);
      if(nodeStyle.fill)shape.style.setProperty('fill',nodeStyle.fill);
      if(nodeStyle.stroke)shape.style.setProperty('stroke',nodeStyle.stroke);
      g.append(shape);
      const rtl=startsArabic(n.label),tx=rtl?p.x+p.w-nodePad:p.x+nodePad;
      const total=data.lines.length*lineHeight,startY=p.y+p.h/2-(total-lineHeight)/2+lineHeight*.34;
      const txt=svg('text',{x:tx,y:startY,'text-anchor':'start',direction:rtl?'rtl':'ltr'});
      data.lines.forEach((value,i)=>{
        const t=svg('tspan',{x:tx,dy:i?lineHeight:0});
        t.textContent=value;
        if(measure(value)>p.w-nodePad*2){t.setAttribute('textLength',String(p.w-nodePad*2));t.setAttribute('lengthAdjust','spacingAndGlyphs')}
        txt.append(t);
      });
      if(nodeStyle.color)txt.style.setProperty('fill',nodeStyle.color);
      g.append(txt);root.append(g);
    }
    return makeMindWrap(root,'mindmap-tree');
  }
  const nw=mind?estimatedNodeWidth:220,pad=mind?12:20,gx=mind?12:24,gy=edges.some(e=>e[2])?72:(mind?32:48),prepared=new Map();
  const maxTextWidth=mind?Math.max(84,nw-28):184;
  for(const n of list){
    const diamond=n.shape==='diamond',lineHeight=mind?fontPx*1.22:18;
    const linesOut=diamond?wrapLine(n.label,130):wrapLine(n.label,maxTextWidth);
    // A w×t text box fits inside a diamond only if w/nw + t/height <= 1.
    const height=diamond
      ?Math.max(112,Math.ceil((linesOut.length*lineHeight+8)/(1-(Math.max(...linesOut.map(measure))+12)/nw)))
      :Math.max(mind?fontPx*2.8:76,linesOut.length*lineHeight+(mind?fontPx*1.5:30));
    prepared.set(n.id,{lines:linesOut,height});
  }
  const rankHeights=rankKeys.map(r=>Math.max(...order.get(r).map(id=>prepared.get(id).height)));
  const rankY=new Map();let cursorY=pad;
  rankKeys.forEach((r,i)=>{rankY.set(r,cursorY);cursorY+=rankHeights[i]+gy});
  const widest=Math.max(1,...rankKeys.map(r=>order.get(r).length));
  const width=Math.max(280,pad*2+widest*nw+(widest-1)*gx),height=cursorY-gy+pad;
  const pos=new Map();
  for(const r of rankKeys){
    const ids=order.get(r),rowWidth=ids.length*nw+(ids.length-1)*gx,start=(width-rowWidth)/2;
    ids.forEach((id,i)=>pos.set(id,{x:start+i*(nw+gx),y:rankY.get(r)+(rankHeights[rankKeys.indexOf(r)]-prepared.get(id).height)/2,h:prepared.get(id).height}));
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
  const inset=(id,p,x)=>nodes.get(id).shape==='diamond'?Math.abs(x-p.x-nw/2)/(nw/2)*p.h/2:0;
  const edgeLabels=[];
  for(let edgeIndex=0;edgeIndex<edges.length;edgeIndex++){
    const [a,b,label,edgeStyle]=edges[edgeIndex];
    const p=pos.get(a),q=pos.get(b);if(!p||!q)continue;
    const oi=outIndex.get(a+'\\u0000'+b)||0,ii=inIndex.get(a+'\\u0000'+b)||0;
    const oc=Math.max(1,outgoing.get(a).length),ic=Math.max(1,incoming.get(b).length);
    const x1=p.x+nw*(0.25+0.5*(oi+1)/(oc+1)),y1=p.y+p.h-inset(a,p,x1);
    const x2=q.x+nw*(0.25+0.5*(ii+1)/(ic+1)),y2=q.y+inset(b,q,x2);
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
      ?svg('path',{d:'M '+(p.x+nw/2)+' '+p.y+' L '+(p.x+nw)+' '+(p.y+p.h/2)+' L '+(p.x+nw/2)+' '+(p.y+p.h)+' L '+p.x+' '+(p.y+p.h/2)+' Z'})
      :svg('rect',{x:p.x,y:p.y,width:nw,height:p.h,rx:n.shape==='round'?24:12});
    const nodeStyle=styleForNode(n);
    if(nodeStyle.fill)shape.style.setProperty('fill',nodeStyle.fill);
    if(nodeStyle.stroke)shape.style.setProperty('stroke',nodeStyle.stroke);
    g.append(shape);
    const anchor='middle',lineHeight=mind?fontPx*1.22:18,total=data.lines.length*lineHeight,startY=p.y+p.h/2-(total-lineHeight)/2+(mind?lineHeight*.34:5);
    const txt=svg('text',{x:p.x+nw/2,y:startY,'text-anchor':anchor});
    data.lines.forEach((value,i)=>{
      const firstStrong=value.match(/[\u0600-\u06FF]|[A-Za-zÀ-ɏ]/),rtl=firstStrong?/[\u0600-\u06FF]/.test(firstStrong[0]):false;
      const t=svg('tspan',{x:p.x+nw/2,dy:i?lineHeight:0,dir:rtl?'rtl':'ltr','unicode-bidi':'plaintext'});
      t.textContent=value;
      if(mind&&measure(value)>maxTextWidth){t.setAttribute('textLength',String(maxTextWidth));t.setAttribute('lengthAdjust','spacingAndGlyphs')}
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
    case 'image':return h('figure',{},b.src?h('img',{src:b.src,alt:b.text}):h('div',{className:'empty'},t('image')),b.text&&h('figcaption',{dir:textDir(b.text)},rich(b.text)));
    case 'diagram':return diagramSvg(b.text);
    default:return paragraph(b.text||t('paragraph'));
  }
}
const plainBlock=b=>h('div',{className:'block','data-id':b.id},blockBody(b));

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
  return h('div',{className:'mindmap-tools'},parent,name,add,remove);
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
    let mindTools=null;
    const area=h('textarea',{value:b.text,dir:'auto','aria-label':hint,placeholder:hint,
      oninput:e=>{b.text=e.target.value;touch();el.replaceChild(blockBody(b),el.firstChild);
        if(mindTools){const fresh=mindmapEditorTools(b);if(fresh){mindTools.replaceWith(fresh);mindTools=fresh}else{mindTools.remove();mindTools=null}}}});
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
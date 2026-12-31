/* Book Maker responsive Mermaid-subset flowchart engine. */
(function(global){
'use strict';
const FONT='Segoe UI,system-ui,-apple-system,Arial,sans-serif',cache=new Map();let ctx=null,font=FONT;
function dir(s){for(const c of String(s)){if(/[\u0590-\u08ff\ufb1d-\ufeff]/u.test(c))return'rtl';if(/[A-Za-z\u00c0-\u024f]/u.test(c))return'ltr'}return'ltr'}
function measure(s,fs){const k=fs+'\0'+s;if(cache.has(k))return cache.get(k);if(!ctx)ctx=document.createElement('canvas').getContext('2d');if(!ctx)return String(s).length*fs*.55;ctx.font=fs+'px '+font;ctx.direction=dir(s);const w=ctx.measureText(s).width;cache.set(k,w);if(cache.size>4000)cache.clear();return w}
function parse(src){
 const nodes=new Map(),edges=[],styles=new Map();
 const add=(id,label=id,shape='rect')=>{if(!nodes.has(id))nodes.set(id,{id,label:String(label).trim(),shape});else if(label!==id)nodes.get(id).label=String(label).trim()};
 const link=(a,b,label='')=>{if(!nodes.has(a))add(a);if(!nodes.has(b))add(b);if(!edges.some(e=>e.a===a&&e.b===b&&e.label===label))edges.push({a,b,label:String(label||'').trim().replace(/^"([\s\S]*)"$/,'$1')})};
 const readNode=s=>{const m=s.trim().match(/^([A-Za-z][\w-]*)\s*(?:\[\s*("(?:[^"\\]|\\.)*"|[^\]]*?)\s*\]|\{\s*("(?:[^"\\]|\\.)*"|[^}]*?)\s*\}|\(\s*("(?:[^"\\]|\\.)*"|[^)]*?)\s*\))?/);if(!m)return null;let shape='rect',label=m[1];if(m[2]!==undefined)label=m[2];else if(m[3]!==undefined){label=m[3];shape='diamond'}else if(m[4]!==undefined){label=m[4];shape='round'}label=String(label).replace(/^"([\s\S]*)"$/,'$1').replace(/\\"/g,'"');add(m[1],label,shape);return{id:m[1],end:m[0].length}};
 for(const raw of String(src||'').split(/\r?\n/)){const line=raw.trim();if(!line||/^%%/.test(line)||/^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b/i.test(line))continue;
  let m=line.match(/^style\s+([\w-]+)\s+(.+)$/i);if(m){const st={};for(const p of m[2].split(',')){const q=p.trim().match(/^(fill|stroke|color)\s*:\s*(#[\da-f]{3,8}|[a-z]+)$/i);if(q&&/^(?:#[\da-f]{3,8}|red|green|blue|yellow|orange|purple|pink|black|white|gray|grey|teal|cyan|magenta|navy|maroon|lime|olive|aqua|fuchsia|silver|transparent)$/i.test(q[2]))st[q[1]]=q[2]}styles.set(m[1],{...(styles.get(m[1])||{}),...st});continue}
  const re=/([A-Za-z][\w-]*\s*(?:\[\s*(?:"(?:[^"\\]|\\.)*"|[^\]]*?)\s*\]|\{\s*(?:"(?:[^"\\]|\\.)*"|[^}]*?)\s*\}|\(\s*(?:"(?:[^"\\]|\\.)*"|[^)]*?)\s*\))?)\s*-->\s*(?:\|([^|]*)\|\s*)?/g;let m2,prev=null,found=false;
  while((m2=re.exec(line))){found=true;const left=readNode(m2[1]);if(left&&prev)link(prev,left.id);const rightStart=re.lastIndex,right=readNode(line.slice(rightStart));if(left)prev=left.id;if(right){link(prev||right.id,right.id,m2[2]||'');prev=right.id;re.lastIndex=rightStart+right.end}}
  if(!found)readNode(line);
 }
 return{nodes,edges,styles}
}
function wrap(s,max,fs){const out=[];for(const seg of String(s).split(/\n|<br\s*\/?>/i)){const words=seg.trim().split(/\s+/).filter(Boolean);if(!words.length){out.push('');continue}if(words.length<=2&&measure(words.join(' '),fs)<=max){out.push(words.join(' '));continue}let line='';for(const word of words){const next=line?line+' '+word:word;if(line&&measure(next,fs)>max){out.push(line);line=word}else line=next}if(line)out.push(line)}return out.length?out:['']}
function renderFlowchart(source,opt={}){
 // Measure with the font the page draws with; clear so widths taken before a web font loaded are not reused.
 font=opt.font||FONT;cache.clear();
 const W=Math.max(160,Math.min(1200,Number(opt.width)||360)),fs=Math.max(7,Math.min(40,Number(opt.fontPx)||14)),pad=Math.max(9,fs*.75),gx=Math.max(12,fs*1.15),gy=Math.max(28,fs*2.25),lh=fs*1.42,maxW=W-pad*2;
 const p=parse(source),nodes=p.nodes,edges=p.edges;if(!nodes.size)return{svg:'',width:W,height:0};
 const incoming=new Map([...nodes.keys()].map(id=>[id,[]])),outgoing=new Map([...nodes.keys()].map(id=>[id,[]]));
 for(const e of edges){if(nodes.has(e.a)&&nodes.has(e.b)){outgoing.get(e.a).push(e.b);incoming.get(e.b).push(e.a)}}
 const degree=new Map([...nodes.keys()].map(id=>[id,incoming.get(id).length])),queue=[...nodes.keys()].filter(id=>!degree.get(id)),rank=new Map([...nodes.keys()].map(id=>[id,0])),topo=[];
 while(queue.length){const id=queue.shift();topo.push(id);for(const child of outgoing.get(id)){rank.set(child,Math.max(rank.get(child),rank.get(id)+1));degree.set(child,degree.get(child)-1);if(!degree.get(child))queue.push(child)}}
 for(const id of nodes.keys())if(!topo.includes(id)){rank.set(id,Math.max(0,...rank.values())+1);topo.push(id)}
 const ranks=new Map();for(const id of topo){const r=rank.get(id)||0;if(!ranks.has(r))ranks.set(r,[]);ranks.get(r).push(id)}const keys=[...ranks.keys()].sort((a,b)=>a-b);
 for(let pass=0;pass<3;pass++)for(let i=1;i<keys.length;i++){const prev=ranks.get(keys[i-1]),ix=new Map(prev.map((id,j)=>[id,j]));ranks.get(keys[i]).sort((a,b)=>{const avg=id=>{const ps=incoming.get(id).filter(x=>ix.has(x));return ps.length?ps.reduce((s,x)=>s+ix.get(x),0)/ps.length:topo.indexOf(id)};return avg(a)-avg(b)})}
 // A tree too wide for one row per rank: columns under the root if each branch fits, otherwise an indented list.
 const root0=topo[0],isTree=topo.every(id=>incoming.get(id).length===(id===root0?0:1)),most=Math.max(...[...ranks.values()].map(v=>v.length));
 if(isTree&&most>2&&(most>4||(maxW-gx*(most-1))/most<fs*7))return renderTree(p,root0,outgoing,{W,fs,pad,lh});
 const twoWay=e=>Math.abs(rank.get(e.a)-rank.get(e.b))===1&&ranks.get(rank.get(e.a)).length===1&&ranks.get(rank.get(e.b)).length===1&&edges.some(o=>o.a===e.b&&o.b===e.a);
 const ls=Math.max(7,fs*.82),labels=new Map(edges.filter(e=>e.label).map(e=>[e,wrap(e.label,twoWay(e)?maxW/2-fs*1.6:maxW/ranks.get(rank.get(e.b)).length*.55,ls)]));
 const boxes=new Map();for(const id of topo){const n=nodes.get(id),count=ranks.get(rank.get(id)).length,word=Math.max(0,...n.label.split(/\s+|<br\s*\/?>/i).map(x=>measure(x,fs))),cap=Math.min(maxW,Math.max((maxW-gx*(count-1))/count,word+fs*1.5)),lines=wrap(n.label,cap-fs*1.5,fs),tw=Math.max(0,...lines.map(x=>measure(x,fs))),w=Math.min(cap,Math.max(64,tw+fs*1.45)),h=Math.max(fs*2.55,lines.length*lh+fs*.82);boxes.set(id,{w:edges.some(e=>e.a===id&&twoWay(e))?cap:w,h,lines})}
 const pos=new Map();let y=pad;for(const r of keys){let row=[];const rows=[];let used=0;for(const id of ranks.get(r)){const w=boxes.get(id).w,need=used+(row.length?gx:0)+w;if(row.length&&need>maxW){rows.push(row);row=[];used=0}row.push(id);used+=w+(row.length>1?gx:0)}if(row.length)rows.push(row);
  for(const ids of rows){const rw=ids.reduce((s,id)=>s+boxes.get(id).w,0)+gx*(ids.length-1),rh=Math.max(...ids.map(id=>boxes.get(id).h));let x=Math.max(pad,(W-rw)/2);for(const id of ids){const b=boxes.get(id);pos.set(id,{x,y:y+(rh-b.h)/2,w:b.w,h:b.h});x+=b.w+gx}y+=rh+fs*1.9}const tall=Math.max(0,...[...labels].filter(([e])=>Math.min(rank.get(e.a),rank.get(e.b))===r).map(([,l])=>l.length));y+=Math.max(gy,tall?tall*ls*1.25+fs*2.6:0)-fs*1.9}
 const H=Math.max(90,y-gy+pad),ns='http://www.w3.org/2000/svg',el=(tag,a={})=>{const n=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(a))n.setAttribute(k,String(v));return n};
 const root=el('svg',{xmlns:ns,width:W,height:H,viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Flowchart',class:'diagram-svg flowchart-svg',preserveAspectRatio:'xMidYMin meet'}),defs=el('defs'),marker=el('marker',{id:'bm-flow-arrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto'});marker.append(el('path',{d:'M0 0 L10 5 L0 10 Z',fill:'#94a3b8'}));defs.append(marker);root.append(defs);
 const used=[];
 const route=(sx,sy,tx,ty,from,to)=>{
  const obstacles=[...pos.entries()].filter(([id])=>id!==from&&id!==to).map(([id,q])=>({l:q.x-4,r:q.x+q.w+4,t:q.y-4,b:q.y+q.h+4}));
  const intersects=(a,b,o)=>Math.abs(a[1]-b[1])<.01
    ? a[1]>o.t&&a[1]<o.b&&Math.max(Math.min(a[0],b[0]),o.l)<Math.min(Math.max(a[0],b[0]),o.r)
    : a[0]>o.l&&a[0]<o.r&&Math.max(Math.min(a[1],b[1]),o.t)<Math.min(Math.max(a[1],b[1]),o.b);
  // Cost of one segment: boxes hit, then running along an unrelated arrow, then crossing one.
  const cost=(a,b)=>{const h=Math.abs(a[1]-b[1])<.01?1:0,c=a[h],lo=Math.min(a[1-h],b[1-h]),hi=Math.max(a[1-h],b[1-h]);if(hi-lo<.01)return 0;
   let n=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);for(const o of obstacles)if(intersects(a,b,o))n+=1e6;
   for(const u of used){if(u.to===to)continue;
    if(u.h===h){if(Math.abs(u.c-c)<5&&Math.min(hi,u.hi)-Math.max(lo,u.lo)>2)n+=1e4}else if(u.c>lo&&u.c<hi&&c>u.lo&&c<u.hi)n+=40}
   return n};
  // Candidates: one bend between the two boxes, or a detour down a free vertical lane.
  const lanes=[5,W-5,sx,tx,...obstacles.flatMap(o=>[o.l-3,o.r+3,o.l-9,o.r+9])].filter(x=>x>=4&&x<=W-4);
  const steps=[6,12,18,24],candidates=[];
  for(const k of steps)candidates.push([[sx,sy],[sx,ty-k],[tx,ty-k],[tx,ty]],[[sx,sy],[sx,sy+k],[tx,sy+k],[tx,ty]]);
  for(const x of lanes)for(const k of steps)for(const m of steps)candidates.push([[sx,sy],[sx,sy+k],[x,sy+k],[x,ty-m],[tx,ty-m],[tx,ty]]);
  let pts,best=Infinity;const seen=new Map();
  for(const c of candidates){let n=c.length*8;for(let i=1;i<c.length&&n<best;i++){const key=c[i-1]+';'+c[i];if(!seen.has(key))seen.set(key,cost(c[i-1],c[i]));n+=seen.get(key)}if(n<best){best=n;pts=c}}
  pts=pts.filter((p,i)=>!i||Math.abs(p[0]-pts[i-1][0])>.01||Math.abs(p[1]-pts[i-1][1])>.01);
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],h=Math.abs(a[1]-b[1])<.01?1:0;used.push({to,h,c:a[h],lo:Math.min(a[1-h],b[1-h]),hi:Math.max(a[1-h],b[1-h])})}
  const radius=Math.max(4,Math.min(9,fs*.48));
  let d='M '+pts[0][0]+' '+pts[0][1];
  for(let i=1;i<pts.length-1;i++){
   const prev=pts[i-1],cur=pts[i],next=pts[i+1],len1=Math.hypot(cur[0]-prev[0],cur[1]-prev[1]),len2=Math.hypot(next[0]-cur[0],next[1]-cur[1]),r=Math.min(radius,len1/2,len2/2);
   const before=[cur[0]+(prev[0]-cur[0])*(r/(len1||1)),cur[1]+(prev[1]-cur[1])*(r/(len1||1))];
   const after=[cur[0]+(next[0]-cur[0])*(r/(len2||1)),cur[1]+(next[1]-cur[1])*(r/(len2||1))];
   d+=' L '+before[0]+' '+before[1]+' Q '+cur[0]+' '+cur[1]+' '+after[0]+' '+after[1];
  }
  const last=pts[pts.length-1];d+=' L '+last[0]+' '+last[1];return d;
 };
 const tags=[];
 // Each arrow leaving a box gets its own exit point, ordered left to right like its targets.
 const mid=id=>pos.get(id).x+pos.get(id).w/2,port=e=>{const out=edges.filter(o=>o.a===e.a&&pos.has(o.b)).sort((m,n)=>mid(m.b)-mid(n.b));return(out.indexOf(e)+1)/(out.length+1)};
 for(const e of edges){const a=pos.get(e.a),b=pos.get(e.b);if(!a||!b)continue;
  const two=twoWay(e),up=two&&a.y>b.y,at=up?.75:.25,sx=a.x+a.w*(two?at:port(e)),sy=up?a.y:a.y+a.h,tx=two?sx:b.x+b.w/2,ty=up?b.y+b.h:b.y,d=two?'M '+sx+' '+sy+' L '+tx+' '+ty:route(sx,sy,tx,ty,e.a,e.b);
  root.append(el('path',{d,fill:'none',stroke:'#94a3b8','stroke-width':1.2,'marker-end':'url(#bm-flow-arrow)','stroke-linecap':'round','stroke-linejoin':'round',class:'diagram-edge'}));
  if(e.label)tags.push({lines:labels.get(e),x:tx,y:two?(sy+ty)/2:ty-labels.get(e).length*ls*.625-fs})}
 // labels go on after every line, on their own background, so no arrow runs across the words
 for(const{lines,x,y}of tags){const w=Math.max(...lines.map(l=>measure(l,ls)))+ls,hh=lines.length*ls*1.25+4;
  root.append(el('rect',{x:x-w/2,y:y-hh/2,width:w,height:hh,rx:5,fill:'#ffffff',stroke:'#cbd5e1','stroke-width':.8,class:'diagram-edge-tag'}));
  lines.forEach((line,i)=>{const t=el('text',{x,y:y-(lines.length-1)*ls*.625+i*ls*1.25+ls*.34,'text-anchor':'middle','font-size':ls,fill:'#334155',direction:dir(line),'unicode-bidi':'plaintext'});t.textContent=line;root.append(t)})}
 for(const id of topo){const n=nodes.get(id),b=boxes.get(id),q=pos.get(id),st=p.styles.get(id)||{};const shape=el('rect',{x:q.x,y:q.y,width:q.w,height:q.h,rx:n.shape==='round'?q.h/2:Math.max(3,fs*.2)});shape.setAttribute('fill',st.fill||'#f1f5f9');shape.setAttribute('stroke',st.stroke||'#64748b');shape.setAttribute('stroke-width',n.shape==='diamond'?'2':'0.75');root.append(shape);const base=q.y+q.h/2-(b.lines.length-1)*lh/2+fs*.34;b.lines.forEach((line,i)=>{const t=el('text',{x:q.x+q.w/2,y:base+i*lh,'text-anchor':'middle','font-size':fs,fill:st.color||'#1f2937',direction:dir(line),'unicode-bidi':'plaintext'});t.textContent=line;root.append(t)})}
 return{svg:root.outerHTML,width:W,height:H}
}
function renderTree(p,rootId,out,{W,fs,pad,lh}){
 const ns='http://www.w3.org/2000/svg',el=(tag,a={})=>{const n=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(a))n.setAttribute(k,String(v));return n};
 const root=el('svg',{xmlns:ns,role:'img','aria-label':'Flowchart',class:'diagram-svg flowchart-svg',preserveAspectRatio:'xMidYMin meet'});
 const defs=el('defs'),mk=el('marker',{id:'bm-tree-arrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,markerUnits:'userSpaceOnUse',orient:'auto'});mk.append(el('path',{d:'M0 0 L10 5 L0 10 Z',fill:'#64748b'}));defs.append(mk);root.append(defs);
 const gap=fs*.8,indent=fs*1.5,gutter=fs*2.6,edge=fs*.2;
 const line=(d,arrow=true)=>root.append(el('path',{d,fill:'none',stroke:'#64748b','stroke-width':1.2,class:'diagram-edge',...(arrow?{'marker-end':'url(#bm-tree-arrow)'}:{})}));
 const box=(id,x,y,w)=>{const n=p.nodes.get(id),st=p.styles.get(id)||{},label=p.edges.find(e=>e.b===id)?.label,lines=wrap(label?'['+label+']\n'+n.label:n.label,w-fs*1.2,fs),h=Math.max(fs*2.55,lines.length*lh+fs*.82);
  root.append(el('rect',{x,y,width:w,height:h,rx:n.shape==='diamond'?fs:fs*.3,fill:st.fill||'#f1f5f9',stroke:st.stroke||'#64748b','stroke-width':n.shape==='diamond'?2:.9}));
  lines.forEach((s,i)=>{const t=el('text',{x:x+w/2,y:y+h/2-(lines.length-1)*lh/2+fs*.34+i*lh,'text-anchor':'middle','font-size':fs,fill:st.color||'#1f2937',direction:dir(s),'unicode-bidi':'plaintext'});t.textContent=s;root.append(t)});return h};
  // Only a wide group of siblings folds; every chain stays a straight centred flow.
 const height=id=>1+Math.max(0,...out.get(id).map(height));
 // Inside a narrow column: further siblings hang from one trunk on the outer side.
 const list=(id,x,y,w,right)=>{const from=y;for(const child of out.get(id)){const top=y+gap,cx=right?x:x+indent,h=box(child,cx,top,w-indent),mid=top+h/2;
   line('M '+(right?x+w-edge:x+edge)+' '+from+' V '+mid+' H '+(right?x+w-indent:x+indent));y=below(child,cx,top+h,w-indent,right,false)}return y};
 // Draws everything under a node that sits in [x,x+w] and ends at y; returns the bottom edge.
 const below=(id,x,y,w,right,wide)=>{const all=out.get(id),cx=x+w/2;if(!all.length)return y;
  const place=(child,px,top,pw,side,isWide)=>{const bw=isWide?Math.min(pw,fs*24):pw,h=box(child,px+(pw-bw)/2,top,bw);return below(child,px,top+h,pw,side,isWide)};
  if(all.length===1){const top=y+gap*1.6;line('M '+cx+' '+y+' V '+top);return place(all[0],x,top,w,right,wide)}
  if(!wide)return list(id,x,y,w,right);
  // the branch that goes on for several steps continues down the middle, after its siblings
  const tail=all.reduce((best,c)=>height(c)>2&&(!best||height(c)>height(best))?c:best,null),kids=all.filter(c=>c!==tail);
  const colW=(w-gap*(kids.length-1))/kids.length,half=(w-gutter)/2;let spine=y,bottom=y;
  if(kids.length>2&&colW>=fs*9){const bus=y+gap,top=bus+gap;kids.forEach((c,i)=>{const px=x+i*(colW+gap);line('M '+cx+' '+y+' V '+bus+' H '+(px+colW/2)+' V '+top);bottom=Math.max(bottom,place(c,px,top,colW,false,false))});spine=bus}
  else if(half>=fs*9){for(let i=0;i<kids.length;i+=2){const top=bottom+gap*1.6,mid=top+fs*1.3;let next=top;
     kids.slice(i,i+2).forEach((c,j)=>{const px=x+j*(half+gutter);line('M '+cx+' '+mid+' H '+(j?px:px+half));next=Math.max(next,place(c,px,top,half,j===1,false))});spine=mid;bottom=next}}
  else return list(id,x,y,w,right);
  if(tail){const top=bottom+gap*1.6;line('M '+cx+' '+y+' V '+top);return place(tail,x,top,w,right,true)}
  line('M '+cx+' '+y+' V '+spine,false);return bottom};
 const full=W-pad*2,rw=Math.min(full,fs*24),rh=box(rootId,(W-rw)/2,pad,rw),bottom=below(rootId,pad,pad+rh,full,false,true);
 const H=bottom+pad;root.setAttribute('width',W);root.setAttribute('height',H);root.setAttribute('viewBox','0 0 '+W+' '+H);
 return{svg:root.outerHTML,width:W,height:H}
}
global.BMDiagramEngine={renderFlowchart,parse,measure};
})(typeof window!=='undefined'?window:this);

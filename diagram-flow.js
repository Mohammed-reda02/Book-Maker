/* Book Maker responsive Mermaid-subset flowchart engine. */
(function(global){
'use strict';
const FONT='Segoe UI,system-ui,-apple-system,Arial,sans-serif',cache=new Map();let ctx=null;
function dir(s){for(const c of String(s)){if(/[\u0590-\u08ff\ufb1d-\ufeff]/u.test(c))return'rtl';if(/[A-Za-z\u00c0-\u024f]/u.test(c))return'ltr'}return'ltr'}
function measure(s,fs){const k=fs+'\0'+s;if(cache.has(k))return cache.get(k);if(!ctx)ctx=document.createElement('canvas').getContext('2d');if(!ctx)return String(s).length*fs*.55;ctx.font=fs+'px '+FONT;ctx.direction=dir(s);const w=ctx.measureText(s).width;cache.set(k,w);if(cache.size>4000)cache.clear();return w}
function parse(src){
 const nodes=new Map(),edges=[],styles=new Map();
 const add=(id,label=id,shape='rect')=>{if(!nodes.has(id))nodes.set(id,{id,label:String(label).trim(),shape});else if(label!==id)nodes.get(id).label=String(label).trim()};
 const link=(a,b,label='')=>{if(!nodes.has(a))add(a);if(!nodes.has(b))add(b);if(!edges.some(e=>e.a===a&&e.b===b&&e.label===label))edges.push({a,b,label:String(label||'').trim()})};
 const readNode=s=>{const m=s.trim().match(/^([A-Za-z][\w-]*)\s*(?:\[\s*("(?:[^"\\]|\\.)*"|[^\]]*?)\s*\]|\{\s*("(?:[^"\\]|\\.)*"|[^}]*?)\s*\}|\(\s*("(?:[^"\\]|\\.)*"|[^)]*?)\s*\))?/);if(!m)return null;let shape='rect',label=m[1];if(m[2]!==undefined)label=m[2];else if(m[3]!==undefined){label=m[3];shape='diamond'}else if(m[4]!==undefined){label=m[4];shape='round'}label=String(label).replace(/^"([\s\S]*)"$/,'$1').replace(/\\"/g,'"');add(m[1],label,shape);return{id:m[1],end:m[0].length}};
 for(const raw of String(src||'').split(/\r?\n/)){const line=raw.trim();if(!line||/^%%/.test(line)||/^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b/i.test(line))continue;
  let m=line.match(/^style\s+([\w-]+)\s+(.+)$/i);if(m){const st={};for(const p of m[2].split(',')){const q=p.trim().match(/^(fill|stroke|color)\s*:\s*(#[\da-f]{3,8}|[a-z]+)$/i);if(q&&/^(?:#[\da-f]{3,8}|red|green|blue|yellow|orange|purple|pink|black|white|gray|grey|teal|cyan|magenta|navy|maroon|lime|olive|aqua|fuchsia|silver|transparent)$/i.test(q[2]))st[q[1]]=q[2]}styles.set(m[1],{...(styles.get(m[1])||{}),...st});continue}
  const re=/([A-Za-z][\w-]*\s*(?:\[\s*(?:"(?:[^"\\]|\\.)*"|[^\]]*?)\s*\]|\{\s*(?:"(?:[^"\\]|\\.)*"|[^}]*?)\s*\}|\(\s*(?:"(?:[^"\\]|\\.)*"|[^)]*?)\s*\))?)\s*-->\s*(?:\|([^|]*)\|\s*)?/g;let m2,prev=null,found=false;
  while((m2=re.exec(line))){found=true;const left=readNode(m2[1]);if(left&&prev)link(prev,left.id);const rightStart=re.lastIndex,right=readNode(line.slice(rightStart));if(left)prev=left.id;if(right){link(prev||right.id,right.id,m2[2]||'');prev=right.id;re.lastIndex=rightStart+right.end}}
  if(!found)readNode(line);
 }
 return{nodes,edges,styles}
}
function wrap(s,max,fs){const out=[];for(const seg of String(s).split(/\n|<br\s*\/?>/i)){const words=seg.trim().split(/\s+/).filter(Boolean);if(!words.length){out.push('');continue}let line='';for(const word of words){const next=line?line+' '+word:word;if(line&&measure(next,fs)>max){out.push(line);line=word}else line=next}if(line)out.push(line)}return out.length?out:['']}
function renderFlowchart(source,opt={}){
 const W=Math.max(160,Math.min(1200,Number(opt.width)||360)),fs=Math.max(7,Math.min(40,Number(opt.fontPx)||14)),pad=Math.max(9,fs*.75),gx=Math.max(12,fs*1.15),gy=Math.max(28,fs*2.25),lh=fs*1.42,maxW=W-pad*2;
 const p=parse(source),nodes=p.nodes,edges=p.edges;if(!nodes.size)return{svg:'',width:W,height:0};
 const incoming=new Map([...nodes.keys()].map(id=>[id,[]])),outgoing=new Map([...nodes.keys()].map(id=>[id,[]]));
 for(const e of edges){if(nodes.has(e.a)&&nodes.has(e.b)){outgoing.get(e.a).push(e.b);incoming.get(e.b).push(e.a)}}
 const degree=new Map([...nodes.keys()].map(id=>[id,incoming.get(id).length])),queue=[...nodes.keys()].filter(id=>!degree.get(id)),rank=new Map([...nodes.keys()].map(id=>[id,0])),topo=[];
 while(queue.length){const id=queue.shift();topo.push(id);for(const child of outgoing.get(id)){rank.set(child,Math.max(rank.get(child),rank.get(id)+1));degree.set(child,degree.get(child)-1);if(!degree.get(child))queue.push(child)}}
 for(const id of nodes.keys())if(!topo.includes(id)){rank.set(id,Math.max(0,...rank.values())+1);topo.push(id)}
 const ranks=new Map();for(const id of topo){const r=rank.get(id)||0;if(!ranks.has(r))ranks.set(r,[]);ranks.get(r).push(id)}const keys=[...ranks.keys()].sort((a,b)=>a-b);
 for(let pass=0;pass<3;pass++)for(let i=1;i<keys.length;i++){const prev=ranks.get(keys[i-1]),ix=new Map(prev.map((id,j)=>[id,j]));ranks.get(keys[i]).sort((a,b)=>{const avg=id=>{const ps=incoming.get(id).filter(x=>ix.has(x));return ps.length?ps.reduce((s,x)=>s+ix.get(x),0)/ps.length:topo.indexOf(id)};return avg(a)-avg(b)})}
 const boxes=new Map();for(const id of topo){const n=nodes.get(id),lines=wrap(n.label,n.shape==='diamond'?maxW*.52:maxW-fs*2,fs),tw=Math.max(0,...lines.map(x=>measure(x,fs))),w=n.shape==='diamond'?Math.min(maxW,Math.max(94,tw*1.85+fs*2)):Math.min(maxW,Math.max(64,tw+fs*1.8)),h=Math.max(fs*2.55,lines.length*lh+fs*1.05);boxes.set(id,{w,h,lines})}
 const pos=new Map();let y=pad;for(const r of keys){let row=[];const rows=[];let used=0;for(const id of ranks.get(r)){const w=boxes.get(id).w,need=used+(row.length?gx:0)+w;if(row.length&&need>maxW){rows.push(row);row=[];used=0}row.push(id);used+=w+(row.length>1?gx:0)}if(row.length)rows.push(row);
  for(const ids of rows){const rw=ids.reduce((s,id)=>s+boxes.get(id).w,0)+gx*(ids.length-1),rh=Math.max(...ids.map(id=>boxes.get(id).h));let x=Math.max(pad,(W-rw)/2);for(const id of ids){const b=boxes.get(id);pos.set(id,{x,y:y+(rh-b.h)/2,w:b.w,h:b.h});x+=b.w+gx}y+=rh+fs*.85}y+=gy-fs*.85}
 const H=Math.max(90,y-gy+pad),ns='http://www.w3.org/2000/svg',el=(tag,a={})=>{const n=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(a))n.setAttribute(k,String(v));return n};
 const root=el('svg',{xmlns:ns,width:W,height:H,viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Flowchart',class:'diagram-svg flowchart-svg',preserveAspectRatio:'xMidYMin meet'}),defs=el('defs'),marker=el('marker',{id:'bm-flow-arrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6,orient:'auto'});marker.append(el('path',{d:'M0 0 L10 5 L0 10 Z',fill:'#94a3b8'}));defs.append(marker);root.append(defs);
 const route=(sx,sy,tx,ty,from,to)=>{
  const obs=[...pos.entries()].filter(([id])=>id!==from&&id!==to).map(([id,q])=>({l:q.x-7,r:q.x+q.w+7,t:q.y-7,b:q.y+q.h+7}));
  const xs=[sx,tx],ys=[sy,ty];for(const o of obs){xs.push(o.l,o.r);ys.push(o.t,o.b)}
  const uniq=a=>[...new Set(a.map(v=>Math.round(v*100)/100))].sort((a,b)=>a-b),X=uniq(xs),Y=uniq(ys);
  const ix=X.indexOf(Math.round(sx*100)/100),iy=Y.indexOf(Math.round(sy*100)/100),gx=X.indexOf(Math.round(tx*100)/100),gy=Y.indexOf(Math.round(ty*100)/100);
  const key=(x,y)=>x+','+y,queue=[[ix,iy]],prev=new Map([[key(ix,iy),null]]);
  const blocked=(x,y)=>obs.some(o=>x>o.l&&x<o.r&&y>o.t&&y<o.b);
  const clear=(x1,y1,x2,y2)=>Math.abs(y1-y2)<.01?!obs.some(o=>y1>o.t&&y1<o.b&&Math.max(Math.min(x1,x2),o.l)<Math.min(Math.max(x1,x2),o.r)):!obs.some(o=>x1>o.l&&x1<o.r&&Math.max(Math.min(y1,y2),o.t)<Math.min(Math.max(y1,y2),o.b));
  let found=false;
  for(let i=0;i<queue.length&&!found;i++){const [x,y]=queue[i];if(x===gx&&y===gy){found=true;break}for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(nx<0||ny<0||nx>=X.length||ny>=Y.length)continue;const k=key(nx,ny);if(prev.has(k)||blocked(X[nx],Y[ny])||!clear(X[x],Y[y],X[nx],Y[ny]))continue;prev.set(k,key(x,y));queue.push([nx,ny])}}
  if(!found)return null;const pts=[];let k=key(gx,gy);while(k){const [x,y]=k.split(',').map(Number);pts.push([X[x],Y[y]]);k=prev.get(k)}pts.reverse();
  const compact=[];for(const q of pts){if(compact.length>1){const a=compact[compact.length-2],b=compact[compact.length-1];if((a[0]===b[0]&&b[0]===q[0])||(a[1]===b[1]&&b[1]===q[1])){compact[compact.length-1]=q;continue}}compact.push(q)}
  return 'M '+compact.map(q=>q[0]+' '+q[1]).join(' L ');
 };
 for(const e of edges){const a=pos.get(e.a),b=pos.get(e.b);if(!a||!b)continue;const sx=a.x+a.w/2,sy=a.y+a.h,tx=b.x+b.w/2,ty=b.y,mid=sy+Math.max(10,(ty-sy)/2);root.append(el('path',{d:'M '+sx+' '+sy+' V '+mid+' H '+tx+' V '+ty,fill:'none',stroke:'#94a3b8','stroke-width':1.4,'marker-end':'url(#bm-flow-arrow)','stroke-linecap':'round','stroke-linejoin':'round',class:'diagram-edge'}));if(e.label){const t=el('text',{x:tx,y:mid-5,'text-anchor':'middle','font-size':Math.max(7,fs*.82),fill:'#64748b',direction:dir(e.label),'unicode-bidi':'plaintext'});t.textContent=e.label;root.append(t)}}
 for(const id of topo){const n=nodes.get(id),b=boxes.get(id),q=pos.get(id),st=p.styles.get(id)||{};let shape;if(n.shape==='diamond')shape=el('polygon',{points:(q.x+q.w/2)+','+q.y+' '+(q.x+q.w)+','+(q.y+q.h/2)+' '+(q.x+q.w/2)+','+(q.y+q.h)+' '+q.x+','+(q.y+q.h/2)});else shape=el('rect',{x:q.x,y:q.y,width:q.w,height:q.h,rx:n.shape==='round'?q.h/2:Math.max(3,fs*.2)});shape.setAttribute('fill',st.fill||'#f1f5f9');shape.setAttribute('stroke',st.stroke||'#64748b');shape.setAttribute('stroke-width','1.5');root.append(shape);const base=q.y+q.h/2-(b.lines.length-1)*lh/2+fs*.34;b.lines.forEach((line,i)=>{const t=el('text',{x:q.x+q.w/2,y:base+i*lh,'text-anchor':'middle','font-size':fs,fill:st.color||'#1f2937',direction:dir(line),'unicode-bidi':'plaintext'});t.textContent=line;root.append(t)})}
 return{svg:root.outerHTML,width:W,height:H}
}
global.BMDiagramEngine={renderFlowchart,parse,measure};
})(typeof window!=='undefined'?window:this);

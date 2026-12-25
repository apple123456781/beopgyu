/* 해설 펜 · 투명 형광펜 (법규·본초·부인과·침구·상한 공용)
   쓰는 법: index.html의 큰 <script> 앞에 <script src="../ink.js"></script>를 넣고, 해설을 그린 뒤 INK.init(.study 요소, 해설 section) 을 부른다.
   과목 코드에서 쓰는 것: LS, S, V, curStudy, keys(), render(), GH_REPO, GH_BR, SY, hlOf, hlSave, hlPaint.
   필기는 채점·복습 기록(S)과 따로, 문제마다 하나씩 이 기기의 IndexedDB "bokseup-ink"와 비공개 저장소의 ink/<과목>/<문제>.json 에 남는다.
   획 하나 = {u:이름표, at:시각, h:1이면 형광펜, c:색, w:굵기, H:기준 글자 높이, W:그때 해설 너비, r:0 해설|1 질문 답, a:[기준 글자…], f:[[점 순서, 기준 순서, 글자 차이, x, y]…], p:[x,y…](0.1px), g:같이 쓴 글씨 묶음, t:형광펜 아래 글}
   점마다 가까운 글자에 붙여 두어서, 너비가 바뀌어 줄이 달라져도 그 글자를 따라간다. */
(function(){"use strict";
const PEN=[["#1b1b1f","검정"],["#e02d3c","빨강"],["#2563eb","파랑"]],HLP=[["#ffe75c","노랑"],["#d3d7de","회색"],["#ffb3b8","빨강"],["#aed4ff","파랑"],["#b4efb9","초록"]];
const PW=2.2,HW=17,ER=11,SVGN="http://www.w3.org/2000/svg";
const lg=(k,d)=>{try{return localStorage.getItem(k)||d;}catch(e){return d;}},ls=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k)||"";sessionStorage.setItem(k,v);}catch(e){return"";}};
const T={t:ss("bokseup-ink-t"),pc:lg("bokseup-ink-pc",PEN[0][0]),hc:lg("bokseup-ink-hc",HLP[0][0])};
if(!["","p","h","e"].includes(T.t))T.t="";
if(!PEN.some(x=>x[0]===T.pc))T.pc=PEN[0][0];if(!HLP.some(x=>x[0]===T.hc))T.hc=HLP[0][0];
/* 처음부터 펜슬(스타일러스)로만 쓰고 손가락은 화면 넘기기·누르기만 한다. 손가락으로도 쓰고 싶으면 막대의 「손가락 쓰기」를 켠다. */
const FIN="bokseup-ink-finger",finger=()=>lg(FIN,"")==="1";
const css=document.createElement("style");css.textContent=`
.study .hlb{flex-wrap:wrap;width:fit-content}.study .hlb button{min-width:35px}.study .hlb .ig{display:flex;align-items:center;gap:1px}.study .hlb .ig+.ig{margin-left:4px}.study .hlb i.pn{width:20px;height:20px;border-radius:50%}.study .hlb .tx{padding:0 6px;white-space:nowrap}.study .hlb button:disabled{opacity:.4}
.study>section.card,.study .log{position:relative;isolation:isolate}svg.ink{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:2}svg.ink.ih{mix-blend-mode:multiply;opacity:.65;z-index:1}.study .log svg.ink{overflow:hidden}
svg.ink path{fill:none;stroke-linejoin:round;stroke-linecap:round}svg.ink.ih path{stroke-linecap:butt}
.study.inkon section.card,.study.inkon .log{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:crosshair}.study.inkon section.card img{-webkit-user-drag:none}.study.inkon .tb:disabled{pointer-events:none}
.inktoast{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:20;background:#2a2d34;color:#fff;border-radius:999px;padding:9px 16px;font-size:14px;max-width:92vw;text-align:center;pointer-events:none}
@media (max-width:640px){.study>section.card{z-index:1}.study .hlb{padding:2px 6px}.study .hlb button{min-width:32px;height:34px}.study .hlb i{width:22px}.study .hlb i.pn{width:18px;height:18px}.study .hlb .ig span{display:none}.study .hlb .tx{padding:0 6px}}`;document.head.appendChild(css);

/* ---------- 저장 ---------- */
let M={},db=null,bad=false;const sub=()=>LS.split("-")[0],rec=id=>M[id]||(M[id]={s:[],x:[],sha:"",d:0});
const nu=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function mergeR(a,b){const x=[...new Set([...(a.x||[]),...(b.x||[])])],no=new Set(x),m=new Map();for(const s of [...(a.s||[]),...(b.s||[])])if(s&&s.u&&!no.has(s.u)&&!m.has(s.u))m.set(s.u,s);return{s:[...m.values()].sort((p,q)=>p.at-q.at),x};}
const same=(a,b)=>{const k=o=>(o.s||[]).map(s=>s.u).sort().join()+"|"+(o.x||[]).slice().sort().join();return k(a)===k(b);};
const openDb=()=>new Promise((res,rej)=>{const r=indexedDB.open("bokseup-ink",1);r.onupgradeneeded=()=>r.result.createObjectStore("q");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error("blocked"));});
function store(id){const m=rec(id);if(!db){try{localStorage.setItem(LS+"-ink",JSON.stringify(M));}catch(e){fail();}return Promise.resolve();}
  return new Promise(res=>{try{const t=db.transaction("q","readwrite"),o=t.objectStore("q"),k=sub()+"/"+id,g=o.get(k);
    /* 같은 앱이 두 창에 열려 있어도 서로 지우지 않게 합쳐서 넣음 */
    g.onsuccess=()=>{if(g.result){const n=mergeR(m,g.result);m.s=n.s;m.x=n.x;}o.put({s:m.s,x:m.x,sha:m.sha,d:m.d},k);};t.oncomplete=()=>res();t.onabort=t.onerror=()=>{fail();res();};}catch(e){fail();res();}});}
function fail(){if(bad)return;bad=true;toast("필기를 이 기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.",6000);}
async function load(){let had={};try{had=JSON.parse(localStorage.getItem(LS+"-ink")||"{}")||{};}catch(e){}
  try{db=await openDb();db.onversionchange=()=>{db.close();db=null;};const pre=sub()+"/";await new Promise((res,rej)=>{const c=db.transaction("q").objectStore("q").openCursor(IDBKeyRange.bound(pre,pre+"\uffff"));c.onsuccess=()=>{const r=c.result;if(!r)return res();const id=r.key.slice(pre.length),v=r.value;M[id]=Object.assign({sha:v.sha||"",d:v.d||0},mergeR(M[id]||{},v));r.continue();};c.onerror=()=>rej(c.error);});
    for(const id in had){M[id]=Object.assign(rec(id),mergeR(rec(id),had[id]),{d:1});await store(id);}if(Object.keys(had).length)localStorage.removeItem(LS+"-ink");}
  catch(e){db=null;for(const id in had)M[id]=Object.assign({sha:"",d:1},mergeR(M[id]||{},had[id]));}
  paintAll();uiAll();if(V.v==="review"&&INK.ids().length)render();sync();}
let syT=0;function save(id){rec(id).d=1;store(id);clearTimeout(syT);syT=setTimeout(sync,15000);}

/* ---------- 비공개 저장소와 맞추기 (문제마다 파일 하나) ---------- */
let syB=false;const api=(p,o)=>fetch("https://api.github.com/repos/"+GH_REPO+"/contents/ink/"+sub()+p,Object.assign({cache:"no-store",signal:window.AIW?AIW.tmo(45000):undefined},o,{headers:Object.assign({Authorization:"Bearer "+keys().gh,Accept:"application/vnd.github+json"},(o||{}).headers)}));
const b64=o=>{const u=new TextEncoder().encode(JSON.stringify(o));let b="";for(let i=0;i<u.length;i+=0x8000)b+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(b);};
async function sync(){if(syB||!keys().gh||D)return;syB=true;clearTimeout(syT);let again=0;try{
    for(let i=0;i<20&&SY.busy;i++)await new Promise(r=>setTimeout(r,500));
    const r=await api("?ref="+GH_BR+"&t="+Date.now());if(!r.ok&&r.status!==404)return;const L={};if(r.ok)for(const f of await r.json()){const m=/^(\d+)\.json$/.exec(f.name);if(m)L[m[1]]=f.sha;}
    for(const id in L){const m=M[id];if(m&&m.sha===L[id])continue;const g=await api("/"+id+".json?ref="+GH_BR+"&t="+Date.now(),{headers:{Accept:"application/vnd.github.raw+json"}});if(!g.ok)continue;let j;try{j=await g.json();}catch(e){continue;}
      const l=rec(id),n=mergeR(l,j),ch=!same(n,l);l.s=n.s;l.x=n.x;l.sha=L[id];l.d=same(n,j)?0:1;await store(id);if(ch&&cur&&String(cur.id)===id){paintAll();uiAll();}}
    for(const id in M){const m=M[id];if(!m.d||(!m.s.length&&!m.x.length))continue;if(SY.busy){again=1;break;}const body={s:m.s,x:m.x},b={message:"ink",branch:GH_BR,content:b64(body)};if(L[id])b.sha=L[id];
      const p=await api("/"+id+".json",{method:"PUT",body:JSON.stringify(b)});if(!p.ok){again=1;if(p.status===409||p.status===422)continue;break;}m.sha=(await p.json()).content.sha;if(same(body,m))m.d=0;else again=1;await store(id);}
  }catch(e){again=1;}finally{syB=false;if(again){clearTimeout(syT);syT=setTimeout(sync,20000);}}}

/* ---------- 글자 자리 찾기 ---------- */
const NO="button:not(.tb),textarea,select,svg,.hlb,.chip,.tags,.qhead,.nav,.faq";
const ZN=[[".msg","m"],[".opts>li","o"],[".tbox","t"],[".stem","s"],[".qbox","b"],[".dzh","h"],[".dzr","r"],[".dzu","u"],[".src","c"],[".key","k"],[".extra","x"],[".focus","f"],["#memolist","e"]];
const zoneOf=(el,root)=>{for(const[s,z]of ZN){const x=el.closest(s);if(x&&root.contains(x))return z==="o"||z==="m"||z==="t"?z+[...root.querySelectorAll(s)].indexOf(x):z;}return"";};
let BL=new WeakMap(),BX=new WeakMap();const stale=()=>{BL=new WeakMap();BX=new WeakMap();};
/* 접힌 글까지 모두 문단별로 모음(접혀 있으면 자리는 없고 순서만 셈) */
function blocks(root){let o=BL.get(root);if(o)return o;o=[];const w=document.createTreeWalker(root,4);let x,c=null;while((x=w.nextNode())){const p=x.parentElement;if(p.closest(NO))continue;let b=p;while(b!==root&&getComputedStyle(b).display.startsWith("inline"))b=b.parentElement;if(!c||c.b!==b){c={b,ns:[],s:""};o.push(c);}c.ns.push([x,c.s.length]);c.s+=x.data;}
  o=o.filter(b=>b.s.trim());for(const b of o)b.z=zoneOf(b.b,root);BL.set(root,o);return o;}
/* 질문 답 칸은 안에서 넘어가므로 덮는 그림의 높이를 글 전체 높이로 맞춤 */
function fit(root){const v=svgs(root);if(cur&&root!==cur.sec){for(const s of v)s.style.height="0";const h=root.scrollHeight;for(const s of v)s.style.height=h+"px";}return v;}
const org=root=>{const s=root.querySelector(":scope>svg.ink");return(s||root).getBoundingClientRect();};
const rg=document.createRange();
function chBox(b,i,o){for(const[n,at]of b.ns)if(i>=at&&i<at+n.data.length){rg.setStart(n,i-at);rg.setEnd(n,i-at+1);const r=rg.getClientRects()[0];return r&&r.width&&r.height?[r.left-o.left,r.top-o.top,r.right-o.left,r.bottom-o.top]:null;}return null;}
function boxes(root){let v=BX.get(root);if(v)return v;const o=org(root),cs=[],im=[];blocks(root).forEach((b,bi)=>{if(!b.b.getClientRects().length)return;for(const[n,at]of b.ns)for(let i=0;i<n.data.length;i++){if(!n.data[i].trim())continue;rg.setStart(n,i);rg.setEnd(n,i+1);const r=rg.getClientRects()[0];if(r&&r.width)cs.push([r.left-o.left,r.top-o.top,r.right-o.left,r.bottom-o.top,bi,at+i]);}});
  for(const e of root.querySelectorAll("img[data-qimg]")){const r=e.getBoundingClientRect();if(r.width>20&&r.height>20)im.push([r.left-o.left,r.top-o.top,r.right-o.left,r.bottom-o.top,e.dataset.qimg]);}v={cs,im};BX.set(root,v);return v;}
const offX=(b,x)=>x<b[0]?b[0]-x:x>b[2]?x-b[2]:0,offY=(b,y)=>y<b[1]?(b[1]-y)*1.4:y>b[3]?y-b[3]:0;
function near(cs,x,y){let m=null,d=1e9;for(const b of cs){const k=offY(b,y)*4+offX(b,x);if(k<d){d=k;m=b;}}return m;}
const count=(bl,t,stop,at)=>{let k=0;for(const b of bl){let q=b.s.indexOf(t);while(q>=0){if(b===stop&&q>=at)return k;k++;q=b.s.indexOf(t,q+1);}if(b===stop)return k;}return k;};
/* 글자 하나를 앞뒤 12글자와 "같은 자리에서 몇 번째"로 기억 */
function ancOf(root,c){const bl=blocks(root),b=bl[c[4]],i=c[5],a=Math.max(0,i-12),t=b.s.slice(a,i+13);return{z:b.z,t,o:i-a,k:count(bl.filter(x=>x.z===b.z),t,b,a)};}
function ancFind(root,a){const all=blocks(root),zs=all.filter(b=>b.z===a.z),hits=(bl,t)=>{const r=[];for(const b of bl){let q=b.s.indexOf(t);while(q>=0){r.push([b,q]);q=b.s.indexOf(t,q+1);}}return r;};
  let h=hits(zs,a.t);if(h.length){const g=h[Math.min(a.k,h.length-1)];return[g[0],g[1]+a.o];}
  /* 글이 조금 고쳐졌으면 더 짧은 앞뒤 글로, 하나뿐일 때만 */
  const c=Math.max(0,a.o-5),sh=a.t.slice(c,a.o+6);for(const[bl,t,o]of[[all,a.t,a.o],[zs,sh,a.o-c]]){h=t.trim().length>5?hits(bl,t):[];if(h.length===1)return[h[0][0],h[0][1]+o];}return null;}

/* ---------- 획 → 화면 ---------- */
const RD=new Map();/* 지금 보이는 획의 점들: u → [선 조각…] */
function place(root,s,o){const im=s.a[0]&&s.a[0].i;
  if(im){const e=root.querySelector(`img[data-qimg="${im}"]`),r=e&&e.getBoundingClientRect();if(!r||r.width<20)return null;return{k:r.width/s.H,seg:[all(s,[r.left-o.left,r.top-o.top],r.width/s.H)]};}
  if(!s.a.length)return{k:1,seg:[all(s,[0,0],1)]};
  const A=s.a.map(a=>ancFind(root,a));const f=s.f.map(r=>{const a=A[r[1]];const b=a&&chBox(a[0],a[1]+r[2],o);return b||null;});if(!f.some(Boolean))return null;
  const seg=[],fs=s.f;let sg=null,pd=null,kk=1;for(let j=0;j<fs.length;j++){const b=f[j];if(!b){sg=null;pd=null;continue;}let k=(b[3]-b[1])/s.H;if(Math.abs(k-1)<.03)k=1;kk=k;const dx=b[0]-fs[j][3]/10*k,dy=b[1]-fs[j][4]/10*k,e=j+1<fs.length?fs[j+1][0]:s.p.length/2;
    if(!sg||Math.abs(dx-pd[0])>s.H*.5||Math.abs(dy-pd[1])>s.H*.5){sg=[];seg.push(sg);}pd=[dx,dy];for(let i=fs[j][0];i<e;i++)sg.push([dx+s.p[i*2]/10*k,dy+s.p[i*2+1]/10*k]);}
  return{k:kk,seg};}
const all=(s,b,k)=>{const r=[];for(let i=0;i<s.p.length;i+=2)r.push([b[0]+s.p[i]/10*k,b[1]+s.p[i+1]/10*k]);return r;};
const n1=x=>Math.round(x*10)/10;
function dOf(seg,h){let d="";for(const p of seg){const n=p.length;if(!n)continue;if(n===1){d+=h?`M${n1(p[0][0]-3)} ${n1(p[0][1])}h6`:`M${n1(p[0][0])} ${n1(p[0][1])}h.1`;continue;}d+=`M${n1(p[0][0])} ${n1(p[0][1])}`;for(let i=1;i<n-1;i++)d+=`Q${n1(p[i][0])} ${n1(p[i][1])} ${n1((p[i][0]+p[i+1][0])/2)} ${n1((p[i][1]+p[i+1][1])/2)}`;d+=`L${n1(p[n-1][0])} ${n1(p[n-1][1])}`;}return d;}
/* 형광펜은 사파리에서 겹쳐 칠하기(multiply)가 안 먹어도 글자가 가려지지 않게 65%로 비치게 칠한다. 흰 바탕에서 막대의 색과 같아 보이게 진하게 바꿔 둔 색 */
const HI=c=>"#"+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round((parseInt(c.slice(i,i+2),16)-255*.35)/.65))).toString(16).padStart(2,"0")).join("");
function svgs(root){let h=root.querySelector(":scope>svg.ih"),p=root.querySelector(":scope>svg.ip");if(!h){h=document.createElementNS(SVGN,"svg");h.setAttribute("class","ink ih");root.appendChild(h);}if(!p){p=document.createElementNS(SVGN,"svg");p.setAttribute("class","ink ip");root.appendChild(p);}for(const s of[h,p])s.setAttribute("aria-hidden","true");return[h,p];}
function mkPath(root,h,c,w,u){const e=document.createElementNS(SVGN,"path");e.setAttribute("stroke",h?HI(c):c);e.setAttribute("stroke-width",w);if(u)e.dataset.u=u;svgs(root)[h?0:1].appendChild(e);return e;}
const clip=(b,s)=>{for(const g of s)for(const p of g){b[0]=Math.min(b[0],p[0]);b[1]=Math.max(b[1],p[0]);}return b;};
function draw(root,list){const o=org(root),W=o.width,G={},P=[];for(const s of list){const r=place(root,s,o);if(!r)continue;P.push([s,r]);if(s.g&&s.W&&Math.abs(s.W-W)>2)clip(G[s.g]=G[s.g]||[1e9,-1e9],r.seg);}
  for(const[s,r]of P){const b=G[s.g];if(b&&s.g){const mv=b[1]>W-4?Math.max(4-b[0],W-4-b[1]):b[0]<4?4-b[0]:0;if(mv)for(const g of r.seg)for(const p of g)p[0]+=mv;}RD.set(s.u,{root,seg:r.seg,w:s.w*r.k,h:s.h});mkPath(root,s.h,s.c,n1(s.w*r.k),s.u).setAttribute("d",dOf(r.seg,s.h));}}
let cur=null,obs=null,ro=null,raf=0;
const roots=()=>cur&&cur.st.isConnected?[cur.sec,cur.st.querySelector(".log")].filter(Boolean):[];
const listOf=r=>cur&&M[cur.id]?M[cur.id].s.filter(s=>(s.r||0)===(r===cur.sec?0:1)):[];
function paintAll(){if(!cur)return;if(D){cur.late=1;return;}RD.clear();for(const r of roots()){const l=listOf(r);if(!l.length&&!r.querySelector(":scope>svg.ink"))continue;for(const s of fit(r))s.textContent="";draw(r,l);}if(obs)obs.takeRecords();}
const soon=()=>{stale();if(!raf)raf=requestAnimationFrame(()=>{raf=0;paintAll();});};
const mine=r=>{const t=r.target;if(t.closest&&t.closest("svg.ink"))return true;const n=[...r.addedNodes,...r.removedNodes];return r.type==="childList"&&n.length>0&&n.every(x=>x.classList&&x.classList.contains("ink"));};

/* ---------- 획 만들기 ---------- */
function resample(p,st){const o=[p[0]];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/st));for(let j=1;j<=n;j++)o.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);}return o;}
let lastG=null;
function build(d){let p=d.p;const root=d.root,{cs,im}=boxes(root),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),mx=(x0+x1)/2,my=(y0+y1)/2,R=v=>Math.round(v*10);
  const s={u:nu(),at:Date.now(),h:d.h?1:0,c:d.c,w:d.h?HW:PW,H:20,W:Math.round(org(root).width),r:root===cur.sec?0:1,a:[],f:[[0,0,0,0,0]],p:[]},flat=(b,q)=>{for(const v of q)s.p.push(R(v[0]-b[0]),R(v[1]-b[1]));return s;};
  const pic=im.find(b=>mx>=b[0]&&mx<=b[2]&&my>=b[1]&&my<=b[3]);if(pic){s.a=[{i:pic[4]}];s.H=pic[2]-pic[0];return flat(pic,p);}
  if(!cs.length)return flat([0,0],p);
  let c0=near(cs,mx,my);const H=c0[3]-c0[1];s.H=n1(H);
  const band=y1-y0<H*.8,cand=band?cs.filter(b=>Math.abs(b[1]-c0[1])<H*.4):cs,q=d.h||(band&&x1-x0>H*2.5)?resample(p,6):p;
  const nr=q.map(v=>near(cand,v[0],v[1])),hit=nr.filter((b,i)=>offX(b,q[i][0])<H*1.5&&offY(b,q[i][1])<H*.6).length/q.length;
  if((d.h&&hit>=.5)||(!d.h&&band&&x1-x0>H*2.5&&hit>=.6)){const by=new Map(),b0=nr[0];s.f=[];let pv=null;nr.forEach((b,i)=>{if(b===pv)return;pv=b;if(!by.has(b[4])){by.set(b[4],[s.a.length,b[5]]);s.a.push(ancOf(root,b));}const[ai,o0]=by.get(b[4]);s.f.push([i,ai,b[5]-o0,R(b[0]-b0[0]),R(b[1]-b0[1])]);});flat(b0,q);
    if(d.h){const L=[];let bi=-1;for(const b of cs){const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;if(!q.some(v=>Math.abs(v[0]-cx)<=4.5&&Math.abs(v[1]-cy)<=H*.55))continue;const bs=blocks(root)[b[4]].s;if(b[4]===bi&&!bs.slice(L[L.length-1][1],b[5]).trim())L[L.length-1][1]=b[5]+1;else{L.push([b[5],b[5]+1,bs]);bi=b[4];}}const t=L.map(v=>v[2].slice(v[0],v[1]).trim()).filter(Boolean).join(" / ").slice(0,300);if(t.length>1)s.t=t;}
    lastG=null;return s;}
  /* 이어서 쓴 글씨는 첫 획과 같은 글자에 붙여 흩어지지 않게 함 */
  const g=lastG;if(!d.h&&g&&g.root===root&&s.at-g.at<2500&&x0<g.b[1]+45&&x1>g.b[0]-45&&y0<g.b[3]+30&&y1>g.b[2]-30){const b=g.c;s.a=g.a;s.g=g.g;s.H=g.H;g.at=s.at;g.b=[Math.min(g.b[0],x0),Math.max(g.b[1],x1),Math.min(g.b[2],y0),Math.max(g.b[3],y1)];return flat(b,p);}
  s.a=[ancOf(root,c0)];s.g=s.u;if(!d.h)lastG={root,at:s.at,b:[x0,x1,y0,y1],c:c0,a:s.a,g:s.g,H:s.H};return flat(c0,p);}

/* ---------- 쓰기 · 지우기 · 되돌리기 ---------- */
let D=null,last=0,U=[];
function toast(t,ms){let e=document.querySelector(".inktoast");if(!e){e=document.createElement("div");e.className="inktoast";e.setAttribute("role","status");document.body.appendChild(e);}e.textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>e.remove(),ms||2600);}
function rmv(id,us){const m=rec(id),set=new Set(us),out=m.s.filter(s=>set.has(s.u));m.s=m.s.filter(s=>!set.has(s.u));m.x.push(...out.map(s=>s.u));for(const u of us){RD.delete(u);const e=document.querySelector(`svg.ink path[data-u="${u}"]`);if(e)e.remove();}return out;}
const segD=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a[0]+t*dx-x,a[1]+t*dy-y);};
function rub(x,y,cx,cy){const hit=[];for(const[u,r]of RD){if(r.root!==D.root)continue;const lim=ER+(r.h?r.w/2-5:0);if(r.seg.some(g=>g.length===1?Math.hypot(g[0][0]-x,g[0][1]-y)<lim:g.some((p,i)=>i&&segD(g[i-1],p,x,y)<lim)))hit.push(u);}
  if(hit.length)D.out.push(...rmv(cur.id,hit));const e=document.elementFromPoint(cx,cy),m=e&&e.closest&&e.closest("mark.hlm");if(m&&D.root.contains(m))D.mk.add(m.dataset.h);}
function rubTo(x,y,cx,cy){const a=D.p&&D.p[0]||[x,y],L=Math.hypot(x-a[0],y-a[1]),n=Math.max(1,Math.ceil(L/6));for(let i=1;i<=n;i++){const k=i/n-1;rub(x+(x-a[0])*k,y+(y-a[1])*k,cx+(x-a[0])*k,cy+(y-a[1])*k);}D.p=[[x,y]];}
function undo(){const id=cur.id;let i=U.length-1;while(i>=0&&U[i].id!==id)i--;const m=rec(id);
  if(i>=0){const a=U.splice(i,1)[0];if(a.add)rmv(id,[a.add]);if(a.del)for(const s of a.del){const c=Object.assign({},s,{u:nu()});for(const b of U)if(b.add===s.u)b.add=c.u;m.s.push(c);}m.s.sort((p,q)=>p.at-q.at);if(a.hl){hlSave(id,a.hl);hlPaint();}if(a.add||a.del&&a.del.length)save(id);}
  else if(m.s.length){rmv(id,[m.s[m.s.length-1].u]);save(id);}
  lastG=null;soon();uiAll();}
function finish(keep){const d=D;if(!d)return;D=null;last=Date.now();cancelAnimationFrame(d.raf);if(d.path)d.path.remove();const id=cur&&cur.id;
  if(!cur||String(id)!==d.id||!d.root.isConnected)return;
  if(d.er){let hl=null;if(!d.out.length&&d.mk.size){hl=hlOf(id).slice();hlSave(id,hl.filter(h=>!d.mk.has(String(h.at))));hlPaint();}if(d.out.length)save(id);if(d.out.length||hl)U.push({id,del:d.out,hl});}
  else if(keep&&(!d.h||d.len>4)){const s=build(d);rec(id).s.push(s);U.push({id,add:s.u});draw(d.root,[s]);save(id);}
  if(U.length>200)U.shift();if(cur.late){cur.late=0;soon();}if(obs)obs.takeRecords();uiAll();}
const pt=e=>{const o=org(D.root);return[e.clientX-o.left,e.clientY-o.top];};
const live=()=>{if(D&&!D.raf)D.raf=requestAnimationFrame(()=>{if(!D)return;D.raf=0;if(D.path)D.path.setAttribute("d",dOf([D.p],D.h));});};
const skip=t=>!t.closest||t.closest("button:not(:disabled),summary,textarea,a,input,select,.hlb,audio");
const rootAt=t=>roots().find(r=>r.contains(t)&&(r===cur.sec||r.querySelector(".msg")));
function down(e){if(!T.t||!cur||skip(e.target))return;const root=rootAt(e.target);if(!root)return;const tch=e.pointerType==="touch";
  if(D){if(tch&&D.tch&&e.pointerId!==D.pid){const quick=Date.now()-D.t0<250||D.len<14;finish(!quick);two=true;}return;}
  if(tch&&(!finger()||two))return;if(e.pointerType==="mouse"&&e.button)return;
  if(!tch)e.preventDefault();const sl=getSelection();if(sl&&!sl.isCollapsed)sl.removeAllRanges();fit(root);const er=T.t==="e"||(e.pointerType==="pen"&&!!(e.buttons&34));D={id:String(cur.id),pid:e.pointerId,root,tch,t0:Date.now(),len:0,h:T.t==="h",er,c:T.t==="h"?T.hc:T.pc,raf:0};try{cur.st.setPointerCapture(e.pointerId);}catch(x){}
  const p=pt(e);if(er){D.out=[];D.mk=new Set();D.p=null;rubTo(p[0],p[1],e.clientX,e.clientY);return;}D.p=[p];D.path=mkPath(root,D.h,D.c,D.h?HW:PW);live();}
function move(e){if(!D||e.pointerId!==D.pid)return;last=Date.now();if(D.er){const p=pt(e);D.len+=1;rubTo(p[0],p[1],e.clientX,e.clientY);return;}
  const es=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const x of es.length?es:[e]){const p=pt(x),q=D.p[D.p.length-1],L=Math.hypot(p[0]-q[0],p[1]-q[1]);if(L<1.2)continue;D.p.push(p);D.len+=L;}live();}
const up=e=>{if(D&&e.pointerId===D.pid)finish(true);};
/* 펜을 켰을 때만: 펜(또는 손가락 쓰기)으로 긋는 동안 화면이 같이 움직이지 않게 막고, 손가락 쓰기에서는 두 손가락으로 넘긴다 */
let two=false,ty=0;const avg=e=>{let s=0;for(const t of e.touches)s+=t.clientY;return s/e.touches.length;};
/* 펜슬이면 넘김·글자 쓰기(Scribble)·돋보기를 막고, 펜슬로 쓰는 중이거나 막 뗀 뒤에 닿은 손바닥은 무시한다 */
const sty=e=>[...e.changedTouches].some(t=>t.touchType==="stylus");
function tst(e){if(!T.t||!cur)return;const gap=Date.now()-last,pen=sty(e);if(two){ty=avg(e);e.preventDefault();return;}
  if(!pen&&!finger()&&!D&&gap<300&&!e.target.closest(".hlb")){e.preventDefault();return;}if(skip(e.target)&&!D)return;
  if(D||pen||gap<500){e.preventDefault();return;}if(finger()&&rootAt(e.target)){e.preventDefault();if(e.touches.length>1){two=true;ty=avg(e);}}}
function tmv(e){if(!T.t||!cur)return;if(two){e.preventDefault();if(e.touches.length>1){const y=avg(e);scrollBy({top:ty-y,behavior:"instant"});ty=y;}return;}if(D||(sty(e)&&!skip(e.target)))e.preventDefault();}
function ten(e){if(two){if(!e.touches.length)two=false;else ty=avg(e);}}

/* ---------- 도구 막대 ---------- */
const barHTML=()=>`<div class="ig" role="group" aria-label="펜">${PEN.map(([c,n])=>`<button type="button" data-ip="${c}" aria-label="${n} 펜"><i class="pn" style="background:${c}"></i></button>`).join("")}</div><div class="ig" role="group" aria-label="형광펜"><span>형광펜</span>${HLP.map(([c,n])=>`<button type="button" data-ih="${c}" aria-label="${n} 형광펜"><i style="background:${c}"></i></button>`).join("")}</div><div class="ig"><button type="button" class="tx" data-ie>지우개</button><button type="button" class="tx" data-iu>되돌리기</button><button type="button" class="tx" data-if></button></div>`;
function uiAll(){if(!cur||!cur.st.isConnected)return;const b=cur.bar,q=(s,f)=>b.querySelectorAll(s).forEach(x=>x.setAttribute("aria-pressed",f(x)));cur.st.classList.toggle("inkon",!!T.t);q("[data-ip]",x=>T.t==="p"&&x.dataset.ip===T.pc);q("[data-ih]",x=>T.t==="h"&&x.dataset.ih===T.hc);q("[data-ie]",()=>T.t==="e");q("[data-if]",x=>{const t="손가락 쓰기 "+(finger()?"켜짐":"꺼짐");if(x.textContent!==t)x.textContent=t;return finger();});b.querySelector("[data-iu]").disabled=!U.some(a=>a.id===cur.id)&&!(M[cur.id]&&M[cur.id].s.length);}
function tap(e){const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.ip){T.t=T.t==="p"&&T.pc===d.ip?"":"p";T.pc=d.ip;ls("bokseup-ink-pc",d.ip);}else if(d.ih){T.t=T.t==="h"&&T.hc===d.ih?"":"h";T.hc=d.ih;ls("bokseup-ink-hc",d.ih);}else if("ie"in d)T.t=T.t==="e"?"":"e";
  else if("iu"in d){undo();return;}else if("if"in d){const f=!finger();ls(FIN,f?"1":"");toast(f?"손가락으로도 써져요. 넘길 때는 두 손가락":"펜슬로만 써지고, 손가락은 화면을 넘겨요");}
  ss("bokseup-ink-t",T.t);lastG=null;uiAll();}
function init(st,sec){if(obs)obs.disconnect();if(ro)ro.disconnect();if(D){cancelAnimationFrame(D.raf);D=null;}two=false;lastG=null;stale();RD.clear();
  const bar=document.createElement("div");bar.className="hlb";bar.innerHTML=barHTML();bar.onclick=tap;sec.prepend(bar);cur={id:curStudy.id,st,sec,bar,late:0};
  st.addEventListener("pointerdown",down);st.addEventListener("pointermove",move);st.addEventListener("pointerup",up);st.addEventListener("pointercancel",up);
  st.addEventListener("touchstart",tst,{passive:false});st.addEventListener("touchmove",tmv,{passive:false});st.addEventListener("touchend",ten);st.addEventListener("touchcancel",ten);
  for(const t of["contextmenu","selectstart","dragstart"])st.addEventListener(t,e=>{const x=e.target.nodeType===3?e.target.parentElement:e.target;if(T.t&&!skip(x)&&rootAt(x))e.preventDefault();});
  st.addEventListener("scroll",e=>{if(e.target!==st&&!e.target.classList.contains("log"))soon();},{capture:true,passive:true});
  obs=new MutationObserver(rs=>{if(!rs.every(mine))soon();});ro=new ResizeObserver(soon);for(const r of roots()){obs.observe(r,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["open","hidden"]});ro.observe(r);}
  paintAll();uiAll();}

const INK=window.INK={init,sync,mine,
  off(){if(obs)obs.disconnect();if(ro)ro.disconnect();cur=null;D=null;},
  drawing:()=>!!D,
  busy:()=>!!D||Date.now()-last<20000,
  ids:()=>Object.keys(M).filter(id=>M[id].s.length).map(Number),
  tx:id=>{const o=[];for(const s of(M[id]?M[id].s:[]))if(s.h&&s.t&&!o.some(x=>x.t===s.t))o.push({t:s.t,c:s.c});return o;},
  wipe(){U=[];for(const id in M)if(M[id].s.length){rmv(id,M[id].s.map(s=>s.u));save(id);}}};
addEventListener("load",()=>{load();document.addEventListener("visibilitychange",()=>sync());setInterval(()=>{if(document.visibilityState==="visible")sync();},120000);});
})();

/* 예방 「외울 것」. 채점한 블록에서 틀림 · △ · ○×를 거꾸로 친 것 · 형광펜 그은 것 · 물어본 것을 모아 의텐 쪽 순서 한 목록으로 보여 줌.
   새로 지어내는 글 없음: 문제 글(QT) · 의텐 글(e.et) · 의지 정리(e.m) · 채점 때 이미 만들어 둔 선지 설명(log.x)을 그대로 씀.
   기록(S)은 안 건드림. index.html에서는 이 파일을 부르고 boot() 앞에서 YMZ.init(), boot 안에서 YMZ.back()만 부름 */
"use strict";
const YMZ=(()=>{
const KD=[["전체",()=>true,""],["틀림",x=>!x.ok,"x"],["△ 헷갈림",x=>x.T,"c"],["○× 거꾸로",x=>x.R,"c"],["형광펜",x=>x.H,"k"],["물어봄",x=>x.A,"k"],["헷갈린 짝",x=>x.ps.length>0,"k"]];
let fl=0,hd=false,sh=new Set(),op=new Set(),cur=null,tm=0;
/* 107번은 "별 것 아닌"이라는 말 때문에 '아닌 것 고르기'로 잘못 적혀 있던 문제(실은 맞는 것 고르기) */
const fx=()=>{const q=QT&&QT[107];if(q&&q.neg&&/의심되는 약물은/.test(q.s))q.neg=0;};
const biOf=n=>D.blocks.findIndex(b=>b.qs.includes(n));
/* 볼 기록 하나: 그 회독의 기록. 기록 기능이 생기기 전에 푼 1번 블록은 남아 있는 답으로 */
const at=(n,bi,r)=>{const l=lastLog(n,r);if(l)return l;return S.done[bi]&&S.ans[n]&&(!r||r===1)&&!((S.log||{})[n]||[]).length?{r:0,a:S.ans[n],ok:S.ans[n]===D.ans[n]?1:0,m:{}}:null;};
function item(n,bi,r){const l=at(n,bi,r);if(!l)return null;const a=D.ans[n],q=qtOk(n),P=new Map(),add=(k,t,c)=>P.set(k,(P.get(k)||[]).concat([[t,c]])),x={n,bi,l,a,q,e:QE(n),P,ok:!!l.ok,T:false,R:false};
  if(!l.ok&&l.a)add(l.a,"내가 고른 답","");
  for(const k0 in l.m||{}){const k=+k0,v=l.m[k0];if(v==="T"){x.T=true;add(k,k===a?"정답인데 헷갈림":"헷갈린 선지","c");}else if(q&&!(l.ok&&k===a)){const good=q.neg?k!==a:k===a;if((v==="O")!==good){x.R=true;if(!(k===l.a&&!l.ok))add(k,(v==="O"?"○":"×")+"로 잘못 표시","c");}}}
  x.H=((S.hl||{})[n]||[]).length>0;x.ps=PL().map((p,i)=>i).filter(i=>PL()[i].i.includes(n));x.A=((S.chat||{})["q"+n]||[]).length>0;return!x.ok||x.T||x.R||x.H||x.A?x:null;}
function cards(bs){fx();const by=new Map();for(const[bi,r]of bs)for(const n of D.blocks[bi].qs){const x=item(n,bi,r);if(!x)continue;const h=x.e&&/^([^\[\]:*]{2,40}?)\s*\((의지 p\.[^)]*)\)/.exec(x.e.m[0]||""),k=h?h[1]:"q"+n;
    if(!by.has(k))by.set(k,{k,t:h?h[1]:D.blocks[bi].title,w:h?h[2]:"",qs:[]});by.get(k).qs.push(x);}
  const pg=x=>{const t=x.e&&x.e.et;return t&&t.p.length?t.p[0]:900;};return[...by.values()].map(o=>{o.qs.sort((x,y)=>pg(x)-pg(y)||x.n-y.n);o.p=Math.min(...o.qs.map(pg));return o;}).sort((x,y)=>x.p-y.p||x.qs[0].n-y.qs[0].n);}
const hz=(k,h)=>`<span class="yhz${sh.has(k)?" s":""}" data-yhz="${k}">${h}</span>`;
/* 헷갈린 짝 나란히: 자료는 ../memo-pairs.js. 세 칸까지는 옆으로, 더 많으면 줄로 세움 */
const PL=()=>(typeof MZPAIRS!=="undefined"&&MZPAIRS.yeb)||[],pf=s=>esc(s).replace(/\[\[(.*?)\]\]/g,"<em>$1</em>");
function ptab(i){const p=PL()[i],c=(a,j,s)=>`<td>${s==="–"?"–":hz("P"+i+"-"+a+"-"+j,pf(s))}</td>`,n=p.h.length,v=n>3||(n===3&&p.r.length<3);
  return`<div class="ypt"><b class="yw">나란히 보기: ${esc(p.t)}</b> <small>${esc(p.p)}</small></div><table class="ypx${v?" v":""}">${v?`<tr><th class="k"></th>${p.r.map(r=>`<th>${esc(r[0])}</th>`).join("")}</tr>${p.h.map((h,j)=>`<tr><th class="k">${esc(h)}</th>${p.r.map((r,a)=>c(a,j,r[j+1])).join("")}</tr>`).join("")}`:`<tr><th class="k"></th>${p.h.map(h=>`<th>${esc(h)}</th>`).join("")}</tr>${p.r.map((r,a)=>`<tr><th class="k">${esc(r[0])}</th>${p.h.map((_,j)=>c(a,j,r[j+1])).join("")}</tr>`).join("")}`}</table>${p.n?`<p class="mut" style="font-size:13.5px;margin:5px 2px 0">${esc(p.n)}</p>`:""}`;}
function one(x,multi){const{n,q,e,a,P}=x,own=e?e.m.filter(m=>m.startsWith("["+n+"]")).map(m=>m.replace(/^\[\d+\]\s*/,"").replace(/\s*\(의지 해설\)\s*$/,"")):[],t=e&&e.et,lx=x.l.x||{};
  const tg=k=>(P.get(k)||[]).map(z=>`<span class="ytg ${z[1]}">${z[0]}</span>`).join("");
  const why=(own.length?own.map(m=>`<div>${md(m)}</div>`).join(""):"")+(t&&t.w?`<div><b class="yw">의텐</b> ${esc(t.w)}</div>`:"")+(!own.length&&!(t&&t.w)&&e&&e.c?`<div>${esc(e.c)}</div>`:"")+(e&&e.t?`<div>${md(e.t)}</div>`:"");
  const row=k=>`<div class="yo${k===a?" on":""}"><div>${k===a?'<span class="ytg a">정답</span>':""}${tg(k)}<b>${NUM[k-1]} ${esc(q.o[k-1])}</b></div>${k===a?hz("a"+n,`<div class="yx">${why}</div>`):lx[k]?`<div class="yx">${md(lx[k])}</div>`:""}${k!==a&&e&&e.k[k-1]?`<div class="yk">${esc(e.k[k-1])}</div>`:""}</div>`;
  const show=q?[a,...[...P.keys()].filter(k=>k!==a)]:[],id="o"+n,rest=q?[1,2,3,4,5].filter(k=>!show.includes(k)):[];
  return`<div class="yq"${multi?' data-m="1"':""}><div class="yn"><button type="button" class="ghost" data-yg="${n}"${x.l.r?"":" disabled"}>의지 ${n}번${x.l.r?" ›":""}</button>${!x.ok?'<span class="ytg">틀림</span>':""}${x.T?'<span class="ytg c">△ 헷갈림</span>':""}${x.R?'<span class="ytg c">○× 거꾸로</span>':""}${x.H?'<span class="ytg k">형광펜</span>':""}${x.A?'<span class="ytg k">물어봄</span>':""}</div>
  ${q?`<p class="ys">${esc(q.s)}${q.neg?' <span class="ytg c">아닌 것 고르기</span>':""}</p>${q.t?`<div class="yt"><table>${q.t.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>`:""}${show.map(row).join("")}`:`<div class="yo on"><div><span class="ytg a">정답</span><b>${NUM[a-1]} ${e?esc(e.c):""}</b></div>${hz("a"+n,`<div class="yx">${why}</div>`)}<div class="yk">이 문제는 그림 문제라 글로 옮긴 선지가 없어요.</div></div>`}
  ${x.H?`<div class="yh"><span class="ytg k">형광펜</span> ${((S.hl||{})[n]||[]).map(h=>esc(h.t)).join(" / ").slice(0,220)}</div>`:""}${rest.length?`<details data-yop="${id}"${op.has(id)?" open":""}><summary>나머지 선지 ${rest.length}개 보기</summary>${rest.map(row).join("")}</details>`:""}</div>`;}
function card(o){const ps=[...new Set(o.qs.flatMap(x=>x.e&&x.e.et?x.e.et.p:[]))].sort((a,b)=>a-b),no=o.qs.some(x=>x.e&&x.e.et&&x.e.et.s==="X"),rel=o.qs.every(x=>x.e&&x.e.et&&x.e.et.s==="R"),e=o.qs[0].e,M=o.w&&e?e.m.filter(m=>!m.startsWith("[")).map((m,i)=>i?m:m.replace(/^[^:]*?\(의지 p\.[^)]*\)\s*:?\s*/,"")).filter(Boolean):[];
  return`<article class="ycd${o.qs.some(x=>!x.ok)?" w":""}"><h3>${esc(o.t)}</h3><div class="yp">${ps.map(p=>`<button type="button" data-yet="${p}">의텐 p.${p}${rel?" 관련":""}</button>`).join("")}${no?"<b>의텐에 없음</b>":""}<span>${esc(o.w||"의지 p."+[...new Set(o.qs.map(x=>D.qm[x.n].p))].join(", "))}</span></div>
  ${M.length?`<div class="ym"><b class="yw">외울 정리</b><ul>${M.map((m,i)=>`<li>${md(m).replace(/<b>(.*?)<\/b>/g,(_,g)=>{const k="m"+o.qs[0].n+"_"+i+"_"+g.length;return`<b class="yhz${sh.has(k)?" s":""}" data-yhz="${k}">${g}</b>`;})}</li>`).join("")}</ul></div>`:""}${o.qs.map(x=>one(x,o.qs.length>1)).join("")}${(o.pp||[]).map(ptab).join("")}${(o.pe||[]).map(e=>`<p class="mut" style="font-size:13.5px;margin:8px 2px 0">「${esc(PL()[e[0]].t)}」 표는 의지 ${e[1]}번 카드에 있어요.</p>`).join("")}</article>`;}
function html(bs){const L=cards(bs),all=L.flatMap(o=>o.qs);if(!all.length)return'<p class="mut">틀렸거나 헷갈린 문제가 없습니다. 따로 외울 것은 없습니다.</p>';const f=KD[fl]&&all.some(KD[fl][1])?fl:0;
  const V2=L.map(o=>Object.assign({},o,{qs:o.qs.filter(KD[f][1])})).filter(o=>o.qs.length),US=new Map();for(const o of V2){o.pp=[];o.pe=[];for(const x of o.qs)for(const p of x.ps){if(!US.has(p)){US.set(p,x.n);o.pp.push(p);}else if(!o.pp.includes(p)&&!o.pe.some(e=>e[0]===p))o.pe.push([p,US.get(p)]);}}
  const lo=f||!cur.all?[]:PL().map((p,i)=>i).filter(i=>!US.has(i));
  return`<div class="yl${hd?" hd":""}"><div class="yb"><span class="mut"><mark class="ya">노란 칸</mark>은 정답, <em>파란 것</em>은 그쪽에만 있는 것${hd?". 가린 곳을 누르면 하나씩 보여요.":""}</span><button type="button" data-yhd aria-pressed="${hd}">${hd?"모두 보기":"가리고 외우기"}</button></div><div class="yf">${KD.map(([t,g],i)=>{const c=all.filter(g).length;return c?`<button type="button" data-yfl="${i}" class="${i===f?"on":""}" aria-pressed="${i===f}">${t} ${c}</button>`:"";}).join("")}</div><div class="yg">${V2.map(card).join("")}</div>${lo.length?`<article class="ycd"><details data-yop="pairs"${op.has("pairs")?" open":""}><summary>다른 때 헷갈렸던 짝 ${lo.length}개 나란히 보기</summary><div class="ypg">${lo.map(i=>`<div>${ptab(i)}</div>`).join("")}</div></details></article>`:""}</div>`;}
const num=bs=>cards(bs).reduce((z,o)=>z+o.qs.length,0);
const allBs=()=>D.blocks.map((b,i)=>[i,0]).filter(([i])=>D.blocks[i].qs.length&&(S.done[i]||D.blocks[i].qs.some(n=>lastLog(n))));
function paint(){const z=$("#ymz");if(!z||!cur)return;const y=scrollY;z.innerHTML=QT?html(cur.bs):'<p class="mut">문제 글을 불러오는 중입니다.</p>';scrollTo(0,y);if(!QT){clearTimeout(tm);tm=setTimeout(paint,700);}}
/* 전체 모아 보기 */
function all(y){RV=null;stopTick();V=null;cur={all:1,bs:allBs()};app.innerHTML=`<div class="bar"><button class="fix ghost" id="homebtn">☰</button><div class="t"><b>외울 것</b><span>지금까지 채점한 블록 모두, 의텐 쪽 순서</span></div></div><section class="ymw" id="ymz"></section>`;$("#homebtn").onclick=home;paint();scrollTo(0,y||0);}
/* 채점 결과 위에 「외울 것 | 문제 · 해설」. 원래 채점 화면은 그대로 두고 접기만 함 */
function tab(on){const mn=app.querySelector("main"),z=$("#ymz"),hb=$("#hlbar");if(!mn||!z)return;cur.on=on;z.hidden=!on;mn.classList.toggle("yoff",on);if(hb)hb.hidden=on;for(const b of app.querySelectorAll("[data-ytab]")){const s=(b.dataset.ytab==="1")===on;b.classList.toggle("on",s);b.setAttribute("aria-pressed",s);}}
function wrapReview(v){const bi=rvB(),r=rvR(),bs=[[bi,r]],c=num(bs);cur={bi,r,rv:!!v,bs,on:false};if(!c)return;const mn=app.querySelector("main");mn.insertAdjacentHTML("beforebegin",`<div class="ytb"><button type="button" data-ytab="1">외울 것 ${c}문제</button><button type="button" data-ytab="0">문제 · 해설</button></div><section class="ymw" id="ymz" hidden></section>`);paint();tab(!v);scrollTo(0,0);}
function jump(n){const bi=biOf(n),from=cur,y=scrollY,x=item(n,bi,from.all?0:from.r);if(!x||!x.l.r)return;const show=()=>{const c=$("#card"+n);if(c)c.scrollIntoView({block:"start"});scrollBy(0,-130);};
  if(!from.all){tab(false);show();return;}review({bi,r:x.l.r});tab(false);const back=()=>all(y);$("#homebtn").onclick=back;const q=$("#rvx");if(q){q.textContent="← 외울 것";q.onclick=back;}show();setTimeout(show,500);}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-yhz],[data-yhd],[data-yfl],[data-ytab],[data-yg],#ymall");if(!t)return;const d=t.dataset;
  if(t.id==="ymall"){all();return;}if(d.yhz!==undefined){if(!hd)return;sh.has(d.yhz)?sh.delete(d.yhz):sh.add(d.yhz);t.classList.toggle("s");return;}
  if(d.yhd!==undefined){hd=!hd;sh.clear();paint();}else if(d.yfl!==undefined){fl=+d.yfl;paint();}else if(d.ytab!==undefined){tab(d.ytab==="1");scrollTo(0,0);}else if(d.yg)jump(+d.yg);});
document.addEventListener("toggle",e=>{const k=e.target.dataset&&e.target.dataset.yop;if(k)e.target.open?op.add(k):op.delete(k);},true);
/* 새 판으로 다시 열려도 보던 자리 그대로 */
const KEY="yeb-mz";addEventListener("pagehide",()=>{try{const z=$("#ymz");if(z&&!z.hidden&&cur)sessionStorage.setItem(KEY,JSON.stringify({all:cur.all||0,bi:cur.bi,y:scrollY,fl,hd,sh:[...sh],op:[...op]}));else sessionStorage.removeItem(KEY);}catch(e){}});
function back(){let s=null;try{s=JSON.parse(sessionStorage.getItem(KEY)||"null");sessionStorage.removeItem(KEY);}catch(e){}if(!s)return;fl=s.fl||0;hd=!!s.hd;sh=new Set(s.sh||[]);op=new Set(s.op||[]);if(s.all&&S.phase!=="read"&&S.phase!=="quiz")all(s.y);else if(!s.all&&S.phase==="review"&&S.cur===s.bi&&$("#ymz")){paint();scrollTo(0,s.y);}}
function init(){const st=document.createElement("style");st.textContent=CSS;document.head.append(st);
  const r0=review;review=function(v){fx();r0(v);try{wrapReview(v);}catch(e){console.error(e);}};
  const h0=home;home=function(){h0();cur=null;const b=$("#logbtn");if(b&&allBs().length)b.insertAdjacentHTML("afterend",'<button id="ymall" class="ymall">외울 것 모아 보기</button>');};
  const n0=fin;fin=function(){n0();const b=$("#hb");if(b)b.insertAdjacentHTML("beforebegin",'<button id="ymall" class="ymall">외울 것 모아 보기</button>');};
  const f0=flagPaint;let t=0;flagPaint=function(n){f0(n);if(cur&&!cur.all&&$("#ymz")){clearTimeout(t);t=setTimeout(paint,150);}};}
const CSS=`.ymall{width:100%;margin:8px 0 2px;background:var(--ac2);border-color:var(--ac2);color:var(--ac);font-weight:700}
.ytb{display:flex;gap:8px;max-width:1240px;margin:0 auto;padding:12px 12px 0}.ytb button{flex:1;font-weight:700}.ytb button.on{background:var(--ac);border-color:var(--ac);color:#fff}
.ymw{max-width:1240px;margin:0 auto;padding:12px 12px calc(96px + env(safe-area-inset-bottom))}.ymw[hidden]{display:none}main.yoff{height:0!important;padding:0!important;overflow:hidden;visibility:hidden}
.yb{display:flex;align-items:center;gap:10px;justify-content:space-between}.yb button{flex:none;min-height:40px;padding:6px 14px;font-size:14.5px;font-weight:700}mark.ya{background:#ffefa0;border-radius:4px;padding:0 4px}
.yf{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 12px}.yf button{min-height:40px;padding:6px 13px;border-radius:20px;font-size:14.5px;font-weight:700}.yf button.on{background:var(--ink);border-color:var(--ink);color:#fff}
.ycd{background:var(--sf);border:1px solid var(--line);border-top:4px solid #e0a100;border-radius:16px;padding:14px;margin:0 0 14px;break-inside:avoid;word-break:keep-all;overflow-wrap:anywhere}.ycd.w{border-top-color:var(--bad)}.ycd h3{font-size:18px;margin:0 0 6px}
@media(min-width:760px){.yg{columns:2;column-gap:14px}}
.yp{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13.5px;color:var(--mut)}.yp button{background:var(--ac);border-color:var(--ac);color:#fff;font-weight:700;font-size:13.5px;min-height:34px;padding:3px 11px;border-radius:9px}.yp b{background:#eef0f2;color:var(--mut);border-radius:9px;padding:4px 10px}
.ym{margin:10px 0 0;padding:10px 12px;background:var(--ac2);border-radius:12px;font-size:15px;line-height:1.65}.ym ul{margin:4px 0 0;padding-left:18px}.ym li{margin:3px 0}.yw{color:var(--ac);font-size:13px}
.yq{margin-top:12px}.yq[data-m]+.yq{border-top:1px solid var(--line);padding-top:10px}.yn{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.yn button{min-height:36px;padding:3px 11px;border:1px solid var(--line);border-radius:18px;font-size:14px}
.ytg{display:inline-block;font-size:12.5px;font-weight:700;border-radius:8px;padding:1px 8px;margin-right:5px;background:#fde3d8;color:#a8330a}.ytg.c{background:#fff0cf;color:#8a4b00}.ytg.k{background:#e5e9ff;color:#3a45a8}.ytg.a{background:#d9f2e1;color:#11602e}
.ys{margin:8px 2px;font-size:15px;line-height:1.6;white-space:pre-line}.yt{overflow:auto}.yt table{border-collapse:collapse;font-size:14px;margin:0 0 8px}.yt td{border:1px solid var(--line);padding:4px 7px}
.yo{padding:9px 11px;border-radius:12px;font-size:15.5px;line-height:1.6}.yo.on{background:#ffefa0}.yx{font-size:14.5px;line-height:1.65;margin-top:3px}.yk{font-size:12.5px;color:var(--mut);margin-top:2px}.yh{font-size:14px;margin:6px 2px}.yq summary{color:var(--ac);font-weight:600;font-size:14.5px}
.ypt{margin:12px 2px 5px;font-size:14.5px}.ypt .yw{font-size:14.5px}.ypt small{color:var(--mut);font-size:12.5px}.ypx{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;line-height:1.6}.ypx th,.ypx td{border:1px solid var(--line);padding:6px;text-align:left;vertical-align:top}.ypx th{background:var(--ac2);font-weight:700}.ypx .k{width:58px;font-size:13px;padding:6px 4px}.ypx.v .k{width:31%;font-size:13.5px;padding:6px}.yl em{font-style:normal;font-weight:700;color:#0b5cc4;background:#e1edff;border-radius:5px;padding:0 3px}.ycd summary{color:var(--ac);font-weight:700;font-size:15px;min-height:32px;cursor:pointer}@media(min-width:760px){.ypg{columns:2;column-gap:16px}.ypg>div{break-inside:avoid}}
.yhz{display:inline}.hd .yhz{cursor:pointer}.hd .yhz:not(.s){color:transparent!important;background:#c9d3d1;border-radius:6px}.hd .yhz:not(.s) *{color:transparent!important;background:none!important}span.yhz{display:block}`;
return{init,back,all,cards,num,allBs};})();

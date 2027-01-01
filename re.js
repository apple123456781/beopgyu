/* 차수: 같은 회차를 다시 풀면 전 기록을 두고 1차, 2차…로 따로 남김 (법규·본초·부인과·침구·상한 공용)
   쓰는 법: index.html의 큰 <script> 앞에 <script src="../re.js"></script>. 과목 코드의 S, V, Q, setIds, score, go, lsSave를 씀.
   기록 자리: S.attempts[번호], S.drafts[번호]. 번호 = 1차는 회차 그대로(1, 2…), 2차부터는 차수×100+회차(1회 2차 = 201, 12회 3차 = 312).
   차수마다 답·채점·모르겠음·△·말·코멘트·걸린 시간·총평이 따로. 번호만 넘기면 setIds(201)도 1회 문제를 줌.
   채점 기록에 더한 칸: u = 처음 채점한 때(이 차수의 이름표, 채점을 고쳐도 그대로), ids = 문제 목록(2차부터), bad = 틀린 문제 번호.
   메모·질문·필기·형광펜은 문제마다 하나라 모든 차수에서 같이 보임. 2차부터 쓴 메모에는 n(번호)이 붙음. */
const RE=(function(){"use strict";
  const b=n=>Number(n)%100,k=n=>Math.floor(Number(n)/100)||1,key=(n,c)=>c>1?c*100+b(n):b(n);
  const done=n=>!!(S.attempts[n]&&S.attempts[n].graded);
  /* 이 회차에서 채점한 차수들(번호) · 가장 최근 차수 · 다음에 풀 차수 */
  const list=n=>Object.keys(S.attempts).filter(x=>b(x)===b(n)&&done(x)).map(Number).sort((x,y)=>x-y);
  const last=n=>list(n).pop()||0;
  const next=n=>{let c=1;while(done(key(n,c)))c++;return key(n,c);};
  /* "1회" · 다시 푼 적이 있으면 "1회 1차", "1회 2차" */
  const nm=n=>b(n)+"회"+(k(n)>1||list(n).length>1?" "+k(n)+"차":"");
  const sc=n=>score(S.attempts[n],setIds(n));
  /* 채점을 어느 번호에 남길지: 고치기(fix)면 그 차수, 아니면 이미 채점한 차수는 건드리지 않고 다음 차수로 */
  const to=G=>G.fix||!done(G.n)?G.n:next(G.n);
  const bad=(a,ids)=>ids.filter(id=>Q[id]&&a.ans[id]!==Q[id].ans);
  /* 채점 직후: 이름표와 문제 목록, 틀린 번호를 적어 둠. 앞 차수에 틀린 번호가 없으면 같이 채움(정답이 잠긴 과목은 이것으로만 차수별 오답을 알 수 있음) */
  function seal(a,n,ids,old){a.u=old?old.u||old.graded:a.graded;if(k(n)>1)a.ids=ids.slice();a.bad=bad(a,ids);for(const x of list(n)){const p=S.attempts[x];if(!p.bad)p.bad=bad(p,setIds(x));}return a;}
  const ans=d=>Object.values((d&&d.ans)||{}).filter(Boolean).length;
  /* 채점이 끝난 번호에 붙어 있는 풀던 답을 다음 차수로 옮김 */
  function move(n){const d=S.drafts&&S.drafts[n],t=next(n);if(t===Number(n)||!d)return t;const o=S.drafts[t];if(!o||(d.at||0)>(o.at||0)&&ans(d)>=ans(o)){if(!d.ids)d.ids=setIds(n).slice();if(!d.st)d.st=S.attempts[n].graded;S.drafts[t]=d;}delete S.drafts[n];return t;}
  /* 옛 판에서 「다시 풀기」로 풀던 답: 마지막 채점보다 나중에 저장된 것만 다음 차수로. 그 밖의 것은 이미 채점한 답의 사본이라 그대로 두고 안 씀 */
  function adopt(){let ch=false;for(const n of Object.keys(S.drafts||{})){if(!done(n))continue;const d=S.drafts[n];if(!ans(d)||(d.at||0)<=Math.max(...list(n).map(x=>S.attempts[x].graded)))continue;const t=move(n);if(V.v==="solve"&&Number(V.n)===Number(n))V.n=t;ch=true;}if(ch)lsSave();}
  /* 같은 번호의 두 기록이 서로 다른 때 푼 것인가. 이름표가 없는 옛 기록은 걸린 시간으로 가름(채점만 고치면 걸린 시간은 그대로) */
  const other=(x,y)=>!!(x&&y&&x.graded&&y.graded&&x.graded!==y.graded)&&(x.u&&y.u?x.u!==y.u:(x.el||0)!==(y.el||0));
  const big=(x,y)=>JSON.stringify(x).length>=JSON.stringify(y).length?x:y;
  const win=(x,y)=>(y.graded||0)>(x.graded||0)?y:(y.graded||0)<(x.graded||0)?x:big(x,y);
  /* 기기 사이 합치기: B를 A에 합침. 서로 다른 때 푼 것이면 먼저 푼 것이 그 자리에, 나중 것은 다음 차수로. 어느 쪽도 버리지 않음 */
  function merge(A,B){const ex=[];for(const n in B){const x=A[n],y=B[n];if(!y)continue;if(!x)A[n]=y;else if(!other(x,y))A[n]=win(x,y);else{const f=x.graded<=y.graded;A[n]=f?x:y;ex.push([n,f?y:x]);}}
    ex.sort((p,q)=>p[1].graded-q[1].graded);for(const[n,y]of ex){const same=Object.keys(A).find(x=>b(x)===b(n)&&A[x]&&A[x].graded&&!other(A[x],y));if(same){A[same]=win(A[same],y);continue;}let c=2;while(A[key(n,c)]&&A[key(n,c)].graded)c++;if(!y.ids)y.ids=setIds(n).slice();A[key(n,c)]=y;}return A;}
  /* 저장소 기록을 통째로 받을 때: 이 기기에만 있는, 같은 번호의 다른 풀이를 살림(옛 판 앱이 덮어쓴 경우). 살린 것이 있으면 true */
  function keep(L,wp){let ch=false;for(const n in L||{})if(other(L[n],S.attempts[n])&&L[n].graded>(wp||0)&&!Object.keys(S.attempts).some(x=>b(x)===b(n)&&!other(L[n],S.attempts[x]))){merge(S.attempts,{[n]:L[n]});ch=true;}return ch;}
  /* 차수 고르기 단추. 시험 목록에서는 푸는 중인 차수도 보임 */
  const btn=(x,on,t,at)=>`<button type="button" class="rk ${on?"on":""}" ${at}="${x}" aria-pressed="${on}"><b>${k(x)}차</b>${t?" "+t:""}</button>`;
  const tabs=n=>{const l=list(n);return l.length<2?"":`<div class="rks" role="group" aria-label="차수 고르기">${l.map(x=>btn(x,x===Number(n),sc(x)+"점","data-rk")).join("")}</div>`;};
  const homeTabs=(n,cur,dn)=>{const l=list(n);return l.length?`<div class="rks" role="group" aria-label="차수 고르기">${l.map(x=>btn(x,x===cur,sc(x)+"점","data-rk")).join("")}${dn?btn(next(n),false,"푸는 중","data-rs"):""}</div>`:"";};
  const gradeTabs=G=>{const l=list(G.n),t=next(G.n);return l.length?`<div class="rks" role="group" aria-label="어디에 남길지">${btn(t,!G.fix,"새로 채점","data-rg")}${l.map(x=>btn(x,G.fix&&x===Number(G.n),"채점 고치기","data-rg")).join("")}</div>`:"";};
  /* 올리기 화면에서 새로 채점 ↔ 전 차수 채점 고치기를 바꿈. 올린 사진과 읽은 답은 따라감 */
  function regrade(t){const p=G;if(!p||p.busy||t===Number(p.n))return;const has=Object.values(p.ans).some(Boolean);startGrade(t);if(p.files.length){G.files=p.files;if(has)Object.assign(G,{ans:p.ans,conf:p.conf,unsure:p.unsure,read:p.read,msg:p.msg});}else if(!p.fix&&G.fix&&has){Object.assign(G.ans,p.ans);Object.assign(G.conf,p.conf);}else return;renderGrade();}
  /* 점수 그래프: 1차 선은 그대로, 다시 푼 점수는 초록 점 */
  const dots=(x,y)=>Object.keys(S.attempts).filter(n=>k(n)>1&&done(n)).map(Number).sort((p,q)=>p-q).map(n=>`<circle cx="${x(b(n))}" cy="${y(sc(n)/setIds(n).length*100)}" r="4.5" fill="var(--surface)" stroke="var(--ok)" stroke-width="2.5"><title>${nm(n)} ${sc(n)}점</title></circle>`).join("");
  const legend=()=>Object.keys(S.attempts).some(n=>k(n)>1&&done(n))?`<p class="muted small" style="margin:6px 0 0"><span style="color:var(--accent)">●</span> 1차 <span style="color:var(--ok);margin-left:8px">○</span> 다시 푼 점수</p>`:"";
  document.addEventListener("click",e=>{const t=e.target.closest("[data-rk],[data-rs],[data-rg]");if(!t||t.disabled)return;
    if(t.dataset.rs){go({v:"solve",n:Number(t.dataset.rs)});return;}
    if(t.dataset.rg){regrade(Number(t.dataset.rg));return;}
    const n=Number(t.dataset.rk);if(V.v==="home"){V.sel=b(n);V.ck=n;viewSave();render();return;}if(n===Number(V.n))return;
    const y=window.scrollY,v=Object.assign({},V,{n});
    /* 해설을 보다가 차수를 바꾸면 같은 문제에 머묾 */
    if(V.v==="study"){stopAll();const id=listFor(V.n,V.f)[V.i||0];let i=listFor(n,V.f).indexOf(id);if(i<0){v.f="";i=listFor(n,"").indexOf(id);}v.i=Math.max(0,i);}
    go(v);if(V.v==="study")window.scrollTo(0,y);});
  const css=document.createElement("style");css.textContent=`.rks{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.rk{border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:5px 13px;min-height:36px;font-size:14.5px;cursor:pointer;font-variant-numeric:tabular-nums}.rk.on{border-color:var(--accent);background:var(--soft);color:var(--accent)}.set .rks{grid-column:1/-1;margin:2px 0}@media (min-width:560px){.set .acts{order:1}.set .rks{order:2;margin:4px 0 0}}.pick{position:relative}.pick .rkn{position:absolute;right:3px;top:2px;font-size:10px;line-height:1.3;font-weight:700;font-style:normal;color:var(--ok)}.pick.on .rkn{color:#fff}.memos .rkm{color:var(--muted);font-size:12.5px}`;document.head.appendChild(css);
  return{b,k,key,done,list,last,next,nm,sc,to,seal,move,adopt,merge,keep,tabs,homeTabs,gradeTabs,dots,legend};})();

/* AI 답 기다리기 (법규·본초·부인과·침구·상한 공용)
   쓰는 법: index.html의 큰 <script> 앞에 <script src="../ai.js"></script>를 넣는다. 과목 코드에서는 aiMsg가 net·stall 이유를 글로 바꾼다.
   guard: 요청 하나를 지켜본다. 답이 안 오면 인터넷이 살아 있는지 물어보고, 끊겼으면 {code:"net"}, 살아 있는데 너무 오래 조용하면 {code:"stall"}로 끝낸다. 그래서 끝없이 기다리는 일이 없다.
   run: 끊기거나 조용하면 스스로 다시 보낸다. 비용 때문에 보내는 것은 많아야 3번이고, 인터넷이 끊긴 동안은 보내지 않고 기다린다. */
(function(){"use strict";
const sl=ms=>new Promise(r=>setTimeout(r,ms));
/* 정해진 시간이 지나면 끊는 신호. 동기화 요청이 영원히 매달리지 않게 쓴다 */
const tmo=ms=>{const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal;};
/* 인터넷이 되는지 앱 주소로 짧게 물어봄 (AI 비용 없음) */
async function netOK(){if(navigator.onLine===false)return false;try{await Promise.race([fetch("version.txt?p="+Date.now(),{method:"HEAD",cache:"no-store",signal:tmo(7000)}),sl(7500).then(()=>{throw 0;})]);return true;}catch(e){return false;}}
function guard(work,o){o=o||{};const full=(o.idle||240)*1000,c=new AbortController();let lim=Math.min(full,(o.first||1e6)*1000),got=false,quiet=0,tot=0,next=12000,bad=0,ask=false,last=Date.now(),done=false,tm=0,text="";
  /* 글이든 신호든 무엇이라도 도착하면 다시 0초부터 셈 */
  c.signal.beat=()=>{got=true;quiet=0;next=12000;bad=0;lim=full;};
  return new Promise((res,rej)=>{
    const end=(f,v)=>{if(done)return;done=true;clearInterval(tm);if(o.signal)o.signal.removeEventListener("abort",stop);f(v);};
    const stop=()=>{end(rej,{code:"cancelled",text:text||undefined});c.abort();},dead=code=>{end(rej,{code,got,text:text||undefined});c.abort();};
    if(o.signal){if(o.signal.aborted)return stop();o.signal.addEventListener("abort",stop);}
    tm=setInterval(()=>{const n=Date.now(),dt=n-last;last=n;if(document.querySelector("dialog.aiask[open]")){quiet=0;return;}
      /* 태블릿이 잠들었다 깨면 연결이 끊겨 있기 쉬우므로 20초만 더 기다림. 잠든 시간은 세지 않음 */
      if(dt>10000)lim=Math.min(lim,quiet+20000);
      quiet+=Math.min(dt,1500);tot+=Math.min(dt,1500);if(o.onWait)o.onWait(Math.floor(tot/1000));if(done)return;
      if(quiet>=lim)return dead("stall");
      if(quiet>=next&&!ask){ask=true;netOK().then(y=>{ask=false;if(done||quiet<12000)return;if(y){bad=0;next=quiet+15000;}else if(++bad>=2)dead("net");else next=quiet;});}},1000);
    work(c.signal,x=>{if(done)return;text=x.text;c.signal.beat();if(o.onText)o.onText(x);}).then(v=>end(res,v),e=>end(rej,e));});}
const AGAIN=["net","stall","upstream_error","rate_limited","empty_completion"],MAX=3;
/* o: signal, idle, onText, onWait, say(글), keep() = 아직 그 문제를 보고 있는지 */
async function run(sample,input,o){const chk=()=>{if(o.signal&&o.signal.aborted)throw{code:"cancelled"};if(!o.keep())throw{code:"left"};};
  for(let n=1;;n++){try{return await sample(input,{cache:false,signal:o.signal,idle:o.idle,first:25,onText:o.onText,onWait:o.onWait});}
    catch(e){const code=e&&e.code;if(!AGAIN.includes(code)||(o.signal&&o.signal.aborted))throw e;if(!o.keep())throw{code:"left",text:e.text};if(n>=MAX)throw e;
      if(!await netOK()){chk();o.say("인터넷 연결이 멈췄습니다. 연결되면 저절로 이어서 만듭니다.");const t=Date.now();do{await sl(4000);chk();if(Date.now()-t>900000)throw{code:"net"};}while(!await netOK());chk();}
      o.say("답이 오지 않아 다시 만드는 중입니다.");await sl(code==="rate_limited"?8000*n:1500*n);chk();}}}
window.AIW={guard,run,netOK,tmo};
})();

/* 오늘점심 게임 공용 계정 저장 (Firebase todaylunchsave)
   게임 쪽 쓰는 법
     <script src="todaylunch-save.js"></script>
     const c=TLSave.attach({game:'파일이름', read:()=>지금저장, write:s=>이기기에쓰기, merge:(이기기,서버)=>합친것, empty:()=>빈저장});
     c.touch()  저장이 바뀌었다 (모아서 올림)     c.soon()  곧 올린다     c.now()  바로 올린다
     adopt:서버=>{}  로그인 전 이 기기의 저장이 계정의 것과 겹치면 새 표를 달아 둘 다 남긴다     count:저장=>몇 개
     wait:()=>자리가 없어 기다리는 저장 수     TLSave.slots({...})  저장 칸이 있는 게임용. 아래 slots 설명
     read가 돌려주는 값은 JSON으로 바꿨을 때 같은 저장이면 늘 같은 글자여야 한다 (순서를 맞춘다)
     TLSave.open()  로그인·계정 창     TLSave.user()  로그인한 아이디 또는 ''     TLSave.on(f)  상태가 바뀔 때
   저장은 users/{uid}/saves/{game} 문서 하나. 글자 수 30만까지. 아이디는 해시로 바꿔 보내고 이메일은 받지 않는다. */
(()=>{'use strict';
const KEY='AIzaSyBdmdBGZFt_BVn8dfqv4dqb0f6uEJT6Aag',PRJ='todaylunchsave',
 AU='https://identitytoolkit.googleapis.com/v1/accounts:',TK='https://securetoken.googleapis.com/v1/token?key='+KEY,
 DB='https://firestore.googleapis.com/v1/projects/'+PRJ+'/databases/(default)/documents/users/',LS='tls.auth';
// 저장소가 막히거나 비워져도 창이 열려 있는 동안은 mm으로 버틴다
const mm={},ls={get(k){let v=null;try{v=localStorage.getItem(k)}catch(e){}return v==null?k in mm?mm[k]:null:v},set(k,v){mm[k]=v;try{localStorage.setItem(k,v)}catch(e){}},del(k){delete mm[k];try{localStorage.removeItem(k)}catch(e){}}};
let A=null;try{A=JSON.parse(ls.get(LS)||'null')}catch(e){}if(A&&!(A.uid&&A.rt))A=null;
const subs=[],adp=[];let st={k:'',at:0,msg:''};
const emit=()=>{for(const f of subs)try{f()}catch(e){}ui&&paint()},setA=a=>{A=a;a?ls.set(LS,JSON.stringify(a)):ls.del(LS)},say=(k,msg)=>{st={k,at:k==='ok'?Date.now():st.at,msg:msg||''};emit()};
// ---------- 서버와 말하기 ----------
const MSG={EMAIL_EXISTS:'이미 누가 쓰는 아이디예요. 내 것이면 ‘로그인’을 눌러 주세요.',INVALID_LOGIN_CREDENTIALS:'아이디나 비밀번호가 맞지 않아요.',EMAIL_NOT_FOUND:'아이디나 비밀번호가 맞지 않아요.',INVALID_PASSWORD:'아이디나 비밀번호가 맞지 않아요.',WEAK_PASSWORD:'비밀번호는 6자 이상이어야 해요.',TOO_MANY_ATTEMPTS_TRY_LATER:'시도가 너무 많았어요. 잠시 뒤에 다시 해 주세요.',USER_DISABLED:'쓸 수 없게 된 계정이에요.',NET:'서버에 닿지 않아요. 인터넷 연결을 확인해 주세요.',BIG:'계정에 담을 수 있는 양을 넘었어요. 이 기기에는 저장돼요. 안 쓰는 저장을 지우면 다시 올라가요.',QUOTA:'오늘 서버에 저장할 수 있는 양이 찼어요. 이 기기에는 저장되고, 내일 다시 올려요.'};
class Er extends Error{constructor(c,x){super(MSG[c]||'서버가 받지 못했어요. 잠시 뒤에 다시 해 주세요. ('+c+')');this.c=c;Object.assign(this,x)}}
async function call(u,o){let r,j={};try{r=await fetch(u,o)}catch(e){throw new Er('NET')}try{j=await r.json()}catch(e){}if(r.ok)return j;const e=j.error||{},c=String(e.message||'').split(/[ :]/)[0];if(r.status===429||e.status==='RESOURCE_EXHAUSTED')throw new Er(c==='TOO_MANY_ATTEMPTS_TRY_LATER'?c:'QUOTA');throw new Er(MSG[c]?c:e.status||c||r.status,{s:r.status,m:c})}
const post=(u,b)=>call(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
const nid=s=>String(s).trim().normalize('NFC').toLowerCase(),okId=s=>/^[0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ_.\-]{2,16}$/.test(s);
async function mail(id){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('tls:'+nid(id))));return'u'+[...h].slice(0,20).map(b=>b.toString(16).padStart(2,'0')).join('')+'@'+PRJ+'.firebaseapp.com'}
const take=(r,id)=>({uid:r.localId,id,rt:r.refreshToken,it:r.idToken,exp:Date.now()+(+r.expiresIn||3600)*1e3});
let rf=null;
async function token(){const a=A;if(!a)throw new Er('OUT');if(a.it&&a.exp-Date.now()>9e4)return a.it;if(!rf)rf=call(TK,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.rt)}).then(r=>{if(A===a||A&&A.uid===a.uid)setA(Object.assign({},A,{rt:r.refresh_token||a.rt,it:r.id_token,exp:Date.now()+(+r.expires_in||3600)*1e3}));return r.id_token}).catch(e=>{if(e.s===400){if(A&&A.uid===a.uid){setA(null);say('out','다시 로그인해 주세요.')}}throw e}).finally(()=>{rf=null});return rf}
const url=g=>DB+A.uid+'/saves/'+g;
async function get(g){const t=await token();try{const d=await call(url(g),{headers:{Authorization:'Bearer '+t},cache:'no-store'});return{d:d.fields&&d.fields.d?d.fields.d.stringValue:'',ut:d.updateTime}}catch(e){if(e.s===404)return null;throw e}}
const body=d=>JSON.stringify({fields:{d:{stringValue:d},at:{integerValue:String(Date.now())}}}),cond=ut=>'?currentDocument.'+(ut?'updateTime='+encodeURIComponent(ut):'exists=false');
async function put(g,d,ut){const t=await token();try{return(await call(url(g)+cond(ut),{method:'PATCH',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:body(d)})).updateTime}catch(e){if(e.s===409||e.s===412||e.c==='FAILED_PRECONDITION'||e.c==='ABORTED'||e.c==='ALREADY_EXISTS'||e.c==='NOT_FOUND')e.conflict=1;throw e}}
// ---------- 게임 한 개의 동기화 ----------
function attach(o){const g=o.game,OWN='tls.own.'+g,BK='tls.bk.'+g+'.',KP='tls.keep.'+g;let inf={},ut=null,sent=null,pulled=0,busy=null,again=0,tm=0,last=0,fail=0,hid=0,bt=0;
 const cur=()=>JSON.stringify(o.read()),parse=s=>{try{return JSON.parse(s,(k,v)=>/[<>"]/.test(k)?undefined:typeof v==='string'?v.replace(/[<>"]/g,''):v)}catch(e){return null}};
 // 로그인 전에 하던 저장(주인 없음)은 계정에 넣고, 계정의 것과 겹치면 둘 다 남긴다 (adopt).
 // 다른 계정의 저장이 이 기기에 남아 있으면 따로 치워 두고, 그 사람이 다시 로그인하면 합친다
 const num=s=>o.count&&s?o.count(s):0,stash=u=>{const b=parse(ls.get(BK+u)||'null'),s=o.read();ls.set(BK+u,JSON.stringify(b?o.merge(s,b):s))};let gst=0;
 function own(uid){const w=ls.get(OWN)||'';if(w){inf={other:num(o.read())};stash(w);ls.set(OWN,uid);o.write(o.empty());gst=0}else{gst=ls.get(KP)===uid?0:1;inf={mine:gst?num(o.read()):0,kept:!gst}}}
 async function run(pull){if(!A)return;const uid=A.uid;let nw=0;if(ls.get(OWN)!==uid){own(uid);pulled=0;nw=1}
  for(let n=0;n<6;n++){let r=0;if(n){await new Promise(r=>setTimeout(r,Math.random()*300*n));if(!A||A.uid!==uid)return}if(!pulled||pull||n){r=await get(g);if(!A||A.uid!==uid)return;ut=r?r.ut:null;let p=r&&parse(r.d);const b=parse(ls.get(BK+uid)||'null');if(b)p=p?o.merge(p,b):b;if(nw){inf.acct=num(p);if(p&&gst&&o.adopt)inf.dup=o.adopt(p)||0}if(p)o.write(o.merge(o.read(),p));if(nw&&o.wait)inf.wait=o.wait();if(nw){ls.set(OWN,uid);ls.del(KP);gst=nw=0}if(b)ls.del(BK+uid);pulled=1;sent=r?r.d:null}
   const s=cur();if(s===sent)return;if(s.length>295000)throw new Er('BIG');try{const u=await put(g,s,ut);if(A&&A.uid===uid){ut=u;sent=s}return}catch(e){if(!e.conflict)throw e}}
  throw new Er('BUSY')}
 function sync(pull){clearTimeout(tm);tm=0;if(!A)return Promise.resolve();if(busy){again=again||1;if(pull)again=2;return busy}last=Date.now();say('busy');
  return busy=run(pull).then(()=>{fail=0;if(A)say('ok')}).catch(e=>{if(A){fail++;say('err',e.message);if(e.c!=='BIG')plan(Math.min(6e5,2e4*2**fail))}throw e}).finally(()=>{busy=null;if(again){const p=again===2;again=0;sync(p).catch(()=>{})}})}
 const plan=ms=>{if(!A||tm)return;tm=setTimeout(()=>{tm=0;sync().catch(()=>{})},ms)};
 // 화면이 꺼질 때: 기다릴 수 없으니 가진 열쇠로 바로 보낸다
 function bye(){if(o.flush)o.flush();if(!A||!pulled||busy||ls.get(OWN)!==A.uid||Date.now()-bt<3e3)return;const s=cur();if(s===sent)return;bt=Date.now();if(!(A.it&&A.exp>Date.now()+5e3)){sync().catch(()=>{});return}const b=body(s),was=sent;sent=s;const c=new Blob([b]).size<6e4;fetch(url(g)+cond(ut),{method:'PATCH',keepalive:c,headers:{Authorization:'Bearer '+A.it,'Content-Type':'application/json'},body:b}).then(async r=>{if(r.ok){ut=(await r.json()).updateTime;say('ok')}else{sent=was;pulled=0}}).catch(()=>{sent=was;pulled=0})}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=Date.now();bye()}else if(A&&Date.now()-hid>2e4)sync(1).catch(()=>{})});addEventListener('pagehide',bye);addEventListener('online',()=>{if(A)sync(1).catch(()=>{})});
 const c={touch(){if(!document.hidden)plan(6e4)},soon(){if(!A||document.hidden)return;const w=45e3-(Date.now()-last);if(w<=0)sync().catch(()=>{});else{clearTimeout(tm);tm=0;plan(w)}},async now(p){if(busy)try{await busy}catch(e){}return sync(p)},ready:()=>!A||!!pulled,
  wait:ms=>Promise.race([busy||sync(1),new Promise(r=>setTimeout(r,ms))]).catch(()=>{}),
  leave(uid,keep){clearTimeout(tm);tm=0;const un=cur()!==sent;pulled=0;ut=sent=null;ls.del(OWN);if(keep){ls.set(KP,uid);return}if(un)stash(uid);o.write(o.empty())},info:()=>Object.assign({cnt:!!o.count},inf),reset(){pulled=0;ut=sent=null;inf={}},game:g};
 adp.push(c);if(A)sync(1).catch(()=>{});return c}
// ---------- 저장 칸이 있는 게임 ----------
// slots({game, n:칸 수, get:i=>저장|null, set:(i,저장), del:i, key:표가 든 칸 이름('gid'), nid:()=>새 표, cmp:(a,b)=>더 나아간 쪽이 양수, at:저장=>때,
//        live:()=>하고 있는 저장|null, slot:()=>그 칸, kick:말=>표지로, draw:()=>저장이 바뀜, flush, x:{get,set,merge}})
// 여정은 표로 구분하고 더 나아간 쪽을 남긴다. 지우거나 끝낸 것은 때를 적어 다른 기기에서도 사라지게 하고, 칸이 모자라면 기다리게 둔다
function slots(o){const T='tls.t.'+o.game,M='tls.m.'+o.game,K=o.key||'gid',I=[...Array(o.n).keys()],nid=o.nid||(()=>Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36)),
  J=(k,d)=>{try{return JSON.parse(ls.get(k)||'null')||d}catch(e){return d}},W=(k,v)=>Object.keys(v).length?ls.set(k,JSON.stringify(v)):ls.del(k),
  id=s=>String(s&&s[K]||''),at=s=>+o.at(s)||0,cmp=(a,b)=>o.cmp(a,b)||at(a)-at(b),by=(a,b)=>id(a)<id(b)?-1:1,raw=i=>{const s=o.get(i);return id(s)?s:null},bare=s=>{const r=Object.assign({},s);delete r.slot;return r},more=()=>J(M,[]).filter(id);
 let kk='',key='';
 function norm(){const u=new Set();for(const i of I){const s=o.get(i);if(!s)continue;if(!id(s)||u.has(id(s))){s[K]=nid();o.set(i,s)}u.add(id(s))}}
 function fill(){const L=more();if(!L.length)return;for(const i of I)if(L.length&&!o.get(i))o.set(i,L.shift());W(M,L)}
 const read=()=>{const t=J(T,{}),r={};for(const k of Object.keys(t).sort())r[k]=t[k];return{v:1,c:[...I.map(raw),...more()].filter(Boolean).map(bare).sort(by),t:r,x:o.x?o.x.get():{}}};
 function merge(l,r){const t=Object.assign({},l.t),m=new Map(),tt={};for(const k in r.t||{})t[k]=Math.max(t[k]||0,+r.t[k]||0);for(const s of[...l.c,...(Array.isArray(r.c)?r.c:[])]){if(!id(s)||at(s)<=(t[id(s)]||-1))continue;const q=m.get(id(s));if(!q||cmp(s,q)>0)m.set(id(s),s)}
  for(const k of Object.keys(t).sort((a,b)=>t[b]-t[a]).slice(0,80).sort())tt[k]=t[k];return{v:1,c:[...m.values()].sort(by),t:tt,x:o.x?o.x.merge(l.x||{},r.x||{}):{}}}
 function write(d){const v=kk?null:o.live(),i0=v?o.slot():-1,was=v&&raw(i0),L=new Map(d.c.map(s=>[id(s),s]));for(const i of I){const q=raw(i);if(!q)continue;const n=L.get(id(q));if(!n){o.del(i);continue}L.delete(id(q));if(at(n)!==at(q)||cmp(n,q))o.set(i,n)}
  W(M,[...L.values()].sort((a,b)=>at(b)-at(a)));fill();W(T,d.t);if(o.x)o.x.set(d.x||{});
  if(v){const n=raw(i0);if(!n||id(n)!==id(v)||was&&at(n)!==at(was)){kk=d.e?'로그아웃했어요. 저장은 계정에 남아 있어요.':n&&id(n)===id(v)?'다른 기기에서 더 나아간 저장이 있어 그쪽을 불러왔어요.':'다른 기기에서 끝내거나 지운 저장이에요.';o.kick(kk);return}}o.draw()}
 // 겹친 저장에 새 표를 단다. 하고 있는 것이면 그쪽 표도 바꾼다
 function adopt(p){let n=0;const v=o.live(),i0=v?o.slot():-1,f=s=>{const q=(p.c||[]).find(q=>id(q)===id(s));if(!(q?at(q)!==at(s)||cmp(q,s):(p.t||{})[id(s)]))return 0;s[K]=nid();n++;return 1},L=more();for(const i of I){const s=raw(i),was=id(s);if(s&&f(s)){o.set(i,s);if(i===i0&&id(v)===was)v[K]=s[K]}}for(const s of L)f(s);W(M,L);return n}
 norm();const c=attach({game:o.game,read,write,merge,adopt,flush:o.flush,count:d=>d.c.length,wait:()=>more().length,empty:()=>({v:1,c:[],t:{},x:{},e:1})});
 return Object.assign(c,{nid,more:()=>more().length,fill,norm,
  // 지울 것을 고르는 화면이나 칸이 하나인 게임에서. list: 칸과 기다리는 저장 모두, pick: 기다리는 저장을 첫 칸에 (있던 것은 기다린다), stow: 첫 칸을 기다리는 쪽으로, toss: 기다리는 저장 지우기
  list:()=>[...I.map(raw),...more()].filter(Boolean),
  pick(x){const L=more(),i=L.findIndex(s=>id(s)===String(x));if(i<0)return 0;const s=L.splice(i,1)[0],q=raw(0);if(q)L.unshift(q);o.set(0,s);W(M,L);c.soon();return 1},
  stow(){const q=raw(0);if(q){W(M,[q,...more()]);o.del(0)}},
  toss(x){const t=J(T,{});t[x]=Date.now();W(T,t);W(M,more().filter(s=>id(s)!==String(x)));c.soon()},
  // 칸이 모자랄 때 기다리는 저장과 자리를 바꾼다. 지우는 것은 없다
  turn(){const J_=I.filter(i=>raw(i)),L=J_.map(raw),w=more();if(!w.length||!J_.length)return;const a=[...L,...w],k=Math.min(w.length,L.length),b=[...a.slice(k),...a.slice(0,k)];J_.forEach((i,n)=>o.set(i,b[n]));W(M,b.slice(J_.length))},
  // 지우거나 끝낸 저장. 칸을 비우기 전에 부른다
  drop(s){if(id(s)){const t=J(T,{});t[id(s)]=Date.now();W(T,t)}setTimeout(()=>c.soon(),0)},
  has:x=>I.some(i=>id(raw(i))===String(x))||more().some(s=>id(s)===String(x))||!!J(T,{})[x],
  // 저장할 때마다. k(장소나 단계)가 바뀌면 곧, 아니면 1분에 한 번 모아서 올린다
  saved(k){if(k!==key){key=k;c.soon()}else c.touch()},
  // 밀려난 판은 더 저장하면 안 된다. 표지로 돌아가면 back()
  gone:()=>!!kk,back(){kk='';fill();c.soon()},
  // 계정의 저장을 아직 못 읽었으면 잠깐 기다렸다가 한다
  start(b,f){if(c.ready())return f();if(b){b.disabled=true;b.style.opacity=.5}c.wait(5000).then(()=>{if(b){b.disabled=false;b.style.opacity=''}f()})}})}
// ---------- 계정 ----------
const chk=(id,pw)=>{if(!okId(nid(id)))throw new Error('아이디는 한글·영문·숫자로 2~16자예요.');if(pw.length<6)throw new Error(MSG.WEAK_PASSWORD)};
async function enter(kind,id,pw){chk(id,pw);const r=await post(AU+(kind?'signUp':'signInWithPassword')+'?key='+KEY,{email:await mail(id),password:pw,returnSecureToken:true});setA(take(r,nid(id)));for(const c of adp)c.reset();emit();for(const c of adp)await c.now(1)}
async function logout(force,keep){if(!A)return;if(!force)for(const c of adp)await c.now();const u=A.uid;setA(null);for(const c of adp)c.leave(u,keep);say('')}
async function again_(pw){const a=A,r=await post(AU+'signInWithPassword?key='+KEY,{email:await mail(a.id),password:pw,returnSecureToken:true});setA(take(r,a.id))}
async function changePw(old,pw){if(pw.length<6)throw new Error(MSG.WEAK_PASSWORD);await again_(old);const r=await post(AU+'update?key='+KEY,{idToken:A.it,password:pw,returnSecureToken:true});setA(Object.assign({},A,r.idToken?{it:r.idToken,rt:r.refreshToken,exp:Date.now()+(+r.expiresIn||3600)*1e3}:{}));emit()}
async function remove(pw){await again_(pw);const t=A.it,l=await call(DB+A.uid+'/saves?pageSize=100&mask.fieldPaths=at',{headers:{Authorization:'Bearer '+t}});for(const d of l.documents||[])await call('https://firestore.googleapis.com/v1/'+d.name,{method:'DELETE',headers:{Authorization:'Bearer '+t}});await post(AU+'delete?key='+KEY,{idToken:t});setA(null);for(const c of adp){c.reset();ls.del('tls.own.'+c.game)}say('')}
// ---------- 창 ----------
let ui=null,R=null,mode='in',back=null,TH={bg:'#131418',fg:'#e8e4da',dim:'#9a968c',line:'#3a3a42',ac:'#a8352a',field:'#0b0b0e'};
const EMB=(()=>{try{return self!==top}catch(e){return true}})(),RISK=EMB&&/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\/|Android/.test(navigator.userAgent);
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CSS=()=>`:host{all:initial;position:fixed;inset:0;z-index:2147483000;font-family:inherit}*{box-sizing:border-box}.b{position:absolute;inset:0;background:#000b;display:flex;justify-content:center;align-items:flex-start;padding:min(7vh,56px) 14px 14px;overflow:auto;touch-action:pan-y;overscroll-behavior:contain}.p{width:100%;max-width:380px;background:${TH.bg};color:${TH.fg};border:1px solid ${TH.line};padding:18px 18px 20px;font:15px/1.6 ${TH.font||'system-ui,sans-serif'};word-break:keep-all}h2{font-size:19px;font-weight:600;margin:0 0 4px;display:flex;justify-content:space-between;align-items:center}p{margin:0 0 12px;color:${TH.dim}}p.e{color:#f0917c;margin:10px 0 0}p.g{color:#a9c98a;margin:10px 0 0}p.w{color:${TH.fg};margin:0 0 8px}label{display:block;color:${TH.dim};margin:10px 0 4px}input{width:100%;height:46px;padding:0 12px;font:16px/1 ${TH.font||'system-ui,sans-serif'};color:${TH.fg};background:${TH.field};border:1px solid ${TH.line};border-radius:0;outline:0}input:focus{border-color:${TH.fg}}button{font:inherit;color:${TH.fg};background:#ffffff0f;border:1px solid ${TH.line};min-height:46px;padding:8px 14px;cursor:pointer;border-radius:0;touch-action:manipulation}button:focus-visible{outline:2px solid ${TH.fg}}button:disabled{opacity:.5}.x{border:0;background:none;min-height:40px;width:40px;padding:0;margin:-6px -8px 0 0;font-size:17px}.go{width:100%;background:${TH.ac};border-color:${TH.ac};margin-top:16px}.t{display:grid;grid-template-columns:1fr 1fr;margin:10px 0 4px}.t button{background:none;color:${TH.dim}}.t .o{color:${TH.fg};background:#ffffff14}.l{display:grid;gap:8px;margin-top:14px}.s{font-size:13.5px;margin:14px 0 0}`;
const ago=()=>{const m=Math.floor((Date.now()-st.at)/6e4);return m<1?'방금':m<60?m+'분 전':Math.floor(m/60)+'시간 전'};
const status=()=>!A?'':st.k==='busy'?'저장하는 중':st.k==='err'?st.msg:st.at?ago()+' 계정에 저장했어요':'계정에 연결했어요';
const H=t=>`<h2>${t}<button class="x" data-a="x" aria-label="닫기">✕</button></h2>`,F=(n,l,a,ty)=>`<label for="${n}">${l}</label><input id="${n}" name="${n}" type="${ty||'password'}" autocomplete="${a}" maxlength="${ty?16:64}" autocapitalize="off" spellcheck="false">`;
function view(){if(A&&(mode==='in'||mode==='up'))mode='me';if(!A&&!['in','up'].includes(mode))mode='in';
 if(mode==='in'||mode==='up'){const u=mode==='up';return H('계정에 저장하기')+`<p>로그인하면 앱을 끄거나 기기를 바꿔도 이어서 할 수 있어요. 이 기기에 있던 저장도 계정에 함께 들어가요.</p><div class="t"><button type="button" data-a="in" class="${u?'':'o'}">로그인</button><button type="button" data-a="up" class="${u?'o':''}">가입하기</button></div><form>${F('username','아이디','username','text')}${F('password','비밀번호'+(u?' (6자 이상)':''),u?'new-password':'current-password')}${u?F('password2','비밀번호 한 번 더','new-password'):''}<button class="go">${u?'가입하고 시작하기':'로그인'}</button></form><div id="m"></div>${u?'<p class="s">이메일은 받지 않아요. 그래서 <b>비밀번호를 잊으면 찾아 드릴 수 없어요.</b> 꼭 적어 두고, 다른 곳에서 쓰는 비밀번호는 쓰지 마세요. 계정과 게임 저장은 구글 Firebase에 보관되고, 언제든 직접 지울 수 있어요.</p>':''}`}
 if(mode==='pw')return H('비밀번호 바꾸기')+`<form>${F('password','지금 비밀번호','current-password')}${F('password2','새 비밀번호 (6자 이상)','new-password')}<button class="go">바꾸기</button></form><div id="m"></div>`;
 if(mode==='ok'){const i=adp.length?adp[0].info():{},L=[];if(i.mine)L.push('이 기기에 있던 저장 '+i.mine+'개를 계정에 넣었어요.');if(i.dup)L.push('그중 '+i.dup+'개는 계정에 있던 것과 겹쳐서, 어느 쪽도 지우지 않고 둘 다 남겼어요.');if(i.other)L.push('이 기기에 있던 저장 '+i.other+'개는 전에 로그인했던 다른 계정의 것이라 따로 보관했어요. 그 계정으로 로그인하면 다시 나와요.');if(i.acct)L.push('계정에 있던 저장 '+i.acct+'개를 불러왔어요.');if(i.wait)L.push('자리가 모자란 저장 '+i.wait+'개는 저장 목록에서 바꿔 볼 수 있어요.');if(!i.cnt)L.push('이제 앱을 끄거나 기기를 바꿔도 이어서 할 수 있어요.');else if(!i.mine&&!i.other&&!i.kept)L.push((i.acct?'':'아직 저장이 없어요. ')+'블로그 안과 새 창은 저장하는 곳이 서로 달라요. 전에 하던 저장이 안 보이면, 하던 그 화면에서 한 번 로그인해 주세요. 그 저장도 계정에 들어가요.');if(RISK)L.push('아이폰과 사파리의 블로그 화면은 앱을 끄면 로그인이 풀려요. 다시 로그인하면 이어져요.');return H(E(A.id)+' 님, 로그인했어요')+L.map(t=>`<p class="w">${t}</p>`).join('')+'<button class="go" data-a="fin">계속하기</button>'}
 if(mode==='out')return H('로그아웃')+`<p>저장은 계정에 그대로 남아요. 이 기기에 있는 이 게임의 저장은 어떻게 할까요?</p><div class="l"><button data-a="keep">이 기기에도 남기기</button><button data-a="wipe">이 기기에서는 지우기 (함께 쓰는 기기)</button></div><div id="m"></div>`;
 if(mode==='rm')return H('계정 지우기')+`<p>이 계정과 서버에 있는 모든 게임의 저장이 지워지고 되돌릴 수 없어요. 이 기기에 있는 저장은 남아요.</p><form>${F('password','비밀번호','current-password')}<button class="go">모두 지우기</button></form><div id="m"></div>`;
 return H(E(A.id))+`<p id="s">${E(status())}</p><div class="l"><button data-a="sync">지금 저장하기</button><button data-a="pw">비밀번호 바꾸기</button><button data-a="out">로그아웃</button><button data-a="rm">계정 지우기</button></div><div id="m"></div>`}
const note=(t,g)=>{const m=R.querySelector('#m');if(m)m.innerHTML=t?`<p class="${g?'g':'e'}" role="status">${E(t)}</p>`:''};
function paint(){if(!ui)return;const s=R.querySelector('#s');if(s)s.textContent=status()}
function draw(){R.innerHTML=`<style>${CSS()}</style><div class="b"><div class="p" role="dialog" aria-modal="true" aria-label="계정">${view()}</div></div>`;R.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a,b));const f=R.querySelector('form');if(f)f.onsubmit=e=>{e.preventDefault();send(f)}}
async function act(a,b){if(a==='x'||a==='fin')return close(mode==='ok');if(['in','up','pw','rm','out'].includes(a)){const u=R.querySelector('#username'),v=u&&u.value;mode=a;draw();const n=R.querySelector('#username');if(n&&v)n.value=v;return}
 if(a==='sync'){b.disabled=true;try{for(const c of adp)await c.now(1);note('계정에 저장했어요.',1)}catch(e){note(e.message)}b.disabled=false}
 if(a==='keep'||a==='wipe'){b.disabled=true;try{await logout(b.dataset.f,a==='keep')}catch(e){if(A){b.dataset.f=1;b.textContent='그래도 로그아웃';b.disabled=false;note('마지막 저장을 올리지 못했어요. 그래도 로그아웃하면 이 기기에 두었다가, 여기서 다시 로그인할 때 올려요. '+e.message);return}}close()}}
async function send(f){const v=n=>(f.elements[n]||{}).value||'',g=f.querySelector('.go'),t=g.textContent;note('');if(mode==='up'&&v('password')!==v('password2'))return note('비밀번호 두 개가 서로 달라요.');g.disabled=true;g.textContent='잠시만요';
 try{if(mode==='in'||mode==='up'){const was=A;try{await enter(mode==='up',v('username'),v('password'))}catch(e){if(A&&!was){mode='me';draw();note('로그인은 됐지만 저장을 맞추지 못했어요. '+e.message);return}throw e}mode='ok';draw();return}
  if(mode==='pw'){await changePw(v('password'),v('password2'));mode='me';draw();return note('비밀번호를 바꿨어요.',1)}
  if(mode==='rm'){await remove(v('password'));return close()}}catch(e){note(e.message)}g.disabled=false;g.textContent=t}
function open(o){o=o||{};if(ui)close();mode=A?'me':o.signup?'up':'in';back=o.done||null;ui=document.createElement('div');R=ui.attachShadow({mode:'open'});for(const k of['keydown','keyup','keypress','touchstart','touchmove','touchend','pointerdown','pointerup','mousedown','mouseup','click','dblclick','wheel','contextmenu'])ui.addEventListener(k,e=>{e.stopPropagation();if(k==='keydown'&&e.key==='Escape')close(mode==='ok')});(document.fullscreenElement||document.body).appendChild(ui);draw();const u=R.querySelector('#username');if(u&&matchMedia('(pointer:fine)').matches)u.focus()}
function close(ok){if(!ui)return;ui.remove();ui=null;const b=back;back=null;emit();b&&b(!!ok)}
// 다른 창에서 로그인하거나 로그아웃했을 때
addEventListener('storage',e=>{if(e.key&&e.key.startsWith('tls.'))delete mm[e.key];if(e.key!==LS)return;const u=A&&A.uid;let a=null;try{a=JSON.parse(e.newValue||'null')}catch(x){}A=a;if((a&&a.uid)!==(u||undefined)){for(const c of adp){c.reset();if(A)c.now(1).catch(()=>{})}st.k='';emit()}});
window.TLSave={attach,slots,risk:RISK,open,close,user:()=>A?A.id:'',state:()=>({k:st.k,text:status()}),on:f=>{subs.push(f)},theme:t=>Object.assign(TH,t),logout,_v:3};
})();

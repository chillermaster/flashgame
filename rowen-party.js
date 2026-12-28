/* =============================================================
   rowen-party.js — 여러 명 친구 대전 공통 모듈 (flashgame 저장소 공용)
   · 방 코드 연결(방장 중심) · 대기실 · 공용 시계 · 순서 결정 · 결과/검증
   · rowen-net.js 를 먼저 불러온 뒤 사용합니다 (중계 서버 설정 공유).
   · 게임은 PT.init({...}) 로 설정하고 PT.open() 으로 대기실을 엽니다.
   ============================================================= */
(function(){
'use strict';
if(window.PT)return;
var PEER_URLS=['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'],QR_URLS=['https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js','https://unpkg.com/qrcode-generator@1.4.4/qrcode.js'];
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function rnd32(){return (Math.random()*4294967296)>>>0}
function load(urls,ok){if(ok())return Promise.resolve();return urls.reduce(function(p,u){return p.catch(function(){return new Promise(function(res,rej){var s=document.createElement('script');s.src=u;s.onload=function(){ok()?res():rej()};s.onerror=rej;document.head.appendChild(s)})})},Promise.reject())}
function copy(o){return JSON.parse(JSON.stringify(o||{}))}
function today(){var d=new Date();return ''+d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)}
var clean=function(s){return MP.cleanName(s)};
var C=null;
/* members: 방장이 관리하는 명단. seat = 이번 판의 사람 번호(0=방장) */
var N={on:false,host:false,code:'',peer:null,conn:null,ready:false,lastRx:0,hb:null,to:null,tries:0,mem:[],me:0,uid:0};
var S={view:'',set:{},inGame:false,seats:[],me:0,gone:{},solo:false,sub:'',seed:0,rnd:null,gid:0,rdy:{},last:null};
/* 방 코드는 숫자 6자리 — 숫자판만 뜨므로 한글 자판·대소문자·비슷한 글자(5/S, 8/B) 문제가 없습니다. */
function mkCode(){var a=new Uint32Array(6),s='',i;try{crypto.getRandomValues(a)}catch(e){for(i=0;i<6;i++)a[i]=Math.floor(Math.random()*1e9)}for(i=0;i<6;i++)s+=a[i]%10;return s}
function showCode(c){return c.length===6?c.slice(0,3)+' '+c.slice(3):c}
function readCode(v){v=String(v||'');try{v=v.normalize('NFKC')}catch(e){}var m=v.match(/room=([A-Za-z0-9]{5,6})/);return m?m[1].toUpperCase():v.toUpperCase().replace(/[^A-Z0-9]/g,'')}
function okCode(c){return /^\d{6}$|^[A-Z0-9]{5}$/.test(c)}
/* 입력칸: 글자를 조합하는 중에는 건드리지 않고(손대면 휴대폰 키보드에서 글자가 겹침), 6자리가 차면 바로 참가 */
function codeBox(inp,go){var comp=false,last='';
 function digits(v){var m=v.match(/room=(\d{6})/);if(m)return m[1];try{v=v.normalize('NFKC')}catch(e){}return v.replace(/\D/g,'').slice(0,6)}
 function done(){comp=false;var v=digits(inp.value);if(v!==inp.value)inp.value=v;if(v.length<6){last='';return}if(v===last)return;last=v;inp.blur();go()}
 inp.addEventListener('compositionstart',function(){comp=true});
 inp.addEventListener('compositionend',function(){comp=false;setTimeout(done,0)});
 inp.addEventListener('input',function(e){if(comp||e.isComposing){if(digits(inp.value).length===6)inp.blur();return}done()});
 inp.addEventListener('blur',function(){setTimeout(done,0)});
 inp.addEventListener('keydown',function(e){if(e.key==='Enter'){last='';done()}})}
/* 방장이 메신저를 열거나 화면을 껐다 돌아오면 접속 서버에 같은 코드로 바로 다시 등록 */
var hidAt=0;
function wake(){var p=N.peer;if(!N.on||!N.host||!N.opened||!p||p.destroyed)return;var away=hidAt&&Date.now()-hidAt>10000;hidAt=0;try{if(!p.disconnected&&away)p.disconnect();if(p.disconnected)p.reconnect()}catch(e){}}
document.addEventListener('visibilitychange',function(){if(document.hidden)hidAt=Date.now();else wake()});
window.addEventListener('pageshow',wake);window.addEventListener('online',function(){hidAt=1;wake()});
var CK={off:0,best:1e9,n:0,rtt:0};
function now(){return performance.now()+CK.off}
function peerOpts(){var r={debug:0,config:MP.ice()},x=window.NET_PEER_OPTS||{};for(var k in x)r[k]=x[k];return r}

/* ---------- 보내기 (긴 메시지는 나눠서) ---------- */
var pid=0;
function raw(c,o){if(!c||!c.open)return false;try{var s=JSON.stringify(o);if(s.length>4500){var id=++pid,n=Math.ceil(s.length/4500);for(var i=0;i<n;i++)c.send({t:'~',id:id,i:i,n:n,s:s.slice(i*4500,(i+1)*4500)})}else c.send(o);return true}catch(e){return false}}
function unpart(box,d){var b=box[d.id]||(box[d.id]={n:d.n,g:0,a:[]});if(b.a[d.i]==null){b.a[d.i]=d.s;b.g++}if(b.g<b.n)return null;delete box[d.id];try{return JSON.parse(b.a.join(''))}catch(e){return null}}
function toHost(o){return raw(N.conn,o)}
function toAll(o,ex){N.mem.forEach(function(m){if(m.conn&&m!==ex)raw(m.conn,o)})}
function gameAll(o,ex){N.mem.forEach(function(m){if(m.conn&&m!==ex&&m.seat>=0&&!m.wait)raw(m.conn,o)})}

/* ---------- 연결 ---------- */
function stop(){clearInterval(N.hb);clearTimeout(N.to);clearTimeout(N.rt);N.opened=false;N.hb=N.to=null;
 if(N.host)toAll({t:'bye'});else if(N.conn)toHost({t:'bye'});
 var cs=N.mem.map(function(m){return m.conn}).concat([N.conn]),p=N.peer;N.mem=[];N.conn=null;N.peer=null;N.on=false;N.host=false;N.ready=false;N.code='';
 setTimeout(function(){cs.forEach(function(c){if(c)try{c.close()}catch(e){}});if(p)try{p.destroy()}catch(e){}},120)}
function netErr(e){var t=e&&e.type;status(t==='peer-unavailable'?'이 코드의 방을 찾지 못했어요. 숫자가 맞는지, 같은 게임인지, 방장이 방 화면을 켜 두었는지 확인해 주세요':t==='browser-incompatible'?'이 브라우저는 대전 연결을 지원하지 않아요':
 (t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed')?'연결 서버에 닿지 못했어요. 인터넷 연결을 확인해 주세요':'연결 오류가 났어요 ('+(t||'?')+')','err')}
function prep(){return Promise.all([load(PEER_URLS,function(){return!!window.Peer}),MP.relay()])}
function noTool(){status('연결 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요','err');joinOn()}
function joinOn(){var b=$('ptJoin');if(b)b.disabled=false}
function myPick(){return C.pick?C.pick():null}
function host(){stop();CK={off:0,best:1e9,n:0,rtt:0};N.on=true;N.host=true;N.tries=0;N.uid=0;N.mem=[{id:0,name:clean(C.name())||'방장',pick:myPick(),conn:null,seat:-1,rdy:true}];N.me=0;status('방을 여는 중…','wait');renderMem();
 prep().then(function(){if(N.on&&N.host)openRoom()}).catch(noTool)}
function openRoom(){var code=mkCode(),p;N.code=code;try{p=new Peer('rowen-p-'+C.game+'-'+code,peerOpts())}catch(e){status('이 브라우저는 대전 연결을 지원하지 않아요','err');return}N.peer=p;
 p.on('open',function(){if(N.peer!==p)return;if(N.opened){if(S.view==='host')lobbyNote();return}N.opened=true;N.ready=true;$('ptCode').textContent=showCode(code);$('ptQrCap').textContent='휴대폰 카메라로 찍으면 바로 참가';
  load(QR_URLS,function(){return!!window.qrcode}).then(function(){var q=qrcode(0,'M');q.addData(shareLink());q.make();$('ptQr').innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true,alt:'방 참가 QR 코드'})}).catch(function(){$('ptQr').innerHTML='';$('ptQrCap').textContent=''});
  lobbyNote()});
 p.on('connection',function(c){if(N.peer!==p)return;accept(c)});
 p.on('error',function(e){if(N.peer!==p)return;if(e&&e.type==='unavailable-id'&&N.opened)return;if(e&&e.type==='unavailable-id'&&N.tries++<4){try{p.destroy()}catch(x){}openRoom();return}if(e&&e.type==='peer-unavailable'||N.opened)return;if(!S.inGame)netErr(e)});
 p.on('disconnected',function(){if(N.peer!==p||p.destroyed)return;if(N.opened&&S.view==='host')status('접속 서버와 다시 잇는 중…','wait');setTimeout(function(){if(N.peer===p&&!p.destroyed&&p.disconnected){try{p.reconnect()}catch(e){}}},1500)});
 clearInterval(N.hb);N.hb=setInterval(function(){var t=Date.now();N.mem.slice().forEach(function(m){if(!m.conn)return;raw(m.conn,{t:'ping'});if(t-m.rx>40000)gone(m,'timeout')})},4000)}
function accept(c){var m=null,box={},t0=Date.now();
 c.on('open',function(){setTimeout(function(){if(!m)try{c.close()}catch(e){}},15000)});
 c.on('data',function(d){if(!d||typeof d!=='object'||typeof d.t!=='string')return;if(d.t==='~'){d=unpart(box,d);if(!d)return}
  if(!m){if(d.t!=='hello')return;
   if(d.g!==C.game){raw(c,{t:'no',why:'다른 게임의 방이에요'});return}
   if(d.v!==C.ver){raw(c,{t:'no',why:'게임 버전이 달라요. 둘 다 새로고침해 주세요'});return}
   if(N.mem.length>=C.max){raw(c,{t:'no',why:'방이 가득 찼어요 (최대 '+C.max+'명)'});return}
   m={id:++N.uid,name:uniq(clean(d.name)||'손님'),pick:d.pick,conn:c,seat:-1,rdy:false,rx:Date.now(),wait:S.inGame};N.mem.push(m);
   raw(c,{t:'hi',id:m.id,name:m.name,ig:S.inGame});roster();lobbyNote();if(!S.inGame&&S.view==='result')rnote('🤝 '+m.name+' 님이 들어왔어요','ok');else if(S.inGame)toast('👋 '+m.name+' 님이 다음 판을 기다립니다');return}
  m.rx=Date.now();fromGuest(m,d)});
 function end(){if(m)gone(m,'close')}c.on('close',end);c.on('error',end)}
function uniq(n){var k=n,i=2;while(N.mem.some(function(x){return x.name===k}))k=n.slice(0,10)+i++;return k}
function gone(m,why){var i=N.mem.indexOf(m);if(i<0)return;N.mem.splice(i,1);try{m.conn.close()}catch(e){}
 if(S.inGame&&m.seat>=0&&!m.wait){toAll({t:'left',s:m.seat});seatLeft(m.seat)}
 roster();if(!S.inGame){lobbyNote();if(S.view==='result')rnote(m.name+' 님이 나갔어요','err')}}
function join(code){stop();code=readCode(code);N.tries=0;if(!okCode(code)){status('방 코드 숫자 6자리를 넣어 주세요','err');joinOn();return}
 N.on=true;N.host=false;N.code=code;CK={off:0,best:1e9,n:0,rtt:0};status('방을 찾는 중…','wait');
 prep().then(function(){if(!N.on||N.host||N.code!==code)return;var p;try{p=new Peer(peerOpts())}catch(e){status('이 브라우저는 대전 연결을 지원하지 않아요','err');joinOn();return}N.peer=p;
  function dial(){if(N.peer!==p||N.ready||p.destroyed)return;var o=N.conn;N.conn=null;if(o)try{o.close()}catch(e){}if(p.disconnected)return;bind(p.connect('rowen-p-'+C.game+'-'+code,{reliable:true,serialization:'json'}))}
  p.on('open',function(){if(N.peer!==p||N.conn)return;dial();
   N.to=setTimeout(function(){if(N.peer===p&&!N.ready){status(MP.failMsg(),'err');stop();joinOn()}},25000)});
  p.on('error',function(e){if(N.peer!==p||N.ready)return;if(e&&e.type==='peer-unavailable'&&N.tries++<1){clearTimeout(N.rt);N.rt=setTimeout(dial,1000);status('아직 방이 안 보여요 — 다시 찾는 중… 숫자가 맞는지도 확인해 주세요','wait');return}netErr(e);stop();joinOn()})}).catch(noTool)}
function bind(c){var box={};N.conn=c;
 c.on('open',function(){if(N.conn!==c)return;N.lastRx=Date.now();raw(c,{t:'hello',name:C.name(),v:C.ver,g:C.game,pick:myPick()});
  for(var i=0;i<6;i++)setTimeout(ck,250+i*300);var k=0;clearInterval(N.hb);N.hb=setInterval(function(){if(N.conn!==c)return;if(++k%2)ck();else raw(c,{t:'ping'});if(Date.now()-N.lastRx>40000)hostLost()},3000)});
 c.on('data',function(d){if(N.conn!==c)return;N.lastRx=Date.now();if(!d||typeof d!=='object'||typeof d.t!=='string')return;if(d.t==='~'){d=unpart(box,d);if(!d)return}fromHost(d)});
 c.on('close',function(){if(N.conn===c)hostLost()});c.on('error',function(){if(N.conn===c)hostLost()})}
function ck(){toHost({t:'ck',a:performance.now()})}
function hostLost(){var was=N.ready;clearInterval(N.hb);clearTimeout(N.to);N.conn=null;N.ready=false;
 if(!was){status('연결하지 못했어요. 같은 코드로 다시 시도해 보세요','err');stop();joinOn();return}
 var p=N.peer;N.peer=null;N.on=false;if(p)try{p.destroy()}catch(e){}
 if(S.inGame){goSolo();return}
 if(S.view==='result'){rnote('방장이 방을 닫았어요','err');$('ptAgain').disabled=true;return}
 view('join');status('방장이 방을 닫았어요','err')}
function goSolo(){if(S.solo)return;S.solo=true;S.sub='방장 연결이 끊긴 뒤부터';toast('방장과 연결이 끊겼어요 — 남은 자리는 AI가 이어서 합니다',3200);
 S.seats.forEach(function(x,i){if(i!==S.me)S.gone[i]=true});if(C.onSolo)C.onSolo();kick()}
function seatLeft(s){if(S.gone[s])return;S.gone[s]=true;var nm=S.seats[s]?S.seats[s].name:'';if(!S.left)S.left=[];S.left.push(nm);toast('🚪 '+nm+' 님이 나갔어요 — AI가 이어받습니다');if(C.onLeave)C.onLeave(s,nm);kick()}

/* ---------- 메시지 ---------- */
function fromGuest(m,d){
 if(d.t==='ck'){raw(m.conn,{t:'ck',a:d.a,b:performance.now()});return}
 if(d.t==='ping')return;
 if(d.t==='bye'){gone(m,'bye');return}
 if(d.t==='pick'){m.pick=d.v;roster();return}
 if(d.t==='rdy'){m.rdy=!!d.v;roster();return}
 if(!S.inGame||m.seat<0||m.wait||S.gone[m.seat]||d.g!==S.gid)return;
 if(d.t==='dq'){commit(d.k,d.v,m.seat);return}
 if(d.t==='m'){if(!d.o)gameAll({t:'m',f:m.seat,d:d.d,g:S.gid},m);if(C.onMsg)C.onMsg(d.d,m.seat);return}}
function fromHost(d){
 if(d.t==='ping')return;
 if(d.t==='ck'){var t=performance.now(),r=t-d.a;CK.n++;if(r<CK.best*1.15+4||CK.n%20===0){var o=d.b+r/2-t;if(CK.best>1e8||r<CK.best)CK.off=o;else CK.off+=(o-CK.off)*.15;CK.best=Math.min(CK.best*1.02,r);}CK.rtt=r;return}
 if(d.t==='no'){status(d.why||'들어갈 수 없는 방이에요','err');N.ready=false;stop();joinOn();return}
 if(d.t==='hi'){clearTimeout(N.to);N.ready=true;N.me=d.id;view('guest');status(d.ig?'지금 게임 중이에요 — 끝나면 자동으로 들어갑니다':'방에 들어왔어요 — 방장이 시작하기를 기다리는 중…','ok wait');return}
 if(d.t==='ro'){N.mem=d.l;S.set=d.set||{};S.rm=d.ig;renderMem();renderOpts();if(!d.ig&&!S.inGame&&S.view==='guest')status('방에 들어왔어요 — 방장이 시작하기를 기다리는 중…','ok wait');return}
 if(d.t==='bye'){hostLost();return}
 if(d.t==='start'){S.set=d.set||{};begin(d.seats,d.me,d.seed>>>0,d.gid,d.at);return}
 if(d.t==='lobby'){if(S.inGame)return;view('guest');status('방장이 대기실로 돌아왔어요 — 시작을 기다리는 중…','ok wait');return}
 if(!S.inGame||d.g!=null&&d.g!==S.gid)return;
 if(d.t==='left'){seatLeft(d.s);return}
 if(d.t==='dc'){DV[d.k]={v:d.v};settle(d.k);return}
 if(d.t==='m'&&C.onMsg)C.onMsg(d.d,d.f)}
function roster(){if(!N.host)return;var l=N.mem.map(function(m){return{id:m.id,name:m.name,pick:m.pick,rdy:!!m.rdy,wait:!!m.wait}});toAll({t:'ro',l:l,set:S.set,ig:S.inGame});renderMem();renderStart()}
/* 게임 메시지: send=모두에게(방장이 전달), sendHost=방장에게만, sendTo=방장→한 사람 */
function send(o){if(!S.inGame||S.solo)return;if(N.host)gameAll({t:'m',f:S.me,d:o,g:S.gid});else toHost({t:'m',d:o,g:S.gid})}
function sendHost(o){if(!S.inGame||S.solo)return;if(N.host){if(C.onMsg)C.onMsg(o,S.me)}else toHost({t:'m',d:o,o:1,g:S.gid})}
function sendTo(s,o){if(!S.inGame||!N.host)return;N.mem.forEach(function(m){if(m.conn&&m.seat===s&&!m.wait)raw(m.conn,{t:'m',f:S.me,d:o,g:S.gid})})}

/* ---------- 결정 순서 맞추기: 모든 결정은 방장이 확정하고 모두가 같은 값을 받는다 ---------- */
var DV={},W={};
function decide(k,owner,o){return new Promise(function(res){var w={k:k,ow:owner,o:o||{},res:res,t0:Date.now(),run:false};W[k]=w;if(DV[k]){settle(k);return}arm(w)})}
function mine(w){return w.ow===S.me&&S.me>=0}
function arm(w){if(W[w.k]!==w)return;clearTimeout(w.tm);var ms=w.o.ms||60000,gid=S.gid;
 if(mine(w)){if(!w.run){w.run=true;Promise.resolve(w.o.local()).then(function(v){if(S.gid===gid&&W[w.k]===w&&!w.sent)submit(w,v)})}
  w.tm=setTimeout(function(){if(W[w.k]!==w||w.sent)return;if(w.o.cancel)w.o.cancel();Promise.resolve(w.o.ai()).then(function(v){if(!w.sent)submit(w,v)})},ms)}
 else if(boss()){if(w.ow<0||S.gone[w.ow])Promise.resolve().then(function(){return W[w.k]===w&&!DV[w.k]?w.o.ai():null}).then(function(v){if(S.gid===gid&&W[w.k]===w&&!DV[w.k])commit(w.k,v)});
  else w.tm=setTimeout(function(){if(W[w.k]===w)Promise.resolve(w.o.ai()).then(function(v){commit(w.k,v)})},ms+7000)}
 waitUI()}
function boss(){return N.host||S.solo}
function submit(w,v){w.sent=true;if(boss())commit(w.k,v);else toHost({t:'dq',k:w.k,v:v,g:S.gid})}
function commit(k,v){if(DV[k]||!S.inGame)return;v=v===undefined?null:v;DV[k]={v:v};if(N.host&&!S.solo)gameAll({t:'dc',k:k,v:v,g:S.gid});settle(k)}
function settle(k){var w=W[k];if(!w)return;delete W[k];DV[k].u=1;clearTimeout(w.tm);if(mine(w)&&!w.sent&&w.o.cancel){w.sent=true;w.o.cancel()}waitUI();w.res(copyV(DV[k].v))}
/* 아직 화면에 반영하지 못한 결정 수 — 뒤처진 기기가 속도를 올려 따라잡는 데 씁니다 */
function behind(){var n=0;for(var k in DV)if(!DV[k].u)n++;return n}
function copyV(v){return v==null||typeof v!=='object'?v:JSON.parse(JSON.stringify(v))}
function kick(){Object.keys(W).forEach(function(k){arm(W[k])})}
var wuT=0;
function waitUI(){clearInterval(wuT);var e=$('ptw');if(!e)return;function f(){var ks=S.inGame?Object.keys(W):[],my=null,ot=[];ks.forEach(function(k){var w=W[k];if(w.o.quiet)return;if(mine(w)&&!w.sent)my=w;else if(w.ow>=0&&!S.gone[w.ow]&&!mine(w))ot.push(w)});
  if(!my&&!ot.length){e.className='';return}
  var w=my||ot[0],left=Math.max(0,Math.ceil(((w.o.ms||60000)-(Date.now()-w.t0))/1000));
  if(my){e.textContent='⏳ 내 차례 · '+left+'초';e.className=left<=20?'on hot':''}
  else{var nm=ot.map(function(x){return S.seats[x.ow].name});e.textContent=(nm.length>2?nm.length+'명':nm.join(', '))+' 님을 기다리는 중 · '+left+'초';e.className=Date.now()-w.t0>2500?'on':''}}
 f();if(S.inGame&&Object.keys(W).length)wuT=setInterval(f,500)}

/* ---------- 시작/끝 ---------- */
function start(){if(!N.host||N.mem.length<(C.min||2))return;var hs=N.mem.slice(0,C.max),seats=hs.map(function(m){return{name:m.name,pick:m.pick}}),seed=rnd32(),gid=++S.gid,at=performance.now()+(C.lead||1200);
 N.mem.forEach(function(m){m.wait=false;m.rdy=m.id===0;m.seat=-1});hs.forEach(function(m,i){m.seat=i});
 hs.forEach(function(m,i){if(m.conn)raw(m.conn,{t:'start',seats:seats,me:i,seed:seed,gid:gid,at:at,set:S.set})});begin(copyV(seats),0,seed,gid,at);roster()}
function begin(seats,me,seed,gid,at){DV={};W={};S.seats=seats;S.me=me;S.seed=seed;S.gid=gid;S.gone={};S.solo=false;S.sub='';S.left=[];S.inGame=true;S.rnd=MP.rng(seed);S.rdy={};hide();waitUI();exitUI();
 C.onStart({seats:seats,me:me,seed:seed,host:N.host,settings:copy(S.set),at:at,rng:MP.rng(seed^0x5bd1e995)})}
function exitUI(){var x=$('pte');if(!x)return;x.className=S.inGame&&C.exit?'on':'';if(C.exit)x.style.cssText=C.exit}
var alT=0;function askLeave(){if(Date.now()-alT<3000){alT=0;leave();return}alT=Date.now();toast('🚪 한 번 더 누르면 방에서 나가요',2600)}
function leave(){var ig=S.inGame;S.inGame=false;W={};waitUI();exitUI();stop();hide();if(C.onExit)C.onExit(ig)}
function shareLink(){return (C.url||location.href.split('?')[0].split('#')[0])+'?room='+N.code}

/* ---------- UI ---------- */
var CSS='#ptx{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(12,8,20,.74);-webkit-user-select:none;user-select:none;touch-action:manipulation;font-family:inherit}'+
'#ptx *{box-sizing:border-box}'+
'#ptx .mp-card{width:min(460px,100%);max-height:100%;overflow:auto;background:linear-gradient(#f8ecd0,#ecd9ab);border:3px solid #6b4520;border-radius:16px;box-shadow:0 0 0 3px #e0b34a inset,0 12px 34px #000a;padding:16px 14px;color:#2b1d12;font-size:14px;line-height:1.55;text-align:left}'+
'#ptx h2{margin:0 0 2px;text-align:center;font-size:24px;color:#6b2a1e}#ptx .mp-en{text-align:center;font-size:11px;letter-spacing:.3em;color:#9a6b1c;margin-bottom:6px}'+
'#ptx p.mp-lead{text-align:center;margin:4px 0 8px;color:#4a3420}'+
'#ptx .mp-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0}'+
'#ptx button{font:inherit;cursor:pointer;color:#2b1d12}'+
'#ptx .mp-btn{padding:9px 15px;border-radius:11px;border:2px solid #6b4520;background:#fffaf0;font-size:15px;font-weight:700;box-shadow:0 3px 0 #6b4520;text-decoration:none;display:inline-block;color:#2b1d12}'+
'#ptx .mp-btn.pri{background:linear-gradient(#ffe08a,#e0b34a)}#ptx .mp-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #6b4520}#ptx .mp-btn:disabled{opacity:.5}'+
'#ptx label.mp-nm{display:flex;gap:8px;align-items:center;font-weight:700;margin:6px 0}'+
'#ptx label.mp-nm input{flex:1;min-width:0;font:inherit;font-size:16px;padding:7px 10px;border-radius:9px;border:2px solid #6b4520;background:#fffaf0;color:#2b1d12;-webkit-user-select:text;user-select:text}'+
'#ptx #ptIn{letter-spacing:.16em;font-size:24px;font-weight:700;text-align:center}#ptx #ptIn::placeholder{font-size:15px;letter-spacing:0;font-weight:400;opacity:.6}'+
'#ptx .mp-code{text-align:center;margin:4px 0}#ptx .mp-code small{display:block;font-size:12.5px;color:#6b5236}'+
'#ptx .mp-code b{display:block;font-size:44px;letter-spacing:.1em;white-space:nowrap;font-variant-numeric:lining-nums tabular-nums;color:#4a2470;line-height:1.15;font-weight:900;-webkit-user-select:all;user-select:all}'+
'#ptx .mp-qr{width:148px;height:148px;margin:4px auto 2px;border-radius:10px;overflow:hidden;background:#fff;border:2px solid #6b4520}#ptx .mp-qr:empty{display:none}#ptx .mp-qr svg{display:block;width:100%;height:100%}'+
'#ptx .mp-cap{text-align:center;font-size:12px;color:#6b5236}'+
'#ptx .mp-st{text-align:center;font-weight:700;min-height:1.6em;margin:8px 0 4px;color:#4a3420}'+
'#ptx .mp-st.wait:after{content:"";display:inline-block;width:.7em;height:.7em;margin-left:7px;border:2px solid #9a6b1c;border-top-color:transparent;border-radius:50%;animation:ptspin 1s linear infinite;vertical-align:-1px}'+
'#ptx .mp-st.ok{color:#2f7a2a}#ptx .mp-st.err{color:#b8392b}@keyframes ptspin{to{transform:rotate(360deg)}}'+
'#ptx .mp-sub{font-weight:700;color:#6b2a1e;margin:10px 0 4px;text-align:center}'+
'#ptx .mp-opt{margin:6px 0}#ptx .mp-opt>div{font-weight:700;font-size:13px;color:#6b5236;margin-bottom:3px}'+
'#ptx .mp-chips{display:flex;flex-wrap:wrap;gap:6px}'+
'#ptx .mp-chip{padding:6px 10px;border-radius:999px;border:2px solid #6b4520;background:#fffaf0;font-size:13.5px;font-weight:700;line-height:1.25;text-align:center}'+
'#ptx .mp-chip small{display:block;font-weight:400;font-size:11px;color:#6b5236}'+
'#ptx .mp-chip.on{background:linear-gradient(#fff3c4,#ffe08a);box-shadow:0 0 0 2px #e0b34a}#ptx .mp-chip:disabled{opacity:1;cursor:default}'+
'#ptx .mp-note{text-align:center;font-size:13px;color:#4a3420;margin:4px 0}'+
'#ptx details{font-size:13px;margin-top:8px;color:#4a3420}#ptx summary{cursor:pointer;font-weight:700;color:#6b2a1e}#ptx details ul{padding-left:1.2em;margin:4px 0}'+
'#ptx .mp-hide,#ptx.mp-hide{display:none!important}'+
'#ptx .mp-res h3{margin:0;text-align:center;font-size:30px;color:#6b2a1e}#ptx .mp-res .mp-rsub{text-align:center;color:#6b5236;font-size:13.5px}'+
'#ptx .mp-big{text-align:center;font-size:38px;font-weight:900;color:#9a6b1c;margin:0 0 4px}'+
'#ptx dl{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:6px 2px;font-size:14px}#ptx dt{color:#6b5236}#ptx dd{margin:0;font-weight:700;text-align:right}'+
'#ptx pre{white-space:pre-wrap;word-break:break-all;background:#fffaf0;border:2px dashed #9a6b1c;border-radius:10px;padding:9px;font-size:12px;line-height:1.5;max-height:160px;overflow:auto;margin:6px 0;font-family:inherit;-webkit-user-select:text;user-select:text}'+
'#ptt{position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:2147483001;background:#2b1d12ee;color:#fbefd2;border:2px solid #e0b34a;border-radius:12px;padding:9px 16px;font-size:15px;font-weight:700;max-width:88vw;text-align:center;opacity:0;transition:opacity .25s;pointer-events:none;font-family:inherit}#ptt.on{opacity:1}'+
'.mpv{margin-top:10px;padding:14px 16px;border-radius:12px;background:#fffaf0;border:3px solid #4f8f3a;color:#2b1d12;text-align:left;font-size:14.5px;line-height:1.6}.mpv.bad{border-color:#b8392b}'+
'.mpv .mpv-h{font-size:20px;font-weight:700;margin-bottom:8px;color:#3f7a2c}.mpv.bad .mpv-h{color:#b8392b}'+
'.mpv dl{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:0}.mpv dt{color:#6b5236}.mpv dd{margin:0;font-weight:700}'+
'.mpv ul{margin:10px 0 0;padding-left:1.2em;font-size:14px}.mpv li.x{color:#b8392b}.mpv li.w{color:#a5670f}.mpv li.o{color:#3f7a2c}'+
'#ptx .pt-mem{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0}'+
'#ptx .pt-m{padding:5px 11px;border-radius:999px;border:2px solid #6b4520;background:#fffaf0;font-weight:700;font-size:13.5px}#ptx .pt-m.me{background:#ffe9a8}#ptx .pt-m small{font-weight:400;color:#6b5236;margin-left:4px}#ptx .pt-m.off{opacity:.6;border-style:dashed}'+
'#ptx table{width:100%;border-collapse:collapse;font-size:13.5px;margin:6px 0}#ptx td{padding:4px 5px;border-bottom:1px solid #cbb27d}#ptx tr.me td{background:#ffe9a8;font-weight:700}#ptx td:last-child{text-align:right}'+
'#ptw{position:fixed;left:50%;top:max(6px,var(--tl-sat,env(safe-area-inset-top)));transform:translateX(-50%);z-index:2147482000;background:#2b1d12e6;color:#fbefd2;border:1.5px solid #e0b34a;border-radius:999px;padding:4px 13px;font-size:13px;font-weight:700;max-width:86vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0;transition:opacity .25s;pointer-events:none;font-family:inherit}#ptw.on{opacity:1}#ptw.hot{background:#8d2a1ce6}'+
'#pte{position:fixed;z-index:2147481000;display:none;font-weight:700;font-size:12.5px;line-height:1;font-family:inherit;padding:8px 11px;border-radius:999px;border:1.5px solid #e0b34a;background:#2b1d12d9;color:#fbefd2;cursor:pointer;touch-action:manipulation}#pte.on{display:block}';
var built=false;
function build(){if(built)return;built=true;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 var o=document.createElement('div');o.id='ptx';o.className='mp-hide';
 o.innerHTML='<div class="mp-card">'+
 '<div id="ptLobby"><h2>👥 친구들과 대전</h2><div class="mp-en">PARTY ROOM · ROOM CODE</div>'+
 '<p class="mp-lead" id="ptLead"></p>'+
 '<label class="mp-nm">내 이름 <input id="ptName" maxlength="12" placeholder="이름을 입력하세요" autocomplete="off"></label><div id="ptMine"></div>'+
 '<div class="mp-row" id="ptPick"><button class="mp-btn pri" id="ptHost">🏰 방 만들기</button><button class="mp-btn" id="ptJoinT">🔑 코드로 참가</button></div>'+
 '<div id="ptHostV" class="mp-hide"><div class="mp-code"><small>방 코드 — 친구들에게 알려주세요</small><b id="ptCode">·····</b></div><div class="mp-qr" id="ptQr"></div><div class="mp-cap" id="ptQrCap"></div>'+
 '<div class="mp-row"><button class="mp-btn" id="ptCopyCode">코드 복사</button><button class="mp-btn" id="ptCopyLink">참가 링크 복사</button></div></div>'+
 '<div id="ptJoinV" class="mp-hide"><label class="mp-nm">방 코드 <input id="ptIn" type="tel" inputmode="numeric" pattern="[0-9 ]*" autocomplete="off" placeholder="숫자 6자리"></label><div class="mp-row"><button class="mp-btn pri" id="ptJoin">참가하기</button></div></div>'+
 '<div id="ptMemV" class="mp-hide"><div class="mp-sub" id="ptMemT"></div><div class="pt-mem" id="ptMem"></div></div>'+
 '<div class="mp-st" id="ptSt" role="status"></div>'+
 '<div id="ptSet" class="mp-hide"><div class="mp-sub" id="ptSetT"></div><div id="ptOpts"></div><div class="mp-row" id="ptStartR"><button class="mp-btn pri" id="ptStart">⚔ 시작</button></div></div>'+
 '<div class="mp-row"><button class="mp-btn" id="ptBack">↩ 나가기</button></div>'+
 '<details><summary>친구 대전 안내</summary><ul id="ptRules"></ul></details></div>'+
 '<div id="ptRes" class="mp-res mp-hide"><h3 id="ptRT"></h3><div class="mp-rsub" id="ptRS"></div><div class="mp-big" id="ptRB"></div><div id="ptRK"></div><dl id="ptRD"></dl><pre id="ptRec"></pre>'+
 '<div class="mp-row"><button class="mp-btn pri" id="ptCopy">기록 복사하기</button><a class="mp-btn" id="ptVer" target="_blank" rel="noopener">점수 검증기</a></div>'+
 '<div class="mp-st" id="ptRN" role="status"></div><div class="mp-row"><button class="mp-btn" id="ptAgain"></button><button class="mp-btn" id="ptLob">설정 바꾸기</button><button class="mp-btn" id="ptLeave">방 나가기</button></div></div></div>';
 document.body.appendChild(o);['ptt','ptw'].forEach(function(i){var t=document.createElement('div');t.id=i;document.body.appendChild(t)});
 var x=document.createElement('button');x.id='pte';x.type='button';x.textContent='🚪 나가기';var xt=0;document.body.appendChild(x);
 x.addEventListener('click',function(e){e.stopPropagation();if(Date.now()-xt<3000){xt=0;x.textContent='🚪 나가기';leave();return}xt=Date.now();x.textContent='한 번 더 누르면 나가요';setTimeout(function(){x.textContent='🚪 나가기'},3000)});
 ['pointerdown','touchstart','mousedown'].forEach(function(ev){x.addEventListener(ev,function(e){e.stopPropagation()},{passive:true})});
 ['pointerdown','pointerup','pointermove','mousedown','mouseup','click','touchstart','touchend','touchmove','wheel','keydown','keyup','contextmenu'].forEach(function(ev){o.addEventListener(ev,function(e){e.stopPropagation()},{passive:true})});
 $('ptName').addEventListener('input',function(e){C.setName(clean(e.target.value))});
 $('ptHost').onclick=function(){C.setName(clean($('ptName').value));$('ptCode').textContent='·····';$('ptQr').innerHTML='';$('ptQrCap').textContent='';N.on=true;N.host=true;view('host');host()};
 $('ptJoinT').onclick=function(){view('join');status('','');setTimeout(function(){$('ptIn').focus()},50)};
 $('ptJoin').onclick=function(){C.setName(clean($('ptName').value));$('ptJoin').disabled=true;join($('ptIn').value)};
 codeBox($('ptIn'),function(){$('ptJoin').disabled=false;$('ptJoin').click()});
 $('ptCopyCode').onclick=function(){if(N.code)clip(N.code,$('ptCopyCode'),'코드 복사')};$('ptCopyLink').onclick=function(){if(N.code)clip(shareLink(),$('ptCopyLink'),'참가 링크 복사')};
 $('ptStart').onclick=start;$('ptBack').onclick=leave;$('ptLeave').onclick=leave;$('ptCopy').onclick=function(){clip($('ptRec').textContent,$('ptCopy'),'기록 복사하기')};
 $('ptAgain').onclick=function(){if(N.host)start();else if(N.ready){S.iRdy=!S.iRdy;toHost({t:'rdy',v:S.iRdy});againUI()}};
 $('ptLob').onclick=function(){if(!N.host)return;toAll({t:'lobby'});view('host');$('ptCode').textContent=showCode(N.code);lobbyNote()}}
function view(v){build();S.view=v;$('ptx').classList.remove('mp-hide');var r=v==='result';$('ptLobby').classList.toggle('mp-hide',r);$('ptRes').classList.toggle('mp-hide',!r);if(r)return;
 function h(i,x){$(i).classList.toggle('mp-hide',x)}h('ptPick',v!=='pick');h('ptHostV',v!=='host');h('ptJoinV',v!=='join');var inr=v==='host'||v==='guest';h('ptMemV',!inr);h('ptSet',!inr);h('ptStartR',v!=='host');
 $('ptSetT').textContent=v==='host'?'게임 설정 (방장)':'방장이 고르는 게임 설정';$('ptName').value=C.name();$('ptName').disabled=inr;$('ptJoin').disabled=false;if(v==='pick')status('','');renderMine();if(inr){renderMem();renderOpts();renderStart()}}
function hide(){if(built)$('ptx').classList.add('mp-hide');S.view=''}
function status(t,k){build();$('ptSt').textContent=t;$('ptSt').className='mp-st '+(k||'')}
function rnote(t,k){$('ptRN').textContent=t;$('ptRN').className='mp-st '+(k||'')}
function lobbyNote(){if(!N.host||S.view!=='host')return;var n=N.mem.length;if(!N.ready)return;status(n<(C.min||2)?'친구를 기다리는 중…':n>=C.max?'방이 가득 찼어요. 시작해 보세요!':'모였으면 시작하세요 — 더 들어올 수 있어요',n<(C.min||2)?'wait':'ok');renderStart()}
function renderMem(){if(!built)return;$('ptMemT').textContent='방에 있는 사람 '+N.mem.length+' / '+C.max+'명';
 $('ptMem').innerHTML=N.mem.map(function(m,i){var pk=C.pickText&&m.pick!=null?C.pickText(m.pick):'';return'<span class="pt-m'+(m.id===N.me?' me':'')+(m.wait?' off':'')+'">'+(i===0?'👑 ':'')+esc(m.name)+(pk?'<small>'+esc(pk)+'</small>':'')+'</span>'}).join('');if(S.view==='result')againUI()}
function renderStart(){if(!built||!N.host)return;var n=N.mem.length,b=$('ptStart'),ok=N.ready&&n>=(C.min||2);b.disabled=!ok;b.textContent=ok?'⚔ '+n+'명으로 시작':'친구가 들어오면 시작할 수 있어요';if(S.view==='result')againUI()}
function seatText(){if(!C.fill)return'';return C.fill(N.mem.length,S.set)||''}
function chips(L,cur,h,cls){return'<div class="mp-chips">'+L.map(function(it){return'<button type="button" class="mp-chip'+(cur===it.v?' on':'')+'" data-v="'+esc(JSON.stringify(it.v))+'"'+(h?'':' disabled')+' '+cls+'>'+esc(it.t)+(it.d?'<small>'+esc(it.d)+'</small>':'')+'</button>'}).join('')+'</div>'}
function each(box,f){Array.prototype.forEach.call(box.querySelectorAll('.mp-chip'),f)}
function renderMine(){var L=C.mine||[],box=$('ptMine');box.innerHTML=L.map(function(m,i){return'<div class="mp-opt"><div>'+esc(m.label)+'</div>'+chips(typeof m.items==='function'?m.items():m.items,m.get(),true,'data-m="'+i+'"')+'</div>'}).join('');
 each(box,function(b){b.onclick=function(){L[+b.dataset.m].set(JSON.parse(b.dataset.v));renderMine();if(N.host&&N.mem[0]){N.mem[0].pick=myPick();roster()}else if(N.ready)toHost({t:'pick',v:myPick()})}})}
function renderOpts(){if(!built)return;var h=N.host&&S.view==='host',html='';(C.options||[]).forEach(function(o){if(S.set[o.key]==null)S.set[o.key]=o.def!=null?o.def:o.items[0].v;html+='<div class="mp-opt"><div>'+esc(o.label)+'</div>'+chips(o.items,S.set[o.key],h,'data-k="'+esc(o.key)+'"')+'</div>'});
 var ft=seatText();$('ptOpts').innerHTML=html+(ft?'<div class="mp-note">'+esc(ft)+'</div>':'');if(h)each($('ptOpts'),function(b){b.onclick=function(){S.set[b.dataset.k]=JSON.parse(b.dataset.v);roster();renderOpts()}})}
function clip(s,btn,label){function done(){btn.textContent='✔ 복사됨';setTimeout(function(){btn.textContent=label},1500)}
 function fb(){var ta=document.createElement('textarea');ta.value=s;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done()}catch(e){}ta.remove()}
 if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(s).then(done,fb);else fb()}
var toastT=0;function toast(t,ms){build();var e=$('ptt');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){e.classList.remove('on')},ms||2400)}

/* ---------- 결과 + 서명 기록 ---------- */
function resText(p){return p.rk?p.rk+'위 / '+p.of+'명':({W:'승리',L:'패배',D:'무승부'}[p.res]||'?')}
function optText(set){return (C.options||[]).map(function(o){var it=o.items.filter(function(x){return x.v===set[o.key]})[0];return o.label+': '+(it?it.t:set[o.key])}).join(' · ')}
function gameOver(r){
 /* r:{rk,of | res:'W'|'L'|'D', why, big, title, rows:[[k,v]], lines:[], stats:{}, table:[[순위,이름,값,나?]], ai:AI 수} */
 if(!S.inGame)return'';S.inGame=false;W={};waitUI();exitUI();S.iRdy=false;
 var me=S.seats[S.me]||{name:C.name()},others=S.seats.filter(function(x,i){return i!==S.me}).map(function(x){return x.name});
 var sub=S.sub||(S.left&&S.left.length?S.left.join(', ')+' 님이 나간 뒤':'');
 var p={v:1,g:C.game,n:me.name,o:others,ai:r.ai||0,rk:r.rk||0,of:r.of||0,res:r.res||'',why:r.why||'',set:copy(S.set),st:r.stats||{},sub:sub,h:S.me===0?1:0,d:today(),x:Math.random().toString(36).slice(2,8)};
 var body=MP.b64e(JSON.stringify(p)),code=C.codeKey+'.'+body+'.'+MP.sign(C.salt,body),ot=optText(S.set);
 var L=[C.emoji+' '+C.title+' 친구 대전 기록','👤 이름: '+me.name,'👥 함께한 사람: '+(others.join(', ')||'없음')+(r.ai?' (AI '+r.ai+'명)':'')];if(ot)L.push('⚙️ '+ot);
 L.push('🏁 결과: '+resText(p)+(r.why?' ('+r.why+')':''));(r.lines||[]).forEach(function(l){L.push(l)});if(sub)L.push('⚠️ '+sub+' AI가 이어받음');
 L.push('📅 '+p.d.slice(0,4)+'-'+p.d.slice(4,6)+'-'+p.d.slice(6),'🔐 검증코드: '+code,'검증기: '+C.verify);
 view('result');$('ptRT').textContent=r.title||(p.rk?(p.rk===1?'🥇 1위!':p.rk===2?'🥈 2위':p.rk===3?'🥉 3위':p.rk+'위'):p.res==='W'?'⚜ 승리! ⚜':p.res==='L'?'패배':'무승부');
 $('ptRS').textContent=me.name+' · 사람 '+S.seats.length+'명'+(r.ai?' + AI '+r.ai+'명':'')+(r.why?' · '+r.why:'');$('ptRB').textContent=r.big||'';$('ptRB').classList.toggle('mp-hide',!r.big);
 $('ptRK').innerHTML=r.table?'<table>'+r.table.map(function(x){return'<tr'+(x[3]?' class="me"':'')+'><td>'+esc(x[0])+'</td><td>'+esc(x[1])+'</td><td>'+esc(x[2])+'</td></tr>'}).join('')+'</table>':'';
 $('ptRD').innerHTML=(r.rows||[]).map(function(x){return'<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('');$('ptRec').textContent=L.join('\n');$('ptVer').href=C.verify;$('ptLob').classList.toggle('mp-hide',!N.host);rnote(N.ready?'':'방 연결이 끊어졌어요',N.ready?'':'err');
 if(N.host){N.mem.forEach(function(m){m.wait=false;m.seat=-1});roster()}againUI();return L.join('\n')}
function againUI(){var b=$('ptAgain');if(!b)return;if(!N.ready){b.disabled=true;b.textContent='⚔ 한 판 더';return}
 if(N.host){var g=N.mem.length-1,r=N.mem.filter(function(m){return m.id!==0&&m.rdy}).length;b.disabled=g<(C.min||2)-1;b.textContent='⚔ 한 판 더'+(g?' (준비 '+r+'/'+g+')':'')}
 else{b.disabled=false;b.textContent=S.iRdy?'✔ 준비 완료 — 방장을 기다리는 중':'⚔ 한 판 더 준비'}}

/* ---------- 점수검증기용 ---------- */
function verify(text,v){var re=new RegExp(v.codeKey+'\\.([A-Za-z0-9_-]+)\\.([0-9A-Z]{22})'),m=re.exec(String(text).replace(/\s+/g,''));if(!m)return null;
 var p,bad=[],warn=[],good=[];try{p=JSON.parse(MP.b64d(m[1]))}catch(e){return'<div class="mpv bad"><div class="mpv-h">확인할 수 없음</div>코드가 깨져 있어 읽을 수 없습니다.</div>'}
 if(MP.sign(v.salt,m[1])!==m[2])bad.push('서명이 맞지 않습니다. 코드의 일부가 바뀌었거나 직접 만든 가짜 코드입니다.');else good.push('서명 일치 — 기록이 바뀌지 않았습니다.');
 var rankOk=Number.isInteger(p.rk)&&p.rk>=1&&Number.isInteger(p.of)&&p.rk<=p.of,resOk=/^[WLD]$/.test(p.res||'');
 if(p.g!==v.game||!(rankOk||resOk)||!Array.isArray(p.o))bad.push('이 게임의 대전 코드가 아니거나 형식이 맞지 않습니다.');
 if(v.check&&!bad.length){try{var c=v.check(p)||{};['bad','warn','good'].forEach(function(k){(c[k]||[]).forEach(function(x){(k==='bad'?bad:k==='warn'?warn:good).push(x)})})}catch(e){bad.push('기록을 다시 확인하는 중 오류가 났습니다.')}}
 if(p.sub)warn.push(p.sub+' AI가 이어받은 판입니다.');var ok=!bad.length,d=String(p.d||'');
 var rows=[['종류','👥 친구 대전 (사람 '+((p.o||[]).length+1)+'명'+(p.ai?' + AI '+p.ai+'명':'')+')'],['이름',p.n],['함께한 사람',(p.o||[]).join(', ')||'없음']].concat(v.setRows?v.setRows(p.set||{}):[]).concat([['결과',resText(p)+(p.why?' ('+p.why+')':'')]]).concat(v.statRows?v.statRows(p):[]).concat([['날짜',d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)]]);build();
 function li(a,k){return a.map(function(x){return'<li class="'+k+'">'+esc(x)+'</li>'}).join('')}
 return'<div class="mpv '+(ok?'':'bad')+'"><div class="mpv-h">'+(ok?(warn.length?'✔ 진짜 대전 기록 (참고 사항 있음)':'✔ 진짜 대전 기록입니다'):'✘ 위조 또는 변조 의심')+'</div><dl>'+rows.map(function(x){return'<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('')+'</dl><ul>'+li(bad,'x')+li(warn,'w')+(ok?li(good,'o'):'')+'</ul></div>'}

/* ---------- 공개 API ---------- */
window.PT={
 init:function(cfg){C=cfg;C.ver=C.ver||1;C.emoji=C.emoji||'🎮';C.max=C.max||8;C.min=C.min||2;build();
  $('ptLead').innerHTML='한 사람이 방을 만들고, 나머지는 코드로 들어옵니다.<br>최대 '+C.max+'명'+(C.ai===false?'':' · 빈자리는 AI가 채워요');
  $('ptRules').innerHTML=['방장이 설정을 고르고 시작합니다. 결과 화면에서 같은 멤버로 바로 다시 할 수 있어요.','게임 중에 누가 나가면 그 자리는 AI가 이어받습니다. 방장이 나가면 각자 AI와 이어서 끝냅니다.','게임 중에 들어온 사람은 다음 판부터 함께합니다.','게임하는 동안 화면을 끄거나 다른 앱으로 나가지 마세요. 진행이 멈출 수 있어요.','점수 대신 순위·승패 기록과 검증코드가 남습니다.'].concat(C.notes||[]).map(function(x){return'<li>'+esc(x)+'</li>'}).join('');
  var q=readCode(new URLSearchParams(location.search).get('room'));
  if(okCode(q)){var go=function(){view('join');$('ptIn').value=q;if(clean(C.name())){status('초대받은 방에 들어가는 중…','wait');setTimeout(function(){$('ptJoin').click()},300)}else{status('이름을 적고 참가하기를 눌러 주세요','');setTimeout(function(){$('ptName').focus()},300)}};
   if(document.readyState==='complete')setTimeout(go,400);else addEventListener('load',function(){setTimeout(go,400)})}},
 open:function(){S.set=S.set||{};view('pick')},close:hide,leave:leave,askLeave:askLeave,send:send,sendHost:sendHost,sendTo:sendTo,decide:decide,now:now,toast:toast,gameOver:gameOver,verify:verify,
 behind:behind,rand:function(){return S.rnd()},gone:function(s){return !!S.gone[s]},
 get inGame(){return S.inGame},get shown(){return !!S.view},get isHost(){return N.host||S.solo},get solo(){return S.solo},get me(){return S.me},get seats(){return S.seats},get gid(){return S.gid},get rtt(){return CK.rtt},get mem(){return N.mem.length},get code(){return N.code}
};
addEventListener('pagehide',function(){if(N.host)toAll({t:'bye'});else if(N.ready)toHost({t:'bye'})});
})();

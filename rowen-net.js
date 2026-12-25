/* =====================================================================
   rowen-net.js — 친구 대전 공통 모듈 (flashgame 저장소 공용)
   · 방 코드 연결(PeerJS) · 로비 화면 · 대전 결과 화면 · 대전 기록 검증
   · 게임은 MP.init({...}) 로 설정하고 MP.open() 으로 로비를 엽니다.
   ===================================================================== */
(function(){
'use strict';
if(window.MP)return;
var PEER_URLS=['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
var QR_URLS=['https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js','https://unpkg.com/qrcode-generator@1.4.4/qrcode.js'];
var VER_URL_RE=/\.html(\?.*)?$/;

/* ---------- utils ---------- */
function h53(str,s){var h1=0xdeadbeef^s,h2=0x41c6ce57^s;for(var i=0;i<str.length;i++){var ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
 h1=Math.imul(h1^(h1>>>16),2246822507);h1^=Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507);h2^=Math.imul(h1^(h1>>>13),3266489909);return 4294967296*(2097151&h2)+(h1>>>0)}
function sign(salt,p){var s=salt+'|'+p+'|'+salt.length,a=h53(s,7),b=h53(s+a,131);return(a.toString(36).padStart(11,'0')+b.toString(36).padStart(11,'0')).toUpperCase()}
function b64e(s){var b=new TextEncoder().encode(s),bin='';for(var i=0;i<b.length;i++)bin+=String.fromCharCode(b[i]);return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64d(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var bin=atob(s),b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new TextDecoder().decode(b)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function cleanName(s){return String(s||'').replace(/[~\n\r<>&"'|]/g,'').trim().slice(0,12)}
function fmtT(s){s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+'분 '+(s%60)+'초'}
function today(){var d=new Date();return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')}
function rnd32(){var a=new Uint32Array(1);try{crypto.getRandomValues(a);return a[0]>>>0}catch(e){return(Math.random()*4294967296)>>>0}}
/* mulberry32 — shared seeded random for both players */
function rng(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
var loading={};
function load(urls,test){if(test())return Promise.resolve();var k=urls[0];if(loading[k])return loading[k];
 loading[k]=new Promise(function(res,rej){var i=0;function next(){if(i>=urls.length){delete loading[k];rej(new Error('load'));return}
  var s=document.createElement('script');s.src=urls[i++];s.async=true;s.onload=function(){test()?res():next()};s.onerror=function(){s.remove();next()};document.head.appendChild(s)}next()});
 return loading[k]}

/* ---------- connection ---------- */
/* 중계 서버(TURN): 통신사 망처럼 두 기기가 직접 이어지지 못할 때 사용. 접속 정보는 rowen-turn.txt 에서 읽습니다. */
var BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^\/]*$/,'');
var STUN={urls:'stun:stun.l.google.com:19302'},TURN=[],turnP=null;
function parseTurn(txt){var Q='["\'`\u2018\u2019\u201c\u201d]',out=[];
 function val(b,k){var m=b.match(new RegExp('(?:'+k+')'+Q+'?\\s*:\\s*'+Q+'([^"\'`\\u2018\\u2019\\u201c\\u201d]+)','i'));return m?m[1].trim():''}
 (String(txt||'').match(/\{[^{}]*\}/g)||[]).forEach(function(b){var urls=(b.match(/\bturns?:[^\s"'`,\]}\u2018\u2019\u201c\u201d]+/gi)||[]),u=val(b,'username'),c=val(b,'credential|password');
  if(urls.length&&u&&c)out.push({urls:urls,username:u,credential:c})});return out}
function relay(){if(!turnP)turnP=Promise.race([fetch(BASE+'rowen-turn.txt',{cache:'no-cache'}).then(function(r){return r.ok?r.text():''}),new Promise(function(r){setTimeout(function(){r('')},5000)})])
  .catch(function(){return''}).then(function(t){TURN=parseTurn(t);if(!TURN.length)turnP=null;return TURN});return turnP}
function ice(){return{iceServers:[STUN].concat(TURN)}}
function failMsg(){return TURN.length?'연결하지 못했어요. 방장이 방을 연 채로 있는지 확인하고, 같은 코드로 다시 시도해 보세요':'연결하지 못했어요. 지금은 같은 와이파이나 테더링에서만 연결할 수 있어요'}
var N={on:false,host:false,code:'',peer:null,conn:null,ready:false,lastRx:0,hb:null,to:null,tries:0};
var C=null;            /* game config */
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
var S={opp:'',hs:0,pick:{},again:0,inGame:false,last:null,view:'',seed:0,started:false};
function peerOpts(o){var r={debug:0,config:ice()};var x=window.NET_PEER_OPTS||{};for(var k in x)r[k]=x[k];for(k in(o||{}))r[k]=o[k];return r}
function send(o){if(N.conn&&N.conn.open){try{N.conn.send(o);return true}catch(e){}}return false}
function drop(){clearInterval(N.hb);N.hb=null;clearTimeout(N.to);N.to=null;var c=N.conn;N.conn=null;N.ready=false;if(c){try{c.close()}catch(e){}}}
function stop(){if(N.ready)send({t:'bye'});N.opened=false;clearTimeout(N.rt);drop();if(N.peer){try{N.peer.destroy()}catch(e){}}N.peer=null;N.on=false;N.host=false;N.code=''}
function lost(why){if(!N.conn)return;var was=N.ready;drop();if(was)onLost(why);else if(!N.host){status('연결하지 못했어요. 같은 코드로 다시 시도해 보세요','err');joinFail()}}
function bind(c){N.conn=c;
 c.on('open',function(){if(N.conn!==c)return;N.lastRx=Date.now();send({t:'hello',name:C.name(),v:C.ver,g:C.game});
  clearInterval(N.hb);N.hb=setInterval(function(){if(N.conn!==c)return;send({t:'ping'});if(Date.now()-N.lastRx>30000)lost('timeout')},3000)});
 c.on('data',function(d){if(N.conn!==c)return;N.lastRx=Date.now();if(!d||typeof d!=='object'||typeof d.t!=='string')return;onData(d)});
 c.on('close',function(){if(N.conn===c)lost('close')});c.on('error',function(){if(N.conn===c)lost('error')})}
function netErr(e){var t=e&&e.type;
 status(t==='peer-unavailable'?'이 코드의 방을 찾지 못했어요. 숫자가 맞는지, 같은 게임인지, 방장이 방 화면을 켜 두었는지 확인해 주세요':t==='browser-incompatible'?'이 브라우저는 대전 연결을 지원하지 않아요':
  (t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed')?'연결 서버에 닿지 못했어요. 인터넷 연결을 확인해 주세요':'연결 오류가 났어요 ('+(t||'?')+')','err')}
function openRoom(){var code=mkCode(),p;N.code=code;try{p=new Peer(C.prefix+code,peerOpts())}catch(e){status('이 브라우저는 대전 연결을 지원하지 않아요','err');return}N.peer=p;
 p.on('open',function(){if(N.peer!==p)return;if(N.opened){if(!N.ready)status('친구를 기다리는 중…','wait');return}N.opened=true;$('mpCode').textContent=showCode(code);var link=shareLink();$('mpQrCap').textContent='휴대폰 카메라로 찍으면 바로 참가';
  load(QR_URLS,function(){return!!window.qrcode}).then(function(){var q=qrcode(0,'M');q.addData(link);q.make();$('mpQr').innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true,alt:'방 참가 QR 코드'})}).catch(function(){$('mpQr').innerHTML='';$('mpQrCap').textContent=''});
  status('친구를 기다리는 중…','wait')});
 p.on('connection',function(c){if(N.peer!==p)return;if(N.conn){c.on('open',function(){try{c.send({t:'full'})}catch(e){}setTimeout(function(){try{c.close()}catch(e){}},500)});return}bind(c)});
 p.on('error',function(e){if(N.peer!==p)return;if(e&&e.type==='unavailable-id'&&N.opened)return;if(e&&e.type==='unavailable-id'&&N.tries++<4){try{p.destroy()}catch(x){}openRoom();return}if(e&&e.type==='peer-unavailable'||N.opened)return;netErr(e)});
 p.on('disconnected',function(){if(N.peer!==p||p.destroyed)return;if(N.opened&&!N.ready&&S.view==='host')status('접속 서버와 다시 잇는 중…','wait');setTimeout(function(){if(N.peer===p&&!p.destroyed&&p.disconnected){try{p.reconnect()}catch(e){}}},1500)})}
function host(){stop();N.on=true;N.host=true;N.tries=0;S.hs=0;status('방을 여는 중…','wait');
 Promise.all([load(PEER_URLS,function(){return!!window.Peer}),relay()]).then(function(){if(N.on&&N.host)openRoom()}).catch(function(){status('연결 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요','err')})}
function joinFail(){var b=$('mpJoin');if(b)b.disabled=false}
function join(code){stop();code=readCode(code);N.tries=0;
 if(!okCode(code)){status('방 코드 숫자 6자리를 넣어 주세요','err');joinFail();return}
 N.on=true;N.host=false;N.code=code;status('방을 찾는 중…','wait');
 Promise.all([load(PEER_URLS,function(){return!!window.Peer}),relay()]).then(function(){if(!N.on||N.host)return;var p;try{p=new Peer(peerOpts())}catch(e){status('이 브라우저는 대전 연결을 지원하지 않아요','err');joinFail();return}N.peer=p;
  function dial(){if(N.peer!==p||N.ready||p.destroyed)return;var o=N.conn;N.conn=null;if(o)try{o.close()}catch(e){}if(p.disconnected)return;bind(p.connect(C.prefix+code,{reliable:true,serialization:'json'}))}
  p.on('open',function(){if(N.peer!==p||N.conn)return;dial();
   N.to=setTimeout(function(){if(N.peer===p&&!N.ready){status(failMsg(),'err');stop();joinFail()}},25000)});
  p.on('error',function(e){if(N.peer!==p||N.ready)return;if(e&&e.type==='peer-unavailable'&&N.tries++<1){clearTimeout(N.rt);N.rt=setTimeout(dial,1000);status('아직 방이 안 보여요 — 다시 찾는 중… 숫자가 맞는지도 확인해 주세요','wait');return}netErr(e);stop();joinFail()})}).catch(function(){status('연결 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요','err');joinFail()})}
function shareLink(){return (C.url||location.href.split('?')[0].split('#')[0])+'?room='+N.code}

/* ---------- protocol ---------- */
function onData(d){
 if(d.t==='ping')return;
 if(d.t==='hello'){if(d.g!==C.game){status('다른 게임의 방이에요','err');stop();joinFail();return}
  N.ready=true;clearTimeout(N.to);S.opp=cleanName(d.name)||'상대';S.lastOpp=S.opp;if(d.v!==C.ver)status('상대와 게임 버전이 달라요. 둘 다 새로고침해 주세요','err');onReady();return}
 if(d.t==='full'){status('이미 두 사람이 들어간 방이에요','err');stop();joinFail();return}
 if(d.t==='bye'){lost('bye');return}
 if(!N.ready)return;
 if(d.t==='start'){if(N.host)return;S.pick=d.set||{};startLocal(d.hs===1?-1:1,d.seed>>>0);return}
 if(d.t==='opts'){if(N.host)return;S.pick=d.set||{};renderPick();return}
 if(d.t==='lobby'){if(N.host)return;S.inGame=false;S.again=0;view('guest');status('🤝 '+S.opp+' 님의 방 — 방장이 대전 설정을 고르는 중…','ok wait');renderPick();return}
 if(d.t==='again'){S.again|=2;if(S.view==='result'&&!(S.again&1)){$('mpAgain').textContent='⚔ 재대결 수락';rnote('상대가 재대결을 원해요!','ok')}tryRematch();return}
 if(C.onMsg)C.onMsg(d)}
function onReady(){
 if(N.host){if(S.view==='host'){status('🤝 '+S.opp+' 님이 들어왔어요!','ok');$('mpSet').classList.remove('mp-hide');renderPick()}
  else{send({t:'lobby'});if(S.view==='result')rnote('🤝 '+S.opp+" 님이 들어왔어요 — '설정 바꾸기'로 새 대전을 여세요",'ok')}}
 else{view('guest');status('🤝 '+S.opp+' 님의 방에 들어왔어요 — 방장이 대전 설정을 고르는 중…','ok wait');renderPick()}}
function onLost(why){var opp=S.opp||'상대';S.opp='';
 if(S.inGame){S.inGame=false;S.sub=true;if(C.onLost)C.onLost('game');return}
 if(S.view==='result'){rnote(opp+' 님이 방을 나갔어요','err');$('mpAgain').disabled=true;return}
 if(S.view==='host'){$('mpSet').classList.add('mp-hide');status(opp+' 님이 나갔어요 — 다른 친구를 기다리는 중…','wait');return}
 if(S.view==='guest'){view('join');status('방장이 방을 닫았어요','err')}}
function hostStart(){if(!N.ready||!N.host)return;var hs=S.hs?-S.hs:1;S.hs=hs;var seed=rnd32();send({t:'start',set:S.pick,hs:hs,seed:seed});startLocal(hs,seed)}
function tryRematch(){if(S.again===3&&N.host&&N.ready)hostStart()}
function startLocal(me,seed){S.again=0;S.inGame=true;S.sub=false;S.seed=seed;S.started=true;hide();
 C.onStart({settings:copy(S.pick),me:me,oppName:S.opp,seed:seed,host:N.host,rng:rng(seed)})}
function copy(o){var r={};for(var k in o)r[k]=o[k];return r}

/* ---------- UI ---------- */
var CSS='#mpx{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(12,8,20,.74);-webkit-user-select:none;user-select:none;touch-action:manipulation;font-family:inherit}'+
'#mpx *{box-sizing:border-box}'+
'#mpx .mp-card{width:min(460px,100%);max-height:100%;overflow:auto;background:linear-gradient(#f8ecd0,#ecd9ab);border:3px solid #6b4520;border-radius:16px;box-shadow:0 0 0 3px #e0b34a inset,0 12px 34px #000a;padding:16px 14px;color:#2b1d12;font-size:14px;line-height:1.55;text-align:left}'+
'#mpx h2{margin:0 0 2px;text-align:center;font-size:24px;color:#6b2a1e}#mpx .mp-en{text-align:center;font-size:11px;letter-spacing:.3em;color:#9a6b1c;margin-bottom:6px}'+
'#mpx p.mp-lead{text-align:center;margin:4px 0 8px;color:#4a3420}'+
'#mpx .mp-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0}'+
'#mpx button{font:inherit;cursor:pointer;color:#2b1d12}'+
'#mpx .mp-btn{padding:9px 15px;border-radius:11px;border:2px solid #6b4520;background:#fffaf0;font-size:15px;font-weight:700;box-shadow:0 3px 0 #6b4520;text-decoration:none;display:inline-block;color:#2b1d12}'+
'#mpx .mp-btn.pri{background:linear-gradient(#ffe08a,#e0b34a)}#mpx .mp-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #6b4520}#mpx .mp-btn:disabled{opacity:.5}'+
'#mpx label.mp-nm{display:flex;gap:8px;align-items:center;font-weight:700;margin:6px 0}'+
'#mpx label.mp-nm input{flex:1;min-width:0;font:inherit;font-size:16px;padding:7px 10px;border-radius:9px;border:2px solid #6b4520;background:#fffaf0;color:#2b1d12;-webkit-user-select:text;user-select:text}'+
'#mpx #mpIn{letter-spacing:.16em;font-size:24px;font-weight:700;text-align:center}#mpx #mpIn::placeholder{font-size:15px;letter-spacing:0;font-weight:400;opacity:.6}'+
'#mpx .mp-code{text-align:center;margin:4px 0}#mpx .mp-code small{display:block;font-size:12.5px;color:#6b5236}'+
'#mpx .mp-code b{display:block;font-size:44px;letter-spacing:.1em;white-space:nowrap;font-variant-numeric:lining-nums tabular-nums;color:#4a2470;line-height:1.15;font-weight:900;-webkit-user-select:all;user-select:all}'+
'#mpx .mp-qr{width:148px;height:148px;margin:4px auto 2px;border-radius:10px;overflow:hidden;background:#fff;border:2px solid #6b4520}#mpx .mp-qr:empty{display:none}#mpx .mp-qr svg{display:block;width:100%;height:100%}'+
'#mpx .mp-cap{text-align:center;font-size:12px;color:#6b5236}'+
'#mpx .mp-st{text-align:center;font-weight:700;min-height:1.6em;margin:8px 0 4px;color:#4a3420}'+
'#mpx .mp-st.wait:after{content:"";display:inline-block;width:.7em;height:.7em;margin-left:7px;border:2px solid #9a6b1c;border-top-color:transparent;border-radius:50%;animation:mpspin 1s linear infinite;vertical-align:-1px}'+
'#mpx .mp-st.ok{color:#2f7a2a}#mpx .mp-st.err{color:#b8392b}@keyframes mpspin{to{transform:rotate(360deg)}}'+
'#mpx .mp-sub{font-weight:700;color:#6b2a1e;margin:10px 0 4px;text-align:center}'+
'#mpx .mp-opt{margin:6px 0}#mpx .mp-opt>div{font-weight:700;font-size:13px;color:#6b5236;margin-bottom:3px}'+
'#mpx .mp-chips{display:flex;flex-wrap:wrap;gap:6px}'+
'#mpx .mp-chip{padding:6px 10px;border-radius:999px;border:2px solid #6b4520;background:#fffaf0;font-size:13.5px;font-weight:700;line-height:1.25;text-align:center}'+
'#mpx .mp-chip small{display:block;font-weight:400;font-size:11px;color:#6b5236}'+
'#mpx .mp-chip.on{background:linear-gradient(#fff3c4,#ffe08a);box-shadow:0 0 0 2px #e0b34a}#mpx .mp-chip:disabled{opacity:1;cursor:default}'+
'#mpx .mp-note{text-align:center;font-size:13px;color:#4a3420;margin:4px 0}'+
'#mpx details{font-size:13px;margin-top:8px;color:#4a3420}#mpx summary{cursor:pointer;font-weight:700;color:#6b2a1e}#mpx details ul{padding-left:1.2em;margin:4px 0}'+
'#mpx .mp-hide,#mpx.mp-hide{display:none!important}'+
'#mpx .mp-res h3{margin:0;text-align:center;font-size:30px;color:#6b2a1e}#mpx .mp-res .mp-rsub{text-align:center;color:#6b5236;font-size:13.5px}'+
'#mpx .mp-big{text-align:center;font-size:38px;font-weight:900;color:#9a6b1c;margin:0 0 4px}'+
'#mpx dl{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:6px 2px;font-size:14px}#mpx dt{color:#6b5236}#mpx dd{margin:0;font-weight:700;text-align:right}'+
'#mpx pre{white-space:pre-wrap;word-break:break-all;background:#fffaf0;border:2px dashed #9a6b1c;border-radius:10px;padding:9px;font-size:12px;line-height:1.5;max-height:160px;overflow:auto;margin:6px 0;font-family:inherit;-webkit-user-select:text;user-select:text}'+
'#mpt{position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:2147483001;background:#2b1d12ee;color:#fbefd2;border:2px solid #e0b34a;border-radius:12px;padding:9px 16px;font-size:15px;font-weight:700;max-width:88vw;text-align:center;opacity:0;transition:opacity .25s;pointer-events:none;font-family:inherit}#mpt.on{opacity:1}'+
'.mpv{margin-top:10px;padding:14px 16px;border-radius:12px;background:#fffaf0;border:3px solid #4f8f3a;color:#2b1d12;text-align:left;font-size:14.5px;line-height:1.6}.mpv.bad{border-color:#b8392b}'+
'.mpv .mpv-h{font-size:20px;font-weight:700;margin-bottom:8px;color:#3f7a2c}.mpv.bad .mpv-h{color:#b8392b}'+
'.mpv dl{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:0}.mpv dt{color:#6b5236}.mpv dd{margin:0;font-weight:700}'+
'.mpv ul{margin:10px 0 0;padding-left:1.2em;font-size:14px}.mpv li.x{color:#b8392b}.mpv li.w{color:#a5670f}.mpv li.o{color:#3f7a2c}';
function $(id){return document.getElementById(id)}
var built=false;
function build(){if(built)return;built=true;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 var o=document.createElement('div');o.id='mpx';o.className='mp-hide';
 o.innerHTML='<div class="mp-card" id="mpCard">'+
 '<div id="mpLobby"><h2>👥 친구와 대전</h2><div class="mp-en">FRIEND DUEL · ROOM CODE</div>'+
 '<p class="mp-lead">한 사람이 방을 만들고, 다른 사람이 코드를 넣으면 연결됩니다.<br>같은 와이파이가 아니어도 괜찮아요.</p>'+
 '<label class="mp-nm">내 이름 <input id="mpName" maxlength="12" placeholder="이름을 입력하세요" autocomplete="off"></label>'+
 '<div id="mpMine"></div>'+
 '<div class="mp-row" id="mpPick"><button class="mp-btn pri" id="mpHost">🏰 방 만들기</button><button class="mp-btn" id="mpJoinT">🔑 코드로 참가</button></div>'+
 '<div id="mpHostV" class="mp-hide"><div class="mp-code"><small>방 코드 — 친구에게 알려주세요</small><b id="mpCode">·····</b></div><div class="mp-qr" id="mpQr"></div><div class="mp-cap" id="mpQrCap"></div>'+
 '<div class="mp-row"><button class="mp-btn" id="mpCopyCode">코드 복사</button><button class="mp-btn" id="mpCopyLink">참가 링크 복사</button></div></div>'+
 '<div id="mpJoinV" class="mp-hide"><label class="mp-nm">방 코드 <input id="mpIn" type="tel" inputmode="numeric" pattern="[0-9 ]*" autocomplete="off" placeholder="숫자 6자리"></label><div class="mp-row"><button class="mp-btn pri" id="mpJoin">참가하기</button></div></div>'+
 '<div class="mp-st" id="mpSt"></div>'+
 '<div id="mpSet" class="mp-hide"><div class="mp-sub" id="mpSetT">대전 설정 (방장)</div><div id="mpOpts"></div><div class="mp-note" id="mpSide"></div><div class="mp-row" id="mpStartR"><button class="mp-btn pri" id="mpStart">⚔ 대전 시작</button></div></div>'+
 '<div class="mp-row"><button class="mp-btn" id="mpBack">↩ 나가기</button></div>'+
 '<details><summary>친구 대전 안내</summary><ul id="mpRules"></ul></details></div>'+
 '<div id="mpRes" class="mp-res mp-hide"><h3 id="mpRT"></h3><div class="mp-rsub" id="mpRS"></div><div class="mp-big" id="mpRB"></div><dl id="mpRD"></dl><pre id="mpRec"></pre>'+
 '<div class="mp-row"><button class="mp-btn pri" id="mpCopy">기록 복사하기</button><a class="mp-btn" id="mpVer" target="_blank" rel="noopener">점수 검증기</a></div>'+
 '<div class="mp-st" id="mpRN"></div><div class="mp-row"><button class="mp-btn" id="mpAgain">⚔ 재대결</button><button class="mp-btn" id="mpLob">설정 바꾸기</button><button class="mp-btn" id="mpLeave">방 나가기</button></div></div>'+
 '</div>';
 document.body.appendChild(o);var t=document.createElement('div');t.id='mpt';document.body.appendChild(t);
 ['pointerdown','pointerup','pointermove','mousedown','mouseup','click','touchstart','touchend','touchmove','wheel','keydown','keyup','contextmenu'].forEach(function(ev){o.addEventListener(ev,function(e){e.stopPropagation()},{passive:true})});
 $('mpName').addEventListener('input',function(e){C.setName(cleanName(e.target.value))});
 $('mpHost').onclick=function(){C.setName(cleanName($('mpName').value));view('host');$('mpCode').textContent='·····';$('mpQr').innerHTML='';$('mpQrCap').textContent='';host()};
 $('mpJoinT').onclick=function(){view('join');status('','');setTimeout(function(){$('mpIn').focus()},50)};
 $('mpJoin').onclick=function(){C.setName(cleanName($('mpName').value));$('mpJoin').disabled=true;join($('mpIn').value)};
 codeBox($('mpIn'),function(){$('mpJoin').disabled=false;$('mpJoin').click()});
 $('mpCopyCode').onclick=function(){if(N.code)clip(N.code,$('mpCopyCode'),'코드 복사')};
 $('mpCopyLink').onclick=function(){if(N.code)clip(shareLink(),$('mpCopyLink'),'참가 링크 복사')};
 $('mpStart').onclick=hostStart;$('mpBack').onclick=leave;$('mpLeave').onclick=leave;
 $('mpCopy').onclick=function(){clip($('mpRec').textContent,$('mpCopy'),'기록 복사하기')};
 $('mpAgain').onclick=function(){if(!N.ready){rnote('상대가 방을 나갔어요','err');return}S.again|=1;send({t:'again'});$('mpAgain').disabled=true;$('mpAgain').textContent='상대를 기다리는 중…';if(!(S.again&2))rnote('재대결 신청을 보냈어요','wait');tryRematch()};
 $('mpLob').onclick=function(){if(!N.host)return;S.again=0;view('host');$('mpCode').textContent=showCode(N.code);if(N.ready){send({t:'lobby'});status('🤝 '+S.opp+' 님과 연결됨 — 대전 설정을 고르세요','ok');$('mpSet').classList.remove('mp-hide');renderPick()}else status('친구를 기다리는 중…','wait')}}
function view(v){build();S.view=v;$('mpx').classList.remove('mp-hide');var lob=v!=='result';$('mpLobby').classList.toggle('mp-hide',!lob);$('mpRes').classList.toggle('mp-hide',lob);
 if(lob){renderMine();$('mpPick').classList.toggle('mp-hide',v!=='pick');$('mpHostV').classList.toggle('mp-hide',v!=='host');$('mpJoinV').classList.toggle('mp-hide',v!=='join');
  $('mpSet').classList.toggle('mp-hide',!(v==='guest'||(v==='host'&&N.ready)));$('mpStartR').classList.toggle('mp-hide',v!=='host');$('mpSetT').textContent=v==='host'?'대전 설정 (방장)':'방장이 고르는 대전 설정';
  $('mpName').value=C.name();$('mpName').disabled=(v==='guest'||(v==='host'&&N.on));$('mpJoin').disabled=false;if(v==='pick')status('','')}}
function renderMine(){var L=C.mine||[],box=$('mpMine');box.innerHTML=L.map(function(m,i){var its=typeof m.items==='function'?m.items():m.items,cur=m.get();
 return'<div class="mp-opt"><div>'+esc(m.label)+'</div><div class="mp-chips">'+its.map(function(it){return'<button type="button" class="mp-chip'+(cur===it.v?' on':'')+'" data-m="'+i+'" data-v="'+esc(JSON.stringify(it.v))+'">'+esc(it.t)+(it.d?'<small>'+esc(it.d)+'</small>':'')+'</button>'}).join('')+'</div></div>'}).join('');
 Array.prototype.forEach.call(box.querySelectorAll('.mp-chip'),function(b){b.onclick=function(){L[+b.dataset.m].set(JSON.parse(b.dataset.v));renderMine()}})}
function hide(){if(built)$('mpx').classList.add('mp-hide');S.view=''}
function status(t,k){build();$('mpSt').textContent=t;$('mpSt').className='mp-st '+(k||'')}
function rnote(t,k){$('mpRN').textContent=t;$('mpRN').className='mp-st '+(k||'')}
function renderPick(){var opts=C.options||[],h=N.host&&S.view==='host',html='';
 opts.forEach(function(o){if(S.pick[o.key]==null)S.pick[o.key]=o.def!=null?o.def:o.items[0].v;
  html+='<div class="mp-opt"><div>'+esc(o.label)+'</div><div class="mp-chips">'+o.items.map(function(it){return'<button class="mp-chip'+(S.pick[o.key]===it.v?' on':'')+'" data-k="'+esc(o.key)+'" data-v="'+esc(JSON.stringify(it.v))+'"'+(h?'':' disabled')+'>'+esc(it.t)+(it.d?'<small>'+esc(it.d)+'</small>':'')+'</button>'}).join('')+'</div></div>'});
 $('mpOpts').innerHTML=html||'<div class="mp-note">고를 설정이 없어요. 바로 시작하면 됩니다.</div>';
 if(h)Array.prototype.forEach.call($('mpOpts').querySelectorAll('.mp-chip'),function(b){b.onclick=function(){S.pick[b.dataset.k]=JSON.parse(b.dataset.v);send({t:'opts',set:S.pick});renderPick()}});
 var sides=C.sides||['선공','후공'],hs=N.host?(S.hs?-S.hs:1):0;
 $('mpSide').textContent=N.host?('이번 판: 나 = '+(hs>0?sides[0]:sides[1])+' · '+(S.opp||'친구')+' = '+(hs>0?sides[1]:sides[0])+' (재대결마다 바뀜)'):'선공·후공은 재대결마다 바뀝니다'}
function leave(){stop();S.inGame=false;S.again=0;S.opp='';S.hs=0;hide();if(C.onExit)C.onExit()}
function clip(s,btn,label){function done(){if(btn){btn.textContent='✔ 복사됨';setTimeout(function(){btn.textContent=label},1500)}}
 function fb(){var ta=document.createElement('textarea');ta.value=s;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done()}catch(e){}ta.remove()}
 if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(s).then(done,fb);else fb()}
var toastT=0;function toast(t,ms){build();var e=$('mpt');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){e.classList.remove('on')},ms||2400)}

/* ---------- result + signed record ---------- */
var RES={W:'승리',L:'패배',D:'무승부'};
function gameOver(r){
 /* r: {res:'W'|'L'|'D', why:'외통수', big:'32 : 30', rows:[[k,v]], lines:['♟️ 진행 수: 32수'], stats:{}, moves:'', sub:'3수째부터'} */
 S.inGame=false;var name=C.name()||'플레이어',opp=r.opp||S.opp||S.lastOpp||'상대',me=r.me||1,sides=C.sides||['선공','후공'];
 var set=copy(S.pick),setTxt=(C.options||[]).map(function(o){var it=o.items.filter(function(x){return x.v===set[o.key]})[0];return o.label+': '+(it?it.t:set[o.key])}).join(' · ');
 var p={v:1,g:C.game,n:name,o:opp,me:me,res:r.res,why:r.why||'',set:set,st:r.stats||{},mv:r.moves||'',sub:r.sub||'',d:today(),x:Math.random().toString(36).slice(2,8)};
 var body=b64e(JSON.stringify(p)),code=C.codeKey+'.'+body+'.'+sign(C.salt,body);
 var dt=p.d,lines=[C.emoji+' '+C.title+' 친구 대전 기록','👤 나: '+name+' ('+(me>0?sides[0]:sides[1])+')','🤝 상대: '+opp+' ('+(me>0?sides[1]:sides[0])+')'];
 if(setTxt)lines.push('🗺️ '+setTxt);
 lines.push('🏁 결과: '+RES[r.res]+(r.why?' ('+r.why+')':''));(r.lines||[]).forEach(function(l){lines.push(l)});
 if(r.sub)lines.push('⚠️ '+r.sub+' 상대 연결이 끊겨 AI가 대신 둠');
 lines.push('📅 '+dt.slice(0,4)+'-'+dt.slice(4,6)+'-'+dt.slice(6),'🔐 검증코드: '+code,'검증기: '+C.verify);
 view('result');$('mpRT').textContent=r.res==='W'?'⚜ 승리! ⚜':r.res==='L'?'패배':'무승부';$('mpRS').textContent=name+' vs '+opp+' · 친구 대전';$('mpRB').textContent=r.big||RES[r.res];
 $('mpRD').innerHTML=(r.rows||[]).map(function(x){return'<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('');$('mpRec').textContent=lines.join('\n');$('mpVer').href=C.verify;
 $('mpAgain').disabled=!N.ready;$('mpAgain').textContent=(S.again&2)?'⚔ 재대결 수락':'⚔ 재대결';$('mpLob').classList.toggle('mp-hide',!N.host);
 if(!N.ready)rnote('상대가 방을 나갔어요','err');else if(S.again&2)rnote('상대가 재대결을 원해요!','ok');else rnote('','');
 return lines.join('\n')}

/* ---------- verifier helper (점수검증기에서 사용) ---------- */
function verifyVs(text,v){
 /* v: {codeKey, salt, game, title, setRows:(set)=>[[k,v]], statRows:(p)=>[[k,v]], check:(p)=>({bad:[],good:[],warn:[]}), sides} */
 var re=new RegExp(v.codeKey.replace('.','\\.')+'\\.([A-Za-z0-9_-]+)\\.([0-9A-Z]{22})'),m=re.exec(String(text).replace(/\s+/g,''));if(!m)return null;
 var p,bad=[],warn=[],good=[];try{p=JSON.parse(b64d(m[1]))}catch(e){return'<div class="mpv bad"><div class="mpv-h">확인할 수 없음</div>코드가 깨져 있어 읽을 수 없습니다.</div>'}
 var okSig=sign(v.salt,m[1])===m[2];if(!okSig)bad.push('서명이 맞지 않습니다. 코드의 일부가 바뀌었거나 직접 만든 가짜 코드입니다.');else good.push('서명 일치 — 기록이 바뀌지 않았습니다.');
 if(p.g!==v.game||!RES[p.res]||(p.me!==1&&p.me!==-1))bad.push('이 게임의 대전 코드가 아니거나 형식이 맞지 않습니다.');
 if(v.check&&!bad.length){try{var c=v.check(p)||{};(c.bad||[]).forEach(function(x){bad.push(x)});(c.warn||[]).forEach(function(x){warn.push(x)});(c.good||[]).forEach(function(x){good.push(x)})}catch(e){bad.push('기록을 다시 확인하는 중 오류가 났습니다.')}}
 if(p.sub)warn.push(p.sub+' 상대 연결이 끊겨 AI가 대신 둔 판입니다.');
 var sides=v.sides||['선공','후공'],ok=!bad.length,d=String(p.d||'');
 var rows=[['종류','👥 친구 대전'],['나',p.n+' ('+(p.me>0?sides[0]:sides[1])+')'],['상대',p.o]].concat(v.setRows?v.setRows(p.set||{}):[]).concat([['결과',RES[p.res]+(p.why?' ('+p.why+')':'')]]).concat(v.statRows?v.statRows(p):[]).concat([['날짜',d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)]]);
 build();
 return'<div class="mpv '+(ok?'':'bad')+'"><div class="mpv-h">'+(ok?(warn.length?'✔ 진짜 대전 기록 (참고 사항 있음)':'✔ 진짜 대전 기록입니다'):'✘ 위조 또는 변조 의심')+'</div><dl>'+
  rows.map(function(x){return'<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('')+'</dl><ul>'+bad.map(function(x){return'<li class="x">'+esc(x)+'</li>'}).join('')+warn.map(function(x){return'<li class="w">'+esc(x)+'</li>'}).join('')+(ok?good.map(function(x){return'<li class="o">'+esc(x)+'</li>'}).join(''):'')+'</ul></div>'}

/* ---------- public API ---------- */
var MP={
 relay:relay,ice:ice,failMsg:failMsg,
 init:function(cfg){C=cfg;C.ver=C.ver||1;C.emoji=C.emoji||'🎮';C.prefix=C.prefix||('rowen-'+C.game+'-');C.codeKey=C.codeKey||('VS'+C.game.toUpperCase());build();
  var rules=['방장이 대전 설정을 고르고, 첫 판은 방장이 '+((C.sides||['선공'])[0])+'입니다. 재대결마다 바뀝니다.','두 기기가 직접 신호를 주고받고, 통신망 때문에 직접 이어지지 않으면 중계 서버를 거칩니다.','대전 중 연결이 끊기면 상대 자리는 AI가 이어서 둡니다.','친구 대전은 점수 대신 승패 기록과 검증코드가 남습니다.','회사·학교 망이나 일부 공용 와이파이에서는 연결이 막힐 수 있어요. 그럴 땐 휴대폰 데이터로 바꿔 보세요.'].concat(C.notes||[]);
  $('mpRules').innerHTML=rules.map(function(x){return'<li>'+esc(x)+'</li>'}).join('');
  var q=readCode(new URLSearchParams(location.search).get('room'));
  if(okCode(q)){var go=function(){view('join');$('mpIn').value=q;if(cleanName(C.name())){status('초대받은 방에 들어가는 중…','wait');setTimeout(function(){$('mpJoin').click()},300)}else{status('이름을 적고 참가하기를 눌러 주세요','');setTimeout(function(){$('mpName').focus()},300)}};
   if(document.readyState==='complete')setTimeout(go,400);else addEventListener('load',function(){setTimeout(go,400)})}},
 open:function(){view('pick')},
 send:send,toast:toast,gameOver:gameOver,leave:leave,verifyVs:verifyVs,rng:rng,cleanName:cleanName,fmtT:fmtT,sign:sign,b64e:b64e,b64d:b64d,
 get inGame(){return S.inGame},get ready(){return N.ready},get isHost(){return N.host},get oppName(){return S.opp},get on(){return N.on},get seed(){return S.seed},get settings(){return copy(S.pick)}
};
window.MP=MP;
addEventListener('pagehide',function(){if(N.ready)send({t:'bye'})});
})();

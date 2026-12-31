import {songs,kpop,top250} from './songs.js';
import {polishHits} from './polish.js';
import {genrePools} from './genres.js';
const $=id=>document.getElementById(id), params=new URLSearchParams(location.search), colors=['#d9ff7c','#70e2d8','#ffca73','#bbadff','#ff9ebc','#83d5ff','#e1b979','#a8f0b0'];
let mode=['host','phone','tv'].includes(params.get('mode'))?params.get('mode'):'host', code=(params.get('code')||'').toUpperCase(), hostKey=null, player=null, token=null,data=null,offset=0,pollTimer,bc=null,files=[],file=null,objectURL=null,tvEnabled=false,tvReady=false,tvFile=null,tvURL=null,tvRound=0,startRound=0,lastRound=-1,lastPhase='',catalogSeen=new Set(),localSeen=new Set(),currentScoreKey='',controlBusy=false;
let externalRound=false,externalBusy=false;
let pollRequest=0,pollAbort=null,pollFailures=0,createBusy=false,seatBusy=false,scoreBusy=false;
let scoreMarkup='',seatMarkup='',tvGeneration=0;
let qrRendered='',autoRunning=false,autoBusy=false,autoCount=0,autoTotal=0,autoRevealAt=0,autoElapsed=false,clipOffset=0,tvSeek=0,autoRunId=0;
const valid=c=>/^[A-HJ-NP-Z2-9]{12}$/.test(c), key='music-room:';
try{if(mode==='host'){const session=JSON.parse(sessionStorage.getItem(key+'host')||'null');if(session&&(!code||code===session.code)){code=session.code;hostKey=session.hostKey;externalRound=!!session.externalRound;let a=session.answer||{};for(const id of ['title','artist','year'])$(id).value=a[id]||''}}else if(valid(code)){const saved=JSON.parse(sessionStorage.getItem(key+code+':seat')||'null');if(saved){player=saved.seat;token=saved.token}}}catch{}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function setText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value}
function notice(s=''){setText('notice',s)}
function updateUrl(){history.replaceState(null,'','?mode='+mode+(code?'&code='+encodeURIComponent(code):''))}
function localSave(){try{if(mode==='host'&&hostKey)sessionStorage.setItem(key+'host',JSON.stringify({code,hostKey,externalRound,answer:{title:$('title').value,artist:$('artist').value,year:$('year').value}}));else if(mode==='phone'&&token)sessionStorage.setItem(key+code+':seat',JSON.stringify({seat:player,token}));}catch{}}
function clearSeat(){try{sessionStorage.removeItem(key+code+':seat')}catch{}player=null;token=null;currentScoreKey=''}
const retryKey=()=>crypto.randomUUID()+crypto.randomUUID();
function readPendingCreate(){try{return JSON.parse(sessionStorage.getItem(key+'create-pending')||'null')}catch{return null}}
function savePendingCreate(value){try{if(value)sessionStorage.setItem(key+'create-pending',JSON.stringify(value));else sessionStorage.removeItem(key+'create-pending')}catch{}}
function readPendingSeat(roomCode=code){try{return JSON.parse(sessionStorage.getItem(key+roomCode+':join-pending')||'null')}catch{return null}}
function savePendingSeat(value,roomCode=code){try{if(value)sessionStorage.setItem(key+roomCode+':join-pending',JSON.stringify(value));else sessionStorage.removeItem(key+roomCode+':join-pending')}catch{}}
function clearHostSession(roomCode){
 try{const saved=JSON.parse(sessionStorage.getItem(key+'host')||'null');if(saved?.code===roomCode)sessionStorage.removeItem(key+'host')}catch{}
}
function stopPolling(){clearTimeout(pollTimer);pollRequest++;pollAbort?.abort();pollAbort=null}
function resetRoomMedia(){
 autoRunning=false;autoRunId++;autoRevealAt=0;autoElapsed=false;externalRound=false;
 $('audio').pause();$('tvAudio').pause();if(mode==='host')bc?.postMessage({kind:'stop'});
 bc?.close();bc=null;tvReady=false;tvEnabled=false;tvGeneration++;
 if(objectURL)URL.revokeObjectURL(objectURL);
 if(tvURL)URL.revokeObjectURL(tvURL);
 objectURL=null;tvURL=null;file=null;tvFile=null;tvRound=0;clipOffset=0;
 for(const id of ['audio','tvAudio']){$(id).removeAttribute('src');$(id).load()}
}
function changeRoom(){
 stopPolling();resetRoomMedia();data=null;hostKey=null;player=null;token=null;
 lastRound=-1;lastPhase='';currentScoreKey='';scoreMarkup='';seatMarkup='';qrRendered='';pollFailures=0;
}
function url(m){let u=new URL(location.href);u.search='?mode='+m+'&code='+encodeURIComponent(code);return u.href}
async function call(kind,values={}){
 const controller=new AbortController();
 const deadline=setTimeout(()=>controller.abort(),10000);
 try{
  const r=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,body:JSON.stringify({kind,code,...values})});
  const j=await r.json();if(!r.ok){const e=Error(j.error||'Błąd połączenia');e.status=r.status;throw e}return j
 }catch(e){if(e.name==='AbortError')throw Error('Połączenie trwa za długo. Ponów próbę.');throw e}
 finally{clearTimeout(deadline)}
}
function setup(){document.body.classList.toggle('tvMode',mode==='tv');document.body.classList.toggle('phoneMode',mode==='phone');$('join').hidden=!!data;$('playing').hidden=!data;$('createBox').hidden=mode!=='host';$('joinBox').hidden=!!data;if(document.activeElement!==$('code'))$('code').value=code;$('roomBadge').textContent=code||'WSPÓLNY QUIZ';$('host').hidden=mode!=='host'||!hostKey;$('quickControls').hidden=mode!=='host'||!hostKey;$('phone').hidden=mode!=='phone';$('tv').hidden=mode!=='tv'}
function configureChannel(){
 if(bc)bc.close();bc=null;tvReady=false;if(!valid(code)||!('BroadcastChannel'in window))return;
 bc=new BroadcastChannel('music-audio:'+code);
 bc.onmessage=async e=>{const m=e.data;if(!m||typeof m!=='object')return;
  if(mode==='host'){if(m.kind==='tv-ready'){tvReady=true;notice('Ekran TV gotowy do lokalnego dźwięku.')}if(m.kind==='tv-error'){notice('Dźwięk TV: kliknij Włącz dźwięk na karcie TV.');if(autoRunning){autoRunning=false;renderHost()}}if(m.kind==='ended'&&data?.round===m.round)autoElapsed=true;return}
  if(mode!=='tv')return;
  if(m.kind==='ping'&&tvEnabled)bc.postMessage({kind:'tv-ready'});
  if(m.kind==='stage'&&m.file instanceof Blob&&Number.isInteger(m.round)&&m.round>=tvRound){tvGeneration++;if(tvURL)URL.revokeObjectURL(tvURL);tvFile=m.file;tvURL=URL.createObjectURL(tvFile);$('tvAudio').src=tvURL;tvRound=m.round;tvSeek=Number(m.offset)||0;$('tvAudioStatus').textContent='Plik gotowy. Dźwięk pozostaje na tym urządzeniu.'}
  if(m.kind==='play'&&m.round===tvRound&&tvEnabled&&tvFile){try{const generation=tvGeneration;let a=$('tvAudio');await waitMedia(a);if(generation!==tvGeneration||m.round!==tvRound)return;a.currentTime=Math.max(0,Math.min(tvSeek,a.duration||0));await a.play();if(generation!==tvGeneration||m.round!==tvRound){a.pause();return}$('tvAudioStatus').textContent='Odtwarzanie audio · bez teledysku'}catch{$('tvAudioStatus').textContent='Kliknij Włącz dźwięk ponownie.';bc?.postMessage({kind:'tv-error'})}}
  if(m.kind==='stop'){tvGeneration++;$('tvAudio').pause()}
 };
 if(mode==='host')bc.postMessage({kind:'ping'});
}
function setJoinBusy(busy){
 createBusy=busy;
 for(const id of ['create','joinPhone','joinTV'])$(id).disabled=busy;
}
async function create(){
 if(createBusy)return;
 const pendingCreate=readPendingCreate();
 const names=Array.isArray(pendingCreate?.players)?pendingCreate.players:$('names').value.split(/\n+/).map(s=>s.trim()).filter(Boolean);
 if(names.length<2||names.length>8||names.some(n=>typeof n!=='string'||!n.trim()||n.length>24)||new Set(names.map(n=>n.toLowerCase())).size!==names.length){
  notice('Wpisz 2–8 różnych imion lub pseudonimów (do 24 znaków).');return;
 }
 setJoinBusy(true);
 try{
  notice(pendingCreate?'Odzyskuję poprzedni pokój…':'Tworzę pokój…');
  // Persist both the chosen names and retry key before contacting the server.
  // An ambiguous timeout/reload can recover the same room and host credential.
  const pending=pendingCreate||{players:names,creationKey:retryKey()};
  savePendingCreate(pending);
  const r=await call('create',pending);
  globalThis.quizMetrics?.created();
  savePendingCreate(null);
  changeRoom();mode='host';code=r.code;hostKey=r.hostKey;
  localSave();updateUrl();configureChannel();await poll();$('share').open=false;
  if(data)notice('Pokój gotowy.');
 }catch(e){if(e.status===400)savePendingCreate(null);notice(e.message)}finally{setJoinBusy(false)}
}
function join(m){
 if(createBusy)return;
 const c=$('code').value.replace(/\s/g,'').trim().toUpperCase();
 if(!valid(c)){notice('Kod musi mieć 12 znaków.');return}
 changeRoom();mode=m;code=c;
 try{const saved=JSON.parse(sessionStorage.getItem(key+code+':seat')||'null');if(mode==='phone'){player=saved?.seat??null;token=saved?.token??null}}catch{}
 updateUrl();configureChannel();setup();void poll();
}
function total(seat){return data?.scores.find(x=>x.seat===seat)?.total??0}
function roundScore(seat){return data?.roundScores.find(x=>x.seat===seat)?.points}
function renderScores(){
 const order=data.players.map((n,i)=>({n,i,points:total(i)})).sort((a,b)=>b.points-a.points||a.i-b.i);
 const markup=order.map(({n,i,points})=>'<div class="score-card" style="--c:'+colors[i]+'"><span class="name">'+esc(n)+'</span><div class="score-num">'+points+'</div><small>'+((data.phase==='reveal'&&roundScore(i)!==undefined)?'Ta runda: +'+roundScore(i):'punkty')+'</small></div>').join('');
 if(markup!==scoreMarkup){$('scores').innerHTML=markup;scoreMarkup=markup}
}
function tick(){
 if(!data)return;const ms=Math.max(0,data.endAt-(Date.now()+offset));if(data.phase==='listening'){setText('remaining',Math.floor(Math.ceil(ms/1000)/60)+':'+String(Math.ceil(ms/1000)%60).padStart(2,'0'));$('progress').max=data.seconds;$('progress').value=ms/1000;setText('phaseTitle',ms>0?'Jaka to piosenka?':'Czas minął!');setText('phaseHint',ms>0?'Zgadujcie tytuł, wykonawcę i rok.':'Czekamy na odsłonięcie odpowiedzi.');if(ms<=0){$('audio').pause();$('tvAudio').pause()}}
}
function renderStage(){
 const p=data.phase;const showQR=(mode==='tv'||mode==='host')&&p==='waiting';
 $('lobbyQR').hidden=!showQR;
 if(showQR){$('joinedCount').textContent=data.seats.length+'/'+data.players.length+' gotowych';const link=url('phone');if(qrRendered!==link&&typeof window.qrcode==='function'){const qr=window.qrcode(0,'M');qr.addData(link,'Byte');qr.make();$('qrCode').innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});qrRendered=link}}
$('stage').classList.toggle('listening',p==='listening');$('roundLabel').textContent='RUNDA '+data.round;$('clock').hidden=p!=='listening';$('answer').hidden=!data.answer;
 $('phaseTitle').textContent=({waiting:'Gotowi na pierwszy kawałek?',listening:'Jaka to piosenka?',reveal:'Rozpoznaliście?',finished:'Koniec gry!'})[p]||'';
 $('phaseHint').textContent=({waiting:'Połącz telewizor i telefony. Potem losujemy.',reveal:'Każdy zapisuje punkty na telefonie.',finished:'Dzięki za wspólną zabawę!'})[p]||'';
 if(data.answer){$('ansTitle').textContent=data.answer.external?'Sprawdźcie odpowiedź w odtwarzaczu':data.answer.title||'—';$('ansArtist').textContent=data.answer.external?'Zaznaczcie, co odgadliście.':data.answer.artist||'—';$('ansYear').textContent=data.answer.external?'':data.answer.year||'Rok niepodany'}
 if(p!=='listening'){if(!(mode==='host'&&controlBusy))$('audio').pause();if(!(mode==='tv'&&p!=='finished'&&tvRound>data.round))$('tvAudio').pause()}
 tick()
}
function renderPhone(){
 $('phoneTitle').textContent=player===null?'Kim grasz?':data.players[player]+' · '+total(player)+' pkt';
 $('leave').hidden=player===null;$('seats').hidden=player!==null;
 if(player===null){
  const pending=readPendingSeat(),isRetry=i=>pending?.seat===i;
  const taken=i=>data.seats.includes(i)&&!isRetry(i);
  const markup=data.players.map((n,i)=>'<button data-seat="'+i+'" '+(taken(i)?'disabled':'')+'>'+esc(n)+(isRetry(i)?' · ponów':taken(i)?' · zajęte':'')+'</button>').join('');
  if(markup!==seatMarkup){$('seats').innerHTML=markup;seatMarkup=markup}
  for(const b of $('seats').querySelectorAll('button')){const i=Number(b.dataset.seat);b.disabled=seatBusy||data.phase==='finished'||taken(i)||(pending&&!isRetry(i));}
 }
 $('scoreForm').hidden=player===null||data.phase!=='reveal';
 const k=data.round+':'+data.phase+':'+player;
 if(k!==currentScoreKey){currentScoreKey=k;['pTitle','pArtist','pYear'].forEach(id=>$(id).checked=false);$('scoreSaved').textContent=roundScore(player)===undefined?'':'Zapisano '+roundScore(player)+' pkt. Możesz poprawić wynik.'}
 if(data.phase==='reveal'){for(const [id,k] of [['pTitle','title'],['pArtist','artist'],['pYear','year']]){let el=$(id);el.disabled=!data.answer?.external&&!data.answer?.[k];if(el.disabled)el.checked=false}}
 if(data.phase==='reveal'&&roundScore(player)!==undefined)setText('scoreSaved','Zapisano '+roundScore(player)+' pkt. Możesz poprawić wynik.');
 $('submitScore').disabled=scoreBusy;
 $('zeroScore').disabled=scoreBusy;
 $('leave').disabled=scoreBusy||seatBusy;
}
function renderHost(){
 $('quickControls').hidden=false;
 $('autoSetup').hidden=autoRunning||data.phase==='listening';
 $('externalStart').hidden=autoRunning||data.phase==='listening'||data.phase==='finished';
 $('externalStart').disabled=controlBusy||externalBusy||autoBusy;
 $('externalStart').textContent=data.phase==='reveal'?'Następna runda':(data.seats.length===data.players.length?'Start gry':'Start · '+data.seats.length+'/'+data.players.length+' graczy');
 $('externalReveal').hidden=!externalRound||data.phase!=='listening';
 $('externalReveal').disabled=controlBusy||externalBusy;
 $('autoStart').hidden=!files.length||autoRunning||data.phase==='listening'||data.phase==='finished';
 $('autoStart').disabled=autoBusy||controlBusy;$('autoStart').textContent='Automat z własnych utworów';
 $('autoStop').hidden=!autoRunning; $('autoStop').disabled=controlBusy;
 $('manual').hidden=autoRunning;
 $('share').hidden=autoRunning;
 $('finish').disabled=data.phase==='listening'||autoRunning;
 if(autoRunning){let done=data.roundScores.filter(x=>data.seats.includes(x.seat)).length;$('autoHint').textContent=data.phase==='reveal'?'Punkty: '+done+'/'+data.seats.length+' · następna runda automatycznie':'Automat · utwór '+autoCount+'/'+autoTotal}
 else $('autoHint').textContent=data.phase==='listening'?'Odtwórz muzykę niezależnie.':data.phase==='reveal'?'Każdy zapisuje punkty; rozpocznij następną rundę, gdy gotowi.':'Uruchom muzykę na swoim telefonie lub głośniku. Start, gdy wszyscy dołączą.';
 $('shareCode').textContent=code;$('tvLink').value=url('tv');$('phoneLink').value=url('phone');
 $('start').disabled=!['waiting','reveal'].includes(data.phase)||controlBusy||autoBusy;
 $('close').disabled=controlBusy;
 $('reveal').disabled=data.phase!=='listening'||controlBusy;$('finish').disabled=autoRunning||!['waiting','reveal'].includes(data.phase);
 $('hostScores').hidden=data.phase!=='reveal';
 if(data.phase==='reveal'){
  if(lastRound!==data.round||lastPhase!==data.phase||!$('hostScoreRows').children.length){
   const max=data.answer?.external?3:['title','artist','year'].filter(k=>data.answer?.[k]).length;
   $('hostScoreRows').innerHTML=data.players.map((n,i)=>'<div class="hostScoreRow"><span>'+esc(n)+' · <b data-current="'+i+'">—</b></span><select data-draft="'+i+'">'+Array.from({length:max+1},(_,p)=>p).map(p=>'<option>'+p+'</option>').join('')+'</select><button data-award="'+i+'">Zapisz</button></div>').join('');
  }
  for(let i=0;i<data.players.length;i++){let b=document.querySelector('[data-current="'+i+'"]');if(b)b.textContent=roundScore(i)===undefined?'brak wyniku':roundScore(i)+' pkt'}
 }
}
function render(){setup();renderStage();renderScores();if(mode==='host'&&hostKey)renderHost();if(mode==='phone')renderPhone();lastRound=data.round;lastPhase=data.phase}
async function poll(){
 if(!valid(code))return;
 clearTimeout(pollTimer);
 pollAbort?.abort();
 const request=++pollRequest,roomCode=code,requestMode=mode,controller=new AbortController();
 pollAbort=controller;
 let retry=true,timedOut=false;
 const deadline=setTimeout(()=>{timedOut=true;controller.abort()},10000);
 const isCurrent=()=>request===pollRequest&&roomCode===code&&requestMode===mode;
 try{
  const pending=requestMode==='phone'?readPendingSeat(roomCode):null;
  const owner=requestMode==='phone'?(player!==null&&token?{seat:player,token}:pending?{seat:pending.seat,token:pending.seatKey}:null):null;
  const headers=owner?{'X-Music-Seat':String(owner.seat),'X-Music-Token':owner.token}:{};
  const r=await fetch('/api/room?code='+encodeURIComponent(roomCode),{cache:'no-store',headers,signal:controller.signal});
  const j=await r.json();
  if(!isCurrent())return;
  if(!r.ok){
   if(r.status===404){
    retry=false;clearSeat();savePendingSeat(null,roomCode);if(mode==='host')clearHostSession(roomCode);
    changeRoom();setup();notice(j.error);return;
   }
   throw Error(j.error||'Błąd połączenia');
  }
  if(j.code!==roomCode)throw Error('Nieprawidłowa odpowiedź pokoju');
  pollFailures=0;offset=j.serverTime-Date.now();data=j;
  if(mode==='phone'){
   // An index can be occupied by a new participant after a lost leave response.
   // Clear only when proof was for this current token, not a stale request.
   if(player!==null&&(!data.seats.includes(player)||(data.seatValid===false&&owner?.token===token)))clearSeat();
   const stillPending=readPendingSeat(roomCode);
   if(player===null&&stillPending&&owner?.token===stillPending.seatKey){
    if(data.seatValid===true){player=stillPending.seat;token=stillPending.seatKey;localSave();savePendingSeat(null,roomCode);notice('Miejsce odzyskane.')}
    else if(data.seatValid===false&&data.seats.includes(stillPending.seat)){savePendingSeat(null,roomCode);notice('Miejsce jest już zajęte.')}
   }
  }
  if(mode==='host'){
   const active=data.phase==='listening'&&(data.externalRound===true||(data.externalRound==null&&externalRound));
   if(active!==externalRound){externalRound=active;localSave()}
  }
  render();
 }catch(e){
  if(isCurrent()&&(timedOut||e.name!=='AbortError')){pollFailures++;notice(timedOut?'Połączenie z pokojem trwa za długo. Ponawiam…':e.message||'Błąd połączenia')}
 }finally{
  clearTimeout(deadline);
  if(isCurrent()){
   pollAbort=null;
   if(retry&&valid(code)){
    const base=data?.phase==='finished'?5000:document.visibilityState==='hidden'?2500:data?.phase==='waiting'?1000:data?.phase==='reveal'?1200:850;
    pollTimer=setTimeout(poll,Math.min(8000,base*(2**Math.min(pollFailures,3))));
   }
  }
 }
}
async function attachSeat(seat){
 if(seatBusy||player!==null)return;
 const roomCode=code;
 const prior=readPendingSeat(roomCode);
 if(prior&&prior.seat!==seat){notice('Ponów wybór poprzedniego miejsca.');return}
 const pending=prior||{seat,seatKey:retryKey()};
 savePendingSeat(pending,roomCode);
 seatBusy=true;if(data)renderPhone();
 try{
  const r=await call('join',pending);
  if(code!==roomCode||mode!=='phone')return;
  player=r.seat;token=r.token;localSave();savePendingSeat(null,roomCode);await poll();
 }catch(e){
  if(e.status===400||e.status===409||e.status===404){savePendingSeat(null,roomCode);if(code===roomCode&&mode==='phone')await poll()}
  if(code===roomCode&&mode==='phone')notice(e.message)
 }finally{seatBusy=false;if(data&&mode==='phone')renderPhone()}
}
async function score(points,seat=player,host=false){
 if(scoreBusy||data?.phase!=='reveal')return;
 scoreBusy=true;if(!host)renderPhone();
 const roomCode=code,round=data.round;
 try{await call(host?'award':'score',{seat,round,points,...(host?{hostKey}:{token})});if(code!==roomCode)return;await poll();notice('Punkty zapisane.')}
 catch(e){if(code===roomCode&&mode==='phone'&&!host&&e.status===403){clearSeat();await poll()}if(code===roomCode)notice(e.message)}finally{scoreBusy=false;if(data&&mode==='phone')renderPhone()}
}
function chooseFrom(pool,seen){let options=pool.filter(x=>!seen.has(x));if(!options.length){seen.clear();options=pool}if(!options.length)return null;let x=options[Math.floor(Math.random()*options.length)];seen.add(x);return x}
function assignMeta(a,b,c){$('title').value=a||'';$('artist').value=b||'';$('year').value=c??'';localSave()}
function pickLocal(){clipOffset=0;if(!files.length){notice('Najpierw wybierz własne pliki.');return}file=chooseFrom(files,localSeen);if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(file);let a=$('audio');a.src=objectURL;a.hidden=false;const stem=file.name.replace(/\.[^.]+$/,'');let m=stem.match(/^(.+?)\s[-–—]\s(.+?)(?:\s*\((\d{4})\))?$/);assignMeta(m?m[2]:stem,m?m[1]:'',m?.[3]||'');$('fileStatus').textContent='Wybrano własny plik (tylko u Ciebie).';notice('Plik gotowy. Sprawdź tytuł i wykonawcę.')}
function pickCatalog(){clipOffset=0;let v=$('category').value,pool=genrePools.get(v)??(v==='polish'?polishHits:v==='kpop'?kpop:v==='top'?top250:/^\d/.test(v)?songs.filter(x=>Number(x[3])>=Number(v)&&Number(x[3])<Number(v)+10):[...songs,...polishHits,...kpop,...top250]);let x=chooseFrom(pool,catalogSeen);if(!x)return;file=null;$('audio').pause();$('audio').hidden=true;$('fileStatus').textContent='Tryb ręczny: tytuł z katalogu, odtwarzanie przez prowadzącego.';assignMeta(x[1],x[2],v==='top'?'':x[3]);notice('Wylosowano metadane. Odtwórz utwór we własnym źródle.')}
async function startExternal(){
 if(controlBusy||externalBusy||!data||!['waiting','reveal'].includes(data.phase))return;
 externalBusy=true;controlBusy=true;
 try{const roundBefore=data.round;file=null;$('audio').pause();bc?.postMessage({kind:'stop'});assignMeta('','','');await call('start',{hostKey,round:roundBefore,seconds:Number($('autoSeconds').value),external:true});globalThis.quizMetrics?.roomRound(roundBefore===0);externalRound=true;localSave();await poll();notice('Runda rozpoczęta. Odtwórz utwór na swoim urządzeniu.')}
 catch(e){notice(e.message)}finally{controlBusy=false;externalBusy=false;if(data)renderHost()}
}
async function revealExternal(){
 if(controlBusy||externalBusy||!externalRound||data?.phase!=='listening')return;
 externalBusy=true;controlBusy=true;
 try{await call('reveal',{hostKey,round:data.round,external:true});externalRound=false;localSave();await poll();notice('Sprawdźcie odpowiedź w odtwarzaczu i przyznajcie punkty.')}
 catch(e){notice(e.message)}finally{controlBusy=false;externalBusy=false;if(data)renderHost()}
}
async function start(){
 if(controlBusy||!data||!['waiting','reveal'].includes(data.phase))return;let seconds=Number($('seconds').value),route=$('audioRoute').value;
 if(!$('title').value.trim()&&!$('artist').value.trim()){notice('Wpisz tytuł lub wykonawcę przed rundą.');return}
 if(file&&route==='tv'&&(!bc||!tvReady)){notice('Otwórz ekran TV w tym samym Chrome i kliknij Włącz dźwięk.');return}
 externalRound=false;controlBusy=true;
 try{
  let next=data.round+1;
  if(file&&route==='host'){let a=$('audio');a.currentTime=clipOffset;await a.play()}
  if(file&&route==='tv')bc.postMessage({kind:'stage',round:next,file,offset:clipOffset});
  await call('start',{hostKey,round:data.round,seconds});globalThis.quizMetrics?.roomRound(next===1);startRound=next;
  localSave();await poll();
  if(file&&route==='tv')bc.postMessage({kind:'play',round:next});
  notice('Runda rozpoczęta.');return true;
 }catch(e){$('audio').pause();bc?.postMessage({kind:'stop'});notice(e.message);return false}finally{controlBusy=false;if(data)renderHost()}
}
async function reveal(){if(controlBusy||!data)return;controlBusy=true;try{let title=$('title').value,artist=$('artist').value,year=$('year').value;await call('reveal',{hostKey,round:data.round,title,artist,year});$('audio').pause();bc?.postMessage({kind:'stop'});await poll();notice('Odpowiedź odsłonięta. Zapiszcie punkty.');return true}catch(e){notice(e.message);return false}finally{controlBusy=false;if(data)renderHost()}}
function copy(id){const val=$(id).value;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(val).then(()=>notice('Skopiowano link.')).catch(()=>{$(id).select();notice('Skopiuj zaznaczony link.')});else $(id).select()}
$('create').onclick=create;$('joinPhone').onclick=()=>join('phone');$('joinTV').onclick=()=>join('tv');$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
$('seats').onclick=e=>{let b=e.target.closest('[data-seat]');if(b&&!b.disabled)attachSeat(Number(b.dataset.seat))};
$('leave').onclick=async()=>{
 if(seatBusy||scoreBusy||player===null)return;
 const roomCode=code;
 seatBusy=true;renderPhone();
 try{await call('leave',{seat:player,token});if(code!==roomCode||mode!=='phone')return;clearSeat();await poll();notice('Miejsce zwolnione.')}
 catch(e){if(code===roomCode&&mode==='phone'&&e.status===403){clearSeat();await poll()}if(code===roomCode)notice(e.message)}finally{seatBusy=false;if(data&&mode==='phone')renderPhone()}
};
$('submitScore').onclick=()=>score(['pTitle','pArtist','pYear'].filter(id=>$(id).checked&&!$(id).disabled).length);$('zeroScore').onclick=()=>score(0);
$('hostScoreRows').onclick=e=>{let b=e.target.closest('[data-award]');if(b){let i=Number(b.dataset.award);score(Number(document.querySelector('[data-draft="'+i+'"]').value),i,true)}};
$('files').onchange=()=>{files=[...$('files').files];localSeen.clear();file=null;clipOffset=0;$('audio').pause();$('audio').hidden=true;$('libraryStatus').textContent=files.length?files.length+' utworów gotowych.':'Wybierz utwory raz; potem losujemy automatycznie.';if(data)renderHost()};$('drawLocal').onclick=pickLocal;$('drawCatalog').onclick=pickCatalog;$('start').onclick=()=>{clipOffset=0;void start()};$('reveal').onclick=reveal;for(let id of ['title','artist','year'])$(id).oninput=localSave;
$('audioRoute').onchange=()=>{if($('audioRoute').value==='tv')bc?.postMessage({kind:'ping'})};
$('audioEnable').onclick=async()=>{tvEnabled=true;bc?.postMessage({kind:'tv-ready'});$('audioEnable').textContent='Dźwięk TV gotowy';$('tvAudioStatus').textContent='Czekam na własny plik prowadzącego.';if(tvFile&&data?.phase==='listening'){try{await $('tvAudio').play();$('tvAudioStatus').textContent='Odtwarzanie audio · bez teledysku'}catch{notice('Odtwarzanie zablokowane. Kliknij ponownie.')}}};
$('copyTV').onclick=()=>copy('tvLink');$('copyPhone').onclick=()=>copy('phoneLink');$('openTV').onclick=()=>window.open(url('tv'),'_blank','noopener');
$('finish').onclick=async()=>{
 if(controlBusy||!data)return;
 controlBusy=true;
 try{await call('finish',{hostKey,round:data.round});await poll()}catch(e){notice(e.message)}
 finally{controlBusy=false;if(data)renderHost()}
};
$('close').onclick=async()=>{
 if(controlBusy||!confirm('Zamknąć pokój i zakończyć wspólną grę?'))return;
 controlBusy=true;
 try{await call('close',{hostKey});clearHostSession(code);changeRoom();code='';setup();updateUrl();notice('Pokój zamknięty.')}
 catch(e){notice(e.message)}finally{controlBusy=false;if(data)renderHost()}
};
function waitMedia(a){
 if(a.error)return Promise.reject(Error('Nie udało się odczytać pliku audio.'));
 if(a.readyState>=1&&Number.isFinite(a.duration))return Promise.resolve();
 return new Promise((resolve,reject)=>{let timer;const clean=()=>{clearTimeout(timer);a.removeEventListener('loadedmetadata',ok);a.removeEventListener('error',fail)};const ok=()=>{clean();resolve()};const fail=()=>{clean();reject(Error('Nie udało się odczytać pliku audio.'))};a.addEventListener('loadedmetadata',ok,{once:true});a.addEventListener('error',fail,{once:true});timer=setTimeout(fail,6000)})
}
function nameMeta(f){let stem=f.name.replace(/\.[^.]+$/,'');let m=stem.match(/^(.+?)\s[-–—]\s(.+?)(?:\s*\((\d{4})\))?$/);return {title:m?m[2]:stem,artist:m?m[1]:'',year:m?.[3]||''}}
function trimTag(v){return v.replace(/\0/g,'').trim().slice(0,120)}
async function readMeta(f){
 let m=nameMeta(f);try{
 const raw=new Uint8Array(await f.slice(0,Math.min(f.size,512000)).arrayBuffer());
 const tag=(i,n)=>String.fromCharCode(...raw.subarray(i,i+n));const sync=(i)=>((raw[i]&127)<<21)|((raw[i+1]&127)<<14)|((raw[i+2]&127)<<7)|(raw[i+3]&127);
 if(tag(0,3)==='ID3'&&[3,4].includes(raw[3])){let end=Math.min(raw.length,10+sync(6)),i=10,v=raw[3];if(raw[5]&64){let n=v===4?sync(i):new DataView(raw.buffer).getUint32(i);i+=v===4?n:n+4}
 while(i+10<end){let id=tag(i,4),n=v===4?sync(i+4):new DataView(raw.buffer).getUint32(i+4);if(!/^[A-Z0-9]{4}$/.test(id)||n<1||i+10+n>end)break;
 if(['TIT2','TPE1','TYER','TDRC'].includes(id)){let enc=raw[i+10],b=raw.subarray(i+11,i+10+n),codec=enc===0?'windows-1252':enc===3?'utf-8':enc===2?'utf-16be':(b[0]===254&&b[1]===255?'utf-16be':'utf-16le');let val=trimTag(new TextDecoder(codec).decode(b));if(val){if(id==='TIT2')m.title=val;if(id==='TPE1')m.artist=val;if(id==='TYER'||id==='TDRC')m.year=val.match(/\d{4}/)?.[0]||m.year}}i+=10+n}}
 if((!m.artist||!m.year)&&f.size>128){let a=new Uint8Array(await f.slice(-128).arrayBuffer());if(String.fromCharCode(...a.slice(0,3))==='TAG'){let d=b=>trimTag(new TextDecoder('windows-1252').decode(b));m.title=d(a.slice(3,33))||m.title;m.artist=d(a.slice(33,63))||m.artist;m.year=d(a.slice(93,97))||m.year}}
 }catch{}return m
}
async function autoRound(run){
 if(!autoRunning||autoBusy||run!==autoRunId||!data||!['waiting','reveal'].includes(data.phase))return;
 autoBusy=true;autoElapsed=false;
 try{
  if(autoCount>=autoTotal){autoRunning=false;await call('finish',{hostKey,round:data.round});await poll();notice('Turniej zakończony.');return}
  let remaining=files.filter(x=>!localSeen.has(x));if(!remaining.length)throw Error('Koniec playlisty.');
  file=remaining[Math.floor(Math.random()*remaining.length)];localSeen.add(file);let meta=await readMeta(file);
  if(!autoRunning||run!==autoRunId)return;
  if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(file);let a=$('audio');a.src=objectURL;a.hidden=true;await waitMedia(a);
  assignMeta(meta.title,meta.artist,meta.year);let secs=Number($('autoSeconds').value);$('seconds').value=String(secs);$('audioRoute').value=tvReady?'tv':'host';
  clipOffset=Math.max(0,Math.random()*Math.max(0,a.duration-secs-1));
  if(!autoRunning||run!==autoRunId)return;
  autoCount++;let ok=await start();if(!ok){autoCount--;localSeen.delete(file);autoRunning=false;return}
  notice('');
 }catch(e){autoRunning=false;notice(e.message+' Możesz ponownie wybrać playlistę.');}
 finally{autoBusy=false;if(data)renderHost()}
}
async function autoStep(){
 if(!autoRunning||autoBusy||controlBusy||!data||mode!=='host')return;
 if(data.phase==='listening'&&(autoElapsed||Date.now()+offset>=data.endAt||($('audioRoute').value==='host'&&$('audio').ended))){
  autoBusy=true;let ok=await reveal();autoRevealAt=Date.now();autoBusy=false;if(!ok)autoRunning=false;if(data&&mode==='host'&&hostKey)renderHost();return
 }
 if(data.phase==='reveal'&&autoRevealAt){
  let waited=Date.now()-autoRevealAt,all=data.seats.length>0&&data.seats.every(i=>roundScore(i)!==undefined);
  if(waited>=18000||(all&&waited>=3000)){autoRevealAt=0;await autoRound(autoRunId)}
 }
}
$('externalStart').onclick=startExternal;$('externalReveal').onclick=revealExternal;
$('autoStart').onclick=()=>{if(autoRunning||autoBusy||controlBusy||!data||!['waiting','reveal'].includes(data.phase))return;if(!files.length){$('files').click();return}autoRunning=true;autoCount=0;autoRevealAt=0;autoElapsed=false;localSeen.clear();let limit=$('autoLimit').value;autoTotal=limit==='all'?files.length:Math.min(files.length,Number(limit));$('manual').open=false;$('share').open=false;renderHost();void autoRound(++autoRunId)};
$('autoStop').onclick=async()=>{if(controlBusy)return;autoRunning=false;autoRunId++;$('audio').pause();bc?.postMessage({kind:'stop'});if(data?.phase==='listening')await reveal();if(data)renderHost();notice('Automat zatrzymany.')};
$('tvAudio').addEventListener('ended',()=>{if(mode==='tv')bc?.postMessage({kind:'ended',round:tvRound})});
$('audio').addEventListener('ended',()=>{if(autoRunning)autoElapsed=true});
setInterval(()=>{void autoStep();if(externalRound&&data?.phase==='listening'&&Date.now()+offset>=data.endAt)void revealExternal()},350);
setInterval(tick,160);
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&valid(code))void poll()});
setup();if(valid(code)){configureChannel();void poll()}

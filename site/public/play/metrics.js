/* Anonymous aggregate events only. No cookies, storage, visitor ID, URL or room data. */
(() => {
  'use strict';
  if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1') return;
  const params=new URLSearchParams(location.search);
  const isRoom=location.pathname.endsWith('/room.html');
  const role=['phone','tv'].includes(params.get('mode'))?params.get('mode'):'host';
  const pageMode=isRoom?'room_'+role:'classic';
  let refHost='', refOrigin='';
  try{const ref=new URL(document.referrer);refHost=ref.hostname.toLowerCase();refOrigin=ref.origin}catch{}
  const tagged=['x','twitter'].includes((params.get('utm_source')||'').toLowerCase());
  const source=tagged||['x.com','twitter.com','t.co'].some(h=>refHost===h||refHost.endsWith('.'+h))?'x':refOrigin&&refOrigin!==location.origin?'other':'direct';
  function record(event,mode){
    try{void fetch('/api/usage',{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,mode,source}),keepalive:true}).catch(()=>{})}catch{}
  }
  let visited=false,classicStarted=false;
  function visit(){if(visited||document.visibilityState!=='visible')return;visited=true;record('visit',pageMode)}
  visit();document.addEventListener('visibilitychange',visit);
  globalThis.quizMetrics={
    classicRound(){if(!classicStarted){classicStarted=true;record('game_start','classic')}record('round_start','classic')},
    created(){record('room_created','room_host')},
    roomRound(first){if(first)record('game_start','room_host');record('round_start','room_host')}
  };
})();

import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { genrePools } from './public/play/genres.js';

const source=fs.readFileSync('public/play/room.js','utf8').replace(/^import .*;$/gm,'');
const elements=new Map(),session=new Map(),network=[],timers=new Map();
let nextTimer=0,qrValue='';
class Element{
  constructor(){this.value='';this.hidden=false;this.disabled=false;this.checked=false;this.textContent='';this.innerHTML='';this.children=[];this.classList={toggle(){}}}
  addEventListener(){}
  removeEventListener(){}
  querySelectorAll(){return []}
  pause(){}
  load(){}
  removeAttribute(){}
}
const el=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)};
const document={getElementById:el,body:new Element(),querySelector:()=>null,visibilityState:'visible'};
const location={search:'',href:'https://test.invalid/play/room.html'};
const sessionStorage={getItem:k=>session.get(k)??null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)};
function fetch(url,options){
  return new Promise((resolve,reject)=>network.push({url,options,resolve,reject}));
}
const metrics=[];
const context=vm.createContext({quizMetrics:{roomRound:first=>metrics.push(first),created(){}},
  document,location,sessionStorage,crypto:webcrypto,history:{replaceState(){}},URL,URLSearchParams,AbortController,Blob,TextDecoder,fetch,
  navigator:{},window:{qrcode:()=>({addData:s=>{qrValue=s},make(){},createSvgTag:()=>'<svg>QR</svg>'})},
  songs:[],kpop:[],top250:[],polishHits:[],genrePools,
  setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,delay});return id},
  clearTimeout:id=>timers.delete(id),
  setInterval:()=>0,confirm:()=>true,
});
vm.runInContext(source+`\nconst test = {poll,create,join,startExternal,attachSeat,score,pickCatalog,
  setRoom(c,m,k){code=c;mode=m;hostKey=k;data=null},get(){return {code,mode,data,hostKey,token,player,pollFailures,externalRound}}};`,context);
const test=vm.runInContext('test',context);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const respond=(req,body,status=200)=>req.resolve({ok:status<300,status,json:async()=>body});
const state=(code,phase='waiting',round=0,answer=null,seats=[])=>({code,players:['Mama','Tata'],phase,round,endAt:Date.now()+5000,seconds:5,answer,seats,scores:[],roundScores:[],serverTime:Date.now()});
const a='ABCDEFGHJKLM',b='NPQRSTUVWXYZ';
let count=0;const pass=name=>{count++;console.log('PASS '+name)};

test.setRoom(a,'host','host-a');sessionStorage.setItem('music-room:host',JSON.stringify({code:b,hostKey:'host-b'}));
const stale=test.poll(),old=network.shift();
test.setRoom(b,'host','host-b');
const current=test.poll(),fresh=network.shift();
assert.equal(old.options.signal.aborted,true);
respond(fresh,state(b));await current;
respond(old,{error:'stary pokój'},404);await stale;
assert.equal(test.get().code,b);
assert.equal(test.get().hostKey,'host-b');
assert.equal(JSON.parse(sessionStorage.getItem('music-room:host')).code,b);
assert.equal(qrValue,'https://test.invalid/play/room.html?mode=phone&code='+b);
assert.equal(el('lobbyQR').hidden,false);
assert.ok(!el('externalStart').hidden);
pass('out-of-order 404 cannot erase current host; QR uses active room; no-file Start visible');

el('autoSeconds').value='5';
const start=test.startExternal();
let req=network.shift();
assert.deepEqual(JSON.parse(req.options.body),{kind:'start',code:b,hostKey:'host-b',round:0,seconds:5,external:true});
respond(req,{ok:true});await settle();
respond(network.shift(),state(b,'listening',1,null,[0,1]));await start;
assert.ok(el('answer').hidden&&el('externalStart').hidden);
assert.ok(!el('clock').hidden);
pass('start posts no file and keeps answer hidden during listening');

el('code').value=a;
test.join('phone');
respond(network.shift(),state(a,'listening',1,null,[]));await settle();
const seat=test.attachSeat(0);
const dup=test.attachSeat(1);await dup;
assert.equal(network.length,1);
respond(network.shift(),{seat:0,token:'seat-a'});await settle();
respond(network.shift(),state(a,'listening',1,null,[0]));await seat;
assert.equal(test.get().player,0);
pass('duplicate seat click ignored');

const reveal=test.poll();respond(network.shift(),state(a,'reveal',1,{external:true},[0]));await reveal;
for(const id of ['pTitle','pArtist','pYear'])assert.equal(el(id).disabled,false);
const scoring=test.score(3),duplicateScore=test.score(0);await duplicateScore;
assert.equal(network.length,1);
assert.equal(JSON.parse(network[0].options.body).points,3);
respond(network.shift(),{ok:true});await settle();
const scored=state(a,'reveal',1,{external:true},[0]);scored.scores=[{seat:0,total:3}];scored.roundScores=[{seat:0,points:3}];
respond(network.shift(),scored);await scoring;
assert.match(el('scoreSaved').textContent,/3 pkt/);
pass('external reveal enables all categories, one score request in flight');

const failure=test.poll();network.shift().reject(new Error('offline'));await failure;
assert.equal(test.get().pollFailures,1);
assert.ok([...timers.values()].some(t=>t.delay===2400));
pass('temporary network failure retries with backoff');

test.setRoom(b,'host',null);
el('names').value='Mama\nTata';
const creation=test.create(),duplicate=test.create();await duplicate;
assert.equal(network.length,1);
respond(network.shift(),{code:b,hostKey:'new-key'});await settle();
respond(network.shift(),state(b));await creation;
assert.equal(test.get().hostKey,'new-key');
assert.equal(el('create').disabled,false);
pass('double create does not create orphan rooms');


test.setRoom(b,'host',null);
el('names').value='Test A\nTest B';
const lostCreate=test.create(),lostReq=network.shift();
const lostBody=JSON.parse(lostReq.options.body);
const postTimer=[...timers.values()].find(t=>t.delay===10000);
assert.ok(postTimer,'POST has an explicit deadline');
postTimer.fn();assert.ok(lostReq.options.signal.aborted);
const abort=new Error('request aborted');abort.name='AbortError';lostReq.reject(abort);
await lostCreate;
assert.equal(el('create').disabled,false);
const retry=test.create(),retryReq=network.shift();
assert.deepEqual(JSON.parse(retryReq.options.body),lostBody);
respond(retryReq,{code:b,hostKey:lostBody.creationKey});
await settle();
respond(network.shift(),state(b));await retry;
assert.equal(sessionStorage.getItem('music-room:create-pending'),null);
pass('POST timeout unblocks host, persisted create retry uses same private key');

// A join already committed on the server, but its response never arrives.
// The next GET proves ownership using request headers (not URL) and restores it.
el('code').value=a;
test.join('phone');respond(network.shift(),state(a,'listening',2,null,[]));await settle();
const lostJoin=test.attachSeat(0),lostSeatReq=network.shift();
const seatBody=JSON.parse(lostSeatReq.options.body);
lostSeatReq.reject(new Error('lost response'));await lostJoin;
assert.equal(test.get().player,null);
assert.ok(sessionStorage.getItem('music-room:'+a+':join-pending'));
const recover=test.poll(),recoverReq=network.shift();
assert.equal(recoverReq.options.headers['X-Music-Seat'],'0');
assert.equal(recoverReq.options.headers['X-Music-Token'],seatBody.seatKey);
assert.ok(!recoverReq.url.includes(seatBody.seatKey));
respond(recoverReq,{...state(a,'listening',2,null,[0]),seatValid:true});await recover;
assert.equal(test.get().player,0);
assert.equal(test.get().token,seatBody.seatKey);
assert.equal(sessionStorage.getItem('music-room:'+a+':join-pending'),null);
pass('lost join response recovered through privately authenticated snapshot');

const reassigned=test.poll(),reassignedReq=network.shift();
respond(reassignedReq,{...state(a,'reveal',2,{external:true},[0]),seatValid:false});await reassigned;
assert.equal(test.get().player,null);
assert.equal(test.get().token,null);
assert.equal(el('scoreForm').hidden,true);
pass('stale seat owner cleared even when the same seat is occupied again');

test.setRoom(b,'host','host-b');
const hostRecover=test.poll(),hostRecoverReq=network.shift();
respond(hostRecoverReq,{...state(b,'listening',3,null,[0,1]),externalRound:true});await hostRecover;
assert.equal(test.get().externalRound,true);
assert.equal(el('externalReveal').hidden,false);
assert.equal(el('answer').hidden,true);
pass('server round mode recovers host reveal control after reload/lost start response');

for (const [genre, pool] of genrePools) {
  el('category').value=genre;
  const requests=network.length, seen = new Set();
  for(let n=0;n<pool.length;n++){
    test.pickCatalog();
    const title=el('title').value, artist=el('artist').value;
    assert.ok(pool.some(x=>x[1]===title&&x[2]===artist));
    assert.ok(!seen.has(title+'|'+artist));seen.add(title+'|'+artist);
    assert.equal(el('audio').hidden,true);
    assert.equal(network.length,requests);
  }
  pass('category '+genre+' draws all '+pool.length+' distinct metadata cards without audio requests');
}
console.log(count+' runtime client regression groups passed.');

// A background GET can observe round 1 before the host's START response arrives.
test.setRoom(b,'host','host-b');
let waiting=test.poll();respond(network.shift(),state(b,'waiting',0,null,[0,1]));await waiting;
const startRaced=test.startExternal(),startReq=network.shift();
const newer=test.poll();respond(network.shift(),{...state(b,'listening',1,null,[0,1]),externalRound:true});await newer;
respond(startReq,{ok:true});await settle();respond(network.shift(),{...state(b,'listening',1,null,[0,1]),externalRound:true});await startRaced;
assert.equal(metrics.at(-1),true,'first game must not disappear after an intervening poll');
assert.ok([...timers.values()].some(t=>t.delay===850));
document.visibilityState='hidden';const bg=test.poll();respond(network.shift(),{...state(b,'listening',1,null,[0,1]),externalRound:true});await bg;assert.ok([...timers.values()].some(t=>t.delay===2500));
console.log('PASS stable first-round metric despite overlapping GET; hidden tabs poll less frequently');

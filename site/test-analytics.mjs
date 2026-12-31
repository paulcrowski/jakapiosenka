import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {DatabaseSync} from 'node:sqlite';
const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync('drizzle/0000_music_rooms.sql','utf8'));db.exec(fs.readFileSync('drizzle/0001_quiz_usage_daily.sql','utf8'));
let user=null,queries=0;
const env={QUIZ_STATS_OWNER_EMAIL:'owner@example.test',DB:{prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {async run(){queries++;return stmt.run(...args)}}},_stmt:stmt}},async batch(stmts){queries++;return stmts.map(x=>({results:x._stmt.all()}))}}};
function load(path){let source=fs.readFileSync(path,'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');const c=vm.createContext({env,Request,Response,URL,TextDecoder,Uint8Array,Intl,Date,Set,JSON,getChatGPTUser:async()=>user,chatGPTSignInPath:()=>'/signin-with-chatgpt?return_to=%2Fstats'});vm.runInContext(ts.transpile(source),c);return c}
const api=load('app/api/usage/route.ts'),stats=load('app/stats/route.ts');
const url='https://quiz.example.test/api/usage';const post=(body,extra={})=>api.POST(new Request(url,{method:'POST',headers:{origin:'https://quiz.example.test','sec-fetch-site':'same-origin','content-type':'application/json',...extra},body:typeof body==='string'?body:JSON.stringify(body)}));
const event=(event='visit',mode='classic',source='x')=>({event,mode,source});
assert.equal((await api.GET()).status,405);assert.equal((await post(event(),{origin:'https://other.example.test'})).status,403);assert.equal((await post(event(),{'sec-fetch-site':'cross-site'})).status,403);
assert.equal((await post({...event(),room:'private'})).status,400);assert.equal((await post(event('visit','bad'))).status,400);assert.equal((await post(event('game_start','room_phone'))).status,400);assert.equal((await post(event('room_created','classic'))).status,400);assert.equal((await post('x'.repeat(257))).status,400);assert.equal((await post(event(),{'content-type':'text/plain'})).status,415);
assert.equal(queries,0);assert.equal((await post(event(),{'sec-gpc':'1'})).status,204);assert.equal((await post(event(),{'dnt':'1'})).status,204);assert.equal(queries,0);
for(let i=0;i<5;i++)assert.equal((await post(event())).status,204);
await post(event('visit','room_host','direct'));await post(event('game_start','room_host','direct'));await post(event('round_start','room_host','direct'));await post(event('room_created','room_host','direct'));
assert.equal(Number(db.prepare('SELECT SUM(total) AS n FROM quiz_usage_daily').get().n),9);assert.equal(db.prepare('SELECT total FROM quiz_usage_daily WHERE event=\'visit\' AND source=\'x\'').get().total,5);
let before=queries;let r=await stats.GET();assert.equal(r.status,401);assert.equal(queries,before);assert.ok((await r.text()).includes('Zaloguj się'));
user={userId:'other-id',email:'other@example.test'};r=await stats.GET();assert.equal(r.status,403);assert.equal(queries,before);assert.ok(!((await r.text()).includes('Wejścia z X')));
user={userId:'owner-id',email:'owner@example.test'};r=await stats.GET();assert.equal(r.status,200);assert.ok(r.headers.get('cache-control').includes('no-store'));assert.ok(r.headers.get('x-robots-tag').includes('noindex'));let html=await r.text();assert.ok(html.includes('Wejścia z X</b><strong>5'));assert.ok(html.includes('Otwarcia</b><strong>6'));assert.ok(!html.includes('owner@example.test'));
const oldOwner=env.QUIZ_STATS_OWNER_EMAIL;delete env.QUIZ_STATS_OWNER_EMAIL;assert.equal((await stats.GET()).status,503);env.QUIZ_STATS_OWNER_EMAIL=oldOwner;
function browser({path='/play/index.html',search='?utm_source=x',visibility='visible',gpc=false,dnt='0'}={}){
 const calls=[],listeners={};const location={pathname:path,search,origin:'https://quiz.example.test'};const document={referrer:'',visibilityState:visibility,addEventListener:(event,fn)=>listeners[event]=fn};const c=vm.createContext({URL,URLSearchParams,location,document,navigator:{globalPrivacyControl:gpc,doNotTrack:dnt},window:{},fetch:(url,opts)=>{calls.push({url,...opts,body:JSON.parse(opts.body)});return Promise.resolve()}});vm.runInContext(fs.readFileSync('public/play/metrics.js','utf8'),c);return {calls,c,document,listeners};}
let b=browser();assert.equal(b.calls.length,1);assert.deepEqual(b.calls[0].body,event());assert.equal(b.calls[0].credentials,'omit');assert.equal(b.calls[0].referrerPolicy,'origin');assert.equal(b.calls[0].url,'/api/usage');b.c.quizMetrics.classicRound();b.c.quizMetrics.classicRound();assert.equal(b.calls.filter(x=>x.body.event==='game_start').length,1);assert.equal(b.calls.filter(x=>x.body.event==='round_start').length,2);
b=browser({path:'/play/room.html',search:'?mode=tv&code=CONFIDENTIAL',visibility:'hidden'});assert.equal(b.calls.length,0);b.document.visibilityState='visible';b.listeners.visibilitychange();b.listeners.visibilitychange();assert.equal(b.calls.length,1);assert.deepEqual(b.calls[0].body,event('visit','room_tv','direct'));assert.ok(!JSON.stringify(b.calls).includes('CONFIDENTIAL'));
b=browser({gpc:true});assert.equal(b.calls.length,0);b=browser({dnt:'1'});assert.equal(b.calls.length,0);
console.log('PASS: aggregate-only telemetry, malformed/cross-origin requests rejected, upsert, privacy signals, no room codes/IDs, owner-only stats, no-cache, X attribution, visible visits and first-game dedup.');

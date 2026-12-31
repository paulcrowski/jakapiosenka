import fs from 'node:fs';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import ts from 'typescript';

// Run the real route with a local, isolated SQLite D1 adapter. No network,
// real rooms or audio: the SQL executes rather than only testing string shapes.
const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync('drizzle/0000_music_rooms.sql','utf8'));
let beforeRun = null;
const D1 = {
  prepare(sql) {
    return Object.assign({
      values: [],
      bind(...values) { this.values=values; return this },
      async first() { return db.prepare(sql).get(...this.values) || null },
      async all() { return { results: db.prepare(sql).all(...this.values) } },
      async run() {
        if(beforeRun){ const hook=beforeRun; hook(sql,this.values) }
        return { meta: { changes: Number(db.prepare(sql).run(...this.values).changes) } };
      },
    },{ sql });
  },
  async batch(statements) {
    db.exec('BEGIN');
    try {
      const out = statements.map(s => {
        if(s.sql.startsWith('SELECT'))return { results: db.prepare(s.sql).all(...s.values) };
        return { meta: { changes: Number(db.prepare(s.sql).run(...s.values).changes) } };
      });
      db.exec('COMMIT');
      return out;
    } catch(e) { db.exec('ROLLBACK'); throw e }
  },
};
const source=fs.readFileSync('app/api/room/route.ts','utf8').replace("import { env } from 'cloudflare:workers';",'');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const exports={};
new Function('env','exports',compiled)({DB:D1},exports);
const {GET,POST}=exports;
const url='https://test.invalid/api/room';
async function req(body,status=200,headers={'content-type':'application/json'}){
  const res=await POST(new Request(url,{method:'POST',headers,body:typeof body==='string'?body:JSON.stringify(body)}));
  const result=await res.json();
  assert.equal(res.status,status,JSON.stringify(result));return result;
}
async function state(code,status=200){
  const r=await GET(new Request(url+'?code='+code));
  assert.equal(r.status,status);
  assert.equal(r.headers.get('cache-control'),'no-store');
  return r.json();
}
const digest=token=>createHash('sha256').update(token).digest('hex');
let count=0;
function pass(name){count++;console.log('PASS '+name)}
await req('{',400);
await req('null',400);
await req('[]',400);
await req({kind:'unknown'},400);
await req({kind:'create'},415,{'content-type':'text/plain'});
await req(' '.repeat(16001),413);
await req({kind:'create',players:['Test',' test ']},400);
await req({kind:'create',players:['x'.repeat(25),'y']},400);
pass('bounded JSON, invalid actions, duplicate/long names');

const {code,hostKey}=await req({kind:'create',players:['Mama','Tata']});
assert.match(code,/^[A-HJ-NP-Z2-9]{12}$/);
let room=await state(code);
assert.equal(room.phase,'waiting');
assert.equal(room.answer,null);
assert.ok(!('host_hash' in room)&&!('hostKey' in room)&&!('token' in room));
const a=await req({kind:'join',code,seat:0});
await req({kind:'join',code,seat:0},409);
const b=await req({kind:'join',code,seat:1});
await req({kind:'start',code,hostKey:'a'.repeat(72),round:0,seconds:5},403);
pass('exclusive seats and private authorization');

await req({kind:'start',code,hostKey,round:0,seconds:5,external:true});
room=await state(code);
assert.equal(room.phase,'listening');
assert.equal(room.answer,null);
await req({kind:'start',code,hostKey,round:0,seconds:5,external:true},409);
await req({kind:'score',code,seat:0,token:a.token,round:1,points:3},409);
await req({kind:'finish',code,hostKey,round:1},409);
pass('V11 default start without files; no answer or early score; stale start rejected');

db.prepare('UPDATE music_rooms SET end_at=? WHERE code=?').run(Date.now()-100,code);
room=await state(code);
assert.equal(room.phase,'reveal');
assert.equal(room.answer.external,true);
await req({kind:'reveal',code,hostKey,round:1,external:true});
await req({kind:'score',code,seat:0,token:'a'.repeat(72),round:1,points:3},403);
await req({kind:'score',code,seat:0,token:a.token,round:1,points:2});
await req({kind:'score',code,seat:0,token:a.token,round:1,points:1});
await req({kind:'score',code,seat:1,token:b.token,round:1,points:3});
room=await state(code);
assert.deepEqual(room.scores.map(({total})=>total),[1,3]);
pass('room deadline reveals without host, repeat scoring replaces, wrong tokens blocked');

await req({kind:'start',code,hostKey,round:1,seconds:5});
assert.equal((await state(code)).answer,null);
assert.equal((await state(code)).externalRound,false);
await req({kind:'reveal',code,hostKey,round:2,external:true},409);
await req({kind:'reveal',code,hostKey,round:2,title:'Próba testowa',artist:'',year:''});
await req({kind:'score',code,seat:0,token:a.token,round:2,points:3},409);
await req({kind:'award',code,hostKey,seat:0,round:2,points:2},409);
await req({kind:'score',code,seat:0,token:a.token,round:2,points:1});
pass('scoreable fields validated server-side; standard metadata retained');

const replacement='a-new-seat-token';
beforeRun=sql=>{
 if(sql.startsWith('INSERT INTO music_scores')){
  db.prepare('UPDATE music_seats SET token_hash=? WHERE code=? AND seat=0').run(digest(replacement),code);
  beforeRun=null;
 }
};
await req({kind:'score',code,seat:0,token:a.token,round:2,points:0},409);
assert.equal((await state(code)).scores[0].total,2);
pass('stale authorized request cannot score after reassignment');

await req({kind:'leave',code,seat:1,token:b.token});
beforeRun=sql=>{
 if(sql.startsWith('INSERT OR IGNORE INTO music_seats')){
  db.prepare("UPDATE music_rooms SET phase='finished' WHERE code=?").run(code);
  beforeRun=null;
 }
};
await req({kind:'join',code,seat:1},409);
await req({kind:'start',code,hostKey,round:2,seconds:5},409);
await req({kind:'finish',code,hostKey,round:2});
await req({kind:'close',code,hostKey});
await state(code,404);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM music_seats').get().n,0);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM music_scores').get().n,0);
pass('join/finish race cannot resurrect a room; close clears dependent rows');

const creationKey=crypto.randomUUID()+crypto.randomUUID(), seatKey=crypto.randomUUID()+crypto.randomUUID();
// Simulate server committed a create/join but the response was lost. Same retry
// key must recover the same room and seat, never leave an orphan.
const first=await req({kind:'create',players:['Test A','Test B'],creationKey});
const again=await req({kind:'create',players:['Test A','Test B'],creationKey});
assert.deepEqual(again,first,'retry after lost create response must recover same room');
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM music_rooms').get().n,1);
const [j1,j2]=await Promise.all([
 req({kind:'join',code:first.code,seat:0,seatKey}),
 req({kind:'join',code:first.code,seat:0,seatKey})
]);
assert.deepEqual(j1,j2,'concurrent same-token join retries must recover same seat');
await req({kind:'join',code:first.code,seat:0,seatKey:crypto.randomUUID()+crypto.randomUUID()},409);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM music_seats').get().n,1);
pass('lost-response creation and join retry idempotency');
const authorizedGet=async(token,seat=0)=>{
 const r=await GET(new Request(url+'?code='+first.code,{headers:{'X-Music-Seat':String(seat),'X-Music-Token':token}}));
 assert.equal(r.status,200);return r.json();
};
assert.equal((await authorizedGet(j1.token)).seatValid,true);
await req({kind:'leave',code:first.code,seat:0,token:j1.token});
const newcomer=await req({kind:'join',code:first.code,seat:0});
assert.equal((await authorizedGet(j1.token)).seatValid,false,'stale token detected even when seat already taken again');
assert.equal((await authorizedGet(newcomer.token)).seatValid,true);
assert.equal((await authorizedGet('corrupt-local-token')).seatValid,false);
assert.equal((await state(first.code)).seatValid,undefined);
pass('stale seat owner verified privately after leave/rejoin');
await req({kind:'close',code:first.code,hostKey:first.hostKey});
const fuzzRoom=await req({kind:'create',players:['Fuzz A','Fuzz B']});
const badScalars=[null,[],{},true,false,'', '0', -1, 0.5, 2, 8, 99999999999, {toString:'x'}];
// Invalid seat indices must never write a row (0 and 1 excluded by design).
for(const v of badScalars){
 const expected=v===null||typeof v!=='number'||v<0||!Number.isInteger(v)||v>=2?400:200;
 assert.equal(expected,400);
 await req({kind:'join',code:fuzzRoom.code,seat:v},400);
}
for(const v of [null,[],{},true,false,'','weak', 'x'.repeat(72)]){
 await req({kind:'create',players:['Fuzz C','Fuzz D'],creationKey:v},400);
 await req({kind:'join',code:fuzzRoom.code,seat:0,seatKey:v},400);
}
const fuzzKey=crypto.randomUUID()+crypto.randomUUID();
const racers=await Promise.all(Array.from({length:12},()=>req({kind:'create',players:['Race A','Race B'],creationKey:fuzzKey})));
assert.equal(new Set(racers.map(x=>x.code)).size,1);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM music_rooms').get().n,2);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM music_seats').get().n,0);
await req({kind:'close',...racers[0]});
await req({kind:'start',code:fuzzRoom.code,hostKey:fuzzRoom.hostKey,round:0,seconds:5});
db.prepare('UPDATE music_rooms SET answer=NULL WHERE code=?').run(fuzzRoom.code);
const legacy=await state(fuzzRoom.code);
assert.equal(legacy.answer,null);assert.equal(legacy.externalRound,null);
await req({kind:'reveal',code:fuzzRoom.code,hostKey:fuzzRoom.hostKey,round:1,external:true});
assert.equal((await state(fuzzRoom.code)).answer.external,true);
await req({kind:'close',...fuzzRoom});
pass('input fuzz and 12 concurrent identical create requests do not multiply records');


console.log(count+' runtime regression groups passed.');
db.close();

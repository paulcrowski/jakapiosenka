import fs from 'node:fs';import assert from 'node:assert/strict';
const h=fs.readFileSync('public/play/room.html','utf8'),j=fs.readFileSync('public/play/room.js','utf8'),api=fs.readFileSync('app/api/room/route.ts','utf8');
assert.ok(!/<(?:iframe|video)\b/i.test(h));assert.ok(!/https?:\/\//.test(j));assert.ok(j.includes('new BroadcastChannel'));assert.ok(j.includes('URL.createObjectURL'));assert.ok(api.includes("current.phase === 'reveal' || current.phase === 'finished'"));assert.ok(api.includes('ON CONFLICT(code,round,seat) DO UPDATE'));assert.ok(api.includes("const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{12}$/"));assert.ok(h.includes('submitScore'));assert.ok(fs.existsSync('drizzle/0000_music_rooms.sql'));
console.log('PASS: room UI has no video/iframe or external audio request; local audio channel, gated reveal, idempotent scoring and migration.');

assert.ok(h.includes('id="externalStart"'));assert.ok(j.includes('external:true'));assert.ok(j.includes('!data.answer?.external'));assert.ok(api.includes('!answer.external && !answer.title && !answer.artist'));console.log('PASS: external source score-only rounds, no file requirement or new music requests');

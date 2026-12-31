import { env } from 'cloudflare:workers';

export const dynamic = 'force-dynamic';

const ROOM_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_REQUEST_BYTES = 16_000;
const ROUND_LENGTHS = [5, 15, 30, 45, 60];
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{12}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HOST_ACTIONS = new Set(['close', 'start', 'reveal', 'finish', 'award']);
const ACTIONS = new Set([...HOST_ACTIONS, 'create', 'join', 'leave', 'score']);
const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });
const bad = (message: string, status = 400) => json({ error: message }, status);
const validCode = (value: unknown): value is string =>
  typeof value === 'string' && CODE_PATTERN.test(value);
const validSecret = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= 32 && value.length <= 100;
const secret = () => crypto.randomUUID() + crypto.randomUUID();
// New clients generate their own retry key before sending a mutation. It is
// the private credential, never a room code or part of a public snapshot.
const UUID4 = '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const retryKeyPattern = new RegExp('^(?:' + UUID4 + '){2}$', 'i');
const validRetryKey = (value: unknown): value is string =>
  typeof value === 'string' && retryKeyPattern.test(value);
const codeNew = () =>
  [...crypto.getRandomValues(new Uint8Array(12))].map(x => CODE_ALPHABET[x & 31]).join('');

async function hash(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('');
}

type Room = {
  code: string;
  host_hash: string;
  players: string;
  phase: 'waiting' | 'listening' | 'reveal' | 'finished';
  round: number;
  end_at: number;
  seconds: number;
  answer: string | null;
  expires: number;
};

type Answer = { external?: boolean; title?: string; artist?: string; year?: string };
type Payload = Record<string, unknown>;
const externalAnswer: Answer = { external: true, title: '', artist: '', year: '' };
function database(): D1Database {
  if (!env.DB) throw new Error('D1 binding unavailable');
  return env.DB;
}
const getRoom = (code: string) =>
  database().prepare('SELECT * FROM music_rooms WHERE code=? AND expires>?')
    .bind(code, Date.now()).first<Room>();
const tidy = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';
const readAnswer = (room: Room): Answer | null => room.answer ? JSON.parse(room.answer) : null;
const availablePoints = (answer: Answer | null) =>
  answer?.external ? 3 : [answer?.title, answer?.artist, answer?.year].filter(Boolean).length;

// The room itself, not a particular browser tab, owns the deadline. Listening
// snapshots never expose their stored marker. Older v11 clients can still reveal
// explicitly; only new score-only rounds have a persisted external marker.
async function closeExpiredExternalRound(room: Room): Promise<Room | null> {
  const now = Date.now();
  if (room.phase !== 'listening' || room.end_at > now || !readAnswer(room)?.external) return room;
  await database().prepare(
    "UPDATE music_rooms SET phase='reveal',end_at=0 WHERE code=? AND round=? AND phase='listening' AND end_at<=? AND expires>?"
  ).bind(room.code, room.round, now, now).run();
  return getRoom(room.code);
}

// Read all dependent records in one D1 batch, avoiding mismatched score/seat snapshots.
async function snapshot(r: Room, own?: { seat: number; digest: string }) {
  const db = database();
  const [rooms, seats, scores, roundScores] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT * FROM music_rooms WHERE code=? AND expires>?').bind(r.code, Date.now()),
    db.prepare('SELECT seat,CASE WHEN seat=? AND token_hash=? THEN 1 ELSE 0 END AS own FROM music_seats WHERE code=? ORDER BY seat').bind(own?.seat ?? -1, own?.digest ?? null, r.code),
    db.prepare('SELECT seat,SUM(points) AS total FROM music_scores WHERE code=? GROUP BY seat ORDER BY seat').bind(r.code),
    db.prepare('SELECT seat,points FROM music_scores WHERE code=? AND round=(SELECT round FROM music_rooms WHERE code=?) ORDER BY seat').bind(r.code,r.code),
  ]);
  const current = rooms.results[0] as unknown as Room | undefined;
  if (!current) return null;
  const answer = readAnswer(current);
  return {
    code: current.code,
    players: JSON.parse(current.players),
    phase: current.phase,
    round: current.round,
    endAt: current.end_at,
    seconds: current.seconds,
    answer: current.phase === 'reveal' || current.phase === 'finished' ? answer : null,
    externalRound: current.phase === 'listening' ? answer?.external ?? null : false,
    ...(own ? { seatValid: seats.results.some(x => x.own === 1) } : {}),
    seats: seats.results.map(x => x.seat),
    scores: scores.results,
    roundScores: roundScores.results,
    serverTime: Date.now(),
  };
}

async function cleanup() {
  const db = database(), now = Date.now();
  await db.batch([
    db.prepare('DELETE FROM music_scores WHERE code IN (SELECT code FROM music_rooms WHERE expires<=?)').bind(now),
    db.prepare('DELETE FROM music_seats WHERE code IN (SELECT code FROM music_rooms WHERE expires<=?)').bind(now),
    db.prepare('DELETE FROM music_rooms WHERE expires<=?').bind(now),
  ]);
}

// Bound bytes while streaming, not after buffering an arbitrarily large body.
async function payload(req: Request): Promise<Payload | Response> {
  const contentType = req.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') return bad('Oczekiwano JSON', 415);
  if (Number(req.headers.get('content-length')) > MAX_REQUEST_BYTES) return bad('Żądanie za duże', 413);
  const reader = req.body?.getReader();
  if (!reader) return bad('Brak treści żądania');
  const decoder = new TextDecoder();
  let bytes = 0, raw = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return bad('Żądanie za duże', 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    const value: unknown = JSON.parse(raw + decoder.decode());
    if (!value || Array.isArray(value) || typeof value !== 'object') return bad('Nieprawidłowy JSON');
    return value as Payload;
  } catch {
    return bad('Nieprawidłowy JSON');
  } finally {
    reader.releaseLock();
  }
}

async function createRoom(body: Payload) {
  const names = body.players;
  if (!Array.isArray(names) || names.length < 2 || names.length > 8 ||
      !names.every(x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 24)) {
    return bad('Wpisz od 2 do 8 imion');
  }
  const players = names.map((x: string) => x.trim());
  if (new Set(players.map(x => x.toLowerCase())).size !== players.length) return bad('Imiona muszą być różne');
  const creationKey = body.creationKey;
  if (creationKey !== undefined && !validRetryKey(creationKey)) return bad('Nieprawidłowy klucz utworzenia');
  await cleanup();
  const hostKey = typeof creationKey === 'string' ? creationKey : secret(), digest = await hash(hostKey);
  for (let i = 0; i < 5; i++) {
    // The secret-derived code makes two concurrent or retried requests for the
    // same creation key converge on one row, without a schema migration.
    const seed = creationKey === undefined ? null : await hash('music-room:' + digest + ':' + i);
    const code = seed ? Array.from({ length: 12 }, (_, j) =>
      CODE_ALPHABET[parseInt(seed.slice(j * 2, j * 2 + 2), 16) & 31]).join('') : codeNew();
    const q = await database().prepare(
      "INSERT OR IGNORE INTO music_rooms(code,host_hash,players,phase,round,end_at,seconds,answer,expires) VALUES (?,?,?,'waiting',0,0,30,NULL,?)"
    ).bind(code, digest, JSON.stringify(players), Date.now() + ROOM_TTL_MS).run();
    if (q.meta.changes) return json({ code, hostKey });
    if (creationKey !== undefined) {
      const existing = await getRoom(code);
      if (existing?.host_hash === digest) return json({ code, hostKey });
    }
  }
  return bad('Nie można utworzyć pokoju', 503);
}

export async function GET(req: Request) {
  try {
    const code = new URL(req.url).searchParams.get('code')?.trim().toUpperCase();
    if (!validCode(code)) return bad('Nieprawidłowy kod pokoju');
    const before = await getRoom(code);
    const room = before && await closeExpiredExternalRound(before);
    const seat = req.headers.get('X-Music-Seat'), token = req.headers.get('X-Music-Token');
    // A seat number is public, proof of its ownership is not. Do not send the
    // token in a URL (logs/referrers), and never return hashes by mistake.
    const own = seat !== null || token !== null
      ? seat !== null && /^[0-7]$/.test(seat) && validSecret(token)
        ? { seat: Number(seat), digest: await hash(token) }
        : { seat: -1, digest: '' }
      : undefined;
    const state = room && await snapshot(room, own);
    return state ? json(state) : bad('Pokój nie istnieje lub wygasł', 404);
  } catch {
    return bad('Pokój chwilowo niedostępny', 503);
  }
}

export async function POST(req: Request) {
  try {
    const body = await payload(req);
    if (body instanceof Response) return body;
    const kind = body.kind;
    if (typeof kind !== 'string' || !ACTIONS.has(kind)) return bad('Nieznana akcja');
    if (kind === 'create') return await createRoom(body);
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!validCode(code)) return bad('Nieprawidłowy kod pokoju');
    const db = database(), before = await getRoom(code);
    const room = before && await closeExpiredExternalRound(before);
    if (!room) return bad('Pokój nie istnieje lub wygasł', 404);
    const now = Date.now();
    const host = validSecret(body.hostKey) && await hash(body.hostKey) === room.host_hash;
    if (HOST_ACTIONS.has(kind) && !host) return bad('Tylko prowadzący', 403);

    if (kind === 'close') {
      await db.batch([
        db.prepare('DELETE FROM music_scores WHERE code=?').bind(code),
        db.prepare('DELETE FROM music_seats WHERE code=?').bind(code),
        db.prepare('DELETE FROM music_rooms WHERE code=?').bind(code),
      ]);
      return json({ ok: true });
    }

    if (kind === 'start') {
      const seconds = body.seconds;
      if (!['waiting', 'reveal'].includes(room.phase) || body.round !== room.round ||
          typeof seconds !== 'number' || !ROUND_LENGTHS.includes(seconds) || room.round >= 200) {
        return bad('Nie można zacząć rundy', 409);
      }
      const marker = JSON.stringify(body.external === true ? externalAnswer : { external: false });
      const q = await db.prepare(
        "UPDATE music_rooms SET phase='listening',round=round+1,end_at=?,seconds=?,answer=? WHERE code=? AND round=? AND phase IN ('waiting','reveal') AND expires>?"
      ).bind(now + seconds * 1000, seconds, marker, code, room.round, now).run();
      return q.meta.changes ? json({ ok: true }) : bad('Runda się zmieniła', 409);
    }

    if (kind === 'reveal') {
      // The timer or a retry may have already revealed the same external round.
      if (room.round === body.round && room.phase === 'reveal' && readAnswer(room)?.external && body.external === true) {
        return json({ ok: true });
      }
      if (room.phase !== 'listening' || body.round !== room.round) return bad('Runda się zmieniła', 409);
      const marker = readAnswer(room);
      if (body.external === true && marker?.external === false) return bad('Runda wymaga odpowiedzi', 409);
      const answer: Answer = body.external === true || marker?.external ? externalAnswer : {
        external: false, title: tidy(body.title, 120), artist: tidy(body.artist, 120), year: tidy(body.year, 40),
      };
      if (!answer.external && !answer.title && !answer.artist) return bad('Wpisz tytuł lub wykonawcę');
      const q = await db.prepare(
        "UPDATE music_rooms SET phase='reveal',answer=?,end_at=0 WHERE code=? AND round=? AND phase='listening' AND expires>?"
      ).bind(JSON.stringify(answer), code, room.round, now).run();
      if (q.meta.changes) return json({ ok: true });
      const latest = await getRoom(code);
      if (answer.external && latest?.round === room.round && latest.phase === 'reveal' && readAnswer(latest)?.external) return json({ ok: true });
      return bad('Runda się zmieniła', 409);
    }

    if (kind === 'finish') {
      if (room.phase === 'finished') return json({ ok: true });
      if (body.round !== undefined && body.round !== room.round) return bad('Runda się zmieniła', 409);
      const q = await db.prepare(
        "UPDATE music_rooms SET phase='finished',end_at=0 WHERE code=? AND round=? AND phase IN ('waiting','reveal') AND expires>?"
      ).bind(code, room.round, now).run();
      return q.meta.changes ? json({ ok: true }) : bad('Nie można zakończyć tej rundy', 409);
    }

    const players = JSON.parse(room.players) as string[];
    const seat = body.seat;
    if (typeof seat !== 'number' || !Number.isInteger(seat) || seat < 0 || seat >= players.length) {
      return bad('Nie ma takiego gracza');
    }
    if (kind === 'join') {
      const seatKey = body.seatKey;
      if (seatKey !== undefined && !validRetryKey(seatKey)) return bad('Nieprawidłowy klucz miejsca');
      const token = typeof seatKey === 'string' ? seatKey : secret(), digest = await hash(token);
      const q = await db.prepare(
        "INSERT OR IGNORE INTO music_seats(code,seat,token_hash) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM music_rooms WHERE code=? AND phase!='finished' AND expires>?)"
      ).bind(code, seat, digest, code, now).run();
      if (q.meta.changes) return json({ token, seat });
      if (seatKey !== undefined) {
        const existing = await db.prepare(
          'SELECT s.token_hash FROM music_seats s JOIN music_rooms r ON r.code=s.code WHERE s.code=? AND s.seat=? AND r.expires>?'
        ).bind(code, seat, Date.now()).first<{ token_hash: string }>();
        if (existing?.token_hash === digest) return json({ token, seat });
      }
      return bad('Miejsce zajęte lub gra zakończona', 409);
    }

    let seatHash: string | null = null;
    if (kind !== 'award') {
      if (!validSecret(body.token)) return bad('Najpierw wybierz gracza', 403);
      seatHash = await hash(body.token);
      const row = await db.prepare('SELECT token_hash FROM music_seats WHERE code=? AND seat=?')
        .bind(code, seat).first<{ token_hash: string }>();
      if (!row || row.token_hash !== seatHash) return bad('Nieprawidłowe miejsce', 403);
      if (kind === 'leave') {
        const q = await db.prepare('DELETE FROM music_seats WHERE code=? AND seat=? AND token_hash=?')
          .bind(code, seat, seatHash).run();
        return q.meta.changes ? json({ ok: true }) : bad('Miejsce się zmieniło', 409);
      }
    }

    const points = body.points;
    const max = availablePoints(readAnswer(room));
    if (room.phase !== 'reveal' || room.round !== body.round || typeof points !== 'number' ||
        !Number.isInteger(points) || points < 0 || points > max) {
      return bad('Punktacja tylko po odsłonięciu odpowiedzi (0–' + max + ')', 409);
    }
    // A repeat replaces the score for this round. The authorization is checked
    // again inside the atomic upsert: a freed/reassigned seat cannot score.
    const q = await db.prepare(
      "INSERT INTO music_scores(code,round,seat,points) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM music_rooms WHERE code=? AND round=? AND phase='reveal' AND expires>?) AND (? IS NULL OR EXISTS(SELECT 1 FROM music_seats WHERE code=? AND seat=? AND token_hash=?)) ON CONFLICT(code,round,seat) DO UPDATE SET points=excluded.points"
    ).bind(code, room.round, seat, points, code, room.round, now, seatHash, code, seat, seatHash).run();
    return q.meta.changes ? json({ ok: true }) : bad('Runda lub miejsce się zmieniły', 409);
  } catch {
    return bad('Nie udało się połączyć z pokojem', 503);
  }
}

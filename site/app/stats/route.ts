import { env } from 'cloudflare:workers';
import { getChatGPTUser, chatGPTSignInPath } from '../chatgpt-auth';

export const dynamic = 'force-dynamic';
const privateHeaders={
  'Cache-Control':'private, no-store, max-age=0',
  'Vary':'Cookie, Authorization',
  'Referrer-Policy':'no-referrer',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'Content-Type':'text/html; charset=utf-8'
};
function page(content:string,status=200){return new Response(`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Statystyki · Jaka piosenka?</title><style>
:root{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;background:#151611;color:#f6f3e5}body{margin:0}main{max-width:900px;margin:auto;padding:28px 16px 48px}h1{font-size:clamp(28px,5vw,44px);line-height:1.04;letter-spacing:-.045em;margin:8px 0 16px}h2{font-size:20px;margin-top:30px}p,small{color:#c0bfad}a{color:#d8f45b}header{font-weight:750;color:#d8f45b;font-size:13px;letter-spacing:.07em}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}article{padding:16px;border:1px solid #3e4132;border-radius:16px;background:#1e2018}article strong{display:block;font-size:32px;line-height:1.1;margin:7px 0;color:#d8f45b;letter-spacing:-.03em}article span{font-size:13px;color:#c0bfad}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;border-bottom:1px solid #3e4132;padding:10px 6px}th:first-child,td:first-child{text-align:left;white-space:nowrap}th{font-size:12px;color:#c0bfad}.scroll{overflow-x:auto}.note{font-size:14px}.tag{display:inline-block;background:#293021;color:#d8f45b;padding:4px 10px;border-radius:8px;font-size:13px;font-weight:650}button{font:inherit}</style><main><header>JAKA PIOSENKA? · PANEL PRYWATNY</header>${content}</main></html>`,{status,headers:privateHeaders});}
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.trunc(n):0;
const format=(n:number)=>n.toLocaleString('pl-PL');
type Daily={day:string;visits:number;classic:number;rooms:number;rounds:number;created:number;x:number};
type Totals=Omit<Daily,'day'>;
const select=`COALESCE(SUM(CASE WHEN event='visit' THEN total ELSE 0 END),0) AS visits,
COALESCE(SUM(CASE WHEN event='game_start' AND mode='classic' THEN total ELSE 0 END),0) AS classic,
COALESCE(SUM(CASE WHEN event='game_start' AND mode='room_host' THEN total ELSE 0 END),0) AS rooms,
COALESCE(SUM(CASE WHEN event='round_start' THEN total ELSE 0 END),0) AS rounds,
COALESCE(SUM(CASE WHEN event='room_created' THEN total ELSE 0 END),0) AS created,
COALESCE(SUM(CASE WHEN event='visit' AND source='x' THEN total ELSE 0 END),0) AS x`;
export async function GET(){
  // Public Sites can be anonymous; only a genuine signed-in owner can read these aggregates.
  const owner=env.QUIZ_STATS_OWNER_EMAIL?.trim().toLowerCase();
  if(!owner) return page('<h1>Panel niedostępny</h1><p>Brak konfiguracji właściciela.</p>',503);
  const user=await getChatGPTUser();
  if(!user) return page(`<h1>Statystyki są prywatne.</h1><p>Panel wymaga zalogowania na konto właściciela.</p><a href="${chatGPTSignInPath('/stats')}" target="_top">Zaloguj się przez ChatGPT</a>`,401);
  if(user.email.trim().toLowerCase()!==owner) return page('<h1>Brak dostępu</h1><p>Panel jest dostępny wyłącznie dla właściciela.</p>',403);
  if(!env.DB) return page('<h1>Panel niedostępny</h1>',503);
  try {
    const results=await env.DB.batch([env.DB.prepare(`SELECT ${select} FROM quiz_usage_daily`),env.DB.prepare(`SELECT day,${select} FROM quiz_usage_daily GROUP BY day ORDER BY day DESC LIMIT 30`)]);
    const totals=(results[0].results[0]??{}) as Totals;
    const days=(results[1].results??[]) as Daily[];
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const last=days.find(x=>x.day===today);
    const card=(label:string,total:unknown,current:unknown)=>`<article><b>${label}</b><strong>${format(count(total))}</strong><span>Dziś: ${format(count(current))}</span></article>`;
    const rows=days.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.day)).map(d=>`<tr><td>${d.day}</td><td>${format(count(d.visits))}</td><td>${format(count(d.x))}</td><td>${format(count(d.classic)+count(d.rooms))}</td><td>${format(count(d.created))}</td><td>${format(count(d.rounds))}</td></tr>`).join('');
    return page(`<span class="tag">Od uruchomienia liczników · V16</span><h1>Jak grają?</h1><section>${card('Otwarcia',totals.visits,last?.visits)}${card('Wejścia z X',totals.x,last?.x)}${card('Gry 1 telefon',totals.classic,last?.classic)}${card('Gry grupa / TV',totals.rooms,last?.rooms)}${card('Pokoje utworzone',totals.created,last?.created)}${card('Rundy rozpoczęte',totals.rounds,last?.rounds)}</section><h2>Ostatnie 30 dni</h2><div class="scroll"><table><thead><tr><th>Data</th><th>Otwarcia</th><th>X</th><th>Gry</th><th>Pokoje</th><th>Rundy</th></tr></thead><tbody>${rows||'<tr><td colspan="6">Jeszcze brak zdarzeń.</td></tr>'}</tbody></table></div><p class="note">Otwarcia i rozpoczęcia to przybliżony ruch, nie liczba unikalnych osób. Ponowne otwarcie lub inne urządzenie może zwiększyć licznik. Liczymy tylko anonimowe zdarzenia; nie zapisujemy IP, identyfikatorów, nazw graczy, kodów pokoi ani pełnych adresów. Tryby DNT/GPC pomijamy. Do wejść z X zaliczamy oznaczone linki i rozpoznane źródło X. Liczniki mogą obejmować automaty i testy, strefa dat: Warszawa.</p><p><a href="/stats">Odśwież</a> · <a href="/play/index.html?utm_source=x">Link do udostępnienia na X</a></p>`);
  }catch{return page('<h1>Nie można odczytać statystyk</h1><p>Spróbuj ponownie później.</p>',503)}
}

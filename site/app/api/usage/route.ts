import { env } from 'cloudflare:workers';

export const dynamic = 'force-dynamic';
const headers = {'Cache-Control':'no-store','Referrer-Policy':'no-referrer'};
const allowedModes = new Set(['classic','room_host','room_phone','room_tv']);
const allowedSources = new Set(['x','direct','other']);
const allowedEvents = new Set(['visit','game_start','round_start','room_created']);
const MAX_BYTES = 256;

// Refuse any oversized or malformed payload; only three fixed enum values are accepted.
async function boundedJSON(request: Request) {
  const size = request.headers.get('content-length');
  if ((size !== null && (!/^\d+$/.test(size) || Number(size)>MAX_BYTES)) || !request.body) return null;
  const reader = request.body.getReader(), chunks: Uint8Array[] = [];
  let length=0;
  try {
    while (true) {
      const {done,value}=await reader.read();
      if(done) break;
      length+=value.byteLength;
      if(length>MAX_BYTES) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const bytes=new Uint8Array(length); let offset=0;
    for (const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.byteLength; }
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  } catch { return null; }
  finally { reader.releaseLock(); }
}
function valid(p: unknown): p is {event:string;mode:string;source:string} {
  if(!p||typeof p!=='object'||Array.isArray(p)) return false;
  const r=p as Record<string,unknown>;
  if(Object.keys(r).length!==3 || typeof r.event!=='string'||typeof r.mode!=='string'||typeof r.source!=='string') return false;
  if(!allowedEvents.has(r.event)||!allowedModes.has(r.mode)||!allowedSources.has(r.source)) return false;
  if(r.event==='room_created') return r.mode==='room_host';
  if(r.event!=='visit') return r.mode==='classic'||r.mode==='room_host';
  return true;
}
export function GET(){return new Response(null,{status:405,headers:{...headers,Allow:'POST'}})}
export async function POST(request:Request){
  if(request.headers.get('sec-gpc')==='1'||request.headers.get('dnt')==='1') return new Response(null,{status:204,headers});
  const origin=request.headers.get('origin');
  const fetchSite=request.headers.get('sec-fetch-site');
  if(!origin || origin!==new URL(request.url).origin || (fetchSite!==null&&fetchSite!=='same-origin')) return new Response(null,{status:403,headers});
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')) return new Response(null,{status:415,headers});
  const p=await boundedJSON(request);
  if(!valid(p)) return new Response(null,{status:400,headers});
  if(!env.DB) return new Response(null,{status:503,headers});
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  try {
    await env.DB.prepare('INSERT INTO quiz_usage_daily(day,event,mode,source,total) VALUES(?,?,?,?,1) ON CONFLICT(day,event,mode,source) DO UPDATE SET total=total+1')
      .bind(day,p.event,p.mode,p.source).run();
    return new Response(null,{status:204,headers});
  } catch { return new Response(null,{status:503,headers}); }
}

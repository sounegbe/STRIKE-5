import {createRoom,joinRoom,updateRoom,publicRoom} from './rooms.js';
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('');
async function hash(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('');}
export async function roomAPI(request,env){try{
 if(!env.DB)return json({error:'Online rooms are temporarily unavailable.'},503);
 if(request.method!=='POST')return json({error:'Use POST.'},405);
 const url=new URL(request.url),origin=request.headers.get('origin');if(origin&&origin!==url.origin)return json({error:'Origin rejected.'},403);
 const raw=await request.text();if(raw.length>4096)return json({error:'Request too large.'},413);let body;try{body=JSON.parse(raw);}catch{return json({error:'Invalid JSON.'},400);}if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid request.'},400);
 const now=Date.now();
 if(url.pathname==='/api/rooms/create'){
 const owner=request.headers.get('oai-authenticated-user-id')||'owner-private';const count=await env.DB.prepare('SELECT count(*) AS n FROM rooms WHERE owner = ? AND expires > ?').bind(owner,now).first();if(count.n>=5)return json({error:'Five active rooms already exist. Rooms expire after one hour.'},429);
 const code=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join(''),token=random(),room=createRoom(now,await hash(token),owner,body.difficulty??'intermediate');
 await env.DB.prepare('DELETE FROM rooms WHERE expires < ?').bind(now).run();await env.DB.prepare('INSERT INTO rooms (code, owner, data, version, expires) VALUES (?, ?, ?, 0, ?)').bind(code,owner,JSON.stringify(room),room.expires).run();return json({code,token,...publicRoom(room,0,now)},201);
 }
 if(!/^\/api\/rooms\/(join|sync)$/.test(url.pathname))return json({error:'Unknown endpoint.'},404);
 const code=String(body.code||'').toUpperCase();if(!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return json({error:'Enter the eight-character room code.'},400);
 const joining=url.pathname.endsWith('/join'),token=joining?random():String(body.token||'');if(!/^[a-f0-9]{48}$/.test(token))return json({error:'Player session missing.'},403);const digest=await hash(token);
 for(let attempt=0;attempt<4;attempt++){
 const row=await env.DB.prepare('SELECT data, version FROM rooms WHERE code = ? AND expires > ?').bind(code,now).first();if(!row)return json({error:'Room not found or expired.'},404);
 const room=JSON.parse(row.data);let seat=joining?joinRoom(room,now,digest):updateRoom(room,now,digest,body);room.version=row.version+1;
 const result=await env.DB.prepare('UPDATE rooms SET data = ?, version = ? WHERE code = ? AND version = ?').bind(JSON.stringify(room),room.version,code,row.version).run();if(result.meta.changes===1)return json({...publicRoom(room,seat,now),code,...(joining?{token}:{})});
 }return json({error:'Room busy; retry.'},409);
 }catch(error){return json({error:error.status?error.message:'The match service could not complete this request.'},error.status||500);}}

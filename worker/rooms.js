import {Match,clamp} from '../dist/engine.js';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
export function cleanInput(value={}){if(!value||!Number.isFinite(value.x)||!Number.isFinite(value.y))return {x:0,y:0,sprint:false};const n=Math.max(1,Math.hypot(value.x,value.y));return {x:clamp(value.x/n,-1,1),y:clamp(value.y/n,-1,1),sprint:value.sprint===true};}
export function createRoom(now,hash,owner='private-owner',difficulty='intermediate'){if(!['easy','intermediate','hard'].includes(difficulty))fail(400,'Choose Easy, Intermediate or Hard.');const match=new Match({role:2,difficulty});match.sharedDifficulty=true;match.players[7].seat=1;match.players[7].name='Player 2';match.players[2].name='Player 1';return {match:JSON.parse(JSON.stringify(match)),owner,created:now,updated:now,expires:now+3600000,version:0,seats:[{hash,lastSeen:now,seq:-1,input:cleanInput()},null]};}
export const hydrate=room=>Object.assign(new Match(),room.match);
export function advance(room,now){const m=hydrate(room);let remaining=Math.min(.25,Math.max(0,(now-room.updated)/1000));
 for(let i=0;i<2;i++){const seat=room.seats[i],p=m.primary(i);if(!seat){p.connection='grace';p.grace=30;p.mode='ai';continue;}
 const silence=now-seat.lastSeen;if(silence>30800){p.connection='expired';p.mode='ai';}else if(silence>800){p.connection='grace';p.grace=Math.max(0,(30800-silence)/1000);p.mode='ai';}else{p.connection='connected';p.mode='human';p.grace=0;}}
 const inputs=Object.fromEntries(room.seats.map((seat,i)=>[i,seat&&now-seat.lastSeen<800?seat.input:cleanInput()]));
 while(remaining>1e-8){const dt=Math.min(.025,remaining);m.update(dt,inputs);remaining-=dt;}
 room.match=JSON.parse(JSON.stringify(m));room.updated=Math.max(room.updated,now);return m;
}
export function joinRoom(room,now,hash){advance(room,now);if(room.seats[1])fail(409,'This room already has two players.');if(room.match.phase!=='ready')fail(409,'This match has already started.');room.seats[1]={hash,lastSeen:now,seq:-1,input:cleanInput()};return 1;}
export function updateRoom(room,now,hash,data){advance(room,now);const seat=room.seats.findIndex(s=>s?.hash===hash);if(seat<0)fail(403,'This player session is not valid.');const s=room.seats[seat];if(now-s.lastSeen>30800&&room.match.phase!=='ready')fail(409,'Reconnect window expired. Create a new match.');
 if(now-s.lastSeen<40)fail(429,'Slow down; retry shortly.');s.lastSeen=now;
 const m=hydrate(room);m.primary(seat).connection='connected';m.primary(seat).mode='human';m.primary(seat).grace=0;
 if(!Number.isSafeInteger(data.seq)||data.seq<0)fail(400,'Invalid input sequence.');
 if(data.seq>s.seq){s.seq=data.seq;s.input=cleanInput(data.input);const actions=Array.isArray(data.actions)?data.actions:[];if(actions.length>4)fail(400,'Too many actions.');for(const a of actions){if(!['pass','shoot','chip','tackle','call'].includes(a?.action))fail(400,'Unsupported action.');m.action(seat,a.action,undefined,clamp(Number.isFinite(a.charge)?a.charge:0,0,1));}
 if(data.command){if(seat!==0)fail(403,'Only the room creator can advance the match.');if(data.command==='start'){if(!room.seats[1]||now-room.seats[1].lastSeen>30000)fail(409,'Wait for the second phone to connect.');m.start();}else if(data.command==='second_half')m.continueHalf();else fail(400,'Unsupported command.');}}
 room.match=JSON.parse(JSON.stringify(m));return seat;
}
export function publicRoom(room,seat,now){return {seat,serverTime:now,version:room.version,connected:room.seats.map(s=>!!s&&now-s.lastSeen<(room.match.phase==='ready'?30000:2000)),match:room.match};}

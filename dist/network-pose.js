// Smooth snapshots for rendering only. The server remains the physics authority.
export class NetworkPose{
 constructor(){this.players=[];this.ball=null;this.phase=null;}
 sample(match,dt){const snap=this.phase!==match.phase;this.phase=match.phase;const alpha=1-Math.exp(-Math.max(0,Math.min(dt,.1))*22);
 const blend=(old,next,limit)=>{if(!old||snap||Math.hypot(next.x-old.x,next.y-old.y)>limit)return {...next};for(const key of ['x','y','height'])if(Number.isFinite(next[key]))old[key]=(old[key]??next[key])+(next[key]-(old[key]??next[key]))*alpha;return old;};
 this.players=match.players.map((p,i)=>blend(this.players[i],p,80));this.ball=blend(this.ball,match.ball,100);return {players:this.players,ball:this.ball};}
}

// Physics advances at 120 Hz; presentation interpolates between completed steps.
export class MotionLoop {
 constructor(){this.step=1/120;this.accumulator=0;this.match=null;}
 reset(match){this.match=match;this.accumulator=0;this.previous={phase:match.phase,players:match.players.map(p=>({x:p.x,y:p.y})),ball:{...match.ball}};this.pose={players:match.players.map(p=>({x:p.x,y:p.y})),ball:{...match.ball}};}
 capture(match){this.previous.phase=match.phase;for(const p of match.players)Object.assign(this.previous.players[p.id],{x:p.x,y:p.y});Object.assign(this.previous.ball,match.ball);}
 advance(match,seconds,input){
  if(this.match!==match)this.reset(match);
  if(match.paused||!['playing','restart'].includes(match.phase)){this.accumulator=0;this.capture(match);return this.interpolate(match,1);}
  this.accumulator+=Math.max(0,Math.min(Number.isFinite(seconds)?seconds:0,.1));
  let steps=0;
  while(this.accumulator+1e-10>=this.step&&steps<12){this.capture(match);match.update(this.step,input);this.accumulator=Math.max(0,this.accumulator-this.step);steps++;}
  return this.interpolate(match,this.accumulator/this.step);
 }
 interpolate(match,alpha){
  const blend=(old,current,out,limit)=>{const snap=this.previous.phase!==match.phase||Math.hypot(current.x-old.x,current.y-old.y)>limit;for(const key of ['x','y'])out[key]=snap?current[key]:old[key]+(current[key]-old[key])*alpha;};
  for(const p of match.players)blend(this.previous.players[p.id],p,this.pose.players[p.id],40);
  blend(this.previous.ball,match.ball,this.pose.ball,75);
  const ball=this.pose.ball;ball.height=this.previous.phase!==match.phase||Math.hypot(match.ball.x-this.previous.ball.x,match.ball.y-this.previous.ball.y)>75?match.ball.height:this.previous.ball.height+(match.ball.height-this.previous.ball.height)*alpha;
  return this.pose;
 }
}

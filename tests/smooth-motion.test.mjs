import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {Match} from '../dist/engine.js';import {MotionLoop} from '../dist/motion-loop.js';
import {footballer,animateFootballer,PitchRenderer} from '../dist/render3d.js';
test('30, 60 and 120 Hz presentation produces identical simulation including AI and collisions',()=>{
 const states=[30,60,120].map(hz=>{const m=new Match({halfLength:60}),loop=new MotionLoop();m.start();for(let i=0;i<hz*10;i++)loop.advance(m,1/hz,{0:{x:1,y:.25,sprint:true}});return {players:m.players,ball:m.ball,elapsed:m.elapsed,seed:m.seed};});
 assert.deepEqual(states[0],states[1]);assert.deepEqual(states[1],states[2]);
});
test('interpolation spreads a completed physics step across high refresh frames',()=>{
 const m=new Match(),loop=new MotionLoop();m.start();const p=m.primary();p.x=500;p.vx=100;const input={0:{x:1,y:0}};
 const a=loop.advance(m,1/120,input).players[p.id].x,physical=p.x;
 const b=loop.advance(m,1/480,input).players[p.id].x;
 const c=loop.advance(m,1/480,input).players[p.id].x;
 assert.ok(a<b&&b<c&&c<physical);assert.ok(Math.abs((b-a)-(c-b))<1e-8);
});
test('pauses, teleports, replacement matches and long stalls cannot cause interpolation slides or catch-up spirals',()=>{
 const m=new Match(),loop=new MotionLoop();m.start();loop.advance(m,.02,{});m.paused=true;m.primary().x=800;assert.equal(loop.advance(m,5,{}).players[m.primary().id].x,800);m.paused=false;const before=m.elapsed;loop.advance(m,5,{});assert.ok(m.elapsed-before<=.100001);
 loop.capture(m);m.primary().x=100;assert.equal(loop.interpolate(m,.5).players[m.primary().id].x,100);
 const other=new Match();assert.equal(loop.advance(other,1,{}).players[2].x,other.players[2].x);
});
test('running cadence is bounded; knees bend backwards and boots plant on the pitch',()=>{
 const p=new Match().primary(),g=footballer(p);p.vx=110;
 for(let i=0;i<120;i++)animateFootballer(g,p,1/120);
 const before=g.userData.walk;for(let i=0;i<120;i++){animateFootballer(g,p,1/120);for(const l of g.userData.limbs){assert.ok(l.knee.rotation.x>=0&&l.knee.rotation.x<2);assert.ok(Number.isFinite(l.foot.rotation.x));}}
 const cycles=(g.userData.walk-before)/(2*Math.PI);assert.ok(cycles>1.5&&cycles<2.1);
 // Remove torso lean to measure the two-bone leg's planted foot height.
 g.userData.body.rotation.set(0,0,0);g.updateMatrixWorld(true);const heights=g.userData.limbs.map(l=>l.foot.getWorldPosition(new T.Vector3()).y);assert.ok(Math.min(...heights)>=.06&&Math.min(...heights)<=.10);
});
test('tackles have a separate recovery pose and shadows stay on the floor under moving rigs',()=>{
 const m=new Match();m.start();const p=m.primary(),g=footballer(p);m.ball.owner=7;m.players[7].x=p.x+30;m.players[7].y=p.y;m.tackle(p);assert.equal(p.actionKind,'tackle');p.actionTimer=.24;animateFootballer(g,p,.025);assert.ok(g.userData.body.position.y<-.09);assert.ok(g.userData.body.rotation.x>.1);assert.equal(g.userData.shadow.parent,g);assert.equal(g.userData.shadow.position.y,.018);assert.equal(g.userData.shadow.material.depthWrite,false);
 m.ball.owner=p.id;m.release(p,1,0,300);assert.equal(p.actionKind,'kick');assert.equal(p.actionTimer,.42);
});
test('automatic and low graphics keep contact shadows without costly shadow-map passes',()=>{
 const r=Object.create(PitchRenderer.prototype);Object.assign(r,{autoScale:1,renderer:{shadowMap:{enabled:true},setPixelRatio:()=>{}},resize:()=>{}});
 for(const quality of ['auto','low','high']){r.setQuality(quality);assert.equal(r.renderer.shadowMap.enabled,quality==='high');}
});

test('adaptive resolution responds to sustained Android stalls and ignores invalid samples',()=>{
 const r=Object.create(PitchRenderer.prototype);Object.assign(r,{quality:'auto',autoScale:1,slowTime:0,crowdReduced:false,setQuality:()=>{}});
 r.adapt(NaN);r.adapt(-1);assert.equal(r.slowTime,0);
 for(let i=0;i<80;i++)r.adapt(.2);
 assert.ok(r.autoScale>=.75&&r.autoScale<1);assert.equal(r.crowdReduced,true);
 r.quality='high';const before=r.autoScale;r.adapt(.1);assert.equal(r.autoScale,before);
});

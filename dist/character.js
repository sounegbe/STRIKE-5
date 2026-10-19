import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './vendor/addons/utils/SkeletonUtils.js';

export function disposeCharacter(root){
 const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();
 root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.skeleton)skeletons.add(o.skeleton);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
 for(const v of geometries)v.dispose();for(const v of textures)v.dispose();for(const v of materials)v.dispose();for(const v of skeletons)v.dispose();
 root?.removeFromParent();
}
export function inspectCharacter(gltf,config){
 let skinned=0,triangles=0;gltf.scene?.traverse(o=>{if(o.isSkinnedMesh)skinned++;if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3;});
 if(!skinned)throw new Error('The character must have a skinned skeleton.');
 const names=new Set(gltf.animations.map(c=>c.name));const missing=Object.entries(config.clips).filter(([,name])=>!names.has(name)).map(([state])=>state);
 if(missing.length)throw new Error(`Missing animation states: ${missing.join(', ')}.`);
 if(triangles>60000)throw new Error('Character exceeds the 60,000-triangle safety limit; supply a mobile LOD.');
 return {triangles,skinned};
}
// Preserve vertical motion, remove horizontal root translation and yaw tracks.
export function inPlaceClip(clip,roots=[]){
 const copy=clip.clone();copy.tracks=copy.tracks.filter(track=>{
  const binding=T.PropertyBinding.parseTrackName(track.name),node=binding.nodeName;
  if(!roots.includes(node))return true;
  if(binding.propertyName==='quaternion'||binding.propertyName==='rotation')return false;
  if(binding.propertyName==='position'&&track.getValueSize()===3){for(let i=0;i<track.values.length;i+=3){track.values[i]=track.values[0];track.values[i+2]=track.values[2];}}
  return true;
 });return copy;
}
export class CharacterAnimator {
 constructor(root,clips,config){this.root=root;this.mixer=new T.AnimationMixer(root);this.actions={};this.current=null;this.lastTimer=0;this.lastKind='';this.lastHeading=null;this.lastKickSerial=0;this.disposed=false;
  const mapped=new Map(clips.map(c=>[c.name,c]));for(const [state,name] of Object.entries(config.clips)){const clip=mapped.get(name);if(!clip)throw new Error(`Missing ${state} clip.`);const action=this.mixer.clipAction(inPlaceClip(clip,config.rootBones));if(['pass','shoot','tackle'].includes(state)){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;}this.actions[state]=action;}
  this.transition('idle');
 }
 transition(state,restart=false){if(state===this.current&&!restart)return;const next=this.actions[state];if(!next)return;next.reset().setEffectiveWeight(1).play();if(this.current)this.actions[this.current].crossFadeTo(next,.14,false);this.current=state;}
 update(p,dt,active=true){if(this.disposed)return;if(!active){this.lastTimer=p.actionTimer||0;return;}
  const timer=p.actionTimer||0,event=timer>0&&(timer>this.lastTimer+.01||p.actionKind!==this.lastKind||(p.kickSerial||0)!==this.lastKickSerial);this.lastKickSerial=p.kickSerial||0;
  this.lastTimer=timer;this.lastKind=p.actionKind;
  if(event)this.transition(p.actionKind==='tackle'?'tackle':p.kickType==='pass'?'pass':'shoot',true);
  const action=this.actions[this.current],oneShot=['pass','shoot','tackle'].includes(this.current);
  if(!oneShot||(!action.isRunning()&&timer<=0)){
   const speed=Math.hypot(p.vx||0,p.vy||0)/20,heading=Math.atan2(p.faceX||0,p.faceY||1),turn=this.lastHeading===null?0:Math.atan2(Math.sin(heading-this.lastHeading),Math.cos(heading-this.lastHeading));this.lastHeading=heading;const state=speed<.15?(Math.abs(turn)>.15?'turn':'idle'):speed<2?'walk':speed<5.5?'jog':'sprint';
   this.transition(state);const nominal={walk:1.4,jog:4,sprint:7}[state];this.actions[state].timeScale=nominal?T.MathUtils.clamp(speed/nominal,.65,1.4):1;
  }
  this.mixer.update(Math.min(.1,Math.max(0,dt)));
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.mixer.stopAllAction();this.mixer.uncacheRoot(this.root);disposeCharacter(this.root);}
}
function instanceScene(scene){
 const root=cloneSkeleton(scene),geometries=new Map(),materials=new Map(),textures=new Map();
 root.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;if(!geometries.has(o.geometry))geometries.set(o.geometry,o.geometry.clone());o.geometry=geometries.get(o.geometry);
 const material=m=>{if(!materials.has(m)){const next=m.clone();for(const [key,v] of Object.entries(m))if(v?.isTexture){if(!textures.has(v))textures.set(v,v.clone());next[key]=textures.get(v);}materials.set(m,next);}return materials.get(m);};o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);});return root;
}
export class CharacterSlot {
 constructor({config,load,onStatus=()=>{}}){this.config=config;this.load=load||loadEmbeddedGLB;this.onStatus=onStatus;this.version=0;this.disposed=false;this.cache=null;this.pending=null;this.animator=null;this.visual=null;}
 status(state,message){if(!this.disposed)this.onStatus({state,message});}
 async attach(fallback){const version=++this.version;this.release();this.fallback=fallback;
  if(!this.config.url){this.status('missing','Detailed player pending: licensed rigged GLB and football animations required.');return false;}
  this.status('loading','Loading detailed footballer…');
  try{
   if(!this.config.license||!this.config.source)throw new Error('Asset source and licence record required.');
   if(!/^\.\/assets\/characters\/[\w./-]+\.glb$/.test(this.config.url)||this.config.url.includes('..'))throw new Error('Use a local character GLB.');
   const pending=this.pending||(this.pending=this.load(this.config.url,p=>this.status('loading',`Loading footballer: ${p}%`)).then(g=>{try{inspectCharacter(g,this.config);}catch(e){disposeCharacter(g.scene);throw e;}if(this.disposed){disposeCharacter(g.scene);throw new Error('Character slot disposed.');}return this.cache=g;}).catch(e=>{this.pending=null;throw e;}));
   const gltf=this.cache||await pending;if(this.disposed||version!==this.version)return false;
   const root=instanceScene(gltf.scene);try{
    const bounds=new T.Box3().setFromObject(root),height=bounds.max.y-bounds.min.y;if(!Number.isFinite(height)||height<=0)throw new Error('Invalid character dimensions.');
    const scale=this.config.height/height;root.scale.multiplyScalar(scale);root.position.set(-(bounds.min.x+bounds.max.x)*.5*scale,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*.5*scale);root.rotation.y=this.config.yaw||0;
    this.animator=new CharacterAnimator(root,gltf.animations,this.config);this.visual=root;
   }catch(e){disposeCharacter(root);throw e;}
   fallback.add(root);this.hidden=[];for(const child of fallback.children)if(child!==root&&child!==fallback.userData.ring&&child!==fallback.userData.shadow&&child!==fallback.userData.label){this.hidden.push([child,child.visible]);child.visible=false;}
   this.status('ready','Detailed footballer loaded.');return true;
  }catch(error){if(!this.disposed&&version===this.version)this.status('fallback',`Using standard player: ${error.message}`);return false;}
 }
 update(p,dt,active){this.animator?.update(p,dt,active);}
 release(){this.animator?.dispose();this.animator=null;this.visual=null;for(const [child,visible] of this.hidden||[])child.visible=visible;this.hidden=[];}
 dispose(){this.disposed=true;this.version++;this.release();if(this.cache)disposeCharacter(this.cache.scene);this.cache=null;}
}
// GLBs must embed buffers/textures; reject external dependencies before parsing.
export async function loadEmbeddedGLB(url,progress){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);let bytes;
 try{const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw new Error(`Asset request failed (${response.status}).`);
 const length=Number(response.headers.get('content-length'));if(length>20*1024*1024)throw new Error('GLB exceeds 20 MB.');
 const reader=response.body?.getReader();if(reader){const chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>20*1024*1024){await reader.cancel();throw new Error('GLB exceeds 20 MB.');}chunks.push(value);if(length)progress?.(Math.min(99,Math.round(size/length*100)));}bytes=new Uint8Array(size);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}}else bytes=new Uint8Array(await response.arrayBuffer());
 }finally{clearTimeout(timeout);}
 if(bytes.byteLength<20||bytes.byteLength>20*1024*1024)throw new Error('Invalid GLB size.');const view=new DataView(bytes.buffer);if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length||view.getUint32(16,true)!==0x4e4f534a)throw new Error('Expected GLB 2.0.');
 const length=view.getUint32(12,true);if(20+length>bytes.length)throw new Error('Invalid GLB JSON chunk.');const json=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length)).trim());
 if([...(json.buffers||[]),...(json.images||[])].some(item=>item.uri))throw new Error('Embed every texture and buffer in the GLB.');
 if(json.extensionsRequired?.length)throw new Error('Supply an uncompressed GLB for this initial loader.');
 const loader=new GLTFLoader();return loader.parseAsync(bytes.buffer,'');
}

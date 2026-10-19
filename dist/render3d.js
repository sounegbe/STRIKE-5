import {CharacterSlot} from './character.js';
import {characterConfig} from './character-config.js';
import * as T from './vendor/three.module.js';
export const worldPosition=(p)=>new T.Vector3(p.x/20-25,0,p.y/20-15);
const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.7,...options});
const box=(w,h,d,color,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof color==='object'?color:mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;};
export function buildWorld(){const scene=new T.Scene();scene.background=new T.Color('#222b46');scene.fog=new T.Fog('#222b46',75,170);scene.add(new T.HemisphereLight(0xbbd2ec,0x1d2920,1.15));const sun=new T.DirectionalLight(0xffdeb2,2.1);sun.position.set(-20,40,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-40,right:40,top:35,bottom:-35,near:1,far:100});sun.shadow.bias=-.0002;sun.shadow.normalBias=.008;scene.add(sun);const fill=new T.DirectionalLight('#91bbef',.65);fill.position.set(20,18,-30);scene.add(fill);
scene.add(box(90,.7,62,0x17261e,0,-.5,0));scene.add(box(54,.22,34,0x1e5031,0,-.13,0));const turf=grassTexture();for(let i=0;i<10;i++)scene.add(box(5,.035,30,mat(i%2?0x63844a:0x52723f,{map:turf,bumpMap:turf,bumpScale:.035,roughness:.95}),-22.5+i*5,-.015,0));
const line=mat(0xdbefe2);const ln=(x,z,w,d)=>scene.add(box(w,.025,d,line,x,.018,z));ln(0,-15,50,.08);ln(0,15,50,.08);ln(-25,0,.08,30);ln(25,0,.08,30);ln(0,0,.07,30);
const circle=(r,x,z)=>{const points=Array.from({length:65},(_,i)=>new T.Vector3(x+Math.cos(i*Math.PI/32)*r,.04,z+Math.sin(i*Math.PI/32)*r));scene.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xe2f6e8})));};circle(3,0,0);
for(const side of [-1,1]){ln(side*20.5,-6,9,.08);ln(side*20.5,6,9,.08);ln(side*16,0,.08,12);ln(side*23.2,-3.5,3.6,.08);ln(side*23.2,3.5,3.6,.08);ln(side*21.4,0,.08,7);circle(.15,side*18.7,0);const goal=new T.Group();goal.name='goal';goal.add(box(.12,2.5,.12,0xf0f5ed,side*25,1.25,-2.75));goal.add(box(.12,2.5,.12,0xf0f5ed,side*25,1.25,2.75));goal.add(box(.12,.12,5.62,0xf0f5ed,side*25,2.5,0));goal.add(box(1.6,.06,5.5,0xacc8bc,side*25.8,.03,0));const points=[];for(let z=-2.75;z<=2.76;z+=.28){points.push(new T.Vector3(side*26.6,0,z),new T.Vector3(side*26.6,2.5,z));points.push(new T.Vector3(side*25,2.5,z),new T.Vector3(side*26.6,2.5,z));}for(let y=0;y<=2.51;y+=.25){points.push(new T.Vector3(side*26.6,y,-2.75),new T.Vector3(side*26.6,y,2.75));for(const z of [-2.75,2.75])points.push(new T.Vector3(side*25,y,z),new T.Vector3(side*26.6,y,z));}goal.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x9fb4a6,transparent:true,opacity:.4})));scene.add(goal);}
for(const z of [-18,18]){scene.add(box(56,.7,.25,0x0b1a2c,0,.35,z));scene.add(box(56,.06,.06,z<0?0x24e7b1:0xfa744a,0,.75,z));}
addStadium(scene);
for(const x of [-30,30])for(const z of [-19,19]){scene.add(box(.18,10,.18,0x566761,x,5,z));scene.add(box(2.2,.3,.8,0xaab7b0,x,10,z));scene.add(box(2,.15,.65,mat(0xd3eddf,{emissive:0xb1e5cc,emissiveIntensity:2}),x,9.85,z));}
addAtmosphere(scene);batchStatic(scene);return scene;}
// Consolidate rigid geometry within each joint/stand while retaining animated groups.
export function batchStatic(group){
 for(const child of [...group.children])if(child.isGroup)batchStatic(child);
 const buckets=new Map();for(const m of group.children){if(!m.isMesh||m.isInstancedMesh||!m.material.isMeshStandardMaterial)continue;const a=m.material,key=[a.color.getHex(),a.roughness,a.metalness,a.opacity,a.transparent,a.emissive.getHex(),a.emissiveIntensity,a.map?.uuid||'',m.castShadow,m.receiveShadow].join(':');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(m);}
 for(const meshes of buckets.values()){if(meshes.length<2)continue;const geometries=meshes.map(m=>{m.updateMatrix();const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();return g.applyMatrix4(m.matrix);});const combined=new T.BufferGeometry();for(const attribute of ['position','normal','uv']){const size=attribute==='uv'?2:3,length=geometries.reduce((n,g)=>n+g.getAttribute(attribute).array.length,0),values=new Float32Array(length);let at=0;for(const g of geometries){const arr=g.getAttribute(attribute).array;values.set(arr,at);at+=arr.length;}combined.setAttribute(attribute,new T.BufferAttribute(values,size));}combined.computeBoundingSphere();const merged=new T.Mesh(combined,meshes[0].material);merged.name=meshes[0].name;merged.castShadow=meshes[0].castShadow;merged.receiveShadow=meshes[0].receiveShadow;for(const m of meshes){group.remove(m);m.geometry.dispose();}for(const g of geometries)g.dispose();group.add(merged);}
}
function grassTexture(){
 if(typeof document==='undefined')return null;
 const cv=document.createElement('canvas');cv.width=cv.height=512;const c=cv.getContext('2d');if(!c?.createImageData)return null;
 const image=c.createImageData(512,512);let seed=73;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<image.data.length;i+=4){const v=140+random()*90;image.data[i]=v;image.data[i+1]=v;image.data[i+2]=v*.83;image.data[i+3]=255;}c.putImageData(image,0,0);
 for(let i=0;i<18000;i++){const x=random()*512,y=random()*512;c.strokeStyle=i%3?'#c9d4aa66':'#34482988';c.lineWidth=.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+(random()-.5)*3,y-2-random()*6);c.stroke();}
 const texture=new T.CanvasTexture(cv);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(2,12);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}
// Woven stripes, shoulder trim and seams without downloading large textures.
function kitTexture(team){
 if(typeof document==='undefined')return null;const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');if(!c?.fillRect)return null;
 c.fillStyle=team===0?'#2259bb':'#e97626';c.fillRect(0,0,256,256);
 for(let x=0;x<256;x+=32){c.fillStyle=team===0?'#194793':'#cc5a1e';c.fillRect(x,0,16,256);}
 c.strokeStyle='#ffffff10';c.lineWidth=1;for(let y=0;y<256;y+=4){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();}
 c.fillStyle='#f4e7ce';c.fillRect(0,218,256,5);c.fillRect(0,241,256,3);
 const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;return texture;
}
export function addAtmosphere(scene){
 const sky=new T.Mesh(new T.SphereGeometry(450,24,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 direction; void main(){float h=clamp(normalize(direction).y,0.0,1.0);vec3 horizon=vec3(0.72,0.32,0.20);vec3 zenith=vec3(0.055,0.09,0.19);vec3 col=mix(horizon,zenith,pow(h,0.55));float sun=pow(max(0.0,dot(normalize(direction),normalize(vec3(-0.5,0.25,-0.8)))),120.0);col+=vec3(0.9,0.56,0.22)*sun;gl_FragColor=vec4(col,1.0);}'}));sky.name='dusk-sky';scene.add(sky);
 for(const side of [-1,1])for(let i=0;i<13;i++){const h=5+(i*7%13);const building=box(4,h,5,0x27313f,-62+i*10,h/2-1,side*49);building.name='skyline';building.castShadow=false;scene.add(building);}
 const windows=new T.InstancedMesh(new T.BoxGeometry(.32,.46,.04),new T.MeshBasicMaterial({color:0xffc37a}),260);windows.name='skyline-windows';const pane=new T.Object3D();let n=0;
 for(const side of [-1,1])for(let i=0;i<13;i++)for(let row=0;row<5;row++)for(const col of [-1,1]){pane.position.set(-62+i*10+col*.8,1+row*.65,side*46.47);pane.updateMatrix();windows.setMatrixAt(n++,pane.matrix);}scene.add(windows);
 for(const x of [-30,30])for(const z of [-19,19]){const light=new T.SpotLight(0xdceaff,170,95,Math.PI*.37,.65,1.6);light.position.set(x,9.7,z);light.target.position.set(x*.22,0,z*.1);scene.add(light,light.target);}
}
// Fit the complete field into the frustum, including portrait screens and goalkeepers.
export function fitPitch(camera,target,offset,zoom=1){
 const direction=offset.clone().normalize(),forward=direction.clone().negate(),right=new T.Vector3().crossVectors(forward,new T.Vector3(0,1,0)).normalize(),up=new T.Vector3().crossVectors(right,forward).normalize();const vertical=Math.tan(T.MathUtils.degToRad(camera.fov/2))*.87,horizontal=vertical*Math.max(.2,camera.aspect);let distance=20;
 for(const x of [-26,26])for(const z of [-16,16])for(const y of [0,3]){const relative=new T.Vector3(x,y,z).sub(target),depth=relative.dot(forward);distance=Math.max(distance,Math.abs(relative.dot(right))/horizontal-depth,Math.abs(relative.dot(up))/vertical-depth);}
 return target.clone().addScaledVector(direction,distance*Math.max(1,zoom));
}
const capsule=(r,length,material,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.CapsuleGeometry(r,length,5,10),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;};
export function addStadium(scene){
 const specs=[];
 for(const side of [-1,1]){
  const stand=new T.Group();stand.name='spectator-stand';
  for(let row=0;row<4;row++){const z=side*(20+row*1.35),y=.5+row*.62;stand.add(box(58,.48,1.4,0x26394e,0,y-.25,z));
   for(let i=0;i<38;i++)specs.push({x:-27.5+i*1.48,y:y+.34,z,angle:side>0?Math.PI:0,side,row});}
  stand.add(box(61,.22,8,0x18283c,0,5.7,side*23));
  for(const x of [-29,-10,10,29])stand.add(box(.16,6,.16,0x71889e,x,2.8,side*26));
  scene.add(stand);
 }
 for(const side of [-1,1]){
  const stand=new T.Group();stand.name='end-stand';
  for(let row=0;row<2;row++){const x=side*(30+row*1.35),y=.5+row*.62;stand.add(box(1.4,.48,33,0x26394e,x,y-.25,0));for(let i=0;i<21;i++)specs.push({x,y:y+.34,z:-15+i*1.5,angle:side>0?-Math.PI/2:Math.PI/2,side,row});}
  scene.add(stand);
 }
 const parts=[{name:'seats',geo:new T.BoxGeometry(.66,.09,.55),offset:[0,-.20,0],color:0x3d6382},
 {name:'backs',geo:new T.BoxGeometry(.65,.5,.08),offset:[0,.02,-.26],color:0x3d6382},
 {name:'shirts',geo:new T.CapsuleGeometry(.17,.22,3,6),offset:[0,.18,0],color:0xf2f2e9},
 {name:'heads',geo:new T.SphereGeometry(.135,8,6),offset:[0,.6,0],color:0xb77b55},
 {name:'left-thigh',geo:new T.CapsuleGeometry(.067,.24,3,6),offset:[-.1,-.16,.14],rot:Math.PI/2,color:0x233047},
 {name:'right-thigh',geo:new T.CapsuleGeometry(.067,.24,3,6),offset:[.1,-.16,.14],rot:Math.PI/2,color:0x233047},
 {name:'left-calf',geo:new T.CapsuleGeometry(.05,.30,3,6),offset:[-.1,-.39,.31],color:0x9a6950},
 {name:'right-calf',geo:new T.CapsuleGeometry(.05,.30,3,6),offset:[.1,-.39,.31],color:0x9a6950},
 {name:'left-arm',geo:new T.CapsuleGeometry(.048,.27,3,6),offset:[-.23,.08,.07],rot:-.25,color:0xb77b55},
 {name:'right-arm',geo:new T.CapsuleGeometry(.048,.27,3,6),offset:[.23,.08,.07],rot:-.25,color:0xb77b55}];
 const obj=new T.Object3D(),palette=[0x24e7b1,0xf96a51,0xe9d8ae,0x91a3e1,0xe4effa,0x315278];
 const group=new T.Group();group.name='seated-crowd';
 for(const part of parts){const mesh=new T.InstancedMesh(part.geo,mat(part.color),specs.length);mesh.name=part.name;mesh.receiveShadow=true;
  specs.forEach((v,i)=>{obj.position.set(v.x,v.y,v.z);obj.rotation.set(0,v.angle,0);obj.scale.set(1,1,1);obj.updateMatrix();const local=new T.Object3D();local.position.set(...part.offset);local.rotation.x=part.rot||0;local.updateMatrix();mesh.setMatrixAt(i,obj.matrix.clone().multiply(local.matrix));if(part.name==='shirts')mesh.setColorAt(i,new T.Color(palette[(i*7+v.row)%palette.length]));if(part.name==='heads')mesh.setColorAt(i,new T.Color([0x8b593b,0xba8460,0x663e2d,0xe0b797][i%4]));});
  mesh.userData.base=specs.map((_,i)=>{const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m;});group.add(mesh);
 }
 group.userData.count=specs.length;group.userData.specs=specs;scene.add(group);
 for(const side of [-1,1]){const bench=new T.Group();bench.name='team-dugout';bench.add(box(6,.1,1.2,0x294259,0,.5,0));bench.add(box(6,2,.08,mat(0x78a7b9,{transparent:true,opacity:.3}),0,1,-.7));bench.add(box(6,.12,1.5,0x172a3e,0,2,0));bench.position.set(side*9,0,-17);scene.add(bench);}
 if(typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const ctx=cv.getContext('2d');if(ctx){ctx.fillStyle='#102539';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#24e7b1';ctx.font='italic bold 54px Arial';ctx.textAlign='center';ctx.fillText('STRIKE 5    •    FIVE A SIDE',512,82);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;for(const side of [-1,1]){const ad=new T.Mesh(new T.PlaneGeometry(20,1.2),new T.MeshBasicMaterial({map:tex}));ad.position.set(0,.7,side*17.7);ad.rotation.y=side>0?Math.PI:0;scene.add(ad);}}}
}
export function animateCrowd(group,time,cheer=0){if(!group)return;const sway=new T.Matrix4(),rotation=new T.Matrix4(),translation=new T.Matrix4();for(const mesh of group.children){if(!['heads','shirts','left-arm','right-arm'].includes(mesh.name))continue;for(let i=0;i<mesh.count;i+=2){const phase=time*(cheer>0?5:1.2)+i*1.7,isArm=mesh.name.includes('arm');rotation.makeRotationX(isArm?Math.sin(phase)*(.07+cheer*.65):Math.sin(phase)*.035);translation.makeTranslation(0,isArm?cheer*(.15+.1*Math.sin(phase)):Math.sin(phase)*.008,0);sway.multiplyMatrices(translation,rotation);rotation.multiplyMatrices(mesh.userData.base[i],sway);mesh.setMatrixAt(i,rotation);}mesh.instanceMatrix.needsUpdate=true;}}
export function footballer(p){
 const root=new T.Group();root.name='footballer';root.userData.team=p.team;
 const skin=mat([0x8b593b,0xba8460,0x663e2d,0xb9835c,0x513629][p.id%5]),kit=mat(p.role==='GK'?(p.team===0?0xd4a451:0x6e98c0):p.team===0?0x2457bd:0xef7929),shorts=mat(p.team===0?0x15316e:0x9e4218),boots=mat(p.id%2?0xe6f4eb:0xe2a542),trim=mat(0xf4faf5);
 if(p.role!=='GK'){kit.color.setHex(0xffffff);kit.map=kitTexture(p.team);}
 const body=new T.Group();root.add(body);
 const torso=new T.Mesh(new T.LatheGeometry([new T.Vector2(.19,0),new T.Vector2(.19,.1),new T.Vector2(.235,.28),new T.Vector2(.29,.46),new T.Vector2(.27,.53),new T.Vector2(.105,.59)],16),kit);torso.name='athletic-torso';torso.position.y=.94;torso.scale.set(1.15,1,.7);torso.castShadow=true;body.add(torso);body.add(box(.4,.022,.014,trim,0,1.34,.17));
 const collar=new T.Mesh(new T.TorusGeometry(.105,.022,6,20),trim);collar.rotation.x=Math.PI/2;collar.position.y=1.52;body.add(collar);
 const badge=new T.Mesh(new T.CircleGeometry(.043,5),trim);badge.position.set(-.13,1.35,.177);body.add(badge);
 const pelvis=capsule(.20,.05,shorts,0,.84,0);pelvis.scale.set(1.2,1,.78);body.add(pelvis);
 body.add(capsule(.072,.09,skin,0,1.61,0));
 const head=new T.Mesh(new T.SphereGeometry(.203,24,20),skin);head.scale.set(.9,1.1,.95);head.position.y=1.84;head.castShadow=true;body.add(head);
 const hair=new T.Mesh(new T.SphereGeometry(.209,16,10,0,Math.PI*2,0,Math.PI*.47),mat(0x191a22));hair.position.y=1.86;body.add(hair);
 for(const sign of [-1,1]){body.add(capsule(.038,.02,skin,sign*.197,1.84,0));const eye=new T.Mesh(new T.SphereGeometry(.017,8,6),mat(0x13191e));eye.position.set(sign*.07,1.86,.184);body.add(eye);}
 body.add(capsule(.025,.018,skin,0,1.82,.199));
 const lip=box(.075,.012,.018,mat(0x673b32),0,1.76,.183);body.add(lip);
 for(const sign of [-1,1]){const brow=box(.06,.012,.015,mat(0x29201e),sign*.067,1.90,.176);brow.rotation.z=sign*.08;body.add(brow);}
 // Individual cropped hairstyles, retained as one mesh per player.
 hair.scale.y=.8+(p.id%3)*.2;

 const limbs=[];
 for(const sign of [-1,1]){
  const leg=new T.Group();leg.name='hip';leg.position.set(sign*.14,.86,0);
  leg.add(capsule(.12,.18,shorts,0,-.12,0));leg.add(capsule(.087,.16,skin,0,-.27,0));
  const knee=new T.Group();knee.name='knee';knee.position.y=-.4;leg.add(knee);
  knee.add(capsule(.078,.18,skin,0,-.12,0));knee.add(capsule(.069,.14,kit,0,-.22,0));
  const foot=capsule(.073,.17,boots,0,-.38,.08);foot.rotation.x=Math.PI/2;knee.add(foot);body.add(leg);
  const arm=new T.Group();arm.name='shoulder';arm.position.set(sign*.35,1.45,0);arm.rotation.z=sign*.10;
  arm.add(capsule(.095,.10,kit,0,-.10,0));arm.add(capsule(.07,.15,skin,0,-.22,0));
  const elbow=new T.Group();elbow.name='elbow';elbow.position.y=-.33;arm.add(elbow);elbow.add(capsule(.058,.19,skin,0,-.12,0));elbow.add(capsule(.048,.055,skin,0,-.25,0));body.add(arm);
  limbs.push({leg,knee,foot,arm,elbow,s:sign});
 }
 const shadow=new T.Mesh(new T.PlaneGeometry(1.05,.75),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv; void main(){float d=length((vUv-.5)*2.0); gl_FragColor=vec4(.015,.025,.02,(1.0-smoothstep(.12,1.0,d))*.32); }'}));shadow.name='player-contact-shadow';shadow.rotation.x=-Math.PI/2;shadow.position.y=.018;root.add(shadow);
 const ring=new T.Mesh(new T.RingGeometry(.49,.55,32),new T.MeshBasicMaterial({color:p.seat===0?0x24e7b1:p.seat===1?0x71e7fb:p.team===0?0x2a714e:0xa55638,side:T.DoubleSide,transparent:true,opacity:p.seat!==null?.9:.3}));ring.rotation.x=-Math.PI/2;ring.position.y=.025;root.add(ring);let label=null;
 if(typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=128;cv.height=48;const c=cv.getContext('2d');if(c){c.clearRect(0,0,128,48);c.fillStyle='#091321c9';c.fillRect(0,0,128,48);c.font='bold 22px Arial';c.textAlign='center';c.fillStyle=p.seat===0?'#99e0c6':p.seat===1?'#71e7fb':p.team===1?'#ff9b86':'#d2f2e3';c.fillText(`${p.team===1?'EMBER':p.role} · ${p.seat===null?'AI':'P'+(p.seat+1)}`,64,32);const tex=new T.CanvasTexture(cv);label=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));label.position.y=2.55;label.scale.set(1.5,.56,1);root.add(label);}}
 if(typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d');if(c){c.clearRect(0,0,128,128);c.fillStyle='#f5f3e7';c.font='bold 102px Arial';c.textAlign='center';c.fillText(String(p.number||p.id+1),64,103);const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;const material=mat(0xffffff,{map:texture,transparent:true,alphaTest:.25,roughness:.8});const back=new T.Mesh(new T.PlaneGeometry(.27,.27),material);back.name='shirt-number';back.position.set(0,1.25,-.186);back.rotation.y=Math.PI;body.add(back);const front=new T.Mesh(new T.PlaneGeometry(.105,.105),material);front.position.set(.12,1.4,.188);body.add(front);}}
 root.userData={team:p.team,limbs,body,ring,shadow,label,head,face:null,lastX:p.x,lastY:p.y,walk:0,speed:0,lastHeading:0,lean:0};batchStatic(body);return root;
}
export function animateFootballer(g,p,dt,active=true){
 const ud=g.userData,speed=active?Math.hypot(p.vx||0,p.vy||0)/20:0;
 ud.speed=T.MathUtils.lerp(ud.speed,speed,1-Math.exp(-dt*14));
 const stride=Math.min(1,ud.speed/6.5),cadence=1.35+.7*stride;
 ud.walk+=Math.PI*2*cadence*dt*Math.min(1,ud.speed/1.2);
 const angle=Math.atan2(p.faceX,p.faceY),delta=Math.atan2(Math.sin(angle-g.rotation.y),Math.cos(angle-g.rotation.y));g.rotation.y+=delta*(1-Math.exp(-dt*14));
 const tackling=active&&p.actionKind==='tackle'&&p.actionTimer>0,tackleForce=tackling?Math.sin(Math.min(1,p.actionTimer/.48)*Math.PI):0;
 ud.body.position.y=(-.035+Math.cos(ud.walk*2)*.012)*stride-tackleForce*.10;
 ud.body.rotation.x=stride*.055;
 for(const l of ud.limbs){
  const phase=((ud.walk/(Math.PI*2)+(l.s>0?0:.5))%1+1)%1;
  // The planted foot travels back; the recovery foot lifts and comes forward.
  const swing=phase>=.5,t=swing?(phase-.5)*2:phase*2;
  const z=(swing?-.16+.32*(.5-.5*Math.cos(t*Math.PI)):.16-.32*t)*stride;
  const lift=swing?Math.sin(t*Math.PI)*.15*stride:0;
  const down=.86+ud.body.position.y-(.08+lift),distance=Math.min(.779,Math.hypot(down,z));
  const hip=Math.atan2(-z,down)-Math.acos(T.MathUtils.clamp((.4*.4+distance*distance-.38*.38)/(.8*distance),-1,1));
  const knee=Math.acos(T.MathUtils.clamp((distance*distance-.4*.4-.38*.38)/(.304),-1,1));
  l.leg.rotation.x=hip;l.knee.rotation.x=knee;l.foot.position.z=0;l.foot.rotation.x=Math.PI/2-hip-knee;
  l.arm.rotation.x=-Math.sin(phase*Math.PI*2)*.55*stride;l.elbow.rotation.x=-.2-.65*stride;l.arm.rotation.z=l.s*(.1+stride*.04);
 }
 if(p.actionTimer>0&&active){
  const tackle=p.actionKind==='tackle',duration=tackle?.48:.42,force=Math.sin(Math.min(1,p.actionTimer/duration)*Math.PI),l=ud.limbs[1];
  l.leg.rotation.x=-force*(tackle?.65:1.1);l.knee.rotation.x=force*(tackle?.2:.35);l.foot.rotation.x=Math.PI/2-l.leg.rotation.x-l.knee.rotation.x;
  if(tackle){ud.body.rotation.x+=force*.16;for(const arm of ud.limbs)arm.arm.rotation.z+=arm.s*force*.3;}
 }
 const turn=Math.atan2(Math.sin(angle-ud.lastHeading),Math.cos(angle-ud.lastHeading));ud.lean=T.MathUtils.lerp(ud.lean,T.MathUtils.clamp(turn*2,-.15,.15)*stride,1-Math.exp(-dt*9));ud.body.rotation.z=Math.sin(ud.walk)*stride*.012-ud.lean;ud.lastHeading=angle;ud.lastX=p.x;ud.lastY=p.y;
}

export function faceGeometry(){const positions=[],uvs=[],indices=[],cols=20,rows=16;for(let r=0;r<=rows;r++){const b=-.96+r/rows*1.92;for(let c=0;c<=cols;c++){const a=-1.13+c/cols*2.26;positions.push(Math.sin(a)*Math.cos(b)*.203,Math.sin(b)*.203,Math.cos(a)*Math.cos(b)*.203);uvs.push(c/cols,r/rows);}}for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const i=r*(cols+1)+c;indices.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;}
export function applyFace(root,portrait){const ud=root.userData;if(ud.face){ud.body.remove(ud.face);ud.face.geometry.dispose();ud.face.material.map?.dispose();ud.face.material.dispose();ud.face=null;}if(!portrait)return;const texture=new T.CanvasTexture(portrait);texture.colorSpace=T.SRGBColorSpace;const face=new T.Mesh(faceGeometry(),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));face.position.y=ud.head.position.y;face.name='personalised-face';ud.body.add(face);ud.face=face;}
export class AvatarPreview{constructor(canvas,p){this.canvas=canvas;this.scene=new T.Scene();this.scene.background=new T.Color('#0a1a12');this.scene.add(new T.HemisphereLight(0xe0f3e9,0x1d3025,3));const light=new T.DirectionalLight(0xffffff,2);light.position.set(2,3,4);this.scene.add(light);this.player=footballer(p);this.player.userData.label&&(this.player.userData.label.visible=false);this.player.userData.ring.visible=false;this.player.userData.shadow.visible=false;this.scene.add(this.player);this.camera=new T.PerspectiveCamera(34,1,.01,20);this.camera.position.set(0,1.84,1.25);this.camera.lookAt(0,1.81,0);this.renderer=new T.WebGLRenderer({canvas,antialias:true});this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.5));this.renderer.outputColorSpace=T.SRGBColorSpace;this.angle=0;this.resize();}resize(){const r=this.canvas.getBoundingClientRect();this.renderer.setSize(r.width||256,r.height||256,false);this.camera.aspect=(r.width||256)/(r.height||256);this.camera.updateProjectionMatrix();}setFace(image){applyFace(this.player,image);this.render();}render(){this.player.rotation.y=Math.sin(performance.now()/2400)*.3;this.resize();this.renderer.render(this.scene,this.camera);}dispose(){this.scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});this.renderer.dispose();}}

export function ballPanels(){
 const ico=new T.IcosahedronGeometry(1,0),positions=ico.getAttribute('position'),unique=new Map();for(let i=0;i<positions.count;i++){const n=new T.Vector3().fromBufferAttribute(positions,i).normalize();unique.set(n.toArray().map(v=>v.toFixed(4)).join(','),n);}ico.dispose();const vertices=[];
 for(const n of unique.values()){const tangent=new T.Vector3().crossVectors(n,Math.abs(n.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),bitangent=new T.Vector3().crossVectors(n,tangent).normalize(),centre=n.clone().multiplyScalar(.252);const ring=Array.from({length:5},(_,i)=>n.clone().addScaledVector(tangent,Math.cos(i*Math.PI*2/5)*.32).addScaledVector(bitangent,Math.sin(i*Math.PI*2/5)*.32).normalize().multiplyScalar(.252));for(let i=0;i<5;i++)vertices.push(...centre.toArray(),...ring[i].toArray(),...ring[(i+1)%5].toArray());}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();return new T.Mesh(geometry,mat(0x16202a,{roughness:.45,side:T.DoubleSide}));
}
export class PitchRenderer {
 constructor(canvas,match){this.canvas=canvas;this.scene=buildWorld();this.camera=new T.PerspectiveCamera(48,1,.1,900);this.camera.position.set(-8,26,34);this.camera.lookAt(0,0,0);this.renderer=new T.WebGLRenderer({canvas,antialias:!globalThis.matchMedia?.('(pointer: coarse)').matches,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.75));this.renderer.shadowMap.enabled=false;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.02;this.mode='broadcast';this.orbit=0;this.zoom=1;this.time=0;this.reducedMotion=false;this.goalTime=0;this.lastScore=0;this.look=new T.Vector3();this.quality='auto';this.autoScale=1;this.slowTime=0;this.crowdReduced=false;this.crowdAt=0;this.crowd=this.scene.getObjectByName('seated-crowd');this.players=match.players.map(p=>{const g=footballer(p);this.scene.add(g);return g;});this.ball=new T.Mesh(new T.SphereGeometry(.25,20,12),mat(0xf5f5ed,{roughness:.32}));this.ball.castShadow=true;this.ball.name='ball';this.scene.add(this.ball);this.ball.add(ballPanels());this.ballShadow=new T.Mesh(new T.CircleGeometry(.32,20),new T.MeshBasicMaterial({color:0x06100b,transparent:true,opacity:.28,depthWrite:false}));this.ballShadow.rotation.x=-Math.PI/2;this.ballShadow.position.y=.035;this.scene.add(this.ballShadow);this.characterId=match.primary().id;this.characterSlot=new CharacterSlot({config:characterConfig,onStatus:status=>{const el=globalThis.document?.getElementById('character-status');if(el){el.textContent=status.message;el.dataset.state=status.state;}}});void this.characterSlot.attach(this.players[this.characterId]);this.resize();this.update(match,.01,true);}
 resize(){const r=this.canvas.getBoundingClientRect();this.renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);this.camera.aspect=r.width/Math.max(1,r.height);this.camera.updateProjectionMatrix();}
 setPortrait(id,image){if(id===this.characterId&&image)this.characterSlot?.release();const player=this.players[id];if(player)applyFace(player,image);}
 reset(){this.orbit=0;this.zoom=1;}
 controls(x,y){const f=new T.Vector3();this.camera.getWorldDirection(f);f.y=0;f.normalize();const right=new T.Vector3(-f.z,0,f.x);return {x:right.x*x+f.x*(-y),y:right.z*x+f.z*(-y)};}
 update(match,dt,snap=false,pose=null){for(const p of match.players){const g=this.players[p.id];g.visible=!p.red;if(p.red)continue;g.position.copy(worldPosition(pose?.players[p.id]||p));const ud=g.userData;animateFootballer(g,p,dt,!match.paused&&match.phase==='playing');ud.ring.material.color.set(match.isHuman(p)?p.seat===0?0x10f481:0x71e7fb:p.team===0?0x2a714e:0xa55638);ud.ring.material.opacity=p.seat!==null?.75:.18; if(ud.label)ud.label.visible=p.seat!==null||this.mode==='wide';}
 this.characterSlot?.update(match.players[this.characterId],dt,!match.paused&&match.phase==='playing');
 const bp=worldPosition(pose?.ball||match.ball);bp.y=.25+((pose?.ball||match.ball).height||0);this.ball.position.copy(bp);if(this.ballShadow){this.ballShadow.position.set(bp.x,.035,bp.z);this.ballShadow.material.opacity=.28/(1+(match.ball.height||0)*.7);this.ballShadow.scale.setScalar(1+(match.ball.height||0)*.1);}this.ball.rotation.x+=match.ball.vy*dt/10;this.ball.rotation.z-=match.ball.vx*dt/10;const p=match.primary(),pos=worldPosition(pose?.players[p.id]||p),dir=match.direction(p.team);let target,cam;
 this.time+=dt;const total=match.score[0]+match.score[1];if(total>this.lastScore)this.goalTime=2.5;this.lastScore=total;this.goalTime=Math.max(0,this.goalTime-dt);
 if(match.phase==='ready'&&!this.reducedMotion){const angle=Math.sin(this.time*.08)*.18+this.orbit;target=new T.Vector3(0,.65,0);cam=new T.Vector3(Math.sin(angle)*23,15*this.zoom,21*Math.cos(angle)*this.zoom);}
 else if(this.mode==='wide'){
  target=new T.Vector3(T.MathUtils.clamp(bp.x*.12,-3,3),.7,T.MathUtils.clamp(bp.z*.12,-2,2));cam=fitPitch(this.camera,target,new T.Vector3(Math.sin(this.orbit)*22,28,36*Math.cos(this.orbit)),this.zoom);
 }else if(this.mode==='broadcast'){
  const carrier=match.players[match.ball.owner],motion=carrier||match.ball,velocity=new T.Vector3((motion.vx||0)/20,0,(motion.vy||0)/20),lead=velocity.multiplyScalar(.15);lead.x=T.MathUtils.clamp(lead.x,-2.5,2.5);lead.z=T.MathUtils.clamp(lead.z,-1.8,1.8);
  target=bp.clone().add(lead);target.x=T.MathUtils.clamp(target.x,-24,24);target.z=T.MathUtils.clamp(target.z,-14,14);target.y=Math.max(.65,bp.y*.5);
  const portrait=this.camera.aspect<1?1.18:1,angle=this.orbit*.65;cam=target.clone().add(new T.Vector3(Math.sin(angle)*20,14.5*this.zoom*portrait,20.5*Math.cos(angle)*this.zoom*portrait));
 }else if(this.mode==='orbit'){
  target=pos.clone();target.y=1;const angle=this.orbit+(this.reducedMotion?0:this.time*.12);cam=target.clone().add(new T.Vector3(Math.sin(angle)*15*this.zoom,9*this.zoom,Math.cos(angle)*15*this.zoom));
 }else{
  target=this.mode==='ball'?bp.clone():pos.clone().lerp(bp,.23);target.y=this.mode==='ball'?Math.max(.85,bp.y):.85;const distance=(this.mode==='player'?7.5:17)*this.zoom;const angle=(dir>0?-Math.PI/2:Math.PI/2)+this.orbit;cam=pos.clone().add(new T.Vector3(Math.sin(angle)*distance,(this.mode==='player'?3.4:11)*this.zoom,Math.cos(angle)*distance));if(this.mode==='ball')cam=target.clone().add(new T.Vector3(Math.sin(angle)*distance,11*this.zoom,Math.cos(angle)*distance));target.x+=dir*3;
 }
 const desiredFov=this.mode==='broadcast'?46:this.goalTime>0&&!this.reducedMotion?43:this.mode==='player'?55:48;this.camera.fov=T.MathUtils.lerp(this.camera.fov,desiredFov,1-Math.exp(-dt*3));this.camera.updateProjectionMatrix();
 const blend=snap?1:1-Math.exp(-dt*(this.reducedMotion?12:this.mode==='broadcast'?7:4));this.look.lerp(target,blend);this.camera.position.lerp(cam,blend);this.camera.lookAt(this.look);if(this.scene.fog){this.scene.fog.near=Math.max(75,this.camera.position.length()+22);this.scene.fog.far=this.scene.fog.near+100;}if(this.time-(this.crowdAt||0)>.12&&!this.reducedMotion&&this.quality!=='low'&&!this.crowdReduced){animateCrowd(this.crowd,this.time,this.goalTime>0?1:0);this.crowdAt=this.time;}this.renderer.render(this.scene,this.camera);}

 setQuality(quality){this.quality=quality;if(quality==='high')this.crowdReduced=false;const low=quality==='low',ratio=quality==='auto'?this.autoScale:low?.85:1.6;this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,ratio));this.renderer.shadowMap.enabled=quality==='high';this.resize();}
 adapt(seconds){if(this.quality!=='auto'||!Number.isFinite(seconds)||seconds<=0)return;seconds=Math.min(seconds,.1);this.slowTime=seconds>.027?this.slowTime+seconds:Math.max(0,this.slowTime-seconds*.4);if(this.slowTime>1.5){this.crowdReduced=true;this.autoScale=Math.max(.75,this.autoScale-.125);this.slowTime=0;this.setQuality('auto');}}


 dispose(){this.characterSlot?.dispose();this.scene.traverse(o=>{o.geometry?.dispose();if(o.material){const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials){m.map?.dispose();m.dispose();}}});this.renderer.dispose();}
}

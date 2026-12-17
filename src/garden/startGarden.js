/*
 * Night garden engine. startGarden(host, options) draws the 3D garden inside `host` and returns
 * the controls the React component uses. All text, buttons and cards live in Garden.jsx;
 * this file only knows about the scene, walking, sound, the notes along the path and the stars.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { createHouse, HX, REST_X } from './house';
import { createDeck, nearDeck, WALK, FACING, CX, CZ } from './fireworks';

/**
 * options:
 *   name, noteCount     who the walk is for, and how many notes hang along the path
 *   stick, knob         elements used as the on-screen joystick
 *   house               what stands in the surprise house: {on, style, banner, gifts, centre, wishes, tune, frames:[{art,img}]}
 *   show                the fireworks: {on, words}; the name is added by itself
 *   on                  callbacks: onNote(i,found), onNoteClose(), onLetter(), onStroll(bool), onMuted(bool), onTouch(),
 *                       onHouse('near'|'surprise'|'leave'), onFocus(item|null), onItem(item), onItemClose(), onLeft(number still unopened),
 *                       onTour({index,place,total}|null), onShow('near'|'leave'|'start'|'end')
 *   adaptive            lower the resolution on slow devices (default true)
 * Returns null when the browser cannot start 3D graphics.
 */
export function startGarden(host, options) {
var opt=Object.assign({name:'',noteCount:0,adaptive:true,house:{on:false},show:{on:false},on:{}},options);
function call(name){var f=opt.on[name];if(f)f.apply(null,Array.prototype.slice.call(arguments,1))}

var cv=document.createElement('canvas');
cv.className='gd-world';
cv.setAttribute('aria-label','A garden at night with a lantern-lit stone path, seen from eye height');
var renderer;
try{ renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true}); }catch(e){ return null; }
host.appendChild(cv);

/* listeners are tracked so closing the garden removes every one of them */
var offs=[], disposed=false, rafId=0;
function listen(target,type,fn,o){target.addEventListener(type,fn,o);offs.push(function(){target.removeEventListener(type,fn,o)})}

var DPR=Math.min(window.devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.5:2);
renderer.setPixelRatio(DPR);
/* a tall phone screen needs a wider lens to see the garden */
function baseFov(){return innerWidth<innerHeight*.8?78:66}

/* ---------- helpers ---------- */
var LOW=matchMedia('(pointer:coarse)').matches, AUR=LOW?18:30;
function ss(a,b,x){var t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var rnd=rng(1204);
function mat(color,extra){var o={color:color,roughness:.95,metalness:0};if(extra)for(var k in extra)o[k]=extra[k];return new THREE.MeshStandardMaterial(o)}
function vmat(extra){var o={vertexColors:true};if(extra)for(var k in extra)o[k]=extra[k];return mat(0xffffff,o)}
function glow(color,extra){var o={color:color};if(extra)for(var k in extra)o[k]=extra[k];return new THREE.MeshBasicMaterial(o)}
function col(h){return new THREE.Color(h)}
function rgb(r,g,b){return new THREE.Color(r,g,b)}
function v2(x,y){return new THREE.Vector2(x,y)}
var scene=new THREE.Scene(), D=new THREE.Object3D(), CC=new THREE.Color(), WHITE=new THREE.Color(1,1,1), UP=new THREE.Vector3(0,1,0);
function add(geo,m,x,y,z){var o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);scene.add(o);return o}
function M(x,y,z,rx,ry,rz,sx,sy,sz){D.position.set(x||0,y||0,z||0);D.rotation.set(rx||0,ry||0,rz||0);
  var u=sx==null?1:sx;D.scale.set(u,sy==null?u:sy,sz==null?u:sz);D.updateMatrix();return D.matrix.clone()}
/* merge [geometry, matrix, colour] items into one vertex-coloured geometry; shade>0 darkens downward faces for unlit materials */
function merge(list,shade){
  var n=0,gs=list.map(function(it){var g=it[0].index?it[0].toNonIndexed():it[0].clone();if(!g.attributes.normal)g.computeVertexNormals();if(it[1])g.applyMatrix4(it[1]);n+=g.attributes.position.count;return g});
  var pos=new Float32Array(n*3),nor=new Float32Array(n*3),cl=new Float32Array(n*3),o=0;
  gs.forEach(function(g,k){var p=g.attributes.position.array,q=g.attributes.normal.array,c=list[k][2]||WHITE,vc=g.attributes.color?g.attributes.color.array:null;
    for(var i=0;i<p.length;i+=3){pos[o]=p[i];pos[o+1]=p[i+1];pos[o+2]=p[i+2];nor[o]=q[i];nor[o+1]=q[i+1];nor[o+2]=q[i+2];
      var s=shade?(1-shade)+shade*(.5+.5*q[i+1]):1;if(vc){cl[o]=c.r*s*vc[i];cl[o+1]=c.g*s*vc[i+1];cl[o+2]=c.b*s*vc[i+2]}else{cl[o]=c.r*s;cl[o+1]=c.g*s;cl[o+2]=c.b*s}o+=3}});
  var out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('color',new THREE.BufferAttribute(cl,3));return out}
function nz(x,y,z){return Math.sin(x*1.7+y*2.3+z*1.1)*Math.sin(x*.9-z*2.1+y*.7)+.5*Math.sin(x*3.1+z*2.7-y*1.9)}
/* an organic lump: a sphere pushed in and out by noise, with smooth normals */
function blob(r,detail,amp,freq,seed){var g=new THREE.IcosahedronGeometry(r,detail),p=g.attributes.position,n=g.attributes.normal;
  for(var i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.sqrt(x*x+y*y+z*z),k=1+amp*nz(x/r*freq+seed,y/r*freq,z/r*freq-seed);
    p.setXYZ(i,x*k,y*k,z*k);n.setXYZ(i,x/l,y/l,z/l)}return g}
/* a clump of foliage: finer lump, lighter on top, darker underneath, mottled */
function foliage(r,detail,seed){var g=new THREE.IcosahedronGeometry(r,detail),p=g.attributes.position,n=g.attributes.normal,cl=new Float32Array(p.count*3);
  for(var i=0;i<p.count;i++){var x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r,a=nz(x*1.5+seed,y*1.5,z*1.5-seed),b=nz(x*5+seed*2,y*5-seed,z*5),k=1+.2*a+.07*b;
    p.setXYZ(i,x*k*r,y*k*r,z*k*r);n.setXYZ(i,x,y,z);var s=.5+.5*Math.max(-.4,y)+.16*b+.1*nz(x*11,y*11+seed,z*11);cl[i*3]=cl[i*3+1]=cl[i*3+2]=Math.max(.25,s)}
  g.setAttribute('color',new THREE.BufferAttribute(cl,3));return g}
function sprinkle(list,cx,cy,cz,rad,n,size,c,r){for(var j=0;j<n;j++){var th=r()*6.28,ph=Math.acos(r()*1.6-.6),d=rad*(.92+r()*.2);
  list.push([petal(size*(.7+r()*.6),size*.45,size*.08),M(cx+Math.sin(ph)*Math.cos(th)*d,cy+Math.cos(ph)*d*.82,cz+Math.sin(ph)*Math.sin(th)*d,(r()-.5)*1.6,r()*6.28,(r()-.5)*1.6),rgb(c.r*(1+r()*.5),c.g*(1+r()*.5),c.b*(1+r()*.4))])}}
/* a petal or leaf lying along +x */
function petal(len,wid,cup){var g=new THREE.BufferGeometry(),h=wid/2,m=len*.45,c=cup||0;
  g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, m,c,h, m,c,-h,  m,c,h, len,c*.3,0, m,c,-h],3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3));return g}
/* a tapered limb from a to b */
var Q=new THREE.Quaternion(), V1=new THREE.Vector3(), ONE=new THREE.Vector3(1,1,1);
function seg(a,b,r0,r1,c,sides){var d=V1.copy(b).sub(a),len=d.length();var g=new THREE.CylinderGeometry(r1,r0,len,sides||6);g.translate(0,len/2,0);
  Q.setFromUnitVectors(UP,d.normalize());return [g,new THREE.Matrix4().compose(a,Q,ONE),c]}
function vec(x,y,z){return new THREE.Vector3(x,y,z)}
function inst(geo,m,n){var o=new THREE.InstancedMesh(geo,m,n);o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);o.count=0;o.frustumCulled=false;scene.add(o);return o}
var underHouse=[], NOTHING=new THREE.Matrix4().makeScale(0,0,0);
function inClear(x,z,m){var az=Math.abs(z);return (x>HX-3.8-m&&x<HX+6.2+m&&az<4.9+m)||(x>HX&&x<-32.4&&az<1.2+m*.5)}
function place1or2(x,z,m){return inClear(x,z,m)?1:nearDeck(x,z,m)?2:0}
function clearing(o,x,z){var w=place1or2(x,z,o.userData.wide||.25);if(w)underHouse.push({o:o,i:o.count,m:D.matrix.clone(),w:w})}
function setClearing(w,on){underHouse.forEach(function(p){if(p.w!==w)return;p.o.setMatrixAt(p.i,on?NOTHING:p.m);p.o.instanceMatrix.needsUpdate=true})}
function put(o,x,y,z,ry,sx_,sy_,sz_,color){D.position.set(x,y,z);D.rotation.set(0,ry||0,0);D.scale.set(sx_||1,sy_||sx_||1,sz_||sx_||1);D.updateMatrix();clearing(o,x,z);
  o.setMatrixAt(o.count,D.matrix);if(color)o.setColorAt(o.count,color);o.count++}
function putR(o,x,y,z,rx,ry,rz,s,color){D.position.set(x,y,z);D.rotation.set(rx,ry,rz);D.scale.set(s,s,s);D.updateMatrix();clearing(o,x,z);
  o.setMatrixAt(o.count,D.matrix);if(color)o.setColorAt(o.count,color);o.count++}
var uT={value:0}, uP={value:new THREE.Vector3(999,0,999)}, uC={value:new THREE.Vector3(999,0,999)};
/* sway instanced plants from the root, lean them away from the walker, and (react) open and brighten flower heads nearby */
function windy(m,amt,push,react){m.onBeforeCompile=function(sh){sh.uniforms.uT=uT;sh.uniforms.uP=uP;sh.uniforms.uC=uC;sh.uniforms.uAmt={value:amt};sh.uniforms.uPush={value:push};sh.uniforms.uReact={value:react||0};
  sh.vertexShader='uniform float uT;\nuniform float uAmt;\nuniform float uPush;\nuniform float uReact;\nuniform vec3 uP;\nuniform vec3 uC;\nfloat gNear=0.;\n'+sh.vertexShader
  .replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING\ngNear=1.-smoothstep(2.,7.5,distance(vec2(instanceMatrix[3].x,instanceMatrix[3].z),uC.xz));\n#ifdef USE_COLOR\nvColor*=1.+uReact*gNear*.6;\n#endif\n#endif')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.xz*=mix(1.,mix(.45,1.,gNear),uReact);float wp=instanceMatrix[3].x*.6+instanceMatrix[3].z*.7;float ww=(sin(uT*1.3+wp)*.06+sin(uT*2.9+wp*1.7)*.025)*uAmt*position.y*position.y;transformed.x+=ww;transformed.z+=ww*.6;vec2 dp=vec2(instanceMatrix[3].x,instanceMatrix[3].z)-uP.xz;float dd=length(dp)+.0001;float pk=(1.-smoothstep(.2,1.1,dd))*uPush*position.y;vec3 ld=vec3(dp.x/dd,0.,dp.y/dd)*mat3(instanceMatrix[0].xyz,instanceMatrix[1].xyz,instanceMatrix[2].xyz);transformed.xz+=ld.xz*pk;transformed.y-=pk*.45;\n#endif')};return m}
/* surface detail for trees, drawn in the shader in world space: furrowed, lichen-patched bark and mottled, leafy canopies */
var N3='float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
function surf(m,code){m.onBeforeCompile=function(sh){
  sh.vertexShader='varying vec3 vTW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvTW=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\nvTW=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif');
  sh.fragmentShader='varying vec3 vTW;\n'+N3+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code)};
  m.customProgramCacheKey=function(){return code};return m}
function barkTex(m){return surf(m,'vec3 bq=vTW*vec3(11.,1.5,11.);float bb=n3(bq)*.6+n3(bq*2.4)*.4;diffuseColor.rgb*=.45+.85*smoothstep(.3,.62,bb);float li=smoothstep(.6,.8,n3(vTW*1.4+3.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,1.3,.95)+vec3(.012,.035,.022),li*.55);')}
function leafTex(m){return surf(m,'float l1=n3(vTW*6.),l2=n3(vTW*17.),l3=n3(vTW*41.);float lf=l1*.4+l2*.35+l3*.25;diffuseColor.rgb*=.7+1.25*lf;diffuseColor.rgb+=vec3(.02,.055,.03)*smoothstep(.62,.85,l2*.6+l3*.4);')}
var haloTex=(function(){var c=document.createElement('canvas');c.width=c.height=128;var g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.4)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
function halo(color,size,op,x,y,z,nofog){var s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:color,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op,fog:!nofog}));
  s.scale.set(size,size,1);s.position.set(x,y,z);scene.add(s);return s}

/* ---------- the path ---------- */
var radii=[36,31,40,33,42,31,39,34,41,32], cps=[];
for(var i=0;i<10;i++){var a=i/10*Math.PI*2;cps.push(new THREE.Vector3(Math.cos(a)*radii[i],0,Math.sin(a)*radii[i]))}
var curve=new THREE.CatmullRomCurve3(cps,true,'catmullrom',.5); curve.arcLengthDivisions=800;
var LEN=curve.getLength(), NS=640, sx=new Float32Array(NS), sz=new Float32Array(NS), stx=new Float32Array(NS), stz=new Float32Array(NS);
for(i=0;i<NS;i++){var p=curve.getPointAt(i/NS),t=curve.getTangentAt(i/NS);sx[i]=p.x;sz[i]=p.z;stx[i]=t.x;stz[i]=t.z}
function at(u){u=((u%1)+1)%1;var k=Math.floor(u*NS)%NS;return {x:sx[k],z:sz[k],tx:stx[k],tz:stz[k],nx:-stz[k],nz:stx[k]}}
var BX0=3.3,BX1=14.7,SPUR1=36, house=null, stage=null;
function distPath(x,z){var best=1e9,bi=0;for(var k=0;k<NS;k+=2){var dx=x-sx[k],dz=z-sz[k],d=dx*dx+dz*dz;if(d<best){best=d;bi=k}}
  best=Math.sqrt(best); if(x>BX1&&x<SPUR1+1)best=Math.min(best,Math.abs(z)); return {d:best,i:bi}}
var A0=.30,A1=.39;
/* the point on the path in front of the house */
var HU=(function(){var b=0,d=1e9;for(var k=0;k<NS;k++)if(sx[k]<0&&Math.abs(sz[k])<d){d=Math.abs(sz[k]);b=k}return b/NS})();
function inArch(u){return u>A0-.012&&u<A1+.012}

/* ---------- ground shape ---------- */
var WATER=-.3;
function height(x,z){var r=Math.sqrt(x*x+z*z);return -1.3*ss(14,11,r)+1.5*ss(5.6,3.4,r)}
function deck(x){return .12+Math.sin(Math.PI*(x-BX0)/(BX1-BX0))}
function onBridge(x,z){return x>BX0&&x<BX1&&Math.abs(z)<.95}
function groundY(x,z){var f=house?house.floor(x,z):null;if(f!==null)return f;f=stage?stage.floor(x,z):null;if(f!==null)return f;var h=height(x,z);return onBridge(x,z)?Math.max(h,deck(x)):h}

/* ---------- where things stand ---------- */
var hideInMirror=[], circles=[], PR=.3, BENCH=[28,3.3];
function circle(x,z,r,plant){circles.push([x,z,r,plant?place1or2(x,z,plant):0])}
var spots=[];
(function(){
  for(var n=0;n<1400&&spots.length<64;n++){
    var a=rnd()*6.28,r=17+rnd()*35,x=Math.cos(a)*r,z=Math.sin(a)*r,q=distPath(x,z);
    if(q.d<3.6||(inArch(q.i/NS)&&q.d<4.8)||Math.hypot(x-BENCH[0],z-BENCH[1])<4)continue;
    var ok=true; for(var i=0;i<spots.length&&ok;i++)if(Math.hypot(x-spots[i][0],z-spots[i][1])<4.8)ok=false;
    if(ok)spots.push([x,z,.8+rnd()*.7,rnd()*6.28,spots.length%4===3?1:0]);
  }
})();
var lamps=[], lights=[];
(function(){
  var n=Math.floor(LEN/9.5);
  for(var i=0;i<n;i++){var u=(i+.5)/n;if(inArch(u))continue;var q=at(u),side=i%2?1:-1,x=q.x+q.nx*1.9*side,z=q.z+q.nz*1.9*side;
    if(Math.abs(z)<1.6&&x>14&&x<SPUR1+1){x=q.x-q.nx*1.9*side;z=q.z-q.nz*1.9*side}
    if(Math.abs(z)<1.6&&x<-31.2&&x>HX){x=q.x-q.nx*1.9*side;z=q.z-q.nz*1.9*side}
    lamps.push([x,z])}
  lamps.push([15.6,1.75],[15.6,-1.75],[25,-1.9],[2.6,1.8]);
  lamps.forEach(function(l){lights.push({x:l[0],z:l[1],r:4.4,c:[1,.6,.28],i:.25})});
  for(var u2=A0;u2<=A1;u2+=2.4/LEN){var q2=at(u2);lights.push({x:q2.x,z:q2.z,r:3.4,c:[.55,.4,1],i:.28})}
  lights.push({x:0,z:0,r:7,c:[1,.5,.75],i:.5});
})();
function bake(x,z,out,k){
  for(var i=0;i<lights.length;i++){var l=lights[i],dx=x-l.x,dz=z-l.z,d2=dx*dx+dz*dz,r2=l.r*l.r;if(d2>r2*6)continue;
    var w=l.i*k*Math.exp(-d2/r2);out[0]+=l.c[0]*w;out[1]+=l.c[1]*w;out[2]+=l.c[2]*w}
}
var moonDir=new THREE.Vector3(-.5,.5,-.6).normalize();
function treeShade(x,z){var f=1;for(var s=0;s<spots.length;s++){var sp=spots[s],hh=(sp[4]?3:3.6)*sp[2],dx=x-(sp[0]-moonDir.x/moonDir.y*hh),dz=z-(sp[1]-moonDir.z/moonDir.y*hh),rr=(sp[4]?1.4:2.6)*sp[2];
  f*=1-.5*Math.exp(-(dx*dx+dz*dz)/(rr*rr))}return f}
var TC=[0,0,0];
function lit(r,g,b,x,z,k,cap){TC[0]=r;TC[1]=g;TC[2]=b;bake(x,z,TC,k);var c=cap||.7;return CC.setRGB(Math.min(c,TC[0]),Math.min(c,TC[1]),Math.min(c,TC[2]))}

/* ---------- sky ---------- */
scene.fog=new THREE.FogExp2(0x0a1028,.017);
var camera=new THREE.PerspectiveCamera(66,1,.08,1200); camera.rotation.order='YXZ';
var hemi=new THREE.HemisphereLight(0x7488d8,0x121a26,.95); scene.add(hemi);
var moonL=new THREE.DirectionalLight(0xa9c0ff,.85); moonL.position.copy(moonDir).multiplyScalar(100); scene.add(moonL);
var sky=new THREE.Mesh(new THREE.SphereGeometry(900,48,28),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color(0x02030c)},hor:{value:new THREE.Color(0x18274f)},uT:{value:20}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top;uniform vec3 hor;uniform float uT;varying vec3 vD;'+
    /* aurora as hanging curtains: thin sheets that follow a wandering line high above, bright along the lower hem, fading upward, with vertical rays */
    'float sheet(vec2 p,float off,float ph,float fh){float line=off+1.2*sin(p.x*.33+uT*.03+ph)+.45*sin(p.x*.95-uT*.05+ph*2.)+.15*sin(p.x*2.7+uT*.08);'+
    'float dist=p.y-line;float s=exp(-dist*dist*9.);float ray=.25+.75*pow(.5+.5*sin(p.x*6.5+sin(p.x*2.1+ph)*3.+uT*.22),2.);ray*=.65+.35*sin(p.x*21.+uT*.37+ph);'+
    'float hem=smoothstep(0.,.07,fh)*exp(-fh*(2.6+1.5*sin(p.x*1.7+ph)));return s*ray*hem;}'+
    'void main(){vec3 d=normalize(vD);float t=pow(max(d.y,0.0),0.5);vec3 c=mix(hor,top,t);'+
    'if(d.y>.03){vec3 acc=vec3(0.);float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec2 q=d.xz/d.y;vec2 q2=vec2(q.x*.45-q.y*.89,q.x*.89+q.y*.45);'+
    'for(int i=0;i<'+AUR+';i++){float fh=(float(i)+jit)/'+AUR+'.;float h=1.+fh*1.7;vec3 tint=mix(vec3(.1,1.,.5),vec3(.55,.25,1.),pow(fh,.75));tint=mix(tint,vec3(1.,.3,.6),smoothstep(.75,1.,fh)*.5);'+
    'vec2 p=q*h;float fall=exp(-length(p)*.085);acc+=tint*sheet(p,1.7,0.,fh)*fall;acc+=tint*sheet(p,3.4,2.3,fh)*fall*.85;vec2 p2=q2*h;acc+=tint*sheet(p2,2.4,4.1,fh)*exp(-length(p2)*.085)*.8;}'+
    'c+=acc*(6./'+AUR+'.)*smoothstep(.03,.14,d.y);}'+
    'gl_FragColor=vec4(c,1.0);}'}));
scene.add(sky);
var stars=new THREE.Group(); scene.add(stars);
[[1500,1.3,.85],[130,2.6,1]].forEach(function(s){var g=new THREE.BufferGeometry(),sp=[];
  for(var i=0;i<s[0];i++){var u=rnd()*Math.PI*2,v=Math.acos(rnd()*.96+.03);sp.push(800*Math.sin(v)*Math.cos(u),800*Math.cos(v),800*Math.sin(v)*Math.sin(u))}
  g.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  stars.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xdfe6ff,size:s[1],sizeAttenuation:false,transparent:true,opacity:s[2],fog:false,depthWrite:false})))});
var moonTex=(function(){var c=document.createElement('canvas');c.width=256;c.height=128;var g=c.getContext('2d');g.fillStyle='#f3f5ff';g.fillRect(0,0,256,128);
  for(var i=0;i<60;i++){var r=4+rnd()*16;g.fillStyle='rgba(150,160,195,'+(.08+rnd()*.16)+')';g.beginPath();g.arc(rnd()*256,rnd()*128,r,0,6.28);g.fill()}return new THREE.CanvasTexture(c)})();
var moon=new THREE.Mesh(new THREE.SphereGeometry(20,32,20),new THREE.MeshBasicMaterial({map:moonTex,fog:false,transparent:true,depthWrite:false})); scene.add(moon);
var moonHalo=halo(0x9fb4ff,230,.45,0,0,0,true);

/* ---------- ground ---------- */
var groundGeo;
(function(){
  var c2=document.createElement('canvas');c2.width=c2.height=256;var g2=c2.getContext('2d'),im=g2.createImageData(256,256);
  for(var k=0;k<256*256;k++){var v=170+Math.floor(rnd()*85);im.data[k*4]=v;im.data[k*4+1]=v;im.data[k*4+2]=v;im.data[k*4+3]=255}
  g2.putImageData(im,0,0);var tex=new THREE.CanvasTexture(c2);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(70,70);
  var g=new THREE.PlaneGeometry(136,136,230,230); g.rotateX(-Math.PI/2);
  var p=g.attributes.position, cl=new Float32Array(p.count*3), c=[0,0,0];
  for(var i=0;i<p.count;i++){
    var x=p.getX(i),z=p.getZ(i),r=Math.sqrt(x*x+z*z),h=height(x,z); p.setY(i,h);
    var n=.5+.5*Math.sin(x*.35)*Math.cos(z*.31)+.15*Math.sin(x*1.3+z*.9);
    c[0]=.04+.02*n;c[1]=.1+.05*n;c[2]=.085+.025*n;
    var d=99; if((r>23&&r<50)||(Math.abs(z)<3&&x>13))d=distPath(x,z).d;
    var w=ss(1.9,1.0,d); c[0]+=(.15-c[0])*w;c[1]+=(.15-c[1])*w;c[2]+=(.19-c[2])*w;
    if(h<-.15){var wd=ss(-.15,-.6,h);c[0]+=(.03-c[0])*wd;c[1]+=(.05-c[1])*wd;c[2]+=(.09-c[2])*wd}
    var f=1-.6*ss(50,60,r);
    if(r<56)f*=.55+.45*treeShade(x,z);
    c[0]*=f;c[1]*=f;c[2]*=f;
    bake(x,z,c,.55+.45*w);
    cl[i*3]=Math.min(.55,c[0]);cl[i*3+1]=Math.min(.38,c[1]);cl[i*3+2]=Math.min(.34,c[2]);
  }
  g.setAttribute('color',new THREE.BufferAttribute(cl,3));
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,map:tex}))); groundGeo=g;
})();

/* ---------- pond surface: a mirror with ripples ---------- */
var water=null;
(function(){
  var g=new THREE.CircleGeometry(14.6,72), rs=[];for(var i=0;i<8;i++)rs.push(new THREE.Vector3(0,0,-100));
  if(!LOW){try{
    water=new Reflector(g,{color:0x0a1830,textureWidth:1024,textureHeight:1024,clipBias:.003,shader:{
      uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},uT:{value:0},uR:{value:rs}},
      vertexShader:'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.0);vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'uniform vec3 color;uniform sampler2D tDiffuse;uniform float uT;uniform vec3 uR[8];varying vec4 vUv;varying vec3 vW;void main(){'+
        'vec2 n=.010*vec2(sin(vW.x*3.1+uT*1.1)+sin(vW.z*2.3-uT*.8+vW.x*.7),cos(vW.z*2.9+uT*.9)+sin(vW.x*1.7+uT*.6-vW.z*.5));float gl=0.;'+
        'for(int i=0;i<8;i++){vec2 d=vW.xz-uR[i].xy;float r=length(d)+.0001;float age=uT-uR[i].z;float ring=r-age*1.25;'+
        'float a=exp(-ring*ring*7.)*exp(-age*.8)*step(0.,age)*smoothstep(0.,.25,age)/(1.+r*.15);float w=sin(ring*13.)*a;n+=d/r*w*.06;gl+=max(w,0.)*.5;}'+
        'vec4 uv=vUv;uv.xy+=n*uv.w;vec3 refl=texture2DProj(tDiffuse,uv).rgb;vec3 V=normalize(cameraPosition-vW);float fr=.22+.74*pow(1.-max(V.y,0.),2.5);'+
        'gl_FragColor=vec4(mix(color,refl,fr)+gl*vec3(.3,.36,.5),.5+.5*fr);}'}});
    water.material.transparent=true;
    var orig=water.onBeforeRender;
    water.onBeforeRender=function(r,s,c){for(var i=0;i<hideInMirror.length;i++)hideInMirror[i].visible=false;orig.call(this,r,s,c);for(i=0;i<hideInMirror.length;i++)hideInMirror[i].visible=true};
  }catch(e){water=null}}
  var w=water||new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x0c1c38,roughness:.1,metalness:.6,transparent:true,opacity:.74}));
  w.rotation.x=-Math.PI/2; w.position.y=WATER; if(!water)w.receiveShadow=true; scene.add(w);
})();

/* ---------- grass ---------- */
(function(){
  var pos=[],cl=[],r=rng(7);
  for(var b=0;b<6;b++){var a=r()*6.28,h=.2+r()*.24,w=.02+r()*.012,lean=.05+r()*.15,ox=(r()-.5)*.18,oz=(r()-.5)*.18,dx=Math.cos(a),dz=Math.sin(a),px=-dz*w,pz=dx*w;
    var B1=[ox-px,0,oz-pz],B2=[ox+px,0,oz+pz],M1=[ox-px*.7+dx*lean*.35,h*.55,oz-pz*.7+dz*lean*.35],M2=[ox+px*.7+dx*lean*.35,h*.55,oz+pz*.7+dz*lean*.35],T=[ox+dx*lean,h,oz+dz*lean];
    [[B1,.3],[B2,.3],[M1,.7],[B2,.3],[M2,.7],[M1,.7],[M1,.7],[M2,.7],[T,1]].forEach(function(v){pos.push(v[0][0],v[0][1],v[0][2]);cl.push(v[1],v[1],v[1])})}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));
  var N=LOW?13000:32000, m=inst(g,windy(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),5,.75),N); hideInMirror.push(m);
  for(var n=0;n<N*8&&m.count<N;n++){
    var a2=rnd()*6.28,rr=Math.sqrt(rnd())*54,x=Math.cos(a2)*rr,z=Math.sin(a2)*rr;
    if(rr<14.3&&rr>4.1)continue;
    var d=distPath(x,z).d; if(d<1.15)continue;
    if(rnd()>Math.max(.1,Math.exp(-(d-1.15)/8)))continue;
    var v=(.65+rnd()*.6)*treeShade(x,z); lit(.09*v,.27*v,.15*v,x,z,.8,.6);
    put(m,x,height(x,z)-.01,z,rnd()*6.28,.8+rnd()*.9,.8+rnd()*1.1,.8+rnd()*.9,CC);
  }
})();

/* ---------- stepping stones and pebbles ---------- */
var stoneList=[];
(function(){
  var gs=[0,1,2].map(function(k){var g=blob(.5,2,.16,1.4,k*3.7+1);g.scale(1,.16,1);var c=g.attributes.position.count,cl=new Float32Array(c*3),n=g.attributes.normal;
    for(var i=0;i<c;i++){var s=.45+.55*Math.max(0,n.getY(i))+.08*nz(g.attributes.position.getX(i)*9,k,g.attributes.position.getZ(i)*9);cl[i*3]=cl[i*3+1]=cl[i*3+2]=s}
    g.setAttribute('color',new THREE.BufferAttribute(cl,3));return g});
  var st=gs.map(function(g){return inst(g,new THREE.MeshBasicMaterial({vertexColors:true}),160)});
  function stone(x,z,ry){var v=.85+rnd()*.35;lit(.26*v,.26*v,.33*v,x,z,.7,.5);var sm_=st[Math.floor(rnd()*3)];stoneList.push({m:sm_,i:sm_.count,r:CC.r,g:CC.g,b:CC.b,x:x,z:z,l:0});put(sm_,x,height(x,z)+.03,z,ry,.8+rnd()*.35,1,.62+rnd()*.3,CC)}
  var m=Math.floor(LEN/.95);
  for(var i=0;i<m;i++){var q=at(i/m),o=(rnd()-.5)*.5;stone(q.x+q.nx*o,q.z+q.nz*o,Math.atan2(q.tx,q.tz)+Math.PI/2+(rnd()-.5)*.5)}
  for(var x=SPUR1-1;x>BX1+.3;x-=.95)stone(x,(rnd()-.5)*.4,(rnd()-.5)*.5);
  for(x=BX0-.4;x>1.6;x-=.9)stone(x,(rnd()-.5)*.3,(rnd()-.5)*.5);
  var pb=inst(blob(1,1,.2,1.5,5),new THREE.MeshBasicMaterial({vertexColors:false}),2200); hideInMirror.push(pb);
  for(i=0;i<2200;i++){var u=rnd(),q2=at(u),o2=(rnd()<.5?-1:1)*(.15+rnd()*1.55),x2=q2.x+q2.nx*o2,z2=q2.z+q2.nz*o2,s=.025+rnd()*rnd()*.09,v2_=.5+rnd()*.5;
    lit(.2*v2_,.2*v2_,.25*v2_,x2,z2,.6,.45);put(pb,x2,s*.3,z2,rnd()*6,s,s*.6,s,CC)}
})();

/* ---------- stone lanterns ---------- */
var lampGlow, lampHalo=[], lampDecal=[], lampLvl=[], lampOn=[];
(function(){
  var L=[],st=col(0x77778a),dk=col(0x5e5e70),mo=col(0x56705e);
  L.push([new THREE.LatheGeometry([v2(0,0),v2(.36,0),v2(.36,.07),v2(.29,.11),v2(.29,.17),v2(.17,.22),v2(.12,.27),v2(.115,.84),v2(.16,.9),v2(.31,.95),v2(.33,1.01),v2(.31,1.05),v2(0,1.05)],6),null,st]);
  L.push([new THREE.TorusGeometry(.135,.02,5,12),M(0,.55,0,Math.PI/2),dk]);
  for(var i=0;i<6;i++){var a=i/6*6.283;L.push([new THREE.BoxGeometry(.04,.36,.04),M(Math.sin(a)*.215,1.23,Math.cos(a)*.215,0,a),dk]);
    var b=a+.5236;L.push([new THREE.BoxGeometry(.2,.015,.012),M(Math.sin(b)*.19,1.23,Math.cos(b)*.19,0,b),dk]);
    L.push([new THREE.BoxGeometry(.012,.34,.012),M(Math.sin(b)*.19,1.23,Math.cos(b)*.19,0,b),dk])}
  L.push([new THREE.CylinderGeometry(.3,.27,.045,6),M(0,1.43,0),st]);
  L.push([new THREE.LatheGeometry([v2(0,1.45),v2(.5,1.47),v2(.53,1.5),v2(.5,1.53),v2(.34,1.55),v2(.19,1.63),v2(.08,1.76),v2(.055,1.82),v2(0,1.82)],6),null,dk]);
  for(i=0;i<6;i++){a=i/6*6.283;L.push([new THREE.SphereGeometry(.035,6,4),M(Math.sin(a)*.53,1.52,Math.cos(a)*.53),st])}
  L.push([new THREE.SphereGeometry(.075,10,8),M(0,1.88,0,0,0,0,1,1.2,1),st]);
  L.push([blob(.2,1,.3,1.5,2),M(.2,.08,.12,0,0,0,1,.35,1),mo]);
  var dg=new THREE.PlaneGeometry(11,11);dg.rotateX(-Math.PI/2);
  var n=lamps.length, body=inst(merge(L),vmat({side:THREE.DoubleSide}),n), lit_=inst(new THREE.CylinderGeometry(.2,.2,.34,6),glow(0xffc77a),n);
  lamps.forEach(function(l){var y=height(l[0],l[1]),ry=rnd()*6;
    put(body,l[0],y,l[1],ry);put(lit_,l[0],y+1.23,l[1],ry,1,0,0,CC.setScalar(.4));
    lampHalo.push(halo(0xffb060,1.9,.12,l[0],y+1.23,l[1])); lampLvl.push(.4); lampOn.push(false);
    var dc=add(dg,new THREE.MeshBasicMaterial({map:haloTex,color:0xff9a48,blending:THREE.AdditiveBlending,transparent:true,opacity:0,depthWrite:false}),l[0],y+.06,l[1]); lampDecal.push(dc);
    circle(l[0],l[1],.34)});
  lampGlow=lit_;
})();
var roam=[0,1,2,3].map(function(){var l=new THREE.PointLight(0xffb060,0,12,2);l.userData.k=-1;scene.add(l);return l});

/* ---------- bridge: weathered board deck, lacquered curved rails, timber frame, stone footings ---------- */
(function(){
  var SP=BX1-BX0, r2=rng(77), DK=[], R=[], U=[], S=[];
  function slope(x){return Math.atan(Math.PI/SP*Math.cos(Math.PI*(x-BX0)/SP))}
  function arc(yo,z){var pts=[];for(var k=0;k<=40;k++){var x=BX0+SP*k/40;pts.push(vec(x,deck(x)+yo,z))}return new THREE.CatmullRomCurve3(pts)}
  /* wood grain drawn in the shader so boards do not look like flat paint */
  function grain(m,axis){m.onBeforeCompile=function(sh){sh.uniforms.uAx={value:axis};
    sh.vertexShader='varying vec3 vBW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='varying vec3 vBW;\nuniform float uAx;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat ga=mix(vBW.x,vBW.z,uAx);float gb=mix(vBW.z,vBW.x,uAx);float bd=floor(ga*3.);float gr=sin((ga+vBW.y)*85.+sin(gb*2.3+bd*1.7)*3.5);float kn=smoothstep(.75,1.,sin(gb*1.3+bd*5.)*sin(ga*7.+bd));diffuseColor.rgb*=.84+.12*gr-.28*kn;')};return m}
  var wd=col(0x74584a), red=col(0x86281c), redD=col(0x651d15), br=col(0x33261f), gold=col(0xa07d3a), blk=col(0x1c181a), stn=col(0x4f5164), N=30, w=SP/N;
  for(var i=0;i<N;i++){var x=BX0+(i+.5)*w, v=.72+r2()*.45, wear=1+.12*Math.sin(Math.PI*(i+.5)/N);
    DK.push([new THREE.BoxGeometry(w*.86,.06,2.14+r2()*.08),M(x,deck(x)-.03+(r2()-.5)*.014,(r2()-.5)*.03,(r2()-.5)*.014,(r2()-.5)*.012,slope(x)),rgb(wd.r*v*wear,wd.g*v*wear,wd.b*v)]);
    if(i%5===2)U.push([new THREE.BoxGeometry(.1,.14,2.0),M(x,deck(x)-.15,0,0,0,slope(x)),br]);
    [-1,1].forEach(function(s){DK.push([new THREE.CylinderGeometry(.012,.012,.012,5),M(x,deck(x)+.002,s*.82),blk])});
  }
  [-1,1].forEach(function(s){
    R.push([new THREE.TubeGeometry(arc(.98,s*1.1),90,.055,10),null,red]);
    R.push([new THREE.TubeGeometry(arc(.56,s*1.1),90,.028,8),null,redD]);
    R.push([new THREE.TubeGeometry(arc(.15,s*1.1),90,.03,8),null,redD]);
    U.push([new THREE.TubeGeometry(arc(-.21,s*.82),70,.105,10),null,br]);
    for(var x=BX0+.19;x<BX1;x+=.38)R.push([new THREE.BoxGeometry(.03,.84,.03),M(x,deck(x)+.56,s*1.1,0,.785,0),redD]);
    for(var k=0;k<=6;k++){var px=BX0+SP*k/6, py=deck(px), end=k===0||k===6, sc=end?1:.78;
      R.push([new THREE.BoxGeometry(.13*sc+.02,1.55,.13*sc+.02),M(px,py+.4,s*1.1),red]);
      R.push([new THREE.BoxGeometry(.17*sc+.02,.035,.17*sc+.02),M(px,py+1.19,s*1.1),blk]);
      R.push([new THREE.BoxGeometry(.14*sc+.025,.05,.14*sc+.025),M(px,py+.93,s*1.1),blk]);
      R.push([new THREE.LatheGeometry([v2(0,0),v2(.07,0),v2(.088,.03),v2(.05,.075),v2(.082,.14),v2(.066,.21),v2(.02,.27),v2(0,.28)],12),M(px,py+1.205,s*1.1,0,0,0,sc),gold]);
    }
  });
  [.27,.73].forEach(function(t,q){var x=BX0+t*SP, y=deck(x);
    [-1,1].forEach(function(s){U.push([new THREE.CylinderGeometry(.1,.125,2.5,10),M(x,y-1.45,s*.82),br]);
      S.push([blob(.36,2,.22,1.4,q*3+s),M(x,WATER-.05,s*.82,0,q+s,0,1,.55,1),stn])});
    U.push(seg(vec(x,y-1.5,-.82),vec(x,y-.45,.82),.045,.045,br,6)); U.push(seg(vec(x,y-1.5,.82),vec(x,y-.45,-.82),.045,.045,br,6));
    U.push([new THREE.BoxGeometry(.14,.16,2.1),M(x,y-.36,0),br])});
  [[BX1+.32,1],[BX0-.32,-1]].forEach(function(e,q){var gy=height(e[0],0);
    S.push([new THREE.BoxGeometry(.75,.16,2.5),M(e[0],gy+.03,0,0,0,e[1]*-.04),stn]);
    [-1,1].forEach(function(s){S.push([blob(.5,2,.22,1.3,q*7+s+2),M(e[0],gy+.1,s*1.6,0,q*2+s,0,1.1,.7,.8),stn]);
      S.push([blob(.3,2,.25,1.5,q*5+s+9),M(e[0]+e[1]*.55,gy+.05,s*1.75,0,q+s*2,0,1,.6,.9),rgb(stn.r*.8,stn.g*.85,stn.b*.8)])})});
  add(merge(DK),grain(vmat({roughness:.92}),0));
  add(merge(R),vmat({roughness:.5,metalness:.05}));
  add(merge(U),grain(vmat({roughness:1}),1));
  add(merge(S),vmat({roughness:1}));
})();

/* ---------- blossom tree on the island ---------- */
var petals, petalBase=[], PN=220, treeLight;
(function(){
  var y0=height(0,0), L=[], tips=[], bark=col(0x3a2a32), r=rng(99);
  function grow(a,dir,len,rad,depth){
    var b=a.clone().addScaledVector(dir,len); L.push(seg(a,b,rad,rad*.68,bark,depth>2?8:6));
    if(depth===0){tips.push(b);return}
    if(depth<=2)tips.push(b.clone());
    var kids=depth>=3?3:2+(r()<.5?1:0), base=r()*6.28;
    for(var k=0;k<kids;k++){var an=base+k/kids*6.28+(r()-.5)*.8, sp=.55+r()*.35;
      var d=dir.clone().multiplyScalar(Math.cos(sp)).add(vec(Math.cos(an),depth<2?-.25:.15,Math.sin(an)).multiplyScalar(Math.sin(sp))).normalize();
      grow(b,d,len*(.72+r()*.12),rad*.66,depth-1)}
  }
  grow(vec(0,y0-.1,0),vec(.05,1,.03).normalize(),2.3,.5,4);
  for(var i=0;i<6;i++){var a=i/6*6.28+r();L.push(seg(vec(Math.cos(a)*.95,y0-.05,Math.sin(a)*.95),vec(Math.cos(a)*.2,y0+.75,Math.sin(a)*.2),.1,.26,bark,6))}
  add(merge(L),barkTex(vmat())); circle(0,0,.7);
  var fl=[];for(i=0;i<5;i++)fl.push([petal(.1,.075,.018),M(0,0,0,0,i/5*6.283,.3),WHITE]);
  var NB=LOW?3600:6200, bl=inst(merge(fl),glow(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),NB); bl.userData.cast=true; var pinks=[0xff9ec8,0xffc2dc,0xff7fb5,0xffe3ee];
  tips.forEach(function(t,ti){
    var n=Math.min(42,Math.floor((NB*.72)/tips.length));
    for(var k=0;k<n&&bl.count<NB;k++){var th=rnd()*6.28,ph=Math.acos(rnd()*2-1),rr=.15+Math.pow(rnd(),.6)*.8;
      CC.setHex(pinks[(ti+k)%4]).multiplyScalar(.46+rnd()*.36);
      putR(bl,t.x+Math.sin(ph)*Math.cos(th)*rr,t.y+Math.cos(ph)*rr*.75,t.z+Math.sin(ph)*Math.sin(th)*rr,rnd()*6,rnd()*6,rnd()*6,.75+rnd()*.75,CC)}
    if(ti%3===0&&Math.hypot(t.x,t.z)>1.6){var len=6+Math.floor(rnd()*16);
      for(k=0;k<len&&bl.count<NB;k++){var yy=t.y-.3-k*.15; if(yy<y0+2.15&&Math.hypot(t.x,t.z)<3.6)break; if(yy<.4)break;
        CC.setHex(pinks[(ti+k)%4]).multiplyScalar(.38+rnd()*.3);putR(bl,t.x+(rnd()-.5)*.12,yy,t.z+(rnd()-.5)*.12,rnd()*6,rnd()*6,rnd()*6,.6+rnd()*.4,CC)}}
  });
  var pl=new THREE.PointLight(0xff9ec8,1.4,28,2); pl.position.set(0,y0+3.4,0); scene.add(pl); treeLight=pl;
  halo(0xff8fc0,17,.14,0,y0+5.4,0);
  var pos=new Float32Array(PN*3);
  for(i=0;i<PN;i++){a=rnd()*6.28;var r3=Math.sqrt(rnd())*8.5;petalBase.push(Math.cos(a)*r3,rnd()*7.5,Math.sin(a)*r3,rnd()*6.28)}
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  petals=new THREE.Points(g,new THREE.PointsMaterial({map:haloTex,color:0xffb3d6,size:.17,transparent:true,opacity:.85,depthWrite:false})); petals.frustumCulled=false; scene.add(petals);
})();

/* ---------- pond: lilies, reeds, rocks, koi ---------- */
var koi, koiData=[];
(function(){
  var pg=new THREE.CircleGeometry(.42,16,.25,5.8);pg.rotateX(-Math.PI/2);
  var pads=inst(pg,glow(0xffffff),70), k=0;
  var LL=[],pk=WHITE;
  for(var i=0;i<9;i++)LL.push([petal(.26,.11,.03),M(0,.01,0,0,i/9*6.283,.35),pk]);
  for(i=0;i<7;i++)LL.push([petal(.2,.1,.03),M(0,.02,0,0,i/7*6.283+.3,.8),rgb(.92,.92,.92)]);
  for(i=0;i<5;i++)LL.push([petal(.14,.08,.02),M(0,.03,0,0,i/5*6.283,1.2),rgb(.85,.85,.85)]);
  LL.push([new THREE.SphereGeometry(.045,8,6),M(0,.07,0),rgb(1,.8,.3)]);
  var lotus=inst(merge(LL),glow(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),40);
  while(k<70){var a=rnd()*6.28,r=5+rnd()*8.4,x=Math.cos(a)*r,z=Math.sin(a)*r; if(x>2&&Math.abs(z)<1.9)continue;
    var s=.55+rnd()*.8; lit(.07,.2,.14,x,z,.6,.5); put(pads,x,WATER+.012,z,rnd()*6,s,1,s,CC);
    if(k%2===0&&lotus.count<40){CC.setHex(k%4?0xff9fd0:0xfff0f6).multiplyScalar(.62);put(lotus,x+.08,WATER+.02,z,rnd()*6,.8+rnd()*.5,0,0,CC)} k++}
  var rg=[0,1,2].map(function(q){return blob(.5,2,.28,1.3,q*5+2)}), rocks=rg.map(function(g){return inst(g,mat(0x3c3e50,{roughness:1}),24)});
  for(i=0;i<60;i++){a=i/60*6.28+rnd()*.08; if(Math.abs(Math.sin(a))<.16&&Math.cos(a)>0)continue; r=13.3+rnd()*1.1; x=Math.cos(a)*r; z=Math.sin(a)*r;
    var s2=.35+rnd()*rnd()*1.3; CC.setScalar(.75+rnd()*.4); put(rocks[i%3],x,height(x,z)+.02,z,rnd()*6,s2,s2*(.5+rnd()*.3),s2,CC); if(s2>.6)circle(x,z,s2*.38)}
  /* reeds and cattails */
  var pos=[],cl=[],rr=rng(11);
  for(var b=0;b<7;b++){var an=rr()*6.28,h=.7+rr()*.6,w=.018,lean=.05+rr()*.25,ox=(rr()-.5)*.25,oz=(rr()-.5)*.25,dx=Math.cos(an),dz=Math.sin(an),px=-dz*w,pz=dx*w;
    var B1=[ox-px,0,oz-pz],B2=[ox+px,0,oz+pz],M1=[ox-px*.7+dx*lean*.3,h*.55,oz-pz*.7+dz*lean*.3],M2=[ox+px*.7+dx*lean*.3,h*.55,oz+pz*.7+dz*lean*.3],T=[ox+dx*lean,h,oz+dz*lean];
    [[B1,.3],[B2,.3],[M1,.7],[B2,.3],[M2,.7],[M1,.7],[M1,.7],[M2,.7],[T,1]].forEach(function(v){pos.push(v[0][0],v[0][1],v[0][2]);cl.push(v[1],v[1],v[1])})}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));
  var reeds=inst(g,windy(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),.5,.5),420);
  var cg=merge([[new THREE.CylinderGeometry(.008,.01,1,4),M(0,.5,0),rgb(.2,.4,.26)],[new THREE.CylinderGeometry(.028,.028,.2,6),M(0,1.02,0),rgb(.42,.26,.16)],[new THREE.CylinderGeometry(.004,.004,.1,3),M(0,1.17,0),rgb(.42,.26,.16)]],.4);
  var cat=inst(cg,windy(new THREE.MeshBasicMaterial({vertexColors:true}),.5,.5),110);
  for(i=0;i<420;i++){a=rnd()*6.28; if(Math.abs(Math.sin(a))<.18&&Math.cos(a)>0)continue; r=12.6+rnd()*2.2; x=Math.cos(a+Math.sin(a*5)*.1)*r; z=Math.sin(a+Math.sin(a*5)*.1)*r;
    lit(.1,.26,.17,x,z,.8,.7); put(reeds,x,Math.max(height(x,z),WATER)-.02,z,rnd()*6,1,.8+rnd()*.8,1,CC);
    if(i%4===0&&cat.count<110){lit(.8,.8,.8,x,z,.5,1);put(cat,x+.1,Math.max(height(x,z),WATER)-.02,z+.1,rnd()*6,1,1+rnd()*.5,1,CC)}}
  /* koi */
  var kg=merge([[new THREE.SphereGeometry(.5,12,8),M(0,0,0,0,0,0,.72,.17,.2),WHITE],[petal(.3,.28,0),M(-.3,0,0,0,Math.PI,0),rgb(.9,.9,.9)],
    [petal(.14,.1,0),M(.05,0,.08,0,-1.9,0),rgb(.9,.9,.9)],[petal(.14,.1,0),M(.05,0,-.08,0,1.9,0),rgb(.9,.9,.9)]],.3);
  koi=new THREE.InstancedMesh(kg,glow(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),10); koi.frustumCulled=false; scene.add(koi);
  var kc=[0xff7a2a,0xffffff,0xffb347,0xff5a3c,0xffe9d0];
  for(i=0;i<10;i++){koiData.push({r:6.2+rnd()*6,a:rnd()*6.28,v:(rnd()<.5?-1:1)*(.05+rnd()*.07),s:.7+rnd()*.6,p:rnd()*6});koi.setColorAt(i,CC.setHex(kc[i%5]).multiplyScalar(.9))}
})();

/* ---------- wisteria tunnel ---------- */
(function(){
  var L=[],wood=col(0x4a3a36),dk=col(0x33282a),us=[],u;
  for(u=A0;u<=A1;u+=2.4/LEN)us.push(u);
  function pt(q,th,rad){var c=Math.cos(th)*rad;return vec(q.x+q.nx*c,.9+Math.sin(th)*rad,q.z+q.nz*c)}
  us.forEach(function(u,k){
    var q=at(u);
    L.push([new THREE.TorusGeometry(1.9,.07,8,28,Math.PI),M(q.x,.9,q.z,0,Math.atan2(-q.nz,q.nx),0),wood]);
    [-1,1].forEach(function(s){var x=q.x+q.nx*1.9*s,z=q.z+q.nz*1.9*s;L.push([new THREE.CylinderGeometry(.075,.095,.92,8),M(x,.45,z),wood]);
      L.push([new THREE.CylinderGeometry(.13,.15,.12,8),M(x,.06,z),col(0x66667a)]);circle(x,z,.16)});
    if(k>0){var q0=at(us[k-1]);[.35,.8,1.2,1.5708,1.94,2.34,2.79].forEach(function(th){L.push(seg(pt(q0,th,1.97),pt(q,th,1.97),.035,.035,dk,5))})}
  });
  add(merge(L),vmat());
  var NB=LOW?6500:13000, bl=inst(new THREE.OctahedronGeometry(.05,0),glow(0xffffff),NB); bl.userData.cast=true; var c1=new THREE.Color(0x9f78ff), c2=new THREE.Color(0xe6d8ff);
  var lf=inst(petal(.2,.08,.02),glow(0xffffff,{side:THREE.DoubleSide}),2600);
  us.forEach(function(u){
    var q=at(u);
    for(var i=0;i<52;i++){
      var th=.15+rnd()*(Math.PI-.3), off=(rnd()-.5)*2.6, cx=Math.cos(th)*1.9, x=q.x+q.nx*cx+q.tx*off, z=q.z+q.nz*cx+q.tz*off, top=.9+Math.sin(th)*1.9-.06, len=4+Math.floor(rnd()*11);
      for(var j=0;j<4&&lf.count<2600;j++){lit(.08,.2,.13,x,z,.5,.6);putR(lf,x+(rnd()-.5)*.3,top+.02+rnd()*.12,z+(rnd()-.5)*.3,(rnd()-.5)*1.2,rnd()*6.28,(rnd()-.5)*1.2,.8+rnd()*.8,CC)}
      for(var k=0;k<len;k++){var y=top-k*.085, f=1-k/len; if(y<2.05&&Math.abs(cx)<1.35)break; if(y<.35)break;
        var m=k===0?1:(f>.5?3:2);
        for(j=0;j<m&&bl.count<NB;j++){var an=rnd()*6.28,rr=.075*f*(j?1:.3);
          CC.copy(c1).lerp(c2,k/len).multiplyScalar(.45+rnd()*.3); put(bl,x+Math.cos(an)*rr,y+(rnd()-.5)*.04,z+Math.sin(an)*rr,rnd()*3,.55+f*.6,0,0,CC)}}
    }
  });
})();

/* ---------- trees, hedge, shrubs ---------- */
(function(){
  var bark=col(0x33262a);
  function leafy(seed){var r=rng(seed),T=[],C=[];
    T.push([new THREE.CylinderGeometry(.2,.3,2.7,9),M(0,1.35,0),bark]);
    T.push([new THREE.CylinderGeometry(.3,.52,.4,9),M(0,.15,0),bark]);
    function leaf(x,y,z,rad){var l=.2+r()*.07+(y-3)*.025,c=rgb(l*.55,l*1.25,l);C.push([foliage(rad,LOW?3:4,r()*20),M(x,y,z,0,r()*6,0,1,.82,1),c]);sprinkle(C,x,y,z,rad,LOW?24:80,.27,c,r)}
    var n=5+Math.floor(r()*2);
    for(var i=0;i<n;i++){var a=i/n*6.28+r()*.6,e=.75+r()*.4,len=1.5+r()*.9,s=vec(0,2.1+r()*.5,0),b=vec(Math.cos(a)*Math.sin(e)*len,s.y+Math.cos(e)*len,Math.sin(a)*Math.sin(e)*len);
      T.push(seg(s,b,.12,.05,bark,6)); leaf(b.x,b.y+.3,b.z,.95+r()*.45);
      var m=s.clone().lerp(b,.6), b2=vec(m.x+(r()-.5)*1.2,m.y+.9+r()*.5,m.z+(r()-.5)*1.2); T.push(seg(m,b2,.05,.03,bark,5)); leaf(b2.x,b2.y+.2,b2.z,.7+r()*.35)}
    T.push(seg(vec(0,2.6,0),vec(.1,4,0),.16,.06,bark,6)); leaf(0,4.3,0,1.35+r()*.3); leaf((r()-.5),3.5,(r()-.5),1.1);
    return {t:merge(T),c:merge(C)}}
  function pine(seed){var r=rng(seed),T=[],C=[];
    T.push([new THREE.CylinderGeometry(.07,.2,6.4,7),M(0,3.2,0),bark]);
    for(var i=0;i<9;i++){var f=i/9,rad=1.55*(1-f*.86),g=new THREE.ConeGeometry(rad,1.25,12,1,true),p=g.attributes.position;
      for(var k=0;k<p.count;k++)if(p.getY(k)<0){var j=.78+r()*.44;p.setXYZ(k,p.getX(k)*j,p.getY(k)-r()*.28,p.getZ(k)*j)}
      g.computeVertexNormals();var l=.1+f*.06;C.push([g,M(0,1.3+i*.62,0,0,r()*6,0),rgb(l*.5,l*1.15,l*.95)])}
    return {t:merge(T),c:merge(C)}}
  var LV=[leafy(11),leafy(23),leafy(37)], PV=[pine(5),pine(9)];
  var leafM=leafTex(vmat({side:THREE.DoubleSide})), barkM=barkTex(vmat());
  var lt=LV.map(function(v){return inst(v.t,barkM,30)}), lc=LV.map(function(v){return inst(v.c,leafM,30)});
  var pt=PV.map(function(v){return inst(v.t,barkM,90)}), pc=PV.map(function(v){return inst(v.c,leafM,90)});
  var orbs=inst(new THREE.SphereGeometry(.05,8,6),glow(0xffd590),220);
  lt.concat(lc,pt,pc,[orbs]).forEach(function(o){o.userData.wide=3.4});
  spots.forEach(function(s,i){
    if(s[4]){var k=i%2;CC.setScalar(.9+rnd()*.3);put(pt[k],s[0],-.05,s[1],s[3],s[2]);put(pc[k],s[0],-.05,s[1],s[3],s[2]*1.05,s[2]*1.15,s[2]*1.05,CC);circle(s[0],s[1],.3*s[2],3.4);return}
    var v=i%3; put(lt[v],s[0],-.05,s[1],s[3],s[2]); CC.setHSL(.3+rnd()*.12,.15,.42+rnd()*.16); put(lc[v],s[0],-.05,s[1],s[3],s[2],0,0,CC); circle(s[0],s[1],.36*s[2],3.4);
    if(distPath(s[0],s[1]).d<7&&orbs.count<214)for(var q=0;q<6;q++){var a2=rnd()*6.28,r2=.6+rnd()*1.3*s[2];put(orbs,s[0]+Math.cos(a2)*r2,(1.95+rnd()*.5)*s[2],s[1]+Math.sin(a2)*r2)}
  });
  for(var i2=0;i2<124;i2++){var a3=i2/124*6.28,r3=56+rnd()*4.5,k2=i2%2;CC.setScalar(.45+rnd()*.25);
    put(pt[k2],Math.cos(a3)*r3,-.1,Math.sin(a3)*r3,rnd()*6,1.5+rnd()*.5);put(pc[k2],Math.cos(a3)*r3,-.1,Math.sin(a3)*r3,rnd()*6,1.6+rnd()*.5,1.4+rnd()*.7,1.6+rnd()*.5,CC)}
  function bush(seed){var r=rng(seed),C=[];for(var i=0;i<7;i++){var a=r()*6.28,d=r()*.45,l=.11+r()*.07;var c=rgb(l*.9,l*2,l*1.5),rd=.28+r()*.2,bx=Math.cos(a)*d,by=.22+r()*.3,bz=Math.sin(a)*d;C.push([foliage(rd,2,r()*9),M(bx,by,bz,0,r()*6,0,1,.85,1),c]);sprinkle(C,bx,by,bz,rd,34,.12,c,r)}return merge(C)}
  var sh=[bush(3),bush(8)].map(function(g){return inst(g,leafM,90)});sh.forEach(function(o){o.userData.wide=1.2});
  for(var n=0;n<700&&sh[0].count+sh[1].count<170;n++){var u=rnd(); if(inArch(u))continue; var p=at(u),sd=rnd()<.5?-1:1,o=2.5+rnd()*2.4,x2=p.x+p.nx*o*sd,z2=p.z+p.nz*o*sd;
    if(distPath(x2,z2).d<2.3||Math.hypot(x2,z2)<15.5||Math.hypot(x2-BENCH[0],z2-BENCH[1])<2)continue; var s2=.7+rnd()*.9; CC.setScalar(.8+rnd()*.5);
    var m=sh[n%2]; if(m.count<90){put(m,x2,-.02,z2,rnd()*6,s2,s2*.9,s2,CC); circle(x2,z2,.38*s2,1.2)}}
})();

/* ---------- flowers ---------- */
(function(){
  var N=LOW?1500:3000, gr=rgb(.16,.38,.24), W=WHITE;
  function stemGeo(top){return merge([[new THREE.CylinderGeometry(.011,.016,top,5),M(0,top/2,0),gr],
    [petal(.34,.1,.04),M(0,.16,0,0,.6,.75),gr],[petal(.3,.09,.04),M(0,.34,0,0,3.6,.8),gr],[petal(.22,.07,.03),M(0,.52,0,0,2,.9),gr]],.35)}
  var heads=[
    (function(){var L=[];for(var i=0;i<9;i++)L.push([petal(.25,.105,.025),M(0,1,0,0,i/9*6.283,.3),W]);
      for(i=0;i<9;i++)L.push([petal(.18,.085,.02),M(0,1.01,0,0,(i+.5)/9*6.283,.62),rgb(.85,.85,.85)]);
      L.push([new THREE.SphereGeometry(.055,8,6),M(0,1.02,0,0,0,0,1,.7,1),rgb(1.3,.95,.35)]);return merge(L)})(),
    (function(){var L=[];for(var i=0;i<6;i++)L.push([petal(.3,.17,.05),M(0,1,0,0,i/6*6.283,1.12),i%2?W:rgb(.86,.86,.86)]);
      for(i=0;i<3;i++)L.push([petal(.24,.13,.04),M(0,1,0,0,i/3*6.283+.5,1.35),rgb(.75,.75,.75)]);
      L.push([new THREE.CylinderGeometry(.008,.008,.16,4),M(0,1.1,0),rgb(1.2,.9,.4)]);return merge(L)})(),
    (function(){var L=[];for(var i=0;i<22;i++){var f=i/22,a=i*2.4,r=.05*(1-f)+.012;L.push([new THREE.OctahedronGeometry(.05*(1-f*.6),0),M(Math.cos(a)*r,.55+f*.5,Math.sin(a)*r,a,a*.7,0),rgb(.7+f*.3,.7+f*.3,.7+f*.3)])}return merge(L)})()
  ];
  var sm=windy(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),2.4,.5), hm=windy(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),2.4,.5,1);
  var stems=inst(stemGeo(1),sm,N), H=heads.map(function(g){return inst(g,hm,N)});
  var pal=[0xa878ff,0xff6fb8,0xffd98a,0x6fc4ff,0xe8e4ff];
  function flower(x,z,ci){var h=.26+rnd()*.42,y=height(x,z)-.01,ry=rnd()*6.28,ty=ci===0?2:(ci===1||ci===3?0:1);
    lit(.75,.85,.8,x,z,1.2,1.2);put(stems,x,y,z,ry,h,h,h,CC);
    CC.setHex(pal[ci]).multiplyScalar(.42+rnd()*.3);put(H[ty],x,y,z,ry,h,h,h,CC)}
  for(var n=0;n<12000&&stems.count<N-420;n++){
    var u=rnd(),p=at(u),sd=rnd()<.5?-1:1,o=1.55+rnd()*rnd()*5.5,x=p.x+p.nx*o*sd,z=p.z+p.nz*o*sd;
    if(Math.hypot(x,z)<14.8||distPath(x,z).d<1.4)continue;
    flower(x,z,(Math.floor(u*16)+(rnd()<.22?1:0))%5);
  }
  for(n=0;n<280;n++){var a=rnd()*6.28,r=14.9+rnd()*2.2,x2=Math.cos(a)*r,z2=Math.sin(a)*r; if(x2>0&&Math.abs(z2)<1.5)continue; flower(x2,z2,rnd()<.6?3:4)}
  for(n=0;n<130;n++){a=rnd()*6.28;r=1.1+rnd()*2.8;x2=Math.cos(a)*r;z2=Math.sin(a)*r; if(x2>0&&Math.abs(z2)<.9)continue; flower(x2,z2,rnd()<.6?1:4)}
})();

/* ---------- bench ---------- */
(function(){
  var L=[],w=col(0x6a4a36),d=col(0x40403f);
  for(var i=0;i<5;i++)L.push([new THREE.BoxGeometry(1.7,.035,.085),M(0,.46,-.2+i*.1),w]);
  for(i=0;i<4;i++)L.push([new THREE.BoxGeometry(1.7,.03,.08),M(0,.62+i*.11,-.27-i*.03,-.25),w]);
  [-.78,.78].forEach(function(x){
    L.push([new THREE.BoxGeometry(.06,.46,.06),M(x,.23,.2),d]);L.push([new THREE.BoxGeometry(.06,1,.06),M(x,.5,-.27,-.12),d]);
    L.push([new THREE.BoxGeometry(.06,.05,.56),M(x,.66,-.02),d]);L.push([new THREE.BoxGeometry(.06,.2,.06),M(x,.56,.2),d]);L.push([new THREE.BoxGeometry(.05,.05,.5),M(x,.42,-.02),d])});
  var m=add(merge(L),vmat(),BENCH[0],0,BENCH[1]); m.rotation.y=-Math.PI/2; circle(BENCH[0],BENCH[1],.85);
})();

/* ---------- fallen petals ---------- */
(function(){
  var fp=inst(petal(.075,.055,.004),glow(0xffffff,{side:THREE.DoubleSide}),2300);
  for(var i=0;i<1300;i++){var a=rnd()*6.28,r=Math.pow(rnd(),.7)*11,x=Math.cos(a)*r,z=Math.sin(a)*r,h=height(x,z);
    CC.setHex(i%3?0xff9ec8:0xffd6e6).multiplyScalar(.35+rnd()*.3);putR(fp,x,(h<WATER?WATER:h)+.014,z,0,rnd()*6.28,0,.7+rnd()*.8,CC)}
  for(i=0;i<1000;i++){var q=at(A0+rnd()*(A1-A0)),o=(rnd()-.5)*5,x2=q.x+q.nx*o+(rnd()-.5),z2=q.z+q.nz*o+(rnd()-.5);
    CC.setHex(i%3?0xa98cff:0xdccbff).multiplyScalar(.32+rnd()*.3);putR(fp,x2,.045+rnd()*.03,z2,0,rnd()*6.28,0,.6+rnd()*.7,CC)}
})();

/* ---------- fireflies ---------- */
var flies, flyBase=[], FN=260;
(function(){
  var pos=new Float32Array(FN*3);
  for(var k=0;k<FN;k++){var a=rnd()*6.28,r=4+Math.sqrt(rnd())*48;flyBase.push(Math.cos(a)*r,.4+rnd()*2.4,Math.sin(a)*r,rnd()*6.28,.3+rnd()*.6)}
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  flies=new THREE.Points(g,new THREE.PointsMaterial({map:haloTex,color:0xe8ff9a,size:.26,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false})); flies.frustumCulled=false; scene.add(flies);
})();

/* ---------- mist ---------- */
var mist=[];
(function(){
  var n=LOW?26:64;
  for(var i=0;i<n;i++){var pond=i<n*.4,a=rnd()*6.28,r=pond?3+rnd()*16:16+Math.sqrt(rnd())*36,x=Math.cos(a)*r,z=Math.sin(a)*r;
    lit(.3,.37,.55,x,z,1.1,1);
    var s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:CC.clone(),transparent:true,opacity:pond?.085:.06,depthWrite:false}));
    s.scale.set(15+rnd()*13,3.2+rnd()*2.2,1);s.position.set(x,(pond?.35:.75)+rnd()*.5,z);s.userData={x:x,z:z,p:rnd()*6.28,v:.03+rnd()*.05};scene.add(s);mist.push(s)}
})();

/* ---------- the moment at the tree: petal burst, ring of light, paper lanterns ---------- */
var burst, burstV=[], BN=340, burstT=-1, ring, floats, floatD=[], floatHalo=[];
(function(){
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(BN*3),3));
  burst=new THREE.Points(g,new THREE.PointsMaterial({map:haloTex,color:0xffc0de,size:.3,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));burst.frustumCulled=false;burst.visible=false;scene.add(burst);
  var rg=new THREE.RingGeometry(.94,1,96);rg.rotateX(-Math.PI/2);
  ring=add(rg,new THREE.MeshBasicMaterial({color:0xff9fd0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),0,WATER+.04,0);ring.visible=false;
  var L=[[new THREE.CylinderGeometry(.16,.12,.36,8,1,true),M(0,0,0),WHITE],[new THREE.CylinderGeometry(.165,.165,.025,8),M(0,.18,0),rgb(.5,.3,.2)],[new THREE.CylinderGeometry(.125,.125,.02,8),M(0,-.18,0),rgb(.5,.3,.2)]];
  floats=new THREE.InstancedMesh(merge(L),glow(0xffb866,{vertexColors:true,side:THREE.DoubleSide}),16);floats.frustumCulled=false;floats.visible=false;scene.add(floats);
  for(var i=0;i<16;i++){floatD.push({x:0,y:0,z:0,v:0,p:0,on:false});var h=halo(0xffa850,1.5,0,0,-5,0);floatHalo.push(h)}
})();
var shoot=halo(0xdfe8ff,1,0,0,0,0,true), shootT=5, shootA=-1, shootP=new THREE.Vector3(), shootD=new THREE.Vector3();

/* ---------- floating lanterns all around ---------- */
var skyLan, skyLanD=[], skyLanH, SLN=LOW?40:84;
(function(){
  var L=[[new THREE.CylinderGeometry(.17,.12,.38,10,1,true),M(0,0,0),WHITE],[new THREE.CylinderGeometry(.175,.175,.025,10),M(0,.19,0),rgb(.45,.25,.15)],
    [new THREE.CylinderGeometry(.125,.125,.02,10),M(0,-.19,0),rgb(.45,.25,.15)],[new THREE.SphereGeometry(.05,6,4),M(0,-.12,0),rgb(1.6,1.3,.8)]];
  skyLan=new THREE.InstancedMesh(merge(L),glow(0xffffff,{vertexColors:true,side:THREE.DoubleSide}),SLN);skyLan.frustumCulled=false;scene.add(skyLan);
  var cols=[0xffb866,0xff9a5a,0xffd08a,0xff8fb0,0xa8d8ff];
  for(var i=0;i<SLN;i++){var hov=i%5<2,a=rnd()*6.28,r=6+Math.sqrt(rnd())*52;
    skyLanD.push({x:Math.cos(a)*r,z:Math.sin(a)*r,y:hov?2.5+rnd()*3.6:rnd()*40,hov:hov,v:.12+rnd()*.25,p:rnd()*6.28,s:.8+rnd()*.9});
    skyLan.setColorAt(i,CC.setHex(cols[i%9===4?3:i%13===6?4:i%3]).multiplyScalar(.82))}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SLN*3),3));
  skyLanH=new THREE.Points(g,new THREE.PointsMaterial({map:haloTex,color:0xffa860,size:2.3,transparent:true,opacity:.32,blending:THREE.AdditiveBlending,depthWrite:false}));skyLanH.frustumCulled=false;scene.add(skyLanH);
})();

/* ---------- the surprise house ---------- */
house=createHouse({scene:scene,M:M,merge:merge,vmat:vmat,mat:mat,glow:glow,col:col,rgb:rgb,vec:vec,blob:blob,seg:seg,haloTex:haloTex,ss:ss,rng:rng,LOW:LOW});
stage=createDeck({scene:scene,M:M,merge:merge,vmat:vmat,mat:mat,glow:glow,col:col,rgb:rgb,vec:vec,blob:blob,seg:seg,haloTex:haloTex,rng:rng,LOW:LOW,
  fov:function(){return baseFov()},aspect:function(){return camera.aspect},audio:function(){return AU}});
function setShow(cfg){stage.set(cfg.on!==false);setClearing(2,stage.state.on);deckNear=false;hush()}
var houseRings=[];
function setHouse(cfg){house.setRoom(cfg);setClearing(1,house.state.on);houseRings=house.circles();tune.on=false;focus=null;card=null;go=null;tour=null;houseNear=false}

/* ---------- moon shadows ---------- */
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
moonL.castShadow=true; moonL.shadow.mapSize.set(LOW?1024:2048,LOW?1024:2048);
(function(c){c.left=-34;c.right=34;c.top=34;c.bottom=-34;c.near=1;c.far=240;c.updateProjectionMatrix()})(moonL.shadow.camera);
moonL.shadow.bias=-.0006; moonL.shadow.normalBias=.06; scene.add(moonL.target);
scene.traverse(function(o){
  if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}
  if(o.userData.cast)o.castShadow=true;
});
(function(){var m=new THREE.Mesh(groundGeo,new THREE.ShadowMaterial({color:0x01030a,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;scene.add(m);hideInMirror.push(m)})();

/* ---------- bloom (optional) ---------- */
var composer=null;
try{
  /* 8-bit targets keep the glow the same strength as the original page */
  composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{samples:!LOW&&DPR<1.5?4:0}));
  composer.addPass(new RenderPass(scene,camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.75,.6,.52));
}catch(e){composer=null}

/* ---------- player: a body with momentum, gravity and a head that moves ---------- */
var U0=.9, s0=at(U0), EYE=1.65, y0=Math.atan2(-s0.tx,-s0.tz);
var P={x:s0.x,z:s0.z,fy:0,vx:0,vz:0,vy:0,ground:true,yaw:y0,pitch:.02,tyaw:y0,tpitch:.02};
var stroll=false, su=U0, sy=0, soff=0, stride=0, dip=0, fov=baseFov(), roll=0;
function okGround(x,z){
  if(x*x+z*z>53.5*53.5)return false;
  if(groundY(x,z)<-.2||house.blocked(x,z)||stage.blocked(x,z))return false;
  if(x>BX0&&x<BX1&&Math.abs(z)<1.25&&Math.abs(z)>=.95&&height(x,z)<deck(x)-.3)return false;
  return true;
}
function pushOut(){
  var list=house.inside(P)?houseRings:circles, on=house.state.on, deck=stage.state.on;
  for(var i=0;i<list.length;i++){var c=list[i];if((c[3]===1&&on)||(c[3]===2&&deck))continue;var dx=P.x-c[0],dz=P.z-c[1],r=c[2]+PR,d2=dx*dx+dz*dz;
    if(d2<r*r&&d2>1e-8){var d=Math.sqrt(d2),nx=dx/d,nz_=dz/d,x=c[0]+nx*r,z=c[1]+nz_*r;
      if(okGround(x,z)){P.x=x;P.z=z}
      var vn=P.vx*nx+P.vz*nz_; if(vn<0){P.vx-=vn*nx;P.vz-=vn*nz_}}}
}
function jump(){if(started&&P.ground&&!stroll){P.vy=4.9;P.ground=false}}
function angd(a,b){var d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d}

/* ---------- guided walk: round the loop past every note, then over the bridge to the tree ---------- */
var GUIDE=1.7, guide={phase:'loop',dir:-1,s:SPUR1,side:1,gone:0,ox:0,oz:0,k:1}, speedUp=1, finaleSeen=false, letterT=0;
var WSEG=WALK.slice(1).map(function(b,i){return Math.hypot(b[0]-WALK[i][0],b[1]-WALK[i][1])}), WLEN=WSEG.reduce(function(a,b){return a+b},0);
/* how far along that path a point is, if it is on it */
function onDeckWalk(){if(!stage.state.on)return -1;var best=1.6,at=-1,acc=0;for(var i=0;i<WSEG.length;i++){var a=WALK[i],b=WALK[i+1],f=Math.max(0,Math.min(1,((P.x-a[0])*(b[0]-a[0])+(P.z-a[1])*(b[1]-a[1]))/(WSEG[i]*WSEG[i]))),d=Math.hypot(P.x-a[0]-(b[0]-a[0])*f,P.z-a[1]-(b[1]-a[1])*f);if(d<best&&(i||f>.2)){best=d;at=acc+f*WSEG[i]}acc+=WSEG[i]}return at}
function guidePoint(){
  if(guide.phase==='spur')return {x:guide.s,z:0,tx:guide.dir,tz:0};
  if(guide.phase==='deck'){
    /* along the short path to the fireworks; s is the distance from the bridge path */
    var d=Math.max(0,Math.min(WLEN,guide.s)),i=0;while(i<WALK.length-2&&d>WSEG[i]){d-=WSEG[i];i++}
    var a=WALK[i],b=WALK[i+1],f=d/WSEG[i];return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,tx:(b[0]-a[0])/WSEG[i]*guide.dir,tz:(b[1]-a[1])/WSEG[i]*guide.dir};
  }
  if(guide.phase==='house'){
    /* straight up the steps; on the way out, step round the low table */
    var w=Math.max(0,1-Math.abs(guide.s-(HX-.7))/2.4);return {x:guide.s,z:guide.side*1.5*ss(0,.55,w),tx:guide.dir,tz:0};
  }
  var q=curve.getPointAt(su),tg=curve.getTangentAt(su);return {x:q.x,z:q.z,tx:tg.x,tz:tg.z};
}
function setPhase(phase,dir,s){guide.phase=phase;guide.dir=dir;guide.s=s;var q=guidePoint();guide.ox=P.x-q.x;guide.oz=P.z-q.z}
var HOUSE0=sx[Math.floor(HU*NS)];
function setStroll(on){
  if(on===stroll)return;
  stroll=on; go=null; endTour();
  if(on){
    sy=P.yaw; soff=0; guide.k=0; if(P.tpitch>.2)P.tpitch=.02;
    var dw=onDeckWalk();
    if(P.x*P.x+P.z*P.z<4.2*4.2)guide.phase='island';
    else if(dw>=0||stage.near(P.x,P.z))setPhase('deck',stage.state.seen||stage.state.t>=0?-1:1,dw<0?WLEN:dw);
    else if(house.state.on&&P.x<HOUSE0-.6&&P.x>HX-3.5&&Math.abs(P.z)<(P.x<HX+5?4.2:1.3)){guide.side=P.z<0?-1:1;setPhase('house',house.state.entered?1:-1,P.x)}
    else if(P.x<SPUR1-.5&&P.x>2&&Math.abs(P.z)<1.3)setPhase('spur',finaleSeen?1:-1,P.x);
    else{su=distPath(P.x,P.z).i/NS;setPhase('loop',1,0)}
  }
  call('onStroll',on);
}
function guideStep(dt){
  /* wait while a note is open, and turn to face it */
  guide.k+=((noteOpen>=0||card||mailWaiting()?0:1)-guide.k)*(1-Math.exp(-4*dt));
  var v=GUIDE*speedUp*guide.k, q, ease=1-Math.exp(-2.2*dt);
  if(guide.phase==='island'){
    var a=Math.atan2(P.z,P.x), r=Math.hypot(P.x,P.z), da=Math.min(Math.abs(a),v/2.75*dt);
    a-=da*(a<0?-1:1); r+=(2.75-r)*ease;
    var ix=Math.cos(a)*r, iz=Math.sin(a)*r; P.vx=(ix-P.x)/dt; P.vz=(iz-P.z)/dt; P.x=ix; P.z=iz;
    sy+=angd(Math.atan2(P.x,P.z),sy)*ease; P.tyaw=sy+soff;
    if(Math.abs(a)<.06){if(finaleSeen)setPhase('spur',1,P.x);else if(Math.abs(r-2.75)<.2)setStroll(false)}
    return;
  }
  if(guide.phase==='house'){
    /* wait for the doors, then stop in the middle of the room */
    if(guide.dir<0&&guide.s<HX+4.4&&house.state.open<.95)v=0;
    guide.s+=guide.dir*v*dt;
    if(guide.dir<0&&guide.s<=REST_X){guide.s=REST_X;P.vx=P.vz=0;setStroll(false);return}
    if(guide.dir>0&&guide.s>=HOUSE0){su=HU;setPhase('loop',1,0)}
  }else if(guide.phase==='deck'){
    guide.s+=guide.dir*v*dt;
    if(guide.dir>0&&guide.s>=WLEN){guide.s=WLEN;P.vx=P.vz=0;P.tyaw=P.yaw+angd(FACING,P.yaw);setStroll(false);lightT=2.4;return}
    if(guide.dir<0&&guide.s<=0)setPhase('spur',1,WALK[0][0]);
  }else if(guide.phase==='spur'){
    guide.s+=guide.dir*v*dt;
    if(guide.dir<0&&guide.s<=2.75){guide.s=2.75;P.vx=P.vz=0;setStroll(false);return}
    if(guide.dir>0&&stage.state.on&&!stage.state.seen&&guide.s>=WALK[0][0]&&guide.s<WALK[0][0]+1)setPhase('deck',1,0);
    else if(guide.dir>0&&guide.s>=SPUR1){su=0;setPhase('loop',1,0)}
  }else{
    var before=su; su=(su+v*dt/LEN)%1; guide.gone+=v*dt;
    if(house.state.on&&!house.state.entered&&before<HU&&su>=HU){guide.side=1;setPhase('house',-1,HOUSE0)}
    if(su<before&&!finaleSeen&&(foundCount()>=notes.length||guide.gone>LEN))setPhase('spur',-1,SPUR1);
  }
  q=guidePoint();
  var d=Math.exp(-1.1*dt); guide.ox*=d; guide.oz*=d;
  P.x=q.x+guide.ox; P.z=q.z+guide.oz; P.vx=q.tx*v; P.vz=q.tz*v;
  var face=Math.atan2(-q.tx,-q.tz);
  var fn=noteOpen>=0?noteOpen:mailWaiting()?mailNear:-1;
  if(fn>=0){var n=notes[fn];face=Math.atan2(-(n.hx-P.x),-(n.hz-P.z))}
  sy+=angd(face,sy)*ease;
}

/* ---------- sound, all synthesised ---------- */
var AU=null, muted=false, PENTA=[261.6,293.7,329.6,392,440,523.3,587.3,659.3];
function audioStart(){
  if(AU)return;
  try{
    var AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
    var ctx=new AC(), master=ctx.createGain(); master.gain.value=muted?0:.6; master.connect(ctx.destination);
    var sr=ctx.sampleRate, nb=ctx.createBuffer(1,sr*3,sr), nd=nb.getChannelData(0); for(var i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    function bed(type,freq,q,gain){var s=ctx.createBufferSource();s.buffer=nb;s.loop=true;var f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;var g=ctx.createGain();g.gain.value=gain;s.connect(f);f.connect(g);g.connect(master);s.start();return g}
    function cricket(freq,rate,pulses,gap,vol,pan){var len=2.4,b=ctx.createBuffer(1,Math.floor(sr*len),sr),d=b.getChannelData(0);
      for(var i=0;i<d.length;i++){var tt=i/sr,ct=tt%gap,on=ct<pulses/rate?1:0,ph=(ct*rate)%1;d[i]=Math.sin(6.2832*freq*tt)*on*Math.pow(Math.sin(Math.PI*ph),2)}
      var s=ctx.createBufferSource();s.buffer=b;s.loop=true;var g=ctx.createGain();g.gain.value=vol;s.connect(g);
      if(ctx.createStereoPanner){var p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(master)}else g.connect(master);s.start()}
    cricket(4300,32,9,.8,.016,-.6); cricket(4750,28,7,.6,.011,.6); cricket(3900,36,12,1.2,.009,.1);
    AU={ctx:ctx,master:master,wind:bed('lowpass',360,.5,.05),leaves:bed('highpass',5200,.3,.005),water:bed('bandpass',1400,.7,0),
      step:function(kind,str){var t0=ctx.currentTime,s=ctx.createBufferSource();s.buffer=nb;var f=ctx.createBiquadFilter(),g=ctx.createGain(),v,dur;
        if(kind===2){f.type='lowpass';f.frequency.value=520;v=.2;dur=.1;var o=ctx.createOscillator(),og=ctx.createGain();o.frequency.value=88+Math.random()*20;og.gain.setValueAtTime(.16*str,t0);og.gain.exponentialRampToValueAtTime(.0001,t0+.14);o.connect(og);og.connect(master);o.start(t0);o.stop(t0+.16)}
        else if(kind===1){f.type='bandpass';f.frequency.value=800+Math.random()*500;f.Q.value=.9;v=.11;dur=.075}
        else{f.type='highpass';f.frequency.value=2400;v=.045;dur=.17}
        g.gain.setValueAtTime(v*str,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t0,Math.random()*2.5,dur+.05)},
      song:(function(){var g=ctx.createGain();g.gain.value=0;g.connect(master);return g})(),
      /* a short burst of filtered noise, a falling thump and a rising whistle, for boxes and fireworks */
      hit:function(type,freq,q,vol,dur,delay){var t0=ctx.currentTime+(delay||0),s=ctx.createBufferSource();s.buffer=nb;var f=ctx.createBiquadFilter(),g=ctx.createGain();f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t0,Math.random()*1.4,dur+.05)},
      thump:function(a,b,vol,dur,delay){var t0=ctx.currentTime+(delay||0),o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(a,t0);o.frequency.exponentialRampToValueAtTime(b,t0+dur);g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+dur+.05)},
      sweep:function(a,b,vol,dur,delay){var t0=ctx.currentTime+(delay||0),o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(a,t0);o.frequency.linearRampToValueAtTime(b,t0+dur);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.15);g.gain.linearRampToValueAtTime(0,t0+dur);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+dur+.05)},
      chime:function(freq,vol,dur,delay,out){var t0=ctx.currentTime+(delay||0);[1,2.01,3.02].forEach(function(h,k){var o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=freq*h;
        g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol/(1+k*2.5),t0+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+dur/(1+k*.6));o.connect(g);g.connect(out||master);o.start(t0);o.stop(t0+dur+.05)})}};
  }catch(e){AU=null}
}
function setMuted(m){muted=m;if(AU)AU.master.gain.value=m?0:.6;call('onMuted',m)}

/* ---------- small events ---------- */
var ripI=0, ripT=2, islandCool=0, stepI=0;
function ripple(x,z,delay){if(!water)return;water.material.uniforms.uR.value[ripI++%8].set(x,z,T+(delay||0))}
function islandMoment(){
  burstT=0; burst.visible=true; ring.visible=true; floats.visible=true;
  var p=burst.geometry.attributes.position; burstV.length=0;
  for(var i=0;i<BN;i++){var th=Math.random()*6.28,ph=Math.acos(Math.random()*2-1),r=1+Math.random()*3;
    p.setXYZ(i,Math.sin(ph)*Math.cos(th)*r,5.6+Math.cos(ph)*r*.6,Math.sin(ph)*Math.sin(th)*r);
    var sp=1.2+Math.random()*3.6;burstV.push(Math.sin(ph)*Math.cos(th)*sp,Math.cos(ph)*sp*.6+1.2,Math.sin(ph)*Math.sin(th)*sp)}
  p.needsUpdate=true;
  for(i=0;i<16;i++){var a=i/16*6.28+Math.random()*.3,rr=5.5+Math.random()*6.5,d=floatD[i];d.x=Math.cos(a)*rr;d.z=Math.sin(a)*rr;d.y=WATER+.2;d.v=.22+Math.random()*.3;d.p=Math.random()*6;d.on=true;d.t=-Math.random()*2.5}
  ripple(0,0);ripple(0,0,.7);ripple(0,0,1.4);
  if(AU)[0,2,4,5,7,4].forEach(function(n,k){AU.chime(PENTA[n]*2,.05,3.2,k*.16)});
}

/* ---------- the notes: sealed letters hanging from hooks beside the path ---------- */
var notes=[], noteOpen=-1, noteGroup=null;
function heartPath(g,x,y,s){g.beginPath();g.moveTo(x,y+s*.9);g.bezierCurveTo(x-s*1.5,y-s*.1,x-s*.8,y-s*1.05,x,y-s*.35);g.bezierCurveTo(x+s*.8,y-s*1.05,x+s*1.5,y-s*.1,x,y+s*.9);g.closePath()}
var letterTex=(function(){var c=document.createElement('canvas');c.width=256;c.height=168;var g=c.getContext('2d');
  g.fillStyle='#fff1dc';g.fillRect(0,0,256,168);g.strokeStyle='rgba(150,92,70,.55)';g.lineWidth=3;g.strokeRect(3,3,250,162);
  g.beginPath();g.moveTo(4,164);g.lineTo(108,78);g.moveTo(252,164);g.lineTo(148,78);g.stroke();
  g.fillStyle='#ffe3c4';g.beginPath();g.moveTo(4,4);g.lineTo(128,100);g.lineTo(252,4);g.closePath();g.fill();g.stroke();
  g.fillStyle='#b8264f';g.beginPath();g.arc(128,96,25,0,6.29);g.fill();g.fillStyle='#ffd9e4';heartPath(g,128,97,12);g.fill();
  return new THREE.CanvasTexture(c)})();
function freeNotes(){
  if(!noteGroup)return; scene.remove(noteGroup);
  noteGroup.traverse(function(o){if(o.geometry&&!o.isSprite)o.geometry.dispose();if(o.material)o.material.dispose()}); noteGroup=null;
}
/* weathered paint and wood, drawn in the shader like the bark */
function worn(m){return surf(m,'float w1=n3(vTW*9.),w2=n3(vTW*vec3(60.,7.,60.)),w3=n3(vTW*31.);diffuseColor.rgb*=.72+.3*w1+.22*w2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.085),smoothstep(.66,.8,w3)*smoothstep(.45,.7,w1)*.6);')}
function buildNotes(count){
  freeNotes(); notes=[]; noteOpen=-1; mailNear=-1; noteGroup=new THREE.Group(); scene.add(noteGroup);
  var slots=Math.floor(LEN/9.5), red=col(0x9a2c1e), redD=col(0x6e1d14), wood=col(0x5a4032), tile=col(0x2c3556), brass=col(0xb08a42), blk=col(0x17100f), L=[], Dr=[], i;
  function bx(T,w,h,d,x,y,z,c,rx,rz){T.push([new THREE.BoxGeometry(w,h,d),M(x,y,z,rx||0,0,rz||0),c])}
  /* post with braces and a stone at its foot */
  bx(L,.1,1.12,.1,0,.56,0,wood); bx(L,.34,.06,.36,0,1.1,0,wood); [-1,1].forEach(function(s){bx(L,.045,.3,.05,s*.09,.97,0,wood,0,-s*.6)});
  L.push([blob(.19,2,.24,1.5,4),M(0,.02,0,0,0,0,1,.5,1),col(0x55586a)],[blob(.1,1,.25,1.5,7),M(.17,.01,.1,0,0,0,1,.55,1),col(0x4a4d5e)]);
  /* the box: five boards, open at the front, dark inside */
  bx(L,.4,.025,.46,0,1.145,0,red); bx(L,.4,.025,.46,0,1.465,0,red); [-1,1].forEach(function(s){bx(L,.025,.34,.46,s*.1875,1.305,0,red)}); bx(L,.4,.34,.025,0,1.305,-.2175,red);
  bx(L,.35,.295,.01,0,1.305,-.2,blk); bx(L,.35,.008,.4,0,1.162,0,blk); [-1,1].forEach(function(s){bx(L,.006,.295,.4,s*.172,1.305,0,blk)});
  /* a little tiled roof, like the house */
  [-1,1].forEach(function(s){for(i=0;i<4;i++)bx(L,.095,.022,.62,s*(.04+i*.075),1.625-i*.042+.012*(i%2),0,K2(tile,i),0,-s*.5);bx(L,.31,.018,.64,s*.148,1.556,0,redD,0,-s*.5)});
  [-.222,.222].forEach(function(z){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.2,1.475,z,.2,1.475,z,0,1.6,z],3));g.computeVertexNormals();L.push([g,null,red])});
  L.push([new THREE.CylinderGeometry(.022,.022,.68,10),M(0,1.645,0,Math.PI/2),tile]);[-1,1].forEach(function(s){L.push([new THREE.SphereGeometry(.03,10,8),M(0,1.645,s*.35),brass])});
  /* the door, hinged on its left edge, with a letter slot and a brass knob */
  bx(Dr,.352,.3,.02,.176,0,0,red); bx(Dr,.23,.032,.008,.176,.075,.011,blk); bx(Dr,.26,.014,.02,.176,.1,.012,brass); bx(Dr,.03,.3,.026,.015,0,0,redD);
  Dr.push([new THREE.SphereGeometry(.019,10,8),M(.31,-.02,.026),brass]); [-.1,.1].forEach(function(y){bx(Dr,.07,.022,.006,.035,y,.013,brass)});
  var hb=new THREE.Shape();hb.moveTo(0,-.05);hb.bezierCurveTo(-.085,.01,-.045,.06,0,.025);hb.bezierCurveTo(.045,.06,.085,.01,0,-.05);var hg=new THREE.ShapeGeometry(hb,12);Dr.push([hg,M(.16,-.045,.0115),col(0xf0c8a0)]);
  /* the flag on its side: up while a letter is waiting */
  var Fl=[]; bx(Fl,.012,.24,.02,0,.1,0,brass); bx(Fl,.012,.085,.14,0,.185,.06,col(0xe0a040));
  var body=merge(L), door=merge(Dr), flag=merge(Fl), paint=worn(vmat({roughness:.62,side:THREE.DoubleSide})), paper=new THREE.PlaneGeometry(.3,.197);
  for(var k=0;k<count;k++){
    /* spread round the loop, midway between two lamps, clear of the wisteria tunnel */
    var slot=Math.round((.96+(count>1?k/(count-1)*.86:.43))*slots); while(inArch((slot%slots)/slots)||Math.abs((slot%slots)/slots-HU)<.7/slots)slot++;
    var q=at((slot%slots)/slots), side=k%2?-1:1, x=q.x+q.nx*1.5*side, z=q.z+q.nz*1.5*side, y=height(x,z);
    /* turned towards whoever comes along the path */
    var face=Math.atan2(-q.tx-q.nx*side*.8,-q.tz-q.nz*side*.8), g=new THREE.Group(); g.position.set(x,y,z); g.rotation.set((k%3-1)*.02,face,(k%2?1:-1)*.018); noteGroup.add(g);
    var put3=function(geo,m,px,py,pz){var o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);o.castShadow=o.receiveShadow=true;g.add(o);return o};
    put3(body,paint,0,0,0); var dr=put3(door,paint,-.176,1.305,.222), fg=put3(flag,paint,.207,1.3,-.06);
    var pap=new THREE.Mesh(paper,new THREE.MeshBasicMaterial({map:letterTex,side:THREE.DoubleSide,color:0x8f877e})); pap.position.set(0,1.27,.02); pap.rotation.x=-.18; g.add(pap);
    var sp=function(c,w,h,o,px,py,pz){var s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));s.scale.set(w,h,1);s.position.set(px,py,pz);g.add(s);return s};
    notes.push({x:x,z:z,hx:x,hz:z,y:y,g:g,door:dr,flag:fg,paper:pap,glow:sp(0xff8fbd,1.9,1.9,.3,0,1.35,-.1),beam:sp(0xff9cc6,.7,11,.3,0,4.6,0),inner:sp(0xffc880,.55,.4,0,0,1.31,.1),found:false,armed:true,lit:0,t:-1});
  }
}
function K2(c,i){var v=.85+.3*(i%2);return rgb(c.r*v,c.g*v,c.b*v)}
function foundCount(){var n=0;for(var i=0;i<notes.length;i++)if(notes[i].found)n++;return n}
function closeNote(){if(card){card=null;call('onItemClose')}if(noteOpen<0)return;noteOpen=-1;if(Math.abs(P.tpitch+.17)<.05)P.tpitch=0;call('onNoteClose')}
var mailNear=-1, mailT=0, PV=new THREE.Vector3(), PQ=new THREE.Quaternion();
/* the guide stops at a box until its letter has been read */
function mailWaiting(){return mailNear>=0&&(notes[mailNear].t>=0||(!notes[mailNear].found&&Math.hypot(notes[mailNear].x-P.x,notes[mailNear].z-P.z)<2.05))}
function openMail(i){
  var n=notes[i]; if(!n||n.t>=0||noteOpen>=0||card)return;
  if(!stroll)P.tyaw+=angd(Math.atan2(-(n.x-P.x),-(n.z-P.z)),P.tyaw); P.tpitch=-.17;
  n.t=n.found?.9:0; n.paper.visible=true; focus=null; call('onFocus',null);
  if(AU&&!n.found){AU.hit('bandpass',900,1.2,.16,.12,0);AU.hit('highpass',2600,.6,.05,.25,.1);AU.hit('highpass',4200,.5,.05,.2,.75);AU.chime(PENTA[2],.04,2,.5)}
}
function updateNotes(dt){
  mailNear=-1; var nd=2.5;
  for(var i=0;i<notes.length;i++){
    var n=notes[i], d=Math.hypot(n.x-P.x,n.z-P.z);
    if(d<nd){nd=d;mailNear=i}
    if(noteOpen===i&&d>5)closeNote();
    n.lit+=((n.found?1:0)-n.lit)*(1-Math.exp(-2*dt));
    n.glow.material.opacity=(.3+(still?0:.06*Math.sin(T*1.6+i)))*(1-.75*n.lit); n.beam.material.opacity=.3*(1-n.lit);
    if(n.t>=0){
      /* door swings, the letter slides out, then comes up to be read */
      n.t+=dt; var k=ss(0,.55,n.t), out=ss(.4,.95,n.t), fly=ss(.95,1.65,n.t);
      n.door.rotation.y=-2.05*k-.12*Math.sin(n.t*9)*Math.max(0,.7-n.t)*k; n.inner.material.opacity=.2*k;
      n.paper.position.set(0,1.27+.02*out,.02+.42*out); n.paper.rotation.set(-.18*(1-out)-.5*out*(1-fly),0,0); n.paper.scale.setScalar(1);
      if(fly>0){
        PV.set(0,-.06,-.62).applyQuaternion(camera.quaternion).add(camera.position); n.g.worldToLocal(PV); n.paper.position.lerp(PV,fly);
        n.g.getWorldQuaternion(PQ).invert().multiply(camera.quaternion); n.paper.quaternion.slerp(PQ,fly);
      }
      if(n.t>=1.7){n.t=-1;n.paper.visible=false;if(!n.found){n.found=true;if(AU)[0,4,7].forEach(function(p,k){AU.chime(PENTA[p],.06,2.6,k*.13)})}noteOpen=i;call('onNote',i,foundCount())}
    }
    n.flag.rotation.x+=((n.found?1.45:0)-n.flag.rotation.x)*(1-Math.exp(-5*dt));
    if(n.found&&n.t<0)n.inner.material.opacity=.2;
  }
  /* on a guided walk the box opens by itself after a moment */
  if(stroll&&mailWaiting()&&notes[mailNear].t<0){mailT+=dt;if(mailT>2.2){mailT=0;openMail(mailNear)}}else mailT=0;
}

/* ---------- the fireworks deck ---------- */
var deckNear=false, lightT=0, lookUp=0, moonDim=1, BASEFOG=new THREE.Color(0x0a1028);
function lightFuse(){if(stage.state.t>=0)return;lightT=0;setStroll(false);lookUp=3.5;tune.on=house.state.spin=false;focus=null;call('onFocus',null);stage.start((opt.name||'').trim(),(opt.show.words||'').trim());call('onShow','start')}
/* stop any bangs already booked when the garden is reset */
function hush(){lightT=lookUp=0}
function updateDeck(dt){
  var st=stage.state; if(!st.on)return;
  var near=stage.near(P.x,P.z); if(near!==deckNear){deckNear=near;call('onShow',near?'near':'leave')}
  /* first the crackers on their frame, then the sky */
  if(lookUp>0){var lv=stage.fuse(PV),le=1-Math.exp(-4*dt);lookUp-=dt;if(lookUp>0){P.tyaw+=angd(Math.atan2(-(lv.x-P.x),-(lv.z-P.z)),P.tyaw)*le;P.tpitch+=(Math.atan2(lv.y-P.fy-EYE,Math.hypot(lv.x-P.x,lv.z-P.z))-P.tpitch)*le}else{P.tyaw=P.yaw+angd(FACING,P.yaw);P.tpitch=innerWidth<innerHeight*.8?.5:.43}}
  if(lightT>0&&near){lightT-=dt;if(lightT<=0)lightFuse()}
  if(stage.update(dt,T,still,finaleSeen&&!st.seen&&st.t<0)==='end'){P.tpitch=.06;call('onShow','end')}
  var f=st.flash; scene.fog.color.copy(BASEFOG); if(f>0){scene.fog.color.r+=st.tint[0]*f*.06;scene.fog.color.g+=st.tint[1]*f*.06;scene.fog.color.b+=st.tint[2]*f*.06}
  hemi.intensity=.95+f*.8;
  /* a cloud crosses the moon, so it does not outshine the name */
  moonDim+=((st.t>=0?0:1)-moonDim)*Math.min(1,dt*.9); moon.material.opacity=moonDim; moonHalo.material.opacity=.45*moonDim;
}

/* ---------- photo walk: from picture to picture round the room ---------- */
var tour=null;
function startTour(){
  var fr=house.state.items.filter(function(i){return i.type==='frame'}); if(!fr.length||!house.inside(P))return;
  /* left to right along the back wall, then the wall by the gifts */
  fr.sort(function(a,b){return (a.x>3.5?10+a.z:a.x+(a.y<1.7?.01:0))-(b.x>3.5?10+b.z:b.x+(b.y<1.7?.01:0))});
  setStroll(false); closeNote(); go=null; tour={list:fr,i:-1,hold:0}; tourTo(0);
}
function tourTo(i){
  if(!tour)return; if(i<0)i=0; if(i>=tour.list.length){endTour();P.tpitch=0;return}
  var f=tour.list[i], side=f.x>3.5, st=side?[2.5,f.z+(f.z<0?-.35:.35)]:[Math.max(-2.85,Math.min(3.1,f.x)),-1.75], lx=-P.z, lz=P.x-HX, way=[];
  if(side&&f.z>0&&lz<-.4)way=[[3.32,-1.5],[3.34,-.2]]; else if((!side||f.z<0)&&lx>2.2&&lz>-.3)way=[[3.34,-.2],[3.32,-1.5]];
  else if(!side&&lz>0)way=[[f.x<0?-1.9:1.35,f.x<0?-.9:-1.9]]; else if(side&&f.z<0&&lz>0)way=[[3.1,.8],[3.34,-.2]];
  tour.i=i; tour.way=way.concat([st]); tour.t=0; tour.at=false; tour.item=f; f.used=true;
  call('onTour',{index:f.i,place:i,total:tour.list.length}); call('onLeft',unopened().length);
}
function endTour(){if(tour){tour=null;call('onTour',null)}}

/* ---------- inside the house: what you are looking at, and opening it ---------- */
var focus=null, card=null, cardFar=0, go=null, houseNear=false, tune={on:false,next:0,k:0};
/* three short tunes written for the garden: semitones above C5, null is a rest */
var TUNES=[null,
  {beat:.34,notes:[0,4,7,12,11,7,9,7,4,5,2,null,0,4,7,9,12,9,7,5,4,2,0,null],bass:[-24,-19,-15,-17]},
  {beat:.46,notes:[7,4,0,9,5,2,7,4,11,12,null,null,9,5,0,7,4,0,5,2,-1,0,null,null],bass:[-24,-19,-17,-24]},
  {beat:.58,notes:[4,2,0,null,7,4,2,null,9,7,4,2,0,null,null,null],bass:[-24,-20,-19,-24]}];
function music(dt){
  if(!AU||!AU.song)return;
  var d=Math.hypot(P.x-HX,P.z); AU.song.gain.value+=((tune.on?1:0)*Math.min(1,Math.exp(-(d-4)/5))-AU.song.gain.value)*Math.min(1,dt*3);
  var t=TUNES[opt.house.tune|0]; if(!tune.on||!t)return; tune.next-=dt; if(tune.next>0)return; tune.next+=t.beat;
  var k=tune.k++, n=t.notes[k%t.notes.length]; if(n!==null)AU.chime(523.25*Math.pow(2,n/12),.05,1.7,0,AU.song);
  if(k%3===0)AU.chime(523.25*Math.pow(2,t.bass[Math.floor(k/6)%t.bass.length]/12),.045,2.4,0,AU.song);
}
function describe(it){return {type:it.type,index:it.i,again:it.again,lit:house.state.candles,playing:tune.on}}
function useItem(it){
  if(!it)return; go=null;
  if(it.type==='mail'){openMail(it.i);return}
  if(it.type==='fuse'){lightFuse();return}
  it.used=true;
  if(it.type==='gift'){house.openGift(it.i);if(AU)[0,2,4,7].forEach(function(n,k){AU.chime(PENTA[n]*1.5,.05,2,k*.07)});card=it;call('onItem',{type:'gift',index:it.i})}
  else if(it.type==='jar'){if(AU)AU.chime(PENTA[4]*2,.05,2);card=it;call('onItem',{type:'wish',index:house.nextWish()})}
  else if(it.type==='frame')call('onItem',{type:'frame',index:it.i});
  else if(it.type==='record'){tune.on=!tune.on;tune.next=.1;tune.k=0;house.state.spin=tune.on}
  else if(it.type==='flowers'){if(AU)[7,4,2].forEach(function(n,k){AU.chime(PENTA[n]*2,.035,2,k*.1)});house.puff()}
  else{house.state.candles=!house.state.candles;if(AU){if(house.state.candles)AU.chime(PENTA[2]*2,.04,1.6);else{AU.step(0,3);[0,4,7].forEach(function(n,k){AU.chime(PENTA[n]*2,.05,2.6,.25+k*.12)})}}if(!house.state.candles)house.puff()}
  focus=null; call('onLeft',unopened().length);
}
/* everything worth opening that has not been opened yet, nearest first; the music looks after itself */
function unopened(){
  return house.state.items.filter(function(it){return !it.used&&it.type!=='record'}).sort(function(a,b){
    var d=function(it){var v=house.world(it,V1);return Math.hypot(v.x-P.x,v.z-P.z)};return d(a)-d(b)});
}
function showNext(){var it=unopened()[0];if(it&&house.inside(P)&&!card){setStroll(false);endTour();go={it:it,t:0}}}
function aim(it,ease,low){
  var v=house.world(it,V1);v.y-=low||0;
  var dx=v.x-P.x, dz=v.z-P.z;
  P.tyaw+=angd(Math.atan2(-dx,-dz),P.tyaw)*ease; P.tpitch+=(Math.atan2(v.y-(P.fy+EYE),Math.hypot(dx,dz))-P.tpitch)*ease;
}
/* tap something across the room: walk towards it, look at it, open it */
function pick(px,py){
  function hit(x,y,z){V1.set(x,y,z).project(camera);return V1.z<1&&Math.hypot((V1.x+1)/2*innerWidth-px,(1-V1.y)/2*innerHeight-py)<95}
  if(mailNear>=0&&noteOpen<0&&hit(notes[mailNear].x,notes[mailNear].y+1.3,notes[mailNear].z)){openMail(mailNear);return}
  if(deckNear&&stage.state.t<0){var fv=stage.fuse(PV);if(hit(fv.x,fv.y,fv.z)){lightFuse();return}}
  if(tour)return;
  if(!house.inside(P)||!house.state.entered||card)return;
  var best=null,bd=76;
  house.state.items.forEach(function(it){var v=house.world(it,V1).project(camera);if(v.z>1)return;var d=Math.hypot((v.x+1)/2*innerWidth-px,(1-v.y)/2*innerHeight-py);if(d<bd){bd=d;best=it}});
  if(best){setStroll(false);go={it:best,t:0}}
}
function updateFocus(){
  var st=house.state, f=null;
  if(!paused&&!card&&!go&&!tour&&noteOpen<0){
    if(mailNear>=0&&notes[mailNear].t<0&&(!stroll||!notes[mailNear].found))f={type:'mail',i:mailNear,again:notes[mailNear].found};
    else if(deckNear&&!stroll&&stage.state.t<0)f={type:'fuse',i:0,again:stage.state.seen};
    else if(st.on&&!stroll&&st.entered&&st.light>.6&&house.inside(P)){
      var bs=1e9, fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
      st.items.forEach(function(it){var v=house.world(it,V1),dx=v.x-P.x,dz=v.z-P.z,d=Math.hypot(dx,dz);if(d>it.reach)return;var a=Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/(d||1))));if(a>.75)return;var sc=d*.5+a*2;if(sc<bs){bs=sc;f=it}});
    }
  }
  var key=f?f.type+f.i+st.candles+tune.on+(f.again||''):''; if(key!==(focus?focus.key:'')){focus=f?{it:f,key:key}:null;call('onFocus',f?describe(f):null)}
}
function updateHouse(dt){
  var ev=house.update(dt,T,P,still), st=house.state; music(dt); if(!st.on)return;
  st.fly.forEach(function(b){b.visible=!tour});   /* balloons step aside for the photos */
  if(ev==='open'&&AU){AU.step(0,5);AU.chime(PENTA[0],.04,2.4,.2)}
  if(ev==='surprise'){if(AU)[0,2,4,5,7,5,7].forEach(function(n,k){AU.chime(PENTA[n]*2,.06,2.6,.15+k*.11)});call('onHouse','surprise');call('onLeft',unopened().length);if(opt.house.tune){tune.on=st.spin=true;tune.next=2.4;tune.k=0}}
  var near=house.floor(P.x,P.z)!==null; if(near!==houseNear){houseNear=near;call('onHouse',near?'near':'leave')}
  if(card){var c=house.world(card,V1);var cd=Math.hypot(c.x-P.x,c.z-P.z);if(!cardFar)cardFar=Math.max(4.2,cd+1.2);if(cd>cardFar)closeNote()}else cardFar=0
}

/* ---------- a name written in lights over the pond ---------- */
var skyPts=null;
function freeSkyName(){if(skyPts){scene.remove(skyPts.o);skyPts.o.geometry.dispose();skyPts.o.material.dispose();skyPts=null}}
function showName(){
  var text=(opt.name||'').trim(), font='italic 300 170px "IBM Plex Serif",Georgia,serif';
  var ready=document.fonts&&document.fonts.load?document.fonts.load(font,text||'a').catch(function(){}):Promise.resolve();
  ready.then(function(){if(!disposed)writeName(text,font)});
}
function writeName(text,font){
  freeSkyName();
  var c=document.createElement('canvas'), g=c.getContext('2d'); g.font=font;
  var tw=text?g.measureText(text).width:200, W=Math.ceil(tw+60), H=270; c.width=W; c.height=H;
  g.font=font; g.fillStyle='#fff'; g.textBaseline='middle';
  if(text){g.lineWidth=3;g.strokeStyle='#fff';g.fillText(text,30,H*.5);g.strokeText(text,30,H*.5)}else{heartPath(g,W/2,H/2,80);g.fill()}
  var im=g.getImageData(0,0,W,H).data, px=[];
  for(var y=0;y<H;y+=3)for(var x=0;x<W;x+=3)if(im[(y*W+x)*4+3]>120)px.push([x+Math.random()*2,y+Math.random()*2]);
  for(var i=px.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=px[i];px[i]=px[j];px[j]=t}
  var N=Math.min(px.length,1500); if(!N)return;
  /* stand it out past the bridge, sized to fit the screen, and turn the walker to see it */
  var r=Math.hypot(P.x,P.z)||1, dx=r>.5?P.x/r:1, dz=r>.5?P.z/r:0, DIST=26;
  var wide=2*DIST*Math.tan(baseFov()*Math.PI/360)*camera.aspect*.8, size=Math.min(21/W,wide/W,8.5/H);
  var pos=new Float32Array(N*3), cl=new Float32Array(N*3), from=[], to=[], wait=[];
  for(i=0;i<N;i++){
    var u=(px[i][0]-W/2)*size, v=(H/2-px[i][1])*size, th=Math.random()*6.28, rr=1+Math.random()*3;
    to.push(P.x+dx*DIST-dz*u,14.6+v,P.z+dz*DIST+dx*u);
    from.push(Math.cos(th)*rr,4.5+Math.random()*2.5,Math.sin(th)*rr); wait.push(Math.random()*1.8);
    var m=Math.random(); CC.setRGB(1,.6+.24*m,.46+.36*(1-m)).multiplyScalar(.5+Math.random()*.3); cl[i*3]=CC.r;cl[i*3+1]=CC.g;cl[i*3+2]=CC.b;
  }
  var geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(cl,3));
  var o=new THREE.Points(geo,new THREE.PointsMaterial({map:haloTex,vertexColors:true,size:Math.max(.17,size*13),transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  o.frustumCulled=false; scene.add(o); skyPts={o:o,from:from,to:to,wait:wait,n:N,t:still?99:0};
  setStroll(false); P.tyaw+=angd(Math.atan2(-dx,-dz),P.tyaw); P.tpitch=.36;
  if(AU)[0,2,4,5,7].forEach(function(n,k){AU.chime(PENTA[n],.05,3.6,.5+k*.3)});
}
function updateSkyName(dt){
  if(!skyPts)return; skyPts.t+=dt;
  var p=skyPts.o.geometry.attributes.position;
  for(var i=0;i<skyPts.n;i++){var k=ss(0,1,(skyPts.t-skyPts.wait[i])/3), b=i*3, arc=Math.sin(Math.PI*k)*3, tw=still?0:.035*k;
    p.setXYZ(i,skyPts.from[b]+(skyPts.to[b]-skyPts.from[b])*k+Math.sin(T*1.3+i)*tw,skyPts.from[b+1]+(skyPts.to[b+1]-skyPts.from[b+1])*k+arc+Math.cos(T*1.1+i*1.7)*tw,skyPts.from[b+2]+(skyPts.to[b+2]-skyPts.from[b+2])*k)}
  p.needsUpdate=true;
}

/* ---------- input ---------- */
var started=false, paused=false, keys={}, touch=false, joy={id:null,ox:0,oy:0,x:0,y:0}, look={id:null,x:0,y:0};
function lock(){try{var p=cv.requestPointerLock&&cv.requestPointerLock();if(p&&p.catch)p.catch(function(){})}catch(e){}}
function unlock(){if(document.pointerLockElement===cv)document.exitPointerLock()}
function turn(dx,dy){if(stroll)soff-=dx*.0026;else P.tyaw-=dx*.0026;P.tpitch=Math.max(-1.45,Math.min(1.45,P.tpitch-dy*.0026))}
function letGo(){keys={};joy.id=null;joy.x=joy.y=0;look.id=null;if(opt.stick)opt.stick.style.display='none'}
function setPaused(on){paused=on;if(on){letGo();P.vx=P.vz=0;unlock()}}
function inField(e){var t=e.target;return t&&t.closest&&t.closest('input,textarea,select')}
listen(window,'keydown',function(e){
  if(!started||paused||inField(e)||e.ctrlKey||e.metaKey||e.altKey)return;
  if((noteOpen>=0||card)&&(e.code==='KeyE'||e.code==='Space'||e.code==='Enter')){e.preventDefault();if(!e.repeat)closeNote();return}
  if(focus&&e.code==='KeyE'){if(!e.repeat)useItem(focus.it);return}
  keys[e.code]=true;
  if(e.code==='KeyF'&&!e.repeat)setStroll(!stroll);
  if(e.code==='Space'&&!e.repeat)jump();
  if(e.code==='KeyM'&&!e.repeat)setMuted(!muted);
  if(e.code.indexOf('Arrow')===0||e.code==='Space')e.preventDefault();
});
listen(window,'keyup',function(e){keys[e.code]=false});
listen(window,'blur',function(){keys={}});
var taps={};
listen(cv,'pointerdown',function(e){
  if(!started||paused)return;
  if(document.pointerLockElement===cv){if(focus)useItem(focus.it);else if(card||noteOpen>=0)closeNote();return}
  taps[e.pointerId]={x:e.clientX,y:e.clientY,t:performance.now()};
  if(e.pointerType==='touch'){
    if(!touch){touch=true;call('onTouch')}
    if(e.clientX<innerWidth*.45&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;
      if(opt.stick){opt.stick.style.left=e.clientX+'px';opt.stick.style.top=e.clientY+'px';opt.knob.style.transform='';opt.stick.style.display='block'}return}
  }
  if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;if(e.pointerType==='mouse'&&!tour)lock()}
});
listen(window,'pointermove',function(e){
  if(paused)return;
  if(document.pointerLockElement===cv){turn(e.movementX||0,e.movementY||0);return}
  if(e.pointerId===look.id){turn((e.clientX-look.x)*1.4,(e.clientY-look.y)*1.4);look.x=e.clientX;look.y=e.clientY}
  else if(e.pointerId===joy.id){
    var dx=e.clientX-joy.ox,dy=e.clientY-joy.oy,m=Math.hypot(dx,dy),k=m>48?48/m:1;dx*=k;dy*=k;
    joy.x=dx/48;joy.y=dy/48;if(opt.knob)opt.knob.style.transform='translate('+dx+'px,'+dy+'px)';
  }
});
function up(e){
  var tp=taps[e.pointerId]; delete taps[e.pointerId];
  if(tp&&e.type==='pointerup'&&!paused&&performance.now()-tp.t<400&&Math.hypot(e.clientX-tp.x,e.clientY-tp.y)<10)pick(e.clientX,e.clientY);
  if(e.pointerId===look.id)look.id=null;
  if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;if(opt.stick)opt.stick.style.display='none'}
}
listen(window,'pointerup',up); listen(window,'pointercancel',up);
listen(document,'visibilitychange',function(){if(AU){if(document.hidden)AU.ctx.suspend();else AU.ctx.resume()}});

/* ---------- loop ---------- */
function resize(){var w=innerWidth,h=innerHeight;renderer.setPixelRatio(DPR);renderer.setSize(w,h,false);if(composer){composer.setPixelRatio(DPR);composer.setSize(w,h)}camera.aspect=w/h;camera.updateProjectionMatrix();stage.resize(h*DPR,camera.fov)}
listen(window,'resize',resize); resize();
/* slow device: draw fewer pixels rather than stutter */
var slowMs=0, slowN=0;
function keepSmooth(ms){
  if(!opt.adaptive||!started||ms>400)return; slowMs+=ms; if(++slowN<50)return;
  if(slowMs/slowN>30&&DPR>.75){DPR=Math.max(.75,DPR*.8);resize()} slowMs=slowN=0;
}
var still=matchMedia('(prefers-reduced-motion:reduce)').matches, last=performance.now(), T=0, roamT=0, atHouse=false,
    fp=flies.geometry.attributes.position, pp=petals.geometry.attributes.position;
function frame(now){
  if(disposed)return;
  var ms=now-last, dt=Math.min(.05,ms/1000); last=now; keepSmooth(ms); T+=dt; if(!still)uT.value=T;
  var sn=Math.sin(P.yaw), cs=Math.cos(P.yaw);
  if(!started){ if(!still)P.tyaw+=dt*.04; }
  else if(!paused){
    var f=0,s=0;
    if(keys.KeyW||keys.ArrowUp)f+=1; if(keys.KeyS||keys.ArrowDown)f-=1;
    if(keys.KeyD)s+=1; if(keys.KeyA)s-=1;
    f-=joy.y; s+=joy.x;
    var m=Math.hypot(f,s); if(m>1){f/=m;s/=m}
    if(m>.01){go=null;endTour();if(stroll)setStroll(false)}
    if(stroll){
      guideStep(dt);
      if(keys.ArrowLeft)soff+=dt*1.6; if(keys.ArrowRight)soff-=dt*1.6;
      P.tyaw=sy+soff;
    }else{
      if(keys.ArrowLeft)P.tyaw+=dt*1.9; if(keys.ArrowRight)P.tyaw-=dt*1.9;
      var sp=Math.min(7,(keys.ShiftLeft||keys.ShiftRight?6.2:3)*speedUp), wx=(-sn*f+cs*s)*sp, wz=(-cs*f-sn*s)*sp;
      if(go){var st=house.stand(go.it),gx=st.x-P.x,gz=st.z-P.z,gd=Math.hypot(gx,gz);go.t+=dt;aim(go.it,1-Math.exp(-5*dt));
        if(gd<.2||go.t>2.6){wx=wz=0;if(go.t>.7)useItem(go.it)}else{wx=gx/gd*2.4;wz=gz/gd*2.4;m=1}}
      if(tour){var w=tour.way[0],wx0=HX+w[1]-P.x,wz0=-w[0]-P.z,wd=Math.hypot(wx0,wz0);tour.t+=dt;
        if(wd<(tour.way.length>1?.35:.08)||tour.t>4){if(tour.way.length>1){tour.way.shift();tour.t=0}else{tour.at=true;wx=wz=0}}
        if(!tour.at){var ts=Math.min(2.2*speedUp,wd*4);wx=wx0/wd*ts;wz=wz0/wd*ts;m=1}
        if(tour.way.length<2)aim(tour.item,1-Math.exp(-4*dt),.24);else P.tyaw+=angd(Math.atan2(-wx0,-wz0),P.tyaw)*(1-Math.exp(-3*dt));
        if(tour.at&&!paused){tour.hold+=dt;if(tour.hold>4.6/Math.sqrt(speedUp)){tour.hold=0;tourTo(tour.i+1)}}else tour.hold=0}
      var k=1-Math.exp(-(P.ground?(m>.01?9:12):1.5)*dt);
      P.vx+=(wx-P.vx)*k; P.vz+=(wz-P.vz)*k;
      var nx=P.x+P.vx*dt; if(okGround(nx,P.z))P.x=nx; else P.vx=0;
      var nz2=P.z+P.vz*dt; if(okGround(P.x,nz2))P.z=nz2; else P.vz=0;
      pushOut();
    }
  }
  /* gravity, landing, following the ground */
  var g=groundY(P.x,P.z);
  if(P.ground)P.fy+=(g-P.fy)*(1-Math.exp(-14*dt));
  else{P.vy-=15*dt;P.fy+=P.vy*dt;if(P.fy<=g&&P.vy<0){dip=Math.min(.16,-P.vy*.024);P.fy=g;P.vy=0;P.ground=true}}
  /* head: smoothed look, stride bob, lean into strafes, wider view when running, dip on landing */
  var speed=Math.hypot(P.vx,P.vz), e=1-Math.exp(-(still?60:22)*dt);
  P.yaw+=(P.tyaw-P.yaw)*e; P.pitch+=(P.tpitch-P.pitch)*e;
  if(P.ground)stride+=speed*dt*3.5;
  dip*=Math.exp(-8*dt);
  var amp=still?0:Math.min(1,speed/3), bob=Math.sin(stride)*.03*amp, sway=Math.cos(stride*.5)*.016*amp;
  roll+=((still?0:-(P.vx*cs-P.vz*sn)*.006+sway*.25)-roll)*(1-Math.exp(-8*dt));
  var tf=baseFov()+(innerWidth<innerHeight*.8&&house.inside(P)?16:0)+(tour&&tour.at?-14:0)+(mailNear>=0&&(notes[mailNear].t>=0||noteOpen===mailNear)?-12:0)+(still?0:7*ss(3.3,6,speed)); if(Math.abs(tf-fov)>.02){fov+=(tf-fov)*(1-Math.exp(-5*dt));camera.fov=fov;camera.updateProjectionMatrix();stage.resize(innerHeight*DPR,fov)}
  camera.position.set(P.x+cs*sway,P.fy+EYE+bob-dip+(still?0:Math.sin(T*1.2)*.006),P.z-sn*sway); camera.rotation.set(P.pitch,P.yaw,roll);
  if(P.ground)uP.value.set(P.x,P.fy,P.z); else uP.value.set(999,0,999);
  if(started)uC.value.set(P.x,P.fy,P.z);

  /* footsteps and ambience */
  if(AU&&started){
    var pd=Math.max(0,Math.hypot(P.x,P.z)-14); AU.water.gain.value=.075*Math.exp(-pd/8);
    AU.wind.gain.value=.045+.022*Math.sin(T*.23)+.012*Math.sin(T*.61); AU.leaves.gain.value=.005+.004*Math.sin(T*.37+1);
  }

  if(started){
    /* lanterns kindle as you come near, and stay lit */
    var lc=false;
    for(var li=0;li<lamps.length;li++){var ldx=lamps[li][0]-P.x,ldz=lamps[li][1]-P.z;
      if(!lampOn[li]&&ldx*ldx+ldz*ldz<13*13){lampOn[li]=true;if(AU&&T>1.5)AU.chime(PENTA[(li*3)%8],.022,2.2)}
      var lt=lampOn[li]?1:.4, lv=lampLvl[li]; if(Math.abs(lt-lv)>.003){lv+=(lt-lv)*(1-Math.exp(-1.6*dt));lampLvl[li]=lv;lampGlow.setColorAt(li,CC.setScalar(lv));lc=true;
        lampHalo[li].material.opacity=.06+.3*lv;lampDecal[li].material.opacity=.42*(lv-.4)/.6}}
    if(lc)lampGlow.instanceColor.needsUpdate=true;
    /* stepping stones light under your feet and fade behind you */
    for(var k2=0;k2<stoneList.length;k2++){var so=stoneList[k2],sdx=so.x-P.x,sdz=so.z-P.z,nl=so.l;
      if(P.ground&&sdx*sdx+sdz*sdz<1.1)nl=1; else if(nl>0)nl=Math.max(0,nl-dt*.4);
      if(nl!==so.l){so.l=nl;var e2=nl*nl;so.m.setColorAt(so.i,CC.setRGB(so.r+.22*e2,so.g+.42*e2,so.b+.58*e2));so.m.instanceColor.needsUpdate=true}}
    /* ripples: koi surfacing, petals landing */
    ripT-=dt; if(ripT<=0&&water){ripT=.7+Math.random()*1.3; if(Math.random()<.5){var kk=koiData[Math.floor(Math.random()*koiData.length)];ripple(Math.cos(kk.a)*kk.r,Math.sin(kk.a)*kk.r)}else{var ra=Math.random()*6.28,rr2=5+Math.random()*8.5;ripple(Math.cos(ra)*rr2,Math.sin(ra)*rr2)}}
    if(T>islandCool&&P.x*P.x+P.z*P.z<3.3*3.3){islandCool=T+50;islandMoment();if(!finaleSeen){finaleSeen=true;letterT=2.6}}
    updateNotes(dt); updateHouse(dt); updateDeck(dt); updateFocus();
    if(letterT>0){letterT-=dt;if(letterT<=0)call('onLetter')}
  }
  if(water)water.material.uniforms.uT.value=T;

  /* the moment at the tree */
  if(burstT>=0){
    burstT+=dt; var bp=burst.geometry.attributes.position;
    for(var bi=0;bi<BN;bi++){var b3=bi*3,dr=Math.exp(-.9*dt);burstV[b3]*=dr;burstV[b3+2]*=dr;burstV[b3+1]=burstV[b3+1]*dr-.5*dt;
      bp.setXYZ(bi,bp.getX(bi)+(burstV[b3]+Math.sin(T*1.3+bi)*.3)*dt,Math.max(WATER+.02,bp.getY(bi)+burstV[b3+1]*dt),bp.getZ(bi)+(burstV[b3+2]+Math.cos(T*1.1+bi)*.3)*dt)}
    bp.needsUpdate=true; burst.material.opacity=Math.min(1,burstT*4)*Math.max(0,1-burstT/9);
    var rs2=3.5+burstT*5.2; ring.scale.set(rs2,1,rs2); ring.material.opacity=.7*Math.max(0,1-rs2/14.6); ring.visible=rs2<14.6;
    treeLight.intensity=1.4+2.6*Math.exp(-burstT*.7);
    var any=false;
    for(var fi=0;fi<16;fi++){var fd=floatD[fi];if(!fd.on)continue;any=true;fd.t+=dt;var up2=Math.max(0,fd.t),fs=Math.min(1,Math.max(0,fd.t+2.5)/1.5)*Math.max(0,Math.min(1,(46-fd.y)/8));
      fd.y+=fd.v*dt*Math.min(1,up2*.5);fd.x+=Math.sin(T*.3+fd.p)*.12*dt;fd.z+=Math.cos(T*.27+fd.p)*.12*dt; if(fd.y>46)fd.on=false;
      D.position.set(fd.x,fd.y,fd.z);D.rotation.set(Math.sin(T*.8+fd.p)*.06,fd.p,Math.cos(T*.7+fd.p)*.06);D.scale.setScalar(fs+.0001);D.updateMatrix();floats.setMatrixAt(fi,D.matrix);
      floatHalo[fi].position.set(fd.x,fd.y,fd.z);floatHalo[fi].material.opacity=.4*fs}
    floats.instanceMatrix.needsUpdate=true;
    if(burstT>9){burst.visible=false;if(!any){burstT=-1;floats.visible=false}}
  }

  updateSkyName(dt);

  /* aurora and drifting lanterns */
  sky.material.uniforms.uT.value=still?20:T+20;
  var hp=skyLanH.geometry.attributes.position;
  for(var sI=0;sI<SLN;sI++){var sd=skyLanD[sI],ly;
    if(sd.hov)ly=sd.y+(still?0:Math.sin(T*.4+sd.p)*.35);
    else{if(!still)sd.y+=sd.v*dt;if(sd.y>42){sd.y=.4;var na=Math.random()*6.28,nr=6+Math.sqrt(Math.random())*52;sd.x=Math.cos(na)*nr;sd.z=Math.sin(na)*nr}ly=sd.y}
    var lx=sd.x+Math.sin(T*.13+sd.p)*1.6,lz=sd.z+Math.cos(T*.11+sd.p)*1.6,lf=sd.hov?1:Math.min(1,ly/2)*Math.min(1,(42-ly)/6);
    if(house.state.on&&ly<7.5&&inClear(lx,lz,1))lf=0;   /* none drift through the house */
    D.position.set(lx,ly,lz);D.rotation.set(Math.sin(T*.7+sd.p)*.07,sd.p+T*.05,Math.cos(T*.6+sd.p)*.07);D.scale.setScalar(sd.s*lf+.0001);D.updateMatrix();skyLan.setMatrixAt(sI,D.matrix);
    hp.setXYZ(sI,lx,lf>.4?ly:-60,lz)}
  skyLan.instanceMatrix.needsUpdate=true;hp.needsUpdate=true;

  /* mist drifts */
  for(var mi=0;mi<mist.length;mi++){var ms=mist[mi],mu=ms.userData;ms.position.x=mu.x+Math.sin(T*mu.v+mu.p)*3.5;ms.position.z=mu.z+Math.cos(T*mu.v*.8+mu.p)*3.5}

  /* a shooting star now and then */
  if(shootA<0){shootT-=dt;if(shootT<=0&&!still){shootA=0;var sa=Math.random()*6.28,se=.45+Math.random()*.5;shootP.set(Math.cos(sa)*Math.cos(se),Math.sin(se),Math.sin(sa)*Math.cos(se)).multiplyScalar(760);
      shootD.set(-Math.sin(sa),-.35,Math.cos(sa)).normalize().multiplyScalar(Math.random()<.5?330:-330)}}
  else{shootA+=dt;var sl=shootA/.85; if(sl>=1){shootA=-1;shootT=9+Math.random()*16;shoot.material.opacity=0}
    else{shoot.position.copy(camera.position).add(shootP).addScaledVector(shootD,shootA);
      var q0=V1.copy(shoot.position).project(camera),ax=q0.x,ay=q0.y,q1=V1.copy(shoot.position).addScaledVector(shootD,.05).project(camera);
      shoot.material.rotation=Math.atan2(q1.y-ay,(q1.x-ax)*camera.aspect);shoot.scale.set(95,2.4,1);shoot.material.opacity=Math.sin(Math.PI*sl)*.9}}
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  moon.position.copy(camera.position).addScaledVector(moonDir,820); moonHalo.position.copy(moon.position);
  moonL.target.position.set(Math.round(P.x),0,Math.round(P.z)); moonL.position.copy(moonL.target.position).addScaledVector(moonDir,110);

  roamT-=dt;
  if(roamT<=0){roamT=.25;
    var near=lamps.map(function(l,i){return [(l[0]-P.x)*(l[0]-P.x)+(l[1]-P.z)*(l[1]-P.z),i]}).sort(function(a,b){return a[0]-b[0]}).slice(0,roam.length).map(function(a){return a[1]});
    /* at the house, three of the roaming lights become its lamps */
    atHouse=house.state.on&&Math.hypot(P.x-HX-1,P.z)<(atHouse?11:9.5);
    if(atHouse){for(var hi=0;hi<3;hi++)if(roam[hi].userData.k!==-5){var hl=house.lights[hi];roam[hi].userData.k=-5;roam[hi].intensity=0;roam[hi].distance=hl.d;roam[hi].position.set(hl.x,hl.y,hl.z)}}
    else for(hi=0;hi<3;hi++)if(roam[hi].userData.k===-5){roam[hi].userData.k=-1;roam[hi].distance=12}
    roam.forEach(function(l){if(l.userData.k===-5)return;var k=near.indexOf(l.userData.k);if(k>=0)near.splice(k,1);else l.userData.k=-1});
    roam.forEach(function(l){if(l.userData.k===-1&&near.length){var k=near.shift();l.userData.k=k;l.intensity=0;l.position.set(lamps[k][0],height(lamps[k][0],lamps[k][1])+1.4,lamps[k][1])}});
  }
  for(var r=0;r<roam.length;r++){var want=roam[r].userData.k===-5?house.lights[r].from+(house.lights[r].to-house.lights[r].from)*house.state.light:1.3+(still?0:Math.sin(T*9+r*2.1)*.07);roam[r].intensity+=(want-roam[r].intensity)*Math.min(1,dt*3)}

  for(var j=0;j<FN;j++){var b=j*5,ph=flyBase[b+3],fq=flyBase[b+4];
    if(started){var fx=P.x-flyBase[b],fz=P.z-flyBase[b+2],fd2=fx*fx+fz*fz;if(fd2<120&&fd2>.01){var fl=Math.sqrt(fd2),pull=speed>4.5?-3:(fl>1.8?.45:-.3);flyBase[b]+=fx/fl*pull*dt;flyBase[b+2]+=fz/fl*pull*dt}}
    fp.setXYZ(j,flyBase[b]+Math.sin(T*fq+ph)*1.3,flyBase[b+1]+Math.sin(T*fq*1.7+ph*2)*.5,flyBase[b+2]+Math.cos(T*fq*.8+ph)*1.3)}
  fp.needsUpdate=true;
  for(j=0;j<PN;j++){b=j*4;var y=7.7-((petalBase[b+1]+T*.35)%7.7),p2=petalBase[b+3];
    pp.setXYZ(j,petalBase[b]+Math.sin(T*.6+p2+y)*.5,y,petalBase[b+2]+Math.cos(T*.5+p2*1.3+y)*.5)}
  pp.needsUpdate=true;
  for(j=0;j<koiData.length;j++){var kd=koiData[j];if(!still)kd.a+=kd.v*dt;var ka=kd.a,kr=kd.r+Math.sin(T*.2+kd.p)*.7;
    D.position.set(Math.cos(ka)*kr,WATER-.09,Math.sin(ka)*kr);D.rotation.set(0,Math.atan2(-Math.cos(ka),-Math.sin(ka))+(kd.v<0?Math.PI:0)+Math.sin(T*3+kd.p)*.22,0);D.scale.setScalar(kd.s);D.updateMatrix();koi.setMatrixAt(j,D.matrix)}
  koi.instanceMatrix.needsUpdate=true;

  if(composer)composer.render(); else renderer.render(scene,camera);
  rafId=requestAnimationFrame(frame);
}
setHouse(opt.house); setShow(opt.show); buildNotes(opt.noteCount);
rafId=requestAnimationFrame(frame);

function place(x,z,yaw,pitch){P.x=x;P.z=z;P.fy=groundY(x,z);P.vx=P.vz=P.vy=0;P.ground=true;P.yaw=P.tyaw=yaw;P.pitch=P.tpitch=pitch}

return {
  /* begin walking; guided=true lets the garden lead the way */
  start:function(guided){started=true;paused=false;audioStart();if(guided)setStroll(true);else if(!LOW)lock()},
  /* back to the first stone, every note sealed again */
  reset:function(next){
    if(next)Object.assign(opt,next);
    setStroll(false); letGo(); freeSkyName(); setHouse(opt.house); setShow(opt.show); buildNotes(opt.noteCount); finaleSeen=false; letterT=0; islandCool=0; guide.gone=0; su=U0; started=false; paused=false;
    place(s0.x,s0.z,y0,.02);
  },
  setStroll:setStroll, setMuted:setMuted, setPaused:setPaused, jump:jump, closeNote:closeNote, showName:showName, place:place,
  /* open whatever is being looked at */
  use:function(){if(focus)useItem(focus.it)},
  /* walk to the next thing that has not been opened */
  showNext:showNext,
  /* photo walk: start, step through with tourTo(place), or stop */
  startTour:startTour, tourTo:function(i){if(tour){tour.hold=0;tourTo(i)}}, endTour:endTour,
  /* 1 is a walk, 2 is twice as fast */
  setSpeed:function(k){speedUp=k},
  /* on-screen arrows: 'up', 'down', 'left' or 'right', held or let go */
  press:function(dir,on){keys[{up:'KeyW',down:'KeyS',left:'ArrowLeft',right:'ArrowRight'}[dir]]=on},
  /* hang a photo once it has loaded */
  setPhoto:function(i,img){house.setPhoto(i,img)},
  dispose:function(){
    disposed=true; cancelAnimationFrame(rafId); unlock();
    while(offs.length)offs.pop()();
    try{if(AU)AU.ctx.close()}catch(e){}
    house.dispose(); var texs=[haloTex,letterTex,moonTex];
    scene.traverse(function(o){
      if(o.dispose&&o.isInstancedMesh)o.dispose();
      if(o.geometry)o.geometry.dispose();
      if(o.material){if(o.material.map)texs.push(o.material.map);o.material.dispose()}
    });
    texs.forEach(function(t){t.dispose()});
    if(water)water.dispose(); moonL.shadow.dispose();
    if(composer){composer.passes.forEach(function(p){if(p.dispose)p.dispose()});composer.dispose()}
    renderer.dispose(); try{renderer.forceContextLoss()}catch(e){}
    cv.remove();
  }
};
}

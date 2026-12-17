/*
 * The surprise house: a small lantern-lit home beside the garden path.
 * createHouse(kit) draws the building once; setRoom(config) furnishes it for one person.
 * Local axes: +z is the front door, x runs along the veranda. The group is turned to face the path.
 */
import * as THREE from 'three';
import { drawArt } from './art';

export const HX=-42.2;                       /* where the house stands (world x; world z is 0) */
const FY=.45, WH=2.95, W2=4, D2=3.2, REST=2.4;
export const REST_X=HX+REST;                 /* where the guide stops inside the room */

const STYLES={
  birthday:{rug:'#551a2c',edge:'#d9a860',flags:['#e8809c','#f0c870','#86b8dc','#a0cca0'],cushions:[0xc98a3a,0x8a3a58,0x3f6a8a],decor:'balloons',fly:[0xd86a88,0xe8b860,0x6fa8d0,0x88c0a0]},
  love:{rug:'#6b1733',edge:'#e8b0a0',flags:['#e8809c','#f3c3cf','#c8506e'],cushions:[0xc06078,0x8a2a48,0xd8a0a8],decor:'hearts',fly:[0xc8385c,0xe08098,0xd8506c]},
  friend:{rug:'#16464d',edge:'#f0b860',flags:['#f0a050','#5cb8b0','#f0d070','#e07a6a'],cushions:[0xd08a3a,0x2f8a86,0xc05a4a],decor:'balloons',fly:[0xe89048,0x50b0a8,0xe8c860,0xd86a5a]},
  family:{rug:'#54361c',edge:'#e0c088',flags:['#d8b070','#a8bc88','#e0a080','#c8a8c8'],cushions:[0xb88a4a,0x7a8a58,0xa86a48],decor:'branches',fly:[]}
};
/* picture frames: x, y, z, turn, width, height. Filled in an order that looks balanced with only a few */
const SLOTS=[[-2.05,1.85,-3.15,0,.8,.62],[-3.1,1.6,-3.15,0,.6,.8],[-2.05,1.05,-3.15,0,.7,.52],[2.05,1.85,-3.15,0,.8,.62],[3.1,1.6,-3.15,0,.6,.8],[2.05,1.05,-3.15,0,.7,.52],[3.95,1.65,-1.5,-Math.PI/2,1,.75],[3.95,1.65,.4,-Math.PI/2,1,.75]];
const FILL=[0,3,6,7,1,4,2,5];
const GIFTS=[[1.95,-.1,.62,.5,0x35589a,0xe0b860,.35],[2.7,-.75,.5,.62,0xb03a5c,0xf0d8d0,-.3],[2.05,-1.15,.42,.36,0x3c8a78,0xf0d8a0,.7]];

export function createHouse(K){
var M=K.M,merge=K.merge,vmat=K.vmat,mat=K.mat,glow=K.glow,col=K.col,rgb=K.rgb,vec=K.vec,blob=K.blob,haloTex=K.haloTex,ss=K.ss,rng=K.rng;
var H=new THREE.Group(); H.position.set(HX,0,0); H.rotation.y=Math.PI/2; K.scene.add(H);
var room=null, owned=[], lit=[], r=rng(5);
var red=col(0x8a2a1d), dark=col(0x3a2620), wood=col(0x7a5236), gold=col(0xb08a42), stone=col(0x565869);
var S={on:false,open:0,opening:false,entered:false,light:0,items:[],circles:[],flames:[],centre:null,candles:true,record:null,spin:false,jarLeft:[],confettiT:-1};

function put(geo,m,x,y,z,p){var o=new THREE.Mesh(geo,m);o.position.set(x,y,z);(p||H).add(o);return o}
function ctex(w,h,f){var c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);var t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
function box(L,w,h,d,x,y,z,c,ry,rz){L.push([new THREE.BoxGeometry(w,h,d),M(x,y,z,0,ry||0,rz||0),c])}
/* unlit things follow the room light, so the house is dark until the surprise */
function follow(m,low,list){(list||lit).push({m:m,c:m.color.clone(),o:m.opacity,low:low,sprite:m.isSpriteMaterial||m.isPointsMaterial});return m}
function hal(c,s,o,x,y,z,p,low){var q=new THREE.Sprite(follow(new THREE.SpriteMaterial({map:haloTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}),low==null?1:low,p===room&&room?owned:lit));q.scale.set(s,s,1);q.position.set(x,y,z);(p||H).add(q);return q}

/* ---------- the building ---------- */
(function(){
  var F=[],B=[],i;
  box(B,9.4,.34,8.9,0,.12,.75,stone); box(B,2.8,.2,.6,0,.1,5.45,stone); box(B,2.6,.16,.5,0,0,5.95,stone);
  for(i=0;i<34;i++){var v=.8+r()*.35;box(F,.26,.08,8.4,-4.3+i*.262,FY-.04,.75,rgb(wood.r*v,wood.g*v,wood.b*v))}
  [-W2,-1.35,1.35,W2].forEach(function(x){box(F,.17,WH,.17,x,FY+WH/2,D2,dark);box(F,.17,WH,.17,x,FY+WH/2,-D2,dark)});
  [-W2,W2].forEach(function(x){box(F,.17,WH,.17,x,FY+WH/2,0,dark);box(F,.15,.18,6.5,x,FY+WH-.08,0,dark);box(F,.14,.12,6.5,x,FY+.06,0,dark)});
  box(F,8.2,.2,.18,0,FY+WH-.08,D2,dark);box(F,8.2,.2,.18,0,FY+WH-.08,-D2,dark);box(F,8.2,.12,.14,0,FY+.06,-D2,dark);box(F,8.2,.1,.16,0,FY+2.25,D2,dark);
  for(i=-3;i<=3;i+=2)box(F,.13,.17,6.4,i,FY+WH+.02,0,dark);
  [-4.35,-1.5,1.5,4.35].forEach(function(x){F.push([new THREE.CylinderGeometry(.09,.1,WH,12),M(x,FY+WH/2,4.75),red]);box(F,.5,.12,.14,x,FY+WH-.1,4.75,red)});
  box(F,9,.16,.16,0,FY+WH+.02,4.75,red);
  [-1,1].forEach(function(s){[.28,.75].forEach(function(y){box(F,2.8,.07,.07,s*2.93,FY+y,4.75,red);box(F,.07,.07,1.5,s*4.35,FY+y,4,red)});for(i=0;i<7;i++)box(F,.035,.75,.035,s*(1.75+i*.4),FY+.38,4.75,red)});
  put(merge(F),vmat({roughness:.75}),0,0,0); put(merge(B),vmat({roughness:1}),0,0,0);
  /* walls, with a round moon window at the back */
  var pm=mat(0xc2a284,{side:THREE.DoubleSide}), sh=new THREE.Shape();sh.moveTo(-W2,0);sh.lineTo(W2,0);sh.lineTo(W2,WH);sh.lineTo(-W2,WH);sh.closePath();
  var ho=new THREE.Path();ho.absarc(0,1.42,.95,0,Math.PI*2,true);sh.holes.push(ho); put(new THREE.ShapeGeometry(sh,48),pm,0,FY,-D2);
  var trim=mat(0x4a2c20); put(new THREE.TorusGeometry(.97,.06,10,60),trim,0,FY+1.42,-D2);
  [-.32,.32].forEach(function(x){put(new THREE.BoxGeometry(.03,1.8,.03),trim,x,FY+1.42,-D2)});
  [-1,1].forEach(function(s){put(new THREE.PlaneGeometry(6.4,WH),pm,s*W2,FY+WH/2,0).rotation.y=-s*Math.PI/2});
  /* paper screens */
  var shoji=ctex(256,400,function(g,w,h){var q=g.createRadialGradient(w/2,h*.45,20,w/2,h*.5,h*.65);q.addColorStop(0,'#ffd9a0');q.addColorStop(1,'#d98f4a');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#3a2218';
    for(var a=0;a<=4;a++)g.fillRect(a*(w-8)/4,0,8,h);for(a=0;a<=7;a++)g.fillRect(0,a*(h-8)/7,w,8);g.fillRect(0,h-60,w,60)});
  var sm=follow(new THREE.MeshBasicMaterial({map:shoji,color:0xb0a090,side:THREE.DoubleSide}),.26);
  [-3.33,-2.02,2.02,3.33].forEach(function(x){put(new THREE.PlaneGeometry(1.28,2.2),sm,x,FY+1.1,D2-.02)});
  [-1,1].forEach(function(s){put(new THREE.PlaneGeometry(2.5,.56),sm,s*2.67,FY+2.57,D2)});put(new THREE.PlaneGeometry(2.6,.56),sm,0,FY+2.57,D2);
  S.doors=[-1,1].map(function(s){return put(new THREE.PlaneGeometry(1.34,2.2),sm,s*.66,FY+1.1,D2+.1)});
  /* swept roof with ribbed tiles and lifted corners */
  var N=K.LOW?220:360,Q=16,p=[],c=[],ix=[],ey=FY+WH+.05,eave=[];
  for(var k=0;k<=Q;k++){var t=k/Q,a=5.6+(2.3-5.6)*t,b=4.9+(.06-4.9)*t;
    for(var n=0;n<=N;n++){var u=(n%N)/N*4,e=Math.floor(u),f=(u-e)*2-1,x,z;if(e===0){x=f*a;z=b}else if(e===1){x=a;z=-f*b}else if(e===2){x=-f*a;z=-b}else{x=-a;z=f*b}
      var wv=Math.abs(Math.sin((e%2?z:x)*8.5)), rib=.045*wv, y=ey+2.3*Math.pow(t,1.35)+.6*Math.pow(Math.abs(f),5)*Math.pow(1-t,2)+rib, q=.75+.5*wv-.12*(k%2);
      p.push(x,y,z+.75);c.push(.17*q,.2*q,.3*q);if(k===0&&n<N&&n%3===0)eave.push(vec(x,y-rib-.06,z+.75));
      if(k<Q&&n<N){var m=k*(N+1)+n;ix.push(m,m+1,m+N+1,m+1,m+N+2,m+N+1)}}}
  var rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));rg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));rg.setIndex(ix);rg.computeVertexNormals();
  put(rg,vmat({side:THREE.DoubleSide,roughness:1}),0,0,0);
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(eave,true,'catmullrom',.1),300,.075,6,true),mat(0x8a2a1d),0,0,0);
  var T=[[new THREE.CylinderGeometry(.15,.15,4.8,10),M(0,ey+2.38,.75,0,0,Math.PI/2),col(0x2c3350)]];[-1,1].forEach(function(s){T.push([new THREE.ConeGeometry(.16,.6,10),M(s*2.45,ey+2.65,.75,0,0,-s*.35),gold])});put(merge(T),vmat(),0,0,0);
  put(new THREE.BoxGeometry(8.4,.05,6.6),mat(0x6a4630),0,FY+WH+.1,0);
  /* hanging paper lanterns */
  var lan=ctex(64,64,function(g){var q=g.createLinearGradient(0,0,0,64);q.addColorStop(0,'#c8442a');q.addColorStop(.5,'#ffb060');q.addColorStop(1,'#c8442a');g.fillStyle=q;g.fillRect(0,0,64,64);g.fillStyle='rgba(90,20,10,.5)';for(var y=0;y<64;y+=8)g.fillRect(0,y,64,1.5)});
  var lg=new THREE.SphereGeometry(.24,18,14), lc=merge([[new THREE.CylinderGeometry(.11,.11,.06,12),M(0,.29,0),dark],[new THREE.CylinderGeometry(.11,.11,.06,12),M(0,-.29,0),dark],[new THREE.CylinderGeometry(.006,.006,.4,4),M(0,.48,0),dark],[new THREE.CylinderGeometry(.02,.03,.22,6),M(0,-.43,0),red]]), lcm=vmat();
  var lm=[.6,.12].map(function(low){return follow(new THREE.MeshBasicMaterial({map:lan,color:0xd8d0c8}),low)});
  [[-4.35,2.3,4.95,0],[-2.9,2.3,4.95,0],[2.9,2.3,4.95,0],[4.35,2.3,4.95,0],[-2.3,2.3,.7,1],[2.3,2.3,.7,1]].forEach(function(l){put(lg,lm[l[3]],l[0],FY+l[1],l[2]).scale.y=1.2;put(lc,lcm,l[0],FY+l[1],l[2]);hal(0xff9a50,1.5,.22,l[0],FY+l[1],l[2],H,l[3]?0:.6)});
  /* low table, cabinet, cushions' corner lights */
  var I=[[new THREE.CylinderGeometry(.95,.95,.07,40),M(0,FY+.5,-.7),col(0x7d4a2c)]];[0,1,2,3].forEach(function(k){var a=k*1.57+.78;I.push([new THREE.CylinderGeometry(.05,.035,.48,8),M(Math.cos(a)*.65,FY+.24,-.7+Math.sin(a)*.65),col(0x5a3320)])});
  box(I,.6,.75,1.9,-3.6,FY+.375,-.6,col(0x5d3623));box(I,.02,.6,.88,-3.29,FY+.38,-1.06,col(0x74452c));box(I,.02,.6,.88,-3.29,FY+.38,-.14,col(0x74452c));
  put(merge(I),vmat({roughness:.7}),0,0,0);
  /* fairy lights */
  var fl=[];function string(a,b,sag,n){for(var k=0;k<=n;k++){var t=k/n;fl.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(Math.PI*t)*sag,a[2]+(b[2]-a[2])*t])}}
  string([-3.9,FY+2.8,-3],[0,FY+2.85,-3],.22,18);string([0,FY+2.85,-3],[3.9,FY+2.8,-3],.22,18);string([-3.9,FY+2.8,-3],[-3.9,FY+2.8,3],.35,22);string([3.9,FY+2.8,-3],[3.9,FY+2.8,3],.35,22);string([-3.9,FY+2.75,3],[3.9,FY+2.75,-3],.35,30);string([3.9,FY+2.75,3],[-3.9,FY+2.75,-3],.35,30);
  var fm=new THREE.InstancedMesh(new THREE.SphereGeometry(.025,6,5),follow(glow(0xffd898),.08),fl.length),fp=new Float32Array(fl.length*3);fl.forEach(function(q,k){fm.setMatrixAt(k,M(q[0],q[1],q[2]));fp.set(q,k*3)});H.add(fm);
  var fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fp,3));H.add(new THREE.Points(fg,follow(new THREE.PointsMaterial({map:haloTex,color:0xffb860,size:.26,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),0)));
  /* stepping stones from the path */
  for(i=0;i<5;i++){var g5=blob(.5,2,.16,1.4,i*2.3);g5.scale(1,.16,.75);put(g5,mat(0x3c3c4a),(r()-.5)*.35,.03,6.7+i*.85)}
})();
/* confetti waits out of sight */
var CN=K.LOW?110:190, conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.07,.045),glow(0xffffff,{side:THREE.DoubleSide}),CN), cv=[]; conf.frustumCulled=false; conf.visible=false; H.add(conf);
var DM=new THREE.Object3D(), CC=new THREE.Color();

/* ---------- furnishing ---------- */
function drawFrame(t,cfg){
  var c=t.image,g=c.getContext('2d'),a=c.width,b=c.height;g.fillStyle='#e8d8c4';g.fillRect(0,0,a,b);
  if(cfg.img){var w=a-36,h=b-36,k=Math.max(w/cfg.img.width,h/cfg.img.height),sw=w/k,sh=h/k;g.drawImage(cfg.img,(cfg.img.width-sw)/2,(cfg.img.height-sh)/2,sw,sh,18,18,w,h)}
  else drawArt(g,cfg.art||0,18,18,a-36,b-36);
  t.needsUpdate=true;
}
function emptyRoom(){
  if(!room)return; H.remove(room);
  room.traverse(function(o){if(o.geometry&&!o.isSprite)o.geometry.dispose();if(o.material){if(o.material.map&&o.material.map!==haloTex)o.material.map.dispose();o.material.dispose()}});
  room=null; owned=[];
}
function setRoom(cfg){
  emptyRoom(); room=new THREE.Group(); H.add(room);
  var st=STYLES[cfg.style]||STYLES.birthday, I=[], i, a;
  S.items=[]; S.circles=[[0,-.7,1]]; S.flames=[]; S.candles=true; S.gifts=[]; S.record=null; S.spin=false; S.frames=[]; S.centreKind=cfg.centre; S.jarLeft=[]; S.wishes=cfg.wishes|0;
  function item(type,i,x,y,z,sx,sz,reach,mark){S.items.push({type:type,i:i,x:x,y:FY+y,z:z,sx:sx,sz:sz,reach:reach,used:false,mark:mark?hal(0xffd9a0,.5,.5,x,FY+mark,z,room,0):null})}
  var rug=ctex(512,384,function(g,w,h){g.fillStyle=st.rug;g.fillRect(0,0,w,h);g.strokeStyle=st.edge;g.lineWidth=8;g.strokeRect(22,22,w-44,h-44);g.lineWidth=2;g.strokeRect(38,38,w-76,h-76);g.fillStyle='rgba(255,205,210,.28)';var q=rng(3);for(var k=0;k<40;k++){var x=60+q()*(w-120),y=60+q()*(h-120);for(var n=0;n<5;n++){g.beginPath();g.ellipse(x+Math.cos(n*1.257)*7,y+Math.sin(n*1.257)*7,6,4,n*1.257,0,7);g.fill()}}});
  put(new THREE.PlaneGeometry(4.4,3.2),mat(0xffffff,{map:rug}),0,FY+.012,-.5,room).rotation.x=-Math.PI/2;
  [[-1.45,-.7],[1.0,.75],[-.95,.7]].forEach(function(q,k){I.push([new THREE.SphereGeometry(.34,20,12),M(q[0],FY+.1,q[1],0,0,0,1,.3,1),col(st.cushions[k]).multiplyScalar(.6)])});

  /* on the table */
  var cy=FY+.535, cream=col(0x9c8a7c), pink=col(st.cushions[1]).lerp(col(0xd98aa0),.6);
  function flame(x,y,z,s){var f=put(new THREE.SphereGeometry(.02*s,8,8),follow(glow(0xffd080),.0,owned),x,y,z,room);f.scale.y=1.8;S.flames.push(f,hal(0xffb050,.3*s,.5,x,y,z,room,0))}
  if(cfg.centre==='cake'){
    I.push([new THREE.CylinderGeometry(.42,.42,.02,32),M(0,cy+.01,-.7),col(0x7c7470)],[new THREE.CylinderGeometry(.34,.34,.2,32),M(0,cy+.12,-.7),pink],[new THREE.CylinderGeometry(.345,.345,.04,32),M(0,cy+.22,-.7),cream],[new THREE.CylinderGeometry(.22,.22,.17,32),M(0,cy+.32,-.7),cream]);
    for(i=0;i<14;i++){a=i/14*6.283;I.push([new THREE.SphereGeometry(.035,8,6),M(Math.cos(a)*.31,cy+.245,-.7+Math.sin(a)*.31),cream],[new THREE.SphereGeometry(.028,8,6),M(Math.cos(a)*.2,cy+.41,-.7+Math.sin(a)*.2),pink])}
    for(i=0;i<5;i++){a=i/5*6.283;I.push([new THREE.CylinderGeometry(.011,.011,.14,6),M(Math.cos(a)*.12,cy+.47,-.7+Math.sin(a)*.12),col(0x8fb6d8)]);flame(Math.cos(a)*.12,cy+.57,-.7+Math.sin(a)*.12,1)}
    item('cake',0,0,.95,-.7,0,.95,2.3,1.35);
  }else if(cfg.centre==='candles'){
    [[0,0,.42],[.2,.12,.28],[-.2,.1,.34],[.1,-.2,.22],[-.12,-.18,.26]].forEach(function(q){I.push([new THREE.CylinderGeometry(.065,.07,q[2],16),M(q[0],cy+q[2]/2,-.7+q[1]),cream]);flame(q[0],cy+q[2]+.05,-.7+q[1],1.4)});
    item('candles',0,0,.85,-.7,0,.95,2.3,1.25);
  }else if(cfg.centre==='flowers'){
    I.push([new THREE.LatheGeometry([[0,0],[.12,0],[.17,.12],[.1,.3],[.13,.36]].map(function(q){return new THREE.Vector2(q[0],q[1])}),20),M(0,cy,-.7),col(0x4a6a9a)]);
    var fr=rng(8);for(i=0;i<26;i++){a=fr()*6.283;var fd=fr()*.26,fy=cy+.5+fr()*.28-fd*.4,fx=Math.cos(a)*fd,fz=-.7+Math.sin(a)*fd;I.push(K.seg(vec(0,cy+.3,-.7),vec(fx,fy,fz),.006,.005,col(0x3c6a48),4));
      var pc=col([0xd86a90,0xe8c0cc,0xd8a050,0xb088d0][i%4]);for(var n=0;n<5;n++)I.push([new THREE.SphereGeometry(.035,6,5),M(fx+Math.cos(n*1.257)*.035,fy,fz+Math.sin(n*1.257)*.035,0,0,0,1,.5,1),pc]);I.push([new THREE.SphereGeometry(.018,6,5),M(fx,fy+.012,fz),col(0xd8b050)])}
    item('flowers',0,0,.95,-.7,0,.95,2.3,1.6);
  }

  /* gift boxes with lids that lift */
  for(i=0;i<Math.min(3,cfg.gifts|0);i++){var q=GIFTS[i],w=q[2],h=q[3],c1=col(q[4]),c2=col(q[5]),B=[],Ld=[];
    B.push([new THREE.BoxGeometry(w,h*.86,w),M(0,h*.43,0),c1],[new THREE.BoxGeometry(w*1.02,h*.86,w*.16),M(0,h*.43,0),c2],[new THREE.BoxGeometry(w*.16,h*.86,w*1.02),M(0,h*.43,0),c2]);
    Ld.push([new THREE.BoxGeometry(w*1.08,h*.2,w*1.08),M(0,0,0),c1],[new THREE.BoxGeometry(w*1.1,h*.21,w*.17),M(0,0,0),c2],[new THREE.BoxGeometry(w*.17,h*.21,w*1.1),M(0,0,0),c2]);
    [-1,1].forEach(function(s){Ld.push([new THREE.TorusGeometry(w*.16,w*.045,8,16),M(s*w*.15,h*.24,0,0,0,s*.5),c2])});
    var G=new THREE.Group();G.position.set(q[0],FY,q[1]);G.rotation.y=q[6];room.add(G);put(merge(B),vmat({roughness:.55}),0,0,0,G);var lid=put(merge(Ld),vmat({roughness:.55}),0,h*.92,0,G);
    S.gifts.push({lid:lid,y:h*.92,t:-1,light:hal(0xffe0a0,1.6,0,q[0],FY+h+.15,q[1],room,0)});
    S.circles.push([q[0],q[1],w*.62]); item('gift',i,q[0],h*.7,q[1],[1.55,2.35,1.4][i],[1.05,.6,.85][i],2.3,h+.35)}

  /* cabinet: jar of wishes and record player */
  if(S.wishes){
    put(new THREE.CylinderGeometry(.15,.13,.36,20),mat(0xbfd8e8,{transparent:true,opacity:.32,roughness:.1}),-3.6,FY+.94,-1.2,room);var jr=rng(4);
    for(i=0;i<16;i++)I.push([new THREE.BoxGeometry(.07,.05,.015),M(-3.6+(jr()-.5)*.17,FY+.8+jr()*.24,-1.2+(jr()-.5)*.17,jr()*3,jr()*3,0),col([0xd8a8b8,0xd8c898,0xa0c0d8][i%3])]);
    hal(0xffc0d8,.8,.24,-3.6,FY+.94,-1.2,room,0); item('jar',0,-3.6,.95,-1.2,-2.55,-1.15,2.1,1.35)}
  if(cfg.tune){
    box(I,.5,.1,.6,-3.6,FY+.8,-.15,col(0x7a2a20));I.push([new THREE.CylinderGeometry(.03,.05,.3,10),M(-3.68,FY+.98,-.5),gold],[new THREE.CylinderGeometry(.3,.04,.42,24,1,true),M(-3.5,FY+1.28,-.42,.3,0,-.7),gold]);
    S.record=put(merge([[new THREE.CylinderGeometry(.22,.22,.015,32),M(0,0,0),col(0x141214)],[new THREE.CylinderGeometry(.07,.07,.018,20),M(0,.002,0),col(0xd9a050)],[new THREE.BoxGeometry(.03,.019,.05),M(.1,.002,0),col(0x3a3038)]]),vmat({roughness:.4}),-3.6,FY+.86,-.15,room);
    item('record',0,-3.6,.95,-.15,-2.55,-.1,2.1,1.2)}

  /* pictures on the walls */
  (cfg.frames||[]).slice(0,8).forEach(function(f,k){var s=SLOTS[FILL[k]],t=ctex(512,Math.round(512*s[5]/s[4]),function(){});drawFrame(t,f);
    var g=new THREE.Group();g.position.set(s[0],FY+s[1],s[2]);g.rotation.y=s[3];room.add(g);put(new THREE.BoxGeometry(s[4]+.1,s[5]+.1,.05),mat(0x6a4020),0,0,0,g);put(new THREE.PlaneGeometry(s[4],s[5]),follow(new THREE.MeshBasicMaterial({map:t,color:0xa8a098}),.1,owned),0,0,.03,g);
    S.frames.push({t:t,cfg:f}); var side=s[3]!==0; item('frame',k,s[0],s[1],s[2],side?2.5:s[0]*.95,side?s[2]+.6:-2,2.7,0)});

  /* bunting that spells the message, one flag per written letter */
  var msg=cfg.banner||'', ch=typeof Intl!=='undefined'&&Intl.Segmenter?Array.from(new Intl.Segmenter().segment(msg),function(x){return x.segment}):Array.from(msg), gap=Math.min(.44,7/Math.max(1,ch.length));
  ch.forEach(function(c,k){if(c===' ')return;var u=(k-(ch.length-1)/2)/Math.max(4,ch.length/2),x=(k-(ch.length-1)/2)*gap,z=gap/.44,
    t=ctex(96,120,function(g){g.fillStyle=st.flags[k%st.flags.length];g.beginPath();g.moveTo(0,0);g.lineTo(96,0);g.lineTo(96,92);g.lineTo(48,120);g.lineTo(0,92);g.fill();g.fillStyle='#3b2030';g.font='600 62px Georgia,"Noto Serif Malayalam",serif';g.textAlign='center';g.fillText(c,48,72,88)});
    put(new THREE.PlaneGeometry(.36*z,.45*z),follow(new THREE.MeshBasicMaterial({map:t,transparent:true,color:0xb0a49c,side:THREE.DoubleSide}),.1,owned),x,FY+2.58+u*u*.16,-2.95,room).rotation.z=u*.1});

  /* decorations */
  S.fly=[];
  if(st.decor==='branches')[-3.3,3.3].forEach(function(x,s){var br=rng(20+s);I.push([new THREE.LatheGeometry([[0,0],[.16,0],[.22,.25],[.12,.55],[.15,.62]].map(function(q){return new THREE.Vector2(q[0],q[1])}),20),M(x,FY,-2.55),col(0x5a7a8a)]);
    for(var k=0;k<6;k++){var e=vec(x+(br()-.5)*1,FY+1.4+br()*.7,-2.55+(br()-.5)*.7),b0=vec(x,FY+.55,-2.55);I.push(K.seg(b0,e,.018,.006,dark,5));for(var n=0;n<9;n++){var t=.35+br()*.65;I.push([new THREE.SphereGeometry(.03+br()*.02,6,5),M(b0.x+(e.x-b0.x)*t+(br()-.5)*.1,b0.y+(e.y-b0.y)*t+(br()-.5)*.1,b0.z+(e.z-b0.z)*t+(br()-.5)*.1),col([0xd88aa8,0xe0b0c0][n%2])])}}});
  else{var hg=null;if(st.decor==='hearts'){var s=new THREE.Shape();s.moveTo(0,-.24);s.bezierCurveTo(-.36,.02,-.2,.28,0,.1);s.bezierCurveTo(.2,.28,.36,.02,0,-.24);hg=new THREE.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelSize:.035,bevelThickness:.05,bevelSegments:5,curveSegments:16});hg.translate(0,0,-.03)}
    [[-2.75,2.0,-2.4],[-3.15,2.35,-2.0],[-2.45,2.45,-2.0],[3.05,2.15,-2.3],[3.4,2.4,-1.9],[2.75,2.5,-2.0]].forEach(function(b,k){var g=new THREE.Group();g.position.set(b[0],FY+b[1]-.1,b[2]);room.add(g);var o=put(hg?hg.clone():new THREE.SphereGeometry(.23,24,18),mat(st.fly[k%st.fly.length],{roughness:.3}),0,0,0,g);if(!hg)o.scale.y=1.18;put(new THREE.CylinderGeometry(.003,.003,1.5,3),mat(0xd8c8b8),0,-1,0,g);S.fly.push(g)});
    if(hg)hg.dispose()}
  put(merge(I),vmat({roughness:.7,side:THREE.DoubleSide}),0,0,0,room);
  for(i=0;i<CN;i++)conf.setColorAt(i,CC.set(st.flags[i%st.flags.length]).multiplyScalar(.75));conf.instanceColor.needsUpdate=true;
  room.traverse(shade); S.entered=false; S.open=0; S.opening=false; S.light=0; S.confettiT=-1; conf.visible=false; S.on=cfg.on!==false; H.visible=S.on; relight();
}
function shade(o){if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}}
H.traverse(shade);

/* ---------- where feet can go ---------- */
/* returns the floor height at a world point, or null outside the house */
function floor(x,z){
  if(!S.on)return null; var lz=x-HX, lx=-z;
  if(Math.abs(lx)<4.5&&lz>-3.5&&lz<5.05)return FY;
  if(Math.abs(lx)<1.4&&lz>=5.05&&lz<6.2)return FY*(1-(lz-5.05)/1.15);
  return null;
}
function blocked(x,z){
  if(!S.on)return false; var lz=x-HX, lx=-z, ax=Math.abs(lx);
  if(ax>5||lz<-3.8||lz>5.35)return false;
  if(lz>4.55)return ax>1.3;                                   /* veranda rail, open at the steps */
  if(lz>3.45)return ax>4.1;                                   /* veranda */
  if(lz>2.9)return !(ax<1.05&&S.open>.55);                    /* front wall and the sliding doors */
  return ax>3.65||lz<-2.85||(lx<-2.95&&lz>-1.85&&lz<.65);     /* room, cabinet */
}
function inside(P){var lz=P.x-HX;return S.on&&Math.abs(P.z)<4&&lz<2.75&&lz>-3.3}

/* ---------- each frame ---------- */
var V=new THREE.Vector3();
function relight(){
  var f=function(k){var v=k.low+(1-k.low)*S.light;if(k.sprite)k.m.opacity=k.o*v;else k.m.color.copy(k.c).multiplyScalar(v)};
  lit.forEach(f); owned.forEach(f);
}
function confetti(){S.confettiT=0;conf.visible=true;cv=[];for(var i=0;i<CN;i++){var a=Math.random()*6.283,s=.6+Math.random()*2.6;cv.push({x:(Math.random()-.5)*.6,y:FY+1.6,z:-.4+(Math.random()-.5)*.6,vx:Math.cos(a)*s,vy:1.6+Math.random()*2.2,vz:Math.sin(a)*s,a:Math.random()*6,b:Math.random()*6,w:2+Math.random()*6})}}
/* returns 'open' when the doors start to slide and 'surprise' when the lights come on */
function update(dt,T,P,still){
  if(!S.on)return null; var ev=null, d=Math.hypot(P.x-(HX+D2),P.z), i;
  if(d<5&&!S.opening){S.opening=true;ev='open'}
  if(S.opening&&S.open<1){S.open=Math.min(1,S.open+dt/1.1);var k=ss(0,1,S.open);S.doors[0].position.x=-.66-1.32*k;S.doors[1].position.x=.66+1.32*k}
  else if(!S.opening){S.doors[0].position.x=-.66;S.doors[1].position.x=.66}
  if(!S.entered&&inside(P)){S.entered=true;ev='surprise';confetti()}
  if(S.entered&&S.light<1){S.light=Math.min(1,S.light+dt/1.2);relight()}
  if(S.entered){
    S.items.forEach(function(it,n){if(it.mark){it.mark.material.opacity=it.used?0:S.light*(.42+(still?0:.2*Math.sin(T*2.4+n)));}});
    S.flames.forEach(function(f,n){if(n%2===0)f.scale.y=still?1.8:1.8+.3*Math.sin(T*11+n*2);f.visible=S.candles});
    S.gifts.forEach(function(g){if(g.t<0)return;g.t+=dt;var k=ss(0,1,g.t/.7),b=Math.sin(Math.PI*Math.min(1,g.t/.7));g.lid.position.set(-.42*k,g.y+.28*b+.02*k,.1*k);g.lid.rotation.z=.75*k;g.light.material.opacity=.75*Math.max(0,1-Math.abs(g.t-.5)/1.6)+.12*k});
    if(S.record&&S.spin)S.record.rotation.y-=dt*3.4;
    if(!still)S.fly.forEach(function(g,n){g.rotation.z=Math.sin(T*.8+n)*.05;g.rotation.y=Math.sin(T*.5+n*2)*.4});
  }
  if(S.confettiT>=0&&S.confettiT<9){S.confettiT+=dt;
    for(i=0;i<CN;i++){var c=cv[i];if(c.y>FY+.03){c.vx*=1-1.1*dt;c.vz*=1-1.1*dt;c.vy=Math.max(-.75,c.vy-3.4*dt);c.x=Math.max(-3.8,Math.min(3.8,c.x+c.vx*dt));c.z=Math.max(-3,Math.min(3,c.z+c.vz*dt));c.y=Math.min(FY+2.8,Math.max(FY+.025,c.y+c.vy*dt));c.a+=c.w*dt;c.b+=c.w*.7*dt}else{c.a=-Math.PI/2}
      DM.position.set(c.x,c.y,c.z);DM.rotation.set(c.a,c.b,0);DM.updateMatrix();conf.setMatrixAt(i,DM.matrix)}conf.instanceMatrix.needsUpdate=true}
  return ev;
}
function world(it,v){return (v||V).set(HX+it.z,it.y,-it.x)}

return {
  state:S, setRoom:setRoom, update:update, floor:floor, blocked:blocked, inside:inside, world:world,
  stand:function(it){return {x:HX+it.sz,z:-it.sx}},
  /* round obstacles in world space: [x, z, radius] */
  circles:function(){return S.circles.map(function(c){return [HX+c[1],-c[0],c[2]]})},
  setPhoto:function(i,img){var f=S.frames[i];if(f){f.cfg.img=img;drawFrame(f.t,f.cfg)}},
  /* three warm lights, lent by the garden's lanterns: local position, reach, strength before and after the surprise */
  lights:[[0,FY+2.45,1.3,11,0,1.2],[0,FY+1.9,-1.2,6,0,.25],[0,FY+1.9,4.6,9,.4,.8]].map(function(l){return {x:HX+l[2],y:l[1],z:-l[0],d:l[3],from:l[4],to:l[5]}}),
  openGift:function(i){var g=S.gifts[i];if(g&&g.t<0)g.t=0},
  /* a small second burst, for candles and flowers */
  puff:function(){confetti()},
  nextWish:function(){if(!S.jarLeft.length){for(var i=0;i<S.wishes;i++)S.jarLeft.push(i);S.jarLeft.sort(function(){return Math.random()-.5})}return S.jarLeft.pop()},
  dispose:function(){emptyRoom();H.traverse(function(o){if(o.material&&o.material.map)o.material.map.dispose()})}
};
}

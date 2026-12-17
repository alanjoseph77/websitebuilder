/*
 * The fireworks deck: a small wooden platform at the edge of the pond, a string of firecrackers to light,
 * and a hanabi show that ends with their name in the sky.
 * Every spark is moved by the graphics card from its launch values, so a full sky costs very little.
 */
import * as THREE from 'three';

const ANGLE=.47, FAR=17.6;                          /* where the deck stands, measured from the blossom tree */
export const CX=Math.cos(ANGLE)*FAR, CZ=Math.sin(ANGLE)*FAR;
const DX=-Math.cos(ANGLE), DZ=-Math.sin(ANGLE);     /* the way it faces: over the pond */
const TURN=Math.atan2(DX,DZ), COS=Math.cos(TURN), SIN=Math.sin(TURN);
const TOP=.24, W=2.3, BACK=-1.7, FRONT=1.7;
const local=function(x,z){var a=x-CX,b=z-CZ;return [a*COS-b*SIN,a*DX+b*DZ]};
/* the walk from the bridge path to the deck, as points to pass through */
export const WALK=[[19.6,0],[19.4,3.2],[CX-DX*3.1,CZ-DZ*3.1],[CX-DX*.5,CZ-DZ*.5]];
export const FACING=Math.atan2(-DX,-DZ);
/* ground that plants must leave free */
export function nearDeck(x,z,m){
  if(x*x+z*z<14.9*14.9)return false; var l=local(x,z);
  return (Math.abs(l[0])<W+.5+m&&l[1]>BACK-.9-m&&l[1]<4)||(x>18.4-m*.6&&x<20.6+m*.6&&z>-.2&&z<5.2)||Math.hypot(x-CX+DX*3,z-CZ+DZ*3)<1.4+m*.6;
}

const GOLD=[1,.7,.32], PINK=[1,.42,.66], BLUE=[.4,.66,1], GREEN=[.45,1,.6], VIOLET=[.74,.5,1], RED=[1,.3,.26], WHITE=[1,.94,.84];

export function createDeck(K){
var M=K.M,merge=K.merge,vmat=K.vmat,mat=K.mat,col=K.col,glow=K.glow,haloTex=K.haloTex,LOW=K.LOW;
var G=new THREE.Group(); G.position.set(CX,0,CZ); G.rotation.y=TURN; K.scene.add(G);
var S={on:false,t:-1,seen:false,flash:0,tint:[1,1,1]}, r=K.rng(61);

/* ---------- the deck ---------- */
(function(){
  var L=[],wood=col(0x7a5236),dark=col(0x3a2620),red=col(0x8a2a1d),gold=col(0xb08a42),blk=col(0x1c181a),i;
  function box(w,h,d,x,y,z,c,ry){L.push([new THREE.BoxGeometry(w,h,d),M(x,y,z,0,ry||0,0),c])}
  for(i=0;i<17;i++){var v=.8+r()*.35;box(.265,.06,3.5,-2.2+i*.275,TOP-.03,0,K.rgb(wood.r*v,wood.g*v,wood.b*v))}
  [-1.5,0,1.5].forEach(function(z){box(4.6,.14,.12,0,TOP-.13,z,dark)});
  box(2,.12,.5,0,.06,-2,dark);
  /* low rail towards the water, lacquered like the bridge */
  [-2.25,-.75,.75,2.25].forEach(function(x){box(.09,.8,.09,x,TOP+.4,1.66,red);box(.12,.04,.12,x,TOP+.82,1.66,blk)});
  [.36,.68].forEach(function(y){box(4.6,.06,.06,0,TOP+y,1.66,red)});
  /* poles with a string of lanterns between them */
  [-2.25,2.25].forEach(function(x){L.push([new THREE.CylinderGeometry(.05,.065,3.1,10),M(x,TOP+1.55,-1.6),dark],[new THREE.SphereGeometry(.08,10,8),M(x,TOP+3.14,-1.6),gold]);
    L.push([new THREE.CylinderGeometry(.05,.065,3.1,10),M(x,TOP+1.55,1.6),dark],[new THREE.SphereGeometry(.08,10,8),M(x,TOP+3.14,1.6),gold])});
  /* bench */
  [0,1].forEach(function(k){box(1.6,.05,.17,-1.05,TOP+.42,-1.05+k*.2,wood)});[-1.7,-.4].forEach(function(x){box(.07,.4,.36,x,TOP+.2,-.95,dark)});
  /* frame for the firecrackers */
  [1.15,1.95].forEach(function(x){box(.07,2.25,.07,x,TOP+1.12,.75,dark)});box(1.06,.08,.08,1.55,TOP+2.24,.75,red);box(.9,.06,.5,1.55,TOP+.03,.75,dark);
  /* bamboo launching tubes */
  [[-1.9,1.1,.62],[-1.65,1.2,.5],[-1.78,.88,.42]].forEach(function(q){L.push([new THREE.CylinderGeometry(.085,.085,q[2],14,1,true),M(q[0],TOP+q[2]/2,q[1]),col(0x6a7a3e)],[new THREE.CylinderGeometry(.092,.092,.035,14),M(q[0],TOP+q[2]*.4,q[1]),col(0x4c5a2c)],[new THREE.CylinderGeometry(.078,.078,.02,14),M(q[0],TOP+q[2]-.06,q[1]),blk])});
  var m=new THREE.Mesh(merge(L),vmat({roughness:.75,side:THREE.DoubleSide}));m.castShadow=m.receiveShadow=true;G.add(m);
  /* paper lanterns */
  var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d');g.fillStyle='#ffe2bd';g.fillRect(0,0,64,64);g.fillStyle='#c83a2a';g.fillRect(0,0,64,14);g.fillRect(0,50,64,14);g.fillStyle='rgba(90,30,10,.35)';for(i=0;i<64;i+=7)g.fillRect(0,i,64,1.3);
  var lm=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:0x827970}), lg=new THREE.SphereGeometry(.15,16,12), cord=[];
  [[-2.25,-1.6,2.25,-1.6],[-2.25,-1.6,-2.25,1.6],[2.25,-1.6,2.25,1.6]].forEach(function(q){for(var k=0;k<=12;k++){var t=k/12,x=q[0]+(q[2]-q[0])*t,z=q[1]+(q[3]-q[1])*t,y=TOP+3.05-Math.sin(Math.PI*t)*.32;
    if(k<12){var t2=(k+1)/12;cord.push(K.seg(K.vec(x,y,z),K.vec(q[0]+(q[2]-q[0])*t2,TOP+3.05-Math.sin(Math.PI*t2)*.32,q[1]+(q[3]-q[1])*t2),.008,.008,blk,4))}
    if(k%3===2&&k<12){var o=new THREE.Mesh(lg,lm);o.scale.y=1.2;o.position.set(x,y-.2,z);G.add(o);halo(0xffa860,.9,.16,x,y-.2,z)}}});
  G.add(new THREE.Mesh(merge(cord),vmat()));
  /* sign: hanabi, "fire flowers" */
  var sc=document.createElement('canvas');sc.width=96;sc.height=200;g=sc.getContext('2d');g.fillStyle='#3a2018';g.fillRect(0,0,96,200);g.strokeStyle='#d9a860';g.lineWidth=5;g.strokeRect(6,6,84,188);g.fillStyle='#ffdca8';g.font='600 66px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Sans CJK JP",serif';g.textAlign='center';g.fillText('花',48,88);g.fillText('火',48,164);
  var sign=new THREE.Mesh(new THREE.PlaneGeometry(.36,.75),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),color:0xb0a8a0,side:THREE.DoubleSide}));sign.position.set(-2.25,TOP+1.75,-1.68);sign.rotation.y=Math.PI;G.add(sign);
  for(i=0;i<6;i++){var b=K.blob(.46,2,.16,1.4,i*2.1+3);b.scale(1,.16,.8);var st=new THREE.Mesh(b,mat(0x3c3c4a));var t=i/5,p=t<.5?[19.5,1+t*2*2.4]:[19.5+(CX-DX*2.7-19.5)*(t-.5)*2,3.4+(CZ-DZ*2.7-3.4)*(t-.5)*2];var l=local(p[0],p[1]);st.position.set(l[0],.03,l[1]);st.receiveShadow=true;G.add(st)}
})();
function halo(c,s,o,x,y,z){var q=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));q.scale.set(s,s,1);q.position.set(x,y,z);G.add(q);return q}
var beacon=halo(0xffb070,.9,0,1.55,TOP+5,.75); beacon.scale.set(1,12,1);

/* the string of red crackers, fuse at the bottom */
var CN=44, string=new THREE.InstancedMesh(new THREE.CylinderGeometry(.024,.024,.11,8),mat(0xb02418,{roughness:.6}),CN), at=[], spark=halo(0xffe0a0,.5,0,1.55,TOP+.3,.75);
(function(){for(var i=0;i<CN;i++){var y=TOP+.42+Math.floor(i/2)*.08,s=i%2?1:-1;at.push([1.55+s*.05,y,.75])} G.add(string)})();
function hang(){for(var i=0;i<CN;i++)string.setMatrixAt(i,M(at[i][0],at[i][1],at[i][2],0,i,(i%2?1:-1)*.75));string.instanceMatrix.needsUpdate=true}
var GONE=new THREE.Matrix4().makeScale(0,0,0); hang();

/* ---------- sparks ---------- */
var N=LOW?9000:26000, geo=new THREE.BufferGeometry(), A={}, head=0;
[['position',3],['aV',3],['aC',3],['aA',4],['aB',4]].forEach(function(a){A[a[0]]=new THREE.BufferAttribute(new Float32Array(N*a[1]),a[1]);A[a[0]].setUsage(THREE.DynamicDrawUsage);geo.setAttribute(a[0],A[a[0]])});
for(var q=0;q<N;q++)A.aA.setX(q,-1e5);
var mtl=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uS:{value:600}},
  vertexShader:`attribute vec3 aV;attribute vec3 aC;attribute vec4 aA;attribute vec4 aB;uniform float uT;uniform float uS;varying vec4 vC;
    void main(){
      float t=uT-aA.x-aB.y, life=aA.y, k=aA.z;
      if(t<0.||t>life){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=0.;vC=vec4(0.);return;}
      float e=(1.-exp(-k*t))/k; vec3 p=position+aV*e; p.y-=aA.w*(t-e)/k;
      float f=t/life, a=(1.-pow(f,2.2))*(1.-aB.y*2.2);
      if(aB.z>0.&&f>.5)a*=.35+1.3*step(.45,fract(sin(aB.w*91.+floor(t*13.+aB.w*7.))*437.));
      vC=vec4(mix(vec3(1.,.94,.84),aC,smoothstep(0.,.14,f))*(1.15-.4*f),max(a,0.));
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(1.2,aB.x*(1.-.4*f)*uS/-mv.z);
    }`,
  fragmentShader:`varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),1.35);gl_FragColor=vec4(vC.rgb*vC.a*g,1.);}`});
var sparks=new THREE.Points(geo,mtl); sparks.frustumCulled=false; sparks.visible=false; K.scene.add(sparks);
var now=0;
function emit(x,y,z,vx,vy,vz,c,birth,life,drag,grav,size,tw,lags,gap){
  var sd=Math.random();
  for(var j=0;j<(lags||1);j++){var i=head;head=(head+1)%N;
    A.position.setXYZ(i,x,y,z);A.aV.setXYZ(i,vx,vy,vz);A.aC.setXYZ(i,c[0],c[1],c[2]);A.aA.setXYZW(i,birth,life,drag,grav);A.aB.setXYZW(i,size*(1-j/(lags+1)*.7),j*(gap||0),tw,sd)}
}
function flush(){for(var k in A)A[k].needsUpdate=true}
function dirs(n){var o=[];for(var i=0;i<n;i++){var y=1-2*(i+.5)/n,w=Math.sqrt(1-y*y),a=i*2.39996;o.push([Math.cos(a)*w,y,Math.sin(a)*w])}return o}
var RX=COS, RZ=-SIN;                                  /* "right" as seen from the deck is -local x */
function spot(side,up,far){far=far||38;return [CX+DX*far-RX*side,up,CZ+DZ*far-RZ*side]}

function shell(type,p,c,at0,sc,c2){
  var n=LOW?.62:1, tr=LOW?5:12, gp=LOW?.045:.022; sc=(sc||1)*1.75;
  if(type==='kiku')dirs(Math.round(120*n)).forEach(function(d){var s=17*sc*(.94+Math.random()*.12);emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c,at0,3,1.6,2.8,.62,1,tr,gp)});
  else if(type==='botan'){dirs(Math.round(130*n)).forEach(function(d){var s=16*sc*(.9+Math.random()*.2);emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c,at0,2.4,1.7,2.6,.95,0,2,.04)});dirs(Math.round(50*n)).forEach(function(d){var s=8*sc;emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c2||WHITE,at0,2.2,1.7,2.4,.85,1,2,.04)})}
  else if(type==='yanagi')dirs(Math.round(84*n)).forEach(function(d){var s=12.5*sc*(.8+Math.random()*.35);emit(p[0],p[1],p[2],d[0]*s,d[1]*s+2,d[2]*s,c,at0,4.8,1.05,3.6,.6,1,LOW?6:14,LOW?.07:.032)});
  else if(type==='ring'){var tilt=Math.random()*.8-.4;for(var i=0;i<60*n;i++){var a=i/(60*n)*6.283,s=15*sc,u=Math.cos(a)*s,v=Math.sin(a)*s*.62;emit(p[0],p[1],p[2],-RX*u+DX*Math.sin(a)*s*.7,v+u*tilt,-RZ*u+DZ*Math.sin(a)*s*.7,c,at0,2.7,1.6,2.2,.85,0,3,.04)}dirs(Math.round(54*n)).forEach(function(d){var s=8.5*sc;emit(p[0],p[1],p[2],d[0]*s,d[1]*s,d[2]*s,c2||GOLD,at0,2.4,1.6,2.2,.75,1,2,.04)})}
  else if(type==='heart')for(i=0;i<110*n;i++){a=i/(110*n)*6.283;u=16*Math.pow(Math.sin(a),3)/16;v=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16;s=14*sc;emit(p[0],p[1],p[2],-RX*u*s,v*s,-RZ*u*s,c,at0,3.6,1.8,.9,.85,1,3,.045)}
  else if(type==='senrin')dirs(LOW?9:16).forEach(function(d,k){var q=[p[0]+d[0]*7*sc,p[1]+d[1]*7*sc,p[2]+d[2]*7*sc],cc=[PINK,BLUE,GOLD,GREEN,VIOLET][k%5],b=at0+.5+Math.random()*.6;emit(p[0],p[1],p[2],d[0]*12*sc,d[1]*12*sc,d[2]*12*sc,GOLD,at0,.6,.9,1,.25,0,3,.04);dirs(LOW?12:20).forEach(function(e){emit(q[0],q[1],q[2],e[0]*7.5,e[1]*7.5,e[2]*7.5,cc,b,1.7,1.5,2,.6,1,2,.04)})});
  flashes.push([at0,c,type==='yanagi'||type==='kiku'?1:.7]);
}
var flashes=[];
/* words: each star flies from the middle of the burst to its place in a letter, hangs there, then rains down */
function words(text,at0,up,hold){
  var font='italic 300 150px "IBM Plex Serif",Georgia,"Noto Serif Malayalam",serif', c=document.createElement('canvas'),g=c.getContext('2d');g.font=font;
  var w=Math.ceil(g.measureText(text).width+50);c.width=w;c.height=230;g.font=font;g.textBaseline='middle';g.fillStyle=g.strokeStyle='#fff';g.lineWidth=2;g.fillText(text,25,118);g.strokeText(text,25,118);
  var d=g.getImageData(0,0,w,230).data,px=[],x,y;for(y=0;y<230;y+=3)for(x=0;x<w;x+=3)if(d[(y*w+x)*4+3]>120)px.push([x,y]);
  for(var i=px.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=px[i];px[i]=px[j];px[j]=t}
  /* keep points a little apart so the strokes read as separate stars */
  var cap=LOW?620:1150, gap=Math.sqrt(px.length*9/cap)*.8, keep=[], cell={};
  px.forEach(function(q){if(keep.length>=cap)return;var a=Math.floor(q[0]/gap),b=Math.floor(q[1]/gap),k=a+','+b;if(cell[k])return;cell[k]=1;keep.push(q)});
  var wide=2*38*Math.tan(K.fov()*Math.PI/360)*K.aspect()*.82, size=Math.min(50/w,wide/w,17/230), p=spot(0,up), drag=2.6;
  keep.forEach(function(q){var u=(q[0]-w/2)*size,v=(115-q[1])*size,m=q[0]/w,cc=[.86,.5+.22*(1-m),.3+.42*m];
    emit(p[0],p[1],p[2],(-RX*u)*drag,v*drag,(-RZ*u)*drag,cc,at0+Math.random()*.06,hold+Math.random()*1.1,drag,.36,Math.max(.5,Math.min(.85,size*12)),1,2,.05)});
  dirs(LOW?40:80).forEach(function(e){emit(p[0],p[1],p[2],e[0]*22,e[1]*22,e[2]*22,GOLD,at0,1.5,2,2,.24,0,3,.04)});
  flashes.push([at0,GOLD,1.2]);
}
function rocket(p,at0){                              /* leaves the water's far side and arrives at p after 1.25s */
  var y0=.5,t=1.25,k=.35,e=(1-Math.exp(-k*t))/k,vx=(Math.random()-.5)*1.6;
  emit(p[0]-vx*e,y0,p[2],vx,(p[1]-y0)/e,0,GOLD,at0-t,t,k,0,.36,0,LOW?8:16,.03);
  sound('rise',at0-t-now);
}

/* ---------- sound ---------- */
function sound(kind,delay,far){
  var a=K.audio(); if(!a)return; delay=Math.max(0,delay);
  if(kind==='rise')a.sweep(620,1500,.014,1.1,delay);
  else if(kind==='boom'){a.hit('lowpass',170,.6,.6,1.5,delay+.12);a.hit('bandpass',900,.5,.1,.4,delay+.12);a.thump(70,32,.36,.6,delay+.12)}
  else if(kind==='pop')a.hit('bandpass',1700+Math.random()*1600,.8,.22,.06,delay);
  else if(kind==='crackle')for(var i=0;i<16;i++)a.hit('highpass',3200,.7,.035,.035,delay+Math.random()*1.1);
}

/* ---------- the show ---------- */
var plan=[], popped=0;
function add(t,type,side,up,c,sc,c2){plan.push({t:t,type:type,p:spot(side,up),c:c,sc:sc,c2:c2,up:false})}
function start(name,message){
  S.t=0; popped=0; plan=[]; hang(); sparks.visible=true;
  var t=4.6;
  add(t,'kiku',0,28,GOLD,1.05);add(t+=1.7,'botan',-13,25,PINK,.85,WHITE);add(t+=.7,'botan',13,29,BLUE,.85,GOLD);add(t+=1.7,'ring',-3,29,VIOLET,.95,GOLD);add(t+=1.6,'senrin',8,28,GOLD,1.05);add(t+=1.9,'yanagi',-4,33,GOLD,1.1);add(t+=2.8,'heart',0,28,PINK,1);t+=3.2;
  if(message){plan.push({t:t,words:message,up:false,hold:4.4});t+=5.4;add(t,'kiku',-14,26,GREEN,.8);add(t+.4,'kiku',14,27,VIOLET,.8);t+=2.8}
  if(name)plan.push({t:t,words:name,up:false,hold:6.4});else add(t,'heart',0,29,RED,1.3);
  add(t+2.2,'botan',-19,17,GOLD,.42,WHITE);add(t+2.7,'botan',19,17,PINK,.42,WHITE);add(t+4,'botan',-17,20,BLUE,.42,WHITE);add(t+4.5,'botan',17,20,GREEN,.42,WHITE);t+=7.2;
  /* finale */
  var kinds=['kiku','botan','senrin','kiku','ring','botan','kiku'],cs=[GOLD,PINK,GOLD,BLUE,GREEN,RED,VIOLET];
  for(var i=0;i<(LOW?9:13);i++){add(t,kinds[i%7],(i%2?1:-1)*(2+(i*5.3)%17),22+(i*3.7)%13,cs[i%7],.8,WHITE);t+=.42}
  t+=.9;add(t,'yanagi',-15,31,GOLD,1.05);add(t+.15,'yanagi',15,31,GOLD,1.05);add(t+.3,'yanagi',0,36,GOLD,1.35);
  S.end=t+5;
}
var P0=new THREE.Vector3();
function update(dt,T,still,hint){
  now=T; mtl.uniforms.uT.value=T; beacon.material.opacity=hint?.28+.1*Math.sin(T*2):0;
  S.flash=Math.max(0,S.flash-dt*2.4);
  if(S.t<0)return null; S.t+=dt; var dirty=false;
  /* the crackers go off from the bottom up */
  var fuse=Math.min(1,S.t/.9), want=S.t<.9?0:Math.min(CN,Math.floor((S.t-.9)/2.5*CN));
  spark.material.opacity=S.t<3.5?.9:0; spark.position.y=TOP+.2+.2*fuse+(want/CN)*1.75; spark.scale.setScalar(.35+Math.random()*.3);
  while(popped<want){var a=at[popped];string.setMatrixAt(popped,GONE);string.instanceMatrix.needsUpdate=true;P0.set(a[0],a[1],a[2]);G.localToWorld(P0);
    for(var i=0;i<(LOW?6:11);i++){var an=Math.random()*6.283,s=1+Math.random()*2.6;emit(P0.x,P0.y,P0.z,Math.cos(an)*s,(Math.random()-.2)*2.6,Math.sin(an)*s,i%3?GOLD:WHITE,T,.35+Math.random()*.3,3,5,.07,0,2,.025)}
    for(i=0;i<3;i++){an=Math.random()*6.283;emit(P0.x,P0.y,P0.z,Math.cos(an)*1.6,1+Math.random()*1.6,Math.sin(an)*1.6,RED,T,1.5,2.4,4.5,.035,0,1,0)}
    sound('pop',Math.random()*.04);popped++;dirty=true}
  plan.forEach(function(q){
    if(!q.up&&S.t>q.t-1.35){q.up=true;var b=T+(q.t-S.t);if(b<T)b=T;
      if(q.words){rocket(spot(0,28),b);words(q.words,b,28,q.hold);sound('boom',b-T);sound('crackle',b-T+.5)}
      else{rocket(q.p,b);shell(q.type,q.p,q.c,b,q.sc,q.c2);sound('boom',b-T);if(q.type!=='botan')sound('crackle',b-T+(q.type==='yanagi'?1.8:1))}
      dirty=true}});
  flashes=flashes.filter(function(f){if(T<f[0])return true;if(!still){S.flash=Math.min(1,S.flash+f[2]*.75);S.tint=f[1]}return false});
  if(dirty)flush();
  if(S.t>S.end){S.t=-1;S.seen=true;spark.material.opacity=0;hang();return 'end'}
  return null;
}
return {
  state:S, start:start, update:update,
  set:function(on){S.on=on;S.t=-1;S.seen=false;S.flash=0;flashes=[];plan=[];G.visible=on;sparks.visible=false;for(var i=0;i<N;i++)A.aA.setX(i,-1e5);flush();hang();spark.material.opacity=0},
  stop:function(){S.t=-1},
  resize:function(h,fov){mtl.uniforms.uS.value=h/(2*Math.tan(fov*Math.PI/360))},
  floor:function(x,z){if(!S.on)return null;var l=local(x,z),a=Math.abs(l[0]);if(a<W+.05&&l[1]>BACK-.05&&l[1]<FRONT+.1)return TOP;if(a<1&&l[1]>BACK-.55&&l[1]<=BACK-.05)return TOP*(l[1]-BACK+.55)/.5;return null},
  blocked:function(x,z){if(!S.on)return false;var l=local(x,z),a=Math.abs(l[0]);if(a>W+.35||l[1]>FRONT+.4||l[1]<BACK-.3)return false;if(l[1]<BACK+.15)return a>1;return a>W-.25||l[1]>FRONT-.3||(l[0]>.95&&l[1]>.4&&l[1]<1.1)||(l[0]<-1.5&&l[1]>.65)||(l[0]>-1.95&&l[0]<-.15&&l[1]>-1.35&&l[1]<-.6)},
  near:function(x,z){var l=local(x,z);return S.on&&Math.abs(l[0])<W&&l[1]>BACK-.3&&l[1]<FRONT},
  fuse:function(v){v.set(1.55,TOP+1.2,.75);return G.localToWorld(v)}
};
}

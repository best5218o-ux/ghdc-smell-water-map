import * as THREE from './three.module.min.js';import {OrbitControls} from './OrbitControls.js';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),REC=Q.has('rec');
const D=await (await fetch('data.json')).json();
const SX=295,SY=-93,VX=1.6,HALF=4000;                       // 배출원 위치(m), 높이 강조
const PL=[['화목동',-1458,2103],['응달동',-1478,-463],['수가동',-199,-856],['가락동(부산)',1612,1511],['봉림동(부산)',1852,-180],['죽동동(부산)',149,2908]];
/* ---------- 바람 자료 ---------- */
const V=['wind_speed_10m','wind_direction_10m','shortwave_radiation','cloud_cover'];let W,live=true;
const seoul=()=>new Date(Date.now()+9*36e5);
const get=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}};
const sunEl=(doy,h)=>{const de=.4093*Math.sin(2*Math.PI*(284+doy)/365),la=.61395,ha=(h-12.4)*Math.PI/12;return Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(ha))};
const src=[async()=>{const j=(await get(`https://api.open-meteo.com/v1/forecast?latitude=35.1766&longitude=128.8743&hourly=${V}&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=3`)).hourly;return V.map(v=>j[v].slice(0,49).map(Number))},
 async()=>{const ts=(await get('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=35.1766&lon=128.8743')).properties.timeseries,d0=seoul();d0.setUTCHours(0,0,0,0);const o=V.map(()=>Array(49).fill(null)),y0=Date.UTC(d0.getUTCFullYear(),0,0),doy=(d0-y0)/864e5;
  for(const x of ts){const i=Math.round((Date.parse(x.time)+9*36e5-d0)/36e5);if(i<0||i>48)continue;const q=x.data.instant.details,c=q.cloud_area_fraction,e=Math.max(0,Math.sin(sunEl(doy+Math.floor(i/24),i%24)));[q.wind_speed,q.wind_from_direction,Math.max(0,990*e-30)*(1-.75*Math.pow(c/100,3.4)),c].forEach((z,k)=>o[k][i]=z)}
  for(let i=48;i>=0;i--)for(const a of o)if(a[i]===null)a[i]=a[i+24]??a[i+1]??null;return o}];     // 이미 지난 시각은 내일 같은 시각 예보로 채움
const kk='wx2'+seoul().toISOString().slice(0,13);if(!Q.has('fallback')){try{W=JSON.parse(localStorage.getItem(kk))}catch(e){}for(const f of Q.has('met')?[src[1]]:src){if(W)break;try{const o=await f();if(o.some(a=>a.length<49||a.some(z=>z===null||!isFinite(z))))throw 0;W=o;try{localStorage.setItem(kk,JSON.stringify(o))}catch(e){}}catch(e){}}}
if(!W){live=false;W=V.map(v=>{const a=D.fallback[v].slice();a.push(a[47]);return a})}
$('#src').textContent=live?'오늘과 내일의 실제 바람 예보로 계산':`${D.fallback.date.replaceAll('-','.')}의 실제 바람 기록으로 계산`;
/* ---------- 확산 계산 ---------- */
const TB=[[0,.5,1],[.5,1,2],[1,1.5,2],[2,2.5,3],[2,3,3]],NT=[[4,5],[4,5],[3,4],[3,3],[3,3]];
const stab=(u,r,c)=>{const b=u<2?0:u<3?1:u<5?2:u<6?3:4;return r>20?TB[b][r>=700?0:r>=350?1:2]:NT[b][c<50?1:0]};
const cy=[.22,.16,.11,.08,.06,.04],szf=[x=>.2*x,x=>.12*x,x=>.08*x/Math.sqrt(1+2e-4*x),x=>.06*x/Math.sqrt(1+1.5e-3*x),x=>.03*x/(1+3e-4*x),x=>.016*x/(1+3e-4*x)];
function sig(x,k){const a=Math.floor(k),f=k-a,b=Math.min(5,a+1);x=Math.max(1,x);const s=q=>cy[q]*x/Math.sqrt(1+1e-4*x),y=s(a)*(1-f)+s(b)*f,z=szf[a](x)*(1-f)+szf[b](x)*f;return[Math.hypot(y,90),Math.hypot(z,4)]}
function met(t){t=Math.max(0,Math.min(47.999,t));const i=Math.floor(t),f=t-i,L=(a)=>a[i]*(1-f)+a[i+1]*f;let d=((W[1][i+1]-W[1][i]+540)%360)-180;const u=Math.max(.7,L(W[0])),r=L(W[2]);
 const k0=stab(W[0][i],W[2][i],W[3][i]),k1=stab(W[0][i+1],W[2][i+1],W[3][i+1]);const wd=(W[1][i]+d*f+360)%360,a=(wd+180)*Math.PI/180;return{u,wd,r,k:k0*(1-f)+k1*f,ex:Math.sin(a),ey:Math.cos(a)}}
function conc(m,px,py){const dx=px-SX,dy=py-SY,x=dx*m.ex+dy*m.ey;if(x<=0)return 0;const y=dx*m.ey-dy*m.ex,[a,b]=sig(x,m.k);return Math.exp(-y*y/2/a/a)*Math.exp(-18/b/b)/(Math.PI*m.u*a*b)}
const spread=m=>{let s=0;for(const x of[1000,1500,2000]){const[a,b]=sig(x,m.k);s+=Math.exp(-18/b/b)*Math.sqrt(2*Math.PI)/(Math.PI*m.u*b)/x}return s*1e6};   // 방향과 무관한 주변 도달 정도
const SP=[...Array(48)].map((_,i)=>spread(met(i)));
const now=REC?+(Q.get('now')||10):seoul().getUTCHours()+seoul().getUTCMinutes()/60;
const blk=s=>SP[s]+SP[s+1]+SP[s+2];
let W0=21;const st=now<15.5?0:24,nh=st?0:Math.round(now);let W1=Math.max(st+9,nh);for(let s=W1+1;s<=st+15;s++)if(blk(s)<blk(W1))W1=s;W0=st+21;   // 추천은 가장 가까운 정시부터, 오후 3시 반까지는 오늘
const cut=Math.max(0,Math.round((1-blk(W1)/blk(W0))*100));
let mode=0,fixed=0;                                         // fixed: 조치로 줄어든 배출
const emit=t=>{const s=mode?W1:W0,e=Math.min(1,Math.max(0,Math.min((t-s)*3,(s+3-t)*3)));return(.25+.75*e)*(1-.6*fixed)};
/* ---------- 장면 ---------- */
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,preserveDrawingBuffer:REC,powerPreference:'high-performance'});R.setPixelRatio(REC?1:Math.min(2,devicePixelRatio));
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(42,1,10,16000),O=new OrbitControls(C,R.domElement);O.enableDamping=true;O.maxPolarAngle=1.42;O.minDistance=500;O.maxDistance=7000;O.target.set(500,0,150);
S.fog=new THREE.Fog(0x9fb8c0,4500,10500);const amb=new THREE.HemisphereLight(0xffffff,0x35505a,1),sun=new THREE.DirectionalLight(0xffffff,2);S.add(amb,sun);
const n=D.n,elev=(x,y)=>{const j=Math.max(0,Math.min(n-1.001,(x+HALF)/100)),i=Math.max(0,Math.min(n-1.001,(HALF-y)/100)),a=i|0,b=j|0,p=i-a,q=j-b,e=(r,c)=>D.e[r*n+c];return((e(a,b)*(1-q)+e(a,b+1)*q)*(1-p)+(e(a+1,b)*(1-q)+e(a+1,b+1)*q)*p)*VX};
const g=new THREE.PlaneGeometry(8000,8000,160,160);g.rotateX(-Math.PI/2);{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,elev(p.getX(i),-p.getZ(i)));g.computeVertexNormals()}
const tex=new THREE.TextureLoader().load('ground.jpg',()=>{ready=true});let ready=false;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
const ground=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex}));S.add(ground);
const NC=200,hc=document.createElement('canvas');hc.width=hc.height=NC;const hx=hc.getContext('2d'),hi=hx.createImageData(NC,NC),ht=new THREE.CanvasTexture(hc);ht.colorSpace=THREE.SRGBColorSpace;
const g2=g.clone();g2.translate(0,7,0);const over=new THREE.Mesh(g2,new THREE.MeshBasicMaterial({map:ht,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));over.renderOrder=1;S.add(over);
const bm=new THREE.MeshLambertMaterial({color:0xd8dedb});
function ext(pts,h,base){const s=new THREE.Shape(pts);const e=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});e.rotateX(-Math.PI/2);e.translate(0,base,0);return e}
{const pos=[],nor=[];for(const[h,a]of D.b){const pts=[];for(let i=0;i<a.length;i+=2)pts.push(new THREE.Vector2(a[i],a[i+1]));if(pts.length<3)continue;try{const e=ext(pts,h*VX,elev(a[0],a[1]));pos.push(...e.attributes.position.array);nor.push(...e.attributes.normal.array)}catch(x){}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));S.add(new THREE.Mesh(G,bm))}
{const m=[0,5,8,13],P=[];for(const[w,a]of D.r){for(let i=0;i+3<a.length;i+=2){const x=a[i],y=a[i+1],X=a[i+2],Y=a[i+3],l=Math.hypot(X-x,Y-y)||1,ox=-(Y-y)/l*m[w],oy=(X-x)/l*m[w],h1=elev(x,y)+4,h2=elev(X,Y)+4;const q=[[x+ox,h1,y+oy],[x-ox,h1,y-oy],[X+ox,h2,Y+oy],[X-ox,h2,Y-oy]];for(const k of[0,1,2,2,1,3])P.push(q[k][0],q[k][1],-q[k][2])}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));S.add(new THREE.Mesh(G,new THREE.MeshBasicMaterial({color:0xe9e2cf,transparent:true,opacity:.5,side:2,depthWrite:false})))}
/* 맑은물순환센터: 위성사진으로 배치만 참고한 단순 모형 */
const F=new THREE.Group();S.add(F);const mt=c=>new THREE.MeshLambertMaterial({color:c}),wall=mt(0xf1efe6),pan=mt(0x2b4a66),wat=mt(0x2f6f73),grn=mt(0x4fa36b);
const box=(x,y,w,d,h,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,elev(x,y)+h/2+2,-y);F.add(b)},cyl=(x,y,r,h,m,cap)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,28),m);c.position.set(x,elev(x,y)+h/2+2,-y);F.add(c);if(cap){const w=new THREE.Mesh(new THREE.CylinderGeometry(r-3,r-3,1.5,28),cap);w.position.set(x,elev(x,y)+h+2.6,-y);F.add(w)}};
box(-65,98,52,100,12,wall);for(let i=0;i<4;i++)box(-83+i*13,98,9,94,15,pan);for(const[x,y]of[[55,98],[100,95],[47,55],[92,48]])cyl(x,y,17,9,wall,wat);box(-60,12,62,15,20,wall);box(5,0,46,24,22,wall);
for(const[x,y]of[[8,-45],[33,-45],[5,-82],[30,-82]])cyl(x,y,12,34,wall);cyl(13,-112,9,20,mt(0xffffff));box(88,-38,38,62,11,pan);box(86,-112,40,54,9,wall);
box(196,-62,118,92,12,wall);for(let i=0;i<6;i++)box(148+i*19,-62,13,86,15,pan);box(292,-62,52,92,12,pan);box(372,-72,104,92,12,wall);for(let i=0;i<5;i++)box(332+i*20,-72,14,86,15,pan);
for(const[x,y]of[[165,-135],[220,-140],[274,-145],[212,-187],[269,-190],[338,-155],[388,-160],[332,-198],[380,-205]])cyl(x,y,19,9,wall,wat);
for(const[x,y]of[[270,-243],[303,-250],[272,-280],[305,-285]])cyl(x,y,12,30,grn);cyl(338,-262,9,22,mt(0xffffff));box(138,-195,40,72,24,wall);box(382,-318,62,36,20,wall);box(440,-225,60,26,18,wall);box(248,30,62,34,20,wall);box(330,18,46,32,16,wall);
/* 냄새 입자 */
const N=innerWidth<600?5000:9000,pa=new Float32Array(N*3),pc=new Float32Array(N*4),sd=[];let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647,gau=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.283*rnd());for(let i=0;i<N;i++)sd.push([rnd(),gau(),Math.abs(gau()),rnd()]);
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pa,3));pg.setAttribute('col',new THREE.BufferAttribute(pc,4));
const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{s:{value:1}},vertexShader:`attribute vec4 col;varying vec4 v;uniform float s;void main(){v=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=s*62./-p.z;}`,fragmentShader:`varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d)*v.a;if(a<.004)discard;gl_FragColor=vec4(v.rgb,a);}`});
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=3;S.add(pts);
const ramp=[[0,[255,232,120]],[.35,[255,176,60]],[.65,[243,103,45]],[1,[190,38,72]]],rc=v=>{for(let i=1;i<4;i++)if(v<=ramp[i][0]){const a=ramp[i-1],b=ramp[i],f=(v-a[0])/(b[0]-a[0]);return a[1].map((c,j)=>c+(b[1][j]-c)*f)}return ramp[3][1]};
const REFC=1.3e-4,lev=c=>Math.max(0,Math.min(1,(Math.log10(c/REFC+1e-9)+1.9)/1.9));   // 로그 눈금을 0~1 로
let phase=0,last={};
function plume(m,e,dt){phase+=dt*(.035+.012*m.u);for(let i=0;i<N;i++){const s=(sd[i][0]+phase*(.8+.4*sd[i][3]))%1,x=40+3300*Math.pow(s,1.25),[a,b]=sig(x,m.k),y=sd[i][1]*a+Math.sin(x/330+phase*9)*a*.18,z=sd[i][2]*b*VX;
  const wx=SX+m.ex*x+m.ey*y,wy=SY+m.ey*x-m.ex*y,L=lev(e/(Math.PI*m.u*a*b)),c=rc(L);pa[i*3]=wx;pa[i*3+1]=elev(wx,wy)+8+z;pa[i*3+2]=-wy;const al=Math.abs(wx)>3950||Math.abs(wy)>3950?0:(.035+.4*Math.pow(L,2.4))*Math.min(1,s*14)*Math.min(1,(1-s)*5);pc[i*4]=c[0]/255;pc[i*4+1]=c[1]/255;pc[i*4+2]=c[2]/255;pc[i*4+3]=al}
 pg.attributes.position.needsUpdate=pg.attributes.col.needsUpdate=true}
function heat(m,e){const d=hi.data;for(let i=0;i<NC;i++)for(let j=0;j<NC;j++){const L=lev(e*conc(m,-HALF+(j+.5)*40,HALF-(i+.5)*40)),o=(i*NC+j)*4;if(L<=0){d[o+3]=0;continue}const c=rc(L);d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=Math.min(1,.12+L*1.05)*Math.min(1,L*6)*170}hx.putImageData(hi,0,0);ht.needsUpdate=true}
/* 지명 */
const labs=[['맑은물순환센터',180,-40,1],...PL].map(p=>{const e=document.createElement('div');e.className='lab'+(p[3]?' f':'');e.textContent=p[0];$('#labs').append(e);return{e,x:p[1],y:p[2],f:p[3],v:new THREE.Vector3(p[1],elev(p[1],p[2])+(p[3]?120:50),-p[2])}});
/* 신고 핀 */
const pin=new THREE.Group();{const a=new THREE.Mesh(new THREE.CylinderGeometry(7,7,170,10),new THREE.MeshBasicMaterial({color:0xffffff}));a.position.y=85;const b=new THREE.Mesh(new THREE.SphereGeometry(42,24,16),new THREE.MeshBasicMaterial({color:0xff7a2f}));b.position.y=190;pin.add(a,b)}pin.visible=false;S.add(pin);
let ln=null,rp=null;const hhmm=t=>{const q=Math.round(t*60),h=Math.floor(q/60),m=q%60;return`${String(h%24).padStart(2,'0')}:${String(m).padStart(2,'0')}`},dirs=['북','북동','동','남동','남','남서','서','북서'],dir=a=>dirs[Math.round(((a%360)+360)%360/45)%8],hn=s=>{const h=s%24;return(s>=24?'내일 ':'오늘 ')+(h<12?`오전 ${h}시`:h==12?'낮 12시':h<18?`오후 ${h-12}시`:h<21?`저녁 ${h-12}시`:`밤 ${h-12}시`)};
function report(x,y){const m=met(T),a=lev(emit(T)*conc(m,x,y))>0,h=elev(x,y);pin.position.set(x,h,-y);pin.visible=true;if(ln)S.remove(ln);
 const P=[];for(let i=0;i<=30;i++){const f=i/30,X=x+(SX-x)*f,Y=y+(SY-y)*f;P.push(new THREE.Vector3(X,elev(X,Y)+30+Math.sin(f*Math.PI)*190,-Y))}ln=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),50,7,6),new THREE.MeshBasicMaterial({color:a?0xffd166:0xb9cdd0,transparent:true,opacity:.95}));S.add(ln);
 rp={x,y,a,m,at:Date.now(),t:T,step:1};sheet()}
const CK=['슬러지 탈수·반출 시각 조정','탈취설비 가동 상태 확인','덮개·밀폐 상태 점검'];
function sheet(){const s=$('#sheet');if(!rp){s.hidden=true;return}const d=Math.round(Math.hypot(rp.x-SX,rp.y-SY)/50)*50,k=rp.step;s.hidden=false;
 s.innerHTML=`<h2>신고가 이렇게 처리됩니다</h2><ol><li data-n="1" class="on"><b>신고 접수</b>센터에서 ${d.toLocaleString()}m 지점. 이름과 연락처를 받지 않습니다.</li><li data-n="2" class="on"><b>바람 대조</b>${rp.a?`${dir(rp.m.wd)}풍이 센터 쪽에서 이 지점으로 불고 있습니다. 시설 점검 대상입니다.`:`이 시각 바람은 ${dir(rp.m.wd)}풍으로 센터에서 오는 방향이 아닙니다. 다른 원인도 함께 확인합니다.`}</li><li data-n="3" class="${k>1?'on':''}"><b>담당자 조치</b>${k==1?CK.map((c,i)=>`<label class="ck"><input type="checkbox" value="${i}" ${i<2?'checked':''}>${c}</label>`).join('')+'<button class="pri" id="go">조치 기록하기</button>':rp.done.join(', ')}</li><li data-n="4" class="${k>1?'on':''}"><b>결과 공개</b>${k>1?`신고부터 조치 공개까지 ${rp.sec}초. 실제 운영에서는 이 결과를 시민 누구나 봅니다.`:'조치를 기록하면 바로 공개됩니다.'}</li></ol><button id="sx" style="width:100%;margin-top:8px">닫기</button>`;
 if(k==1)$('#go').onclick=()=>{const c=[...s.querySelectorAll('input:checked')].map(i=>CK[+i.value]);if(!c.length)return;rp.done=c;rp.sec=REC?+(Q.get('sec')||9):Math.max(1,Math.round((Date.now()-rp.at)/1000));rp.step=2;fixT=1;sheet();say('go')};
 $('#sx').onclick=()=>{rp=null;pin.visible=false;if(ln)S.remove(ln);ln=null;fixT=0;sheet()}}
let fixT=0,picking=false;
/* ---------- 소리(기본 꺼짐) ---------- */
let ac=null,mg=null,son=false,vs=null;const bf={},snd=n=>bf[n]||(bf[n]=fetch('snd/'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((o,x)=>ac.decodeAudioData(b,o,x))).catch(e=>{delete bf[n];throw e}));
async function say(n){if(!son)return;try{const b=await snd(n);if(!son)return;if(vs){vs.onended=null;vs.stop()}const v=vs=ac.createBufferSource();v.buffer=b;v.connect(ac.destination);mg.gain.setTargetAtTime(.3,ac.currentTime,.15);v.onended=()=>{vs=null;mg.gain.setTargetAtTime(.9,ac.currentTime,.4)};v.start()}catch(e){}}
async function sound(){const b=$('#sd');son=!son;b.textContent=son?'소리 끄기':'소리 켜기';b.setAttribute('aria-pressed',son);if(!son){if(vs){vs.onended=null;vs.stop();vs=null}if(ac)ac.suspend();return}
 try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.gain.value=.9;mg.connect(ac.destination)}await ac.resume();say('on');if(!sound.m){sound.m=1;const u=await snd('bgm'),m=ac.createBufferSource();m.buffer=u;m.loop=true;m.connect(mg);m.start()}else mg.gain.value=.9}catch(e){sound.m=0}}
$('#sd').onclick=sound;document.addEventListener('visibilitychange',()=>{if(ac&&son)document.hidden?ac.suspend():ac.resume()});
/* ---------- 조작 ---------- */
let T=REC?now:Math.floor(now*4)/4,playing=false,touched=false;const hv=$('#heat').getContext('2d');
function strip(){const w=960,mx=Math.max(...SP),mn=Math.min(...SP);for(let i=0;i<48;i++){const L=(Math.log(SP[i])-Math.log(mn))/(Math.log(mx)-Math.log(mn)||1);hv.fillStyle=`rgb(${rc0(L)})`;hv.fillRect(i*w/48,0,w/48+1,28)}const s=mode?W1:W0;hv.strokeStyle='#fff';hv.lineWidth=5;hv.strokeRect(s*w/48+2,2.5,3*w/48-4,23)}
const rc0=v=>{const a=[[45,140,120],[240,190,80],[214,74,60]],i=v<.5?0:1,f=(v-i*.5)*2;return a[i].map((c,j)=>Math.round(c+(a[i+1][j]-c)*f))};
function ui(){$('#w0').innerHTML=`${hn(W0)}에 작업하면<small>비교용 예시</small>`;$('#w1').innerHTML=`${hn(W1)}에 작업하면<small>바람 예보로 고른 추천 시각</small>`;$('#w0').setAttribute('aria-pressed',!mode);$('#w1').setAttribute('aria-pressed',!!mode);
 $('#out').innerHTML=mode?`같은 작업, 주변 냄새 영향 <strong>${cut}% 감소</strong>`:'작업 시각을 바꾸면 얼마나 줄어들까요?';strip()}
const setMode=m=>{mode=m;ui()};$('#w0').onclick=()=>{setMode(0);T=W0+1.5;say('w0')};$('#w1').onclick=()=>{setMode(1);T=W1+1.5;say('w1')};
$('#t').oninput=e=>{T=+e.target.value;playing=false;pb()};const pb=()=>{$('#play').textContent=playing?'❚❚':'▶';$('#play').setAttribute('aria-label',playing?'멈춤':'재생')};$('#play').onclick=()=>{playing=!playing;if(T>47)T=0;pb()};
$('#rep').onclick=()=>{picking=!picking;if(picking)say('rep');$('#tip').hidden=!picking;$('#info').hidden=true};$('#ib').onclick=()=>{$('#info').hidden=!$('#info').hidden};$('#ix').onclick=()=>{$('#info').hidden=true};
const ray=new THREE.Raycaster();let dn=null;R.domElement.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY];touched=true});R.domElement.addEventListener('pointerup',e=>{if(!picking||!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>8)return;ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),C);const h=ray.intersectObject(ground)[0];if(!h)return;picking=false;$('#tip').hidden=true;playing=false;pb();report(h.point.x,-h.point.z);say('chk')});
function size(){const w=innerWidth,h=innerHeight,dk=$('#dock').offsetHeight;R.setSize(w,h,false);C.aspect=w/h;C.fov=w<h?58:42;C.setViewOffset(w,h+dk*.7,0,dk*.7*.95,w,h);C.updateProjectionMatrix();pm.uniforms.s.value=h*R.getPixelRatio()}
addEventListener('resize',size);
const night=new THREE.Color(0x0a1822),day=new THREE.Color(0xa9c6cf),dusk=new THREE.Color(0x5b5f70),bg=new THREE.Color();
let ang=2.55,dist=innerWidth<innerHeight?5200:4300,htick=0;const setCam=()=>{C.position.set(O.target.x+Math.sin(ang)*dist*.86,dist*.56,O.target.z+Math.cos(ang)*dist*.86)};setCam();
function frame(dt){if(playing){T+=dt*1.6;if(T>=47.9){T=47.9;playing=false;pb()}}fixed+=(fixT-fixed)*Math.min(1,dt*1.5);
 if(!touched&&!REC){ang+=dt*.03;setCam()}O.update();
 const m=met(T),e=emit(T),h=T%24,sl=Math.max(0,Math.min(1,Math.sin((h-6.8)/10.6*Math.PI)*1.8)),d=h>6.2&&h<18.2?Math.max(.0,sl):0;bg.copy(night).lerp(dusk,Math.min(1,d*2.4)).lerp(day,Math.max(0,d*1.6-.6));S.background=bg;S.fog.color.copy(bg);amb.intensity=.55+1.15*d;sun.intensity=.15+1.6*d;const sa=(h-12.3)/12*Math.PI;sun.position.set(-Math.sin(sa)*3000,1200+1800*d,1800);sun.color.setHSL(.1,.5*(1-d)+.05,.8);
 plume(m,e,dt);if((htick+=dt)>.05||REC){htick=0;heat(m,e)}
 const good=spread(m)<Math.sqrt(Math.max(...SP)*Math.min(...SP));$('#time').textContent=(T>=24?'내일 ':'오늘 ')+hhmm(T);$('#wind').innerHTML=`<b class="${good?'good':'bad'}">${good?'냄새가 위로 흩어지는 시간':'냄새가 낮게 깔리는 시간'}</b><br>${dir(m.wd)}풍 ${m.u.toFixed(1)}m/s, 냄새는 ${dir(m.wd+180)}쪽으로 갑니다`;
 $('#th').style.left=T/48*100+'%';if(document.activeElement!==$('#t'))$('#t').value=T;
 C.updateMatrixWorld();const v=new THREE.Vector3();for(const l of labs){v.copy(l.v).project(C);const on=v.z<1&&Math.abs(v.x)<1&&v.y<.86&&v.y>-1;l.e.style.display=on?'':'none';l.e.style.left=(v.x+1)/2*innerWidth+'px';l.e.style.top=(1-v.y)/2*innerHeight+'px';if(!l.f)l.e.classList.toggle('hit',lev(e*conc(m,l.x,l.y))>.12)}
 R.render(S,C)}
size();ui();pb();
if(REC){window.api={frame,setT:v=>T=v,getT:()=>T,play:v=>{playing=v;pb()},mode:setMode,cam:(a,d,x,z)=>{ang=a;dist=d;if(x!==undefined)O.target.set(x,0,z);setCam()},report,W0,W1,cut,SP,ready:()=>ready,met,live};size()}
else{let p=performance.now();const loop=c=>{frame(Math.min(.1,(c-p)/1000));p=c;requestAnimationFrame(loop)};requestAnimationFrame(loop)}

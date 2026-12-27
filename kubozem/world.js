// Мир: шум, генерация, свет, вода, построение сеток
const H=96,SEA=40,CS=16,CV=CS*CS*H;
let PERM=new Uint8Array(512),SEED=1;
function setSeed(s){SEED=s|0;const r=rng(s),p=Array.from({length:256},(_,i)=>i);for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PERM[i]=p[i&255]}
const fd=t=>t*t*t*(t*(t*6-15)+10),g2=(h,x,y)=>{switch(h&7){case 0:return x+y;case 1:return x-y;case 2:return-x+y;case 3:return-x-y;case 4:return 1.41*x;case 5:return-1.41*x;case 6:return 1.41*y;default:return-1.41*y}};
function n2(x,y){const X=Math.floor(x),Y=Math.floor(y),a=X&255,b=Y&255;x-=X;y-=Y;const u=fd(x),v=fd(y),A=PERM[a]+b,B=PERM[a+1]+b;return lerp(lerp(g2(PERM[A],x,y),g2(PERM[B],x-1,y),u),lerp(g2(PERM[A+1],x,y-1),g2(PERM[B+1],x-1,y-1),u),v)}
const g3=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return(h&1?-u:u)+(h&2?-v:v)};
function n3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=X&255,b=Y&255,c=Z&255;x-=X;y-=Y;z-=Z;const u=fd(x),v=fd(y),w=fd(z),p=PERM,A=p[a]+b,AA=p[A&511]+c,AB=p[A+1&511]+c,B=p[a+1]+b,BA=p[B&511]+c,BB=p[B+1&511]+c;
 return lerp(lerp(lerp(g3(p[AA],x,y,z),g3(p[BA],x-1,y,z),u),lerp(g3(p[AB],x,y-1,z),g3(p[BB],x-1,y-1,z),u),v),lerp(lerp(g3(p[AA+1],x,y,z-1),g3(p[BA+1],x-1,y,z-1),u),lerp(g3(p[AB+1],x,y-1,z-1),g3(p[BB+1],x-1,y-1,z-1),u),v),w)}
const fbm=(x,y,o)=>{let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=n2(x,y)*a;t+=a;a*=.5;x*=2.03;y*=2.03}return s/t};
const h2=(x,z,k=0)=>{let h=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(SEED+k,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const sst=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const PLAIN=0,FOREST=1,BIRCH=2,DESERT=3,SNOW=4,MOUNT=5,BIOME=['Равнина','Дубовый лес','Березняк','Пустыня','Снежная тайга','Горы'];
function column(x,z){const c=fbm(x/330,z/330,3),t=n2(x/420+91,z/420-37)+n2(x/60,z/60)*.06,w=n2(x/250-55,z/250+71),m=sst(.08,.42,n2(x/290+50,z/290+13)),hl=fbm(x/75+9,z/75,3);
 let h=46+c*17+hl*6+m*(10+(1-Math.abs(n2(x/95,z/95+40)))*26*m);const rv=Math.abs(n2(x/240+7,z/240-19)),q=1-sst(.025,.1,rv);h=lerp(h,Math.min(h,35),q*(1-m*.8));
 h=clamp(h|0,10,H-12);const b=m>.65&&h>62?MOUNT:t>.27?DESERT:t<-.27?SNOW:w>.05?FOREST:w<-.2?BIRCH:PLAIN;return h|b<<8}
const treeAt=(x,z)=>{const cx=Math.floor(x/5),cz=Math.floor(z/5);if(cx*5+(h2(cx,cz,1)*4|0)!==x||cz*5+(h2(cx,cz,2)*4|0)!==z)return 0;const q=column(x,z),h=q&255,b=q>>8;if(h<=SEA+1||h>76)return 0;if(n2(x/40+300,z/40)>.1)return 0;const d=[.06,.72,.62,.18,.5,.1][b];return h2(x,z,3)<d?q:0};

const chunks=new Map(),ckey=(x,z)=>(x+32768)*65536+z+32768;let lastC=null,lastK=-1;
const chunk=(cx,cz)=>{const k=ckey(cx,cz);if(k===lastK)return lastC;const c=chunks.get(k);if(c){lastK=k;lastC=c}return c};
let EDITS={},TES=new Map();const tkey=(x,y,z)=>x+','+y+','+z;
const get=(x,y,z)=>{if(y<0)return ID.bedrock;if(y>=H)return 0;const c=chunk(x>>4,z>>4);return c?c.b[x&15|(z&15)<<4|y<<8]:0};
const lightAt=(x,y,z)=>{if(y>=H)return 240;if(y<0)return 0;const c=chunk(x>>4,z>>4);return c?c.l[x&15|(z&15)<<4|y<<8]:240};

function generate(cx,cz){const b=new Uint8Array(CV),ox=cx*16,oz=cz*16,col=new Int32Array(256),c={cx,cz,b,l:new Uint8Array(CV),hm:new Uint8Array(256),lit:false,dirty:true,mesh:null,ne:0};
 for(let z=0;z<16;z++)for(let x=0;x<16;x++)col[z<<4|x]=column(ox+x,oz+z);
 const NX=5,NY=25,A=new Float32Array(NX*NX*NY),B=new Float32Array(NX*NX*NY),C=new Float32Array(NX*NX*NY);
 for(let j=0;j<NY;j++)for(let k=0;k<NX;k++)for(let i=0;i<NX;i++){const x=ox+i*4,y=j*4,z=oz+k*4,q=i+k*5+j*25;A[q]=n3(x/27,y/17,z/27);B[q]=n3(x/27+80,y/17+40,z/27+9);C[q]=n3(x/46+30,y/22,z/46-60)}
 const tri=(a,x,y,z)=>{const i=x>>2,j=y>>2,k=z>>2,u=(x&3)/4,v=(y&3)/4,w=(z&3)/4,q=i+k*5+j*25;return lerp(lerp(lerp(a[q],a[q+1],u),lerp(a[q+5],a[q+6],u),w),lerp(lerp(a[q+25],a[q+26],u),lerp(a[q+30],a[q+31],u),w),v)};
 const r=rng(Math.imul(cx,73856093)^Math.imul(cz,19349663)^SEED);
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){const q=col[z<<4|x],h=q&255,bi=q>>8,wx=ox+x,wz=oz+z,ent=n2(wx/40+300,wz/40)>.2,sea=h<SEA+3,i0=z<<4|x,beach=h<=SEA+1;
  const dep=3+(h2(wx,wz,5)*2|0);
  for(let y=0;y<=h;y++){let v=ID.stone;if(y===0||y<3&&r()<.5)v=ID.bedrock;else{
    if(y>h-dep){v=bi===DESERT?ID.sand:beach?ID.sand:bi===MOUNT&&h>66?ID.stone:ID.dirt;if(y===h&&v===ID.dirt)v=bi===SNOW?ID.snowGr:ID.grass;if(bi===MOUNT&&h>74&&y===h)v=ID.snow}else if(bi===DESERT&&y>h-dep-4)v=ID.sstone;
    if(!(sea&&y>h-6)&&(y<h-3||ent)&&y>2){const a=tri(A,x,y,z),d=tri(B,x,y,z);if(a*a+d*d<.011||y<34&&tri(C,x,y,z)>.42)v=y<9?ID.lava:0}}
   b[i0|y<<8]=v}
  for(let y=h+1;y<=SEA;y++)b[i0|y<<8]=y===SEA&&bi===SNOW?ID.ice:ID.water;
  const top=b[i0|h<<8];if(h>SEA&&h<H-4){const p=r();if(top===ID.grass){const d=bi===PLAIN?.16:.08;if(p<d)b[i0|h+1<<8]=ID.tgrass;else if(p<d+.012)b[i0|h+1<<8]=[ID.flR,ID.flY,ID.flB][r()*3|0]}else if(top===ID.sand&&bi===DESERT&&p<.008){const n=1+(r()*3|0);for(let k=1;k<=n;k++)b[i0|h+k<<8]=ID.cactus}}}
 const vein=(id,n,ym,s)=>{for(let i=0;i<n;i++){let x=r()*16|0,y=2+r()*ym|0,z=r()*16|0;for(let k=0;k<s;k++){const q=x|z<<4|y<<8;if(b[q]===ID.stone)b[q]=id;const d=r()*6|0;x=clamp(x+(d===0)-(d===1),0,15);y=clamp(y+(d===2)-(d===3),2,H-1);z=clamp(z+(d===4)-(d===5),0,15)}}};
 vein(ID.dirt,3,60,16);vein(ID.gravel,3,60,16);vein(ID.oreCoal,15,74,9);vein(ID.oreIron,13,52,6);vein(ID.oreGold,4,24,6);vein(ID.oreDia,3,14,5);
 // деревья, в том числе из соседних чанков
 const put=(x,y,z,id,soft)=>{x-=ox;z-=oz;if(x<0||z<0||x>15||z>15||y>=H-1)return;const q=x|z<<4|y<<8;if(!soft||!b[q]||b[q]===ID.tgrass)b[q]=id};
 for(let z=oz-3;z<oz+19;z++)for(let x=ox-3;x<ox+19;x++){const q=treeAt(x,z);if(q&&(q>>8)!==DESERT)tree(x,(q&255)+1,z,q>>8,put)}
 // заброшенный дом с сундуком
 if(h2(cx,cz,9)<.022){const q=col[7<<4|7],y=q&255;let ok=y>SEA+2&&(q>>8)!==MOUNT;for(const i of[0,15,240,255])if(Math.abs((col[i]&255)-y)>3)ok=false;if(ok){for(let x=4;x<11;x++)for(let z=4;z<11;z++){const e=x===4||x===10||z===4||z===10,k=(x===4||x===10)&&(z===4||z===10);for(let j=y-3;j<=y;j++)b[x|z<<4|j<<8]=j===y&&!e?ID.plankS:ID.cobble;for(let j=1;j<=5;j++){let v=0;if(j<4)v=k?ID.logS:e?(j===2&&(x===7||z===7)?ID.glass:r()<.14?0:ID.plankO):0;else if(j===4)v=r()<.12?0:ID.plankS;b[x|z<<4|y+j<<8]=v}}
   b[7|10<<4|y+1<<8]=ID.doorLZ;b[7|10<<4|y+2<<8]=ID.doorUZ;b[5|5<<4|y+1<<8]=ID.chest;b[9|5<<4|y+1<<8]=ID.bench;b[5|9<<4|y+1<<8]=ID.torch;const k=tkey(ox+5,y+1,oz+5);if(!TES.has(k)){const L=[[ID.bread,3],[ID.ironI,4],[ID.torch,8],[ID.apple,4],[ID.seeds,5],[ID.arrow,12],[ID.goldI,2],[ID.dia,1],[ID.string,3]],it=Array(27).fill(null);for(let i=0;i<5;i++)it[r()*27|0]=(([a,n])=>({id:a,n:1+(r()*n|0)}))(L[r()*L.length|0]);TES.set(k,{t:'c',it})}}}
 const ed=EDITS[cx+','+cz];if(ed)for(const i in ed)b[i]=ed[i];
 for(let i=0;i<256;i++){let y=H-1;while(y>0&&!ATT[b[i|y<<8]])y--;c.hm[i]=y+1}
 chunks.set(ckey(cx,cz),c);lastK=-1;initLight(c);return c}
function tree(x,y,z,bi,put){const t=h2(x,z,4);if(bi===SNOW||bi===MOUNT){const h=6+(t*4|0);for(let j=2;j<=h+1;j++){const R=j>h?0:j===h?1:1+(h-j)%3*.7+(h-j>4?.5:0),q=Math.ceil(R);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)if(Math.abs(a)+Math.abs(b)<=R*1.45+.1)put(x+a,y+j,z+b,ID.leafS,1)}for(let j=0;j<h;j++)put(x,y+j,z,ID.logS);return}
 const B=bi===BIRCH,h=(B?5:4)+(t*3|0),L=B?ID.leafB:ID.leafO;for(let j=h-3;j<=h;j++){const R=j<h-1?2:1;for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(Math.abs(a)===R&&Math.abs(b)===R&&(j===h||h2(x+a*7,z+b*13,j)<.5))continue;put(x+a,y+j,z+b,L,1)}}for(let j=0;j<h;j++)put(x,y+j,z,B?ID.logB:ID.logO)}

/* ---------- свет: старшие 4 бита — небо, младшие — факелы ---------- */
const DX=[1,-1,0,0,0,0],DY=[0,0,1,-1,0,0],DZ=[0,0,0,0,1,-1];
function touch(c,x,z){c.dirty=true;if(x===0||x===15||z===0||z===15)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&(a===0||(a<0?x===0:x===15))&&(b===0||(b<0?z===0:z===15))){const n=chunks.get(ckey(c.cx+a,c.cz+b));if(n)n.dirty=true}}
function spread(sky,q){for(let h=0;h<q.length;h+=3){const x=q[h],y=q[h+1],z=q[h+2],v=lightAt(x,y,z),l=sky?v>>4:v&15;if(l<2)continue;
  for(let d=0;d<6;d++){const X=x+DX[d],Y=y+DY[d],Z=z+DZ[d];if(Y<0||Y>=H)continue;const c=chunk(X>>4,Z>>4);if(!c)continue;const i=X&15|(Z&15)<<4|Y<<8,a=ATT[c.b[i]];if(a===15)continue;const n=sky&&d===3&&l===15&&!a?15:l-(a||1),o=c.l[i];if(n>(sky?o>>4:o&15)){c.l[i]=sky?n<<4|o&15:o&240|n;touch(c,X&15,Z&15);q.push(X,Y,Z)}}}}
function unspread(sky,q){const re=[];for(let h=0;h<q.length;h+=4){const x=q[h],y=q[h+1],z=q[h+2],l=q[h+3];
  for(let d=0;d<6;d++){const X=x+DX[d],Y=y+DY[d],Z=z+DZ[d];if(Y<0||Y>=H)continue;const c=chunk(X>>4,Z>>4);if(!c)continue;const i=X&15|(Z&15)<<4|Y<<8,o=c.l[i],n=sky?o>>4:o&15;if(!n)continue;if(n<l||sky&&d===3&&l===15&&n===15){c.l[i]=sky?o&15:o&240;touch(c,X&15,Z&15);q.push(X,Y,Z,n);if(!sky&&EMIT[c.b[i]]){c.l[i]|=EMIT[c.b[i]];re.push(X,Y,Z)}}else re.push(X,Y,Z)}}spread(sky,re)}
function initLight(c){const{b,l,hm}=c,ox=c.cx*16,oz=c.cz*16,s=[],t=[];
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){const i=z<<4|x,h=hm[i];for(let y=h;y<H;y++)l[i|y<<8]=240;let m=h;if(x)m=Math.max(m,hm[i-1]);if(x<15)m=Math.max(m,hm[i+1]);if(z)m=Math.max(m,hm[i-16]);if(z<15)m=Math.max(m,hm[i+16]);for(let y=h;y<=Math.min(m,H-1);y++)s.push(ox+x,y,oz+z)}
 for(let i=0;i<CV;i++)if(EMIT[b[i]]){l[i]=l[i]&240|EMIT[b[i]];t.push(ox+(i&15),i>>8,oz+(i>>4&15))}
 for(let d=0;d<4;d++){const n=chunk(c.cx+[1,-1,0,0][d],c.cz+[0,0,1,-1][d]);if(!n)continue;for(let k=0;k<16;k++){const x=d===0?15:d===1?0:k,z=d===2?15:d===3?0:k,X=d===0?0:d===1?15:k,Z=d===2?0:d===3?15:k,m=Math.min(H-1,Math.max(hm[z<<4|x],n.hm[Z<<4|X]));
   for(let y=0;y<=m;y++){const a=l[x|z<<4|y<<8],e=n.l[X|Z<<4|y<<8],p=[ox+x,y,oz+z],q=[n.cx*16+X,y,n.cz*16+Z];if((a>>4)>(e>>4)+1)s.push(...p);if((e>>4)>(a>>4)+1)s.push(...q);if((a&15)>(e&15)+1)t.push(...p);if((e&15)>(a&15)+1)t.push(...q)}}}
 spread(1,s);spread(0,t);c.lit=true}
function setBlock(x,y,z,id,quiet){if(y<1||y>=H-1)return false;const c=chunk(x>>4,z>>4);if(!c)return false;const lx=x&15,lz=z&15,i=lx|lz<<4|y<<8,o=c.b[i];if(o===id)return false;c.b[i]=id;(EDITS[c.cx+','+c.cz]??={})[i]=id;if(ATT[id]&&y>=c.hm[lz<<4|lx])c.hm[lz<<4|lx]=y+1;touch(c,lx,lz);c.now=true;
 if(ATT[o]!==ATT[id]||EMIT[o]!==EMIT[id]){const v=c.l[i];c.l[i]=0;unspread(1,[x,y,z,v>>4]);unspread(0,[x,y,z,Math.max(v&15,EMIT[o])]);if(EMIT[id]){c.l[i]=c.l[i]&240|EMIT[id];spread(0,[x,y,z])}
  if(ATT[id]<15){const q=[];for(let d=0;d<6;d++)q.push(x+DX[d],y+DY[d],z+DZ[d]);spread(1,q);spread(0,q)}}
 if(!quiet)for(let d=-1;d<6;d++)notify(d<0?x:x+DX[d],d<0?y:y+DY[d],d<0?z:z+DZ[d]);return true}

/* ---------- обновления: вода, сыпучее, опора ---------- */
const SCH=new Map();const later=(x,y,z,t)=>{const k=tkey(x,y,z);if(!SCH.has(k))SCH.set(k,[x,y,z,t])};
function notify(x,y,z){const id=get(x,y,z),b=IT[id];if(!id||isW(id)||b.repl)later(x,y,z,5);if(b.fall&&(!SOLID[get(x,y-1,z)]))later(x,y,z,1);
 if(b.sup&&!supported(id,x,y,z)){breakAt(x,y,z)}
 if(b.door){const up=id===ID.doorUX||id===ID.doorUZ;if(!IT[get(x,up?y-1:y+1,z)]?.door)setBlock(x,y,z,0,1)}}
function supported(id,x,y,z){const b=IT[id],d=get(x,y-1,z);if(b.wall)return!!OPQ[get(x+b.wall[0],y,z+b.wall[1])];if(id===ID.torch)return!!SOLID[d];if(id===ID.cactus)return d===ID.sand||d===ID.cactus;if(b.k.startsWith('wheat'))return d===ID.farm;return d===ID.grass||d===ID.dirt||d===ID.snowGr||d===ID.farm}
function breakAt(x,y,z){const id=get(x,y,z);setBlock(x,y,z,0);const d=dropOf(id);if(d)G.drop(x+.5,y+.3,z+.5,{id:d,n:1})}
function worldTick(){for(const[k,s]of SCH){if(--s[3]>0)continue;SCH.delete(k);const[x,y,z]=s,id=get(x,y,z),b=IT[id];if(!chunk(x>>4,z>>4))continue;
  if(b.fall){if(!SOLID[get(x,y-1,z)]&&y>1){setBlock(x,y,z,0);G.ents.push({k:'fall',id,x:x+.5,y,z:z+.5,vx:0,vy:0,vz:0,w:.49,h:.98,t:0})}continue}
  if(b.leaf){let ok=false;for(let a=-3;a<4&&!ok;a++)for(let j=-3;j<4&&!ok;j++)for(let c=-3;c<4;c++){const q=get(x+a,y+j,z+c);if(q>=ID.logO&&q<=ID.logS){ok=true;break}}if(!ok){setBlock(x,y,z,0);leafDrop(x,y,z)}continue}
  if(id===ID.water||id&&!isW(id)&&!b.repl)continue;
  let str=0,src=0;if(isW(get(x,y+1,z)))str=7;for(const d of[0,1,4,5]){const X=x+DX[d],Z=z+DZ[d],n=get(X,y,Z);if(!isW(n))continue;if(n===ID.water)src++;const u=get(X,y-1,Z);if(n===ID.water||SOLID[u])str=Math.max(str,wStr(n)-1)}
  if(src>1&&(SOLID[get(x,y-1,z)]||get(x,y-1,z)===ID.water)){setBlock(x,y,z,ID.water);continue}
  if(str<1){if(isW(id))setBlock(x,y,z,0)}else if(wStr(id)!==str)setBlock(x,y,z,ID.flow1+str-1)}
 // случайный рост
 const px=Math.floor(G.p.x)>>4,pz=Math.floor(G.p.z)>>4;for(let a=-2;a<3;a++)for(let d=-2;d<3;d++){const c=chunk(px+a,pz+d);if(!c)continue;for(let k=0;k<4;k++){const i=Math.random()*CV|0,id=c.b[i];if(!id||id===ID.stone)continue;const x=c.cx*16+(i&15),y=i>>8,z=c.cz*16+(i>>4&15);
   if(id>=ID.wheat0&&id<ID.wheat3){if(Math.random()<.5)setBlock(x,y,z,id+1)}else if(id===ID.sapO)grow(x,y,z);else if(id===ID.grass){if(OPQ[get(x,y+1,z)])setBlock(x,y,z,ID.dirt);else{const X=x+(Math.random()*3|0)-1,Y=y+(Math.random()*3|0)-1,Z=z+(Math.random()*3|0)-1;if(get(X,Y,Z)===ID.dirt&&!get(X,Y+1,Z))setBlock(X,Y,Z,ID.grass)}}}}}
function grow(x,y,z){setBlock(x,y,z,0,1);tree(x,y,z,h2(x,z,8)<.25?BIRCH:FOREST,(X,Y,Z,id,soft)=>{const o=get(X,Y,Z);if(!o||IT[o].repl||!soft&&IT[o].leaf)setBlock(X,Y,Z,id,1)})}
function leafDrop(x,y,z){const r=Math.random(),d=r<.07?ID.sapO:r<.12?ID.apple:r<.16?ID.stick:0;if(d)G.drop(x+.5,y+.3,z+.5,{id:d,n:1})}
function decay(x,y,z){for(let a=-3;a<4;a++)for(let j=-2;j<5;j++)for(let c=-3;c<4;c++)if(IT[get(x+a,y+j,z+c)]?.leaf)later(x+a,y+j,z+c,20+Math.random()*120|0)}

/* ---------- сетка чанка ---------- */
const FC=[[1,0,0,[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]],[-1,0,0,[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[0,1,0,[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]],[0,-1,0,[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[0,0,1,[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[0,0,-1,[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]]];
const FS=[.72,.72,1,.52,.84,.84],UV=[[0,16],[16,16],[16,0],[0,0]],AO=[.46,.66,.84,1],S1=18,S2=324,PB=new Uint8Array(S2*(H+2)),PLt=new Uint8Array(S2*(H+2));
// смещения соседей для сглаженного света: на каждую грань и угол — [бок1, бок2, угол]
const OFF=FC.map(([nx,ny,nz,cs])=>cs.map(c=>{const n=nx+nz*S1+ny*S2,o=[];[[1,nx,c[0]],[S2,ny,c[1]],[S1,nz,c[2]]].forEach(([s,q,v])=>{if(!q)o.push(v?s:-s)});return[n+o[0],n+o[1],n+o[0]+o[1]]}));
const FN=FC.map(f=>f[0]+f[2]*S1+f[1]*S2);
class Buf{constructor(n){this.cap=n;this.b=new ArrayBuffer(n*16);this.v();this.n=0}v(){this.s=new Int16Array(this.b);this.u=new Uint8Array(this.b)}grow(){const o=this.u;this.cap*=2;this.b=new ArrayBuffer(this.cap*16);this.v();this.u.set(o)}
 p(x,y,z,l,u,v,sh,f,sk,bl){if(this.n>=this.cap)this.grow();const i=this.n++,s=i*8,q=i*16;this.s[s]=x;this.s[s+1]=y;this.s[s+2]=z;this.s[s+3]=l;this.u[q+8]=u;this.u[q+9]=v;this.u[q+10]=sh;this.u[q+11]=f;this.u[q+12]=sk;this.u[q+13]=bl}}
const BO=new Buf(40000),BW=new Buf(8000);
function buildMesh(c){PB.fill(0);PLt.fill(240);PB.fill(ID.bedrock,0,S2);
 for(let a=-1;a<2;a++)for(let d=-1;d<2;d++){const n=chunk(c.cx+a,c.cz+d);const x0=a<0?15:0,x1=a>0?1:16,z0=d<0?15:0,z1=d>0?1:16;for(let y=0;y<H;y++)for(let z=z0;z<z1;z++){let s=x0|z<<4|y<<8,t=(a*16+x0+1)+(d*16+z+1)*S1+(y+1)*S2;for(let x=x0;x<x1;x++,s++,t++){PB[t]=n.b[s];PLt[t]=n.l[s]}}}
 BO.n=BW.n=0;const b=c.b,vs=[0,0,0,0],sk=[0,0,0,0],bk=[0,0,0,0];
 for(let y=0;y<H;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++){const id=b[x|z<<4|y<<8];if(!id)continue;const D=IT[id],p=x+1+(z+1)*S1+(y+1)*S2,X=x*16,Y=y*16,Z=z*16;
  if(D.s==='cube'){const fl=D.leaf?1:0;for(let f=0;f<6;f++){const q=p+FN[f],nb=PB[q];if(OPQ[nb]||nb===id&&!D.leaf)continue;const T=D.t[f===2?0:f===3?1:2],cs=FC[f][3],of=OFF[f],fr=PLt[q];
    for(let k=0;k<4;k++){const o=of[k],a=PB[p+o[0]],e=PB[p+o[1]],g=PB[p+o[2]],oa=OPQ[a],oe=OPQ[e],og=oa&&oe?1:OPQ[g];let s=fr>>4,l=fr&15,n=1,w;if(!oa){w=PLt[p+o[0]];s+=w>>4;l+=w&15;n++}if(!oe){w=PLt[p+o[1]];s+=w>>4;l+=w&15;n++}if(!og){w=PLt[p+o[2]];s+=w>>4;l+=w&15;n++}vs[k]=3-oa-oe-og;sk[k]=s/n*17|0;bk[k]=l/n*17|0}
    const st=vs[0]+vs[2]<vs[1]+vs[3]?1:0;for(let j=0;j<4;j++){const k=j+st&3,v=cs[k];BO.p(X+v[0]*16,Y+v[1]*16,Z+v[2]*16,T,UV[k][0],UV[k][1],id===ID.lava?255:FS[f]*AO[vs[k]]*255,fl,sk[k],bk[k])}}}
  else if(D.s==='water'){const h=[],up=isW(PB[p+S2]);for(const[a,d]of[[0,0],[1,0],[1,1],[0,1]]){let m=0,n=0;for(const q of[p,p+(a?1:-1),p+(d?S1:-S1),p+(a?1:-1)+(d?S1:-S1)]){if(isW(PB[q+S2])){m=16;n=1;break}const s=wStr(PB[q]);if(s){m+=s===8?14:s*1.7+1;n++}}h.push(up?16:m/n|0)}
   const hh=(a,d)=>h[a?d?2:1:d?3:0];for(let f=0;f<6;f++){const nb=PB[p+FN[f]];if(isW(nb)||f!==2&&OPQ[nb]||f===2&&up)continue;const L=PLt[p+FN[f]],l=OPQ[nb]?PLt[p]:L;for(let k=0;k<4;k++){const v=FC[f][3][k];BW.p(X+v[0]*16,Y+(v[1]?hh(v[0],v[2]):0),Z+v[2]*16,D.t[0],UV[k][0],UV[k][1],FS[f]*255,f===2?3:4,(l>>4)*17,(l&15)*17)}}}
  else if(D.s==='cross'){const L=PLt[p],s=(L>>4)*17,l=(L&15)*17,jx=D.k==='tgrass'||D.k[0]==='f'?(h2(c.cx*16+x,c.cz*16+z,6)*5|0)-2:0;for(const[a,e,g,i]of[[1,1,15,15],[15,1,1,15]])for(const w of[0,1]){const A=w?[g,i,a,e]:[a,e,g,i];BO.p(X+A[0]+jx,Y,Z+A[1],D.t[0],w?16:0,16,235,0,s,l);BO.p(X+A[2]+jx,Y,Z+A[3],D.t[0],w?0:16,16,235,0,s,l);BO.p(X+A[2]+jx,Y+16,Z+A[3],D.t[0],w?0:16,0,255,2,s,l);BO.p(X+A[0]+jx,Y+16,Z+A[1],D.t[0],w?16:0,0,255,2,s,l)}}
  else{const B=D.box,L=PLt[p],s=(L>>4)*17,l=(L&15)*17;for(let f=0;f<6;f++){const T=D.t[f===2?0:f===3?1:2],ed=f===0?B[3]===16:f===1?B[0]===0:f===2?B[4]===16:f===3?B[1]===0:f===4?B[5]===16:B[2]===0;if(ed&&OPQ[PB[p+FN[f]]])continue;
    const tor=D.k.startsWith('torch');for(let k=0;k<4;k++){const v=FC[f][3][k],a=v[0]?B[3]:B[0],e=v[1]?B[4]:B[1],g=v[2]?B[5]:B[2];let u,w;if(f<2){u=f?g:16-g;w=16-e}else if(f<4){u=a;w=f===2?g:16-g}else{u=f===4?a:16-a;w=16-e}if(tor){u=k===0||k===3?7:9;w=f===2?(k<2?8:6):f===3?(k<2?16:14):v[1]?6:16}BO.p(X+a,Y+e,Z+g,T,u,w,tor?255:FS[f]*255,0,s,l)}}}}
 c.dirty=false;c.now=false;return[BO,BW]}

/* ---------- столкновения и луч ---------- */
const boxOf=id=>{const b=IT[id];return b.box&&!(b.s==='cube')?b.box:null};
function hits(x0,y0,z0,x1,y1,z1,out){for(let y=Math.floor(y0)-0;y<=Math.floor(y1);y++)for(let z=Math.floor(z0);z<=Math.floor(z1);z++)for(let x=Math.floor(x0);x<=Math.floor(x1);x++){const id=get(x,y,z);if(!id||!SOLID[id])continue;const B=boxOf(id),b=B?[x+B[0]/16,y+B[1]/16,z+B[2]/16,x+B[3]/16,y+B[4]/16,z+B[5]/16]:[x,y,z,x+1,y+1,z+1];if(b[3]>x0&&b[0]<x1&&b[4]>y0&&b[1]<y1&&b[5]>z0&&b[2]<z1){if(!out)return true;out.push(b)}}return out||false}
function move(e,dx,dy,dz){const E=1e-4,w=e.w,o=[];e.hitX=e.hitZ=false;e.gr=false;
 hits(e.x-w,e.y+Math.min(0,dy),e.z-w,e.x+w,e.y+e.h+Math.max(0,dy),e.z+w,o);let ny=e.y+dy;for(const b of o)if(dy<=0&&b[4]<=e.y+E*2){if(ny<b[4]){ny=b[4];e.gr=true}}else if(dy>0&&b[1]>=e.y+e.h-E*2&&ny+e.h>b[1])ny=b[1]-e.h-E;if(ny!==e.y+dy)e.vy=0;e.y=ny;
 const ax=(d,X)=>{if(!d)return;const nx=X?e.x+d:e.x,nz=X?e.z:e.z+d;if(!hits(nx-w,e.y+E,nz-w,nx+w,e.y+e.h,nz+w)){e.x=nx;e.z=nz;return}if(e.gr&&!hits(nx-w,e.y+.57,nz-w,nx+w,e.y+e.h+.57,nz+w)){const l=hits(nx-w,e.y+E,nz-w,nx+w,e.y+.57,nz+w,[]);e.y=Math.max(...l.map(b=>b[4]))+E;e.x=nx;e.z=nz;return}if(X)e.hitX=true;else e.hitZ=true};ax(dx,1);ax(dz,0)}
function rayBox(o,d,b){let t0=-1e9,t1=1e9,n=[0,0,0];for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-9){if(o[i]<b[i]||o[i]>b[i+3])return null;continue}let a=(b[i]-o[i])/d[i],c=(b[i+3]-o[i])/d[i],s=-1;if(a>c){[a,c]=[c,a];s=1}if(a>t0){t0=a;n=[0,0,0];n[i]=s}t1=Math.min(t1,c)}return t1>=Math.max(t0,0)?{t:Math.max(t0,0),n}:null}
function ray(o,d,far,liq){let x=Math.floor(o[0]),y=Math.floor(o[1]),z=Math.floor(o[2]);const s=d.map(Math.sign),dt=d.map(v=>Math.abs(1/(v||1e-12))),m=[0,1,2].map(i=>{const c=[x,y,z][i];return d[i]>0?(c+1-o[i])*dt[i]:d[i]<0?(o[i]-c)*dt[i]:1e9});
 for(let k=0;k<200;k++){const id=get(x,y,z);if(id&&(!IT[id].liq||liq&&id===ID.water)){const b=IT[id],B=b.s==='box'?b.box:b.s==='cross'?[2,0,2,14,13,14]:[0,0,0,16,16,16],h=rayBox(o,d,[x+B[0]/16,y+B[1]/16,z+B[2]/16,x+B[3]/16,y+B[4]/16,z+B[5]/16]);if(h&&h.t<=far)return{x,y,z,id,n:h.n,t:h.t,B}}
  const i=m[0]<m[1]?m[0]<m[2]?0:2:m[1]<m[2]?1:2;if(m[i]>far)return null;m[i]+=dt[i];if(i===0)x+=s[0];else if(i===1)y+=s[1];else z+=s[2]}return null}

// WebGL2: шейдеры, небо, чанки, динамические модели
const cv=document.getElementById('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const M4={t:(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],s:(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1],x:a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]},y:a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]},z:a=>{const c=Math.cos(a),s=Math.sin(a);return[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]},
 p:(f,a,n,r)=>{const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]}},mm=(...a)=>a.reduce(mul);
const SKYF=`uniform vec3 uTop,uHor,uSunD,uGlow;uniform float uDay,uFogF;
vec3 skyc(vec3 d){float h=clamp(d.y*1.6+.06,0.,1.);vec3 c=mix(uHor,uTop,pow(h,.62));float g=max(dot(normalize(vec3(d.x,d.y*.6,d.z)),uSunD),0.);return c+uGlow*(pow(g,6.)*.75*(1.-h)+pow(g,40.)*.25);}`;
const LIT=`vec3 lit(float s,float b,float day){s=s/(4.-3.*s);b=b/(4.-3.*b);vec3 sc=mix(vec3(.16,.21,.36),vec3(1.,.985,.95),day);return max(sc*s,vec3(1.,.76,.46)*b*1.08)+vec3(.035,.038,.05);}`;
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision mediump sampler2DArray;\n';
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,HEAD+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}['a','b','c','d'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const q=gl.getActiveUniform(p,i).name;u[q]=gl.getUniformLocation(p,q)}return{p,u}}
const PC=prog(`in vec4 a;in vec4 b;in vec2 c;uniform mat4 uVP;uniform vec3 uO,uW;uniform float uT;out vec3 vT;out vec3 vP;out vec3 vL;flat out int vF;
void main(){vec3 p=a.xyz/16.;vec3 w=p+uW;int f=int(b.w+.5);if(f==1)p+=vec3(sin(uT*1.3+w.x*.8+w.y),sin(uT*1.1+w.z),cos(uT*1.2+w.z*.7+w.y))*.028;if(f==2)p.xz+=vec2(sin(uT*1.8+w.x+w.z*.5),cos(uT*1.5+w.z))*.075;if(f==3)p.y+=sin(uT*1.4+w.x*.9)*.03+cos(uT*1.1+w.z*.8)*.03-.02;
vP=p+uO;vT=vec3(b.xy/16.,a.w);vL=vec3(c/255.,b.z/255.);vF=f;gl_Position=uVP*vec4(vP,1.);}`,
`in vec3 vT;in vec3 vP;in vec3 vL;flat in int vF;uniform sampler2DArray uTex;uniform float uT,uDL,uWat,uAl;uniform vec3 uW,uCam;out vec4 o;${SKYF}${LIT}
void main(){vec4 t=texture(uTex,vT);if(t.a<.5)discard;vec3 c=t.rgb*lit(vL.x,vL.y,uDL)*vL.z;float al=1.;
if(uAl>0.){vec3 v=normalize(vP);vec3 q=vP+uCam;vec3 n=normalize(vec3(sin(uT*1.4+q.x*1.9+q.z)*.06+sin(q.z*4.1-uT*2.)*.03,1.,cos(uT*1.2+q.z*2.1)*.06+sin(q.x*3.7+uT*1.7)*.03));if(vF!=3)n=vec3(0.,.2,.98);vec3 r=reflect(v,n);r.y=abs(r.y);float fr=pow(1.-max(dot(-v,n),0.),3.);vec3 sk=skyc(r)*mix(.25,1.,vL.x);c=mix(c*vec3(.62,.9,1.02),sk,clamp(fr*.75+.06,0.,.85));float sp=pow(max(dot(r,uSunD),0.),180.);c+=vec3(1.,.9,.7)*sp*uDay*vL.x*1.4;al=mix(.62,.95,fr);}
float d=length(vP.xz),g=smoothstep(uFogF*.55,uFogF*.97,d);if(uWat>0.){g=1.-exp(-length(vP)*.09);c=mix(c*vec3(.55,.8,1.),vec3(.05,.2,.42)*(.25+uDL*.75),g);}else{c=mix(c,skyc(normalize(vP)),g);al=mix(al,1.,g);}
o=vec4(c,al);}`);
const PD=prog(`in vec3 a;in vec3 b;in vec2 c;in vec3 d;uniform mat4 uVP;out vec3 vT;out vec3 vP;out vec2 vL;out vec3 vC;void main(){vT=b;vP=a;vL=c;vC=d;gl_Position=uVP*vec4(a,1.);}`,
`in vec3 vT;in vec3 vP;in vec2 vL;in vec3 vC;uniform sampler2DArray uTex;uniform float uDL,uWat,uHand;out vec4 o;${SKYF}${LIT}
void main(){vec4 t=texture(uTex,vT);if(t.a<.5)discard;vec3 c=t.rgb*lit(vL.x,vL.y,uDL)*vC;if(uHand<.5){if(uWat>0.)c=mix(c*vec3(.55,.8,1.),vec3(.05,.2,.42)*(.25+uDL*.75),1.-exp(-length(vP)*.09));else c=mix(c,skyc(normalize(vP)),smoothstep(uFogF*.55,uFogF*.97,length(vP.xz)));}o=vec4(c,1.);}`);
const PS=prog(`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(v,.99999,1.);}`,
`in vec2 v;uniform vec3 uR,uU,uF,uCam;uniform vec2 uK;uniform float uT,uWat,uDL;out vec4 o;${SKYF}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(uF+uR*v.x*uK.x+uU*v.y*uK.y);if(uWat>0.){o=vec4(vec3(.05,.2,.42)*(.25+uDL*.75),1.);return;}vec3 c=skyc(d);
vec3 s=uSunD,r=normalize(cross(s,vec3(0.,0.,1.))),u=cross(r,s);
if(d.y>-.05){float nt=pow(1.-uDay,2.);if(nt>.05){vec3 q=vec3(dot(d,r),dot(d,u),dot(d,s));vec3 a=abs(q);vec2 st=a.z>a.x&&a.z>a.y?q.xy/q.z:a.x>a.y?q.yz/q.x:q.xz/q.y;vec2 g=floor(st*70.);float k=h(g+7.3);if(k>.982)c+=vec3(.8,.88,1.)*nt*(k-.98)*45.*smoothstep(0.,.25,d.y)*(.7+.3*sin(uT*2.+k*900.));}
float z=dot(d,s);vec2 e=vec2(dot(d,r),dot(d,u))/max(abs(z),.001);if(z>0.&&max(abs(e.x),abs(e.y))<.085)c=mix(c,vec3(1.,.96,.78),.97);if(z<0.&&max(abs(e.x),abs(e.y))<.062){vec2 m=floor((e+.062)*64.);c=mix(vec3(.93,.95,1.),vec3(.7,.75,.85),step(.62,h(m+3.)));}}
if(d.y>.02){float t=(112.-uCam.y)/d.y;vec2 p=(uCam.xz+d.xz*t+vec2(uT*1.2,0.))/14.;vec2 g=floor(p);float k=n(g*.17)*.65+n(g*.41+9.)*.35;if(k>.56){float a=smoothstep(900.,250.,t)*.78;float b=n((g+vec2(1.,1.))*.17)*.65+n((g+vec2(1.,1.))*.41+9.)*.35;vec3 cc=mix(vec3(.14,.17,.26),vec3(1.),uDay)*(b>.56?.93:1.)+uGlow*.35;c=mix(c,cc,a);}}
o=vec4(c,1.);}`);
// массив текстур со своими мип-уровнями, чтобы листва не таяла вдали
const TEX=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,TEX);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,5,gl.RGBA8,16,16,NT);
TILES.forEach((d,i)=>{let s=16;for(let l=0;l<5;l++){gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,l,0,0,i,s,s,1,gl.RGBA,gl.UNSIGNED_BYTE,d instanceof Uint8Array?d:new Uint8Array(d));const h=s/2,n=new Uint8Array(h*h*4);if(s>1)for(let y=0;y<h;y++)for(let x=0;x<h;x++){let r=0,g=0,b=0,c=0;for(const[a,e]of[[0,0],[1,0],[0,1],[1,1]]){const q=((y*2+e)*s+x*2+a)*4;if(d[q+3]){r+=d[q];g+=d[q+1];b+=d[q+2];c++}}if(c>1)n.set([r/c,g/c,b/c,255],(y*h+x)*4)}d=n;s=h}});
gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.NEAREST_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
const IBO=gl.createBuffer();{const n=60000,a=new Uint32Array(n*6);for(let i=0;i<n;i++)a.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IBO);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a,gl.STATIC_DRAW)}
function upload(m,k,b){if(!b.n){m[k+'n']=0;return}if(!m[k]){m[k]=gl.createVertexArray();m[k+'b']=gl.createBuffer();gl.bindVertexArray(m[k]);gl.bindBuffer(gl.ARRAY_BUFFER,m[k+'b']);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IBO);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.SHORT,false,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,false,16,8);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.UNSIGNED_BYTE,false,16,12)}
 gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,m[k+'b']);gl.bufferData(gl.ARRAY_BUFFER,b.u.subarray(0,b.n*16),gl.DYNAMIC_DRAW);m[k+'n']=Math.min(60000,b.n/4)}
function remesh(c){const[o,w]=buildMesh(c);c.mesh??={};upload(c.mesh,'o',o);upload(c.mesh,'w',w)}
function freeMesh(c){if(c.mesh)for(const k of['o','w'])if(c.mesh[k]){gl.deleteVertexArray(c.mesh[k]);gl.deleteBuffer(c.mesh[k+'b'])}c.mesh=null}

/* ---------- динамика: 11 чисел на вершину ---------- */
const DV={a:new Float32Array(11*4*9000),n:0},DVAO=gl.createVertexArray(),DVB=gl.createBuffer();gl.bindVertexArray(DVAO);gl.bindBuffer(gl.ARRAY_BUFFER,DVB);gl.bufferData(gl.ARRAY_BUFFER,DV.a.byteLength,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,IBO);[[3,0],[3,12],[2,24],[3,32]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,o)});gl.bindVertexArray(null);
let LS=1,LB=0,TN3=[1,1,1];const light=v=>{LS=(v>>4)/15;LB=(v&15)/15};
function vert(m,x,y,z,u,v,l,s){if(DV.n>=36000)return;const i=DV.n++*11,a=DV.a;a[i]=m[0]*x+m[4]*y+m[8]*z+m[12];a[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];a[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];a[i+3]=u;a[i+4]=v;a[i+5]=l;a[i+6]=LS;a[i+7]=LB;a[i+8]=TN3[0]*s;a[i+9]=TN3[1]*s;a[i+10]=TN3[2]*s}
// коробка: t — 6 слоёв (+x −x верх низ +z −z), uv: null = вся плитка, иначе размер в пикселях
function box(m,x0,y0,z0,x1,y1,z1,t,full,uvb){for(let f=0;f<6;f++)for(let k=0;k<4;k++){const v=FC[f][3][k];let u=UV[k][0]/16,w=UV[k][1]/16;if(!full){const a=f<2?z1-z0:x1-x0,b=f===2||f===3?z1-z0:y1-y0;u*=Math.min(1,a);w*=Math.min(1,b)}if(uvb){u=uvb[0]+(uvb[2]-uvb[0])*UV[k][0]/16;w=uvb[1]+(uvb[3]-uvb[1])*UV[k][1]/16}vert(m,v[0]?x1:x0,v[1]?y1:y0,v[2]?z1:z0,u,w,t[f],FS[f])}}
const six=id=>{const t=IT[id].t;return[t[2],t[2],t[0],t[1],t[2],t[2]]};
// объёмный спрайт предмета толщиной в пиксель
const EXT={};function extr(l){if(EXT[l])return EXT[l];const d=TILES[l],q=[],s=(x,y)=>x>=0&&y>=0&&x<16&&y<16&&d[(y*16+x)*4+3]>0;for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(s(x,y))for(let f=0;f<4;f++){const[a,b]=[[1,0],[-1,0],[0,-1],[0,1]][f];if(!s(x+a,y+b))q.push([x,y,f])}return EXT[l]=q}
function sprite(m,l){const T=1/32;for(const z of[T,-T])for(let k=0;k<4;k++){const c=z>0?FC[4][3][k]:FC[5][3][k];vert(m,c[0]-.5,c[1]-.5,z,c[0],1-c[1],l,z>0?1:.8)}
 for(const[x,y,f]of extr(l)){const u=(x+.5)/16,v=(y+.5)/16;for(let k=0;k<4;k++){const c=FC[f][3][k];vert(m,(x+c[0])/16-.5,(15-y+c[1])/16-.5,(c[2]-.5)/16,u,v,l,FS[f]*.9)}}}
function drawItem(m,id){const b=IT[id];if(!b.block||b.s==='cross'||b.door||b.k==='torch'){sprite(m,b.block?b.t[b.k==='doorLX'?0:0]:b.sp);return}const B=b.box||[0,0,0,16,16,16];box(mul(m,M4.t(-.5,-.5,-.5)),B[0]/16,B[1]/16,B[2]/16,B[3]/16,B[4]/16,B[5]/16,six(id),1)}
function flushD(vp,hand,E){if(!DV.n)return;gl.useProgram(PD.p);gl.uniformMatrix4fv(PD.u.uVP,false,vp);env(PD,E);gl.uniform1f(PD.u.uHand,hand);gl.bindVertexArray(DVAO);gl.bindBuffer(gl.ARRAY_BUFFER,DVB);gl.bufferSubData(gl.ARRAY_BUFFER,0,DV.a.subarray(0,DV.n*11));gl.drawElements(gl.TRIANGLES,DV.n/4*6,gl.UNSIGNED_INT,0);DV.n=0}
function env(P,E){const u=P.u;gl.uniform3fv(u.uTop,E.top);gl.uniform3fv(u.uHor,E.hor);gl.uniform3fv(u.uSunD,E.sun);gl.uniform3fv(u.uGlow,E.glow);gl.uniform1f(u.uDay,E.day);if(u.uFogF)gl.uniform1f(u.uFogF,E.fog);if(u.uDL)gl.uniform1f(u.uDL,E.dl);if(u.uWat)gl.uniform1f(u.uWat,E.wat);if(u.uT)gl.uniform1f(u.uT,E.t);if(u.uCam)gl.uniform3fv(u.uCam,E.cam)}
const mix3=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
function skyEnv(time){const a=time*Math.PI*2,s=[Math.cos(a),Math.sin(a),.22],l=Math.hypot(...s),y=s[1]/l,day=sst(-.12,.22,y),set=Math.max(0,1-Math.abs(y+.02)/.3)**1.4;
 return{sun:s.map(v=>v/l),day,dl:day,top:mix3([.012,.02,.065],[.2,.47,.88],day),hor:mix3(mix3([.035,.055,.13],[.66,.83,.97],day),[.93,.53,.35],set*.75),glow:[1*set,.42*set,.14*set]}}
let RW=1,RH=1;function resize(scale){const w=innerWidth,h=innerHeight;RW=Math.max(1,w*scale|0);RH=Math.max(1,h*scale|0);if(cv.width!==RW||cv.height!==RH){cv.width=RW;cv.height=RH}if(resize.h!==h){resize.h=h;document.documentElement.style.setProperty('--vh',h+'px')}}
function render(S){const{cam,yaw,pitch,fov,E,vd}=S,as=RW/RH,f=as<1?fov*lerp(1.18,1,as):fov,pr=M4.p(f,as,.06,vd*16+60),V=mul(M4.x(-pitch),M4.y(-yaw)),vp=mul(pr,V);
 gl.viewport(0,0,RW,RH);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.clear(gl.DEPTH_BUFFER_BIT);
 const tr=(x,y,z)=>[V[0]*x+V[1]*y+V[2]*z,V[4]*x+V[5]*y+V[6]*z,V[8]*x+V[9]*y+V[10]*z];
 // чанки в кадре
 const pl=[];for(let i=0;i<4;i++){const s=i&1?-1:1,r=i>>1;pl.push([vp[3]+s*vp[r],vp[7]+s*vp[4+r],vp[11]+s*vp[8+r],vp[15]+s*vp[12+r]])}
 const vis=[],R=vd*16+16;for(const c of chunks.values()){if(!c.mesh)continue;const x=c.cx*16-cam[0],y=-cam[1],z=c.cz*16-cam[2],d=(x+8)**2+(z+8)**2;if(d>R*R)continue;let ok=true;for(const p of pl)if(p[0]*(p[0]>0?x+16:x)+p[1]*(p[1]>0?y+H:y)+p[2]*(p[2]>0?z+16:z)+p[3]<0){ok=false;break}if(ok)vis.push([d,c,x,y,z])}
 vis.sort((a,b)=>a[0]-b[0]);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,TEX);gl.useProgram(PC.p);env(PC,E);gl.uniformMatrix4fv(PC.u.uVP,false,vp);gl.uniform1f(PC.u.uAl,0);
 const dr=(q,k)=>{const m=q[1].mesh;if(!m[k+'n'])return;gl.uniform3f(PC.u.uO,q[2],q[3],q[4]);gl.uniform3f(PC.u.uW,q[1].cx*16,0,q[1].cz*16);gl.bindVertexArray(m[k]);gl.drawElements(gl.TRIANGLES,m[k+'n']*6,gl.UNSIGNED_INT,0)};
 for(const q of vis)dr(q,'o');
 flushD(vp,0,E);
 gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LEQUAL);gl.useProgram(PS.p);env(PS,E);const k=Math.tan(f/2);gl.uniform3fv(PS.u.uR,tr(1,0,0));gl.uniform3fv(PS.u.uU,tr(0,1,0));gl.uniform3fv(PS.u.uF,tr(0,0,-1));gl.uniform2f(PS.u.uK,k*as,k);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(PC.p);gl.uniform1f(PC.u.uAl,1);gl.uniformMatrix4fv(PC.u.uVP,false,vp);for(let i=vis.length;i--;)dr(vis[i],'w');gl.disable(gl.BLEND);
 if(S.hand){gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.CULL_FACE);S.hand();flushD(M4.p(1.1,as,.02,10),1,E)}return vis.length}

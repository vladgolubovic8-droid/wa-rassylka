// Блоки, предметы, рецепты и текстуры. Порядок def()/item() менять нельзя: номера лежат в сохранениях, новое добавляй в конец.
let TOUCH=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- текстуры 16×16, рисуются кодом ---------- */
const TILES=[],TID={};
const hex=c=>{if(c.length===4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255,255]};
function smooth(seed,k){const r=rng(seed),g=Array.from({length:k*k},r);return(x,y)=>{const fx=x/16*k,fy=y/16*k,x0=fx|0,y0=fy|0,u=fx-x0,v=fy-y0,a=(i,j)=>g[(j%k)*k+i%k];return lerp(lerp(a(x0,y0),a(x0+1,y0),u),lerp(a(x0,y0+1),a(x0+1,y0+1),u),v)}}
function tile(name,f){const id=TILES.length,r=rng(id*977+13),s=smooth(id*31+5,5),d=new Uint8ClampedArray(1024);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){let c=f(x,y,r(),s(x,y));if(!c)continue;if(typeof c==='string')c=hex(c);d.set(c,(y*16+x)*4)}
 TILES.push(d);TID[name]=id;return id}
const pal=(...c)=>(x,y,r,s)=>c[Math.min(c.length-1,(r*.5+s*.5)*c.length|0)];
const over=(base,rects)=>(x,y,r,s)=>{for(let i=rects.length-1;i>=0;i--){const q=rects[i];if(x>=q[0]&&x<q[0]+q[2]&&y>=q[1]&&y<q[1]+q[3])return typeof q[4]==='function'?q[4](x,y,r,s):q[4]}return base(x,y,r,s)};
function vor(seed,n){const r=rng(seed),p=Array.from({length:n},()=>[r()*16,r()*16,r()]);return(x,y)=>{let a=99,b=99,k=0;for(const q of p){let dx=Math.abs(x-q[0]),dy=Math.abs(y-q[1]);dx=Math.min(dx,16-dx);dy=Math.min(dy,16-dy);const d=Math.hypot(dx,dy);if(d<a){b=a;a=d;k=q[2]}else if(d<b)b=d}return[b-a,k]}}
const P={
 stone:pal('#74777d','#7f8289','#8a8d93','#94979c'),dirt:pal('#6b4a30','#7a5538','#875f3f','#946b48'),
 grass:pal('#4f8f33','#5b9e3a','#69ad42','#79bb4c'),sand:pal('#d9c48a','#e3d09a','#ebd9a6','#f1e2b4'),
 snow:pal('#dfeaf2','#eaf2f8','#f4f9fc','#ffffff'),plankO:pal('#a87d48','#b48851','#be935a'),plankB:pal('#cdb980','#d7c48c','#dfce98'),plankS:pal('#6f4e30','#7a5736','#85603d')};
tile('grassTop',P.grass);tile('grassSide',(x,y,r,s)=>y<3+(x*7%5>2)+(x*3%4>2)?P.grass(x,y,r,s):P.dirt(x,y,r,s));tile('dirt',P.dirt);tile('stone',P.stone);
{const v=vor(5,11);tile('cobble',(x,y,r)=>{const[e,k]=v(x,y);return e<1?'#55575c':P.stone(x,y,r*.4,k)})}
tile('sand',P.sand);{const v=vor(9,22);tile('gravel',(x,y,r)=>{const[e,k]=v(x,y);return e<.7?'#5d5956':['#7d7975','#8c8580','#9a918a','#736d6c'][k*4|0]})}
const bark=(a,b,c)=>(x,y,r,s)=>{const k=(x*5%7+((y+x*3)%9<1?3:0)+r*2)%7;return k<2?a:k<5?b:c};
const rings=(b,l,d)=>(x,y,r)=>{const m=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return m>6.6?b:(m|0)%2?d:l};
tile('logO',bark('#53391f','#66482a','#775633'));tile('logOt',rings('#53391f','#c39a5f','#a98049'));
tile('logB',(x,y,r)=>((x*3+y*11)%23<3&&y%5<1)||(y*7+x)%31<2?'#3b3a38':r<.3?'#d3d3cb':'#e8e8e0');tile('logBt',rings('#d3d3cb','#dfce98','#c4b27a'));
tile('logS',bark('#33231a','#413022','#4e3b2b'));tile('logSt',rings('#33231a','#85603d','#6f4e30'));
const leaf=(...c)=>(x,y,r,s)=>r<.2?null:c[Math.min(c.length-1,(s*.6+r*.4)*c.length|0)];
tile('leafO',leaf('#2f6a20','#3b7c28','#489032','#58a33d'));tile('leafB',leaf('#5f8f2c','#74a637','#88ba45','#9ccb55'));tile('leafS',leaf('#1f4a35','#285a40','#316a4b','#3c7b58'));
const plank=p=>(x,y,r,s)=>{const row=y>>2,d=y%4===3||x===[3,11,6,14][row];return d?p(x,y,0,0).replace(/^#(..)(..)(..)$/,(_,a,b,c)=>'#'+[a,b,c].map(h=>(parseInt(h,16)*.68|0).toString(16).padStart(2,'0')).join('')):p(x,y,r,s)};
tile('plankO',plank(P.plankO));tile('plankB',plank(P.plankB));tile('plankS',plank(P.plankS));
tile('glass',(x,y)=>x===0||y===0||x===15||y===15?'#cfe9ee':(x+y===9||x+y===10||x+y===22)&&x>1&&y>1?'#eaf8fb':null);
const ore=(a,b,c)=>{const pts=[[4,4],[11,3],[7,9],[12,11],[3,12]];return(x,y,r,s)=>{for(const[i,j]of pts){const d=Math.abs(x-i)+Math.abs(y-j);if(d<2)return d===0?a:r<.5?b:a;if(d===2&&x>=i)return c}return P.stone(x,y,r,s)}};
tile('oreCoal',ore('#26272b','#393b41','#5b5d63'));tile('oreIron',ore('#e2b893','#cb9a72','#5f6066'));tile('oreGold',ore('#ffdf4f','#f0bd2b','#5f6066'));tile('oreDia',ore('#7ff3ec','#3fd0d4','#5a6468'));
tile('bedrock',pal('#1d1e22','#34363b','#4b4e55','#2a2b30'));tile('water',pal('#2f6fc4','#3579cf','#3b83d8','#4590e2'));tile('lava',pal('#c93a0a','#e8590c','#ff8420','#ffc23d'));
tile('torch',(x,y)=>x<7||x>8||y<6?null:y<8?(y<7?'#fff3b0':'#ffb52e'):x<8?'#7a5736':'#9a7044');
const benchS=over(plank(P.plankO),[[0,0,16,3,'#6b4a2a'],[2,5,5,5,'#8d9299'],[3,6,3,3,'#b9bec4'],[10,4,2,8,'#6b4a2a'],[9,4,4,3,'#9ea3aa']]);
tile('benchT',(x,y,r,s)=>x===0||y===0||x===15||y===15?'#5b3e22':x%5===0||y%5===0?'#7b5a34':P.plankO(x,y,r,s));tile('benchS',benchS);
const furn=(x,y,r,s)=>y<1||y>14||x<1||x>14?'#55585e':P.stone(x,y,r,s);
tile('furnT',furn);tile('furnF',over(furn,[[3,8,10,6,'#25262a'],[4,3,8,2,'#3c3e44'],[3,7,10,1,'#4b4e55']]));tile('furnL',over(furn,[[3,8,10,6,'#3a1508'],[4,10,8,4,(x,y,r)=>y>12?'#ffd34a':r<.5?'#ff8420':'#e8590c'],[4,3,8,2,'#3c3e44']]));
const chst=(x,y,r,s)=>x<1||y<1||x>14||y>14?'#4e3218':plank(pal('#96652f','#a27037','#ab793e'))(x,y,r,s);
tile('chestT',chst);tile('chestS',over(chst,[[1,5,14,1,'#4e3218'],[7,4,2,4,'#d9dde2'],[7,6,2,1,'#6d7278']]));
tile('snow',P.snow);tile('snowSide',(x,y,r,s)=>y<4+(x*7%5>2)?P.snow(x,y,r,s):P.dirt(x,y,r,s));
tile('cactusS',(x,y,r)=>x%4===1?(y%4===1?'#e9f0c0':'#2c6a2c'):r<.3?'#418a3b':'#4c9b44');tile('cactusT',over(pal('#4c9b44','#59aa4f'),[[0,0,16,1,'#2c6a2c'],[0,15,16,1,'#2c6a2c'],[0,0,1,16,'#2c6a2c'],[15,0,1,16,'#2c6a2c'],[6,6,4,4,'#8ac97a']]));
tile('tgrass',(x,y,r)=>{const h=[6,3,9,5,11,2,7,4,10,3,8,5,2,9,4,7][x];return y>=h&&(x+(y>>2))%2===0?(y<h+3?'#8ccb58':r<.4?'#4f8f33':'#66aa41'):null});
const flower=(a,b)=>(x,y)=>{const d=Math.hypot(x-7.5,y-4.5);return d<1.2?b:d<3.4&&!(x===5&&y===2)?a:(x===7&&y>7)?'#3f7f2c':(y===11&&x>7&&x<11)||(y===12&&x>4&&x<7)?'#5b9e3a':null};
tile('flR',flower('#e2433f','#ffd84a'));tile('flY',flower('#ffd02e','#e88b18'));tile('flB',flower('#5c7cff','#f4f7ff'));
tile('sstone',(x,y,r,s)=>y%8===7?'#bfa56a':y%8===0?'#efe0b2':P.sand(x,y,r*.5,s));
tile('brick',(x,y,r)=>y%4===3||(x+(y>>2)%2*4)%8===7?'#b9ada2':r<.3?'#9a4334':r<.7?'#a84c3b':'#b45844');
tile('sbrick',(x,y,r,s)=>y%8===7||(x+(y>>3)*8)%16===15?'#55585e':y%8===0?'#9da0a6':P.stone(x,y,r*.6,s));
const wool=(a,b,c)=>(x,y,r)=>(x+y)%4===0?a:r<.3?c:b;
tile('woolW',wool('#d8dcdf','#eceff1','#ffffff'));tile('woolR',wool('#97262a','#b23034','#c43c40'));tile('woolB',wool('#2a4594','#3454ad','#4164c1'));tile('woolY',wool('#d19a1c','#eab42c','#f5c544'));
tile('lamp',(x,y,r)=>x<1||y<1||x>14||y>14?'#8a5a22':(x+y)%5===0?'#ffe9a0':r<.4?'#ffcf5c':'#ffdd80');
tile('tntS',over((x,y)=>x%4===3?'#a82f28':'#d2443a',[[0,5,16,6,'#f1eee6'],[2,7,2,3,'#33302c'],[6,7,1,3,'#33302c'],[8,7,1,3,'#33302c'],[11,7,2,3,'#33302c']]));tile('tntT',over(()=>'#d2443a',[[4,4,8,8,'#f1eee6'],[7,7,2,2,'#33302c']]));
tile('bedT',over(wool('#97262a','#b23034','#c43c40'),[[0,0,16,6,'#eceff1'],[2,1,12,4,'#ffffff'],[0,6,16,1,'#7a1d20']]));tile('bedS',over(()=>'#b23034',[[0,12,16,4,'#6b4a2a'],[0,7,16,2,'#c43c40']]));
const door=u=>over(plank(P.plankO),[[0,0,1,16,'#5b3e22'],[15,0,1,16,'#5b3e22'],...(u?[[0,0,16,1,'#5b3e22'],[3,3,4,5,'#bfe3ea'],[9,3,4,5,'#bfe3ea'],[3,10,10,1,'#7b5a34']]:[[0,15,16,1,'#5b3e22'],[12,1,2,2,'#e6b93a'],[3,5,10,8,'#97703f'],[4,6,8,6,'#b48851']])]);
tile('doorU',door(1));tile('doorL',door(0));
tile('farm',(x,y,r,s)=>x%4===0?'#3f2917':x%4===2?'#6b4a30':'#54371f');
for(let k=0;k<4;k++)tile('wheat'+k,(x,y)=>{const h=[12,8,5,2][k]+(x*5%3);return y>=h&&x%3!==2?(k===3?(y<h+5?'#e8c24a':'#bb9a3a'):y<h+2?'#8ccb58':'#4f8f33'):null});
tile('sapling',(x,y,r)=>{const d=Math.hypot(x-7.5,y-5);return d<4.4&&r>.2?(r<.6?'#3b7c28':'#58a33d'):x>6&&x<9&&y>8?'#66482a':null});
tile('ice',(x,y,r,s)=>(x+y)%11===0?'#e6f6ff':pal('#8fc3ec','#9dcef2','#abd8f6')(x,y,r,s));tile('obs',pal('#15101f','#211a30','#2c2340','#3b2f55'));
// мобы
const skin=(b,...r)=>over(pal(...b),r),PIG=['#e79a98','#efa8a4','#f4b5b0'],COW=['#4a3020','#573a27'],SHP=['#d8dcdf','#eceff1','#ffffff'],CHK=['#e4e8ea','#f6f8f9'],ZOM=['#4d8052','#578c5b','#639a66'],BON=['#c3c6c2','#d6d8d3','#e4e6e0'],SPI=['#241d24','#30272f','#3a3039'];
const eyes=(y,w,p,a=2,b=11)=>[[a,y,3,2,w],[a+1,y,2,2,p],[b,y,3,2,w],[b,y,2,2,p]];
tile('pig',skin(PIG));tile('pigF',skin(PIG,...eyes(5,'#fff','#2a1a1a'),[5,8,6,5,'#d87f80'],[6,10,1,2,'#7d3a3c'],[9,10,1,2,'#7d3a3c']));
{const v=vor(17,7);const c=(x,y,r)=>v(x,y)[1]<.4?'#eeeae2':r<.5?COW[0]:COW[1];tile('cow',c);tile('cowF',over(c,[...eyes(5,'#fff','#1a1210'),[6,2,4,5,'#eeeae2'],[3,10,10,5,'#d9b5a0'],[5,12,1,1,'#5a3a30'],[10,12,1,1,'#5a3a30']]))}
tile('sheep',skin(SHP));tile('sheepF',skin(['#c9a78a','#d3b295'],[0,0,16,4,'#eceff1'],...eyes(6,'#fff','#1a1210'),[6,11,4,2,'#a87f68']));
tile('chick',skin(CHK));tile('chickF',skin(CHK,...eyes(4,'#f6f8f9','#161616'),[4,7,8,4,'#f0a92c'],[6,11,4,4,'#d2362f']));tile('chickL',()=>'#e79a26');
tile('zomb',skin(ZOM));tile('zombF',skin(ZOM,[0,0,16,3,'#2f4d35'],...eyes(7,'#1a2a1c','#c8372c'),[6,10,4,1,'#3c6640'],[4,12,8,2,'#22382a']));tile('zombS',pal('#2f7f8a','#358a95','#2a727c'));tile('zombP',pal('#3a3f77','#434988','#343868'));
tile('bone',skin(BON));tile('boneF',skin(BON,[2,6,4,4,'#26282a'],[10,6,4,4,'#26282a'],[7,10,2,2,'#4b4d4c'],[4,13,8,1,'#5a5c5a']));tile('boneB',(x,y,r)=>y%4<2?(r<.5?BON[1]:BON[2]):'#54585a');
tile('spid',skin(SPI));tile('spidF',skin(SPI,[2,5,3,3,'#e0322c'],[11,5,3,3,'#e0322c'],[6,3,2,2,'#e0322c'],[9,3,2,2,'#e0322c'],[5,11,2,4,'#c9c2b8'],[9,11,2,4,'#c9c2b8']));
tile('cap',(x,y,r)=>{for(const[a,b,q]of[[4,4,2.4],[12,6,2],[7,12,2.2],[14,14,1.6]])if(Math.hypot(x-a,y-b)<q)return'#ffe9d2';return r<.5?'#7b3fa0':'#8b4bb3'});tile('stalk',pal('#e6d6c0','#efe1cd','#d8c6ad'));tile('stalkF',skin(['#e6d6c0','#efe1cd'],[2,4,4,2,'#3a2146'],[10,4,4,2,'#3a2146'],[3,6,3,2,'#3a2146'],[10,6,3,2,'#3a2146'],[5,11,6,2,'#3a2146'],[6,13,4,1,'#8b4bb3']));
tile('hand',pal('#d99a72','#e2a67e','#eab38c'));tile('black',()=>'#101418');tile('white',()=>'#ffffff');
for(let k=0;k<6;k++){const v=vor(77,9);tile('crack'+k,(x,y,r)=>v(x,y)[0]<.55+k*.09&&Math.hypot(x-8,y-8)<3+k*1.9?'#16181b':null)}

/* ---------- спрайты предметов: буква — цвет, контур добавляется сам ---------- */
function art(name,rows,c){const L=rows.split('/'),h=L.length,w=Math.max(...L.map(l=>l.length)),ox=16-w>>1,oy=16-h>>1;const at=(x,y)=>{const q=L[y-oy]?.[x-ox];return q&&q!=='.'?c[q]:null};
 return tile(name,(x,y)=>at(x,y)||(at(x+1,y)||at(x-1,y)||at(x,y+1)||at(x,y-1)?'#2a2320':null))}
const MAT={w:['#c8995c','#a87d48','#7b5a34'],s:['#b4b7bc','#8f9298','#6a6d73'],i:['#ffffff','#d5dade','#a2a9af'],d:['#b6fff9','#5fe3e0','#2fabb0']};
const TART={pick:'.aaaaaa.../....bbbba./......sbba/.....s.bba/....s...ba/...s....ba/..s.....b./.s......../s.........',axe:'....aa..../...aabb.../...abbsb../...bbsbb../....s.b.../...s....../..s......./.s......../s.........',
 shovel:'......aaa./......abba/......bbba/.....sbbb./....s...../...s....../..s......./.s......../s.........',sword:'........aa/.......aab/......aab./.....aab../c...aab.../.c.aab..../..cab...../..sc....../.s..c...../s.........',hoe:'...aaaa.../...bbbba../......sb../.....s..../....s...../...s....../..s......./.s......../s.........'};
for(const m in MAT)for(const t in TART)art(m+t,TART[t],{a:MAT[m][0],b:MAT[m][1],c:MAT[m][2],s:'#7b5a34'});
const G2={a:'#fff',b:'#d5dade',c:'#a2a9af'};
art('stick','........a/.......a./......a../.....b.../....a..../...b...../..a....../.b......./a........',{a:'#a87d48',b:'#7b5a34'});
art('coal','...aab.../..aabbb../.aabbbbb./.abbbbbc./.bbbbbcc./..bbbcc../...bcc...',{a:'#5b5d63',b:'#33353a',c:'#1f2023'});
const ING='....aaaaaa/...aaaaabb/..aaaaabb./.cccccbb../.ccccccb../.cccccc...';art('ironI',ING,{a:'#fff',b:'#a2a9af',c:'#d5dade'});art('goldI',ING,{a:'#fff3a0',b:'#c98f16',c:'#f5c42e'});
art('dia','..aaaaaa../.abbaabbc./abbbaabbbc/.cbbaabbc./..cbabbc../...cbbc.../....cc....',{a:'#d8fffc',b:'#5fe3e0',c:'#2fabb0'});
art('apple','.....g../....sgg./.aab.bb./aabbbbbb/abbbbbbb/bbbbbbbc/bbbbbbcc/.bbbbcc./..bb.c..',{a:'#ff9a8a',b:'#dd3630',c:'#a3201f',s:'#66482a',g:'#58a33d'});
art('gapple','.....g../....sgg./.aab.bb./aabbbbbb/abbbbbbb/bbbbbbbc/bbbbbbcc/.bbbbcc./..bb.c..',{a:'#fffbd0',b:'#ffd23f',c:'#d19a1c',s:'#66482a',g:'#58a33d'});
art('bread','......aaa./....aabbba/...aabbabb/..abbabbb./.abbbbbbc./.babbbcc../.bbbcc..../..cc......',{a:'#eec27a',b:'#cf9444',c:'#99642a'});
art('wheatI','..a.a.a../.abababa./.babababa/..ababab./...cscc../...sss.../..s.s.s../.s..s..s.',{a:'#f3d468',b:'#d1a838',c:'#b23034',s:'#a88a35'});
art('seeds','..a....a./.ab...ab./....a..../...ab..a./.a.....ab/ab...a.../....ab...',{a:'#9ccb55',b:'#5b8a2c'});
const MEAT='.....aaaa./...aabbbba/..abbbccba/.abbbbccba/.abbbbbbb./.abbbbbb../..abbbb...';art('meat',MEAT,{a:'#f6b0a8',b:'#d9544f',c:'#fbe3dc'});art('meatC',MEAT,{a:'#c98a52',b:'#8e5328',c:'#f0dcbc'});art('rot',MEAT,{a:'#a6a05a',b:'#7d5a38',c:'#59713a'});
art('leather','.a....aa./aabaabbba/.abbbbbb./.abbbbbc./abbbbbbcc/.bc..bcc.',{a:'#d08c55',b:'#ad6c39',c:'#844f27'});
art('feather','.......aa/.....aab./....aabb./...aabb../..aabb.../..abb..../.sb....../s........',{a:'#fff',b:'#cdd5da',s:'#9aa3a8'});
art('string','.aa....../a..a...aa/a...a.a../.a...a.../..a.a.a../...a...a./.aa....a./a.....a..',{a:'#eef1f2'});art('powder','....a..../..aabab../.abaabba./aabbabaab/.bbabbbb.',{a:'#9aa0a5',b:'#6a6d73'});
art('bow','...aaaa.../..a...ba../.t.....ba./t.......ba/.t.......a/..t......a/...t.....a/....t...ba/.....t.ba./......ta..',{a:'#a87d48',b:'#7b5a34',t:'#eef1f2'});
art('arrow','.......aa/.......aa/......s../.....s.../....s..../...s...../ff.s...../fff....../.ff......',{a:'#b4b7bc',s:'#a87d48',f:'#fff'});
const BUC=w=>['a.......a','a'+w+'a','ba'+w.slice(2)+'ab','.bbbbbbb.','.bbbbbbc.','..bbbbc..','..bbbcc..'].join('/');art('bucket',BUC('.......'),G2);art('bucketW',BUC('vvvvvvv'),{...G2,v:'#3b83d8'});
for(const m of['i','d']){const c={a:MAT[m][0],b:MAT[m][1],c:MAT[m][2]};art(m+'a0','..aaaaa../.abbbbbb./abbbbbbbc/abb...bbc/ab.....bc/ab.....bc',c);art(m+'a1','ab.....bc/abb...bbc/abbbabbbc/.bbabbbc./..bbbbbc./..bbbbbc./..bbbbbc./..bbbbbc.',c);art(m+'a2','.aabbbbc./.abbbbbc./.abb.bbc./.ab...bc./.ab...bc./.ab...bc./.ab...bc.',c);art(m+'a3','..ab.bc../..ab.bc../..ab.bc../.abb.bbc./aabb.bbcc',c)}
art('heart','.aa.bb./abbbbbb/bbbbbbb/bbbbbbc/.bbbbc./..bbc../...c...',{a:'#ffb3a8',b:'#e8382f',c:'#a81f1d'});art('food','....aab./...abbbb/...bbbbc/..sbbbc./.ss.cc../ss....../s.......',{a:'#e8b070',b:'#b9713a',c:'#8a4f24',s:'#f0e6d2'});art('air','..aaa../.awbbb./awbbbbc/abbbbbc/abbbbbc/.bbbbc./..ccc..',{a:'#bfe6ff',w:'#fff',b:'#6db6ee',c:'#3b83d8'});art('shield','aabbbbc/abbbbbc/abbbbbc/abbbbbc/.bbbbc./..bbc../...c...',G2);
const NT=TILES.length;

/* ---------- блоки ---------- */
const BL=[{n:'Воздух',k:'air'}],ID={air:0},IT=BL;
const ATT=new Uint8Array(256),EMIT=new Uint8Array(256),OPQ=new Uint8Array(256),SOLID=new Uint8Array(256);
// t: [верх, низ, бок]; h — прочность; tool — чем быстрее; tier — минимальный уровень кирки; s — форма
function def(k,n,t,o={}){const id=BL.length;if(!Array.isArray(t))t=[t,t,t];const b={k,n,id,block:true,t:t.map(q=>TID[q]),h:1,s:'cube',max:64,...o};BL.push(b);ID[k]=id;
 OPQ[id]=b.s==='cube'&&!b.clear?1:0;SOLID[id]=b.pass?0:1;ATT[id]=b.att??(OPQ[id]?15:0);EMIT[id]=b.light||0;return id}
const PK={tool:'pick',need:1},AX={tool:'axe'},SH={tool:'shovel'};
def('grass','Трава',['grassTop','dirt','grassSide'],{h:.6,...SH,drop:'dirt',snd:'g'});def('dirt','Земля','dirt',{h:.5,...SH,snd:'g'});def('stone','Камень','stone',{h:1.5,...PK,drop:'cobble'});def('cobble','Булыжник','cobble',{h:2,...PK});
def('sand','Песок','sand',{h:.5,...SH,fall:1,snd:'g'});def('gravel','Гравий','gravel',{h:.6,...SH,fall:1,snd:'g'});
def('logO','Дуб',['logOt','logOt','logO'],{h:2,...AX,snd:'w'});def('logB','Берёза',['logBt','logBt','logB'],{h:2,...AX,snd:'w'});def('logS','Ель',['logSt','logSt','logS'],{h:2,...AX,snd:'w'});
const LF={h:.2,clear:1,att:1,leaf:1,snd:'g'};def('leafO','Листва дуба','leafO',LF);def('leafB','Листва берёзы','leafB',LF);def('leafS','Хвоя','leafS',LF);
def('plankO','Дубовые доски','plankO',{h:2,...AX,snd:'w'});def('plankB','Берёзовые доски','plankB',{h:2,...AX,snd:'w'});def('plankS','Еловые доски','plankS',{h:2,...AX,snd:'w'});
def('glass','Стекло','glass',{h:.3,clear:1,drop:null});
def('oreCoal','Угольная руда','oreCoal',{h:3,...PK,drop:'coal'});def('oreIron','Железная руда','oreIron',{h:3,...PK,tier:2});def('oreGold','Золотая руда','oreGold',{h:3,...PK,tier:3});def('oreDia','Алмазная руда','oreDia',{h:3,...PK,tier:3,drop:'dia'});
def('bedrock','Коренная порода','bedrock',{h:-1});def('water','Вода','water',{h:-1,s:'water',pass:1,att:2,liq:1,hide:1});def('lava','Лава','lava',{h:-1,pass:1,light:15,liq:1,hide:1});
const TR={h:0,s:'box',pass:1,light:14,sup:1,snd:'w'};def('torch','Факел','torch',{...TR,box:[7,0,7,9,10,9]});
def('torchE','Факел','torch',{...TR,box:[0,3,7,2,13,9],drop:'torch',hide:1,wall:[-1,0]});def('torchW','Факел','torch',{...TR,box:[14,3,7,16,13,9],drop:'torch',hide:1,wall:[1,0]});def('torchS','Факел','torch',{...TR,box:[7,3,0,9,13,2],drop:'torch',hide:1,wall:[0,-1]});def('torchN','Факел','torch',{...TR,box:[7,3,14,9,13,16],drop:'torch',hide:1,wall:[0,1]});
def('bench','Верстак',['benchT','plankO','benchS'],{h:2.5,...AX,use:1,snd:'w'});def('furnace','Печь',['furnT','furnT','furnF'],{h:3.5,...PK,use:1});def('furnaceL','Печь',['furnT','furnT','furnL'],{h:3.5,...PK,use:1,drop:'furnace',light:13,hide:1});
def('chest','Сундук',['chestT','chestT','chestS'],{h:2.5,...AX,use:1,s:'box',box:[1,0,1,15,14,15],snd:'w'});
def('snowGr','Заснеженная трава',['snow','dirt','snowSide'],{h:.6,...SH,drop:'dirt',snd:'g'});def('snow','Снег','snow',{h:.3,...SH,snd:'g'});
def('cactus','Кактус',['cactusT','cactusT','cactusS'],{h:.4,s:'box',box:[1,0,1,15,16,15],sup:1,snd:'g'});
const PL={h:0,s:'cross',pass:1,sup:1,snd:'g'};def('tgrass','Высокая трава','tgrass',{...PL,drop:null,repl:1});def('flR','Мак','flR',PL);def('flY','Одуванчик','flY',PL);def('flB','Василёк','flB',PL);
def('sstone','Песчаник','sstone',{h:.8,...PK});def('brick','Кирпич','brick',{h:2,...PK});def('sbrick','Каменный кирпич','sbrick',{h:1.5,...PK});
const WL={h:.8,snd:'g'};def('woolW','Белая шерсть','woolW',WL);def('woolR','Красная шерсть','woolR',WL);def('woolB','Синяя шерсть','woolB',WL);def('woolY','Жёлтая шерсть','woolY',WL);
def('lamp','Лампа','lamp',{h:.5,light:15});def('tnt','Взрывчатка',['tntT','tntT','tntS'],{h:.1,use:1,snd:'g'});
def('bed','Кровать',['bedT','plankO','bedS'],{h:.3,s:'box',box:[0,0,0,16,9,16],use:1,snd:'w'});
const DR={h:2,...AX,s:'box',use:1,door:1,drop:'doorLX',snd:'w'};
def('doorLX','Дверь','doorL',{...DR,box:[0,0,0,3,16,16]});def('doorUX','Дверь','doorU',{...DR,box:[0,0,0,3,16,16],hide:1});def('doorLZ','Дверь','doorL',{...DR,box:[0,0,0,16,16,3],hide:1});def('doorUZ','Дверь','doorU',{...DR,box:[0,0,0,16,16,3],hide:1});
def('farm','Грядка',['farm','dirt','dirt'],{h:.6,...SH,s:'box',box:[0,0,0,16,15,16],drop:'dirt',hide:1,snd:'g'});
for(let k=0;k<4;k++)def('wheat'+k,'Пшеница','wheat'+k,{...PL,hide:1,drop:k<3?'seeds':'wheatI'});
def('sapO','Саженец дуба','sapling',PL);
def('slabW','Дощатая плита','plankO',{h:2,...AX,s:'box',box:[0,0,0,16,8,16],snd:'w'});def('slabS','Каменная плита','cobble',{h:2,...PK,s:'box',box:[0,0,0,16,8,16]});
def('ice','Лёд','ice',{h:.5,tool:'pick',drop:null});def('obs','Обсидиан','obs',{h:14,...PK,tier:4});
for(let k=1;k<8;k++)def('flow'+k,'Вода','water',{h:-1,s:'water',pass:1,att:2,liq:1,hide:1});
const isW=id=>id===ID.water||id>=ID.flow1&&id<=ID.flow7,wStr=id=>id===ID.water?8:isW(id)?id-ID.flow1+1:0;
while(IT.length<256)IT.push(null);

/* ---------- предметы ---------- */
function item(k,n,t,o={}){const id=IT.length;IT.push({k,n,id,sp:TID[t],max:64,...o});ID[k]=id}
const LV={w:['Деревянн',1,2,60,0],s:['Каменн',2,4,132,1],i:['Железн',3,6,250,2],d:['Алмазн',4,8,1560,3]},TN={pick:['ая кирка','pick',2],axe:['ый топор','axe',4],shovel:['ая лопата','shovel',2],sword:['ый меч','sword',4],hoe:['ая мотыга','hoe',1]};
for(const m in LV)for(const t in TN){const l=LV[m];item(m+t,l[0]+TN[t][0],m+t,{max:1,tool:TN[t][1],tier:l[1],sp2:l[2],dur:l[3],dmg:TN[t][2]+l[4]})}
item('stick','Палка','stick');item('coal','Уголь','coal');item('ironI','Железный слиток','ironI');item('goldI','Золотой слиток','goldI');item('dia','Алмаз','dia');
item('apple','Яблоко','apple',{food:4});item('gapple','Золотое яблоко','gapple',{food:6,heal:10});item('bread','Хлеб','bread',{food:5});item('wheatI','Пшеница','wheatI');item('seeds','Семена','seeds');
item('meat','Сырое мясо','meat',{food:2});item('meatC','Жареное мясо','meatC',{food:8});item('rot','Гнилая плоть','rot',{food:2,bad:1});item('leather','Кожа','leather');item('feather','Перо','feather');item('string','Нить','string');item('powder','Порох','powder');
item('bow','Лук','bow',{max:1,dur:300,bow:1});item('arrow','Стрела','arrow');item('bucket','Ведро','bucket',{max:16,bucket:1});item('bucketW','Ведро воды','bucketW',{max:1,bucket:2});
['Шлем','Нагрудник','Штаны','Ботинки'].forEach((n,i)=>item('ia'+i,n+' из железа','ia'+i,{max:1,arm:i,def:[2,6,5,2][i],dur:[165,240,225,195][i]}));['Шлем','Нагрудник','Штаны','Ботинки'].forEach((n,i)=>item('da'+i,n+' из алмаза','da'+i,{max:1,arm:i,def:[3,8,6,3][i],dur:[363,528,495,429][i]}));
const dropOf=id=>{const b=IT[id];if(b.drop===null)return 0;return b.drop?ID[b.drop]:id};

/* ---------- рецепты ---------- */
const GR={P:['plankO','plankB','plankS'],L:['logO','logB','logS'],W:['woolW','woolR','woolB','woolY'],S:['stick'],C:['cobble'],I:['ironI'],G:['goldI'],D:['dia'],c:['coal'],s:['sand'],t:['string'],f:['feather'],w:['wheatI'],p:['powder'],a:['apple'],T:['stone'],r:['flR'],b:['flB'],y:['flY'],o:['woolW'],B:['logB'],E:['logS'],O:['logO'],l:['torch'],g:['glass'],q:['gravel'],d:['dirt']};
for(const k in GR)GR[k]=GR[k].map(n=>ID[n]);
const RC=[],rc=(o,n,p)=>RC.push({id:ID[o],n,p:p.split('/').map(r=>r.replace(/_/g,' '))});
rc('plankO',4,'O');rc('plankB',4,'B');rc('plankS',4,'E');rc('stick',4,'P/P');rc('bench',1,'PP/PP');rc('torch',4,'c/S');
for(const[m,c]of[['w','P'],['s','C'],['i','I'],['d','D']]){rc(m+'pick',1,`${c}${c}${c}/_S_/_S_`);rc(m+'axe',1,`${c}${c}/${c}S/_S`);rc(m+'sword',1,`${c}/${c}/S`);rc(m+'shovel',1,`${c}/S/S`);rc(m+'hoe',1,`${c}${c}/_S/_S`)}
rc('furnace',1,'CCC/C_C/CCC');rc('chest',1,'PPP/P_P/PPP');rc('doorLX',3,'PP/PP/PP');rc('bed',1,'WWW/PPP');rc('bow',1,'_St/S_t/_St');rc('arrow',4,'C/S/f');rc('bucket',1,'I_I/_I_');rc('bread',1,'www');
for(const[m,c]of[['ia','I'],['da','D']]){rc(m+0,1,`${c}${c}${c}/${c}_${c}`);rc(m+1,1,`${c}_${c}/${c}${c}${c}/${c}${c}${c}`);rc(m+2,1,`${c}${c}${c}/${c}_${c}/${c}_${c}`);rc(m+3,1,`${c}_${c}/${c}_${c}`)}
rc('sbrick',4,'TT/TT');rc('sstone',1,'ss/ss');rc('brick',4,'dcd/cdc/dcd');rc('slabW',6,'PPP');rc('slabS',6,'CCC');rc('lamp',2,'_l_/lgl/_l_');rc('tnt',1,'psp/sps/psp');rc('gapple',1,'GGG/GaG/GGG');rc('woolW',1,'tt/tt');rc('woolR',1,'ro');rc('woolB',1,'bo');rc('woolY',1,'yo');
const SMELT={[ID.oreIron]:ID.ironI,[ID.oreGold]:ID.goldI,[ID.sand]:ID.glass,[ID.cobble]:ID.stone,[ID.meat]:ID.meatC,[ID.logO]:ID.coal,[ID.logB]:ID.coal,[ID.logS]:ID.coal};
const FUEL={[ID.coal]:8,[ID.stick]:.5,[ID.sapO]:.5,[ID.bench]:1.5,[ID.chest]:1.5};for(const k of[...GR.P,...GR.L])FUEL[k]=1.5;
function matchRecipe(g,w){let x0=9,x1=-1,y0=9,y1=-1;g.forEach((s,i)=>{if(s){const x=i%w,y=i/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}});if(x1<0)return null;const W=x1-x0+1,H=y1-y0+1;
 return RC.find(r=>{if(r.p.length!==H||Math.max(...r.p.map(q=>q.length))!==W)return false;for(const m of[0,1]){let ok=true;for(let y=0;y<H&&ok;y++)for(let x=0;x<W;x++){const c=r.p[y][m?W-1-x:x]||' ',s=g[(y+y0)*w+x+x0];if(c===' '?s:!s||!GR[c].includes(s.id)){ok=false;break}}if(ok)return true}return false})}

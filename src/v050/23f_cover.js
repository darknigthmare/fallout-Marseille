/* Couvert végétal et cailloux au pied du joueur : habillage d'image, déterministe
   par cellule du monde. Aucune collision, aucun relevé : sur le territoire réel,
   l'herbe n'apparaît que dans les zones végétales OSM et jamais sur une voie, un
   bâti ou de l'eau ; ailleurs, seulement sur les sols de terre des instances. */
const V063_CELL=8;
const V063_COVER_GLSL=`
#ifdef GRASS
 {vec3 at=i0.xyz+uShift,c=i2.rgb;float k=1.-smoothstep(uReach*.70,uReach,length(at.xz));
  if(i2.a<-.5){vec4 z,m;zoneAt(at.xz,z,m);if(m.g<.35||m.b>.25||m.r>.12||drowned(at))k=0.;else c=mix(c,z.rgb/max(z.a,.01),.45);}
  vec3 l=turn(aPosition*i1.xyz*k);float h=aPosition.y;vec2 q=at.xz+uDetailCam.xz;
  l.xz+=(vec2(sin(uTime*1.6+q.x*.31+q.y*.17),cos(uTime*1.3+q.y*.29))*.10+sin(uTime*5.3+q.x*2.1+q.y*1.7)*.022)*h*h*i1.y*i3.x*uWet.w*k*2.;
  vR=at+l;vN=normalize(mix(turn(aNormal/i1.xyz),vec3(0.,1.,0.),.62*i3.x));vON=aNormal;vC=c*mix(1.,.60+.72*h,i3.x)+aColor*i3.x;vX=vec4(0.,1.,1.,1.);vD=vR+uDetailCam;gl_Position=uVP*vec4(vR,1.);return;}
#endif`;
/* Brins courbés autour d'un pied ; hauteur unité. */
function v063Tuft(n,wide,seed,spread=.11){const p=[],m=[],c=[],i=[],R=detailRng('touffe-'+seed);for(let b=0;b<n;b++){const a=b*2.4+R()*.6,r=spread*Math.sqrt((b+.5)/n),lean=.16+R()*.42,h=.55+R()*.45,w=wide*(.7+R()*.6),x=Math.sin(a),z=Math.cos(a),k=p.length/3,t=(R()-.5)*.05,face=a+R()*1.2,fx=Math.cos(face),fz=-Math.sin(face);
  for(let s=0;s<4;s++){const u=s/3,q=[x*(r+lean*u*u),h*u*(1-.12*u),z*(r+lean*u*u)],v=w*(1-u*u*.9)*.5;for(const e of s<3?[-1,1]:[0]){p.push(q[0]+fx*v*e,q[1],q[2]+fz*v*e);m.push(x*.5-fz*.5,.6,z*.5+fx*.5);c.push(t+.03*u,t+.015*u,t-.01);}}
  i.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4,k+4,k+5,k+6);}return{positions:p,normals:m,colors:c,indices:i};}
/* Coussin de garrigue : feuilles courtes sur un dôme. */
function v063Cushion(n,seed){const p=[],m=[],c=[],i=[],R=detailRng('coussin-'+seed);for(let b=0;b<n;b++){const u=(b+.5)/n,y=.12+.86*u,r=Math.sqrt(1-Math.min(1,y)**2)*.5+.04,a=b*2.39996,x=Math.sin(a),z=Math.cos(a),o=[x*r,y*.72,z*r],s=.16+R()*.10,d=[x*(1-u*.6),.55+u*.5,z*(1-u*.6)],k=p.length/3,t=(R()-.5)*.09;p.push(o[0]*.55,o[1]*.5,o[2]*.55,o[0]-z*s*.5+d[0]*s*.3,o[1]+d[1]*s*.3,o[2]+x*s*.5+d[2]*s*.3,o[0]+z*s*.5+d[0]*s*.3,o[1]+d[1]*s*.3,o[2]-x*s*.5+d[2]*s*.3,o[0]+d[0]*s,Math.min(1,o[1]+d[1]*s),o[2]+d[2]*s);for(let j=0;j<4;j++){m.push(...d);c.push(t,t,t*.5);}i.push(k,k+1,k+2,k+1,k+3,k+2);}return{positions:p,normals:m,colors:c,indices:i};}
/* Terre ou herbe : ni enrobé, ni béton, ni brique, ni peinture. */
function v063Earth(c){return c[0]-c[2]>.10&&c[0]-c[1]<.15&&c[1]>c[2]&&c[0]<.78?'terre':c[1]>=c[0]&&c[1]>c[2]*1.15&&c[1]<.6?'herbe':'';}
class V063Cover{
 constructor(pipe){this.pipe=pipe;this.gl=pipe.gl;const M=d=>pipe.r.createMesh(d);this.kinds=[[M(v063Tuft(15,.030,1)),M(v063Tuft(6,.060,2))],[M(v063Cushion(64,1)),M(v063Cushion(26,2))],[M(v061Lump('rock',5,8)),M(v061Lump('rock',4,5))]];this.cells=new Map();this.stats={cells:0,blades:0,filled:0};}
 clear(){for(const c of this.cells.values())if(c.buffer)this.gl.deleteBuffer(c.buffer);this.cells.clear();}
 /* Sols et obstacles des instances, rangés par cases de 8 m. */
 index(w){const g=new Map(),put=(a,b,c,d,o)=>{for(let x=Math.floor(a/8);x<=Math.floor(b/8);x++)for(let z=Math.floor(c/8);z<=Math.floor(d/8);z++){const k=x+':'+z;let l=g.get(k);if(!l)g.set(k,l=[]);l.push(o);}};
  for(const d of w.staticDraws){const s=d.scale;if(!s||!d.pos||d.v061Kind==='mount'||Math.min(s[0],s[2])>400)continue;const r=d.mesh==='cube'||!d.mesh?Math.hypot(s[0],s[2])/2:Math.max(s[0],s[2])/2,a=d.rotY||0;if(!Number.isFinite(r)||r>400)continue;put(d.pos[0]-r,d.pos[0]+r,d.pos[2]-r,d.pos[2]+r,{x:d.pos[0],z:d.pos[2],c:Math.cos(a),s:Math.sin(a),hx:s[0]/2,hz:s[2]/2,lo:d.pos[1]-s[1]/2,hi:d.pos[1]+s[1]/2,box:d.mesh==='cube'||!d.mesh,soil:(d.mesh==='cube'||!d.mesh)&&Math.min(s[0],s[2])>=5&&(d.alpha??1)===1&&!d.emissive?v063Earth(d.color||[0,0,0]):'',color:d.color});}
  for(const c of w.colliders)if(!c.disabled&&[c.minX,c.maxX,c.minZ,c.maxZ].every(Number.isFinite)&&c.maxX-c.minX<400)put(c.minX,c.maxX,c.minZ,c.maxZ,{wall:c});return g;}
 authored(w,x,z){const floor=detailGround(w,x,z)||0;let top=-1e9,soil=null;const list=this.grid.get(Math.floor(x/8)+':'+Math.floor(z/8));if(!list)return null;
  for(const o of list){if(o.wall){const c=o.wall;if((c.maxY??20)>floor+.1&&(c.minY??-1)<floor+2&&v017ColliderHit(c,x,z,.25))return null;continue;}const dx=x-o.x,dz=z-o.z,u=o.c*dx-o.s*dz,v=o.s*dx+o.c*dz,pad=.12;if(o.box?Math.abs(u)>o.hx+pad||Math.abs(v)>o.hz+pad:(u/(o.hx+pad))**2+(v/(o.hz+pad))**2>1)continue;if(o.hi>floor+.13){if(o.lo<floor+7)return null;continue;}if(o.hi>top){top=o.hi;soil=o;}}
  return soil?.soil&&top>floor-.25?{y:top,color:soil.color,lush:soil.soil==='herbe'?1:0,real:0}:null;}
 measured(w,x,z){if(v046Blocked(w,x,z))return null;const s=v046SurfaceAt([x,0,z],w.v046Records);if(s.water)return null;const h=v047Height(v047Bank(w),x,z).height;return h===null||!Number.isFinite(h)?null:{y:Math.max(0,h)-.07,color:s.forest?[.40,.42,.25]:[.45,.44,.27],lush:.7,real:s.forest?0:1};}
 fill(w,ix,iz){const real=!!w.v046,R=detailRng('couvert:'+(real?'terre':w.id)+':'+ix+':'+iz),lists=[[],[],[]],N=real?320:256,wave=(x,z)=>.5+.25*Math.sin(x*.21+Math.sin(z*.13)*2)+.25*Math.sin(z*.27+Math.sin(x*.17)*1.7);
  for(let k=0;k<N;k++){const lx=((k%16)+R())*V063_CELL/16,lz=(Math.floor(k/16)+R())*16/N*V063_CELL,x=ix*V063_CELL+lx,z=iz*V063_CELL+lz,a=R(),b=R(),t=R(),v=R(),n=wave(x,z);const stone=a<.13,shrub=!stone&&a<.19;if(!stone&&b>(n-.18)*1.5+(real?.38:.10))continue;const s=real?this.measured(w,x,z):this.authored(w,x,z);if(!s)continue;
   const rot=t*TAU,c=s.color;let q,color,wind=1;if(stone){const r=.05+.20*b**3;q=[r*(1+v*.5),r*.62,r];color=cMix(c,[.66,.64,.57],.35+.4*v);wind=0;}else if(shrub){const r=.30+.40*v;q=[r*1.15,r*.62,r*1.15];color=cMix([.30,.35,.20],[.45,.45,.34],v);wind=.35;}else{const h=.16+.30*v*(.4+n);q=[h*1.25,h,h*1.25];color=cMix(cMix(c,[.70,.61,.34],.60),[.36,.42,.18],(s.lush*.6+.25)*n);}
   lists[stone?2:shrub?1:0].push(lx,s.y-(stone?q[1]*.12:.02)+(stone?q[1]*.30:0),lz,Math.cos(rot),q[0],q[1],q[2],Math.sin(rot),...color,s.real?-1:0,wind,1,1);}
  const all=lists.flat(),gl=this.gl,key=ix+':'+iz,old=this.cells.get(key),cell={x:ix*V063_CELL,z:iz*V063_CELL,n:lists.map(l=>l.length/15),stamp:this.stamp,buffer:null,lo:1e9,hi:-1e9};for(let i=1;i<all.length;i+=15){cell.lo=Math.min(cell.lo,all[i]);cell.hi=Math.max(cell.hi,all[i]);}if(old?.buffer)gl.deleteBuffer(old.buffer);if(all.length){cell.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,cell.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(all),gl.STATIC_DRAW);}this.cells.set(key,cell);this.stats.filled++;return cell;}
 reach(){return settings.quality==='high'?V059.tier<1?34:V059.tier<2?22:0:V059.tier<1?22:0;}
 update(cam){const w=world,reach=this.reach();if(!reach||!w||w.v020Interior||w.v050CityInterior||w.isShelter||w.env?.indoor||w.v046&&!w.v046Records)return[];
  if(this.world!==w){this.clear();this.world=w;this.grid=null;this.stamp=0;this.source=null;this.fresh=true;}
  const source=w.v046?w.v046Records:w.staticDraws.length;if(source!==this.source){this.source=source;this.stamp++;this.grid=w.v046?null:this.index(w);}
  const R=Math.ceil(reach/V063_CELL),cx=Math.floor(cam[0]/V063_CELL),cz=Math.floor(cam[2]/V063_CELL),want=[],out=[],end=performance.now()+(this.fresh?24:1.6);for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const x=(cx+i+.5)*V063_CELL-cam[0],z=(cz+j+.5)*V063_CELL-cam[2],q=Math.hypot(x,z);if(q>reach+V063_CELL*.7)continue;const key=(cx+i)+':'+(cz+j),c=this.cells.get(key);if(c)out.push([c,q]);if(!c||c.stamp!==this.stamp)want.push([q+(c?100:0),cx+i,cz+j]);}
  want.sort((a,b)=>a[0]-b[0]);for(const[q,i,j]of want){const c=this.fill(w,i,j);if(q<100)out.push([c,q]);if(performance.now()>end)break;}this.fresh=want.length>20&&this.fresh;
  if(this.cells.size>R*R*12)for(const[k,c]of this.cells)if(Math.hypot(c.x-cam[0],c.z-cam[2])>reach*2.2){if(c.buffer)this.gl.deleteBuffer(c.buffer);this.cells.delete(k);}
  return out.filter(([c])=>c.buffer);}
 draw(list,p,cam,test){const gl=this.gl;let calls=0,tris=0,n=0;p.u.uReach(this.reach());for(const[c,q]of list){const mid=[c.x+4-cam[0],(c.lo+c.hi)/2-cam[1],c.z+4-cam[2]];if(!test(mid,6.4+(c.hi-c.lo)/2))continue;p.u.uShift([c.x-cam[0],-cam[1],c.z-cam[2]]);let o=0;
   for(let k=0;k<3;k++){const m=this.kinds[k][q>15?1:0];if(c.n[k]){this.pipe.vao(m,true);gl.bindBuffer(gl.ARRAY_BUFFER,c.buffer);for(let i=0;i<4;i++)gl.vertexAttribPointer(3+i,i===3?3:4,gl.FLOAT,false,60,o+i*16);if(!m.c)gl.vertexAttrib3f(2,0,0,0);gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,c.n[k]);calls++;tris+=m.count/3*c.n[k];n+=c.n[k];}o+=c.n[k]*60;}}
  this.stats.cells=list.length;this.stats.blades=n;return{calls,tris,n};}
}

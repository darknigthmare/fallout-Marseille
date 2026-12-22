/* Rendu WebGL2 : ombres en cascade, HDR, nuages volumétriques, éclairage indirect
   écran, instanciation et niveaux de détail. Sans WebGL2 ou en qualité basse,
   GLRenderer garde son chemin historique ; aucune règle de jeu n'est touchée. */
const V059={weather:null,scale:1,tier:0,force:null,error:null,stats:{},slow:0,fast:0,flash:0,nextFlash:0,last:0,rain:null,shelter:0,shelterAt:0};
const V059_CELL=160;
/* Cellules de monde : un quartier est téléversé une fois et entre ou sort en
   entier. Auparavant chaque bâtiment franchissant 720 m reconstruisait son lot. */
function v059AssignCells(w){
 if(!w?.v046)return;const cells=new Map(),groups=new Map(),rest=[];
 for(const d of w.staticDraws){
  if(!(d.v046Tile||d.v046Terrain)||!['prism','geoSurface','terrain','flatpoly'].includes(d.mesh)){rest.push(d);continue;}
  const kind=v060Layer(d); // une couche par lot : le sol est percé par l'eau, pas les murs
  // Les sols se recouvrent : leur ordre d'origine reste entier dans la tuile.
  const key=(d.v046Tile||'terrain')+'|'+(d.mesh==='flatpoly'?'sol'+(d.v060Sea?':mer':''):(kind==='solid'?'':kind+'|')+Math.floor(d.pos[0]/V059_CELL)+'|'+Math.floor(d.pos[2]/V059_CELL)),b=d.v046Bounds||(d.v046Bounds=v046DrawBounds(d));
  let c=cells.get(key);if(!c){cells.set(key,c={key,minX:b.minX,maxX:b.maxX,minZ:b.minZ,maxZ:b.maxZ});groups.set(key,[]);}
  c.minX=Math.min(c.minX,b.minX);c.maxX=Math.max(c.maxX,b.maxX);c.minZ=Math.min(c.minZ,b.minZ);c.maxZ=Math.max(c.maxZ,b.maxZ);d.v059Cell=c;groups.get(key).push(d);
 }
 w.staticDraws=[...groups.values()].flat().concat(rest);
}
const v059Create=GLRenderer.prototype.createMesh;GLRenderer.prototype.createMesh=function(data){const m=v059Create.call(this,data),p=data.positions,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){const v=p[i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}m.center=lo.map((v,i)=>(v+hi[i])/2);m.radius=Math.hypot(...lo.map((v,i)=>(hi[i]-v)/2));return m;};
function v059Outdoor(env){return!env.indoor&&!world?.v020Interior;}
function v059Active(){const r=renderer;if(!r||r.isFallback||V059.error||V059.force===false||typeof WebGL2RenderingContext==='undefined'||!(r.gl instanceof WebGL2RenderingContext))return false;if(V059.force)return true;return settings.quality!=='low'&&!r.v059Software;}

class V059Pipeline{
 constructor(r){
  const gl=this.gl=r.gl;this.r=r;this.frame=0;this.history=0;
  if(!gl.getExtension('EXT_color_buffer_float'))throw Error('Rendu flottant indisponible');gl.getExtension('OES_texture_float_linear');
  this.programs={};this.targets=[];this.fbo=gl.createFramebuffer();this.cascades=[];
  this.noise=this.makeNoise();this.detail=this.makeDetail();
  this.skyTex=this.tex2D(MistralSky.LW,MistralSky.LH,gl.RGBA16F);this.skyKey='';this.ambient=null;
  this.water=new V060Water(this);this.ground=new V060Ground(this);this.models=new V061Models(this);this.cover=new V063Cover(this);this.hands=new V061Hands(this);this.view=new V064View(this);this.fx=new V064Fx(this);this.inst=gl.createBuffer();this.vaos=new WeakMap();
  this.lods={...this.models.kinds,cube:[this.models.cube,r.meshes.cube,r.meshes.cube],roof:[r.meshes.roof],wedge:[r.meshes.wedge],
   sphere:[r.createMesh(sphereData(14,22)),r.meshes.sphere,r.createMesh(sphereData(4,6))],
   cylinder:[this.models.cyl[0],this.models.cyl[1],r.createMesh(cylinderData(5))],cone:[r.meshes.cone,r.meshes.cone,r.createMesh(coneData(5))]};
 }
 program(name,vs,fs,defines=''){
  const key=name+defines;if(this.programs[key])return this.programs[key];const gl=this.gl,p=gl.createProgram(),put=s=>s.replace('#version 300 es\n','#version 300 es\n'+defines);
  for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,put(s));gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(name+' : '+gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(name+' : '+gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);let unit=0;gl.useProgram(p);
  for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),id=a.name.replace('[0]',''),l=gl.getUniformLocation(p,a.name);
   if([gl.SAMPLER_2D,gl.SAMPLER_3D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D_ARRAY_SHADOW].includes(a.type)){const slot=unit++,target=a.type===gl.SAMPLER_2D?gl.TEXTURE_2D:a.type===gl.SAMPLER_3D?gl.TEXTURE_3D:gl.TEXTURE_2D_ARRAY;gl.uniform1i(l,slot);u[id]=t=>{gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(target,t);};}
   else u[id]=a.type===gl.FLOAT?v=>gl.uniform1f(l,v):a.type===gl.INT?v=>gl.uniform1i(l,v):a.type===gl.INT_VEC2?v=>gl.uniform2iv(l,v):a.type===gl.FLOAT_VEC2?v=>gl.uniform2fv(l,v):a.type===gl.FLOAT_VEC3?v=>gl.uniform3fv(l,v):a.type===gl.FLOAT_VEC4?v=>gl.uniform4fv(l,v):a.type===gl.FLOAT_MAT3?v=>gl.uniformMatrix3fv(l,false,v):v=>gl.uniformMatrix4fv(l,false,v);}
  return this.programs[key]={p,u};
 }
 use(prog,values){this.gl.useProgram(prog.p);for(const s of values)for(const k in s)prog.u[k]?.(s[k]);}
 tex2D(w,h,format,filter=this.gl.LINEAR){const gl=this.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t;}
 target(w,h,formats,depth){const gl=this.gl,f=gl.createFramebuffer(),t={f,w,h,tex:[]};gl.bindFramebuffer(gl.FRAMEBUFFER,f);formats.forEach((x,i)=>{t.tex.push(this.tex2D(w,h,x));gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t.tex[i],0);});gl.drawBuffers(formats.map((_,i)=>gl.COLOR_ATTACHMENT0+i));if(depth){t.depth=this.tex2D(w,h,gl.DEPTH_COMPONENT24,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t.depth,0);}if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cible de rendu incomplète');this.targets.push(t);return t;}
 makeNoise(){const gl=this.gl,n=64,t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,t);const levels=5;gl.texStorage3D(gl.TEXTURE_3D,levels,gl.RGBA8,n,n,n);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const p=this.program('bruit',V059_GLSL.full,V059_GLSL.noiseF);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.viewport(0,0,n,n);this.flat();gl.useProgram(p.p);for(let z=0;z<n;z++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,0,z);p.u.uZ((z+.5)/n);gl.drawArrays(gl.TRIANGLES,0,3);}
  gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,null,0,0);gl.bindTexture(gl.TEXTURE_3D,t);gl.generateMipmap(gl.TEXTURE_3D);return t;}
 /* Relief de matière raccordable : normale (RG), usure large (B), grain (A). */
 makeDetail(){const gl=this.gl,n=256,rng=detailRng('mistral-matiere'),octave=f=>{const g=Float32Array.from({length:f*f},()=>rng());return(x,y)=>{x*=f/n;y*=f/n;const i=Math.floor(x),j=Math.floor(y),s=v=>v*v*(3-2*v),u=s(x-i),v=s(y-j),a=(p,q)=>g[(q%f)*f+p%f];return lerp(lerp(a(i,j),a(i+1,j),u),lerp(a(i,j+1),a(i+1,j+1),u),v);};},fs=[4,8,16,32,64,128].map(octave),h=new Float32Array(n*n),big=new Float32Array(n*n),out=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=fs.map(f=>f(x,y)),k=y*n+x;big[k]=v[0]*.4+v[1]*.3+v[2]*.2+v[3]*.1;h[k]=v[2]*.25+v[3]*.3+v[4]*.25+v[5]*.2;}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,dx=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],dy=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x];out[k*4]=clamp(127.5-dx*330,0,255);out[k*4+1]=clamp(127.5-dy*330,0,255);out[k*4+2]=big[k]*255;out[k*4+3]=h[k]*255;}
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,out);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,4);return t;}
 flat(){const gl=this.gl;gl.bindVertexArray(null);for(let i=0;i<7;i++){gl.disableVertexAttribArray(i);gl.vertexAttribDivisor(i,0);}gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(false);}
 pass(target,prog,...values){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,target?target.f:null);gl.viewport(0,0,target?target.w:this.r.canvas.width,target?target.h:this.r.canvas.height);this.use(prog,values);gl.drawArrays(gl.TRIANGLES,0,3);}
 options(){const high=settings.quality==='high',t=V059.tier;return{shadow:high&&t<1?2048:1024,cascades:t<2?3:2,taps:high&&t<1?12:6,gi:t<2,vol:high&&t<1,giTaps:high?10:6,samples:high&&t<1?4:t<2?2:0,cloud:high&&t<1?44:t<2?28:18,light:high&&t<1?5:3,cloudDiv:t<1?2.5:3.5};}
 resize(o){const gl=this.gl,w=Math.max(64,Math.round(this.r.canvas.width*V059.scale)),h=Math.max(64,Math.round(this.r.canvas.height*V059.scale)),key=[w,h,o.samples,o.shadow,o.cascades,o.cloudDiv].join();if(key===this.key)return;this.dispose();this.key=key;this.w=w;this.h=h;
  const hdr=gl.RGBA16F,half=[Math.ceil(w/2),Math.ceil(h/2)];this.scene=this.target(w,h,[hdr],true);this.back=this.target(w,h,[hdr],true);
  if(o.samples){const f=gl.createFramebuffer(),n=Math.min(o.samples,...gl.getInternalformatParameter(gl.RENDERBUFFER,hdr,gl.SAMPLES).slice(0,1));this.ms={f,w,h,rb:[]};gl.bindFramebuffer(gl.FRAMEBUFFER,f);for(const[format,at]of[[hdr,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){const b=gl.createRenderbuffer();this.ms.rb.push(b);gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,format,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,b);}if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Antialiasing HDR indisponible');}
  this.gi=[0,1].map(()=>this.target(...half,[hdr,hdr]));const cw=Math.ceil(w/o.cloudDiv),ch=Math.ceil(h/o.cloudDiv);this.clouds=[0,1].map(()=>this.target(cw,ch,[hdr]));this.history=0;
  this.bloom=[];for(let i=0,bw=half[0],bh=half[1];i<5&&bw>8&&bh>8;i++,bw=Math.ceil(bw/2),bh=Math.ceil(bh/2))this.bloom.push(this.target(bw,bh,[gl.R11F_G11F_B10F]));
  const t=this.shadowTex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.DEPTH_COMPONENT24,o.shadow,o.shadow,3);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v);
  this.shadowF=[0,1,2].map(i=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,t,0,i);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return f;});this.cascades=[];}
 dispose(){const gl=this.gl;this.fx?.drop();for(const t of this.targets){gl.deleteFramebuffer(t.f);t.tex.forEach(x=>gl.deleteTexture(x));if(t.depth)gl.deleteTexture(t.depth);}this.targets=[];if(this.ms){gl.deleteFramebuffer(this.ms.f);this.ms.rb.forEach(b=>gl.deleteRenderbuffer(b));this.ms=null;}if(this.shadowTex){gl.deleteTexture(this.shadowTex);this.shadowF.forEach(f=>gl.deleteFramebuffer(f));this.shadowTex=null;}}
 vao(m,instanced){const gl=this.gl;let v=this.vaos.get(m);if(v){gl.bindVertexArray(v);return;}v=gl.createVertexArray();this.vaos.set(m,v);gl.bindVertexArray(v);for(const[b,i]of[[m.p,0],[m.n,1],[m.c,2]])if(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i);if(instanced){for(let i=3;i<7;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}}}
 /* Trie une fois les objets de l'image : primitives instanciables d'un côté,
    géométrie géographique de l'autre. Les positions deviennent relatives. */
 gather(draws,cam){
  this.models.scan();const tagged=new Map(),leaves=[];
  const{prepared}=v018PrepareGL(this.r,draws),prims=[],geo=[],ground=[],road=[],leaf=[],water=[],clear=[],lamps=new Map(),slots={},fake={uniform3fv(){},uniform1f(k,v){slots[k]=v;}},probe={gl:fake,_v028U:{uWristPos:'p',uWristColor:'c',uWristOn:'on',uWristVisible:'visible',uLocalAmbient:'ambient'}};
  for(const d of prepared){if(d.hidden)continue;v028SetGLPiece(probe,d);const visible=slots.visible,ambient=slots.ambient;
   if(d._v018Batch||v018Custom(d)){const item={d,meshes:d._v018Batch?d._v018Batch.meshes:v018GeoMeshes(this.r,d),visible,ambient,alpha:d.alpha??1};if(item.alpha<1)clear.push(item);else{const k=world?.v046?v060Layer(d):'solid';if(k==='sea')continue;({ground,road,leaf,water}[k]||geo).push(item);}continue;}
   const s=d.scale||[1,1,1],rel=vSub(d.pos,cam),item=d.v063Ridge?{d:d.v063Ridge,s:d.v063Ridge.scale,rel:vSub(d.v063Ridge.pos,cam),radius:Math.hypot(...d.v063Ridge.scale)*.5,visible,ambient,alpha:1}:{d,s,rel,radius:Math.hypot(s[0],s[1],s[2])*.5,visible,ambient,alpha:d.alpha??1};if(!this.lods[d.mesh||'cube'])continue;if(d.v061){let l=tagged.get(d.v061);if(!l)tagged.set(d.v061,l=[]);l.push(item);}else(item.alpha<1?clear:d.v061Kind==='leaf'||d.v061Kind==='conifer'?leaves:prims).push(item);
   if((d.emissive||0)>=.15&&Math.max(...s)<3){const q=vLen(rel);if(q<75){const c=d.color||COLORS.white,k=d.pos.map(v=>Math.round(v/3)).join();let l=lamps.get(k);if(!l)lamps.set(k,l={p:[0,0,0],c:[0,0,0],w:0});const w=Math.max(.35,d.emissive)*Math.min(1.5,.35+item.radius);for(let i=0;i<3;i++){l.p[i]+=rel[i]*w;l.c[i]=Math.max(l.c[i],c[i]**2.2*w);}l.w+=w;}}
  }
  const actors=this.models.resolve(tagged,prims,cam,leaves);
  return{prims,leaves,actors,geo,ground,road,leaf,water,clear,lamps:[...lamps.values()].map(l=>{const p=l.p.map(v=>v/l.w);return{p,c:l.c,q:vLen(p)};}).sort((a,b)=>a.q-b.q).slice(0,12)};
 }
 /* px : pixels par radian. Moins d'un pixel → non dessiné ; sinon maillage selon la taille. */
 instances(prims,test,px,minPixels){const groups=new Map();for(const it of prims){const dist=Math.max(.1,vLen(it.rel)-it.radius),size=it.radius*2*px/dist;if(size<minPixels||!test(it.rel,it.radius))continue;const name=it.d.v061Kind||it.d.mesh||'cube',set=this.lods[name],m=set[Math.min(set.length-1,size>(name==='cube'?34:90)?0:size>9?1:2)];let g=groups.get(m);if(!g)groups.set(m,g=[]);g.push(it);}return groups;}
 drawInstances(groups,bevel=null){const gl=this.gl;let calls=0,tris=0,n=0;for(const[m,list]of groups){if(bevel!==null&&!!m.bevel!==bevel)continue;const a=new Float32Array(list.length*15);let o=0;for(const it of list){const d=it.d,c=d.color||COLORS.white,r=d.rotY||0,s=it.s;a[o++]=it.rel[0];a[o++]=it.rel[1];a[o++]=it.rel[2];a[o++]=Math.cos(r);a[o++]=s[0];a[o++]=s[1];a[o++]=s[2];a[o++]=Math.sin(r);a[o++]=c[0];a[o++]=c[1];a[o++]=c[2];a[o++]=d.emissive||0;a[o++]=it.visible;a[o++]=it.ambient;a[o++]=it.alpha;}
   this.vao(m,true);gl.bindBuffer(gl.ARRAY_BUFFER,this.inst);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STREAM_DRAW);for(let i=0;i<4;i++)gl.vertexAttribPointer(3+i,i===3?3:4,gl.FLOAT,false,60,i*16);if(!m.c)gl.vertexAttrib3f(2,0,0,0);gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,list.length);calls++;tris+=m.count/3*list.length;n+=list.length;}return{calls,tris,n};}
 drawGeo(list,cam,test){const gl=this.gl;let calls=0,tris=0,culled=0;gl.vertexAttrib4f(3,-cam[0],-cam[1],-cam[2],1);gl.vertexAttrib4f(4,1,1,1,0);for(const it of list){const c=it.d._v018Batch?[0,0,0]:it.d.color||COLORS.white;let set=false;for(const m of it.meshes){if(!test(vSub(m.center,cam),m.radius)){culled++;continue;}if(!set){gl.vertexAttrib4f(5,c[0],c[1],c[2],it.d.emissive||0);gl.vertexAttrib3f(6,it.visible,it.ambient,it.alpha);set=true;}this.vao(m,false);if(!m.c)gl.vertexAttrib3f(2,0,0,0);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);calls++;tris+=m.count/3;}}return{calls,tris,culled};}
 sunState(env){const S=MistralSky,h=state.worldTime??12,w=V059.weather,s=S.sun(h),m=S.moon(h),night=clamp(-s[1]*7+.05,0,1),key=s.map(v=>v.toFixed(3)).join()+w.haze.toFixed(1);
  if(key!==this.skyKey){this.skyKey=key;this.lut=S.lut(s,w.haze,this.lut);const gl=this.gl,data=this.lut;for(let i=0;i<data.length;i+=4){data[i]+=.0035;data[i+1]+=.0058;data[i+2]+=.011;}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.skyTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,S.LW,S.LH,gl.RGBA,gl.FLOAT,data);this.ambient=S.ambient(data);}
  const over=clamp((w.cover-.5)/.42,0,1),sunUp=s[1]>-.015,L=sunUp?s:m,T=S.transmittance(.05,s[1],w.haze),top=S.transmittance(2.4,s[1],w.haze),moon=.16*night*clamp(m[1]*5,0,1),fade=clamp((s[1]+.015)*30,0,1),dim=1-.93*over;
  const sunC=sunUp?T.map(v=>v*S.SUN*fade*dim):[.62,.75,1].map(v=>v*moon*dim),sunTop=sunUp?top.map(v=>v*S.SUN*clamp((s[1]+.05)*14,0,1)):[.62,.75,1].map(v=>v*moon*1.3);
  const y=a=>a[0]*.2126+a[1]*.7152+a[2]*.0722,g=y(this.ambient.sky)*.72,sky=this.ambient.sky.map((v,i)=>lerp(v,g*[.97,1,1.03][i],over)*1.15+.012*night),hor=this.ambient.horizon;
  const illum=y(sunC)*Math.max(L[1],.06)*.75+y(sky),flash=V059.flash;return{s,m,L:vNorm(L),night,over,sunC,sunTop,sky:sky.map((v,i)=>v+flash*[.6,.7,.9][i]*illum*2),hor,exposure:1.37*(1-.28*over-.16*w.rad)/Math.pow(illum+.018,.80),disc:T.map(v=>v*S.SUN*1.4*fade*(1-over)**2)};}
 render(draws,camera,env){
  const gl=this.gl,o=this.options(),t0=performance.now();this.frame++;this.r.resize();this.resize(o);
  const outdoor=v059Outdoor(env),cam=camera.pos,f=vNorm(camera.dir),roll=v064Frame(f),flatR=vNorm(vCross(f,[0,1,0])),flatU=vCross(flatR,f),right=flatR.map((v,i)=>v*Math.cos(roll)+flatU[i]*Math.sin(roll)),up=vCross(right,f),fov=rad(camera.fov||67),ty=Math.tan(fov/2),tx=ty*this.w/this.h,near=.08,far=world?.geoMacro?900:420,w=V059.weather,sun=this.sunState(env),px=this.h/(2*ty);
  const view=MistralSky.view(f,right,up,tx,ty),inView=(p,r)=>MistralSky.visible(p,r,view,far),mod=(v,n)=>((v%n)+n)%n;
  const V=new Float32Array([right[0],up[0],-f[0],0,right[1],up[1],-f[1],0,right[2],up[2],-f[2],0,0,0,0,1]),VP=m4Multiply(m4Perspective(fov,this.w/this.h,near,far),V);
  const g=this.gather(draws,cam),tGather=performance.now();
  const hs=Math.hypot(sun.s[0],sun.s[2])||1,air=.00016*w.haze+(world?.geoMacro?0:.0004),shared={uL:sun.L,uSunC:outdoor?sun.sunC:[0,0,0],uSunTop:sun.sunTop,uAmbS:sun.sky,uAmbH:sun.hor,uAir:[air,sun.over,sun.night,w.rad],uCover:w.cover,uDens:w.density,uTime:(this.time||0)%3600,uFrame:this.frame%1024,uSky:this.skyTex,uN3:this.noise,uSunAz:[sun.s[0]/hs,sun.s[2]/hs],uCloudCam:[mod(cam[0]-w.offset[0]*3,30000),0,mod(cam[2]-w.offset[1]*3,30000)],uF:f,uR:right,uU:up,uTan:[tx,ty],uNF:[near,far]};
  const maskU=this.water.update(cam),zoneU=this.ground.update(cam),GROUND='#define GROUND 1\n';
  // 1. Ombres : la cascade lointaine est réutilisée tant qu'elle couvre la vue.
  let shadowCalls=0;const lit=outdoor&&Math.max(...sun.sunC)>.01,splits=[0,16,64,world?.geoMacro?330:180],mats=new Float32Array(48),texel=[0,0,0];
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  if(lit){const depth=this.program('ombre',V059_GLSL.depthV,V059_GLSL.depthF),depthG=this.program('ombre',V059_GLSL.depthV,V059_GLSL.depthF,GROUND);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);
   for(let i=0;i<o.cascades;i++){const old=this.cascades[i],interval=i===2?12:i===1?2:1,moved=!old||old.world!==world||vDot(old.L,sun.L)<.99998||vLen(vSub(old.cam,cam))>(i===2?14:2)||vDot(old.f,f)<(i===2?.985:.999);let c=old;
    if(!old||old.world!==world||(this.frame-old.at>=interval&&(moved||i<2))){c=this.cascades[i]=MistralSky.cascade(cam,f,Math.hypot(tx,ty),i?splits[i]*.8:0,splits[i+1]*(i===2?1.08:1),sun.L,o.shadow);Object.assign(c,{at:this.frame,cam:cam.slice(),f,world});const m=MistralSky.cascadeMatrix(c,cam),test=(p,r)=>Math.abs(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])<1+r/c.r&&Math.abs(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])<1+r/c.r;
     gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowF[i]);gl.viewport(0,0,o.shadow,o.shadow);gl.clear(gl.DEPTH_BUFFER_BIT);this.use(depth,[{uVP:m}]);for(const list of[g.geo,g.road,g.leaf])shadowCalls+=this.drawGeo(list,cam,test).calls;this.use(depthG,[{uVP:m},maskU]);shadowCalls+=this.drawGeo(g.ground,cam,test).calls;this.use(depth,[{uVP:m}]);const groups=this.instances(g.prims,(p,r)=>r>c.texel*.7&&test(p,r),px,0);shadowCalls+=this.drawInstances(groups).calls;shadowCalls+=this.drawInstances(this.instances(g.leaves,(p,r)=>r>c.texel*.7&&test(p,r),px,0)).calls;if(g.actors.length){const skin=this.program('ombre',V059_GLSL.depthV,V059_GLSL.depthF,'#define SKIN 1\n');this.use(skin,[{uVP:m}]);shadowCalls+=this.models.draw(g.actors,skin,test).calls;}}
    mats.set(MistralSky.cascadeMatrix(c,cam),i*16);texel[i]=c.texel;}
   gl.disable(gl.POLYGON_OFFSET_FILL);}
  const shadow={uShadow:this.shadowTex,uSM:mats,uTexel:texel,uShadowN:lit?o.cascades:0,uShadowSize:o.shadow},taps=`#define SHADOW_TAPS ${o.taps}\n`;
  // 2. Nuages : basse résolution, stabilisés par reprojection angulaire.
  if(outdoor){this.flat();const[dst,src]=this.frame&1?this.clouds:[this.clouds[1],this.clouds[0]],p=this.program('nuages',V059_GLSL.full,V059_GLSL.cloudF,`#define CLOUD_STEPS ${o.cloud}\n#define LIGHT_STEPS ${o.light}\n`),prev=this.prev||{right,up,f,tan:[tx,ty]};
   if(prev.night!==(sun.s[1]>-.015)||prev.type!==V059.snap)this.history=0;this.history=Math.min(this.history+1,14);
   this.pass(dst,p,shared,{uHist:src.tex[0],uBlend:1/this.history,uCirrus:w.cirrus,uFlash:V059.flash,uPrev:new Float32Array([prev.right[0],prev.up[0],prev.f[0],prev.right[1],prev.up[1],prev.f[1],prev.right[2],prev.up[2],prev.f[2]]),uPrevTan:prev.tan});this.cloud=dst.tex[0];this.prev={right,up,f,tan:[tx,ty],night:sun.s[1]>-.015,type:V059.snap};}
  // 3. Scène HDR.
  const main=this.ms||this.scene;gl.bindFramebuffer(gl.FRAMEBUFFER,main.f);gl.viewport(0,0,this.w,this.h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const exposure=outdoor?sun.exposure:1.2,scene=this.program('scène',V059_GLSL.sceneV,V059_GLSL.sceneF,taps),lp=new Float32Array(48),lc=new Float32Array(36),glow=outdoor?320*sun.night/exposure:2.2;g.lamps.forEach((l,i)=>{lp.set([...l.p,15],i*4);const k=glow*clamp((75-l.q)/12,0,1);lc.set(l.c.map(v=>v*k),i*3);});
  const base=outdoor&&sun.night<.02?0:g.lamps.length,lit_=this.fx.lights(cam,exposure);let lamps=base;for(const l of lit_){const i=lamps<12?lamps++:11;lp.set([...l.p,l.r],i*4);lc.set(l.c,i*3);}
  const wrist=v028LampOrigin(),wristK=outdoor?1.3/exposure:1,uniforms={uVP:VP,uDetail:this.detail,uDetailCam:[mod(cam[0],64),mod(cam[1],64),mod(cam[2],64)],uIndoor:outdoor?0:1,uEmis:outdoor?(.55+sun.night*9)/exposure:1.25,uAnalytic:o.vol?0:1,uRain:w.precip*(1-V059.shelter),uWet:[w.wet,outdoor?1:0,0,settings.reduceMotion?.25:.4+.35*Math.min(1,Math.hypot(...w.wind)/20)],uEdge:world?.geoMacro?[520,712]:[110,330],uWater:COLORS.water,uFogC:(env.fog||[.45,.58,.58]).map(v=>v**2.2),uLegacyL:vNorm(env.sunDir||[.4,.8,.2]),uWristPos:vSub(wrist,cam),uWristColor:v028LampColor().map(v=>v**2.2*2.2*wristK),uWristOn:v028LampActive()?1:0,uLights:lamps,uLP:lp,uLC:lc};
  const e={calls:0,tris:0,culled:0};for(const[define,list]of[['GROUND',g.ground],['ROAD',g.road],['LEAF',g.leaf]]){if(!list.length)continue;const p=this.program('scène',V059_GLSL.sceneV,V059_GLSL.sceneF,taps+`#define ${define} 1\n`);this.use(p,[shared,shadow,uniforms,maskU,zoneU]);p.u.uObject?.(0);const n=this.drawGeo(list,cam,inView);for(const k in e)e[k]+=n[k];}
  this.use(scene,[shared,shadow,uniforms]);scene.u.uObject?.(0);const a=this.drawGeo(g.geo,cam,inView);for(const k in e)a[k]+=e[k];gl.enable(gl.CULL_FACE);const near_=this.instances(g.prims,inView,px,.8);scene.u.uObject?.(1);const b=this.drawInstances(near_,false),add=r=>{for(const k in r)b[k]+=r[k];};
  {const p=this.program('scène',V059_GLSL.sceneV,V059_GLSL.sceneF,taps+'#define BEVEL 1\n');this.use(p,[shared,shadow,uniforms]);p.u.uObject?.(1);add(this.drawInstances(near_,true));}
  if(g.actors.length){const p=this.program('scène',V059_GLSL.sceneV,V059_GLSL.sceneF,taps+'#define SKIN 1\n');this.use(p,[shared,shadow,uniforms]);add(this.models.draw(g.actors,p,inView));}
  if(g.leaves.length){gl.disable(gl.CULL_FACE);const p=this.program('scène',V059_GLSL.sceneV,V059_GLSL.sceneF,taps+'#define LEAF 1\n');this.use(p,[shared,shadow,uniforms]);p.u.uObject?.(0);add(this.drawInstances(this.instances(g.leaves,inView,px,.8)));}
  if(outdoor){const list=this.cover.update(cam);if(list.length){gl.disable(gl.CULL_FACE);const p=this.program('scène',V059_GLSL.sceneV,V059_GLSL.sceneF,taps+'#define GRASS 1\n');this.use(p,[shared,shadow,uniforms,maskU,zoneU]);p.u.uObject?.(0);add(this.cover.draw(list,p,cam,inView));}}
  if(outdoor){const depth=gl.LEQUAL;this.flat();gl.enable(gl.DEPTH_TEST);gl.depthFunc(depth);this.use(this.program('ciel',V059_GLSL.full,V059_GLSL.skyF),[shared,{uSun:sun.s,uMoon:sun.m,uSunDisc:sun.disc,uCloud:this.cloud}]);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);}
  // Eau : relit l'image opaque pour ses reflets et sa transparence.
  let clearCalls=0;if(outdoor&&world?.v046&&(this.water.any||g.water.length)){const sea=this.water.sea(w.wind,cam,this.time||0);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,main.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.back.f);gl.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.FRAMEBUFFER,main.f);gl.viewport(0,0,this.w,this.h);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE);
   const p=this.program('eau',V059_GLSL.waterV,V059_GLSL.waterF,taps+`#define SSR_STEPS ${o.samples?26:14}\n`);this.use(p,[shared,shadow,uniforms,maskU,sea,{uBack:this.back.tex[0],uBackZ:this.back.depth,uWind:Math.hypot(...w.wind),uOpen:settings.reduceMotion?.5:1,uTint:[1,1,1],uGrid:0}]);
   clearCalls+=this.drawGeo(g.water,cam,inView).calls;
   if(this.water.any){p.u.uGrid(1);this.vao(this.water.grid,false);gl.drawElements(gl.TRIANGLES,this.water.grid.count,gl.UNSIGNED_SHORT,0);clearCalls++;}
  }
  if(g.clear.length){gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);this.use(scene,[shared,shadow,uniforms]);for(const it of g.clear){if(it.meshes){gl.disable(gl.CULL_FACE);scene.u.uObject?.(0);clearCalls+=this.drawGeo([it],cam,inView).calls;}else{gl.enable(gl.CULL_FACE);scene.u.uObject?.(1);clearCalls+=this.drawInstances(this.instances([it],inView,px,.8)).calls;}}}
  const held=v061Held();if(held&&this.view.ready())b.tris+=this.view.draw(main,[shared,shadow,uniforms,{uGlow:(outdoor?2.2:1.15)/exposure}],taps,held.rect);else if(held){const p=this.program('scène',V059_GLSL.sceneV,V059_GLSL.sceneF,taps+'#define HELD 1\n'),[x,y,w0,h0]=held.rect;gl.bindFramebuffer(gl.FRAMEBUFFER,main.f);gl.viewport(Math.round(x*this.w),Math.round(y*this.h),Math.round(w0*this.w),Math.round(h0*this.h));gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthRange(0,.02);
   this.use(p,[shared,shadow,uniforms,{uVP:m4Perspective(rad(58),w0*this.w/(h0*this.h),.055,8)}]);p.u.uObject?.(1);clearCalls++;b.tris+=this.hands.draw(held.mesh);gl.depthRange(0,1);gl.viewport(0,0,this.w,this.h);}
  if(this.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.scene.f);gl.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);}
  clearCalls+=this.fx.draw([shared,shadow,uniforms,{uExpo:exposure}],taps,cam,right,up,f,fov);
  // 4. Indirect écran, rayons de lumière, halo, puis image finale.
  this.flat();const color=this.scene.tex[0],depth=this.scene.depth;
  if(o.gi){this.pass(this.gi[0],this.program('indirect',V059_GLSL.full,V059_GLSL.giF,taps.replace(/\d+/,'1')+`#define GI_TAPS ${o.giTaps}\n`),shared,shadow,{uColor:color,uDepth:depth,uPx:[1/this.w,1/this.h],uVol:o.vol&&lit?1:0});this.pass(this.gi[1],this.program('lissage',V059_GLSL.full,V059_GLSL.blurF),shared,{uA:this.gi[0].tex[0],uB:this.gi[0].tex[1],uDepth:depth,uPx:[1/this.gi[0].w,1/this.gi[0].h]});}
  const down=this.program('réduction',V059_GLSL.full,V059_GLSL.downF),upP=this.program('halo',V059_GLSL.full,V059_GLSL.upF);let src=color,sw=this.w,sh=this.h;for(const t of this.bloom){this.pass(t,down,{uA:src,uPx:[.5/sw,.5/sh],uKnee:src===color?1.1/exposure:0});src=t.tex[0];sw=t.w;sh=t.h;}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=this.bloom.length-1;i>0;i--)this.pass(this.bloom[i-1],upP,{uA:this.bloom[i].tex[0],uPx:[1/this.bloom[i].w,1/this.bloom[i].h]});gl.disable(gl.BLEND);
  const rain=outdoor?w.precip*(1-V059.shelter):0;this.pass(null,this.program('final',V059_GLSL.full,V059_GLSL.finalF),shared,{uColor:color,uDepth:depth,uA:this.gi[1].tex[0],uB:this.gi[1].tex[1],uBloom:this.bloom[0].tex[0],uExposure:exposure,uGI:o.gi?1:0,uRain:settings.reduceMotion?rain*.35:rain,uIndoor:outdoor?0:1,uNight:outdoor?sun.night:0,uPx:[1/this.w,1/this.h],uHalf:[1/this.gi[0].w,1/this.gi[0].h],uWindV:w.wind.map(v=>v/14),uRainC:sun.sky.map(v=>v*.32)});
  this.release();const calls=a.calls+b.calls+clearCalls;V059.sun=sun;
  V018.render={backend:'WebGL2 HDR',customMeshes:this.r.staticGeoBatches.stats.sources+this.r.geoMeshes.size,triangles:Math.round(a.tris+b.tris),bufferGroups:[...this.r.geoMeshes.values()].reduce((n,e)=>n+e.meshes.length,0)+this.r.staticGeoBatches.stats.uploads,drawCalls:calls,shadowCalls,instances:b.n,culled:a.culled,batchedMeshes:this.r.staticGeoBatches.stats.sources,batchGroups:this.r.staticGeoBatches.stats.groups,batchBuilds:this.r.staticGeoBatches.stats.builds,resolution:[this.w,this.h],tier:V059.tier,cpu:{gather:+(tGather-t0).toFixed(1),total:+(performance.now()-t0).toFixed(1)}};
 }
 /* Rend le contexte à l'état attendu par le chemin historique. */
 release(){const gl=this.gl;gl.bindVertexArray(null);for(let i=15;i>=0;i--){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindTexture(gl.TEXTURE_3D,null);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.r.canvas.width,this.r.canvas.height);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);}
}

/* Résolution dynamique : la définition interne baisse d'abord, puis les effets. */
function v059Adapt(dt){if(mode!=='PLAYING'||dt<=0||dt>=.25)return;if(dt>.0235){V059.slow+=dt;V059.fast=0;}else{V059.slow=Math.max(0,V059.slow-dt*2);if(dt<.0178)V059.fast+=dt;}
 if(V059.slow>1.2){V059.slow=0;if(V059.scale>.62)V059.scale=Math.max(.6,V059.scale-.12);else if(V059.tier<2){V059.tier++;V059.scale=.85;}}
 else if(V059.fast>20){V059.fast=0;if(V059.scale<1)V059.scale=Math.min(1,V059.scale+.08);}}
function v059Rain(level){const c=audio.ctx;if(!c||c.state!=='running'){return;}if(!V059.rain){if(level<.02)return;const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=1700;f.Q.value=.35;g.gain.value=0;s.connect(f);f.connect(g);g.connect(audio.master);s.start();V059.rain=g;}V059.rain.gain.setTargetAtTime(level*.055,c.currentTime,.6);}
function v059Tick(env){const now=performance.now(),dt=V059.last?Math.min(.25,(now-V059.last)/1000):0;V059.last=now;const type=state.weather?.type||'clear',key=(gameStarted?'jeu':'menu')+':'+(world?.geoMacro?'territoire':world?.id);
 // Arrivée ou chargement : le ciel est déjà établi. En jeu : transition continue.
 if(!V059.weather||V059.scene!==key||V059.owner!==state){const offset=V059.weather?.offset;V059.weather=MistralSky.weather(type);if(offset)V059.weather.offset=offset;V059.snap=(V059.snap||0)+1;V059.scene=key;V059.owner=state;}
 else if(mode==='PLAYING'||mode==='MENU')MistralSky.advance(V059.weather,type,dt);
 v059Adapt(dt);const w=V059.weather,outdoor=v059Outdoor(env);
 if(outdoor&&w.precip>.05&&now>V059.shelterAt){V059.shelterAt=now+400;const p=state.player.pos;V059.covered=!lineOfSight(p,[p[0],p[1]+30,p[2]]);}V059.shelter=clamp(V059.shelter+(V059.covered&&w.precip>.05?dt:-dt)*2,0,1);
 V059.flash=Math.max(0,V059.flash-dt*2.6);if(outdoor&&w.rad>.6&&mode==='PLAYING'&&now>V059.nextFlash){if(V059.nextFlash){if(!settings.reducedFlashes&&!settings.reduceMotion)V059.flash=1;setTimeout(()=>{if(audio.ctx&&mode==='PLAYING')audio.noise(2.4,.16,170);},900+Math.random()*2200);}V059.nextFlash=now+8000+Math.random()*14000;}
 v059Rain(outdoor&&mode==='PLAYING'?w.precip*(1-.6*V059.shelter):0);return dt;}
const v059BaseRender=GLRenderer.prototype.render;GLRenderer.prototype.render=function(draws,camera,env){
 if(this!==renderer||!v059Active())return v059BaseRender.call(this,draws,camera,env);
 try{const dt=v059Tick(env);this.v059??=new V059Pipeline(this);if(!settings.reduceMotion)this.v059.time=(this.v059.time||0)+dt;return this.v059.render(v028PrepareDraws(draws),camera,env);}
 catch(error){console.warn('Rendu avancé indisponible, retour au rendu historique.',error);V059.error=String(error?.message||error);try{this.v059?.dispose();this.v059?.release();}catch{}return v059BaseRender.call(this,draws,camera,env);}
};
function v059AtmosphereAfterInit(){
 v060OsmAfterInit();
 const publish=v046Publish;v046Publish=function(w,...a){const r=publish(w,...a);v059AssignCells(w);return r;};
 if(renderer?.gl){const gl=renderer.gl,x=gl.getExtension('WEBGL_debug_renderer_info');renderer.v059Software=/swiftshader|llvmpipe|softpipe|basic render/i.test(String(gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER)));}
 if(new URLSearchParams(location.search).get('render')==='nextgen')V059.force=true;
 // Le ciel 2D reste la solution de repli et le fond des intérieurs.
 const draw=sky.draw.bind(sky);sky.draw=function(env,ts){if(!v059Active()||!v059Outdoor(env))return draw(env,ts);const s=MistralSky.sun(state.worldTime??12),c=getCamera(ts/1000);V046.sky={worldAzimuth:Math.atan2(s[0],-s[2]),worldElevation:Math.asin(s[1]),cameraDirection:vNorm(c.dir),screen:null};};
 Object.assign(window.__MISTRAL_DEBUG,{v063CoverInfo:()=>renderer?.v059?{...renderer.v059.cover.stats,reach:renderer.v059.cover.reach()}:null,v061Info:()=>renderer?.v059?{...renderer.v059.models.stats,rigs:renderer.v059.models.rigs.size,held:!!v061Held()}:null,v061Sea:()=>renderer?.v059?.water.check(),v060WaterInfo:()=>({mask:!!renderer?.v059?.water.any,paints:renderer?.v059?.ground.paints||0,builds:renderer?.v059?.water.builds||0,meshes:renderer?.v059?.water.meshes.size||0,shores:world?.staticDraws.filter(d=>d.geoLayer==='shore').length||0}),v059Force:v=>{V059.force=v;V059.error=null;return v059Active();},v059Weather:type=>{state.weather={type,timer:9999};V059.weather=null;return type;},v059Quality:(quality,tier=0,scale=1)=>{settings.quality=quality;V059.tier=tier;V059.scale=scale;},v059Info:()=>({active:v059Active(),error:V059.error,software:!!renderer?.v059Software,tier:V059.tier,scale:V059.scale,weather:V059.weather&&deepClone(V059.weather),exposure:V059.sun?.exposure,sun:V059.sun?.s})});
}

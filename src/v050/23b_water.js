/* Eau de surface. Contours : polygones IGN et OSM déjà chargés, jamais modifiés.
   Le relief LiDAR interpole au-dessus des bassins : à l'image seulement, le sol
   est retiré à l'intérieur de ces polygones. Physique et altitudes inchangées.
   Aucune bathymétrie : la teinte vient de la distance au rivage. */
const MistralWater=(()=>{
 /* Niveau d'un plan d'eau intérieur : dixième percentile du terrain sur son contour. */
 function level(heights){const h=heights.filter(Number.isFinite).sort((a,b)=>a-b);return h.length?h[Math.floor((h.length-1)*.1)]:null;}
 /* Berge verticale entre l'eau et le sol. skip(milieu) écarte les coupes de tuile. */
 function bank(rings,water,height,skip=()=>false,step=6){
  const vertices=[],faces=[];
  for(const ring of rings)for(let i=0,n=ring.length;i<n;i++){
   const a=ring[i],b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6||skip([(a[0]+b[0])/2,(a[1]+b[1])/2],a,b))continue;
   const parts=Math.max(1,Math.ceil(l/step));let last=null;
   for(let k=0;k<=parts;k++){const x=a[0]+(b[0]-a[0])*k/parts,z=a[1]+(b[1]-a[1])*k/parts,h=height(x,z),top=Number.isFinite(h)&&h>water+.05?h:null,at=vertices.length;
    if(top!==null){vertices.push([x,water-1.2,z],[x,top,z]);if(last!==null)faces.push([last,at,at+1],[last,at+1,last+1]);last=at;}else last=null;}
  }
  return{vertices,faces};
 }
 /* Houle déterministe. wind en m/s ; amplitudes en mètres, eau ouverte. */
 function waves(wind,calm=1){
  const speed=Math.hypot(...wind),head=Math.atan2(wind[1],wind[0]),sea=Math.min(1,speed/20),out=[];
  for(let i=0;i<10;i++){const length=34*.66**i*(.55+.6*sea),k=Math.PI*2/length,turn=[0,.5,-.42,.85,-.8,.25,-1.2,1.3,-.2,.7][i];
   out.push({x:Math.cos(head+turn),z:Math.sin(head+turn),k,omega:Math.sqrt(9.81*k),amp:length*(.0022+.0085*sea*sea)*calm});}
  return out;
 }
 function height(list,x,z,t){return list.reduce((n,w)=>n+w.amp*Math.sin(w.k*(w.x*x+w.z*z)-w.omega*t),0);}
 return{level,bank,waves,height};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralWater;

if(typeof window!=='undefined'&&typeof v048Import==='function'){
 const v060Import=v048Import;v048Import=async function(w,resource,key,work){
  const record=await v060Import(w,resource,key,work);if(resource.source!=='base')return record;
  const bank=w.v047TerrainBank||V046.terrain,height=(x,z)=>v047Height(bank,x,z).height,n=2**resource.z,margin=.0008;
  // Une coupe de tuile n'est pas un rivage.
  const cut=p=>{const[lat,lon]=v015GeoUnproject(w.id,p[0],p[1]),t=v017LonLatToTile(lat,lon,resource.z),u=t.x-resource.x,v=t.y-resource.y;return Math.min(u,v,1-u,1-v)<margin;};
  for(const d of record.water){
   d.v060Sea=d.v051Water===true||d.geoProperties?.v051Water===true||MistralCityWater.ocean({props:d.geoProperties});
   if(!d.v060Sea){const level=MistralWater.level(d.rings[0].map(p=>height(p[0],p[1])));if(level!==null){d.pos[1]=level+.03;d.waterLevelBasis='MNT : dixième percentile du contour';}}
   const b=MistralWater.bank(d.rings,d.pos[1],height,m=>cut(m));await work.checkpoint(4);if(!b.faces.length)continue;
   const q=v017PolyBounds(d.rings);
   record.draws.push({mesh:'geoSurface',pos:[q.cx,d.pos[1],q.cz],scale:[1,1,1],color:cMix(COLORS.limestone,COLORS.concrete,.45),...b,geoTile:key,v046Tile:key,geoLayer:'shore',v046GeometryId:'shore:'+d.v046GeometryId,shoreBasis:'Contour source ; hauteur du MNT',revision:0,alpha:1});
  }
  return record;
 };
}
/* Couches du rendu : sol percé par l'eau, eau intérieure, mer. */
function v060Layer(d){if(d.v046Terrain||['landcover','landuse','park'].includes(d.geoLayer))return'ground';if(d.geoLayer==='transportation')return'road';if(d.geoLayer==='leaf')return'leaf';if(d.v060Sea)return'sea';if(d.geoLayer==='water'||d.geoLayer==='waterway')return'water';return'solid';}

const V060_WATER_GLSL=(()=>{
 const mask=`uniform sampler2D uMask;uniform vec4 uMaskAt;
vec2 maskUV(vec3 r){return(r.xz-uMaskAt.xy)/uMaskAt.z+.5;}
bool drowned(vec3 r){vec2 u=maskUV(r);if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return false;vec4 m=textureLod(uMask,u,0.);return m.r>.5&&(m.b>.5||abs(r.y+uMaskAt.w-m.g/m.r)<6.);}
`;
 const maskV='#version 300 es\nprecision highp float;layout(location=0)in vec4 a;uniform vec3 uTop;out vec2 v;void main(){v=a.zw;gl_Position=vec4((a.xy-uTop.xy)/uTop.z*2.,0.,1.);}';
 const maskF='#version 300 es\nprecision highp float;in vec2 v;out vec4 o;void main(){o=vec4(1.,v.x,v.y,1.);}';
 const waves=`uniform vec4 uW[10],uP[10];uniform float uGrid,uOpen;
float openness(vec2 u){vec4 m=textureLod(uMask,u,7.5);return mix(.16,1.,smoothstep(.72,1.,m.b))*smoothstep(0.,.75,textureLod(uMask,u,4.).b);}
`;
 return{mask,maskV,maskF,waves,
 vertex:(head,attrs)=>head+attrs+mask+waves+`out vec3 vR,vG;out float vO;
void main(){vec3 p;if(uGrid>.5){p=vec3(aPosition.x,-uMaskAt.w,aPosition.z);float q=length(p.xz)*.07;vO=openness(maskUV(p));for(int i=0;i<10;i++){float f=uW[i].z*q;p.y+=sin(uW[i].z*dot(uW[i].xy,p.xz)+uP[i].x)*uW[i].w*vO*(1.-smoothstep(1.,2.4,f));}vG=vec3(0.,1.,0.);}
 else{p=turn(aPosition*i1.xyz)+i0.xyz;vG=aNormal;vO=.12;}
 vR=p;gl_Position=uVP*vec4(p,1.);}`,
 fragment:(head,common,shadow)=>head+common+shadow+mask+waves+`in vec3 vR,vG;in float vO;layout(location=0)out vec4 o;
uniform sampler2D uDetail,uBack,uBackZ;uniform vec3 uDetailCam,uF,uR,uU,uTint;uniform vec2 uTan,uNF,uEdge;uniform float uRain,uWind;uniform mat4 uVP;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
vec2 rip(vec2 p){return texture(uDetail,p).xy-.5;}
void main(){
 vec2 mu=maskUV(vR);vec4 m0=textureLod(uMask,mu,0.);if(uGrid>.5&&m0.b<.5)discard;
 float dist=length(vR),px=dist*uTan.y*.0028/max(abs(vR.y)/dist,.05);vec3 V=-vR/max(dist,1e-4);
 vec2 g=vec2(0.);float crest=0.,lost=0.;
 for(int i=0;i<10;i++){float k=uW[i].z,a=uW[i].w*vO,f=1.-smoothstep(.5,2.2,k*px),h=k*dot(uW[i].xy,vR.xz)+uP[i].x;g+=uW[i].xy*k*a*cos(h)*f;crest+=a*sin(h)*f;lost+=k*k*a*a*(1.-f);}
 vec2 w=vR.xz+uDetailCam.xz;float t=uTime,near=1./(1.+px*5.),amp=(.10+.30*min(uWind/16.,1.))*mix(.55,1.,vO)*uOpen;
 g+=(rip(w/16.+vec2(t*.017,t*.011))*.8+rip(w.yx/8.-vec2(t*.028,-t*.019))*.7+rip(w/4.+vec2(-t*.05,t*.043))*.6*near+rip(w.yx*.75+vec2(t*.11,-t*.08))*.4*near*near)*amp;
 if(uRain>.01&&dist<40.)for(int j=0;j<2;j++){vec2 c=w*(2.+float(j)*1.7)+float(j)*.37,f=fract(c)-.5;float h=fract(sin(dot(floor(c),vec2(12.99,78.23)))*43758.5),q=fract(t*1.2+h),l=length(f);g+=f/max(l,.02)*sin((l-q*.5)*40.)*smoothstep(.1,0.,abs(l-q*.5))*(1.-q)*uRain*.45*(1.-dist/40.);}
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=max(dot(N,V),.02),rough=clamp(.045+sqrt(lost)*.7+.16*amp*(1.-near),.045,.4);
 // Rivage : moyennes du masque ; ni profondeur mesurée ni fond inventé.
 float s2=textureLod(uMask,mu,2.3).r,s4=textureLod(uMask,mu,4.6).r,s7=textureLod(uMask,mu,7.).b,shallow=1.-smoothstep(.55,1.,s4);
 float lit=max(uL.y,0.),shade=uSunC.g>1e-5?sunShadow(vR,vec3(0.,1.,0.),ign(gl_FragCoord.xy))*cloudShadow(vR):0.;
 vec3 light=uAmbS*.95+uSunC*lit*shade,deep=mix(vec3(.010,.060,.062),vec3(.004,.034,.062),s7),body=mix(deep,vec3(.030,.135,.125),shallow*.75)*uTint;
 body=mix(body,vec3(.045,.060,.048),uRain*.25);
 vec3 col=body*light*.42;
 float back=pow(max(dot(-V,normalize(uL+vec3(0.,-.25,0.)))*.5+.5,0.),4.);col+=vec3(.012,.085,.075)*uSunC*shade*back*clamp(crest*1.6+.12*vO,0.,.6)*.5;
 // Objets immergés proches : absorption par l'épaisseur d'eau traversée.
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(uBackZ,0));float z=dot(vR,uF);vec2 ruv=clamp(uv+g*.05/(1.+z*.06),vec2(.001),vec2(.999));float bz=lin(textureLod(uBackZ,ruv,0.).r);if(bz<z){ruv=uv;bz=lin(textureLod(uBackZ,uv,0.).r);}
 float thick=(bz-z)*dist/max(z,.05);vec3 through=exp(-max(thick,0.)*vec3(1.5,.62,.55));if(textureLod(uBackZ,ruv,0.).r<1.)col=mix(col,textureLod(uBack,ruv,0.).rgb*vec3(.75,.95,.92),through*step(0.,thick));
 // Réflexion : tracé dans l'image, ciel et nuages en repli.
 vec3 R=reflect(-V,N);R.y=max(R.y,.012);{float q=ign(gl_FragCoord.yx+17.)*6.2832,r=rough*rough*.9*ign(gl_FragCoord.xy+31.);R+=vec3(cos(q)*r*.5,abs(sin(q))*r,0.);}R=normalize(R);vec3 env=sky(R);
 if(uCover>.02){float cy=1750./max(R.y,.08);vec3 cp=vec3(uCloudCam.x,0.,uCloudCam.z)+R*cy;float cd=smoothstep(.0,.3,cloudDensity(vec3(cp.x,1750.,cp.z),.3,false))*smoothstep(.03,.22,R.y);env=mix(env,uAmbS*.27+uSunTop*.045*(1.-uAir.y),cd*.75);}
 float jit=ign(gl_FragCoord.xy),hit=0.;vec3 ref=vec3(0.);float len=clamp(z*2.6+40.,60.,460.),prev=0.;
 for(int i=1;i<=SSR_STEPS;i++){float q=(float(i)-1.+jit)/float(SSR_STEPS),ray=len*q*q+.15;vec3 p=vR+R*ray;vec4 c=uVP*vec4(p,1.);vec2 u=c.xy/c.w*.5+.5;if(c.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;
  float d=textureLod(uBackZ,u,0.).r,gap=c.w-lin(d);if(d<1.&&gap>0.&&gap<max(1.2,(ray-prev)*2.+ray*.05)){float a=prev,b=ray;for(int k=0;k<5;k++){float h=(a+b)*.5;vec4 e=uVP*vec4(vR+R*h,1.);vec2 y=e.xy/e.w*.5+.5;if(e.w>lin(textureLod(uBackZ,y,0.).r))b=h;else a=h;}
   vec4 e=uVP*vec4(vR+R*b,1.);u=e.xy/e.w*.5+.5;vec2 q2=smoothstep(vec2(0.),vec2(.07),u)*smoothstep(vec2(0.),vec2(.07),1.-u);ref=min(textureLod(uBack,u,0.).rgb,vec3(60.));hit=q2.x*q2.y;break;}prev=ray;}
 env=mix(env,ref,hit);
 float F=.02+.98*pow(1.-nv,5.);F=mix(F,F*.62,clamp(rough*2.2,0.,1.));col=mix(col,env,F);
 vec3 H=normalize(uL+V);float a2=pow(rough,4.)+1e-6,nh=max(dot(N,H),0.),D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)),fh=.02+.98*pow(1.-max(dot(H,V),0.),5.);
 col+=uSunC*min(D*fh*.25/max(nv,.12),14.)*max(dot(N,uL),0.)*shade;
 // Écume : bord animé, puis moutons quand le vent les justifie.
 vec4 n1=texture(uDetail,w/5.+vec2(t*.022,-t*.017)),n2=texture(uDetail,w.yx/1.7+g*.25-vec2(t*.03));float lace=smoothstep(.40,.72,n1.a*.55+n2.a*.55);
 float edge=(1.-smoothstep(.62,.97,s2+.10*sin(t*.9+n1.b*9.)))*(.10+.90*smoothstep(.1,.8,vO))*uOpen,cap=smoothstep(.35,.95,crest/max(.02,uP[0].y)*.6+n1.b*.55-.15)*smoothstep(8.,17.,uWind)*vO;
 float foam=clamp(edge*lace*1.2+cap*lace,0.,1.)*(uGrid>.5?1.:.35);col=mix(col,vec3(.62,.66,.66)*light*.32,foam*.85);
 vec3 dir=vR/max(dist,1e-4),hz=sky(normalize(vec3(dir.x,max(dir.y,.015),dir.z)));col=mix(col,hz*.82,1.-exp(-dist*uAir.x));col=mix(col,hz,smoothstep(uEdge.x,uEdge.y,length(vR.xz)));
 o=vec4(min(col,vec3(400.)),0.);}`};
})();

/* Masque vu du dessus, vagues et passe d'eau. Le masque suit la caméra par pas. */
const V060_SPAN=1536,V060_MASK=2048;
class V060Water{
 constructor(pipe){this.pipe=pipe;const gl=this.gl=pipe.gl;this.meshes=new Map();this.builds=0;
  const t=this.mask=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,11,gl.RGBA16F,V060_MASK,V060_MASK);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);
  const p=[],n=[],idx=[],A=180,R=112;for(let j=0;j<R;j++){const r=.35*1.0716**j;for(let i=0;i<A;i++){const a=(i+(j&1)*.5)/A*TAU;p.push(Math.cos(a)*r,0,Math.sin(a)*r);n.push(0,1,0);if(j){const b=(j-1)*A,c=j*A,k=(i+1)%A;idx.push(b+i,c+i,b+k,b+k,c+i,c+k);}}}
  this.grid=pipe.r.createMesh({positions:p,normals:n,indices:idx});}
 mesh(record){let m=this.meshes.get(record);if(m)return m;const gl=this.gl,a=[];for(const d of record.water)for(const t of v018Triangulate(d.rings))for(const p of t)a.push(p[0],p[1],d.pos[1],d.v060Sea?1:0);
  m={buffer:gl.createBuffer(),n:a.length/4};gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);this.meshes.set(record,m);this.builds++;return m;}
 update(cam){const gl=this.gl,records=world?.v046Records,step=V060_SPAN/V060_MASK*64,x=Math.round(cam[0]/step)*step,z=Math.round(cam[2]/step)*step;
  if(this.records!==records||!this.at||Math.hypot(x-this.at[0],z-this.at[1])>=step*.9){
   const live=new Set(records?.values()||[]);for(const[r,m]of this.meshes)if(!live.has(r)){gl.deleteBuffer(m.buffer);this.meshes.delete(r);}
   this.records=records;this.at=[x,z];this.any=false;const list=[...live].filter(r=>r.water?.length).map(r=>this.mesh(r)).filter(m=>m.n);
   this.pipe.flat();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.viewport(0,0,V060_MASK,V060_MASK);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);const p=this.pipe.program('masque',V060_WATER_GLSL.maskV,V060_WATER_GLSL.maskF);gl.useProgram(p.p);p.u.uTop([x,z,V060_SPAN]);
   gl.enableVertexAttribArray(0);for(const m of list){gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,m.n);this.any=true;}gl.disableVertexAttribArray(0);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.mask);gl.generateMipmap(gl.TEXTURE_2D);}
  return{uMask:this.mask,uMaskAt:[this.at[0]-cam[0],this.at[1]-cam[2],V060_SPAN,cam[1]]};}
 waves(wind,cam,time){const list=MistralWater.waves(wind,settings.reduceMotion?.35:1),W=new Float32Array(40),P=new Float32Array(40),sum=list.reduce((n,w)=>n+w.amp,0);list.forEach((w,i)=>{W.set([w.x,w.z,w.k,w.amp],i*4);P.set([(w.k*(w.x*cam[0]+w.z*cam[2])-w.omega*time)%TAU,sum*.42,0,0],i*4);});return{uW:W,uP:P};}
 dispose(){const gl=this.gl;for(const m of this.meshes.values())gl.deleteBuffer(m.buffer);this.meshes.clear();this.at=null;}
}

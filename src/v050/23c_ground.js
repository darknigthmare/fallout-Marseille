/* Occupation du sol OSM peinte vue du dessus, à deux échelles autour de la caméra.
   Les contours restent exacts (pair-impair au pochoir, sans triangulation) et
   le relief n'est pas retouché : seule la matière du terrain change. */
const V060_GROUND_GLSL=(()=>{
 const paintV='#version 300 es\nprecision highp float;layout(location=0)in vec2 a;uniform vec3 uTop;void main(){gl_Position=vec4((a-uTop.xy)/uTop.z*2.,0.,1.);}';
 const paintF='#version 300 es\nprecision highp float;uniform vec3 uColor;uniform vec4 uMark;layout(location=0)out vec4 c;layout(location=1)out vec4 m;void main(){c=vec4(uColor,1.);m=uMark;}';
 // uZoneAt : centre proche xz, centre lointain xz, relatifs à la caméra.
 const read=`uniform sampler2D uZoneN,uZoneF,uMarkN,uMarkF;uniform vec4 uZoneAt;uniform vec2 uZoneSpan;
void zoneAt(vec2 p,out vec4 z,out vec4 m){vec2 f=(p-uZoneAt.zw)/uZoneSpan.y+.5,n=(p-uZoneAt.xy)/uZoneSpan.x+.5,e=abs(n-.5),q=abs(f-.5);z=vec4(0.);m=vec4(0.);
 if(max(q.x,q.y)<.498){z=texture(uZoneF,f);m=texture(uMarkF,f);}float k=smoothstep(.49,.44,max(e.x,e.y));vec4 a=texture(uZoneN,n),b=texture(uMarkN,n);if(k>0.){z=mix(z,a,k);m=mix(m,b,k);}}
`;
 return{paintV,paintF,read};
})();
class V060Ground{
 constructor(pipe){this.pipe=pipe;const gl=this.gl=pipe.gl;this.meshes=new Map();this.levels=[[2048,256],[1024,1536]].map(([size,span])=>{const l={size,span,at:null,fbo:gl.createFramebuffer(),tex:[]};gl.bindFramebuffer(gl.FRAMEBUFFER,l.fbo);
   for(const i of[0,1]){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.log2(size)+1,gl.RGBA8,size,size);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,4);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0);l.tex.push(t);}
   const s=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,s);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH24_STENCIL8,size,size);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,s);return l;});}
 mesh(data){let m=this.meshes.get(data);if(m)return m;const gl=this.gl,a=[],areas=[];
  for(const z of data.areas){const rings=[];for(const r of z.rings){rings.push([a.length/2,r.length]);for(const p of r)a.push(p[0],p[1]);}const b=z.box,cover=a.length/2;a.push(b.minX,b.minZ,b.maxX,b.minZ,b.minX,b.maxZ,b.maxX,b.maxZ);areas.push({z:z.zone,b,rings,cover});}
  const marks=a.length/2;for(const q of data.marks)for(const i of[0,1,2,0,2,3])a.push(...q[i]);
  m={areas,marks,markCount:data.marks.length*6,buffer:gl.createBuffer()};gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);this.meshes.set(data,m);return m;}
 update(cam){const gl=this.gl,S=V060_OSM,moved=this.revision!==S.revision;let ready=false;
  for(const l of this.levels){const step=l.span/16,x=Math.round(cam[0]/step)*step,z=Math.round(cam[2]/step)*step;if(!moved&&l.at&&Math.hypot(x-l.at[0],z-l.at[1])<step*.9)continue;l.at=[x,z];
   if(!ready){ready=true;const live=new Set([...S.tiles.values()].map(t=>t.data).filter(Boolean));for(const[d,m]of this.meshes)if(!live.has(d)){gl.deleteBuffer(m.buffer);this.meshes.delete(d);}this.list=[...live].map(d=>this.mesh(d));}
   this.pipe.flat();gl.bindFramebuffer(gl.FRAMEBUFFER,l.fbo);gl.viewport(0,0,l.size,l.size);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.clearColor(0,0,0,0);gl.clearStencil(0);gl.stencilMask(255);gl.clear(gl.COLOR_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
   const p=this.pipe.program('peinture',V060_GROUND_GLSL.paintV,V060_GROUND_GLSL.paintF);gl.useProgram(p.p);p.u.uTop([x,z,l.span]);gl.enableVertexAttribArray(0);gl.enable(gl.STENCIL_TEST);const h=l.span/2,seen=b=>b.maxX>x-h&&b.minX<x+h&&b.maxZ>z-h&&b.minZ<z+h;
   // Priorité globale : l'ordre ne dépend pas de la tuile chargée en premier.
   const order=[];for(const m of this.list)for(const a of m.areas)if(seen(a.b))order.push([a,m]);order.sort((a,b)=>a[0].z.order-b[0].z.order);let bound=null;
   for(const[a,m]of order){if(bound!==m){bound=m;gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);}
    gl.colorMask(false,false,false,false);gl.stencilFunc(gl.ALWAYS,0,1);gl.stencilOp(gl.INVERT,gl.INVERT,gl.INVERT);gl.stencilMask(1);for(const[first,n]of a.rings)gl.drawArrays(gl.TRIANGLE_FAN,first,n);
    gl.colorMask(true,true,true,true);gl.stencilFunc(gl.EQUAL,1,1);gl.stencilOp(gl.ZERO,gl.ZERO,gl.ZERO);p.u.uColor(a.z.color);p.u.uMark([0,a.z.veg,a.z.pave,a.z.gloss]);gl.drawArrays(gl.TRIANGLE_STRIP,a.cover,4);}
   gl.disable(gl.STENCIL_TEST);gl.drawBuffers([gl.NONE,gl.COLOR_ATTACHMENT1]);gl.colorMask(true,false,false,false);p.u.uMark([1,0,0,0]);for(const m of this.list)if(m.markCount){gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,m.marks,m.markCount);}
   gl.colorMask(true,true,true,true);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.disableVertexAttribArray(0);gl.stencilMask(255);for(const t of l.tex){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);}this.paints=(this.paints||0)+1;}
  this.revision=S.revision;const[n,f]=this.levels;return{uZoneN:n.tex[0],uMarkN:n.tex[1],uZoneF:f.tex[0],uMarkF:f.tex[1],uZoneSpan:[n.span,f.span],uZoneAt:[n.at[0]-cam[0],n.at[1]-cam[2],f.at[0]-cam[0],f.at[1]-cam[2]]};}
}

/* Modèles à l'image : substitution des assemblages par les sculptures, biseaux,
   feuillages et rochers. Rien ici n'est lu par le combat, l'IA ou les sauvegardes. */
const V061_NEAR=60,V061_LIMIT=44,V061_SLOTS=192,V061_ROWS=48;
const V061_MATTER={skin:1,belly:1,lip:1,sore:1,nose:1,leather:2,sole:2,pack:2,armor:3,helmet:3,claw:2,hair:4,eye:5,striped:6,face:7};
/* L'étiquette relie les pièces d'une image à leur acteur. count : une pièce retirée
   ailleurs (geste de main, etc.) fait renoncer à la sculpture pour cette image. */
function v061Tag(draws,at,tag){tag.count=draws.length-at;for(let i=at;i<draws.length;i++){draws[i].v061=tag;draws[i].v061Color=draws[i].color;}}
function v061TagHuman(draws,at,n,t,role,sit=false){
 if(role==='robot')return;const seed=v021Hash(n.id||n.name),mutant=/supermutant|cinderBearer/i.test(n.type||''),kind=mutant?'mutant':role;
 const skin=mutant?[.34,.47,.22]:role==='ghoul'?[.50,.43,.30]:n.skin||[[.64,.44,.31],[.8,.61,.43],[.40,.27,.2],[.7,.52,.38]][seed%4],cloth=n.color||[.31,.43,.41],dark=[.15,.17,.17],hair=[[.16,.10,.07],[.12,.13,.13],[.42,.39,.33],[.27,.19,.11]][(seed>>>4)%4];
 const wind=n.v021Windup?Math.min(1,n.v021Windup.elapsed/n.v021Windup.duration):0;
 v061Tag(draws,at,{kind,variant:seed%6,pos:n.pos.slice(),yaw:n.yaw||0,scale:n.scale||1,head:1.0,pose:{phase:t*7+seed%13,walk:n.moving?1:0,strike:wind,sit,hunch:role==='ghoul'?.22:0,breathe:settings.reduceMotion?0:Math.sin(t*1.6+seed%7)*.004,look:settings.reduceMotion||n.moving?0:Math.sin(t*.35+seed%17)*.16},
  palette:{skin,face:skin,cloth,striped:cloth,trousers:cMix(cloth,dark,.62),leather:[.27,.18,.11],sole:[.10,.09,.08],lip:cMix(skin,[.50,.17,.15],.38),sore:cMix(skin,[.42,.12,.10],.55),hair,eye:role==='ghoul'?[.66,.62,.42]:[.80,.78,.73],coat:[.76,.75,.68],apron:[.42,.27,.15],helmet:[.74,.52,.16],armor:cMix([.27,.31,.24],cloth,.18),tie:[.42,.14,.11],beanie:[.13,.20,.27],pack:[.40,.32,.20],roll:[.50,.43,.28]}});
}
function v061TagBeast(draws,at,e,t){
 if(/supermutant/i.test(e.type||'')&&draws[at]?.v061){const tag=draws[at].v061;tag.pose.reach=1;for(let i=at+tag.count;i<draws.length;i++)if(draws[i].scale[0]>1){draws[i].v061=tag;draws[i].v061Color=draws[i].color;tag.count++;}return;}
 if(at>=draws.length||draws[at].v061||MistralSculpt.MACHINE.test(e.type||''))return;const S=MistralSculpt,kind=S.AUTHORED[e.type]||({boar:'boar',dog:'dog',tarente:'tarente',scorpion:'scorpion',crab:'crab'})[v021EnemyFamily(e)],seed=v021Hash(e.id||e.type||'bête'),moving=e.moving||e.alerted||['chase','advance','retreat','search'].includes(e.state);
 const pieces=draws.slice(at),big=pieces.reduce((a,b)=>b.scale[0]*b.scale[1]*b.scale[2]>a.scale[0]*a.scale[1]*a.scale[2]?b:a).color,skin=big;
 const scale=(e.boss?({tarente:1.5,scorpion:1.5,crab:1.5})[kind]||1.45:1)*(kind==='boar'?1.08:1);
 v061Tag(draws,at,{kind:kind||'auto',pieces:kind?null:pieces,type:e.type,boss:!!e.boss,pos:e.pos.slice(),yaw:e.yaw||0,scale,pose:{phase:(settings.reduceMotion&&!moving?0:t*(moving?8:1))+seed%13,walk:moving?1:0,strike:e.v021Windup?Math.min(1,e.v021Windup.elapsed/e.v021Windup.duration):0,breathe:settings.reduceMotion?0:Math.sin(t*1.8+seed%7)*.006},
  palette:{skin,belly:cMix(skin,[.74,.64,.48],.42),dark:cMix(skin,[.06,.06,.05],.50),nose:cMix(skin,[.05,.04,.04],.75),claw:[.62,.55,.40],eye:kind==='tarente'?[.86,.66,.16]:[.72,.46,.10]}});
}

/* Cube et cylindre biseautés : la couleur du sommet porte le retrait du biseau. */
function v061BevelCube(){const p=[],n=[],c=[],i=[],at={};for(let a=0;a<3;a++)for(const s of[-1,1])for(const u of[-1,1])for(const v of[-1,1]){const q=[0,0,0],o=[0,0,0],m=[0,0,0],b=(a+1)%3,d=(a+2)%3;q[a]=s*.5;q[b]=u*.5;q[d]=v*.5;o[b]=-u;o[d]=-v;m[a]=s;at[[a,q.map(x=>x*2).join()]]=p.length/3;p.push(...q);c.push(...o);n.push(...m);}
 const V=(a,q)=>at[[a,q.join()]],tri=(a,b,d)=>{const P=k=>[0,1,2].map(j=>p[k*3+j]+c[k*3+j]*.1),u=vSub(P(b),P(a)),v=vSub(P(d),P(a)),m=[0,1,2].map(j=>n[a*3+j]+n[b*3+j]+n[d*3+j]);vDot(vCross(u,v),m)>0?i.push(a,b,d):i.push(a,d,b);},quad=(a,b,d,e)=>{tri(a,b,d);tri(a,d,e);};
 for(let a=0;a<3;a++){const b=(a+1)%3,d=(a+2)%3,Q=(s,u,v)=>{const q=[0,0,0];q[a]=s;q[b]=u;q[d]=v;return q;};for(const s of[-1,1]){quad(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>V(a,Q(s,u,v))));for(const u of[-1,1])quad(V(a,Q(s,u,-1)),V(a,Q(s,u,1)),V(b,Q(s,u,1)),V(b,Q(s,u,-1)));}}
 for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])tri(V(0,[x,y,z]),V(1,[x,y,z]),V(2,[x,y,z]));return{positions:p,normals:n,colors:c,indices:i};}
function v061BevelCylinder(k){const p=[],n=[],c=[],i=[];for(let s=0;s<k;s++){const a=s/k*TAU,x=Math.cos(a),z=Math.sin(a);p.push(x*.5,-.5,z*.5,x*.5,.5,z*.5,x*.5,.5,z*.5,x*.5,-.5,z*.5);n.push(x,0,z,x,0,z,0,1,0,0,-1,0);c.push(0,1,0,0,-1,0,-x,0,-z,-x,0,-z);}
 for(let s=0;s<k;s++){const a=s*4,b=(s+1)%k*4;i.push(a,a+1,b+1,a,b+1,b,a+1,a+2,b+2,a+1,b+2,b+1,a+3,a,b,a+3,b,b+3);if(s>1){i.push(2,a+2,(s-1)*4+2,3,(s-1)*4+3,a+3);}}return{positions:p,normals:n,colors:c,indices:i};}
/* Volume bosselé, déterministe : feuillage, conifère, rocher, massif. */
function v061Lump(kind,lat,lon){const p=[],n=[],i=[],H=(x,y,z)=>{let s=0,a=1,f=1;for(let k=0;k<4;k++){s+=a*Math.abs(Math.sin(x*f*2.1+Math.sin(z*f*1.7+k*2.3)*1.3)*Math.sin(y*f*2.6+k*1.1+Math.sin(x*f*1.9)*.8)*Math.cos(z*f*2.3+k*.7));a*=.55;f*=1.9;}return s;};
 for(let y=0;y<=lat;y++)for(let x=0;x<=lon;x++){const v=y/lat,th=x%lon/lon*TAU;let r,h;if(kind==='conifer'){const u=v*4,t=u-Math.floor(u);h=.5-v;r=v===1?0:(.10+v*.40)*(.62+.38*t)*(1+.16*Math.sin(th*7+Math.floor(u)*2)+.08*Math.sin(th*13));if(y===0)r=0;}else if(kind==='mount'){h=.5-v;const w=v**1.18*.5;r=w*(.74+.42*H(Math.cos(th)*1.4,v*2.2,Math.sin(th)*1.4));h+=(H(Math.cos(th)*2.2+4,v*3,Math.sin(th)*2.2)-.45)*.16*Math.sin(Math.min(1,v*1.15)*Math.PI);if(y===0)r=0;}
  else{const ph=v*Math.PI,d=[Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)],base=Math.max(0,-d[1]),bump=kind==='rock'?.74+.42*Math.min(.62,H(d[0]*1.1+3,d[1]*1.1,d[2]*1.1)):.74+.36*H(d[0]*2.3+1,d[1]*2.3,d[2]*2.3),q=bump+(1-bump)*base; /* le dessous garde le rayon d'origine : posé au sol */r=Math.sin(ph)*.5*q;h=d[1]*.5*q;}
  p.push(Math.cos(th)*r,h,Math.sin(th)*r);}
 const W=lon+1;for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*W+x,b=a+W;i.push(a,a+1,b,b,a+1,b+1);}n.length=p.length;n.fill(0);for(let k=0;k<i.length;k+=3){const[a,b,c]=[i[k],i[k+1],i[k+2]].map(e=>[p[e*3],p[e*3+1],p[e*3+2]]),m=vCross(vSub(b,a),vSub(c,a));for(let e=0;e<3;e++)for(let j=0;j<3;j++)n[i[k+e]*3+j]+=m[j];}
 for(let y=0;y<=lat;y++){const a=y*W*3,b=a+lon*3;for(let j=0;j<3;j++)n[a+j]=n[b+j]=n[a+j]+n[b+j];}for(let k=0;k<n.length;k+=3){const l=Math.hypot(n[k],n[k+1],n[k+2]);if(l<1e-9){n[k]=0;n[k+1]=p[k+1]<0?-1:1;n[k+2]=0;}else for(let j=0;j<3;j++)n[k+j]/=l;}
 return{positions:p,normals:n,indices:i};}
/* Lecture d'un décor statique : végétal, rocher ou massif de fond. */
function v061Classify(d){const s=d.scale,c=d.color;if(!s||!c||(d.emissive||0)>0||(d.alpha??1)<1||!['sphere','cone'].includes(d.mesh))return'';const m=Math.min(...s);if(d.mesh==='cone'&&m>12)return'mount';if(m<.38)return'';const green=c[1]>=c[0]*.98&&c[1]>c[2]*1.12;if(green)return d.mesh==='cone'?'conifer':'leaf';return d.mesh==='sphere'&&s[1]<s[0]*.8&&Math.max(...c)-Math.min(...c)<.2?'rock':'';}

class V061Models{
 constructor(pipe){this.pipe=pipe;const gl=this.gl=pipe.gl,r=pipe.r,L=(...a)=>r.createMesh(v061Lump(...a));this.rigs=new Map();this.stats={built:0,ms:0,drawn:0,queued:0};
  this.data=new Float32Array(V061_SLOTS*4*V061_ROWS*4);this.bones=pipe.tex2D(V061_SLOTS*4,V061_ROWS,gl.RGBA32F,gl.NEAREST);
  this.cube=r.createMesh(v061BevelCube());this.cyl=[r.createMesh(v061BevelCylinder(28)),r.createMesh(v061BevelCylinder(14))];this.cube.bevel=true;this.cyl.forEach(m=>m.bevel=true);
  this.kinds={leaf:[L('leaf',18,26),L('leaf',10,14),L('leaf',6,8)],conifer:[L('conifer',32,28),L('conifer',16,14),L('conifer',8,8)],rock:[L('rock',16,22),L('rock',9,12),L('rock',5,7)],mount:[L('mount',40,64),L('mount',40,64),L('mount',20,32)]};}
 scan(){const l=world?.staticDraws;if(!l||this.scanned===l&&this.seen===l.length)return;this.scanned=l;this.seen=l.length;for(const d of l)if(d.v061Kind===undefined)d.v061Kind=v061Classify(d);}
 key(t){return t.kind==='auto'?'auto:'+t.type+':'+t.boss+':'+t.pieces.map(d=>d.mesh[0]+d.mesh[1]).join(''):t.kind+(MistralSculpt.BEASTS[t.kind]||MistralSculpt.BUGS[t.kind]||t.kind==='titan'?'':':'+t.variant);}
 want(t){const k=this.key(t);let r=this.rigs.get(k);if(r){this.rigs.delete(k);this.rigs.set(k,r);r.used=this.pipe.frame;return r;}
  const S=MistralSculpt,job={kind:t.kind,variant:t.variant,pos:t.pos,yaw:t.yaw,pieces:t.pieces?.map(d=>({mesh:d.mesh,pos:d.pos,scale:d.scale,rotY:d.rotY,emissive:d.emissive,alpha:d.alpha}))},rig=S.rigOf(job);r={rig,job,key:k,gpu:[],at:0,used:this.pipe.frame,ready:!rig.meshes.length&&'vide'};if(rig.meshes.reduce((n,m)=>n+m.shapes.length,0)>V061_SLOTS)r.ready='vide';this.rigs.set(k,r);
  for(const[o,old]of this.rigs){if(this.rigs.size<=V061_LIMIT)break;if(old.used>=this.pipe.frame-1)continue;old.gpu.forEach(m=>v018DeleteGLMesh(this.gl,m));this.rigs.delete(o);}return r;}
 /* Fabrication étalée : au plus « budget » millisecondes par image, le plus proche d'abord. */
 /* Un Worker construit hors de l'image ; sans lui, le même code s'étale sur les images. */
 start(){this.worker=null;try{const url=URL.createObjectURL(new Blob(['const S=('+v061SculptFactory+')();onmessage=e=>{try{const r=S.rigOf(e.data.job),out=r.meshes.map(m=>{const g=S.drain(S.mesh(m.shapes,m.cell,r.near));return{positions:new Float32Array(g.positions),normals:new Float32Array(g.normals),colors:new Float32Array(g.bind),indices:new Uint16Array(g.indices)};});postMessage({key:e.data.key,out},out.flatMap(m=>Object.values(m).map(a=>a.buffer)));}catch(x){postMessage({key:e.data.key,error:String(x)});}};'],{type:'text/javascript'}));this.worker=new Worker(url);URL.revokeObjectURL(url);this.worker.onmessage=e=>{this.busy=null;const r=this.rigs.get(e.data.key);if(!r||r.ready)return;if(e.data.error){r.ready='vide';this.stats.error=e.data.error;return;}this.finish(r,e.data.out);};this.worker.onerror=()=>{this.worker=null;this.busy=null;};}catch{this.worker=null;}}
 finish(r,meshes){r.gpu=meshes.map(m=>this.pipe.r.createMesh(m));r.ready='ok';this.stats.built++;for(const m of r.rig.meshes)for(const q of m.shapes){q.at=null;q.box=null;}}
 work(queue,budget=6){if(this.worker===undefined)this.start();if(this.worker&&budget<1e3){if(!this.busy&&queue.length){const{r}=queue.reduce((a,b)=>b.q<a.q?b:a);this.busy=r.key;this.worker.postMessage({key:r.key,job:r.job});}return;}const end=performance.now()+budget,start=performance.now();queue.sort((a,b)=>a.q-b.q);for(const{r}of queue){while(!r.ready){const m=r.rig.meshes[r.at];r.gen??=MistralSculpt.mesh(m.shapes,m.cell,r.rig.near);const s=r.gen.next();if(s.done){const g=s.value;(r.done??=[]).push({positions:g.positions,normals:g.normals,colors:g.bind,indices:g.indices});r.gen=null;if(++r.at===r.rig.meshes.length)this.finish(r,r.done);}if(performance.now()>end){this.stats.ms=performance.now()-start;return;}}}this.stats.ms=queue.length?performance.now()-start:0;}
 /* Répartit les pièces étiquetées : sculpture prête et complète, sinon pièces d'origine. */
 resolve(tagged,prims,cam,px){const actors=[],queue=[],S=MistralSculpt;let row=0;const back=items=>{for(const i of items)prims.push(i);};
  const list=[...tagged].map(([t,items])=>({t,items,q:Math.hypot(t.pos[0]-cam[0],t.pos[1]-cam[1],t.pos[2]-cam[2])})).sort((a,b)=>a.q-b.q);
  for(const{t,items,q}of list){if(q>V061_NEAR||items.length!==t.count||row>=V061_ROWS){back(items);continue;}const r=this.want(t);if(r.ready==='vide'){back(items);continue;}if(!r.ready){queue.push({r,q});back(items);continue;}
   const rig=r.rig,mark=new Set(items.filter(i=>i.d.color!==i.d.v061Color).map(i=>i.d.v025Part)),glow=mark.size?items.find(i=>mark.has(i.d.v025Part)).d.color:null,visible=Math.max(...items.map(i=>i.visible)),ambient=items.reduce((n,i)=>n+i.ambient,0)/items.length,at=t.pos.map((v,i)=>v-cam[i]);let bones;
   if(rig.auto){const pieces=items.map(i=>i.d);bones=S.autoPose(rig,pieces,cam);for(const i of rig.loose)prims.push(items[i]);}else{const base=S.root(at,t.yaw,t.scale);bones=S.pose(rig,t.kind,t.pose).map(m=>S.mul(base,m));
    for(const e of rig.extras){const s=e.scale.map(v=>v*t.scale),rel=S.apply(bones[e.bone],e.pos),color=typeof e.color==='string'?t.palette[e.color]:e.color;prims.push({d:{mesh:e.mesh,color,rotY:t.yaw,emissive:e.emissive||0},s,rel,radius:Math.hypot(...s)*.5,visible,ambient,alpha:1});}}
   let o=row*V061_SLOTS*16,first=0;const parts=[];for(let m=0;m<rig.meshes.length;m++){for(const p of rig.meshes[m].shapes){const b=bones[p.bone];let c,k;if(rig.auto){c=items[p.tint].d.color;k=1;}else{c=typeof p.tint==='string'?t.palette[p.tint]||COLORS.white:p.tint;k=V061_MATTER[p.tint]||0;if(glow&&mark.has(rig.zones[p.bone]))c=cMix(c,glow,.7);}this.data.set(b,o);this.data[o+12]=c[0];this.data[o+13]=c[1];this.data[o+14]=c[2];this.data[o+15]=k+(p.bone===1&&k===0?.25:0);o+=16;}parts.push({m:r.gpu[m],at:[first,row]});first+=rig.meshes[m].shapes.length;}
   actors.push({parts,rel:[at[0],at[1]+.9*t.scale,at[2]],radius:(rig.auto||t.kind==='titan'?2.8:t.kind==='stag'?2.2:1.7)*t.scale,visible,ambient,q,glow:!!glow});row++;}
  this.work(queue);if(row){const gl=this.gl;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.bones);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,V061_SLOTS*4,row,gl.RGBA,gl.FLOAT,this.data.subarray(0,row*V061_SLOTS*16));}
  this.stats.drawn=row;this.stats.queued=queue.length;return actors;}
 draw(actors,program,test){const gl=this.gl;let calls=0,tris=0;if(!actors.length)return{calls,tris};program.u.uBones(this.bones);gl.vertexAttrib4f(3,0,0,0,1);gl.vertexAttrib4f(4,1,1,1,0);gl.vertexAttrib4f(5,0,0,0,0);for(const a of actors){if(!test(a.rel,a.radius))continue;gl.vertexAttrib4f(5,0,0,0,a.glow?.25:0);gl.vertexAttrib3f(6,a.visible,a.ambient,1);for(const p of a.parts){program.u.uPart(p.at);this.pipe.vao(p.m,false);gl.drawElements(gl.TRIANGLES,p.m.count,gl.UNSIGNED_SHORT,0);calls++;tris+=p.m.count/3;}}return{calls,tris};}
}

/* Arme en main : la géométrie existante, lissée par angle, dans l'éclairage de la scène. */
class V061Hands{
 constructor(pipe){this.pipe=pipe;this.gl=pipe.gl;this.buffer=this.gl.createBuffer();this.vao=null;this.source=null;}
 upload(mesh){if(this.source===mesh)return;this.source=mesh;const near=new Map(),tris=[],key=(p,c)=>p.map(v=>Math.round(v*4000)).join()+'|'+c.map(v=>Math.round(v*50)).join();
  for(const f of mesh.faces){const P=f.points;for(let i=2;i<P.length;i++){const a=P[0],b=P[i-1],c=P[i],n=vCross(vSub(b,a),vSub(c,a)),l=Math.hypot(...n);if(l<1e-12)continue;const u=n.map(v=>v/l);tris.push([a,b,c,u,f.color,n]);for(const p of[a,b,c]){const k=key(p,f.color);let g=near.get(k);if(!g)near.set(k,g=[]);g.push([u,n]);}}}
  const out=new Float32Array(tris.length*27);let o=0;for(const[a,b,c,u,color]of tris)for(const p of[a,b,c]){let n=[0,0,0];for(const[w,m]of near.get(key(p,color)))if(Math.abs(vDot(w,u))>.62){const s=vDot(w,u)<0?-1:1;n=n.map((v,i)=>v+m[i]*s);}const l=Math.hypot(...n)||1;out.set([p[0],p[1],-p[2],n[0]/l,n[1]/l,-n[2]/l,...color],o);o+=9;}
  const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,out,gl.DYNAMIC_DRAW);this.count=tris.length*3;}
 draw(mesh){const gl=this.gl;gl.bindVertexArray(null);this.upload(mesh);if(!this.vao){this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);}}else gl.bindVertexArray(this.vao);gl.drawArrays(gl.TRIANGLES,0,this.count);gl.bindVertexArray(null);return this.count/3;}
}

/* Le canevas 2D ne garde que l'éclair de bouche quand la scène dessine l'arme. */
const V061={held:null};
function v061HoldWeapon(mesh,rect){V061.held=null;if(typeof v059Active!=='function'||!v059Active()||!renderer?.v059)return false;V061.held={mesh,rect:[rect.left/innerWidth,1-rect.bottom/innerHeight,rect.width/innerWidth,rect.height/innerHeight],at:performance.now()};return true;}
function v061Held(){const h=V061.held,host=$('weaponModel');return h&&performance.now()-h.at<400&&mode==='PLAYING'&&host?.style.display!=='none'?h:null;}

/* Personnages texturés : 48 os, gestes capturés, fondus. Lecture seule : la
   position, l'orientation et les gestes viennent des étiquettes de 23e. */
const V080_HUMAN={near:130,fade:.22,
 cast:{resident:[['h_civil_a','h_civil_b','h_civil_c','h_civil_g','h_civil_h','h_civil_k'],['h_civil_d','h_civil_e','h_civil_f','h_civil_i','h_civil_j','h_civil_l']],worker:[['h_worker','h_worker_b'],['h_worker_f','h_civil_e']],guard:[['h_guard'],['h_guard_f']],medic:[['h_medic_m'],['h_medic']],sailor:[['h_sailor','h_sailor_b'],['h_sailor_f']],trader:[['h_trader','h_civil_h'],['h_trader_f','h_civil_f']],archivist:[['h_archivist_m'],['h_archivist']],raider:[['h_raider'],['h_raider_f']],robe:[['h_robe'],['h_robe_f']],ghoul:[['h_ghoul_a'],['h_ghoul_b']],mutant:[['h_mutant'],['h_mutant']],enfant:[['h_enfant_a'],['h_enfant_b']],ancien:[['h_civil_g','h_civil_c'],['h_civil_i','h_civil_f']]}};
/* Prénom d'usage : seule façon de connaître le modèle à montrer pour un personnage nommé. */
function v080Woman(n){const f=String(n.name||'').trim().split(/[\s-]+/)[0].toLowerCase();if(/^(luca|moussa|elie|élie|sacha|jean|andrea|noa|baptiste|claude|sofiane|yacine|capitaine)$/.test(f))return false;return/(a|ette|ine|elle|ise|ène|ie|ée|ane|anne|ude)$|^(colombe|dolorès|fatou|ilse|éléonore|solange|iris|hermance|kelly|maud|anaïs|claire|docteure|farah|inès|luce|luz|maëlle|maëlys|manon|maren|marion|mireille|nelly|paule|salomé|sarah|sœur|tess|édith|zoé|amel|nour|dame|madame|mère)$/.test(f)||/infirmière|marchande|sœur|mère|gardienne|ouvrière/i.test(n.role||'');}
function v080Cast(n,kind,seed){const text=((n.type||'')+' '+(n.role||'')+' '+(n.name||'')).toLowerCase();let k=kind;if(kind!=='mutant'&&kind!=='ghoul'){if(/\b(dix|onze|douze|treize) ans\b|\benfant\b/.test(text))k='enfant';else if(/raider|pillard|gang|bandit/.test(text))k='raider';else if(k==='resident'&&/doyen|\bancien|vétéran|grand-(père|mère)|retraité|\b[6-9]\d ans\b/.test(text))k='ancien';else if(/moine|prêtre|culte|pénitent|frère|sœur|prieur/.test(text))k='robe';}
 const set=(V080_HUMAN.cast[k]||V080_HUMAN.cast.resident)[v080Woman(n)?1:0];return set[seed%set.length];}
/* Mathématiques pures des quaternions [x,y,z,w]. */
const V080Q={mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
 rot(q,v){const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx];},
 arc(a,b){const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],q=[...c,1+a[0]*b[0]+a[1]*b[1]+a[2]*b[2]],l=Math.hypot(...q)||1;return q.map(v=>v/l);},
 mix(a,b,t){const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,q=[0,1,2,3].map(i=>a[i]*(1-t)+b[i]*t*s),l=Math.hypot(...q)||1;return q.map(v=>v/l);},
 axis:(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)];}};
/* Aligne la pose de repos d'un corps (bras à 45°) sur la pose en T des gestes. */
function v080Fit(head,anim){const Q=V080Q,out=[],norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};head.bones.forEach((n,b)=>{const p=head.parent[b],base=/^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/.test(n)&&p>=0?out[p]:[0,0,0,1];if(!/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky|thigh|calf)/.test(n)){out.push(/^clavicle/.test(n)?[0,0,0,1]:base);return;}
  const kid=head.parent.findIndex((q,i)=>q===b&&!/^thumb/.test(head.bones[i])&&(!/^hand/.test(n)||/^middle/.test(head.bones[i]))),to=kid<0?head.tip[b]:head.rest[kid],d=norm(to.map((v,i)=>v-head.rest[b][i]));out.push(Q.mul(Q.arc(norm(Q.rot(base,d)),norm(anim.dir[b])),base));});return out;}
/* Deux os vers une cible : directions du bras et de l'avant-bras, coude (ou genou) du côté du pôle. */
function v080Reach(o,to,a,b,pole){const d=to.map((v,i)=>v-o[i]),l=Math.hypot(...d)||1e-6,L=clamp(l,Math.abs(a-b)+1e-3,(a+b)*.998),u=d.map(v=>v/l),e=(a*a+L*L-b*b)/(2*L),k=pole[0]*u[0]+pole[1]*u[1]+pole[2]*u[2],p=pole.map((v,i)=>v-u[i]*k),m=Math.hypot(...p)||1,h=Math.sqrt(Math.max(0,a*a-e*e)),mid=u.map((v,i)=>v*e+p[i]/m*h);return[mid.map(v=>v/a),u.map((v,i)=>(v*L-mid[i])/b)];}
/* Postures debout : mains [x vers l'extérieur, y, z] en longueurs de bras, depuis l'épaule ou le bassin. */
const V080_STANCES=[
 {hand:[[.10,-.955,.05,0],[.13,-.95,.09,0]],pole:[.35,0,-1]},
 {hand:[[.13,.02,.32,1],[.10,-.02,.36,1]],pole:[1,-.1,-.5],roll:1.35},
 {hand:[[.30,.10,.03,1],[.12,-.95,.05,0]],pole:[1,.1,-.45]},
 {hand:[[-.10,.02,-.30,1],[-.07,-.03,-.34,1]],pole:[.75,0,-1]},
 {hand:[[-.50,-.42,.42,0],[-.44,-.50,.36,0]],pole:[.75,-1,.1],roll:.7},
 {hand:[[.30,.10,.03,1],[.31,.11,.02,1]],pole:[1,.1,-.45]}];
/* Remplace la garde fléchie du clip d'attente par un appui naturel ; `arms` faux garde les gestes de parole. */
function v080Stand(h,fit,g,seed,t,arms){const Q=V080Q,H=h.rest,I=[0,0,0,1],at=n=>h.bones.indexOf(n),d3=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),q=g.q.slice(),side=seed&1?1:-1,hip=H[0][1],sway=Math.sin(t*.42+seed)*.006,breath=Math.sin(t*1.5+seed*2)*.012,m=[side*.020+sway,-.014,0];
 q[0]=Q.mul(Q.axis(0,1,0,side*.05),Q.axis(0,0,1,side*.035));for(let i=1;i<4;i++)q[i]=Q.mul(Q.axis(0,0,1,side*.035*(1-i)*.6),Q.axis(1,0,0,-.012*i+breath*(i/3)));for(const i of[4,5])q[i]=Q.mix(g.q[i],I,.45);
 const pos=[],place=i=>pos[i]??=(p=>p<0?H[i].map((v,k)=>v+m[k]*hip):Q.rot(Q.mul(q[p],fit[p]),H[i].map((v,k)=>v-H[p][k])).map((v,k)=>v+place(p)[k]))(h.parent[i]),spin=(i,from,want)=>Q.mul(Q.arc(Q.rot(from,h.aim[i]),want),from);
 for(const[e,s]of[[1,'l'],[-1,'r']]){const T=at('thigh_'+s),C=at('calf_'+s),F=at('foot_'+s),free=e!==side,out=e*(free?.22:.12),toe=Q.axis(0,1,0,out),to=[H[F][0]*(free?1.02:.80),H[F][1],H[F][2]+(free?.045:-.015)],[a,b]=v080Reach(place(T),to,d3(H[C],H[T]),d3(H[F],H[C]),[Math.sin(out),0,1]);q[T]=spin(T,toe,a);q[C]=spin(C,q[T],b);q[F]=toe;q[at('ball_'+s)]=toe;
  if(arms){const st=V080_STANCES[seed%V080_STANCES.length],flip=(seed>>3)&1?-e:e,[x,y,z,low]=st.hand[flip>0?0:1],K=at('clavicle_'+s),U=at('upperarm_'+s),W=at('lowerarm_'+s),N=at('hand_'+s);q[K]=Q.mix(q[3],I,.3);const o=place(U),len=d3(H[W],H[U])+d3(H[N],H[W]),base=low?place(0):o,[a,b]=v080Reach(o,[(low?base[0]:o[0])+e*x*len,base[1]+y*len+breath*.25,base[2]+z*len],d3(H[W],H[U]),d3(H[N],H[W]),[e*st.pole[0],st.pole[1],st.pole[2]]);
   q[U]=spin(U,q[K],a);q[W]=spin(W,q[U],b);q[N]=st.roll?Q.mul(Q.axis(...b,e*st.roll),q[W]):q[W];for(const f of['thumb','index','middle','ring','pinky'])for(let k=1;k<4;k++){const i=at(f+'_0'+k+'_'+s);q[i]=Q.mul(q[N],f==='thumb'?Q.axis(0,1,0,-e*.12*k):Q.axis(0,0,1,-e*(.16+.03*(f==='pinky'))*k));}}}
 return{q,m};}
class V080Humans{
 constructor(assets){this.assets=assets;this.state=new WeakMap();this.anim=null;if(!assets.off)assets.file('anim').then(f=>{const q=f.blob(0),m=f.blob(1);this.anim={...f.head,q:new Int16Array(q.slice().buffer),m:new Float32Array(m.slice().buffer)};}).catch(()=>{assets.stats.failed++;});}
 sample(name,t,loop=true){const[at,n,len]=this.anim.clips[name],u=loop?((t/len)%1+1)%1*(n-1):clamp(t/len,0,1)*(n-1),i=Math.min(n-2,Math.floor(u)),k=u-i,B=this.anim.bones.length,q=[],a=(at+i)*B*4,b=a+B*4;
  for(let j=0;j<B;j++){const r=o=>{const e=o+j*4;return[this.anim.q[e]/32767,this.anim.q[e+1]/32767,this.anim.q[e+2]/32767,this.anim.q[e+3]/32767];};q.push(V080Q.mix(r(a),r(b),k));}
  const c=(at+i)*3,m=this.anim.m;return{q,m:[0,1,2].map(e=>m[c+e]*(1-k)+m[c+3+e]*k)};}
 /* Geste voulu : [clip, temps, boucle]. */
 wanted(t,n){const p=t.pose,h=t.time||0,k=t.seed%7;if(p.sit)return['Sitting_'+(k%2?'Talking':'Idle')+'_Loop',h+k,true];if(p.strike>0){const gun=n&&/ballistic|laser|plasma|gun|rifle/i.test(n.attackType||'');return gun?['Pistol_Aim_Neutral',0,true]:[t.kind==='mutant'?'Sword_Attack':'Punch_Cross',p.strike*.55,false];}
  if(p.walk)return n&&(n.speed||0)>2.6&&['chase','advance','retreat'].includes(n.state)?['Jog_Fwd_Loop',h,true]:['Walk_Loop',h+k*.1,true];
  if(n&&['chase','advance','investigate','search'].includes(n.state))return['Pistol_Idle_Loop',h+k,true];const act=String(n?.activity||'');if(/repair|craft|work|répar|soud/i.test(act)&&k<3)return['Fixing_Kneeling',h+k,true];if(k===2||k===5)return['Idle_Talking_Loop',h+k,true];return['Idle_Loop',h+k,true];}
 pose(a,t){const Q=V080Q,now=t.time||0,key=t.entity||t,[clip,at,loop]=this.wanted(t,t.entity);let s=this.state.get(key);if(!s||now<s.at||now-s.at>1)s=null;let g=this.sample(clip,settings.reduceMotion&&loop&&!t.pose.walk?0:at,loop);const h=a.head;h.aim??=this.anim.dir;const fit=a.fit??=v080Fit(h,this.anim);if(clip==='Idle_Loop'||clip==='Idle_Talking_Loop')g=v080Stand(h,fit,g,t.seed>>>0,settings.reduceMotion?0:now,clip==='Idle_Loop');
  if(!s)s={clip,from:null,since:-9};else if(s.clip!==clip){s.from=s.last;s.since=now;s.clip=clip;}const k=(now-s.since)/V080_HUMAN.fade;if(s.from&&k<1){const e=k*k*(3-2*k);g={q:g.q.map((q,i)=>Q.mix(s.from.q[i],q,e)),m:g.m.map((v,i)=>s.from.m[i]*(1-e)+v*e)};}s.last=g;s.at=now;this.state.set(key,s);
  const hip=h.rest[0][1],R=g.q.map((q,i)=>Q.mul(q,fit[i])),look=t.pose.look||0,hunch=t.pose.hunch||0;
  if(hunch)for(const i of[2,3])R[i]=Q.mul(Q.axis(1,0,0,hunch*.5),R[i]);if(look){R[4]=Q.mul(Q.axis(0,1,0,look*.4),R[4]);R[5]=Q.mul(Q.axis(0,1,0,look),R[5]);}
  const P=[];h.rest.forEach((r,i)=>{const p=h.parent[i];P.push(p<0?[r[0]+g.m[0]*hip,r[1]+g.m[1]*hip,r[2]+g.m[2]*hip]:Q.rot(R[p],r.map((v,e)=>v-h.rest[p][e])).map((v,e)=>v+P[p][e]));});return{R,P};}
 /* Écrit les 48 matrices d'un acteur ; vrai si le modèle prend la place des pièces. */
 write(t,at,row,data){if(!this.anim||t.gear||!V080_HUMAN.cast[t.kind]&&t.kind!=='resident'&&!t.entity)return null;const a=this.assets.want(t.cast);if(!a)return null;const{R,P}=this.pose(a,t),S=t.scale*(t.kind==='mutant'?2.2/a.head.height:1),c=-Math.cos(t.yaw)*S,q=-Math.sin(t.yaw)*S;let o=row*V061_SLOTS*16;a.pose={R,P};
  for(let b=0;b<R.length;b++){const[x,y,z,w]=R[b],r=a.head.rest[b],m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],T=[0,1,2].map(i=>P[b][i]-m[i*3]*r[0]-m[i*3+1]*r[1]-m[i*3+2]*r[2]);
   for(let j=0;j<3;j++){data[o+j]=c*m[j]+q*m[6+j];data[o+4+j]=S*m[3+j];data[o+8+j]=-q*m[j]+c*m[6+j];}data[o+3]=c*T[0]+q*T[2]+at[0];data[o+7]=S*T[1]+at[1];data[o+11]=-q*T[0]+c*T[2]+at[2];o+=16;}
  return a;}
 draw(actors,program,test,bones){const gl=this.assets.gl;let calls=0,tris=0,n=0;program.u.uBones(bones);for(const a of actors){if(!a.human||!test(a.rel,a.radius))continue;const m=a.human.lods[a.q<16?0:a.human.lods.length-1];this.assets.use(program,a.human,m);gl.vertexAttrib4f(5,...a.cloth,a.glow?.25:0);gl.vertexAttrib3f(6,a.visible,a.ambient,1);program.u.uPart([0,a.row]);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.count,m.type,0);calls++;n++;tris+=m.count/3;}gl.bindVertexArray(null);this.drawn=n;return{calls,tris};}
}
{const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();window.__MISTRAL_DEBUG.v080Info=()=>{const p=renderer?.v059,a=p?.assets;return a?{...a.stats,pending:a.off?0:a.busy+a.queue.length+(a.scanned||a.stats.failed?0:1)+(p.models.humans.anim||a.stats.failed?0:1),scanned:!!a.scanned,drawn:a.items.length,humans:p.models.humans.drawn||0,error:V059.error}:{pending:1,error:V059.error};};};}
if(typeof module!=='undefined')Object.assign(module.exports,{V080Q,v080Fit,v080Stand,V080_STANCES});

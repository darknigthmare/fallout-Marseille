/* Automates, drones, tourelle et machines lourdes : corps modelés et articulés.
   Seul l'affichage change : les pièces d'origine servent toujours aux zones touchées, au V.A.T.S. et aux impacts. */
const V087=(()=>{
 const PI=Math.PI,LIE=-PI/2,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),paint=c=>c.map(v=>cl(v/.60,.08,1.45));
 const TONE={robot:[.27,.42,.35],drone:[.52,.38,.16],tourelle:[.30,.35,.24],rempart:[.29,.33,.19],fin:[.50,.46,.38],borne:[.17,.38,.46],cloche:[.34,.27,.11],flotteur:[.28,.34,.20]};
 /* Pièces en repère local : [modèle, pivot, tangage, zone, options]. Avant du modèle vers -Z. */
 function pieces(kind,o={}){const t=o.still?0:o.t||0,w=cl(o.windup||0,0,1),run=o.moving&&!o.still?1:0,k=Math.sin(t*7),out=[],idle=o.still?0:Math.sin(t*1.7)*.03,
   lens=w?[1.6,.42,.16]:o.lens||[.22,.95,.72],put=(asset,pos,pitch=0,part='body',x={})=>out.push({asset,pos,pitch,part,...x}),
   glow=(asset,pos,part,scale=[1,1,1],pitch=0,x={})=>put(asset,pos,pitch,part,{tint:lens,emissive:o.dead?0:.6,scale,...x}),
   // Un membre : le second os suit le premier.
   limb=(a,b,hip,len,p1,p2,part,s=[1,1,1])=>{put(a,hip,p1,part,{scale:s});const q=v080Hinge([0,-len*s[1],0],p1);put(b,hip.map((v,i)=>v+q[i]),p1+p2,part,{scale:s});},
   legs=(x,y,s)=>{for(const e of[-1,1]){const st=run*k*e,l=e<0?'leg_l':'leg_r';limb('a_cuisse','a_tibia',[e*x,y,0],.28,st*.42,-Math.max(0,-st)*.6-run*.06,l,s);}},
   arms=(x,y,s,base=0)=>{for(const e of[-1,1]){const aim=e>0?w:w*.55;limb('a_bras','a_avant',[e*x,y,0],.33,base-run*k*e*.32+aim*.85+idle,.22+aim*.62,e<0?'arm_l':'arm_r',s);}};
  if(kind==='robot'){const bob=run*Math.abs(Math.cos(t*7))*.012;put('a_corps',[0,bob,0]);put('a_tete',[0,1.36+bob,0],0,'head');glow('a_optique',[0,1.36+bob,0],'head');arms(.43,1.28+bob,[1,1,1]);legs(.18,.66,[1,1,1]);}
  else if(kind==='drone'){const y=1.2+(o.dead?0:idle*2.6);put('a_drone',[0,y,0]);glow('a_oeil',[0,y+.03,-.42],'head',[1.15,1.15,1.15]);for(const e of[-1,1])put('a_helice',[e*.79,y-.05,0],0,e<0?'thruster_l':'thruster_r',{yaw:o.dead?0:t*31*e});}
  else if(kind==='flotteur'){const y=1.36+(o.dead?0:idle*2.6);put('a_drone',[0,y,0]);glow('a_oeil',[0,y+.03,-.42],'head',[1.15,1.15,1.15]);for(const e of[-1,1]){put('a_helice',[e*.79,y-.05,0],0,'body',{yaw:o.dead?0:t*31*e});limb('a_bras','a_avant',[e*.30,y-.26,0],.33,.35+w*.7,.5+w*.4,'arms',[.85,.95,.85]);}}
  else if(kind==='tourelle'){put('a_tourelle',[0,0,0]);glow('a_oeil',[0,1.70,-.42],'head',[1.1,.6,1]);}
  else if(kind==='grue'){const y=run*Math.sin(t*8)*.03;put('a_grue',[0,y,0],0,'body',{plain:1});glow('a_oeil',[0,1.92+y,-.90],'head',[1.1,1.1,1]);for(const e of[-1,1])for(const z of[-.60,.62])put('a_patte',[e*.80,1.30,z],run*Math.sin(t*4+(z>0?PI:0)+(e>0?PI:0))*.16+(o.dead?(z<0?.9:-.9):0),e<0?'leg_l':'leg_r',{plain:1,yaw:e<0?PI:0});}
  else if(kind==='rempart'){put('a_rempart',[0,0,0]);glow('a_oeil',[0,1.56,-.42],'head',[1.05,1.05,1]);for(const e of[-1,1])for(const z of[-.56,0,.56])put('a_roue',[e*.96,.42,z],run?-t*4:0,'legs');}
  else if(kind==='fin'){put('a_fin',[0,0,0]);glow('a_oeil',[0,2.31,-.205],'head',[.20,.85,.4]);arms(.44,1.98,[.86,1.5,.86]);legs(.20,1.07,[.95,1.62,1]);}
  else if(kind==='borne'){put('a_borne',[0,0,0],run*Math.sin(t*5)*.02);glow('a_optique',[0,1.61,-.165],'head',[1.8,2,1]);arms(.64,2.02,[1,1.25,1]);}
  else if(kind==='cloche'){put('a_cloche',[0,0,0]);glow('a_oeil',[0,1.60,-.405],'head',[1.05,1.05,.6]);arms(.54,1.02,[.85,1.05,.85],.55);}
  return out;}
 /* Une épave repose face contre terre ; le drone et la grue s'affaissent sur place. */
 const REST={robot:.36,fin:.34,borne:.52,cloche:0,rempart:0,tourelle:0,drone:-.76,flotteur:-.80,grue:-.45},FLAT={robot:1,fin:1,borne:1};
 function place(kind,o){const C=Math.cos(o.yaw||0),N=Math.sin(o.yaw||0),s=o.scale||1,lie=o.dead&&FLAT[kind]?LIE:0,up=(o.dead?REST[kind]:0)*s,tone=paint(o.color||TONE[kind]||TONE.robot).map(v=>v*(o.dead?.55:1));
  return pieces(kind,o).map(p=>{const q=v080Hinge(p.pos.map(v=>v*s),lie),k=p.scale||[1,1,1];return{asset:p.asset,part:p.part,pos:[o.pos[0]+C*q[0]+N*q[2],(o.pos[1]||0)+q[1]+up,o.pos[2]-N*q[0]+C*q[2]],rotY:(o.yaw||0)+(p.yaw||0),pitch:(p.yaw===Math.PI?-p.pitch:p.pitch)+lie,scale:k.map(v=>v*s),tint:p.tint||(p.plain?(o.dead?[.55,.55,.55]:[1,1,1]):tone),emissive:p.emissive||0};});}
 return{pieces,place,TONE,KINDS:Object.keys(REST)};
})();
function v087Tag(draws,at,kind,e,t,scale=1,extra={}){if(draws.length<=at||typeof v080Tag!=='function')return;
 const src={kind,scale,color:e.color},moving=!!e.moving||e.alive!==false&&['chase','advance','retreat','search','investigate'].includes(e.state),list=V087.place(kind,{pos:e.pos,yaw:e.yaw||0,scale,color:e.color,t:t+(e.phase||0),moving,windup:e.v021Windup?e.v021Windup.elapsed/e.v021Windup.duration:0,still:!!settings.reduceMotion,...extra});
 const tag={list,keep:false,frame:-1,ok:false,src};for(let i=at;i<draws.length;i++)draws[i].v080=tag;}
{const wrap=(fn,kind,scale)=>function(draws,e,t){const at=draws.length,r=fn(draws,e,t);v087Tag(draws,at,typeof kind==='function'?kind(e):kind,e,t,typeof scale==='function'?scale(e):e.boss?scale:1);return r;};
 v021Robot=wrap(v021Robot,'robot',1.2);v021Drone=wrap(v021Drone,'drone',1.4);v021Crane=wrap(v021Crane,'grue',1);
 sentryBotParts=wrap(sentryBotParts,'rempart',1.35);assaultronParts=wrap(assaultronParts,'fin',1.28);securitronParts=wrap(securitronParts,'borne',1.35);robobrainParts=wrap(robobrainParts,'cloche',1.35);gutsyParts=wrap(gutsyParts,'flotteur',1);
 // Dessin de repli : la tourelle a le sien, les automates lourds prennent le grand gabarit.
 robotParts=wrap(robotParts,e=>/turret/i.test(e.type||'')?'tourelle':/skimmer/i.test(e.type||'')?'drone':/handy/i.test(e.type||'')?'flotteur':'robot',e=>/turret|skimmer|handy/i.test(e.type||'')?1:1.3);
 /* V.A.T.S. : la zone visée s'éclaire aussi sur le modèle. */
 const parts=enemyParts;enemyParts=function(draws,e,t){const at=draws.length,r=parts(draws,e,t),tag=draws[at]?.v080,sel=V025.active&&V025.selected?.enemy===e?V025.selected.part:null;
  if(tag?.src&&sel){const hot=draws.slice(at).some(d=>d.v025Part===sel&&(d.emissive||0)>=.25),own=p=>p===sel||p.split('_')[0]+'s'===sel||sel.split('_')[0]+'s'===p,mark={...tag,frame:-1,list:tag.list.map(p=>hot&&own(p.part)?{...p,tint:p.tint.map((v,i)=>v*.4+[.58,1,.36][i]*.8),emissive:Math.max(p.emissive,.25)}:p)};for(let i=at;i<draws.length;i++)if(draws[i].v080?.src===tag.src)draws[i].v080=mark;}
  return r;};
 /* Épaves : le corps modelé se couche au lieu de se tasser. */
 const remains=v026RemainsDraws;v026RemainsDraws=function(out,c){const at=out.length,r=remains(out,c),src=out[at]?.v080?.src;if(!src)return r;const tag={list:V087.place(src.kind,{pos:c.pos,yaw:c.actor.yaw||0,scale:src.scale,color:src.color,t:0,still:true,dead:true}),keep:false,frame:-1,ok:false,src};for(let i=at;i<out.length;i++)out[i].v080=tag;return r;};
}
if(typeof module!=='undefined')module.exports={V087};

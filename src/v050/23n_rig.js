/* Châssis assistés : charpente, six plaques et modules modelés.
   Une plaque détruite disparaît et laisse voir le vérin, comme dans la simulation v0.30. */
const V089=(()=>{
 const TONES={mistralRig:[.60,.36,.13],t51:[.42,.47,.40],advanced:[.17,.19,.21],base:[.34,.39,.33]},cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 const tone=(id,part)=>{const b=id==='mistralRig'?TONES.mistralRig:/t51/.test(id)?TONES.t51:/x01|advanced|hellfire/.test(id)?TONES.advanced:TONES.base,k=(100-cl(part,0,100))*.0045;return b.map((v,i)=>cl((v+([.26,.21,.16][i]-v)*k)/.60,.08,1.4));};
 /* Repère local, avant vers -Z : [modèle, pivot, tangage, teinte, émission]. */
 function pieces(rig,o={}){const P=rig.parts,t=o.still?0:o.t||0,run=o.moving&&!o.still?1:0,k=Math.sin(t*5.5),lit=o.online?[.80,1.25,.62]:[.20,.22,.18],bob=run*Math.abs(Math.cos(t*5.5))*.02,out=[],put=(asset,pos,pitch,tint,emissive=0)=>out.push({asset,pos,pitch,tint:tint||[1,1,1],emissive}),plate=(slot,asset,pos,pitch=0)=>{if(P[slot]>0)put(asset,pos,pitch,tone(o.id||'',P[slot]));};
  put('p_cadre',[0,bob,0],0);plate('torso','p_torse',[0,bob,0]);plate('head','p_casque',[0,1.70+bob,0]);if(P.head>0&&P.torso>0)put('p_lueur',[0,bob,0],0,lit,o.online?.8:0);if(rig.mod==='seal')put('p_joint',[0,bob,0],0);
  for(const e of[-1,1]){const arm=e<0?'rightArm':'leftArm',leg=e<0?'rightLeg':'leftLeg',a=-run*k*e*.30+.06,f=.26+run*.12,A=[e*.50,1.50+bob,0],q=v080Hinge([0,-.38,0],a),E=A.map((v,i)=>v+q[i]);
   put('p_bras',A,a);plate(arm,'p_epaule',A,a);put('p_avant',E,a+f);plate(arm,'p_brassard',E,a+f);if(rig.mod==='ceramic')put('p_ceramique',A,a);
   const s=run*k*e,h=s*.36,g=-Math.max(0,-s)*.55,H=[e*.225,.90+bob*.4,0],r=v080Hinge([0,-.42,0],h),G=H.map((v,i)=>v+r[i]);
   put('p_cuisse',H,h);plate(leg,'p_cuissard',H,h);put('p_tibia',G,h+g);plate(leg,'p_jambiere',G,h+g);if(rig.mod==='servos')put('p_verin',H,h);}
  return out;}
 function place(rig,o){const C=Math.cos(o.yaw||0),N=Math.sin(o.yaw||0);return pieces(rig,o).map(p=>({...p,pos:[o.pos[0]+C*p.pos[0]+N*p.pos[2],o.pos[1]+p.pos[1],o.pos[2]-N*p.pos[0]+C*p.pos[2]],rotY:o.yaw||0,scale:[1,1,1]}));}
 return{pieces,place,tone};
})();
{const base=v030DrawRig;v030DrawRig=function(draws,pos,yaw,t,rig=null,online=false,moving=false,id='mistralRig'){const at=draws.length,r=base(...arguments),tag={list:V089.place(rig||{parts:v030Parts(85),mod:null},{pos,yaw,t,online,moving,id,still:!!settings.reduceMotion}),keep:false,frame:-1,ok:false};for(let i=at;i<draws.length;i++)draws[i].v080=tag;return r;};}
if(typeof module!=='undefined')module.exports={V089};

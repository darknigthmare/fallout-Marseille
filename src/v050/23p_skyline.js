/* Pourtour et gros œuvre : ateliers, maisons, chaufferie, garde-corps et rampes modelés
   à la place des blocs posés par les passes communes à toutes les zones. */
const V091=(()=>{
 const TINT=[[1,1,1],[.82,.92,.95],[1.12,.94,.80],[.90,.96,.84]],HALF=Math.PI/2;
 /* Façade tournée vers le centre de la zone. */
 const facing=(p,b)=>{const u=((b[0]+b[1])/2-p[0])/(b[1]-b[0]),v=((b[2]+b[3])/2-p[2])/(b[3]-b[2]);return Math.abs(u)>Math.abs(v)?(u>0?-HALF:HALF):(v>0?Math.PI:0);};
 const SIZE={z_atelier:[10,4.6,10],z_abri:[7,4.4,6.5],z_maison:[7,5.6,5.5],z_immeuble:[11,11.1,9],z_tour:[11,18.6,9]};
 const block=(d,b,asset)=>{const s=d.scale,r=facing(d.pos,b),side=Math.abs(r)===HALF,z=SIZE[asset];return[{asset,pos:[d.pos[0],d.pos[1]-s[1]/2,d.pos[2]],rotY:r,scale:[(side?s[2]:s[0])/z[0],s[1]/z[1],(side?s[0]:s[2])/z[2]],tint:TINT[Math.floor(v080Hash(d.pos[0],d.pos[2])*3.999)]}];};
 const near=(a,b)=>Math.abs(a-b)<1e-6,tag=(d,list)=>{if(!d.v080)d.v080={list,keep:false,frame:-1,ok:false};};
 /* Blocs de pourtour, reconnus à leur hauteur exacte et à leur emprise. */
 function edges(w,at){const D=w.staticDraws,urban=['urban','market','rail'].includes(ldThemesFor(w)[0]||'rural');for(let i=at;i<D.length;i++){const d=D[i],s=d.scale;if((d.mesh||'cube')!=='cube'||d.rotY||d.emissive||Math.min(s[0],s[2])<3.9||Math.max(s[0],s[2])>16)continue;
  if(!urban&&near(s[1],4.6))tag(d,block(d,w.bounds,'z_atelier'));else if(!urban&&(near(s[1],4.4)||near(s[1],3.4)&&s[0]<=8&&s[2]<=8))tag(d,block(d,w.bounds,'z_abri'));else if(urban&&near(s[1],5.6)&&s[0]<=9)tag(d,block(d,w.bounds,'z_maison'));
  // Maisons de lisière : volume, toit et vitres isolées forment un seul modèle.
  else if(urban&&D[i+1]?.mesh==='roof'&&near(D[i+1].scale[1],1.5)&&near(D[i+1].scale[0],s[0])){let j=i+2;while(D[j]&&near(D[j].scale[1],.8)&&near(D[j].scale[2],.05)&&D[j].pos[0]===d.pos[0])j++;if(j>i+2){tag(d,block(d,w.bounds,s[1]<7.6?'z_maison':'z_immeuble'));for(let k=i+1;k<j;k++)D[k].v080=d.v080;}}
  // Immeubles du pourtour : le bloc et ses bandeaux vitrés cèdent ensemble la place au modèle.
  else if(urban&&s[1]>=8&&s[1]<=24.01){let j=i+1;while(D[j]&&near(D[j].scale[1],.42)&&near(D[j].scale[2],.06)&&D[j].pos[0]===d.pos[0])j++;if(j>i+1){tag(d,block(d,w.bounds,s[1]<13?'z_immeuble':'z_tour'));for(let k=i+1;k<j;k++)D[k].v080=d.v080;}}
  else if(near(s[0],7)&&near(s[1],5.6)&&near(s[2],5)&&D[i+1]?.mesh==='cylinder'){const t={list:[{asset:'z_chaufferie',pos:[d.pos[0],d.pos[1]-2.8,d.pos[2]],rotY:0,scale:[1,1,1]}],keep:false,frame:-1,ok:false};d.v080=t;D[i+1].v080=t;}}}
 function rail(w,x,y,z,len,rot){const n=Math.max(1,Math.round(len/2)),k=len/n;return Array.from({length:n},(_,i)=>v080At(x,y,z,rot,(i-(n-1)/2)*k,0,0,'z_gardecorps',[k/2,1,1]));}
 const deck=(w,at,x,z,W,L,h,c,o={})=>o.railing?{spare:[0],list:[-1,1].flatMap(e=>[...rail(w,x+e*(W/2-.15),h,z,L,HALF),...rail(w,x,h,z+e*(L/2-.15),W,0)])}:null;
 /* Escalier : les marches restent, seules les deux parois changent. */
 const stairs=(w,at,x,z,W,L,h,axis='z',reverse=false,o={})=>{if(o.rails===false)return null;const n=w.staticDraws.length-at,base=o.baseHeight||0,rot=(axis==='z'?Math.PI:-HALF)+(reverse?Math.PI:0);return{spare:Array.from({length:n-2},(_,i)=>i),list:[-1,1].map(e=>{const k=e*(W/2-.18);return{asset:'z_rampe',pos:axis==='z'?[x+k,base,z]:[x,base,z+k],rotY:rot,scale:[1,h/3.4,L/13]};})};};
 /* Salle ouverte de 16 x 12 m : trois murs et la couverture ; le sol, l'enseigne et les meubles restent. */
 const room=(x,y,z,rot,asset)=>{const at=(ox,oy,oz,a,turn=0)=>v080At(x,y,z,rot,ox,oy,oz,a,1,turn),l=[];for(const k of[-6,-2,2,6])l.push(at(k,0,-5.8,asset));for(const e of[-1,1])for(const k of[-4,0,4])l.push(at(e*7.8,0,k,asset,-e*HALF));for(const i of[-6,-2,2,6])for(const j of[-4,0,4])l.push(at(i,3.4,j,'z_toit'));return l;};
 return{facing,block,edges,deck,stairs,tag,room};
})();
addTerrace=v080Dress(addTerrace,V091.deck);addStairRun=v080Dress(addStairRun,V091.stairs);
{const loop=cohesionVerticalLoop;cohesionVerticalLoop=function(w){const at=w.staticDraws.length,r=loop(...arguments),D=w.staticDraws;for(let i=at;i<D.length-1;i++){const d=D[i],b=D[i+1];if(d.scale[0]===.25&&d.scale[1]===4.4&&b.scale[0]===5){const t={list:[{asset:'z_potence',pos:[d.pos[0],d.pos[1]-2.2,d.pos[2]],rotY:0,scale:[1,1,1]}],keep:false,frame:-1,ok:false};d.v080=t;b.v080=t;}}return r;};}
{const base=cohesionRoom;cohesionRoom=function(w,anchor,theme){const at=w.staticDraws.length,r=base(...arguments);if(r&&w.id!=='mer'&&!w.isShelter&&!w.env?.indoor){const t={list:V091.room(r.x,r.y,r.z,anchor.rot||0,['industrial','ceramic','fire','maritime','rail'].includes(theme)?'z_mur':'z_mur_b'),keep:false,frame:-1,ok:false};for(let i=1;i<5;i++)w.staticDraws[at+i].v080=t;}return r;};}
addGraffitiProp=v080Dress(addGraffitiProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,v080Hash(x,z)<.5?'z_fresque':'z_fresque_b',s,Math.PI)]);
{const pass=applyWorldCohesionPass;applyWorldCohesionPass=function(w){const at=w.staticDraws.length,r=pass(...arguments);V091.edges(w,at);return r;};}
{const far=ldContinuation;ldContinuation=function(w){const at=w.staticDraws.length,r=far(...arguments);V091.edges(w,at);return r;};}
if(typeof module!=='undefined')module.exports={V091};

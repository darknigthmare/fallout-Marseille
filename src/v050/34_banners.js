/* Présence des factions : étendards devant les entrées et près des figures de chaque camp.
   Décor seul : ni obstacle, ni règle, ni changement de réputation. */
const V092=(()=>{
 // Zone -> [étendard, repère]. Sans repère : entrée de la zone. Répartition tirée de la bible (§10 à §26) et des comptoirs du jeu.
 const PLAN={
  aubagne:[['communes'],['communes','mireille']],aubagnehaute:[['communes'],['communes','mireille-high']],ceramiques:[['communes'],['communes','ceramic-merchant']],latreille:[['communes']],fontdemai:[['communes']],gemenos:[['communes']],
  marseille:[['rade'],['rade','naima-npc']],panier:[['rade']],canebiere:[['rade'],['rade','celine-rade'],['convention','eloise']],
  saintcharles:[['aiguilleurs']],aubagnegare:[['aiguilleurs']],huveaune:[['gilets'],['gilets','sofiane']],lapenne:[['gilets']],
  laciotat:[['arsenal'],['arsenal','forewoman'],['syndicat','emile']],drydock:[['arsenal'],['arsenal','drydock-merchant']],syndicat:[['syndicat'],['syndicat','union-clerk']],
  ciotatport:[['francs'],['francs','port-master'],['francs','livia']],mugel:[['francs']],ileverte:[['francs']],
  lagarde:[['vigies'],['vigies','radio-operator']],garlaban:[['vigies'],['vigies','alix']],garlabanpass:[['vigies']],
  frioulport:[['insulaires']],ratonneau:[['insulaires']],pomegues:[['insulaires']],chateauif:[['lys']]};
 /* Emplacement libre : ni obstacle, ni décor entre le sol et le haut de la hampe. */
 function clear(w,x,z){const b=w.bounds;if(x<b[0]+2||x>b[1]-2||z<b[2]+2||z>b[3]-2)return null;const y=detailGround(w,x,z);if(ldInsideCollider(w,x,z,y,.6))return null;
  return w.staticDraws.some(d=>{const s=d.scale,side=d.rotY?Math.hypot(s[0],s[2])/2:0;return d.pos[1]+s[1]/2>y+.3&&d.pos[1]-s[1]/2<y+4.6&&Math.abs(x-d.pos[0])<(side||s[0]/2)+.75&&Math.abs(z-d.pos[2])<(side||s[2]/2)+.75;})?null:y;}
 function raise(w,flag,x,z){const y=clear(w,x,z);if(y===null)return false;const at=w.staticDraws.length;addPart(w,'cube',[x,y+2.2,z-.12],[.08,4.4,.08],COLORS.darkMetal);addPart(w,'cube',[x,y+2.75,z],[1.2,2.5,.05],COLORS.clothTan);
  const t={list:[{asset:'f_'+flag,pos:[x,y,z],rotY:Math.PI,scale:[1,1,1]}],keep:false,frame:-1,ok:false};w.staticDraws[at].v080=t;w.staticDraws[at+1].v080=t;return true;}
 function dress(w){const plan=w&&PLAN[w.id];if(!plan||!w.spawn)return w;let n=0;
  for(const[flag,who]of plan){if(who){const p=w.npcs?.find(v=>v.id===who)?.pos;if(p&&Math.abs(p[1]-detailGround(w,p[0],p[2]))<1)for(const[a,b]of[[2.2,-1.4],[-2.2,-1.4],[2.4,1.4],[-2.4,1.4],[0,-3],[4,-2],[-4,-2]])if(raise(w,flag,p[0]+a,p[2]+b)){n++;break;}}
   else{const S=[[4.4,-9],[5.4,-9],[4.4,-12],[6.6,-12],[4.4,-16],[7.6,-9],[7.6,-14],[8.6,-16],[9.6,-20]],[X,,Z]=w.spawn,pair=S.find(([a,b])=>[-1,1].every(e=>clear(w,X+e*a,Z+b)!==null));for(const e of[-1,1])for(const[a,b]of pair?[pair]:S)if(raise(w,flag,X+e*a,Z+b)){n++;break;}}}
  w.banners=n;return w;}
 return{PLAN,clear,dress};
})();
{const base=buildWorld;buildWorld=function(){return V092.dress(base(...arguments));};}
if(typeof module!=='undefined')module.exports={V092};

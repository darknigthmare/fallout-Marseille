/* Armes des ateliers marseillais : création originale, vendues par les marchands existants.
   Aucune n'est donnée ; `view` choisit le mécanisme affiché, pas une règle. */
const MistralWorkshopArsenal=(()=>{
 const W=(name,view,damage,clip,range,spread,reload,ammoId,value,merchant,desc,extra={})=>({name,view,damage,clip,range,spread,reload,conditionLoss:.45,ammoId,desc,value,merchant,...extra});
 const WEAPONS={
  frelonPanier:W('Frelon du Panier','smg',12,24,42,.028,1.25,'ammo10',330,'noailles','Tôle pliée, crosse filaire, chargeur courbe : l’arme des ruelles trop étroites pour viser longtemps.',{burst:3,conditionLoss:.6}),
  rascasse:W('Rascasse, pompe courte','pump',13,4,24,.082,1.9,'shells',285,'ciotatPort','Canon scié au ras du magasin. Elle pique, elle recule, elle ne se pose pas sur un comptoir.',{pellets:8,creatureBonus:.1}),
  semaphore:W('Sémaphore, fusil de précision','bolt',66,5,120,.002,2.1,'ammo308',620,'aubagne','Lunette de guetteur montée sur culasse de chasse. Réglé pour les longues crêtes du Garlaban.',{armorPierce:.2,conditionLoss:.35}),
  cigaleElectrique:W('Cigale électrique','tesla',38,12,46,.008,1.55,'cells',540,'belsunce','Bobine de tramway et deux élytres de cuivre. L’arc chante avant de mordre les machines.',{energy:true,robotBonus:.35,splash:2,conditionLoss:.7}),
  escourtin:W('Escourtin, lance-grenades à barillet','grenadier',74,5,70,.024,3,'grenade40',760,'drydock','Barillet nommé d’après les paniers de presse à huile. Cinq coups, puis un long rechargement.',{splash:4.8,heavy:true,conditionLoss:.8}),
  sourdine:W('Sourdine, arbalète à poulies','crossbow',72,1,58,.006,1.75,'quarryBolt',360,'ceramics','Branches composites et boulons de carrière. Rien ne résonne, sauf la chute.',{silenced:true,creatureBonus:.2,conditionLoss:.35}),
  trancheThon:W('Tranche-thon','sword',50,1,3.2,0,1,null,240,'ciotatPort','Longue lame de criée, manche refait trois fois. Prévue pour les gros poissons, et le reste.',{melee:true,status:'bleeding'}),
  griffesDocker:W('Griffes de docker','fist',41,1,2.5,0,1,null,210,'arsenal','Trois crochets de manutention rivetés sur une plaque de paume. Ils passent sous les plaques.',{melee:true,armorPierce:.2})
 };
 const AMMO_STOCKS={ceramics:{quarryBolt:3},drydock:{grenade40:2},aubagne:{ammo308:3}},MERCHANTS=[...new Set(Object.values(WEAPONS).map(w=>w.merchant))];
 const stock=id=>({...Object.fromEntries(Object.entries(WEAPONS).filter(([,w])=>w.merchant===id).map(([k])=>[k,1])),...(AMMO_STOCKS[id]||{})});
 const migrate=raw=>{const s={schema:1,stocked:{}};for(const id of MERCHANTS)if(raw?.stocked?.[id]===true)s.stocked[id]=true;return s;};
 return{WEAPONS,AMMO_STOCKS,MERCHANTS,stock,migrate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralWorkshopArsenal;
if(typeof window!=='undefined'&&typeof baseState==='function'){
 const M=MistralWorkshopArsenal;
 for(const[id,w]of Object.entries(M.WEAPONS)){const{value,merchant,...def}=w;if(def.melee)delete def.ammoId;WEAPONS[id]=def;ITEM_VALUES[id]=value;}
 const base=baseState;baseState=function(...a){const s=base(...a);s.v064Arsenal=M.migrate();return s;};
 const migration=migrateState;migrateState=function(input={}){const s=migration(input);s.v064Arsenal=M.migrate(input.v064Arsenal);return s;};state=migrateState(state);if(world&&typeof v049Own==='function')v049Own(world);
 /* Ajout unique par marchand : un stock vendu ne réapparaît pas au chargement. */
 const merchant=merchantState;merchantState=function(id){const ms=merchant(id),s=state.v064Arsenal;if(s&&M.MERCHANTS.includes(id)&&!s.stocked[id]&&!V046.lab){for(const[item,n]of Object.entries(M.stock(id)))if(!Object.hasOwn(ms.stock,item))ms.stock[item]=n;s.stocked[id]=true;}return ms;};
 const data=v027Data;v027Data=function(c){const r=data(...arguments);if(V027.sub==='materiel')c.firstElementChild?.insertAdjacentHTML('beforeend','<h3>Ateliers marseillais</h3>'+Object.entries(M.WEAPONS).map(([id,d])=>'<p><b>'+v027Escape(d.name)+'</b>'+(v026Owned(id)?' · EN POSSESSION':'')+'<br><small>'+v027Escape(d.desc)+(v026Owned(id)?'':' En vente : '+v027Escape(MERCHANTS[d.merchant]?.name||d.merchant))+'</small></p>').join(''));return r;};
}

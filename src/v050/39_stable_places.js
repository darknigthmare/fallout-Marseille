/* Un lieu garde ses arbres, ses rochers et ses passants d'une visite à l'autre : le hasard de sa construction
   part toujours du même point. Combats et butin n'en dépendent pas. Même procédé que les sites régionaux (v049). */
const MistralPlaces=(()=>{
 const PAIRS=[['HABITANT','HABITANTE'],['ARTISAN','ARTISANE'],['MARCHAND','MARCHANDE'],['CLIENT','CLIENTE'],['ÉTUDIANT','ÉTUDIANTE'],['PATIENT','PATIENTE'],['CHEMINOT','CHEMINOTE'],['CULTIVATEUR','CULTIVATRICE'],['SPECTATEUR','SPECTATRICE'],['PORTEUR','PORTEUSE'],['PORTEUR D’EAU','PORTEUSE D’EAU'],['PÊCHEUR','PÊCHEUSE'],['VENDEUR','VENDEUSE'],['SOUDEUR','SOUDEUSE'],['VOYAGEUR','VOYAGEUSE'],['VEILLEUR','VEILLEUSE'],['MÉCANICIEN','MÉCANICIENNE'],['TECHNICIEN','TECHNICIENNE'],['VIGNERON','VIGNERONNE'],['OUVRIER','OUVRIÈRE'],['MESSAGER','MESSAGÈRE'],['BERGER','BERGÈRE'],['CHARPENTIER','CHARPENTIÈRE'],['JARDINIER','JARDINIÈRE'],['POTIER','POTIÈRE'],['FOURNIER','FOURNIÈRE'],['RÉFUGIÉ','RÉFUGIÉE'],['RETRAITÉ','RETRAITÉE'],['ÉVACUÉ','ÉVACUÉE'],['APPRENTI','APPRENTIE'],['MAÇON','MAÇONNE']];
 const agree=(role,woman)=>{const p=PAIRS.find(q=>q.includes(role));return p?p[woman?1:0]:role;};
 return{PAIRS,agree};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralPlaces;
if(typeof window!=='undefined'&&typeof buildWorld==='function'){
 const build=buildWorld;buildWorld=function(id){const old=Math.random;let w;try{Math.random=detailRng('lieu:'+id);w=build(...arguments);}finally{Math.random=old;}
  // Passants tirés au sort (« lieu-cit-3 ») : le métier s'accorde avec la personne.
  for(const n of w?.npcs||[])if(/-\d+$/.test(n.id))n.role=MistralPlaces.agree(n.role,v080Woman({name:n.name}));
  return w;};
}
if(typeof window!=='undefined'){const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v101Build:id=>{const w=buildWorld(id);return{people:w.npcs.map(n=>[n.id,n.name,n.role,...n.pos]),draws:w.staticDraws.map(d=>[d.mesh,...d.pos])};}});};}

/* Falaises solides : appliqué à chaque construction du lieu, après tous les personnages et objets. */
if(typeof window!=='undefined'&&typeof buildWorld==='function'){
 const build=buildWorld;buildWorld=function(...a){const w=build.apply(this,a);if(!w?.staticDraws||w.v046||w.vehicleMode||w.isShelter||w.indoor||!w.bounds)return w;
  const cliffs=w.staticDraws.filter(d=>v061Classify(d)==='mount'&&MistralRelief.inner(d,w.bounds));if(!cliffs.length)return w;
  const keep=[w.spawn,...['npcs','enemies','interactables','loot','subzones','gates'].flatMap(k=>(w[k]||[]).flatMap(o=>[o.pos,o.home,...(Array.isArray(o.route)?o.route:[])]))];
  if(state?.player?.zone===w.id)keep.push(state.player.pos);
  const points=keep.filter(p=>Array.isArray(p)&&p.length>2);
  for(const d of cliffs)for(const[x,z,sx,sz]of MistralRelief.solid(d,points))addCollider(w,x,z,sx,sz,{maxY:d.pos[1]+d.scale[1]*.1});
  return w;};
}

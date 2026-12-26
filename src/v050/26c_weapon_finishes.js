/* Finitions en jeu : vente, gain, sauvegarde et choix dans le Pip-Boy. */
if(typeof window!=='undefined'&&typeof baseState==='function'){
 const M=MistralFinishes;
 for(const[id,w]of Object.entries(M.WEAPONS)){const{value,merchant,...def}=w;if(def.melee)delete def.ammoId;WEAPONS[id]=def;ITEM_VALUES[id]=value;}
 for(const[id,f]of Object.entries(M.FINISHES))ITEM_VALUES[id]=f.value;
 const label=itemLabel;itemLabel=function(id){return Object.hasOwn(M.FINISHES,id)?'Finition « '+M.FINISHES[id].name+' »':label(id);};
 const base=baseState;baseState=function(...a){const s=base(...a);s.v077Finishes=M.migrate();return s;};
 const migration=migrateState;migrateState=function(input={}){const s=migration(input);s.v077Finishes=M.migrate(input.v077Finishes);return s;};state=migrateState(state);if(world&&typeof v049Own==='function')v049Own(world);
 /* Ajout unique par marchand, y compris dans une partie commencée avant ces objets. */
 const merchant=merchantState;merchantState=function(id){const ms=merchant(id),s=state.v077Finishes;if(s&&M.MERCHANTS.includes(id)&&!s.stocked[id]&&!V046.lab){for(const item of Object.keys(M.stock(id)))if(!Object.hasOwn(ms.stock,item))ms.stock[item]=1;s.stocked[id]=true;}return ms;};
 const current=()=>{const id=M.worn(state,state.player.weaponId,WEAPONS[state.player.weaponId]);return id?{id,...M.FINISHES[id]}:null;};
 globalThis.v077Finish=current;
 const wear=(weapon,id)=>{const s=state.v077Finishes;if(!s||!WEAPONS[weapon]||!v026Owned(weapon))return false;if(id==='origine'){delete s.worn[weapon];return true;}if(id!=='none'&&!M.owned(state,id))return false;s.worn[weapon]=id;return true;};
 const hex=c=>'rgb('+c.map(v=>Math.round(Math.min(1,v)*255)).join()+')';
 const data=v027Data;v027Data=function(c){for(const id of M.earn(state))toast('Finition gagnée : '+M.FINISHES[id].name,'good');const r=data(...arguments);if(V027.sub!=='materiel')return r;const box=c.firstElementChild;if(!box)return r;
  const weapon=state.player.weaponId,def=WEAPONS[weapon],on=M.worn(state,weapon,def),esc=v027Escape,sold=id=>MERCHANTS[id]?.name||id,el=document.createElement('section');el.id='v077Finishes';
  const swatch=f=>'<i aria-hidden="true" style="display:inline-block;width:2.6em;height:1em;margin-right:.5em;vertical-align:-.15em;border:1px solid currentColor;background:linear-gradient(100deg,'+f.colors.map((x,i)=>hex(x)+' '+i*33+'% '+(i+1)*33.4+'%').join()+')"></i>';
  el.innerHTML='<h3>Finitions · '+esc(def?.name||weapon)+'</h3><p><small>Purement visuelles. Une finition acquise s’applique à toutes vos armes.</small></p><p><button type="button" data-finish="none"'+(on?'':' disabled')+'>'+(on?'Retirer la finition':'Aspect d’usine')+'</button>'+(def?.finish&&on!==def.finish?' <button type="button" data-finish="origine">Finition d’origine</button>':'')+'</p>'+
   Object.entries(M.FINISHES).map(([id,f])=>{const have=M.owned(state,id);return'<p>'+swatch(f)+'<b>'+esc(f.name)+'</b>'+(on===id?' · APPLIQUÉE':'')+'<br><small>'+esc(f.desc)+(have?'':' '+(f.deed?'À gagner : '+esc(f.deed.text):'En vente : '+esc(sold(f.merchant))+'.'))+'</small>'+(have&&on!==id?'<br><button type="button" data-finish="'+id+'">Appliquer</button>':'')+'</p>';}).join('')+
   '<h3>Armes alternatives</h3>'+Object.entries(M.WEAPONS).map(([id,d])=>'<p><b>'+esc(d.name)+'</b>'+(v026Owned(id)?' · EN POSSESSION':'')+'<br><small>'+esc(d.desc)+(v026Owned(id)?'':' En vente : '+esc(sold(d.merchant))+'.')+'</small></p>').join('');
  el.addEventListener('click',e=>{const id=e.target.closest('[data-finish]')?.dataset.finish;if(!id||!wear(weapon,id))return;audio.ui(620,.06);saveGame(false);v027Data(c);c.querySelector('#v077Finishes button')?.focus();});
  box.appendChild(el);return r;};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v077Info:()=>({state:JSON.parse(JSON.stringify(state.v077Finishes)),worn:current()?.id||null,owned:Object.keys(M.FINISHES).filter(id=>M.owned(state,id))}),v077Wear:(id,weapon=state.player.weaponId)=>wear(weapon,id)});};
}

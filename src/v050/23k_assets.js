/* Modèles texturés : fichiers « .mm » lus à la demande dans data/models.
   Les pièces d'origine restent dans le monde (collisions, couvert, lumières) ;
   elles sont dessinées tant que le modèle n'est pas arrivé, ou s'il manque. */
const V080={root:"data/models/",keep:56};
const v080Hash=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v);};
/* Décodage pur, testable sans carte graphique. */
function v080Parse(buffer){const v=new DataView(buffer);if(buffer.byteLength<8||v.getUint32(0,false)!==0x4D4D5031)throw Error('Modèle illisible');const n=v.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,n))),at=8+n;
 return{head,blob:k=>{const[o,l]=head.blobs[k];if(at+o+l>buffer.byteLength)throw Error('Modèle tronqué');return new Uint8Array(buffer,at+o,l);}};}
/* Remplace les pièces ajoutées depuis « at ». keep : elles restent, le modèle s'ajoute. */
function v080Tag(w,at,list,keep=false){const tag={list,keep,frame:-1,ok:false};for(let i=at;i<w.staticDraws.length;i++)w.staticDraws[i].v080??=tag;return tag;}
/* Fenêtre plaquée sur un mur que la caméra voit de dos : le bâtiment la cache. */
const v080Behind=(p,cam)=>/^(fenetre|volet|b_(socle|bandeau|balcon))$/.test(p.asset)&&(p.pos[0]-cam[0])*Math.sin(p.rotY||0)+(p.pos[2]-cam[2])*Math.cos(p.rotY||0)<0;
const v080Hinge=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0],c*p[1]-s*p[2],s*p[1]+c*p[2]];};
const v080At=(x,y,z,rot,ox,oy,oz,asset,s=1,turn=0,tint)=>{const p=detailPoint(x,z,rot,ox,oz);return{asset,pos:[p[0],y+oy,p[1]],rotY:rot+turn,scale:typeof s==='number'?[s,s,s]:s,tint};};
function v080Dress(fn,place){return function(w,...a){const at=w.staticDraws.length,r=fn(w,...a);if(w.staticDraws.length>at){const list=place(w,at,...a);if(list){v080Tag(w,at,list.list||list,!!list.keep);for(const i of list.spare||[])delete w.staticDraws[at+i].v080;}}return r;};}

addTree=v080Dress(addTree,(w,at,x,z,s=1,type='pine')=>{const h=v080Hash(x,z),y=w.staticDraws[at].pos[1]-.9*s;return type==='pine'?[v080At(x,y,z,h*TAU,0,-.05,0,'tree_pine',s*(.72+.18*h))]:[v080At(x,y,z,h*TAU,0,-.05,0,['tree_olive','tree_oak','tree_young'][Math.floor(h*2.999)],s*(.92+.22*h))];});
addRock=v080Dress(addRock,(w,at,x,z,s=1)=>{const d=w.staticDraws[at],h=v080Hash(x,z);return[v080At(x,d.pos[1]-.42*s,z,d.rotY,0,-.06*s,0,h<.5?'boulder':'boulder_flat',h<.5?[.62*s,.50*s,.50*s]:[.62*s,1.0*s,.98*s])];});
addLamp=v080Dress(addLamp,(w,at,x,z,lit=true,y=0)=>[v080At(x,y,z,0,0,0,0,'lamp',1.24)]);
addBarrier=v080Dress(addBarrier,(w,at,x,z,len=4,rot=0)=>{const n=Math.max(1,Math.round(len/1.55)),k=len/n;return Array.from({length:n},(_,i)=>v080At(x,0,z,rot,(i-(n-1)/2)*k,0,0,'barrier',[k/1.55,1,1]));});
addCrate=v080Dress(addCrate,(w,at,x,z)=>{const h=v080Hash(x,z),t=(h-.5)*.12;if(h<.5)return[0,1,2,3].map(i=>v080At(x,0,z,t*(i>1?1:-1),0,i>1?.455:0,(i&1?.25:-.25),'crate_military',[.80,.98,.94],i===3?Math.PI:0));return[0,1,2,3].slice(0,h>.8?3:4).map(i=>v080At(x,0,z,t*(i>1?1:-1),i&1?.27:-.27,i>1?.46:0,0,'crate',[.98,1,.86]));});
addBenchProp=v080Dress(addBenchProp,(w,at,x,y,z,rot=0,s=1)=>[-1,1].map(k=>v080At(x,y,z,rot,k*.67*s,0,0,'bench',1.15*s,Math.PI)));
addTrashPileProp=v080Dress(addTrashPileProp,(w,at,x,y,z,rot=0,s=1)=>{const h=v080Hash(x,z)*TAU;return[[0,0,'trashbag',1.1],[.62,.25,'trashbag',.95],[-.5,.42,'trashbag',1.02],[-.55,-.45,'carton',1.1],[.4,-.5,'carton',.9]].map(([a,b,m,k],i)=>v080At(x,y,z,rot,a*s,0,b*s,m,k*s,h+i*2.1));});
addBarrelProp=v080Dress(addBarrelProp,(w,at,x,y,z,rot=0,s=1)=>{const h=v080Hash(x+3,z);return[v080At(x,y,z,rot+h*TAU,0,0,0,h<.55?'barrel_rust':'barrel',h<.55?[1.14*s,1.3*s,1.14*s]:[1.28*s,1.38*s,1.28*s])];});
addSackPileProp=v080Dress(addSackPileProp,(w,at,x,y,z,rot=0,s=1)=>[-1,1].map(k=>v080At(x,y,z,rot,k*.68*s,0,.15*s,'sacks',1.2*s,k>0?Math.PI:0)));
addPlanterProp=v080Dress(addPlanterProp,(w,at,x,y,z,rot=0,s=1)=>[-1,1].map(k=>v080At(x,y,z,rot,k*.55*s,0,0,'planter',[1.2*s,1.6*s,2*s])).concat([-.55,.5].map((k,i)=>v080At(x,y,z,rot,k*s,.45*s,0,'shrub',.62*s,i*2+rot))));
addCafeSetProp=v080Dress(addCafeSetProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'cafe_table',1.12*s),...[0,1,2,3].map(i=>{const a=i*Math.PI/2+rot,h=v080Hash(x+i,z)*.5-.25;return{asset:'cafe_chair',pos:[x+Math.sin(a)*1.02*s,y,z+Math.cos(a)*1.02*s],rotY:a+Math.PI+h,scale:[1.05*s,1.05*s,1.05*s]};})]);
addACUnitProp=v080Dress(addACUnitProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'aircon',1.5*s)]);
addHydrantProp=v080Dress(addHydrantProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'hydrant',1.35*s)]);
addGeneratorProp=v080Dress(addGeneratorProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'compressor',1.45*s,Math.PI/2)]);
{// Hauteur des tablettes relevée sur les deux modèles : [côté, hauteur]. Une sur six reste vide.
 const A=[[-1,.302],[-1,.657],[1,.657],[-1,1.317],[1,1.08],[1,1.75],[-1,2.292],[1,2.292]],B=[.425,.930,1.405,1.885];
 addShelfProp=v080Dress(addShelfProp,(w,at,x,y,z,rot=0,s=1)=>{const h=v080Hash(x,z),lot=(k,oy,i)=>{const r=v080Hash(x*3.1+i*7.7,z+i);return r<.17?[]:[{...v080At(x,y,z,rot,k,oy,0,r<.58?'z_lot':'z_lot_b',s,r>.8?Math.PI:0),far:60}];};
  return h<.5?[v080At(x,y,z,rot,0,0,0,'shelf',[1.3*s,1.08*s,1.3*s]),...A.flatMap(([k,o],i)=>lot(k*.76*s,o*1.08*s,i))]:[-1,1].flatMap((k,n)=>[v080At(x,y,z,rot,k*.72*s,0,0,'rack',[1.5*s,1.25*s,1.5*s]),...B.flatMap((o,i)=>lot(k*.72*s,o*1.25*s,i+n*4))]);});}
addClinicProp=v080Dress(addClinicProp,(w,at,x,y,z,rot=0,s=1)=>({keep:false,list:[v080At(x,y,z,rot,0,0,0,'bed',1.12*s,Math.PI/2),v080At(x,y,z,rot,1.45*s,0,0,'table',.62*s,Math.PI/2),v080At(x,y,z,rot,1.45*s,.34*s,0,'medbox',.9*s,.5)]}));
addWorkbenchProp=v080Dress(addWorkbenchProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'z_etabli',[s,1,s],Math.PI),v080At(x,y,z,rot,-1.15*s,1.005,0,'toolbox',s,.4),v080At(x,y,z,rot,1.2*s,1.005,-.1*s,'drillpress',.8*s)]);
addShrubPatchProp=v080Dress(addShrubPatchProp,(w,at,x,y,z,rot=0,s=1)=>{const h=v080Hash(x,z)*TAU;return Array.from({length:7},(_,i)=>{const a=h+i*2.4,r=(.25+i*.19)*s;return v080At(x,y,z,0,Math.sin(a)*r*1.2,-.03,Math.cos(a)*r*.85,i%3===2?'weed':'shrub',(i%3===2?3:.55+.12*(i%2))*s,a);});});
addStoneWallProp=v080Dress(addStoneWallProp,(w,at,x,y,z,rot=0,s=1)=>Array.from({length:7},(_,i)=>v080At(x,y,z,rot,(i-3)*.75*s,-.06,(v080Hash(x+i,z)-.5)*.14*s,i%2?'boulder':'boulder_flat',i%2?[.36*s,.36*s,.27*s]:[.36*s,.78*s,.5*s],i*2.3)));
addCampProp=v080Dress(addCampProp,(w,at,x,y,z,rot=0,s=1)=>({keep:true,list:[v080At(x,y,z,rot,0,0,0,'firepit',.95*s)]}));
addBurntTreeProp=v080Dress(addBurntTreeProp,(w,at,x,y,z,rot=0,s=1)=>({keep:true,list:[v080At(x,y,z,rot,.6*s,-.1,.5*s,'trunk',.7*s,.7)]}));
addBuoyProp=v080Dress(addBuoyProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,-.35,0,'buoy',.8*s)]);
addControlConsoleProp=v080Dress(addControlConsoleProp,(w,at,x,y,z,rot=0,s=1)=>({keep:true,list:[v080At(x,y,z,rot,-.6*s,1.5*s,-.1*s,'radio',s),v080At(x,y,z,rot,.62*s,1.5*s,-.1*s,'tv',s)]}));
/* Menuiseries posées sur les ouvertures déjà dessinées : vitrage, murs et collisions d'origine restent. */
{const build=addBuilding;addBuilding=function(w,x,z,width,depth,height,body,roof,opts={}){const at=w.staticDraws.length,r=build(w,x,z,width,depth,height,body,roof,opts),y=opts.baseY||0,end=w.staticDraws.length,door=opts.door!==false,panes=w.staticDraws.slice(at+(opts.roof===false?1:2),end-(door?1:0)),list=[];
 const wall=(p,name,oy=0,s=1)=>({asset:name,pos:[p[0],p[1]+oy,z+Math.sign(p[2]-z)*depth/2],rotY:p[2]>z?Math.PI:0,scale:typeof s==='number'?[s,s,s]:s});
 for(const d of panes)if(!(door&&Math.abs(d.pos[0]-x)<1.7&&d.pos[1]<y+2.7&&Math.sign(d.pos[2]-z)===Math.sign(w.staticDraws[end-1].pos[2]-z)))list.push(wall(d.pos,'fenetre'));
 if(opts.roof!==false&&!opts.rotY&&height>2.8){const n=Math.max(1,Math.round(width/2)),k=width/n/2;for(const s of[-1,1])for(let i=0;i<n;i++)list.push({asset:'genoise',pos:[x+(i-(n-1)/2)*width/n,y+height-.40,z+s*depth/2],rotY:s>0?Math.PI:0,scale:[k,1,1]});}
 // Pignons et façades aveugles : persiennes fermées aux mêmes étages, descentes d'eau aux angles.
 if(opts.roof!==false&&!opts.rotY&&height>2.8&&width>5&&depth>5){const rows=opts.rows||1,front=opts.front||'south',along=(len,fn)=>{const n=Math.max(1,Math.min(6,Math.floor(len/4.6)));for(let i=0;i<n;i++)for(let r=0;r<rows;r++){const h=y+1.62+r*2.2;if(h+.9<y+height-.4)fn((i-(n-1)/2)*len/(n+.35),h);}};
  for(const s of[-1,1]){along(depth,(o,h)=>list.push({asset:'volet',pos:[x+s*width/2,h,z+o],rotY:-s*Math.PI/2,scale:[1,1,1]}));if(front!=='both'&&s!==(front==='north'?-1:1))along(width,(o,h)=>list.push({asset:'volet',pos:[x+o,h,z+s*depth/2],rotY:s>0?Math.PI:0,scale:[1,1,1]}));
   list.push({asset:'descente',pos:[x+s*(width/2-.22),y,z+depth/2],rotY:Math.PI,scale:[1,height-.42,1]});}}
 // Soubassement, bandeaux d'étage, chaînes d'angle, balcons et souches : habillage des immeubles d'instance.
 if(opts.roof!==false&&!opts.rotY&&height>2.8&&width>5&&depth>5&&body!==COLORS.metal&&body!==COLORS.darkMetal){const front=opts.front||'south',rows=opts.rows||1,h0=v080Hash(x,z),
   row=(asset,a,b,put)=>{const n=Math.max(1,Math.round((b-a)/2)),k=(b-a)/n;for(let i=0;i<n;i++)list.push(put(a+(i+.5)*k,[k/2,1,1],asset));};
  for(const s of[-1,1]){const zw=z+s*depth/2,r=s>0?Math.PI:0,open=door&&(front==='north'?-1:1)===s,face=(h,far)=>(o,scale,asset)=>({asset,pos:[x+o,h,zw],rotY:r,scale,far}),side=(h,far)=>(o,scale,asset)=>({asset,pos:[x+s*width/2,h,z+o],rotY:-s*Math.PI/2,scale,far});
   if(open){row('b_socle',-width/2,-.86,face(y,85));row('b_socle',.86,width/2,face(y,85));}else row('b_socle',-width/2,width/2,face(y,85));row('b_socle',-depth/2,depth/2,side(y,85));
   for(let i=1;i<rows;i++){const h=y+.42+i*2.2;if(h<y+height-1){row('b_bandeau',-width/2,width/2,face(h,110));row('b_bandeau',-depth/2,depth/2,side(h,110));}}
   for(const e of[-1,1]){const n=Math.max(1,Math.round((height-.4)/2)),k=(height-.4)/n;for(let i=0;i<n;i++)list.push({asset:'b_chaine',pos:[x+e*width/2,y+i*k,zw],rotY:e<0?(s<0?Math.PI/2:Math.PI):(s<0?0:-Math.PI/2),scale:[1,k/2,1],far:110});}}
  if(!opts.plain)for(const d of panes){const r=Math.round((d.pos[1]-y-1.5)/2.2);if(r>0&&v080Hash(d.pos[0]*1.7,d.pos[2]+r*3.1)<.38)list.push({...wall(d.pos,'b_balcon',-.68,[.86,.88,.80]),far:100});}
  const top=opts.roofHeight||2.3;if(width>9)for(const e of h0<.5?[-.27]:[-.27,.31])list.push({asset:'b_souche',pos:[x+e*width,y+height+top*.62-.55,z+depth*(h0<.5?.18:-.18)],rotY:Math.PI/2,scale:[1,1,1]});}
 if(list.length)w.staticDraws[at].v080??={list,keep:true,frame:-1,ok:false};
 if(door&&height>2.5)v080Tag(w,end-1,[wall([x,y,w.staticDraws[end-1].pos[2]],'porte')]);return r;};}
/* Coursives des façades urbaines : balcons filants, mêmes hauteurs que les dalles d'origine. L'auvent reste. */
{const build=addUrbanFacade;addUrbanFacade=function(w,x,z,width,depth,height,body,opts={}){const base=addBuilding;let at=0;addBuilding=function(...a){a[8]={...a[8],plain:true};const r=base.apply(this,a);at=w.staticDraws.length;return r;};let r;try{r=build(w,x,z,width,depth,height,body,opts);}finally{addBuilding=base;}
 const s=opts.front==='north'?-1:1,W=Math.max(4,width*.72),n=Math.max(1,Math.round(W/2)),list=[];for(let y=(opts.baseY||0)+2.3;y<(opts.baseY||0)+height-1;y+=2.6)for(let i=0;i<n;i++)list.push({asset:'b_balcon',pos:[x+(i-(n-1)/2)*W/n,y+.03,z+s*depth/2],rotY:s>0?Math.PI:0,scale:[W/n/2,1,1]});
 if(list.length){v080Tag(w,at,list);if(opts.awning)delete w.staticDraws[w.staticDraws.length-1].v080;}return r;};}
/* Mobilier de rue et d'atelier : un modèle à la place de l'assemblage, même emprise et mêmes collisions. */
{const one=(fn,asset)=>v080Dress(fn,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,asset,s,Math.PI)]);
 addNoticeBoardProp=one(addNoticeBoardProp,'panneau');addMooringProp=one(addMooringProp,'amarrage');addClotheslineProp=one(addClotheslineProp,'etendoir');addCeramicShelfProp=one(addCeramicShelfProp,'jarres');addToolRackProp=one(addToolRackProp,'outils');addPipeClusterProp=one(addPipeClusterProp,'conduites');addVaultPipeProp=one(addVaultPipeProp,'conduites_abri');addVaultBunkProp=one(addVaultBunkProp,'couchettes');addLuggageCartProp=one(addLuggageCartProp,'bagages');addHoseReelProp=one(addHoseReelProp,'enrouleur');addHandcartProp=one(addHandcartProp,'charrette');}
addBollardLineProp=v080Dress(addBollardLineProp,(w,at,x,y,z,rot=0,s=1)=>[-1.5,-.5,.5,1.5].map((k,i)=>v080At(x,y,z,rot,k*s,0,0,'bitte',s,i*1.3)));
addFishingGearProp=v080Dress(addFishingGearProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'peche',s,Math.PI)]);
// Feux, eau et flammes gardent leur pièce lumineuse d'origine ou un modèle émissif.
addRail=v080Dress(addRail,(w,at,x,z,length=80,rot=0)=>{const n=Math.max(1,Math.round(length/6)),k=length/n;return Array.from({length:n},(_,i)=>v080At(x,0,z,rot,0,0,(i-(n-1)/2)*k,'r_voie',[1,1,k/6]));});
addRailSignalProp=v080Dress(addRailSignalProp,(w,at,x,y,z,rot=0,s=1)=>({list:[v080At(x,y,z,rot,0,0,0,'signal',s,Math.PI)],spare:[2,3,4]}));
addWaterTroughProp=v080Dress(addWaterTroughProp,(w,at,x,y,z,rot=0,s=1)=>({list:[v080At(x,y,z,rot,0,0,0,'abreuvoir',s,Math.PI)],spare:[1]}));
addMemorialProp=v080Dress(addMemorialProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'memorial',s,Math.PI),...[-1.2,0,1.2].map((k,i)=>({...v080At(x,y,z,rot,k*s,.20*s,.55*s,'bougies',s,i*2),emissive:.3}))]);
addWeldingProp=v080Dress(addWeldingProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,.85*s,1.35-.29*s+.25*s,.1*s,'soudeuse',s,Math.PI)]);
addDumpsterProp=v080Dress(addDumpsterProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'benne',s)]);
addPalletProp=v080Dress(addPalletProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'palette',s)]);
addStall=v080Dress(addStall,(w,at,x,z)=>[v080At(x,0,z,0,0,0,0,'etal',1)]);
addSandbagsProp=v080Dress(addSandbagsProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,.15*s,'sacs',[s,1.5*s,s])]);
addLockerBankProp=v080Dress(addLockerBankProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'casiers',s,Math.PI)]);
addUtilityPoleProp=v080Dress(addUtilityPoleProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'poteau',s)]);
addKioskProp=v080Dress(addKioskProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'kiosque',[1.1*s,.85*s,.8*s],Math.PI)]);
addVineRowProp=v080Dress(addVineRowProp,(w,at,x,y,z,rot=0,s=1)=>({keep:false,list:[-2.2,-1.1,0,1.1,2.2].map((k,i)=>v080At(x,y,z,rot,k*s,0,0,'tree_olive',.30*s,i*2.1))}));
addBoatProp=v080Dress(addBoatProp,(w,at,x,y,z,rot=0,s=1)=>[v080At(x,y,z,rot,0,0,0,'barque',s)]);

class V080Assets{
 constructor(pipe){this.pipe=pipe;this.gl=pipe.gl;this.map=new Map();this.busy=0;this.queue=[];this.items=[];this.stats={loaded:0,failed:0,drawn:0};
  const off=typeof fetch!=='function'||typeof createImageBitmap!=='function'||typeof location==='undefined'||location.protocol==='file:';this.off=off;if(!off)this.file('materials').then(f=>this.scan(f)).catch(()=>{this.stats.failed++;});}
 async file(name){const r=await fetch(V080.root+name+'.mm');if(!r.ok)throw Error(name+' : '+r.status);return v080Parse(await r.arrayBuffer());}
 async image(f,k,wrap=true){const gl=this.gl,b=await createImageBitmap(new Blob([f.blob(k)],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=gl.createTexture();if(gl.isContextLost())throw Error('Contexte perdu');
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close();gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(!wrap)for(const e of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,e,gl.CLAMP_TO_EDGE);
  const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t;}
 mesh(f,m){const gl=this.gl,v=gl.createVertexArray(),bufs=[],put=(k,loc,size,type,norm,target=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();bufs.push(b);gl.bindBuffer(target,b);gl.bufferData(target,f.blob(m[k]),gl.STATIC_DRAW);if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,norm,0,0);}};
  gl.bindVertexArray(v);put('p',0,4,gl.UNSIGNED_SHORT,true);put('q',1,4,gl.BYTE,true);put('u',2,2,gl.UNSIGNED_SHORT,true);if(m.j!==undefined){put('j',7,4,gl.UNSIGNED_BYTE,false);put('w',8,4,gl.UNSIGNED_BYTE,true);}else for(let i=3;i<7;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}put('i',-1,0,0,0,gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);
  return{v,bufs,count:m.count,type:m.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,lo:m.lo,span:m.span,uv:[...m.ulo,...m.uspan]};}
 want(name){let a=this.map.get(name);if(a){a.used=this.pipe.frame;return a.ready?a:null;}if(this.off)return null;a={name,used:this.pipe.frame,ready:false};this.map.set(name,a);this.queue.push(a);this.pump();return null;}
 pump(){while(this.busy<3&&this.queue.length){const a=this.queue.shift();this.busy++;this.load(a).then(()=>{a.ready=true;this.stats.loaded++;},e=>{a.error=String(e);this.stats.failed++;}).finally(()=>{this.busy--;this.pump();});}}
 async load(a){const f=await this.file(a.name),h=f.head,tex=await Promise.all(['albedo','normal','orm'].map(k=>this.image(f,h.tex[k])));a.head=h;a.tex={uAlb:tex[0],uNor:tex[1],uOrm:tex[2]};a.lods=h.lods.map(m=>this.mesh(f,m));a.cut=!!h.cut;const m=h.lods[0],c=m.lo.map((v,i)=>v+m.span[i]/2);a.center=c;a.radius=Math.hypot(...m.span)/2;this.trim();}
 trim(){const gl=this.gl,ok=[...this.map.values()].filter(a=>a.ready);if(ok.length<=V080.keep)return;ok.sort((a,b)=>a.used-b.used);for(const a of ok.slice(0,ok.length-V080.keep)){if(this.pipe.frame-a.used<240)break;for(const t of Object.values(a.tex))gl.deleteTexture(t);for(const m of a.lods){m.bufs.forEach(b=>gl.deleteBuffer(b));gl.deleteVertexArray(m.v);}this.map.delete(a.name);}}
 /* Matières scannées : recopiées dans les tableaux déjà lus par la scène. */
 async scan(f){const gl=this.gl,pipe=this.pipe,G=V059_GLSL,n=pipe.matSize;for(const l of f.head.layers){const[s,t,o]=await Promise.all([l.slope,l.tint,l.ao].map(k=>this.image(f,k)));
   const p=pipe.program('numérisation',G.full,G.head+'in vec2 vUV;layout(location=0)out vec4 a;layout(location=1)out vec4 b;layout(location=2)out vec4 c;uniform sampler2D uS,uT,uO;void main(){vec4 s=texture(uS,vUV),o=texture(uO,vUV);vec3 t=texture(uT,vUV).rgb;float l=dot(pow(t,vec3(2.2))*4.,vec3(.2126,.7152,.0722));a=vec4(s.rgb,o.r);b=vec4(clamp((l-.22)/1.68,0.,1.),o.g,0.,.6);c=vec4(t,1.);}'),fb=gl.createFramebuffer();
   pipe.flat();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,n,n);['uMatA','uMatB','uMatC'].forEach((k,i)=>gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,pipe.mats[k],0,l.id));gl.drawBuffers([0,1,2].map(i=>gl.COLOR_ATTACHMENT0+i));pipe.use(p,[{uS:s,uT:t,uO:o}]);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);[s,t,o].forEach(x=>gl.deleteTexture(x));}
  gl.activeTexture(gl.TEXTURE0);for(const k of['uMatA','uMatB','uMatC']){gl.bindTexture(gl.TEXTURE_2D_ARRAY,pipe.mats[k]);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}this.scanned=true;}
 begin(){this.items=[];}
 /* Vrai si la pièce doit céder la place à son modèle dans cette image. */
 take(tag,cam,visible,ambient){const F=this.pipe.frame;if(tag.frame!==F||tag.cam!==cam){tag.frame=F;tag.cam=cam;const near=tag.list.some(p=>Math.hypot(p.pos[0]-cam[0],p.pos[2]-cam[2])<260);tag.ok=near&&tag.list.map(p=>this.want(p.asset)).every(Boolean);
   if(tag.ok)for(const p of tag.list)if(!v080Behind(p,cam))this.add(p,cam,visible,ambient);}return tag.ok&&!tag.keep;}
 add(p,cam,visible=1,ambient=1){const a=this.want(p.asset);if(!a)return false;if(p.far&&Math.hypot(p.pos[0]-cam[0],p.pos[2]-cam[2])>p.far)return true;const s=p.scale,c=Math.cos(p.rotY||0),n=Math.sin(p.rotY||0),q=v080Hinge(a.center.map((v,i)=>v*s[i]),p.pitch||0),rel=vSub(p.pos,cam);this.items.push({a,p,rel,mid:[rel[0]+c*q[0]+n*q[2],rel[1]+q[1],rel[2]-n*q[0]+c*q[2]],radius:a.radius*Math.max(...s),c,n,visible,ambient});return true;}
 /* depth : passe d'ombre. cut : feuillages et tissus ajourés, à part. */
 draw(items,program,test,px,cut,minPixels=1.5){const gl=this.gl,groups=new Map();let calls=0,tris=0,n=0;for(const it of items){if(it.a.cut!==cut||!test(it.mid,it.radius))continue;const size=it.radius*2*px/Math.max(.1,vLen(it.mid)-it.radius);if(size<minPixels)continue;const m=it.a.lods[size>(cut?230:120)?0:it.a.lods.length-1];let g=groups.get(m);if(!g)groups.set(m,g={a:it.a,list:[]});g.list.push(it);}
  for(const[m,g]of groups){const d=new Float32Array(g.list.length*16);let o=0;for(const it of g.list){const s=it.p.scale,t=it.p.tint||[1,1,1];d.set([it.rel[0],it.rel[1],it.rel[2],it.c,s[0],s[1],s[2],it.n,t[0],t[1],t[2],it.p.emissive||0,it.visible,it.ambient,1,it.p.pitch||0],o);o+=16;}
   this.use(program,g.a,m);gl.bindVertexArray(m.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.pipe.inst);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STREAM_DRAW);for(let i=0;i<4;i++)gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,64,i*16);gl.drawElementsInstanced(gl.TRIANGLES,m.count,m.type,0,g.list.length);calls++;tris+=m.count/3*g.list.length;n+=g.list.length;}
  gl.bindVertexArray(null);this.stats.drawn=n;return{calls,tris,n};}
 use(program,a,m){const u=program.u;for(const k in a.tex)u[k]?.(a.tex[k]);u.uLo?.(m.lo);u.uSpan?.(m.span);u.uUVBox?.(m.uv);}
}
if(typeof module!=='undefined')module.exports={v080Parse};

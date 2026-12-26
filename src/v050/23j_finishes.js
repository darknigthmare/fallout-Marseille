/* Finitions d'armes et armes alternatives : créations originales.
   Une finition ne change que l'image ; elle ne touche ni dégâts, ni portée, ni prix de l'arme. */
const MistralFinishes=(()=>{
 // [nom, motif, couleurs A/B/C, rugosité, métal, prix, vendeur ou exploit, description]
 const F=(name,pattern,a,b,c,rough,metal,value,from,desc)=>({name,pattern,colors:[a,b,c],rough,metal,value,...(typeof from==='string'?{merchant:from}:{deed:from}),desc});
 const deed=(id,text)=>({id,text});
 const FINISHES={
  finGarrigue:F('Garrigue brûlée',1,[.36,.34,.20],[.20,.24,.14],[.55,.44,.27],.78,0,90,'aubagne','Trois teintes de colline en taches larges, passées au chiffon.'),
  finDocker:F('Docker de nuit',2,[.86,.62,.08],[.05,.05,.05],[.30,.28,.24],.46,0,110,'arsenal','Bandes de manutention jaune et noir, déjà rayées par les caisses.'),
  finDamas:F('Damas de cale',3,[.62,.64,.66],[.20,.21,.24],[.40,.42,.45],.26,1,260,'drydock','Acier de deux coques forgé ensemble. Les veines suivent le fil de l’arme.'),
  finRinceaux:F('Rinceaux de laiton',4,[.10,.11,.12],[.83,.62,.27],[.45,.31,.12],.30,1,320,'belsunce','Feuillage gravé à l’échoppe puis rempli de laiton.'),
  finLoup:F('Écailles de loup',5,[.42,.50,.54],[.16,.22,.27],[.74,.78,.76],.28,.7,210,'ciotatPort','Écailles superposées, nacrées sur l’arête. Aucun poisson n’a donné son avis.'),
  finKintsugi:F('Céramique recousue',6,[.86,.83,.75],[.80,.58,.20],[.70,.68,.62],.16,0,340,'ceramics','Émail blanc fendu au feu, joints repris à la feuille dorée.'),
  finFaience:F('Faïence de la Rade',7,[.88,.87,.80],[.10,.26,.55],[.86,.62,.16],.18,0,240,'ceramics','Carreaux bleus et jaunes, posés un par un sur la carcasse.'),
  finRepublique:F('Quatorze Juillet',8,[.08,.16,.42],[.88,.87,.82],[.66,.10,.10],.40,0,130,'noailles','Trois bandes repeintes chaque été, jamais tout à fait à la même hauteur.'),
  finGasoil:F('Arc-en-ciel de gasoil',9,[.20,.22,.28],[.55,.30,.62],[.20,.62,.60],.14,1,300,'drydock','La couleur change avec l’angle, comme la nappe devant le bassin.'),
  finCorail:F('Rouille de corail',10,[.33,.18,.13],[.47,.28,.18],[.66,.56,.49],.88,.1,70,'ciotatPort','Trois ans sous un ponton. Le mécanisme, lui, a été refait à neuf.'),
  finIndienne:F('Indienne de Noailles',11,[.45,.13,.11],[.84,.74,.46],[.20,.32,.24],.66,0,150,'noailles','Semis de fleurs provençales verni sous trois couches.'),
  finCarbone:F('Sergé de voilier',12,[.10,.10,.11],[.22,.23,.25],[.05,.05,.06],.24,.2,280,'arsenal','Tissu de coque tressé et résiné, récupéré sur un voilier de course.'),
  finMarqueterie:F('Marqueterie d’olivier',13,[.58,.38,.18],[.30,.16,.07],[.76,.58,.34],.38,0,230,'aubagne','Losanges d’olivier, de noyer et de buis.'),
  finAbri:F('Lampes de l’A-03',14,[.13,.19,.17],[.42,1,.55],[.20,.28,.25],.42,.4,0,deed('main','Terminer l’histoire de l’abri et du relais.'),'Pistes de circuit luminescentes, tirées des vieux tableaux de l’abri.'),
  finGarlaban:F('Nuit du Garlaban',15,[.03,.05,.13],[.80,.90,1],[.10,.12,.28],.22,.3,0,deed('niveau','Atteindre le niveau 10.'),'Les étoiles visibles depuis la crête, à la bonne place ou presque.'),
  finMireille:F('Sang de Mireille',16,[.20,.02,.02],[1,.28,.10],[.36,.05,.04],.34,.6,0,deed('aubagne','Conclure le dossier d’Aubagne.'),'Braises sous une laque sombre. Elles respirent plus vite qu’on ne voudrait.'),
  finCollection:F('Vitrine du collectionneur',17,[.90,.70,.30],[.97,.90,.66],[.55,.36,.10],.16,1,0,deed('armes','Posséder douze armes différentes.'),'Dorure guillochée. Peu discrète, parfaitement assumée.')
 };
 const DEEDS={main:s=>!!s.quest?.mainComplete,niveau:s=>(s.player?.level||1)>=10,aubagne:s=>!!s.quest?.aubagneComplete,armes:s=>new Set(s.equipment?.ownedWeapons||[]).size>=12};
 const W=(name,view,finish,damage,clip,range,spread,reload,ammoId,value,merchant,desc,extra={})=>({name,view,finish,damage,clip,range,spread,reload,conditionLoss:.45,ammoId,value,merchant,desc,...extra});
 const WEAPONS={
  galejeur:W('Galéjeur, revolver à deux langues','revolver','finRinceaux',24,6,38,.026,1.7,'ammo44',310,'belsunce','Le percuteur frappe deux fois. La seconde balle contredit souvent la première.',{burst:2}),
  calissonne:W('Calissonne, pistolet nerveux','pistol','finKintsugi',17,15,44,.020,1.15,'ammo45',300,'ceramics','Culasse courte et plaquettes d’émail. Elle claque sec et se recharge vite.',{burst:2,conditionLoss:.55}),
  miradou:W('Miradou, levier de colline','lever','finMarqueterie',64,7,94,.005,2.1,'ammo4570',480,'aubagne','Fusil de guetteur, crosse marquetée. Fait pour les bêtes qui ne s’arrêtent pas.',{creatureBonus:.18,conditionLoss:.3}),
  bordille:W('Bordille, mitrailleuse de rebut','lmg','finCorail',14,60,52,.034,3.1,'ammo38',420,'arsenal','Trois épaves dans la même carcasse. Beaucoup de bruit, assez de balles.',{burst:5,heavy:true,conditionLoss:.95}),
  phareEteint:W('Phare éteint, laser de veille','laser','finGarlaban',52,8,118,.002,1.9,'cells',640,'ciotatPort','Lentille de phare taillée à la main. Un seul trait, très loin, sans éclat inutile.',{energy:true,armorPierce:.22,conditionLoss:.5}),
  santonnier:W('Santonnier, aiguilleur','needler','finFaience',21,10,46,.010,1.45,'syringes',390,'ceramics','Aiguilles d’émail cuites par dizaines. La plaie, elle, reste ouverte.',{silenced:true,status:'bleeding'}),
  oursinade:W('Oursinade, double à pointes','double','finLoup',9,2,22,.115,1.65,'shells',330,'ciotatPort','Quatorze pointes par canon. On ne choisit pas laquelle arrive.',{pellets:14,conditionLoss:.5}),
  mireilleGauss:W('Longue-Mireille, canon à bobines','gauss','finMireille',96,4,140,.002,2.4,'ammo2mm',980,'drydock','Quatre bobines montées en série. La charge monte, la colline se tait.',{energy:true,armorPierce:.6,conditionLoss:.85}),
  enclumeJoliette:W('Enclume de la Joliette','hammer','finDocker',72,1,3,0,1,null,340,'arsenal','Une bitte d’amarrage au bout d’un manche. Lente, définitive.',{melee:true,robotBonus:.25}),
  serpette:W('Serpette d’olivier','knife','finIndienne',33,1,2.2,0,1,null,160,'noailles','Lame de greffe affûtée sur une margelle. Petite, rapide, patiente.',{melee:true,silenced:true,status:'bleeding'})
 };
 const MERCHANTS=[...new Set([...Object.values(FINISHES),...Object.values(WEAPONS)].map(x=>x.merchant).filter(Boolean))];
 const stock=id=>Object.fromEntries([...Object.entries(WEAPONS),...Object.entries(FINISHES)].filter(([,x])=>x.merchant===id).map(([k])=>[k,1]));
 const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
 function migrate(raw){const s={schema:1,earned:[],worn:{},stocked:{}};if(!raw||typeof raw!=='object')return s;
  if(Array.isArray(raw.earned))s.earned=[...new Set(raw.earned.filter(id=>has(FINISHES,id)&&FINISHES[id].deed))];
  for(const id of MERCHANTS)if(raw.stocked?.[id]===true)s.stocked[id]=true;
  if(raw.worn&&typeof raw.worn==='object')for(const[w,f]of Object.entries(raw.worn).slice(0,400))if(/^[A-Za-z][\w-]{0,63}$/.test(w)&&(f==='none'||has(FINISHES,f)))s.worn[w]=f;return s;}
 const owned=(state,id)=>has(FINISHES,id)&&((state.inventory?.[id]||0)>0||!!state.v077Finishes?.earned.includes(id));
 /* Finition visible : choix du joueur, sinon celle d'origine de l'arme. */
 function worn(state,weapon,def){const f=state.v077Finishes?.worn[weapon];if(f==='none')return null;if(f&&owned(state,f))return f;return has(FINISHES,def?.finish)?def.finish:null;}
 function earn(state){const s=state.v077Finishes,out=[];if(s)for(const[id,f]of Object.entries(FINISHES))if(f.deed&&!s.earned.includes(id)&&DEEDS[f.deed.id](state)){s.earned.push(id);out.push(id);}return out;}
 /* Motifs : coordonnées de l'objet en mètres, donc stables quand l'arme bouge. */
 const glsl=`
uniform int uFin;uniform vec3 uFinA,uFinB,uFinC;uniform vec2 uFinM;
float fh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 cells(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.,k=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;float d=length(g+vec2(fh(c),fh(c+31.))*.8+.1-f);if(d<a){b=a;a=d;k=fh(c+67.);}else b=min(b,d);}return vec3(a,b-a,k);}
// Rend couleur, rugosité, métal et lueur ; le relief revient dans h.
void finish(vec3 q,vec3 w,vec4 g,vec4 fine,float nv,inout vec3 base,inout float rough,inout float metal,inout float h,inout vec3 lum_){
 vec2 p=w.x>.5?q.zy:w.y>.5?q.zx:q.xy;vec3 A=pow(uFinA,vec3(2.2)),B=pow(uFinB,vec3(2.2)),C=pow(uFinC,vec3(2.2)),c=A;float r=uFinM.x,m=uFinM.y;h=0.;
 if(uFin==1){float n=texture(uDetail,p*3.1).b+.25*g.a,k=texture(uDetail,p.yx*4.3+.37).b+.25*fine.a;c=mix(A,B,smoothstep(.60,.62,n));c=mix(c,C,smoothstep(.66,.68,k));}
 else if(uFin==2){float s=fract((p.x+p.y)*22.);c=mix(A,B,smoothstep(.48,.50,s)*smoothstep(1.,.98,s));}
 else if(uFin==3){float n=texture(uDetail,p*2.2).b*2.6+texture(uDetail,p*6.).b*.5,s=sin((p.y*26.+n*4.2)*6.2832*.5)*.5+.5;c=mix(B,A,smoothstep(.25,.75,s));r+=.16*(1.-s);h=s*.25;}
 else if(uFin==4){vec2 u=p*24.;float s=0.;for(int i=0;i<2;i++){vec2 v=u+vec2(float(i)*.5),f=fract(v)-.5;float a=atan(f.y,f.x),d=length(f);s=max(s,smoothstep(.060,.030,abs(d-.13-.17*abs(sin(a*2.5+float(i)))))*step(d,.44));}s=max(s,smoothstep(.05,.02,abs(abs(fract(u.y*.5)-.5)-.47)));c=mix(A*(.7+.5*g.b),B,s);r=mix(.42,.22,s);m=mix(.7,1.,s);h=-s;}
 else if(uFin==5){vec2 u=p*vec2(62.,46.);u.y+=0.;float row=floor(u.x);vec2 f=vec2(fract(u.x),fract(u.y+mod(row,2.)*.5)-.5);float d=length(vec2(f.x*.85,f.y)),e=smoothstep(.50,.56,d);if(e>.5){row+=1.;}float k=fh(vec2(row,floor(u.y+mod(row,2.)*.5)));c=mix(mix(B,A,smoothstep(.0,.5,d)+.25*k),C,smoothstep(.40,.49,d)*(1.-e));c+=(.5+.5*cos(6.2832*(nv*1.4+k*.4+vec3(0.,.33,.67))))*.10;h=(1.-e)*d;r-=.06*k;}
 else if(uFin==6){vec3 v=cells(p*13.+(texture(uDetail,p*2.).xy-.5)*2.);float s=1.-smoothstep(.018,.040,v.y);c=mix(A*(.88+.2*g.b),B*1.5,s);m=s*.5;r=mix(r,.24,s);h=s*.8;}
 else if(uFin==7){vec2 u=p*34.,f=fract(u)-.5,a=abs(f);float d=length(f),t=atan(f.y,f.x),pet=smoothstep(.02,-.02,d-.18-.16*abs(cos(t*2.))),j=smoothstep(.485,.47,max(a.x,a.y)),cor=smoothstep(.02,-.02,abs(length(a-.5)-.20)-.035);c=mix(A,B,max(pet,cor));c=mix(c,C,smoothstep(.11,.09,d));c*=mix(.35,1.,j)*(.9+.2*fh(floor(u)));h=j;r=mix(.8,r,j);}
 else if(uFin==8){float s=q.z*9.+.35+(g.b-.5)*.10;s=fract(s*.33)*3.;c=s<1.?A:s<2.?B:C;c*=.85+.3*g.b;}
 else if(uFin==9){float t=nv*1.5+g.b*.9+p.x*2.;vec3 i=.5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));c=mix(A,.16+.62*i*i,.72);r+=.10*g.a;}
 else if(uFin==10){float n=g.b*.6+fine.a*.5;vec3 v=cells(p*48.);c=mix(A,B,smoothstep(.45,.62,n));c=mix(c,C,smoothstep(.60,.68,texture(uDetail,p*4.+.2).b)*smoothstep(.5,.2,v.x));h=(1.-v.x)*.9+fine.a*.6;}
 else if(uFin==11){vec2 u=p*40.;u.x+=mod(floor(u.y),2.)*.5;vec2 f=fract(u)-.5;float t=atan(f.y,f.x),d=length(f),fl=smoothstep(.02,-.02,d-.15-.10*cos(t*5.)),lf=smoothstep(.02,-.02,abs(d-.36)-.03)*step(.6,sin(t*3.+floor(u.y)));c=mix(A*(.85+.3*g.b),B,fl);c=mix(c,C,lf);c=mix(c,A*.5,smoothstep(.07,.05,d));}
 else if(uFin==12){vec2 u=p*170.;float d=fract((floor(u.x)+floor(u.y))*.25),k=step(.5,d);vec2 f=fract(u);float th=mix(sin(f.x*3.1416),sin(f.y*3.1416),k);c=mix(C,mix(A,B,k),th);r=mix(.5,r,th);h=th*.4;}
 else if(uFin==13){vec2 u=vec2(p.x+p.y,p.x-p.y)*17.;vec2 i=floor(u);float k=mod(i.x+i.y,3.),gr=texture(uDetail,k<1.?p*vec2(2.,40.):p.yx*vec2(3.,36.)).a,e=min(min(fract(u.x),1.-fract(u.x)),min(fract(u.y),1.-fract(u.y)));c=(k<1.?A:k<2.?B:C)*(.55+.9*gr)*mix(.45,1.,smoothstep(.0,.03,e));h=gr*.3;}
 else if(uFin==14){vec2 u=p*36.,i=floor(u),f=fract(u);float a=fh(i),t=a<.4?abs(f.y-.5):a<.8?abs(f.x-.5):min(abs(f.x-.5)+step(.5,f.y),abs(f.y-.5)+step(f.x,.5)),s=smoothstep(.09,.05,t),n=smoothstep(.20,.16,length(f-.5))*step(.72,fh(i+9.));s=max(s,n);c=mix(A,C,s);lum_=B*s*(.45+.55*sin(uTime*1.6-p.x*30.+a*6.));}
 else if(uFin==15){vec3 v=cells(p*42.);float s=smoothstep(.13,.02,v.x)*step(.55,v.z),n=texture(uDetail,p*2.6).b;c=mix(A,C,smoothstep(.4,.7,n));lum_=B*s*(.6+.4*sin(uTime*2.+v.z*40.))+vec3(.05,.03,.12)*smoothstep(.55,.8,n);}
 else if(uFin==16){vec3 v=cells(p*18.+(g.xy-.5)*2.);float s=1.-smoothstep(.02,.10,v.y),b=.55+.45*sin(uTime*1.9+g.b*7.);c=mix(A,C,g.b);lum_=B*s*s*b*1.3;h=-s;}
 else if(uFin==17){float d=length(fract(p*15.)-.5),s=sin(d*60.)*.5+.5;c=mix(C,mix(A,B,s),.35+.65*s);h=s*.45;r+=.08*g.a;}
 base=c;rough=clamp(r,.08,.95);metal=m;}
`;
 return{FINISHES,DEEDS,WEAPONS,MERCHANTS,stock,migrate,owned,worn,earn,glsl};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralFinishes;

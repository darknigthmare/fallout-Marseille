/* Modèles sculptés à l'exécution : champs de distance → maillage continu → squelette.
   Aucun modèle importé. Les assemblages d'origine restent la référence des zones de
   tir, des collisions et du rendu historique ; seule l'image change ici. */
const v061SculptFactory=()=>{
 const{hypot,min,max,abs,sin,cos}=Math,clamp01=v=>v<0?0:v>1?1:v;
 /* Primitives. k : rayon de fusion ; bone : os porteur ; tint : couleur de palette ou RVB. */
 const box3=(c,r)=>[[c[0]-r[0],c[1]-r[1],c[2]-r[2]],[c[0]+r[0],c[1]+r[1],c[2]+r[2]]];
 function ell(bone,tint,c,r,k=.03,o={}){const[a,b,d]=r.map(v=>1/v);return{bone,tint,k,...o,box:box3(c,r),at(x,y,z){x-=c[0];y-=c[1];z-=c[2];const q=hypot(x*a,y*b,z*d),g=hypot(x*a*a,y*b*b,z*d*d);return g<1e-6?-min(...r):q*(q-1)/g;}};}
 function cap(bone,tint,a,b,ra,rb,k=.03,o={}){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=1/(u[0]*u[0]+u[1]*u[1]+u[2]*u[2]+1e-12),m=max(ra,rb),flat=1/(o.flat||1);
  return{bone,tint,k,...o,box:[a.map((v,i)=>min(v,b[i])-m),a.map((v,i)=>max(v,b[i])+m)],at(x,y,z){x-=a[0];y-=a[1];z-=a[2];const t=clamp01((x*u[0]+y*u[1]+z*u[2])*l),p=x-u[0]*t,q=y-u[1]*t,s=(z-u[2]*t)*flat;return hypot(p,q,s)-(ra+(rb-ra)*t);}};}
 function box(bone,tint,c,s,round=.012,k=.006,o={}){const h=s.map(v=>v/2-round);return{bone,tint,k,...o,box:box3(c,s.map(v=>v/2)),at(x,y,z){const a=abs(x-c[0])-h[0],b=abs(y-c[1])-h[1],d=abs(z-c[2])-h[2];return hypot(max(a,0),max(b,0),max(d,0))+min(max(a,b,d),0)-round;}};}
 /* Forme coupée par des demi-espaces [nx,ny,nz,d] : matière conservée où n·p<d. */
 function cut(shape,planes){const at=shape.at;return{...shape,at(x,y,z){let v=at(x,y,z);for(const p of planes)v=max(v,p[0]*x+p[1]*y+p[2]*z-p[3]);return v;}};}
 /* Sangle plaquée : on avance depuis z=from jusqu'à toucher les formes déjà posées. */
 function strap(list,bone,tint,a,b,r,from=-.3,steps=7){const base=list.filter(s=>!s.sub&&s.tint!==tint),out=[];let last=null;for(let i=0;i<=steps;i++){const x=a[0]+(b[0]-a[0])*i/steps,y=a[1]+(b[1]-a[1])*i/steps;let z=from,d=1;for(let k=0;k<40&&d>.002;k++){d=1;for(const s of base)d=min(d,s.at(x,y,z));z-=Math.sign(from)*max(.001,d*.8);}if(d>.01){last=null;continue;}const p=[x,y,z+Math.sign(from)*r*.35];if(last)out.push(cap(bone,tint,last,p,r,r,.003));last=p;}list.push(...out);}
 const hole=shape=>({...shape,sub:true});
 /* Maillage par « surface nets ». near(i,j) dit si deux os peuvent se partager un point. */
 function*mesh(shapes,cell,near=()=>true){
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const s of shapes)if(!s.sub)for(let i=0;i<3;i++){lo[i]=min(lo[i],s.box[0][i]);hi[i]=max(hi[i],s.box[1][i]);}
  const n=lo.map((v,i)=>Math.ceil((hi[i]-v)/cell)+7),o=lo.map(v=>v-cell*3),nx=n[0],nxy=n[0]*n[1],size=nxy*n[2];if(size>3e6)throw Error('Sculpture hors budget');
  const D=new Float32Array(size).fill(1),A=new Float32Array(size).fill(1),B=new Float32Array(size).fill(1),I=new Int16Array(size).fill(-1),J=new Int16Array(size).fill(-1);let work=0;
  for(let s=0;s<shapes.length;s++){const p=shapes[s],k=max(p.k,1e-4),pad=k+cell*2.5,a=[0,1,2].map(i=>max(0,Math.floor((p.box[0][i]-pad-o[i])/cell))),b=[0,1,2].map(i=>min(n[i]-1,Math.ceil((p.box[1][i]+pad-o[i])/cell)));
   for(let z=a[2];z<=b[2];z++){const pz=o[2]+z*cell;for(let y=a[1];y<=b[1];y++){const py=o[1]+y*cell;let q=z*nxy+y*nx+a[0];for(let x=a[0];x<=b[0];x++,q++){
      const px=o[0]+x*cell;let d=p.at(px,py,pz);if(p.fold)d+=p.fold*sin(py*64+sin(px*31+pz*17)*1.7)*(.5+.5*sin(px*13-pz*23+py*9));const old=D[q];
      if(p.sub){const h=clamp01(.5-.5*(old+d)/k);D[q]=old+(-d-old)*h+k*h*(1-h);continue;}
      const h=clamp01(.5+.5*(old-d)/k);D[q]=old+(d-old)*h-k*h*(1-h);
      if(d<A[q]){B[q]=A[q];J[q]=I[q];A[q]=d;I[q]=s;}else if(d<B[q]){B[q]=d;J[q]=s;}
     }}work+=(b[0]-a[0])*(b[1]-a[1]);if(work>14000){work=0;yield;}}
  }
  const id=new Int32Array(size).fill(-1),P=[],N=[],W=[],F=[],c=[0,1,nx,nx+1,nxy,nxy+1,nxy+nx,nxy+nx+1],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let z=0;z<n[2]-1;z++){for(let y=0;y<n[1]-1;y++)for(let x=0;x<nx-1;x++){const q=z*nxy+y*nx+x;let mask=0;for(let i=0;i<8;i++)if(D[q+c[i]]<0)mask|=1<<i;if(!mask||mask===255)continue;
    let sx=0,sy=0,sz=0,m=0;for(const[i,j]of E){if(((mask>>i)^(mask>>j))&1^1)continue;const a=D[q+c[i]],t=a/(a-D[q+c[j]]);sx+=(i&1)+((j&1)-(i&1))*t;sy+=(i>>1&1)+((j>>1&1)-(i>>1&1))*t;sz+=(i>>2)+((j>>2)-(i>>2))*t;m++;}
    sx/=m;sy/=m;sz/=m;const v=c.map(e=>D[q+e]),L=(a,b,t)=>a+(b-a)*t;
    let gx=L(L(v[1]-v[0],v[3]-v[2],sy),L(v[5]-v[4],v[7]-v[6],sy),sz),gy=L(L(v[2]-v[0],v[3]-v[1],sx),L(v[6]-v[4],v[7]-v[5],sx),sz),gz=L(L(v[4]-v[0],v[5]-v[1],sx),L(v[6]-v[2],v[7]-v[3],sx),sy);const g=hypot(gx,gy,gz)||1;
    let e=q,w=9;for(const i of c)if(abs(D[q+i])<w&&I[q+i]>=0){w=abs(D[q+i]);e=q+i;}const i=I[e],j=J[e],bi=shapes[i].bone,same=j<0||shapes[j].bone===bi,blend=j<0?1:same?clamp01(.5+(B[e]-A[e])/(cell*2.4)):!near(bi,shapes[j].bone)?1:clamp01(.5+(B[e]-A[e])/.07);
    id[q]=P.length/3;P.push(o[0]+(x+sx)*cell,o[1]+(y+sy)*cell,o[2]+(z+sz)*cell);N.push(gx/g,gy/g,gz/g);W.push(i,j<0?i:j,blend);}if(z%6===0)yield;}
  for(let z=1;z<n[2]-1;z++)for(let y=1;y<n[1]-1;y++)for(let x=1;x<nx-1;x++){const q=z*nxy+y*nx+x,s=D[q]<0;for(const[e,u,v]of[[1,nx,nxy],[nx,nxy,1],[nxy,1,nx]]){if((D[q+e]<0)===s)continue;const a=id[q-u-v],b=id[q-v],d=id[q],f=id[q-u];if(a<0||b<0||d<0||f<0)continue;if(s)F.push(a,b,d,a,d,f);else F.push(a,d,b,a,f,d);}}
  if(P.length/3>65535)throw Error('Sculpture trop dense');
  return{positions:P,normals:N,bind:W,indices:F};
 }
 const drain=g=>{let r;do r=g.next();while(!r.done);return r.value;};
 /* Matrices d'os 3×4 en lignes. */
 const rx=(j,a)=>{const c=cos(a),s=sin(a);return[1,0,0,0,0,c,-s,j[1]-c*j[1]+s*j[2],0,s,c,j[2]-s*j[1]-c*j[2]];},rz=(j,a)=>{const c=cos(a),s=sin(a);return[c,-s,0,j[0]-c*j[0]+s*j[1],s,c,0,j[1]-s*j[0]-c*j[1],0,0,1,0];},ry=(j,a)=>{const c=cos(a),s=sin(a);return[c,0,s,j[0]-c*j[0]-s*j[2],0,1,0,0,-s,0,c,j[2]+s*j[0]-c*j[2]];},move=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z];
 function mul(a,b){const r=new Array(12);for(let i=0;i<3;i++)for(let j=0;j<4;j++)r[i*4+j]=a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j]+(j===3?a[i*4+3]:0);return r;}
 const root=(p,yaw,s)=>{const c=cos(yaw)*s,q=sin(yaw)*s;return[c,0,q,p[0],0,s,0,p[1],-q,0,c,p[2]];},apply=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]);

 /* ---------- Humains ---------- */
 const PEL=0,CHE=1,HEA=2,REST={hip:[.095,.90,0],knee:[.108,.50,-.012],ankle:[.112,.10,.018],neck:[0,1.41,.02],sho:[.185,1.345,.012],elb:[.285,1.085,.03],wri:[.335,.865,-.015]};
 const bone=(s,k)=>3+(s>0?1:0)+k*2,side=(p,s)=>[p[0]*s,p[1],p[2]]; // k : 0 bras, 1 avant-bras, 2 cuisse, 3 tibia, 4 pied
 const ZONES=['body','body','head','arm_l','arm_r','arm_l','arm_r','leg_l','leg_r','leg_l','leg_r','leg_l','leg_r'];
 const linked=(a,b)=>{if(a>b)[a,b]=[b,a];return a===0&&(b===1||b===7||b===8)||a===1&&b<5||b===a+2&&a!==1&&a!==5&&a!==6;};
 function human(role,variant=0,gear=''){
  const g=role==='ghoul',mut=role==='mutant',wide=mut?1.24:[1,.93,1.05,.97,1.08,.92][variant%6],fat=mut?1.2:[1,.92,1.16,1.02,1.1,.94][variant%6],slim=g?.84:1,body=[],face=[],hands=[],extras=[],C=role==='sailor'?'striped':role==='medic'?'coat':'cloth',S='skin',T='trousers',L='leather',f=.0032;
  const X=(bone,meshName,pos,scale,color,emissive=0)=>extras.push({bone,mesh:meshName,pos,scale,color,emissive});
  // Bassin et jambes
  body.push(ell(PEL,T,[0,.925,.006],[.158*fat*slim,.105,.118*fat*slim],.03),ell(PEL,T,[-.066,.885,.045],[.082*slim,.088,.082*slim],.04),ell(PEL,T,[.066,.885,.045],[.082*slim,.088,.082*slim],.04));
  for(const s of[-1,1]){const h=side(REST.hip,s),k=side(REST.knee,s),a=side(REST.ankle,s),q=slim*(mut?1.25:1);
   body.push(cap(bone(s,2),T,h,k,.086*q,.060*q,.035,{fold:f}),cap(bone(s,3),T,k,a,.059*q,.048*q,.03,{fold:f*1.4}),ell(bone(s,3),T,[a[0],.36,.024],[.052*q,.105,.056*q],.03),ell(bone(s,3),T,[k[0],.50,-.026],[.050*q,.05,.045*q],.02));
   body.push(cap(bone(s,3),L,[a[0],.225,.016],[a[0],.09,.018],.060*q,.053*q,.008),cap(bone(s,3),L,[a[0],.232,.016],[a[0],.215,.016],.066*q,.066*q,.004),cap(bone(s,4),L,[a[0],.062,.045],[s*.120,.050,-.118],.050*q,.043*q,.03),ell(bone(s,4),L,[s*.121,.052,-.135],[.047*q,.038,.050],.02),box(bone(s,4),'sole',[s*.118,.014,-.042],[.098*q,.028,.272],.012,.003));}
  // Torse
  body.push(ell(CHE,C,[0,1.235,.008],[.178*wide*slim,.170,.116*slim],.03,{fold:f*.6}),ell(CHE,C,[0,1.065,.002],[.150*fat*slim,.155,.108*fat*slim],.05,{fold:f*1.5}),cap(CHE,C,[-.135*wide,1.338,.014],[.135*wide,1.338,.014],.066,.066,.045),cap(CHE,C,[0,1.36,.018],[0,1.405,.018],.075,.060,.02),ell(PEL,C,[0,.955,.004],[.166*fat*slim,.055,.124*fat*slim],.02,{fold:f}));
  // Ceinture
  body.push(ell(PEL,L,[0,.985,.003],[.171*fat*slim,.024,.127*fat*slim],.003));X(PEL,'cube',[0,.985,-.128*fat*slim],[.052,.04,.012],[.62,.55,.36]);for(const s of[-1,1])body.push(box(PEL,L,[s*.125*fat,.955,-.088*fat],[.075,.09,.05],.014,.004));
  // Bras
  for(const s of[-1,1]){const h=side(REST.sho,s),e=side(REST.elb,s),w=side(REST.wri,s),q=(mut?1.4:1)*slim;h[0]*=wide;
   const m=e.map((v,i)=>v+(w[i]-v)*(variant%3===1||g?.18:.80));
   body.push(cap(bone(s,0),C,h,e,.061*q,.048*q,.035,{fold:f*1.5}),cap(bone(s,1),C,e,m,.049*q,.043*q,.03,{fold:f*1.5}),cap(bone(s,1),C,m,m.map((v,i)=>v-(w[i]-e[i])*.05),.047*q,.049*q,.006),cap(bone(s,1),S,e.map((v,i)=>v+(w[i]-v)*.1),w,.040*q,.027*q,.004));
   // Main : paume, quatre doigts, pouce
   const B=bone(s,1),p=(x,y,z)=>[w[0]+s*x,w[1]+y,w[2]+z];hands.push(cap(B,S,p(-.004,.045,.004),p(0,-.01,0),.029*q,.026*q,.012),ell(B,S,p(.004,-.052,-.006),[.020*q,.046*q,.038*q],.02));
   for(let i=0;i<4;i++){const z=-.031+i*.0195,l=[.052,.061,.057,.044][i]*q;hands.push(cap(B,S,p(.006,-.088,z*q-.004),p(.004,-.088-l*.55,z*q-.007),.0098*q,.0092*q,.007),cap(B,S,p(.004,-.088-l*.55,z*q-.007),p(-.012,-.088-l,z*q-.011),.0092*q,.0076*q,.005));}
   hands.push(cap(B,S,p(-.004,-.030,-.036*q),p(-.012,-.075,-.056*q),.0125*q,.0095*q,.014));}
  // Tête
  const Q=g?S:'face',jaw=[1,.92,1.07,.96,1.03,.90][variant%6]*(mut?1.25:1),nose=[1,.9,1.15,1.05,.94,1.1][variant%6];
  face.push(cap(HEA,Q,[0,1.375,.022],[0,1.50,.016],.056*(mut?1.5:slim),.050*(mut?1.35:slim),.02),ell(HEA,Q,[0,1.612,.018],[.077,.096,.095],.02),ell(HEA,Q,[0,1.520,-.024],[.057*jaw,.066,.066],.045),ell(HEA,Q,[0,1.466,-.060],[.026*jaw,.021,.022],.03),ell(HEA,Q,[-.037,1.548,-.052],[.024,.024,.024],.030),ell(HEA,Q,[.037,1.548,-.052],[.024,.024,.024],.030),cap(HEA,Q,[-.036,1.610,-.071],[.036,1.610,-.071],.0125,.0125,.018));
  for(const s of[-1,1]){face.push(hole(ell(HEA,Q,[s*.032,1.588,-.090],[.021,.0125,.017],.010)),cap(HEA,Q,[s*.018,1.5955,-.0795],[s*.045,1.594,-.0735],.0052,.0048,.003),cap(HEA,Q,[s*.019,1.5785,-.0785],[s*.044,1.5795,-.0735],.0045,.0040,.004),ell(HEA,Q,[s*.079,1.573,.014],[.010,.029,.018],.008),hole(ell(HEA,Q,[s*.087,1.576,.008],[.006,.014,.009],.004)));
   X(HEA,'sphere',[s*.032,1.588,-.0675],[.0275,.0275,.0275],'eye');X(HEA,'sphere',[s*.0315,1.5875,-.0790],[.0118,.0118,.0062],g?[.55,.50,.30]:[[.23,.15,.08],[.20,.32,.38],[.25,.31,.16]][variant%3]);X(HEA,'sphere',[s*.0315,1.5875,-.0812],[.0056,.0056,.0036],[.02,.02,.02]);
   }
  if(g)face.push(hole(ell(HEA,Q,[0,1.553,-.092],[.012,.018,.014],.006)),hole(ell(HEA,Q,[-.045,1.53,-.062],[.018,.026,.014],.014)),ell(HEA,Q,[.03,1.64,-.06],[.022,.02,.018],.012),ell(HEA,'sore',[-.05,1.625,-.045],[.022,.026,.02],.01));
  else face.push(cap(HEA,Q,[0,1.596,-.0815],[0,1.553,-.0985*(.9+.1*nose)],.0085,.0128*nose,.012),ell(HEA,Q,[-.0125,1.5495,-.088],[.0092,.0080,.0100],.008),ell(HEA,Q,[.0125,1.5495,-.088],[.0092,.0080,.0100],.008));
  face.push(cap(HEA,Q,[-.026,1.5150,-.0755],[0,1.5185,-.0868],.0050,.0062,.005),cap(HEA,Q,[.026,1.5150,-.0755],[0,1.5185,-.0868],.0050,.0062,.005),cap(HEA,Q,[-.019,1.5060,-.0775],[.019,1.5060,-.0775],.0062,.0062,.006),hole(cap(HEA,Q,[-.024,1.5118,-.0885],[.024,1.5118,-.0885],.0026,.0026,.003)));
  // Cheveux, barbe, coiffes
  const cap0=(r,y,z)=>ell(HEA,'hair',[0,y,z],r,.004,{fold:.004}),front=[0,-.80,-.60,-1.2418];// plan du front : passe par y=1.655 z=-.077
  const hat=['medic','worker','guard','sailor'].includes(role);
  if(!g&&!mut){const style=variant%6;if(style!==3||hat)face.push(cut(cap0([.0850,.1030,.1035],1.613,.022),[front,[0,-1,-.15,-1.545]]));if(style===1||style===5)face.push(cut(cap0([.086,.150,.062],1.535,.052),[[0,-1,0,-1.40]]));if(style===5&&!hat)face.push(ell(HEA,'hair',[0,1.690,.080],[.042,.040,.042],.012,{fold:.003}));if(style===0&&!hat)face.push(cap(HEA,'hair',[-.045,1.690,-.048],[.040,1.705,-.040],.026,.022,.02,{fold:.005}));
   if(style===2||style===4)face.push(cut(ell(HEA,'hair',[0,1.505,-.026],[.0625*jaw,.066,.0705],.004,{fold:.003}),[[0,1,-.35,1.548]]),cap(HEA,'hair',[-.025,1.5265,-.0815],[.025,1.5265,-.0815],.0068,.0068,.004));}
  if(role==='medic'){body.push(cut(cap(PEL,'coat',[0,1.00,.004],[0,.66,.008],.158*fat,.205*fat,.01,{flat:.78,fold:f*2}),[[0,-1,0,-.68]]));X(CHE,'cube',[-.080,1.265,-.116],[.052,.016,.008],[.08,.40,.22]);X(CHE,'cube',[-.080,1.265,-.116],[.016,.052,.008],[.08,.40,.22]);face.push(cut(ell(HEA,'coat',[0,1.632,.020],[.0895,.098,.108],.003),[[0,-1,-.25,-1.633]]));body.push(box(PEL,L,[.215,.86,.02],[.10,.20,.19],.02,.003));}
  if(role==='worker'){body.push(box(CHE,'apron',[0,1.14,-.112*fat],[.25,.34,.026],.012,.004,{fold:f}),box(PEL,'apron',[0,.86,-.122*fat],[.28,.26,.024],.011,.004,{fold:f*2}));for(const s of[-1,1])strap(body,CHE,L,[s*.10,1.28],[s*.105,1.40],.013);face.push(cut(ell(HEA,'helmet',[0,1.640,.016],[.098,.100,.116],.002),[[0,-1,0,-1.640]]),ell(HEA,'helmet',[0,1.642,-.012],[.108,.009,.146],.006),cap(HEA,'helmet',[0,1.735,-.055],[0,1.735,.085],.013,.013,.01));X(PEL,'cylinder',[.185,.92,-.04],[.024,.19,.024],[.55,.57,.55]);}
  if(role==='archivist'){body.push(box(PEL,L,[-.225,.90,.03],[.09,.22,.25],.02,.003),cap(CHE,'tie',[0,1.366,-.100],[0,1.350,-.104],.017,.013,.002));strap(body,CHE,'tie',[0,1.345],[0,1.10],.021);strap(body,CHE,L,[.125,1.385],[-.165,1.02],.014);strap(body,CHE,L,[.125,1.385],[-.165,1.02],.014,.3);for(const s of[-1,1]){X(HEA,'cube',[s*.033,1.6035,-.0935],[.040,.005,.005],[.10,.09,.07]);X(HEA,'cube',[s*.033,1.5735,-.0920],[.034,.004,.004],[.10,.09,.07]);X(HEA,'cube',[s*.0535,1.588,-.0880],[.004,.030,.005],[.10,.09,.07]);X(HEA,'cube',[s*.0125,1.588,-.0955],[.004,.028,.004],[.10,.09,.07]);X(HEA,'cube',[s*.070,1.592,-.036],[.004,.005,.10],[.10,.09,.07]);}X(HEA,'cube',[0,1.594,-.0975],[.022,.004,.004],[.10,.09,.07]);}
  if(role==='guard'){body.push(box(CHE,'armor',[0,1.21,-.092*fat],[.29*wide,.33,.075],.03,.004),box(CHE,'armor',[0,1.21,.110*fat],[.29*wide,.33,.055],.025,.004));for(const s of[-1,1]){body.push(cut(ell(bone(s,0),'armor',[s*.212*wide,1.335,.012],[.083,.088,.090],.003),[[0,-1,0,-1.295]]),cap(CHE,L,[s*.10,1.36,-.085],[s*.10,1.36,.095],.020,.020,.004,{}),box(bone(s,3),'armor',[s*.108,.50,-.066],[.092,.115,.036],.016,.003));for(const x of[.045,.115])body.push(box(CHE,L,[s*x,1.10,-.140*fat],[.060,.095,.040],.010,.002));}
   face.push(cut(ell(HEA,'armor',[0,1.628,.018],[.099,.108,.117],.002),[[0,-1,-.32,-1.607]]),cap(HEA,L,[-.078,1.57,-.005],[-.030,1.462,-.052],.006,.006,.002),cap(HEA,L,[.078,1.57,-.005],[.030,1.462,-.052],.006,.006,.002));
   const D=[.13,.14,.13];X(CHE,'cube',[.11,1.23,.165],[.045,.50,.055],D);X(CHE,'cylinder',[.11,1.56,.165],[.020,.34,.020],D);X(CHE,'cube',[.11,.97,.165],[.040,.20,.075],[.35,.22,.12]);X(CHE,'cube',[.11,1.16,.205],[.030,.13,.055],D);}
  if(role==='sailor'){face.push(cut(ell(HEA,'beanie',[0,1.640,.020],[.090,.104,.108],.003,{fold:.002}),[[0,-1,-.12,-1.630]]),cap(HEA,'beanie',[-.066,1.640,-.052],[.066,1.640,-.052],.014,.014,.012));}
  if(role==='trader'){body.push(box(CHE,'pack',[0,1.16,.205],[.33,.43,.19],.05,.004,{fold:f}),cap(CHE,'roll',[-.19,1.42,.205],[.19,1.42,.205],.066,.066,.004,{fold:f*2}),box(CHE,L,[0,1.10,.310],[.22,.18,.05],.02,.003));for(const s of[-1,1])strap(body,CHE,L,[s*.108,1.40],[s*.125,1.12],.017);face.push(ell(HEA,'pack',[0,1.668,.012],[.150,.010,.160],.008),cut(ell(HEA,'pack',[0,1.668,.016],[.088,.090,.104],.004),[[0,-1,0,-1.668]]));}
  // Tenues de la bible, moulées sur ce corps : gilet, armure de chantier, parure royale.
  if(gear==='vest'){for(const[y,ry,k]of[[1.235,.150,.018],[1.065,.150,.016]])body.push(cut(ell(CHE,'hivis',[0,y,.006],[(y>1.2?.178*wide:.150*fat)*slim+k,ry,(y>1.2?.116:.108*fat)*slim+k],.012,{fold:f*2}),[[0,-1,0,-.955]]));for(const y of[1.05,1.17])body.push(cut(cut(ell(CHE,'white',[0,1.15,.006],[(.172*fat)*slim+.020,.24,.118*fat*slim+.022],.002),[[0,1,0,y+.022]]),[[0,-1,0,-y+.022]]));}
  if(gear){const metal=gear==='vest'?0:1;if(metal){for(const s of[-1,1]){const h=s*.205*wide;for(const[y,r,k]of[[1.355,.118,0],[1.318,.108,.022],[1.282,.096,.040]])body.push(cut(ell(bone(s,0),'plate',[h+s*k,y,.010],[r,r*.86,r*1.04],.002),[[0,-1,0,-(y-.030)]]));body.push(ell(bone(s,1),'plate',[side(REST.elb,s)[0],side(REST.elb,s)[1],side(REST.elb,s)[2]+.012],[.066,.070,.066],.004),box(bone(s,3),'plate',[s*.108,.50,-.066],[.100,.130,.040],.018,.003),box(bone(s,3),'plate',[s*.112,.30,-.050],[.092,.200,.034],.016,.003));}
    body.push(box(CHE,'plate',[0,1.235,-.098*fat],[.31*wide,.25,.070],.034,.004),box(CHE,'plate',[0,1.075,-.108*fat],[.25*wide,.085,.050],.018,.003),box(CHE,'pack',[0,1.17,.205],[.34,.42,.17],.045,.004,{fold:f}),box(CHE,'pack',[0,1.06,.300],[.24,.17,.06],.022,.003));for(const s of[-1,1])strap(body,CHE,L,[s*.115,1.40],[s*.125,1.12],.017);}
   if(gear==='king'){body.push(box(PEL,'tabard',[0,.80,-.150*fat],[.27,.40,.022],.009,.004,{fold:f*3}));face.push(cut(cut(ell(HEA,'brass',[0,1.665,.016],[.110,.110,.128],.001),[[0,1,0,1.690]]),[[0,-1,0,-1.655]]));for(let k=0;k<8;k++){const a=k*Math.PI/4,x=sin(a)*.106,z=.016+cos(a)*.124;face.push(cap(HEA,k%2?'brass':'bottle',[x,1.685,z],[x*1.10,k%2?1.735:1.790,.016+(z-.016)*1.10],.013,k%2?.004:.006,.002));}}}
  return{meshes:[{shapes:body,cell:.0135},{shapes:face,cell:.0046},{shapes:hands,cell:.0062}],extras,zones:ZONES,near:linked,bones:13};
 }
 /* phase, marche 0/1, frappe 0..1, assise, respiration. */
 function humanPose(o,H=REST){const w=o.walk||0,p=o.phase||0,sw=sin(p)*w,out=[],hit=o.strike||0,sit=!!o.sit,br=o.breathe||0;
  const pel=move(0,sit?-.42:abs(cos(p))*.022*w-.012*w,0),R=(b,j,a)=>mul(b,rx(j,a));out[0]=mul(pel,ry([0,0,0],sit?0:sw*.10));out[1]=mul(mul(out[0],ry([0,0,0],-sw*.20)),rx([0,.98,0],-.03-.05*w-(o.hunch||0)-hit*.12));out[1]=mul(out[1],move(0,br,0));out[2]=mul(mul(out[1],ry([0,0,0],sw*.10+(o.look||0))),rx(H.neck,.03+.04*w+(o.hunch||0)*.9));
  for(const s of[-1,1]){const lift=max(0,-s*cos(p))*w,arm=s*sw*.52;
   out[bone(s,0)]=mul(R(out[1],side(H.sho,s),sit?.42:arm+.04+hit*1.25+(o.reach||0)*.5),rz(side(H.sho,s),s*(sit?-.02:-.05)));out[bone(s,1)]=R(out[bone(s,0)],side(H.elb,s),sit?.75:.20+.38*w+hit*.35+(o.reach||0)*.8);
   out[bone(s,2)]=R(out[0],side(H.hip,s),sit?1.50:-s*sw*.55+.06*w);out[bone(s,3)]=R(out[bone(s,2)],side(H.knee,s),sit?-1.50:-.05-.95*lift-.12*w);out[bone(s,4)]=R(out[bone(s,3)],side(H.ankle,s),sit?0:.05+.45*lift+min(0,-s*sw)*.35);}
  return out;}

 /* ---------- Griffemort : bipède voûté, cornes, queue ---------- */
 const TITAN={hip:[.26,1.18,.10],knee:[.34,.74,-.16],ankle:[.34,.30,.16],neck:[0,1.98,-.34],sho:[.46,1.86,-.14],elb:[.66,1.38,-.10],wri:[.62,1.00,-.42]};
 function titan(){const J=TITAN,A=[],F=[],extras=[],S='skin',D='dark',f=.006;A.push(ell(0,S,[0,1.24,.12],[.31,.26,.27],.08,{fold:f}),ell(1,S,[0,1.52,0],[.33,.34,.27],.12,{fold:f}),ell(1,S,[0,1.80,-.12],[.45,.27,.30],.10,{fold:f}),ell(1,'belly',[0,1.52,-.14],[.22,.34,.17],.05),cap(1,S,[0,1.90,-.16],[0,2.10,-.46],.20,.15,.08,{fold:f}));
  for(let i=0;i<7;i++){const t=i/6,y=1.32+t*.82,z=.34-Math.sin(t*2.2)*.16-t*.36;A.push(cap(i<2?0:1,'claw',[0,y,z],[0,y+.10,z+.13],.045,.008,.03));}
  let p=[0,1.18,.26];for(let i=0;i<6;i++){const n=[0,1.05-i*.13,.52+i*.24];A.push(cap(13,S,p,n,.19-i*.028,.165-i*.028,.05,{fold:f}));p=n;}
  for(const s of[-1,1]){const h=side(J.hip,s),k=side(J.knee,s),a=side(J.ankle,s),o=side(J.sho,s),e=side(J.elb,s),w=side(J.wri,s);A.push(ell(bone(s,2),S,[h[0]*1.05,1.02,.0],[.17,.29,.22],.08,{fold:f}),cap(bone(s,2),S,h,k,.18,.105,.08),cap(bone(s,3),S,k,a,.105,.065,.05,{fold:f}),cap(bone(s,4),S,a,[a[0],.07,-.02],.068,.075,.03),ell(bone(s,4),D,[a[0],.06,-.10],[.11,.06,.16],.03));
   for(let c=-1;c<2;c++)A.push(cap(bone(s,4),'claw',[a[0]+c*.065,.06,-.21],[a[0]+c*.085,.015,-.38],.032,.006,.01));
   A.push(ell(bone(s,0),S,o,[.17,.17,.17],.08,{fold:f}),cap(bone(s,0),S,o,e,.125,.085,.05,{fold:f}),cap(bone(s,1),S,e,w,.095,.065,.04,{fold:f}),ell(bone(s,1),D,[w[0],w[1]-.05,w[2]-.05],[.075,.09,.085],.03));
   for(let c=-1;c<3;c++){const b=[w[0]+c*.042-.02*s,w[1]-.10,w[2]-.08],m=[b[0]*1.02,b[1]-.17,b[2]-.10];A.push(cap(bone(s,1),'claw',b,m,.026,.019,.008),cap(bone(s,1),'claw',m,[m[0],m[1]-.18,m[2]+.01],.019,.004,.004));}
   F.push(cap(2,'claw',[s*.12,2.28,-.50],[s*.27,2.40,-.36],.052,.040,.02),cap(2,'claw',[s*.27,2.40,-.36],[s*.33,2.62,-.40],.040,.024,.02),cap(2,'claw',[s*.33,2.62,-.40],[s*.29,2.78,-.52],.024,.005,.01),cap(2,S,[s*.05,2.245,-.74],[s*.135,2.27,-.60],.030,.030,.03),hole(ell(2,S,[s*.105,2.205,-.70],[.035,.022,.03],.01)),hole(ell(2,'nose',[s*.035,2.14,-.935],[.014,.012,.02],.006)));extras.push({bone:2,mesh:'sphere',pos:[s*.10,2.205,-.675],scale:[.05,.05,.05],color:'eye',emissive:.25});
   for(let c=0;c<4;c++)F.push(cap(2,'claw',[s*(.075-c*.008),2.075,-.70-c*.055],[s*(.075-c*.008),2.015,-.70-c*.055],.013,.003,.003));}
  /* Masses lisibles : pectoraux, dorsaux, plastron en lames, plaques d'épaule et de cuisse, ergots. */
  for(let i=0;i<6;i++)A.push(ell(i<1?0:1,'belly',[0,1.24+i*.115,-.165-sin(i*.62)*.055],[.215-abs(i-3)*.018,.048,.11],.008));
  for(const s of[-1,1]){const o=side(J.sho,s),e=side(J.elb,s),w=side(J.wri,s),h=side(J.hip,s),k=side(J.knee,s),a=side(J.ankle,s);
   A.push(ell(1,S,[s*.19,1.83,-.34],[.19,.13,.10],.018,{fold:f}),ell(1,S,[s*.30,1.58,.06],[.13,.30,.19],.025,{fold:f}),cap(1,S,[s*.10,2.06,-.42],[s*.30,1.94,-.16],.060,.075,.02));
   for(let i=0;i<3;i++)A.push(ell(bone(s,0),D,[o[0]+s*(.05+i*.030),o[1]+.09-i*.105,o[2]+.01],[.150-i*.018,.075,.165-i*.02],.008,{fold:f}),ell(bone(s,2),D,[h[0]+s*(.095+i*.010),1.12-i*.13,.0-i*.035],[.105,.090,.165-i*.02],.008,{fold:f}));
   A.push(ell(bone(s,0),S,[(o[0]+e[0])/2,(o[1]+e[1])/2,-.17],[.085,.17,.075],.02,{fold:f}),ell(bone(s,3),S,[a[0],(k[1]+a[1])/2+.06,.06],[.085,.17,.09],.02,{fold:f}),ell(bone(s,3),D,[k[0],k[1]+.02,k[2]-.085],[.080,.10,.055],.008));
   for(let i=0;i<4;i++){const u=.12+i*.22,p=e.map((v,j)=>v+(w[j]-v)*u);A.push(cap(bone(s,1),'claw',[p[0]+s*.05,p[1]+.02,p[2]+.05],[p[0]+s*.13,p[1]+.07,p[2]+.15-i*.015],.030,.005,.01));}
   F.push(cap(2,D,[s*.055,2.275,-.70],[s*.15,2.30,-.50],.036,.045,.010,{fold:.003}),ell(2,S,[s*.115,2.09,-.56],[.050,.075,.11],.015,{fold:.003}));}
  F.push(ell(2,S,[0,2.20,-.52],[.17,.16,.19],.06,{fold:.004}),cap(2,S,[0,2.17,-.62],[0,2.11,-.88],.115,.070,.06,{fold:.003}),cap(2,'belly',[0,2.02,-.56],[0,1.985,-.82],.085,.055,.012),hole(cap(2,'nose',[0,2.045,-.92],[0,2.06,-.62],.018,.02,.01)));
  return{meshes:[{shapes:A,cell:.024},{shapes:F,cell:.0135}],extras,zones:[...ZONES,'tail'],near:(a,b)=>linked(a,b)||min(a,b)===0&&max(a,b)===13,bones:14};}
 function titanPose(o){const b=humanPose({...o,phase:(o.phase||0)*.8},TITAN);b[13]=mul(b[0],ry([0,1.18,.26],sin((o.phase||0)*.5)*.22));return b;}

 /* ---------- Bêtes ---------- */
 const BEASTS={
  boar:{y:.80,L:.48,R:.36,B:.31,head:[.74,-.92],hr:.20,sn:[.30,.095],nr:.26,x:.20,lr:.082,tail:.26,ears:1,tusks:1,hump:.09,fur:.005},
  dog:{y:.60,L:.32,R:.165,B:.125,head:[.80,-.50],hr:.100,sn:[.15,.048],nr:.095,x:.095,lr:.046,tail:.36,ears:1,fur:.004},
  hound:{y:.84,L:.46,R:.26,B:.19,head:[1.04,-.80],hr:.155,sn:[.20,.080],nr:.16,x:.17,lr:.076,tail:.45,ears:1,fur:.006},
  yao:{y:1.05,L:.60,R:.45,B:.42,head:[1.30,-1.06],hr:.25,sn:[.24,.110],nr:.30,x:.28,lr:.135,tail:.14,ears:1,hump:.12,fur:.006},
  stag:{y:1.04,L:.50,R:.25,B:.21,head:[1.56,-.84],hr:.115,sn:[.20,.062],nr:.105,x:.135,lr:.052,tail:.16,ears:1,antlers:1,fur:.004},
  rat:{y:.42,L:.40,R:.24,B:.27,head:[.42,-.74],hr:.165,sn:[.16,.072],nr:.18,x:.20,lr:.066,tail:.42,teeth:1,fur:.006,thin:1},
  gecko:{y:.54,L:.40,R:.21,B:.19,head:[.66,-.80],hr:.155,sn:[.17,.095],nr:.14,x:.19,lr:.060,tail:.95,sprawl:.13,crest:1,fur:.004,thick:1},
  tarente:{y:.42,L:.42,R:.25,B:.20,head:[.44,-.76],hr:.185,sn:[.14,.130],nr:.18,x:.24,lr:.056,tail:1.0,sprawl:.26,fur:.006,thick:1,eyes:1,warts:1}
 };
 const joints=q=>[-1,1].flatMap(s=>[-1,1].map(e=>{const z=e*q.L*.86,sp=q.sprawl||0,h=q.y-(e<0?q.R:q.B)*.30;return{s,e,hip:[s*q.x,h,z],knee:[s*(q.x+sp),h*.50,z+(e<0?.05:-.07)*q.y],foot:[s*(q.x+sp*1.25),.035,z+(e<0?-.01:.045)*q.y]};}));
 function beast(kind,q=BEASTS[kind]){const A=[],F=[],extras=[],S='skin',U='belly',D='dark',[hy,hz]=q.head,f=q.fur;
  A.push(ell(0,S,[0,q.y,-q.L*.62],[q.R*.88,q.R,q.L*.72],.08,{fold:f}),ell(0,S,[0,q.y-.01,q.L*.62],[q.B*.95,q.B,q.L*.66],.12,{fold:f}),ell(0,S,[0,q.y-.03,0],[q.B*.92,q.B*.92,q.L*.75],.12,{fold:f}),ell(0,U,[0,q.y-q.B*.40,0],[q.B*.70,q.B*.66,q.L*.95],.04));
  if(q.hump)A.push(ell(0,D,[0,q.y+q.R*.72,-q.L*.62],[q.R*.40,q.hump+q.R*.30,q.L*.70],.07,{fold:f*1.6}));
  if(q.crest)for(let i=0;i<7;i++)A.push(cap(0,D,[0,q.y+q.B*.8,-q.L+i*q.L*.33],[0,q.y+q.B*1.35,-q.L+.05+i*q.L*.33],.030,.006,.02));
  if(q.warts)for(let i=0;i<22;i++){const a=i*2.4,z=-q.L*.95+(i/21)*q.L*2;A.push(ell(0,D,[sin(a)*q.B*.78,q.y+q.B*(.42+.42*abs(cos(a))),z],[.030,.026,.030],.02));}
  A.push(cap(0,S,[0,q.y+q.R*.20,-q.L*.95],[0,hy,hz+q.hr*.5],q.R*.72,q.nr,.08,{fold:f}));
  for(let i=0;i<4;i++){const l=q.tail/4,z=q.L+q.B*.35+i*l,r=(q.thick?q.B*.62:q.B*.20)*(1-i*.23),y=q.y+(q.thick?-.05-i*.055:q.thin?-.06-i*.05:.04-i*.03);A.push(cap(2,q.thin?U:S,[0,y,z-.04],[0,y-(q.thick?.055:.035),z+l],r,r*.72,q.thick?.07:.03,{fold:f}));}
  joints(q).forEach((j,i)=>{const u=3+i*2,m=j.hip.map((v,n)=>v+(j.knee[n]-v)*.35);A.push(ell(u,S,m,[q.lr*1.55,q.lr*2.4,q.lr*2.0],.07,{fold:f}),cap(u,S,j.hip,j.knee,q.lr*1.35,q.lr*.80,.05),cap(u+1,S,j.knee,j.foot,q.lr*.80,q.lr*.58,.03),ell(u+1,D,[j.foot[0],.040,j.foot[2]-q.lr*.55],[q.lr*.90,.042,q.lr*1.25],.02));if(q.hoof||q.antlers)A.push(cap(u+1,'nose',[j.foot[0],.075,j.foot[2]-q.lr*.35],[j.foot[0],.022,j.foot[2]-q.lr*.75],q.lr*.92,q.lr*1.15,.008));else for(let c=-1;c<2;c++)A.push(cap(u+1,'claw',[j.foot[0]+c*q.lr*.5,.034,j.foot[2]-q.lr*1.45],[j.foot[0]+c*q.lr*.6,.012,j.foot[2]-q.lr*2.15],q.lr*.22,.004,.004));});
  // Tête : crâne, museau, mâchoire, gueule, yeux
  const r=q.hr,z0=hz-r*.55,z1=hz-r*.6-q.sn[0];F.push(ell(1,S,[0,hy,hz],[r*.88,r*.90,r],.05,{fold:f*.6}),cap(1,S,[0,hy-r*.18,z0],[0,hy-r*.34,z1],r*.62,q.sn[1],.05,{fold:f*.5}),cap(1,U,[0,hy-r*.52,z0+r*.25],[0,hy-r*.62,z1+.03],r*.40,q.sn[1]*.72,.012),ell(1,'nose',[0,hy-r*.22,z1-q.sn[1]*.82],[q.sn[1]*.58,q.sn[1]*.42,q.sn[1]*.38],.012),hole(cap(1,'nose',[0,hy-r*.50,z1-q.sn[1]],[0,hy-r*.46,z0-r*.1],r*.045,r*.05,.01)),cap(1,S,[-r*.5,hy+r*.38,hz-r*.62],[r*.5,hy+r*.38,hz-r*.62],r*.17,r*.17,.03));
  for(const s of[-1,1]){const ex=s*r*(q.eyes?.72:.52),ey=hy+r*(q.eyes?.42:.18),ez=hz-r*(q.eyes?.62:.80),er=r*(q.eyes?.26:.125);F.push(hole(ell(1,S,[ex*1.05,ey,ez-er*.5],[er*1.35,er,er*1.2],.012)));extras.push({bone:1,mesh:'sphere',pos:[ex,ey,ez],scale:[er*2,er*2,er*2],color:'eye',emissive:.12},{bone:1,mesh:'sphere',pos:[ex+s*er*.42,ey,ez-er*.72],scale:[er*.7,er*1.1,er*.7],color:[.03,.03,.02],emissive:0});
   F.push(hole(ell(1,'nose',[s*q.sn[1]*.34,hy-r*.22,z1-q.sn[1]*1.2],[q.sn[1]*.13,q.sn[1]*.13,q.sn[1]*.2],.006)));
   if(q.ears){const b=[s*r*.55,hy+r*.62,hz+r*.12],t=[s*r*.95,hy+r*1.42,hz+r*.22];F.push(cap(1,S,b,t,r*.30,r*.07,.03),hole(cap(1,U,[b[0]+s*.01,b[1]+r*.12,b[2]-r*.22],[t[0],t[1]-r*.15,t[2]-r*.12],r*.13,r*.03,.012)));}
   if(q.tusks)F.push(cap(1,'claw',[s*r*.42,hy-r*.52,z1+.07],[s*r*.66,hy-r*.30,z1-.03],.022,.016,.008),cap(1,'claw',[s*r*.66,hy-r*.30,z1-.03],[s*r*.62,hy+r*.12,z1-.05],.016,.004,.006));
   if(q.teeth)F.push(cap(1,'claw',[s*.018,hy-r*.45,z1-q.sn[1]*.85],[s*.016,hy-r*.95,z1-q.sn[1]*.95],.015,.010,.004));
   if(q.antlers){let p=[s*r*.35,hy+r*.75,hz];for(const[n,rr]of[[[s*.20,hy+.30,hz+.10],.020],[[s*.32,hy+.52,hz+.02],.015],[[s*.30,hy+.74,hz-.10],.010]]){F.push(cap(1,'claw',p,n,rr+.004,rr,.01),cap(1,'claw',n,[n[0]+s*.06,n[1]+.13,n[2]-.13],rr*.9,.005,.01));p=n;}}}
  return{meshes:[{shapes:A,cell:kind==='dog'?.013:kind==='yao'?.024:.018},{shapes:F,cell:max(.007,r*.062)}],extras,zones:['body','head',q.thick?'tail':'body',...joints(q).flatMap(j=>{const n=(j.e<0?'fore_':'back_')+(j.s<0?'l':'r');return[n,n];})],near:(a,b)=>min(a,b)===0||abs(a-b)===1&&max(a,b)>3&&max(a,b)%2===0,bones:11,q};
 }
 function beastPose(rig,o){const q=rig.q,w=o.walk||0,p=o.phase||0,out=[mul(move(0,abs(sin(p))*.03*w+(o.breathe||0),0),rx([0,q.y,0],sin(p*2)*.02*w))];
  out[1]=mul(mul(out[0],ry([0,q.y,-q.L],sin(p*.5)*.06+(o.look||0))),rx([0,q.head[0]*.8,-q.L],sin(p*2+1)*.05*w+(o.strike||0)*.35));out[2]=mul(out[0],ry([0,q.y,q.L],sin(p*(w?1:.35))*(q.thick?.22:.30)));
  joints(q).forEach((j,i)=>{const a=p+(j.s*j.e>0?0:Math.PI),up=max(0,cos(a))*w;out[3+i*2]=mul(q.sprawl?mul(out[0],ry(j.hip,-j.s*sin(a)*.42*w)):out[0],rx(j.hip,q.sprawl?0:sin(a)*.48*w));out[4+i*2]=mul(out[3+i*2],q.sprawl?rz(j.knee,j.s*up*.35):rx(j.knee,(j.e<0?-1:1)*up*.75));});return out;}

 /* Arthropodes : segments, pattes articulées, pinces, queue. */
 const BUGS={
  ant:{s:[[.62,.44,.30,.25,.36],[.02,.42,.17,.15,.22],[-.52,.45,.25,.20,.24]],n:3,x:.14,w:.62,ly:.42,lr:.034,lz:.20,ant:1,jaw:1},
  roach:{s:[[.20,.20,.27,.115,.40],[-.28,.21,.20,.10,.15],[-.46,.20,.12,.08,.10]],n:3,x:.17,w:.50,ly:.17,lr:.022,lz:.22,ant:1,plates:1},
  scorpion:{s:[[.16,.46,.33,.20,.42],[-.34,.46,.29,.19,.28]],n:4,x:.24,w:.82,ly:.42,lr:.042,lz:.22,claws:1,sting:1,plates:1},
  crab:{s:[[.02,.56,.74,.30,.56],[-.42,.50,.42,.20,.24]],n:4,x:.50,w:1.12,ly:.44,lr:.062,lz:.25,claws:1.35,stalks:1,bumps:1}
 };
 const legs=q=>[-1,1].flatMap(s=>Array.from({length:q.n},(_,i)=>{const u=i-(q.n-1)/2,z=u*q.lz;return{s,i,hip:[s*q.x,q.ly,z],knee:[s*(q.x+(q.w-q.x)*.52),q.ly*1.45+.05,z+u*q.lz*.55],foot:[s*q.w,.012,z+u*q.lz*1.15]};}));
 function bug(kind){const q=BUGS[kind],A=[],extras=[],S='skin',D='dark',h=q.s.at(-1),n=q.s.length;q.s.forEach((p,i)=>A.push(ell(i===n-1?1:0,i%2?D:S,[0,p[1],p[0]],p.slice(2),.035)));
  if(q.plates)for(let i=0;i<5;i++){const p=q.s[0],z=p[0]-p[4]*.72+i*p[4]*.36,e=Math.sqrt(max(.1,1-((z-p[0])/p[4])**2));A.push(ell(0,i%2?S:D,[0,p[1]+.012,z],[p[2]*e*1.05,p[3]*e*1.07,p[4]*.20],.008));}
  if(q.bumps)for(let i=0;i<26;i++){const a=i*2.399,r=Math.sqrt(i/26);A.push(ell(0,D,[cos(a)*r*.60,.56+.29*Math.sqrt(1-r*r*.86),.02+sin(a)*r*.44],[.042,.035,.042],.025));}
  legs(q).forEach((l,i)=>{const b=2+i*2;A.push(ell(b,D,l.hip,[q.lr*1.7,q.lr*1.6,q.lr*1.7],.03),cap(b,S,l.hip,l.knee,q.lr*1.25,q.lr*.85,.02),cap(b+1,D,l.knee,l.foot,q.lr*.92,q.lr*.22,.012));});
  const c0=2+q.n*4;
  if(q.claws)for(const s of[-1,1]){const k=q.claws,b=c0+(s>0?1:0),y=q.s[0][1],a=[s*q.s[1][2]*.8,y,h[0]-h[4]*.3],e=[s*(q.s[1][2]+.30*k),y+.06,h[0]-.22*k],w=[s*(q.s[1][2]+.16*k),y,h[0]-.50*k];A.push(cap(b,S,a,e,.062*k,.052*k,.03),cap(b,S,e,w,.058*k,.07*k,.03),ell(b,D,[w[0],w[1],w[2]-.10*k],[.115*k,.092*k,.165*k],.03),cap(b,'claw',[w[0]+s*.055*k,w[1],w[2]-.22*k],[w[0]-s*.01*k,w[1],w[2]-.44*k],.045*k,.008,.02),cap(b,'claw',[w[0]-s*.060*k,w[1],w[2]-.20*k],[w[0]-s*.03*k,w[1],w[2]-.38*k],.034*k,.008,.02));}
  if(q.sting){let p=[0,.50,.52];const b=c0+2;[[.72,.62],[.90,.84],[.98,1.10],[.90,1.36],[.70,1.52]].forEach(([z,y],i)=>{const m=[0,y,z];A.push(cap(b,i%2?S:D,p,m,.105-i*.012,.092-i*.012,.022));p=m;});A.push(ell(b,D,[0,1.52,.62],[.085,.080,.10],.02),cap(b,'claw',[0,1.50,.54],[0,1.32,.40],.036,.004,.012));}
  if(q.jaw)for(const s of[-1,1])A.push(cap(1,'claw',[s*.11,h[1]-.06,h[0]-h[4]*.75],[s*.03,h[1]-.09,h[0]-h[4]-.15],.030,.007,.012));
  if(q.ant)for(const s of[-1,1]){const a=[s*h[2]*.4,h[1]+h[3]*.6,h[0]-h[4]*.6],m=[s*(h[2]*.4+.10),h[1]+h[3]+.16,h[0]-h[4]-.10];A.push(cap(1,D,a,m,.016,.013,.008),cap(1,D,m,[m[0]+s*.08,m[1]+.02,m[2]-.26],.013,.008,.006));}
  for(const s of[-1,1]){const r=h[2]*(q.stalks?.16:.26),p=q.stalks?[s*.17,h[1]+.36,h[0]-.18]:[s*h[2]*.62,h[1]+h[3]*.42,h[0]-h[4]*.62];if(q.stalks)A.push(cap(1,S,[s*.13,h[1]+.12,h[0]-.12],p,.035,.030,.02));extras.push({bone:1,mesh:'sphere',pos:p,scale:[r*2,r*2,r*2.2],color:'eye',emissive:.1});}
  const zones=['body','head',...legs(q).flatMap(l=>[l.s<0?'leg_l':'leg_r',l.s<0?'leg_l':'leg_r'])];if(q.claws||q.sting)zones.push('claw_l','claw_r','tail');
  return{meshes:[{shapes:A,cell:kind==='roach'?.0115:kind==='crab'?.024:.0175}],extras,zones,near:(a,b)=>min(a,b)===0||abs(a-b)===1&&min(a,b)>=2&&min(a,b)%2===0,bones:zones.length,q};
 }
 function bugPose(rig,o){const q=rig.q,w=o.walk||0,p=o.phase||0,out=[move(0,(o.breathe||0)+abs(sin(p*2))*.012*w,0)],c0=2+q.n*4;out[1]=mul(out[0],ry([0,q.ly,-.2],sin(p*.6)*.08));
  legs(q).forEach((l,i)=>{const a=p+((l.i+(l.s>0?1:0))%2?Math.PI:0),up=max(0,cos(a))*w;out[2+i*2]=mul(mul(out[0],ry(l.hip,l.s*sin(a)*.30*w)),rz(l.hip,l.s*up*.20));out[3+i*2]=mul(out[2+i*2],rz(l.knee,l.s*up*.18));});
  if(rig.bones>c0){for(const s of[-1,1])out[c0+(s>0?1:0)]=mul(out[0],ry([s*.2,q.ly,-.3],s*(sin(p*.4+s)*.08-(o.strike||0)*.35)));out[c0+2]=mul(out[0],rx([0,.5,.5],sin(p*.5)*.05-(o.strike||0)*.55));}return out;}

 /* Assemblage quelconque : chaque pièce d'origine devient un os et une forme fondue. */
 function auto(parts,origin,yaw){const c=cos(yaw),q=sin(yaw),shapes=[],bones=[],extras=[],size=[];parts.forEach((d,i)=>{const s=d.scale,x=d.pos[0]-origin[0],z=d.pos[2]-origin[2],p=[c*x-q*z,d.pos[1]-origin[1],q*x+c*z],turn=(d.rotY||0)-yaw,m=min(...s);if((d.emissive||0)>.05||(d.alpha??1)<1||m<.05||!['sphere','cube','cylinder','cone'].includes(d.mesh)){extras.push(i);return;}
   const b=bones.length,r=s.map(v=>v/2),k=min(.09,m*.35);bones.push({i,p,turn,s:s.slice()});size.push(max(...s));const flat=r[2]/r[0],y=r[1];let g=d.mesh==='sphere'?ell(b,i,[0,0,0],r,k):d.mesh==='cube'?box(b,i,[0,0,0],s,m*.30,k):cap(b,i,[0,-max(.001,y-r[0]*.5),0],[0,max(.001,y-r[0]*.5),0],r[0]*(d.mesh==='cone'?.85:.95),r[0]*(d.mesh==='cone'?.12:.80),k,{flat});
   const ct=cos(turn),st=sin(turn),at=g.at,e=hypot(r[0],r[2])*1.05;g={...g,fold:m*.012,box:[[p[0]-e,p[1]-y*1.05,p[2]-e],[p[0]+e,p[1]+y*1.05,p[2]+e]],at:(X,Y,Z)=>{X-=p[0];Z-=p[2];return at(ct*X-st*Z,Y-p[1],st*X+ct*Z);}};shapes.push(g);});
  const lo=[0,1,2].map(i=>min(...shapes.map(s=>s.box[0][i]))),hi=[0,1,2].map(i=>max(...shapes.map(s=>s.box[1][i])));return{meshes:shapes.length?[{shapes,cell:max(.012,max(...hi.map((v,i)=>v-lo[i]))/82)}]:[],extras:[],loose:extras,links:bones,auto:true,near:()=>true,bones:bones.length};}
 function autoPose(rig,parts,cam){return rig.links.map(b=>{const d=parts[b.i],s=d.scale,c=cos(d.rotY||0),q=sin(d.rotY||0),R=[c,0,q,0,0,1,0,0,-q,0,c,0],k=[s[0]/b.s[0],0,0,0,0,s[1]/b.s[1],0,0,0,0,s[2]/b.s[2],0],ct=cos(b.turn),st=sin(b.turn),m=mul(mul(R,k),[ct,0,-st,0,0,1,0,0,st,0,ct,0]),t=apply(m,b.p);for(let i=0;i<3;i++)m[i*4+3]=d.pos[i]-cam[i]-t[i];return m;});}
 const AUTHORED={sanglier:'boar',boar:'boar',dog:'dog',mutantHound:'hound',nightstalker:'hound',dustStalker:'hound',ledgerHound:'hound',yaoGuai:'yao',radstag:'stag',molerat:'rat',moleRat:'rat',gecko:'gecko',fireGecko:'gecko',emberGecko:'gecko',calanqueCrawler:'gecko',tarente:'tarente',giantAnt:'ant',radroach:'roach',radscorpion:'scorpion',scorpion:'scorpion',crab:'crab',mirelurk:'crab',deathclaw:'titan'};
 const MACHINE=/bot|robot|protectron|sentry|securitron|gutsy|drone|crane|grue|turret|sentinel|assaultron|brain|welder|bailiff|concorde|signal/i;
 function build(kind,variant,gear){return kind==='titan'?titan():BEASTS[kind]?beast(kind):BUGS[kind]?bug(kind):human(kind,variant,gear);}
 function pose(rig,kind,o){return rig.pose?rig.pose(o):kind==='titan'?titanPose(o):BEASTS[kind]?beastPose(rig,o):BUGS[kind]?bugPose(rig,o):humanPose(o);}
 const rigOf=j=>j.kind==='auto'?auto(j.pieces,j.pos,j.yaw):j.plan?S.species.build(j.plan,j.look):build(j.kind,j.variant,j.gear);
 const S={rigOf,ell,cap,box,cut,hole,strap,move,rx,ry,rz,beast,beastPose,joints,humanPose,ZONES,mesh,drain,build,pose,auto,autoPose,mul,root,apply,AUTHORED,MACHINE,BEASTS,BUGS,ROLES:['resident','medic','worker','archivist','guard','sailor','trader','ghoul','mutant']};
 return S;
};
const MistralSculpt=v061SculptFactory();
MistralSculpt.species=(typeof v063SculptSpecies==='function'?v063SculptSpecies:require('./23d_sculpt_species.js'))(MistralSculpt);
if(typeof module!=='undefined'&&module.exports)module.exports=MistralSculpt;

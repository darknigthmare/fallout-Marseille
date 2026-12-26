/* Chantiers de La Ciotat : grues et coque modelées à la place des barres et des blocs.
   Les pièces d'origine restent le secours ; positions, obstacles et passages inchangés. */
const V090=(()=>{
 const near=(a,b)=>Math.abs(a-b)<.01,item=(asset,x,y,z,o={})=>({asset,pos:[x,y,z],rotY:o.rotY||0,scale:o.scale||[1,1,1]});
 /* Grue : fût carré, bras de 23 ou 27 m, câble. */
 function crane(x,z,h,arm){const top=h-2,n=Math.max(1,Math.round((top-.6)/4)),k=(top-.6)/n/4,s=arm/23,hook=h-(arm>25?14:9),hx=x+19.5*s,out=[item('y_socle',x,0,z),item('y_fleche',x,top,z,{scale:[s,1,1]}),item('y_moufle',hx,hook,z),item('y_cable',hx,hook+1.05,z,{scale:[1,top+.65-hook-1.05,1]})];
  for(let i=0;i<n;i++)out.push(item('y_mat',x,.6+i*4*k,z,{scale:[1,k,1]}));return out;}
 /* Coque de 74 m sur tins, étrave vers +z. */
 function hull(x,z){const R={rotY:Math.PI},out=[item('y_poupe',x,0,z-24,R),item('y_proue',x,0,z+24,R),item('y_chateau',x,16,z-11,R)];
  [-18,-6,6,18].forEach(k=>out.push(item(k===6?'y_membrures':'y_tranche',x,0,z+k,R)));for(const e of[-1,1])for(const k of[3,9])out.push(item('y_echafaud',x+e*10.45,0,z+k,{rotY:e<0?Math.PI:0}));return out;}
 /* Retrouve les pièces par leur forme : le décor garde un seul auteur, le cœur du jeu. */
 function find(D){const sets=[];D.forEach((d,i)=>{const s=d.scale,j=D[i+1],c=D[i+2],q=j?.scale;
  if(q&&near(s[0],s[2])&&s[0]>1.4&&s[0]<1.9&&s[1]>20&&(near(q[0],23)||near(q[0],27))&&near(j.pos[1],s[1]-1)&&near(j.pos[2],d.pos[2])&&c&&near(c.pos[2],d.pos[2])){const more=D[i+3],block=more&&near(more.scale[0],2.4)&&near(more.pos[0],c.pos[0])&&near(more.pos[2],c.pos[2]);sets.push([D.slice(i,i+(block?4:3)),crane(d.pos[0],d.pos[2],s[1],q[0])]);}
  if(d.mesh==='wedge'&&near(s[0],78)&&near(s[1],18))sets.push([D.slice(i,i+4),hull(d.pos[0],d.pos[2])]);});return sets;}
 function dress(w){if(w&&(w.id==='laciotat'||w.id==='drydock'))for(const[parts,list]of find(w.staticDraws)){const tag={list,keep:false,frame:-1,ok:false};for(const d of parts)d.v080=tag;}return w;}
 return{crane,hull,find,dress};
})();
{const base=buildWorld;buildWorld=function(){return V090.dress(base(...arguments));};}
if(typeof module!=='undefined')module.exports={V090};

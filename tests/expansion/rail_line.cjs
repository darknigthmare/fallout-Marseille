'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../../src/v050/41_rail_line.js');
const ready=()=>[1,0,2].reduce(M.work,M.fresh()),ran=f=>M.arrive(M.meet(ready(),f),'quai_zero');
test('travaux : l’autorail en dernier, chacun une seule fois',()=>{
 let s=M.fresh();assert.equal(M.work(s,2),s);s=M.work(s,1);assert.equal(M.work(s,1),s);assert.equal(M.work(s,2),s);assert.equal(M.ready(s),false);assert.ok(M.ready(ready()));assert.equal(M.meet(s,'arret'),s);
});
test('premier trajet : la rencontre précède l’arrivée, et ne se rejoue pas',()=>{
 let s=ready();assert.equal(M.arrive(s,'quai_zero'),s);assert.equal(M.meet(s,'toString'),s);s=M.meet(s,'arret');assert.equal(M.meet(s,'passe'),s);s=M.arrive(s,'quai_zero');assert.equal(s.at,'quai_zero');assert.equal(M.arrive(s,'quai_zero'),s);assert.equal(M.arrive(s,'vault'),s);assert.equal(M.arrive(s,'aubagnegare').at,'aubagnegare');
});
test('règlement : deux choix libres, le troisième après deux écoutes, définitif',()=>{
 let s=ran('passe');assert.equal(M.settle(ready(),0).law,null);assert.equal(M.settle(s,2),s);s=M.settle(M.hear(M.hear(s,0),1),2);assert.equal(s.law,2);assert.equal(M.settle(s,0),s);assert.equal(M.settle(ran('arret'),1).law,1);
});
test('sauvegarde : aller-retour fidèle, données abîmées ramenées à un état valide',()=>{
 for(const s of[M.fresh(),M.work(M.fresh(),0),ready(),ran('arret'),M.settle(ran('passe'),0)])assert.deepEqual(M.migrate(JSON.parse(JSON.stringify(s))),s);
 for(const bad of[null,7,'x',[],{works:'012'},{works:[0,1,2],run:true},{works:[0],fate:'arret',run:true,law:1},{works:[0,1,2],fate:'arret',run:true,at:'vault',law:2,heard:[0]},{works:[0,1,2],fate:'constructor'}]){const m=M.migrate(bad);assert.ok(m.law===null);assert.ok(M.ENDS.includes(m.at));assert.deepEqual(M.migrate(m),m);}
});
test('service : arrive, s’arrête, attend selon le règlement, repart et revient sans saut',()=>{
 for(const l of M.LAWS){let last=null,stops=0,was=false,gone=0;for(let t=0;t<400;t+=.05){const q=M.service(l.wait,142,t);assert.ok(q.d>=0&&q.v>=0);if(q.stop)assert.equal(q.d,0);if(Number.isFinite(q.d)&&Number.isFinite(last))assert.ok(Math.abs(q.d-last)<1.2,'saut à '+t);if(!Number.isFinite(q.d))gone++;if(q.stop&&!was)stops++;was=q.stop;last=q.d;}
  if(l.wait===null){assert.equal(stops,1);assert.equal(gone,0);assert.ok(was);}else{assert.ok(stops>2);assert.ok(gone>0);}}
 const g=M.glide(142,1.1,1e3);assert.deepEqual([g.d,g.v,g.over],[0,0,true]);
});

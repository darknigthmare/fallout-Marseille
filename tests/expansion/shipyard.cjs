/* Chantiers de La Ciotat : grues et coque. Sans navigateur. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.join(__dirname,'../..'),DIR=path.join(ROOT,'data/models'),src=fs.readFileSync(path.join(ROOT,'src/core-v017.js'),'utf8');
const rows=[];for(const id of['laciotat','drydock']){const at=src.indexOf(`createWorld('${id}'`);rows.push([id,src.slice(at,src.indexOf('addHumanNPC',at)).match(/for\(const \[x,z,h\] of .*\}/)[0]]);}
const box=vm.createContext({Math,module:{exports:{}},COLORS:{},w:{},buildWorld:()=>box.world});
vm.runInContext("'use strict';"+fs.readFileSync(path.join(ROOT,'src/v050/23o_shipyard.js'),'utf8'),box);const{V090:Y}=box.module.exports;
const world=(id,code)=>{const w={id,staticDraws:[]};vm.runInNewContext(code,{w,COLORS:{},addBox:(q,pos,scale)=>q.staticDraws.push({pos,scale,mesh:'cube'})});return w;};
const head=n=>{const b=fs.readFileSync(path.join(DIR,n+'.mm'));return JSON.parse(b.subarray(8,8+b.readUInt32LE(4)));};
test('les six grues du jeu sont retrouvées et toutes les pièces livrées',()=>{for(const[id,code]of rows){const w=Y.dress(world(id,code));assert(w.staticDraws.every(d=>d.v080),id);assert.equal(new Set(w.staticDraws.map(d=>d.v080)).size,3,id);for(const d of w.staticDraws)for(const p of d.v080.list)assert(fs.existsSync(path.join(DIR,p.asset+'.mm')),p.asset);}});
test('le mât rejoint le socle et la couronne, le câble rejoint le crochet',()=>{for(const[h,arm]of[[24,23],[33,23],[25,27]]){const l=Y.crane(0,0,h,arm),m=l.filter(p=>p.asset==='y_mat'),top=l.find(p=>p.asset==='y_fleche').pos[1],end=m.at(-1);assert(Math.abs(end.pos[1]+4*end.scale[1]-top)<1e-9);const c=l.find(p=>p.asset==='y_cable');assert(Math.abs(c.pos[1]+c.scale[1]-top-.65)<1e-9);assert(l.find(p=>p.asset==='y_moufle').pos[1]>5);}});
test('la coque tient dans l’emprise d’origine et repose au sol',()=>{let lo=[9e9,9e9,9e9],hi=lo.map(v=>-v);for(const p of Y.hull(42,-48)){const l=head(p.asset).lods[0],e=p.rotY?-1:1;for(let i=0;i<8;i++){const v=[0,1,2].map(a=>l.lo[a]+(i>>a&1?l.span[a]:0)),q=[p.pos[0]+e*v[0],p.pos[1]+v[1],p.pos[2]+e*v[2]];q.forEach((n,a)=>{lo[a]=Math.min(lo[a],n);hi[a]=Math.max(hi[a],n);});}}assert(lo[0]>30.2&&hi[0]<53.8,`${lo[0]} ${hi[0]}`);assert(lo[2]>-87.2&&hi[2]<-8.8,`${lo[2]} ${hi[2]}`);assert(Math.abs(lo[1])<.1);assert(hi[1]>30&&hi[1]<36);});
test('une autre zone n’est pas touchée',()=>{const w=world('marseille',rows[0][1]);Y.dress(w);assert(!w.staticDraws.some(d=>d.v080));});

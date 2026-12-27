/* Étendards des factions : modèles présents, emplacements libres, zones réelles. Sans navigateur. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.join(__dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8'),core=read('src/core-v017.js')+read('src/v050/28_bible_companions.js');
const box=vm.createContext({Math,module:{exports:{}}});
vm.runInContext("const COLORS={};let buildWorld=()=>null;const detailGround=()=>0,ldInsideCollider=(w,x,z,y,pad)=>w.colliders.some(c=>x+pad>=c[0]&&x-pad<=c[1]&&z+pad>=c[2]&&z-pad<=c[3]);function addPart(w,mesh,pos,scale,color,rotY=0){w.staticDraws.push({mesh,pos,scale,color,rotY});}"+read('src/v050/34_banners.js'),box);
const{V092:K}=box.module.exports,world=(id,o={})=>({id,bounds:[-100,100,-100,100],spawn:[0,1.65,90],npcs:[],colliders:[],staticDraws:[],...o}),flags=w=>w.staticDraws.filter(d=>d.v080).map(d=>d.v080.list[0]).filter((v,i,a)=>a.indexOf(v)===i);
test('chaque étendard a son modèle et chaque zone existe',()=>{for(const[zone,list]of Object.entries(K.PLAN)){assert(new RegExp(`\\b${zone}['"]?:|id==='${zone}'`).test(core),zone);for(const[f,who]of list){assert(fs.existsSync(path.join(ROOT,'data/models',`f_${f}.mm`)),f);if(who)assert(new RegExp(`'${who}'|\\b${who}:`).test(core),who);}}});
test('les zones du plan reçoivent deux étendards à l’entrée, les autres aucun',()=>{assert.equal(flags(K.dress(world('panier'))).length,2);const w=world('vault');K.dress(w);assert.equal(w.staticDraws.length,0);});
test('un étendard évite obstacles et décor, et ne crée aucun obstacle',()=>{const w=world('panier',{colliders:[[2,7,78,84]],staticDraws:[{pos:[-4.4,2,81],scale:[3,4,3]}]});K.dress(w);const l=flags(w);assert.equal(l.length,2);assert.equal(w.colliders.length,1);for(const p of l){assert(!(p.pos[0]>2&&p.pos[0]<7&&p.pos[2]>78&&p.pos[2]<84));assert(!(Math.abs(p.pos[0]+4.4)<1.5&&Math.abs(p.pos[2]-81)<1.5));}
 const full=world('panier',{colliders:[[-100,100,-100,100]]});K.dress(full);assert.equal(full.staticDraws.length,0);});
test('une figure à l’étage ne pose pas d’étendard au rez-de-chaussée',()=>{const w=world('lagarde',{npcs:[{id:'radio-operator',pos:[50,9,-39]}]});K.dress(w);assert.equal(flags(w).length,2);});

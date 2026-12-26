/* Cabasse, bête de bât : état et migration. Sans navigateur. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),M=require('../../src/v050/33_pack_beast.js');
test('ancienne partie ou contenu invalide : pas de bête, rien de perdu',()=>{for(const raw of[undefined,null,7,'x',[],{},{owned:1,follow:true},{follow:true}])assert.deepEqual(M.migrate(raw),M.fresh());});
test('la migration garde une bête adoptée et reste stable',()=>{const s=M.migrate({owned:true,follow:true,autre:3});assert.deepEqual(s,{schema:1,owned:true,follow:true});assert.deepEqual(M.migrate(JSON.parse(JSON.stringify(s))),s);});
test('elle ne porte que lorsqu’elle suit',()=>{assert.equal(M.carry(undefined),0);assert.equal(M.carry({owned:true,follow:false}),0);assert.equal(M.carry({owned:false,follow:true}),0);assert.equal(M.carry({owned:true,follow:true}),M.CARRY);});

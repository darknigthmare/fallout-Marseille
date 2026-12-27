'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),S=require('../../src/v050/25d_spray.js');
test('Un bord de bassin posé sur la limite du monde n’est pas un rivage',()=>{const e=S.edges([0,.16,-80],[200,.32,40],[-100,100,-100,100]);assert.equal(e.length,1);assert.deepEqual(e[0].map(v=>+v.toFixed(2)),[-100,-60,100,-60,.32]);});
test('Un bassin intérieur a quatre bords, à la hauteur de l’eau',()=>{const e=S.edges([0,0,0],[40,.4,20],[-100,100,-100,100]);assert.equal(e.length,4);for(const q of e)assert.equal(q[4],.2);});
test('Seule la part du rivage proche du joueur est gardée',()=>{const c=S.clip([-100,0,100,0,1],0,30,50);assert.deepEqual(c.map(v=>+v.toFixed(3)),[-40,0,40,0,1]);assert.equal(S.clip([-100,0,100,0,1],0,60,50),null);assert.equal(S.clip([3,3,3,3,0],3,3,50),null);});
test('Pas d’embruns par vent faible, débit borné en tempête',()=>{assert.equal(S.rate(0),0);assert.equal(S.rate(5),0);assert.ok(S.rate(21)>S.rate(8));assert.ok(S.rate(500)<=.2);});

'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {deltaText} = require('../comparison.js');

test('two reception arcs can accompany different scores', () => {
  const a = {score: 77, arcs: 2}, b = {score: 55, arcs: 2};
  assert.equal(deltaText(a,b,true), 'B − A    Score -22   Same arcs');
  assert.equal(deltaText(b,a,false), 'B − A    分数 +22   弧线数不变');
});

test('probing and offline are separate zero-arc states', () => {
  assert.equal(deltaText({score:44,arcs:0},{score:0,arcs:0},true),
               'B − A    Score -44   Same arcs');
});

test('a positive, negative or zero difference always refers to B minus A', () => {
  const x = {score: 18, arcs: 1}, y = {score: 96, arcs: 3};
  assert.equal(deltaText(x,y,true), 'B − A    Score +78    Arcs +2');
  assert.equal(deltaText(y,x,false), 'B − A    分数 -78    弧线数 -2');
  assert.equal(deltaText(y,y,true), 'B − A    Score 0   Same arcs');
});

import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act,fresh,start,upgradeRound} from '../dist/play.js';
import {redNums} from '../dist/engine.js';

function withRoll(value,fn){
 const original=crypto.getRandomValues;
 crypto.getRandomValues=array=>{array[0]=value;return array};
 try{fn()}finally{crypto.getRandomValues=original}
}

test('each American pocket settles an overlapping ticket exactly once',()=>{
 for(let index=0;index<38;index++){
  const s=fresh(),number=index===37?'00':index;
  const ticket=[{amount:10,pick:'Red'},{amount:5,pick:'Odd'},{amount:25,pick:'Straight up',num:'00'},{amount:5,pick:'Straight up',num:0}];
  withRoll(index,()=>start(s,'american',25,'',0,ticket));
  const r=s.rounds.american,payout=(redNums.includes(index)?20:0)+(index<37&&index%2?10:0)+(number==='00'?900:0)+(number===0?180:0);
  assert.equal(r.number,number);assert.equal(r.spent,45);assert.equal(r.payout,payout);assert.equal(s.balance,10000-45+payout);
  act(s,r,'roll');assert.equal(s.history.length,1);
 }
});

test('invalid or unaffordable roulette tickets leave chips intact',()=>{
 for(const ticket of [[],[{amount:25,pick:'Straight up',num:'00'}],[{amount:4,pick:'Red'}],[{amount:250,pick:'Red'}]]){
  const s=fresh();s.balance=50;
  assert.equal(start(s,'euro',5,'',0,ticket),undefined);assert.equal(s.balance,50);assert.deepEqual(s.rounds,{});
 }
});

function river(){
 const s=fresh(),r=start(s,'holdem',25);
 Object.assign(r,{street:3,board:['2♠','3♣','4♦','9♥','J♥'],hand:['A♣','A♦'],bot:['5♦','K♦']});
 return {s,r};
}

test('check, house bet, call and showdown conserve both contributions',()=>{
 const {s,r}=river();withRoll(0,()=>act(s,r,'check'));assert.equal(r.pot,75);assert.equal(r.toCall,25);
 act(s,r,'call');assert.equal(r.pot,100);assert.equal(r.spent,50);assert.equal(r.net,50);assert.equal(s.balance,10050);
});

test('a matched raise or a fold awards the correct pot',()=>{
 for(const [random,payout] of [[99,150],[0,125]]){
  const {s,r}=river();withRoll(0,()=>act(s,r,'check'));withRoll(random,()=>act(s,r,'raise'));
  assert.equal(r.spent,75);assert.equal(r.payout,payout);assert.equal(s.balance,10000+payout-75);
 }
});

test('active poker saves from the previous edition recover missing house money once',()=>{
 for(const [spent,toCall,expected] of [[50,25,125],[75,0,150]]){
  const r={mode:'holdem',phase:'bet',spent,toCall,pot:75};
  upgradeRound(r);upgradeRound(r);assert.equal(r.pot,expected);
 }
});

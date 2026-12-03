const mod_engine=(()=>{
const ranks = '23456789TJQKA', suits = '♠♥♦♣';
const rank = c => ranks.indexOf(c[0])+2;
function rand(n) {
  const a = new Uint32Array(1), limit = 4294967296 - 4294967296 % n;
  do { crypto.getRandomValues(a); } while(a[0]>=limit);
  return a[0]%n;
}
function deck(short=false) {
  const cards=[...(short?ranks.slice(4):ranks)].flatMap(r=>[...suits].map(s=>r+s));
  for(let i=cards.length-1;i>0;i--){const j=rand(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}
  return cards;
}
function choose(a,n) {
  if(n===0)return [[]];
  return a.flatMap((x,i)=>choose(a.slice(i+1),n-1).map(rest=>[x,...rest]));
}
function cmp(a,b) {
  for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??0)-(b[i]??0);if(d)return Math.sign(d);}
  return 0;
}
const highNames=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
function five(cards,short=false) {
  const rs=cards.map(rank).sort((a,b)=>b-a), u=[...new Set(rs)], flush=cards.every(c=>c[1]===cards[0][1]);
  const straight=u.length===5?(u[0]-u[4]===4?u[0]:u.join()===(short?'14,9,8,7,6':'14,5,4,3,2')?(short?9:5):0):0;
  const groups=u.map(r=>[rs.filter(x=>x===r).length,r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const ns=groups.map(x=>x[0]), keys=groups.map(x=>x[1]);
  let cat=straight&&flush?8:ns[0]===4?7:ns[0]===3&&ns[1]===2?6:flush?5:straight?4:ns[0]===3?3:ns[0]===2&&ns[1]===2?2:ns[0]===2?1:0;
  const name=highNames[cat],tie=(cat===8||cat===4)?[straight]:keys;
  if(short){if(cat===6)cat=5;else if(cat===5)cat=6;}
  return {score:[cat,...tie],name};
}
function low5(cards,deuce){
  if(deuce){
    let a=five(cards);
    if(a.score[0]===4&&a.score[1]===5)a={score:[0,14,5,4,3,2],name:'High card'};
    if(a.score[0]===8&&a.score[1]===5)a={score:[5,14,5,4,3,2],name:'Flush'};
    return {score:a.score.map(v=>-v),name:a.score[0]===0?face(a.score[1])+'-low':a.name};
  }
  const rs=cards.map(rank).map(x=>x===14?1:x),u=[...new Set(rs)];
  const groups=u.map(x=>[rs.filter(v=>v===x).length,x]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const g=groups.map(x=>x[0]).join(''),cat=({'11111':0,'2111':1,'221':2,'311':3,'32':4,'41':5})[g];
  return {score:[-cat,...groups.map(x=>-x[1])],name:cat?['','Pair','Two pair','Trips','Full house','Quads'][cat]:face(groups[0][1])+'-low'};
}
function face(v){return ({1:'A',10:'10',11:'J',12:'Q',13:'K',14:'A'})[v]||String(v);}
function best(hand,board=[],mode='holdem',low=false){
  if(mode==='badugi'){
    for(let n=4;n>=1;n--){const legal=choose(hand,n).filter(cs=>new Set(cs.map(c=>c[0])).size===n&&new Set(cs.map(c=>c[1])).size===n);
      if(legal.length)return legal.map(cs=>({score:[n,...cs.map(rank).map(x=>x===14?1:x).sort((a,b)=>b-a).map(x=>-x)],name:n===4?'Badugi':n+'-card hand'})).sort((a,b)=>cmp(b.score,a.score))[0];}
  }
  const sets=mode.startsWith('omaha')?choose(hand,2).flatMap(h=>choose(board,3).map(b=>h.concat(b))):choose(hand.concat(board),5);
  const isLow=low||['razz','a5','deuce','triple'].includes(mode);
  return sets.map(cs=>isLow?low5(cs,mode==='deuce'||mode==='triple'):five(cs,mode==='short')).filter(v=>!low||(v.score[0]===0&&v.score[1]>=-8)).sort((a,b)=>cmp(b.score,a.score))[0];
}
const redNums=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
function bj(cards){let n=cards.reduce((s,c)=>s+Math.min(rank(c),10),0),aces=cards.filter(c=>rank(c)===14).length;n-=9*aces; if(aces&&n+10<=21)n+=10;return n;}
function baccarat(cards){return cards.reduce((s,c)=>s+(c[0]==='A'?1:Math.min(10,rank(c))),0)%10;}
function bankerDraw(score,third){
  if(third===null)return score<=5;
  return score<=2||(score===3&&third!==8)||(score===4&&third>=2&&third<=7)||(score===5&&third>=4&&third<=7)||(score===6&&third>=6&&third<=7);
}

return {baccarat,bankerDraw,best,bj,cmp,deck,face,five,rand,rank,redNums};
})();
const mod_catalog=(()=>{
const games=[
['holdem','Texas Hold’em','Poker','poker','Community cards'],
['euro','European Roulette','Tables','roulette','Single zero'],
['craps','Craps','Dice','dice','Pass line'],
['blackjack','Blackjack','Tables','blackjack','Classic 21'],
['royal','Royal Sevens','Slots','slots','Three-reel slots'],
['baccarat','Baccarat','Tables','baccarat','Punto banco'],
['jacks','Jacks or Better','Video poker','video','Five-card draw'],
['omaha','Omaha','Poker','poker','Four hole cards'],
['sicbo','Sic Bo','Dice','dice','Three dice'],
['american','American Roulette','Tables','roulette','Double zero'],
['neon','Neon Diamonds','Slots','video','Diamond wilds'],
['stud','Seven-Card Stud','Poker','blackjack','Open-card poker'],
['omaha8','Omaha Hi-Lo','Poker','baccarat','Eight or better'],
['draw','Five-Card Draw','Poker','poker','Single draw'],
['short','Short Deck','Poker','blackjack','Six-plus hold’em'],
['pine','Pineapple','Poker','poker','Discard before flop'],
['crazy','Crazy Pineapple','Poker','baccarat','Discard after flop betting'],
['stud8','Stud Hi-Lo','Poker','blackjack','Split pot'],
['razz','Razz','Poker','poker','Ace-to-five low'],
['deuce','2–7 Single Draw','Poker','video','Deuce-to-seven low'],
['triple','2–7 Triple Draw','Poker','blackjack','Three draws'],
['a5','Ace-to-Five Draw','Poker','poker','California lowball'],
['badugi','Badugi','Poker','baccarat','Four-card low'],
['horse','H.O.R.S.E.','Poker','poker','Five-game rotation'],
['fruit','Orchard Gold','Slots','slots','Fruit reels'],
['bonus','Bonus Poker','Video poker','video','Four-ace bonus'],
['hiroll','High Roller','Dice','dice','Over or under seven'],
['war','Casino War','Tables','blackjack','High card']
].map(([id,name,group,art,sub])=>({id,name,group,art,sub}));
const findGame=id=>games.find(g=>g.id===id);
const featured=[{id:'royal',a:'Royal',b:'Sevens',tag:'Featured slot',copy:'Three reels. A royal flush of gold.',art:'hero'},{id:'holdem',a:'Texas',b:'Hold’em',tag:'Featured poker',copy:'Take a seat at the heads-up table.',art:'poker'},{id:'euro',a:'European',b:'Roulette',tag:'Featured table',copy:'Pick your number on the single-zero wheel.',art:'roulette'}];

return {featured,findGame,games};
})();
const mod_play=(()=>{
const {deck,rand,rank,face,cmp,best,five,bj,baccarat,bankerDraw,redNums} = mod_engine;
const {findGame} = mod_catalog;
const bets=[5,10,25,50,100,250];
const roulettePicks=['Red','Black','Odd','Even','1–18','19–36','1st dozen','2nd dozen','3rd dozen','Straight up'];
const sicPicks=['Small','Big','Any triple','Exact total'];
const symbols={royal:['7','♛','♠','★','♦','♣'],neon:['♦','♠','♥','★','♣','☾'],fruit:['🍒','🍋','🍊','🍇','🍉','🔔']};
const drawModes=['draw','a5','deuce','triple','badugi'],studModes=['stud','stud8','razz'];
const hasDraw=id=>drawModes.includes(id),isStud=id=>studModes.includes(id);
const horse=['holdem','omaha8','razz','stud','stud8'];
function fresh(){return {version:1,balance:10000,rounds:{},history:[],favorites:[],sound:false,horse:0};}
function options(g){
 if(['euro','american'].includes(g.id))return roulettePicks;
 if(g.id==='sicbo')return sicPicks;
 if(g.id==='craps')return ['Pass','Don’t pass'];
 if(g.id==='hiroll')return ['Under 7','Exactly 7','Over 7'];
 if(g.id==='baccarat')return ['Player','Banker','Tie'];
 return [];
}
function stakes(s,r,n){if(n>s.balance||n<0)return false;s.balance-=n;r.spent+=n;return true;}
function done(s,r,payout,note){
 s.balance=Math.round((s.balance+payout)*100)/100;r.phase='done';r.net=Math.round((payout-r.spent)*100)/100;r.note=note;
 s.history.unshift({id:r.id,net:r.net,at:Date.now(),note});s.history=s.history.slice(0,100);return r;
}
function start(s,id,wager,pick='',num=0){
 const g=findGame(id);if(!g||!bets.includes(wager)||s.balance<wager||s.rounds[id]&&s.rounds[id].phase!=='done')return;
 const r={id,wager,spent:0,phase:'play',pick:options(g).includes(pick)?pick:options(g)[0],num,selected:[],note:''};s.rounds[id]=r;stakes(s,r,wager);
 if(g.group==='Poker'){r.mode=id==='horse'?horse[s.horse++%horse.length]:id; initPoker(r);return r;}
 if(g.group==='Slots'){
   r.reels=Array.from({length:3},()=>rand(6));let mult=0;
   if(id==='neon'){const fixed=r.reels.filter(x=>x!==0);if(new Set(fixed).size<=1)mult=fixed.length===0?40:5;}
   else if(r.reels.every(x=>x===r.reels[0]))mult=r.reels[0]===0?40:12;
   else if(id==='fruit'&&r.reels[0]===0)mult=r.reels[1]===0?4:2;
   else if(id==='royal'&&new Set(r.reels).size===2)mult=2;
   return done(s,r,wager*mult,mult?'Winning line · '+mult+'× stake':'No winning line');
 }
 if(g.id==='euro'||g.id==='american'){
   const index=rand(id==='euro'?37:38),n=index===37?'00':index;r.number=n;
   const normal=Number(n)>0, idx=roulettePicks.indexOf(r.pick);
   let win=[redNums.includes(n),normal&&!redNums.includes(n),normal&&n%2===1,normal&&n%2===0,normal&&n<=18,normal&&n>=19,normal&&n<=12,n>=13&&n<=24,n>=25,String(num)===String(n)][idx];
   const mult=idx===9?36:idx>=6?3:2;return done(s,r,win?wager*mult:0,'Ball landed on '+n+' '+(normal?(redNums.includes(n)?'red':'black'):'green')+' · '+r.pick+(idx===9?' '+num:''));
 }
 if(g.group==='Dice')return roll(s,r);
 r.deck=deck();const take=()=>r.deck.pop();
 if(g.group==='Video poker'){r.hand=Array.from({length:5},take);r.phase='hold';r.note='Tap cards to hold, then draw once.';return r;}
 if(id==='blackjack'){r.hands=[{cards:[take(),take()],stake:wager}];r.dealer=[take(),take()];r.index=0;
 const p=bj(r.hands[0].cards)===21,d=bj(r.dealer)===21;
 if(p||d)return done(s,r,p?(d?wager:2.5*wager):0,p?(d?'Both have blackjack · push':'Blackjack pays 3:2'):'Dealer blackjack');r.note='Hit, stand, or choose an available table action.';return r;}
 if(id==='baccarat'){r.player=[take(),take()];r.dealer=[take(),take()];let p=baccarat(r.player),b=baccarat(r.dealer);
 if(p<8&&b<8){let third=null;if(p<=5){r.player.push(take());third=baccarat(r.player.slice(-1));}if(bankerDraw(b,third))r.dealer.push(take());}
 p=baccarat(r.player);b=baccarat(r.dealer);const side=p>b?'Player':b>p?'Banker':'Tie';
 return done(s,r,side===r.pick?wager*({Player:2,Banker:1.95,Tie:9})[side]:side==='Tie'&&r.pick!=='Tie'?wager:0,side+' · Player '+p+' / Banker '+b);}
 if(id==='war'){r.player=[take()];r.dealer=[take()];let k=rank(r.player[0])-rank(r.dealer[0]);if(!k){r.phase='war';r.note='A tie. Go to war with a matching stake or surrender half.';return r;}
 return done(s,r,k>0?2*wager:0,k>0?'Your card wins':'Dealer wins');}
}
function roll(s,r){
 r.dice=Array.from({length:r.id==='sicbo'?3:2},()=>1+rand(6));let n=r.dice.reduce((a,b)=>a+b),m=0;const w=r.wager;
 if(r.id==='craps'){
   let outcome='';
   if(!r.point){if(n===7||n===11)outcome='Pass';else if([2,3,12].includes(n))outcome=r.pick==='Don’t pass'&&n===12?'Push':'Don’t pass';else{r.point=n;r.note='Point is '+n+'. Roll until the point or a seven.';return r;}}
   else if(n===r.point)outcome='Pass';else if(n===7)outcome='Don’t pass';else{r.note='Rolled '+n+' · Point is '+r.point;return r;}
   return done(s,r,outcome==='Push'?w:outcome===r.pick?2*w:0,'Rolled '+n+' · '+(outcome==='Push'?'Push':outcome+' wins'));
 }
 if(r.id==='sicbo'){
   let triple=new Set(r.dice).size===1;
   if(r.pick==='Any triple'&&triple)m=25;
   if(r.pick==='Small'&&!triple&&n<=10||r.pick==='Big'&&!triple&&n>=11)m=2;
   if(r.pick==='Exact total'&&n===Number(r.num))m=({4:51,5:19,6:15,7:13,8:9,9:7,10:7,11:7,12:7,13:9,14:13,15:15,16:19,17:51})[n]||0;
 }else if(r.pick==='Under 7'&&n<7||r.pick==='Over 7'&&n>7)m=2;else if(r.pick==='Exactly 7'&&n===7)m=5;
 return done(s,r,m*w,'Rolled '+n+(m?' · '+m+'× stake':' · '+r.pick+' loses'));
}
function nextBlackjack(s,r){
 r.index++;if(r.index<r.hands.length){r.note='Play hand '+(r.index+1);return r;}
 if(r.hands.some(h=>bj(h.cards)<=21))while(bj(r.dealer)<17)r.dealer.push(r.deck.pop());
 const d=bj(r.dealer);let payout=0;
 const results=r.hands.map(h=>{const p=bj(h.cards);let m=p>21?0:d>21||p>d?2:p===d?1:0;payout+=m*h.stake;return p+' · '+['Lost','Push','Won'][m];});
 return done(s,r,payout,'Dealer '+d+' / '+results.join(' / '));
}
function initPoker(r){
 const m=r.mode;r.deck=deck(m==='short');r.pot=2*r.wager;r.street=0;r.board=[];r.up=isStud(m);r.toCall=0;r.cpuBet=false;r.phase='bet';
 const n=isStud(m)?3:hasDraw(m)?m==='badugi'?4:5:m.startsWith('omaha')?4:['crazy','pine'].includes(m)?3:2;
 r.hand=[];r.bot=[];for(let i=0;i<n;i++){r.hand.push(r.deck.pop());r.bot.push(r.deck.pop());}
 r.note='Both players ante '+r.wager+'. Your action.';if(m==='pine'){r.phase='discard';r.note='Choose one hole card to discard before betting.';}
}
function streetName(r){return isStud(r.mode)?['Third street','Fourth street','Fifth street','Sixth street','Seventh street'][r.street]:hasDraw(r.mode)?['Opening round','After first draw','After second draw','After third draw'][r.street]:['Preflop','Flop','Turn','River'][r.street];}
function replace(r,hand,indices){for(const i of indices)hand[i]=r.deck.pop();}
function botDiscards(r){
 const cs=r.bot;if(r.mode==='draw'){let high=five(cs);if(high.score[0]>=4)return [];
 const repeats=cs.filter(c=>cs.filter(x=>x[0]===c[0]).length>1);let keep=repeats.length?repeats:cs.slice().sort((a,b)=>rank(b)-rank(a)).slice(0,2);
 return cs.map((c,i)=>keep.includes(c)?-1:i).filter(i=>i>=0);}
 const sorted=cs.map((c,i)=>({c,i,v:c[0]==='A'&&!['deuce','triple'].includes(r.mode)?1:rank(c)})).sort((x,y)=>x.v-y.v);
 const rs=new Set(),ss=new Set(),drop=[];
 for(const {c,i,v} of sorted){if(rs.has(v)||v>9||(r.mode==='badugi'&&ss.has(c[1])))drop.push(i);else{rs.add(v);ss.add(c[1]);}}return drop;
}
function confidence(r){
 const m=r.mode,h=r.bot;
 if(m==='badugi'){const v=best(h,[],m);return (v.score[0]-1)/3;}
 if(['razz','a5','deuce','triple'].includes(m)){
   const low=h.map(rank).map(x=>x===14&&['razz','a5'].includes(m)?1:x).filter(x=>x<=8);
   return Math.min(1,new Set(low).size/Math.min(h.length,5));
 }
 if(h.length+r.board.length>=5&&(!m.startsWith('omaha')||r.board.length>=3)){
   const v=best(h,r.board,m);return Math.min(.95,.12+.19*v.score[0]+.014*v.score[1]);
 }
 const rs=h.map(rank);return Math.min(.95,.09+Math.max(...rs)/35+(new Set(rs).size<rs.length?.33:0));
}
function showPoker(s,r){
 const a=best(r.hand,r.board,r.mode),b=best(r.bot,r.board,r.mode),h=cmp(a.score,b.score);
 let part=(h+1)/2,desc=a.name+' vs '+b.name+' · '+(h>0?'You win':h<0?'House wins':'Tie');
 if(r.mode==='omaha8'||r.mode==='stud8'){const l=best(r.hand,r.board,r.mode,true),k=best(r.bot,r.board,r.mode,true);
 if(l||k){const lc=l&&k?cmp(l.score,k.score):l?1:-1;part=(part+(lc+1)/2)/2;desc+=' high · '+(lc>0?'You win':lc<0?'House wins':'Tie')+' low';}else desc+=' high · No qualifying low';}
 r.reveal=true;return done(s,r,r.pot*part,desc);
}
function advance(s,r){
 r.toCall=0;r.cpuBet=false;
 if(hasDraw(r.mode)){if(r.street>=(['badugi','triple'].includes(r.mode)?3:1))return showPoker(s,r);r.phase='draw';r.selected=[];r.note='Select cards to replace, or keep them all.';return r;}
 if(isStud(r.mode)){if(r.street===4)return showPoker(s,r);r.hand.push(r.deck.pop());r.bot.push(r.deck.pop());}
 else {if(r.street===3)return showPoker(s,r);if(r.mode==='crazy'&&r.street===1&&r.hand.length===3){r.phase='discard';r.note='Choose one hole card to discard.';return r;}
 r.board.push(...Array.from({length:r.street===0?3:1},()=>r.deck.pop()));}
 r.street++;r.note=streetName(r)+' · Your action.';return r;
}
function act(s,r,action,arg){
 if(!r||r.phase==='done')return;
 if(action==='select'&&['hold','draw','discard'].includes(r.phase)&&Number.isInteger(arg)&&arg>=0&&arg<r.hand.length){
   if(r.selected.includes(arg))r.selected=r.selected.filter(i=>i!==arg);else r.selected=r.phase==='discard'?[arg]:[...r.selected,arg];return r;}
 if(r.id==='craps'&&action==='roll')return roll(s,r);
 if(r.phase==='war'){
 if(action==='surrender')return done(s,r,r.wager/2,'Surrendered half the stake');
 if(action==='war'&&stakes(s,r,r.wager)){r.deck.splice(-3);r.player.push(r.deck.pop());r.dealer.push(r.deck.pop());const k=rank(r.player[1])-rank(r.dealer[1]);return done(s,r,k>=0?r.wager*(k===0?4:3):0,k>=0?'You won the war':'Dealer won the war');}return;}
 if(r.phase==='hold'&&action==='draw'){
 replace(r,r.hand,r.hand.map((_,i)=>i).filter(i=>!r.selected.includes(i)));const v=five(r.hand),cat=v.score[0];
 let mult=cat===8?(v.score[1]===14?250:50):cat===7?(r.id==='bonus'?(v.score[1]===14?80:v.score[1]<=4?40:25):25):cat===6?(r.id==='bonus'?8:9):cat===5?(r.id==='bonus'?5:6):cat===4?4:cat===3?3:cat===2?2:cat===1&&v.score[1]>=11?1:0;
 return done(s,r,r.wager*mult,v.name+(mult?' · '+mult+'× stake':' · No payout'));}
 if(r.id==='blackjack'){
 const h=r.hands[r.index];
 if(action==='hit'){h.cards.push(r.deck.pop());return bj(h.cards)>=21?nextBlackjack(s,r):r;}
 if(action==='stand')return nextBlackjack(s,r);
 if(action==='double'&&h.cards.length===2&&stakes(s,r,h.stake)){h.stake*=2;h.cards.push(r.deck.pop());return nextBlackjack(s,r);}
 if(action==='split'&&r.hands.length===1&&h.cards.length===2&&rank(h.cards[0])===rank(h.cards[1])&&stakes(s,r,h.stake)){
 const c=h.cards.pop();h.cards.push(r.deck.pop());r.hands.push({cards:[c,r.deck.pop()],stake:h.stake});
 if(c[0]==='A'){r.index=1;return nextBlackjack(s,r);}r.note='Playing the first split hand.';return r;}return;}
 if(r.mode){
 if(r.phase==='discard'&&action==='discard'&&r.selected.length===1){r.hand.splice(r.selected[0],1);
 const bottom=Math.min(...r.bot.map(rank));r.bot.splice(r.bot.findIndex(c=>rank(c)===bottom),1);r.selected=[];r.phase='bet';r.note='Preflop · Your action.';return r.mode==='crazy'?advance(s,r):r;}
 if(r.phase==='draw'&&action==='draw'){replace(r,r.hand,r.selected);replace(r,r.bot,botDiscards(r));r.selected=[];r.street++;r.phase='bet';r.note=streetName(r)+' · Your action.';return r;}
 if(r.phase!=='bet')return;
 if(action==='fold')return done(s,r,0,'You folded');
 if(action==='raise'&&r.toCall&&!r.cpuBet&&stakes(s,r,2*r.wager)){
 r.pot+=2*r.wager;if(rand(100)<30*(1-confidence(r)))return done(s,r,r.pot,'House folded to your raise');
 r.pot+=r.wager;return advance(s,r);}
 if(action==='call'&&r.toCall&&stakes(s,r,r.toCall)){r.pot+=r.toCall;return advance(s,r);}
 if(action==='check'&&!r.toCall){if(s.balance>=r.wager&&rand(100)<12+confidence(r)*40){r.toCall=r.wager;r.note='House bets '+r.wager+'. Call or fold.';return r;}return advance(s,r);}
 if(action==='bet'&&!r.toCall&&stakes(s,r,r.wager)){r.pot+=r.wager;
 if(rand(100)<25*(1-confidence(r)))return done(s,r,r.pot,'House folded · You win the pot');
 r.pot+=r.wager;if(s.balance>=r.wager&&confidence(r)>.65&&rand(4)===0){r.pot+=r.wager;r.toCall=r.wager;r.cpuBet=true;r.note='House raised. Call one more stake or fold.';return r;}return advance(s,r);}
 }
}

return {act,bets,fresh,isStud,options,start,streetName,symbols};
})();
const mod_rules=(()=>{
const {findGame} = mod_catalog;
const rules={
 royal:'Three independent reels. Any pair returns 2× your stake, three matching symbols return 12×, and triple sevens return 40×.',
 neon:'Diamonds are wild. A line that can make three matching symbols returns 5×, and three diamonds return 40×.',
 fruit:'Three cherries return 40×. Three of any other fruit or bells return 12×. Leftmost cherries return 2× for one or 4× for two.',
 euro:'A single-zero wheel has pockets 0–36. Outside bets return 2×, dozens return 3×, and a straight-up number returns 36×. Zero wins only as a straight-up pick.',
 american:'A double-zero wheel has pockets 0, 00 and 1–36. Outside bets return 2×, dozens return 3×, and straight-up bets return 36×. Both green pockets lose outside bets.',
 craps:'On the first roll, Pass wins on 7 or 11 and loses on 2, 3 or 12. Any other total becomes the point. Roll the point again before a 7 to win. Don’t pass takes the opposite side and pushes on a come-out 12. A win returns 2×.',
 sicbo:'Roll three dice. Small covers 4–10 and Big covers 11–17. Triples lose both. Small and Big return 2×, any triple returns 25×. Exact totals 4/17, 5/16, 6/15, 7/14, 8/13, 9/12 and 10/11 return 51×, 19×, 15×, 13×, 9×, 7× and 7× respectively.',
 hiroll:'Two dice decide the total. Over or under seven returns 2×. Exactly seven returns 5×.',
 blackjack:'Beat the dealer without going over 21. The dealer stands on all 17s. A two-card natural pays 3:2, ties push. Double on two cards or split one equal-rank pair for a matching stake. Split aces take one card each. Split 21 pays even money.',
 baccarat:'Choose Player, Banker or Tie. The last digit of the total is the score. Tens and faces count zero, aces count one. The table follows punto banco third-card rules. Player returns 2×, Banker 1.95× and Tie 9×. On a tie the two side bets push.',
 war:'High card wins. On a tie, surrender for half your stake or match it to go to war. After three burn cards, a war win returns 3× your original stake and a second tie returns 4×.',
 jacks:'Hold any cards and draw once. Returns in multiples of your stake: high pair (J–A) 1, two pair 2, trips 3, straight 4, flush 6, full house 9, quads 25, straight flush 50, royal flush 250.',
 bonus:'Hold any cards and draw once. High pair 1×, two pair 2×, trips 3×, straight 4×, flush 5×, full house 8×. Quad aces 80×, quad twos–fours 40×, other quads 25×. Straight flush 50×, royal flush 250×.',
 holdem:'Use your best five cards from two hole cards and five community cards.',
 short:'Play Hold’em with a 36-card deck, six through ace. A flush beats a full house. A-6-7-8-9 is the lowest straight.',
 omaha:'Use exactly two of your four hole cards and exactly three community cards.',
 omaha8:'Use exactly two hole cards and three community cards for each half. High takes half, and the best five distinct ranks eight or lower take half. Aces are low for the low half. If no low qualifies, high takes all.',
 pine:'Start with three hole cards. Discard one before the preflop betting round, then play Hold’em.',
 crazy:'Start with three hole cards. Discard one after flop betting, then finish the hand as Hold’em.',
 stud:'Two cards down, one up to start. Fourth, fifth and sixth streets are face up. Seventh street is down. Best five of seven wins.',
 stud8:'Seven-card stud with a split pot. A five-card unpaired eight-or-better low qualifies for half. Aces play low for that half. Without a qualifying low, high scoops.',
 razz:'Seven-card stud for the lowest ace-to-five hand. Aces are low. Straights and flushes do not count against you. The wheel, A-2-3-4-5, is best.',
 draw:'Bet, replace any number of cards once, then bet again. Highest five-card hand wins.',
 a5:'One draw for the lowest five-card hand. Aces are low. Straights and flushes are ignored.',
 deuce:'One draw for the lowest five-card hand. Aces are high. Pairs, straights and flushes count against you. An unsuited 7-5-4-3-2 is best.',
 triple:'Three draws for the lowest deuce-to-seven hand. Aces are high, and pairs, straights and flushes count against you.',
 badugi:'Three draws. Build a low hand with distinct ranks and suits. Aces are low. More qualifying cards beat fewer, then lower ranks win.',
 horse:'Each deal rotates to the next game: Hold’em, Omaha Hi-Lo, Razz, Stud, then Stud Hi-Lo.'
};
function getRules(id,mode){return rules[id]+(id==='horse'&&mode?' Current game: '+rules[mode]:'')+(findGame(id).group==='Poker'?' Club betting rules: heads-up against the house. Both ante one stake. You act first on each street, and bets are fixed at one stake with a single raise allowed.':'');}

return {getRules};
})();
const mod_visuals=(()=>{
const {redNums} = mod_engine;
const {symbols} = mod_play;
const eu=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const us=[0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,1,'00',27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2];
function wheel(id,number){
 const nums=id==='euro'?eu:us,step=360/nums.length,index=Math.max(0,nums.indexOf(number));
 const bg=nums.map((n,i)=>(Number(n)===0?'#1b6a55':redNums.includes(n)?'#9d3846':'#25222b')+' '+(i*step)+'deg '+((i+1)*step)+'deg').join(',');
 const sectors=nums.map((n,i)=>'<i style="--a:'+i*step+'deg">'+n+'</i>').join('');
 return '<div class="rotor"><div class="pointer"></div><div class="disc" style="--turn:'+(-index*step)+'deg;background:conic-gradient(from '+(-step/2)+'deg,'+bg+')">'+sectors+'</div><div class="hub"><small>POCKET</small><strong>'+(number??'—')+'</strong></div></div>';
}
function reels(id,out=[0,0,0]){
 return '<div class="cabinet"><div class="marquee"><span>✦</span> '+({royal:'ROYAL SEVENS',fruit:'ORCHARD GOLD',neon:'NEON DIAMONDS'})[id]+' <span>✦</span></div><div class="windows">'+out.map((n,i)=>{
 const sy=symbols[id];const vals=Array.from({length:8},(_,j)=>sy[(n+j+i+1)%6]).concat(sy[n]);return '<div class="slotwindow"><div class="strip" style="--run:'+(.55+.18*i)+'s">'+vals.map(v=>'<span>'+v+'</span>').join('')+'</div></div>';
 }).join('')+'</div><div class="payline">◆ &nbsp; PAYLINE &nbsp; ◆</div></div>';
}
const pips=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function die(n,i){return '<div class="ruby" style="--tilt:'+(i%2?9:-11)+'deg" aria-label="Die '+n+'">'+Array.from({length:9},(_,j)=>'<i class="'+(pips[n-1].includes(j)?'pip':'')+'"></i>').join('')+'</div>';}
function dice(values){return '<div class="tray">'+values.map(die).join('')+'</div>';}

return {dice,reels,wheel};
})();
const mod_app=(()=>{
const {fresh,bets,options,start,act,streetName,isStud,symbols} = mod_play;
const {games,findGame,featured} = mod_catalog;
const {bj,rank,face,redNums} = mod_engine;
const {wheel,reels,dice} = mod_visuals;
const {getRules} = mod_rules;
const $=s=>document.querySelector(s);
const paths={Lobby:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',Favorites:'<path d="M12 20.2 4.6 13C-1 7.3 6.4.1 12 7c5.6-6.9 13 .3 7.4 6Z"/>',History:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',Slots:'<rect x="2" y="6" width="18" height="13" rx="3"/><path d="M6 10h2l-1.5 5m4-5h2L11 15m4-5h2l-1.5 5M20 13h2V5"/>',Poker:'<path d="M12 2c-2 3.5-8 6.7-8 11 0 4 5.6 6 8 1 2.4 5 8 3 8-1 0-4.3-6-7.5-8-11Z"/><path d="m12 15-2.5 6h5L12 15"/>',Tables:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="m5.5 5.5 4.3 4.3m4.4 4.4 4.3 4.3m-13 0 4.3-4.3m4.4-4.4 4.3-4.3"/>',Dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 7.5h.1m4.4 4.5h.1m4.4 4.5h.1" stroke-width="3"/>','Video poker':'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8m-4-3v3m0-13 2.5 3-2.5 3-2.5-3z"/>',volume:'<path d="m3 9 4 0 5-4v14l-5-4H3zm13-1a5 5 0 0 1 0 8m2-11a9 9 0 0 1 0 14"/>',mute:'<path d="m3 9 4 0 5-4v14l-5-4H3zm13 0 5 6m0-6-5 6"/>',spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',play:'<path d="m6 3 14 9-14 9z"/>',close:'<path d="m6 6 12 12m0-12L6 18"/>'};
const icon=n=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">'+paths[n]+'</svg>';
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
let state=fresh();try{const x=JSON.parse(window.noirSavedGame || localStorage.getItem('noir-palace-v1'));if(x?.version===1&&Number.isFinite(x.balance))state=x;}catch{}
let nav='Lobby',filter='All games',hero=0,current=null,wager=25,pick='',num=0,rulesOpen=false,timer,audio;
const rnow=()=>state.rounds[current];
function save(){try{window.webkit.messageHandlers.saveBankroll.postMessage(JSON.stringify(state));localStorage.setItem('noir-palace-v1',JSON.stringify(state));}catch{toast('Device storage unavailable. This session is temporary.');}}
function toast(t){clearTimeout(timer);$('#notice').textContent=t;$('#notice').className='show';timer=setTimeout(()=>$('#notice').className='',1900);}
function tone(kind){if(!state.sound)return;try{audio||=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const t=audio.currentTime;const f=kind==='win'?[440,554,660]:kind==='deal'?[310,380]:[245];f.forEach((hz,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t+i*.07);g.gain.exponentialRampToValueAtTime(.055,t+i*.07+.014);g.gain.exponentialRampToValueAtTime(.0001,t+i*.07+.13);o.connect(g);g.connect(audio.destination);o.start(t+i*.07);o.stop(t+i*.07+.14);});}catch{}}
function updateHeader(){$('#balance').textContent=fmt(state.balance);$('#sound').innerHTML=icon(state.sound?'volume':'mute');$('#sound').setAttribute('aria-label',state.sound?'Mute sound':'Enable sound');document.querySelectorAll('nav').forEach(n=>n.innerHTML=['Lobby','Favorites','History'].map(x=>'<button class="navitem '+(x===nav?'active':'')+'" data-nav="'+x+'">'+icon(x)+x+'</button>').join(''));}
function renderHero(){const f=featured[hero];return '<section class="hero"><img class="heroimg" alt="" src="./art/'+f.art+'.webp"><div class="herocontent"><div class="eyebrow">'+icon('spark')+f.tag+'</div><h1>'+f.a+' <em>'+f.b+'</em></h1><p>'+(hero===0?'Triple sevens return 40× your stake.':f.copy)+'</p><button class="cta" data-open="'+f.id+'">'+icon('play')+'Play now</button></div><div class="dots">'+featured.map((_,i)=>'<button class="dot '+(hero===i?'active':'')+'" data-hero="'+i+'" aria-label="Featured game '+(i+1)+'"></button>').join('')+'</div><div class="heronum">0'+(hero+1)+' <span>/ 03</span></div></section>';}
function tiles(list){return '<div class="grid">'+list.map(g=>{const fav=state.favorites.includes(g.id);return '<article class="tile"><img class="tileimg" loading="lazy" alt="" src="./art/'+g.art+'.webp"><button class="tileopen" data-open="'+g.id+'"><span class="catlabel">'+g.group+'</span><h3>'+g.name+'</h3></button><button class="fav '+(fav?'on':'')+'" data-fav="'+g.id+'" aria-label="'+(fav?'Unfavorite ':'Favorite ')+g.name+'" aria-pressed="'+fav+'">'+icon('Favorites')+'</button></article>';}).join('')+'</div>';}
function render(){
 updateHeader();let html='';
 if(nav==='Lobby'){
 let list=games.filter(g=>filter==='All games'||g.group===filter);
 html=renderHero()+'<section class="section"><div class="titleline"><h2>Casino floor</h2><span class="count">'+list.length+' games</span></div><div class="filters" aria-label="Game categories">'+['All games','Slots','Poker','Tables','Dice','Video poker'].map(v=>'<button class="filter '+(v===filter?'active':'')+'" data-filter="'+v+'" aria-pressed="'+(v===filter)+'">'+icon(v==='All games'?'Lobby':v)+v+'</button>').join('')+'</div>'+tiles(list)+'</section>';
 }else if(nav==='Favorites'){let list=games.filter(x=>state.favorites.includes(x.id));html='<div class="pagehead"><h1>Favorites</h1></div>'+(list.length?tiles(list):'<div class="empty"><h3>Your favorite tables live here</h3><p>Tap the heart on a game to save it.</p><button class="primary" data-nav="Lobby">Explore games</button></div>');}
 else{html='<div class="pagehead"><h1>Play history</h1><p>Your last 100 completed rounds.</p></div>'+(state.history.length?state.history.map(h=>{let g=findGame(h.id);return '<div class="historyrow"><img alt="" src="./art/'+g.art+'.webp"><div>'+g.name+'<small>'+new Date(h.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'</small></div><strong class="'+(h.net>0?'win':h.net<0?'loss':'')+'">'+(h.net>0?'+':'')+fmt(h.net)+'</strong></div>';}).join(''):'<div class="empty">Your first completed round will appear here.</div>');}
 $('#main').innerHTML=html+'<footer>Play chips only · No cash value</footer>';
}
function chipDisplay(){return '<span class="wallet"><i class="coin">♠</i><strong>'+fmt(state.balance)+'</strong></span>';}
function card(c,idx,select,r){if(c==='?')return '<span class="card back" aria-label="Face-down card"></span>';
 const tag=select?'button':'span',sel=r?.selected?.includes(idx),suit={'♠':'spades','♥':'hearts','♦':'diamonds','♣':'clubs'}[c[1]];
 return '<'+tag+' '+(select?'data-act="select" data-index="'+idx+'" aria-pressed="'+!!sel+'" ':'')+'aria-label="'+face(rank(c))+' of '+suit+'" class="card '+('♥♦'.includes(c[1])?'red ':'')+(select&&sel?'selected':'')+'">'+face(rank(c))+'<i>'+c[1]+'</i></'+tag+'>';}
const hand=(label,cs,select=false,r=null)=>'<span class="minor">'+label+'</span><div class="hand">'+cs.map((c,i)=>card(c,i,select,r)).join('')+'</div>';
const btn=(action,label,primary=false,disabled=false)=>'<button class="'+(primary?'primary':'secondary')+'" data-act="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function surface(g,r){
 if(!r&&g.group==='Slots')return reels(g.id);
 if(!r&&['euro','american'].includes(g.id))return '<div class="felt green">'+wheel(g.id)+'</div>';
 if(!r&&g.group==='Dice')return '<div class="felt">'+dice(g.id==='sicbo'?[2,4,6]:[3,5])+'</div>';
 if(!r)return '<div class="tableart"><img src="./art/'+g.art+'.webp" alt=""></div>';
 const complete=r.phase==='done';let h='';
 if(g.group==='Slots')return reels(g.id,r.reels);
 if(g.group==='Dice')h='<div class="minor">'+r.pick+(r.pick==='Exact total'?' '+r.num:'')+'</div>'+dice(r.dice)+'<strong>Total '+r.dice.reduce((a,b)=>a+b,0)+'</strong>';
 if(['euro','american'].includes(g.id))h=wheel(g.id,r.number);
 if(g.group==='Poker'){const status=streetName(r);h='<div class="statline"><span>'+status+'</span><span>Pot '+fmt(r.pot)+'</span></div>'+hand('House',r.bot.map((c,i)=>r.reveal||isStud(r.mode)&&i>=2&&i<=5?c:'?'));
 if(r.board.length)h+=hand('Community cards',r.board);
 h+=hand('Your hand',r.hand,['draw','discard'].includes(r.phase),r);}
 if(g.group==='Video poker')h=hand(r.phase==='hold'?'Tap to hold · '+r.selected.length+' held':'Final hand',r.hand,r.phase==='hold',r);
 if(g.id==='blackjack')h=hand('Dealer · '+(complete?bj(r.dealer):bj(r.dealer.slice(0,1))),r.dealer.map((c,i)=>i===1&&!complete?'?':c))+r.hands.map((x,i)=>hand((r.hands.length>1?'Hand '+(i+1):'You')+' · '+bj(x.cards)+(r.hands.length>1&&!complete&&i===r.index?' · Playing':''),x.cards)).join('');
 if(['baccarat','war'].includes(g.id))h=hand(g.id==='baccarat'?'Banker':'Dealer',r.dealer)+hand(g.id==='baccarat'?'Player':'You',r.player);
 return '<div class="felt '+(g.group==='Poker'||g.group==='Tables'?'green':'')+'">'+h+'</div>';
}
function controls(g,r){
 if(!r||r.phase==='done'){
 const opts=options(g);if(!opts.includes(pick))pick=opts[0]||'';
 let html=opts.length?'<div class="tags">'+opts.map(p=>'<button class="choice '+(p===pick?'active':'')+'" data-pick="'+p+'">'+p+'</button>').join('')+'</div>':'';
 if(pick==='Straight up'||pick==='Exact total'){const ns=pick==='Exact total'?Array.from({length:14},(_,i)=>i+4):Array.from({length:37},(_,i)=>i).concat(g.id==='american'?['00']:[]);if(!ns.some(n=>String(n)===String(num)))num=ns[0];html+='<label class="number">Choose number <select id="num">'+ns.map(n=>'<option '+(String(n)===String(num)?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';}
 if(state.balance<5)html+=btn('refill','Refill 10,000 play chips',true);
 const label=g.group==='Slots'?'Spin reels':g.group==='Dice'?'Roll dice':g.id==='american'||g.id==='euro'?'Spin wheel':'Deal hand';
 return html+'<div class="bar"><label>Stake <select id="stake">'+bets.map(n=>'<option '+(wager===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+btn('start',label,true,wager>state.balance)+'</div>';
 }
 let b='';if(r.id==='blackjack'){const h=r.hands[r.index],fund=state.balance>=h.stake;b=btn('hit','Hit',true)+btn('stand','Stand');if(h.cards.length===2){b+=btn('double','Double',false,!fund);if(r.hands.length===1&&rank(h.cards[0])===rank(h.cards[1]))b+=btn('split','Split',false,!fund);}}
 if(r.phase==='war')b=btn('war','Go to war',true,state.balance<r.wager)+btn('surrender','Surrender');
 if(r.phase==='hold')b=btn('draw','Draw cards',true);
 if(r.phase==='discard')b=btn('discard','Discard selected',true,r.selected.length!==1);
 if(r.phase==='draw')b=btn('draw',r.selected.length?'Replace '+r.selected.length:'Stand pat',true);
 if(r.phase==='bet')b=r.toCall?btn('call','Call '+r.toCall,true,state.balance<r.toCall)+(!r.cpuBet?btn('raise','Raise',false,state.balance<r.wager*2):'')+btn('fold','Fold'):btn('check','Check',true)+btn('bet','Bet '+r.wager,false,state.balance<r.wager)+btn('fold','Fold');
 if(r.id==='craps')b=btn('roll','Roll again',true);
 return '<div class="actions">'+b+'</div>';
}
function table(){
 const g=findGame(current),r=rnow(),detail=r?.mode&&g.id==='horse'?' · '+findGame(r.mode).name:'';
 $('#tablebody').innerHTML='<div class="tablehead"><div><span class="catlabel">'+g.group+detail+'</span><h2>'+g.name+'</h2></div>'+chipDisplay()+'<button class="close" data-close aria-label="Back to lobby">'+icon('close')+'</button></div><div class="tableinner">'+surface(g,r)+(r?'<div class="result" role="status">'+r.note+(r.phase==='done'?' <strong class="'+(r.net>0?'win':r.net<0?'loss':'')+'">'+(r.net>0?'+':'')+fmt(r.net)+' chips</strong>':'')+'</div>':'')+controls(g,r)+'<details class="rule" '+(rulesOpen?'open':'')+'><summary>Rules &amp; payouts</summary><p>'+getRules(g.id,r?.mode)+'</p></details></div>';
 $('#tablebody details').ontoggle=e=>{if(e.target.isConnected)rulesOpen=e.target.open;};
}
function openGame(id){
 current=id;const old=rnow();wager=old?.wager||bets.filter(v=>v<=state.balance&&v<=25).pop()||5;pick=old?.pick||'';num=old?.num??0;rulesOpen=false;table();$('#table').showModal();$('#table').scrollTop=0;
}
function closeGame(){$('#table').close();current=null;render();}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b){if(e.target===$('#table')){const a=e.target.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)closeGame();}return;}
 const d=b.dataset;
 if(d.nav){nav=d.nav;render();window.scrollTo(0,0);}
 else if(d.hero!==undefined){hero=Number(d.hero);render();}
 else if(d.filter){filter=d.filter;render();document.querySelector('.filter.active')?.scrollIntoView({block:'nearest',inline:'nearest'});}
 else if(d.open)openGame(d.open);
 else if(d.fav){state.favorites=state.favorites.includes(d.fav)?state.favorites.filter(i=>i!==d.fav):[...state.favorites,d.fav];save();render();}
 else if(b.id==='sound'){state.sound=!state.sound;save();updateHeader();tone('deal');}
 else if('close' in d)closeGame();
 else if(d.pick){pick=d.pick;table();}
 else if(d.act){if(d.act==='refill'){if(state.balance<5)state.balance+=10000;}else if(d.act==='start')start(state,current,wager,pick,num);else act(state,rnow(),d.act,d.index===undefined?null:Number(d.index));save();table();updateHeader();if(d.act!=='select'){tone(rnow()?.net>0?'win':'deal');const f=$('.felt')||$('.cabinet');if(f)f.classList.add('motion');}}
});
document.addEventListener('change',e=>{if(e.target.id==='stake'){wager=Number(e.target.value);table();}if(e.target.id==='num')num=e.target.value;});
$('#table').addEventListener('cancel',e=>{e.preventDefault();closeGame();});
render();

return {};
})();

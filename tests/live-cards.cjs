const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(mod,path)=>mod._compile(ts.transpile(fs.readFileSync(path,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}),path);
const C=require('../public/offline/core.js'),{matchTiming}=require('../app/match-timing.ts');
const now=Date.parse('2026-12-10T11:37:00Z');
const cases=[
 {played:4,startHole:1,simulatedHoles:true,status:'live',time:'09:00'},
 {played:9,startHole:10,simulatedHoles:true,status:'live',time:'10:10'},
 {played:11,startHole:10,simulatedHoles:true,status:'done',time:'12:00'},
 {played:[false,false,false,true,...Array(14).fill(false)],startHole:1,status:'live'},
 {played:5,startHole:1,status:'live',startedAt:'2026-12-10T10:00:00Z'},
 {played:15,status:'done',startedAt:'2026-12-10T09:00:00Z',finishedAt:'2026-12-10T11:05:00Z'},
 {played:15,status:'done',startedAt:'2026-12-10T09:00:00Z'},
 {played:0,status:'pending',date:'2026-12-11T09:00:00Z'},
 {played:1,status:'live',startedAt:'2026-12-10T12:00:00Z'},
];
for(const value of cases)assert.deepEqual(C.matchTiming(value,now),matchTiming(value,now));
assert.equal(matchTiming(cases[0],now).holeLabel,'Loch 5');assert.equal(matchTiming(cases[0],now).duration,'0:48 h');
assert.equal(matchTiming(cases[1],now).hole,1);assert.equal(matchTiming(cases[2],now).holeLabel,'Beendet · Loch 2');
assert.equal(matchTiming(cases[3],now).hole,5);assert.equal(matchTiming(cases[4],now).duration,'1:37 h');assert.equal(matchTiming(cases[4],now).startTime,'11:00');
assert.equal(matchTiming(cases[5],now).duration,'2:05 h');assert.equal(matchTiming(cases[5],now+10000000).duration,'2:05 h');
assert.equal(matchTiming(cases[6],now).duration,'–');assert.equal(matchTiming(cases[7],now).duration,'–');assert.equal(matchTiming(cases[8],now).duration,'0:00 h');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),Card=require('../app/live-match-card.tsx').default;
const m={id:'match',a:'Team links',b:'Team rechts',pa:['Anna Links','Lisa Links'],pb:['Max Rechts','Tom Rechts'],format:'Klassischer Vierer',holes:[1,0,0,0,...Array(14).fill(null)],totalHoles:18,startHole:10,date:'2026-12-10T09:00:00Z',simulatedHoles:true,verify:false};
const html=renderToStaticMarkup(React.createElement(Card,{match:m,data:{profiles:{}},open(){},now}));
assert.match(html,/live-card-versus/);assert.match(html,/Anna Links/);assert.match(html,/Lisa Links/);assert.match(html,/Max Rechts/);assert.match(html,/Tom Rechts/);assert.match(html,/Loch 14/);assert.match(html,/0:48 h/);assert.match(html,/10:00/);assert.match(html,/Dauer \(ca\.\)/);
assert.ok(!html.includes('<b>Team links</b>'));assert.equal((html.match(/class="team-badge"/g)||[]).length,2);
const elements=new Map(),storage=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',value:'',className:'',querySelector:()=>({}),querySelectorAll:()=>[],showModal(){},close(){},scrollIntoView(){}});return elements.get(id)};
const ctx=vm.createContext({Cup:C,console,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},sessionStorage:{getItem:()=>null},document:{getElementById:el,querySelectorAll:()=>[]},window:{addEventListener(){},scrollTo(){}},location:{hash:'',protocol:'file:'},navigator:{},confirm:()=>true,setTimeout:()=>1,clearTimeout(){},URL,Blob});
vm.runInContext(fs.readFileSync('app.js','utf8'),ctx);const run=s=>vm.runInContext(s,ctx);
run('goto("live")');const live=el('app').innerHTML;assert.match(live,/live-card-versus/);assert.match(live,/Herta Eiber-Schreiberhuber/);assert.match(live,/Loch 5/);assert.match(live,/0:48 h/);assert.match(live,/data-match-duration/);
run('state.duels=[{id:"real",teamAId:"1",teamBId:"2",signatures:{},matches:[C.newMatch("A","Einzel")]}];matchId=state.duels[0].matches[0].id;');
run('handle("hole",matchId+":0:1")');assert.ok(run('state.duels[0].matches[0].startedAt'));run('handle("finish",matchId)');assert.ok(run('state.duels[0].matches[0].finishedAt'));
run('handle("reopen",matchId)');assert.equal(run('state.duels[0].matches[0].finishedAt'),undefined);run('handle("reset-score",matchId)');assert.equal(run('state.duels[0].matches[0].startedAt'),undefined);
console.log('PASS: player/logo/score cards, doubles, tee-10 next/current holes, demo estimates, real elapsed time, frozen final duration, timestamp lifecycle, no fabricated historical timing and both adapters.');
run('Object.assign(state.duels[0].matches[0],{holes:[1,1,...Array(16).fill(0)],played:[...Array(15).fill(true),false,false,false],status:"live"});handle("hole",matchId+":15:1")');
assert.equal(run('state.duels[0].matches[0].status'),'done');assert.equal(run('C.score(state.duels[0].matches[0]).text'),'3 & 2');assert.match(el('app').innerHTML,/🏆/);assert.match(el('app').innerHTML,/3 &amp; 2/);
console.log('PASS: entering the winning 16th hole automatically ends the match and renders 3 & 2 with a winner trophy.');

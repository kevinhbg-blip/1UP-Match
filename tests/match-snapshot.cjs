const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(mod,path)=>mod._compile(ts.transpile(fs.readFileSync(path,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}),path);
const source=require('../data/match-snapshot.json'),C=require('../public/offline/core.js');
const model=require('../app/model.ts'),auth=require('../app/cup-auth.ts');
const {applyMatchSnapshot,snapshotHoles}=require('../app/match-snapshot.ts');

assert.deepEqual(require('../public/offline/match-snapshot-data.js'),source);
for(const name of ['app.js','core.js','match-snapshot-data.js'])assert.equal(fs.readFileSync(name,'utf8'),fs.readFileSync('public/offline/'+name,'utf8'));
assert.equal(source.fixtures.length,3);assert.equal(Object.values(source.players).flat().length,148);
for(const f of source.fixtures){
 assert.equal(f.matches.length,27);assert.equal(f.matches.filter(m=>m.format==='Klassischer Vierer').length,9);assert.equal(f.matches.filter(m=>m.format==='Einzel').length,18);
 const points=[0,0];
 for(const [i,m] of f.matches.entries()){
  assert.equal(m.a.length,m.format==='Einzel'?1:2);assert.equal(m.b.length,m.a.length);
  const finished=model.score({a:f.a,b:f.b,totalHoles:18,holes:snapshotHoles(m.result,m.winner,i,false)});
  assert.equal(finished.end,true);assert.equal(finished.winnerSide,m.winner==='D'?null:m.winner);
  if(m.winner!=='D'){const [margin,left]=m.result.split(' & ').map(Number);assert.equal(Math.abs(finished.d),margin);assert.equal(finished.n,18-left);}else assert.equal(finished.n,18);
  points[0]+=m.winner==='A'?1:m.winner==='D'?.5:0;points[1]+=m.winner==='B'?1:m.winner==='D'?.5:0;
 }
 assert.deepEqual(points,f.sourceTotal);
}
const s=auth.authDefaults(model.tagExamples(model.upgradeEntries(model.seed('owner'))));
s.fixtures.push({id:'real',a:'Greens',b:'OGs',date:'2026-12-10',formats:['Einzel'],signatures:{}});
s.matches.push({id:'real-match',fixtureId:'real',pa:['Eigener Spieler'],pb:['Gast'],a:'Greens',b:'OGs',holes:Array(18).fill(null),signatures:{}});
s.rosters.Greens.push({id:'real-member',name:'Eigener Spieler',hcp:11});
const beforeAuth=JSON.stringify(s.auth),beforeProfiles=JSON.stringify(s.profiles);
assert.equal(applyMatchSnapshot(s,'2026-12-10'),true);
const imported=s.matches.filter(m=>m.snapshotVersion);
assert.equal(imported.length,81);assert.equal(imported.filter(m=>!model.score(m).end).length,41);assert.equal(imported.filter(m=>model.score(m).end).length,40);
for(const m of imported){assert.ok(m.holes.slice(0,model.score(m).n).every(v=>v!==null));assert.equal(m.pa.length,m.format==='Einzel'?1:2);assert.ok(m.sourceResult);}
assert.equal(s.fixtures.find(f=>f.id==='real').formats.length,1);assert.ok(s.rosters.Greens.some(p=>p.id==='real-member'));
assert.equal(JSON.stringify(s.auth),beforeAuth);assert.equal(JSON.stringify(s.profiles),beforeProfiles);
assert.equal(imported[0].date,'2026-12-10T08:00:00.000Z');
assert.equal(imported.find(m=>m.startHole===10).startHole,10);
assert.equal(model.teamAllowance([{hcp:37.6}]),27);
const unknown=imported.flatMap(m=>[...m.playersA,...m.playersB]).find(p=>p.name==='Wolfgang Bärenthaler');assert.ok(unknown.hcpUnverified);assert.equal(unknown.sourceHcp,'-57');
imported[0].holes[0]=-1;assert.equal(applyMatchSnapshot(s),false);assert.equal(imported[0].holes[0],-1);
model.clearExamples(s);assert.equal(applyMatchSnapshot(s),false);assert.equal(s.matches.length,1);
applyMatchSnapshot(s,'2026-07-01',true);assert.equal(s.matches.filter(m=>m.snapshotVersion)[0].date,'2026-07-01T07:00:00.000Z');

const local=C.initial();local.duels=[{id:'real',teamAId:'1',teamBId:'2',date:'2026-01-01',signatures:{},matches:[C.newMatch('A','Einzel')]}];
C.populateDemoPlayers(local);assert.equal(C.applyMatchSnapshot(local,'2026-12-10'),true);assert.equal(local.duels.length,4);
const localMatches=local.duels.filter(d=>d.snapshotVersion).flatMap(d=>d.matches);
assert.equal(localMatches.length,81);assert.equal(localMatches.filter(m=>m.status==='live').length,41);assert.equal(localMatches.filter(m=>m.status==='done').length,40);
assert.equal(local.players.length,148);assert.ok(localMatches.every(m=>m.played.some(Boolean)));assert.equal(new Set(local.players.map(p=>p.id)).size,148);
for(const m of localMatches){const central=s.matches.find(x=>x.id===m.id);assert.deepEqual(m.holes.map((v,i)=>m.played[i]?v:null),central.holes);assert.equal(C.score(m).diff,model.score(central).d);}
localMatches[0].holes[0]=-1;assert.equal(C.applyMatchSnapshot(local),false);assert.equal(localMatches[0].holes[0],-1);
const restored=C.normalize(JSON.parse(JSON.stringify(local)));assert.deepEqual(restored.duels,local.duels);
local.duels=[];assert.equal(C.applyMatchSnapshot(local),false);assert.equal(local.duels.length,0);

// Render both routes from the same migrated state, including clickable names and source results.
const elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',value:'',className:'',querySelector:()=>({}),querySelectorAll:()=>[],showModal(){},close(){}});return elements.get(id)};
const ctx=vm.createContext({Cup:C,console,localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null},document:{getElementById:el,querySelectorAll:()=>[]},window:{addEventListener(){},scrollTo(){}},location:{hash:'',protocol:'file:'},navigator:{},confirm:()=>true,setTimeout:()=>1,clearTimeout(){},URL,Blob});
vm.runInContext(fs.readFileSync('app.js','utf8'),ctx);
vm.runInContext('goto("duels")',ctx);assert.match(el('app').innerHTML,/Maximilian Fesel/);assert.match(el('app').innerHTML,/11 : 16/);assert.match(el('app').innerHTML,/Live-Demo/);
vm.runInContext('goto("live")',ctx);assert.match(el('app').innerHTML,/Alle Teamduelle/);assert.match(el('app').innerHTML,/41 Matches live/);assert.match(el('app').innerHTML,/Wolfgang Bärenthaler/);assert.match(el('app').innerHTML,/Bildvorlage/);assert.equal((el('app').innerHTML.match(/class="snapshot-row live-match-card/g)||[]).length,41);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const serverData=auth.authDefaults({...s,fixtures:s.fixtures.filter(f=>f.snapshotVersion),matches:s.matches.filter(m=>m.snapshotVersion)});serverData.lineupRelease=model.lineupRelease(serverData);
const html=renderToStaticMarkup(React.createElement(require('../app/live-overview.tsx').default,{data:serverData,open(){},daily:true}));
assert.match(html,/81/);assert.match(html,/Maximilian Fesel/);assert.match(html,/Lochverläufe sind simuliert/);assert.equal((html.match(/class="boardmatch /g)||[]).length,81);
console.log('PASS: 148 source players, three correct original totals, 27 doubles + 54 singles, 41 live / 40 final, identical adapters, source handicaps, tee-10, DST, one-time migration, retained real data and both live views.');

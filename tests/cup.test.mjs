import fs from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
const compile=p=>ts.transpile(fs.readFileSync(p,'utf8').replace(/^import .*;\n/gm,'').replace(/export /g,''),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None});
const coursePreset=key=>({key,name:key,si:Array.from({length:18},(_,i)=>i+1)});
const names=['seed','score','teams','migrate','mergeFixture','fixtureLocked','upgradeEntries','reconcile','fixtureSummary','comparison','playerCount','teamAllowance','roundCourse','holeNumber','tagExamples','deleteFixture','deleteMatch','clearExamples','generateExamples','viennaDay','lineupRelease'];
const stroke=new Function(compile('app/stroke-input.ts')+';return {strokeComparison,recordStrokes,toggleStrokeVerification};')();
const model=new Function('coursePreset','strokeComparison',compile('app/model.ts')+';return {'+names.join(',')+'};')(coursePreset,stroke.strokeComparison);
const snapshot=JSON.parse(fs.readFileSync('data/match-snapshot.json','utf8'));
const {applyMatchSnapshot}=new Function('snapshot','coursePreset','viennaDay',compile('app/match-snapshot.ts')+';return {applyMatchSnapshot};')(snapshot,coursePreset,model.viennaDay);
const authNames=['digest','passwordHash','checkPassword','session','createSession','authDefaults'];
const auth=new Function(compile('app/cup-auth.ts')+';return {'+authNames.join(',')+'};')();
let state=auth.authDefaults(model.upgradeEntries(model.seed('owner')));state.auth.admin=await auth.passwordHash('old-admin-password');state.matchSnapshotVersion=snapshot.version;let row={data:JSON.stringify(state),revision:0};
const env={DB:{prepare(sql){return {bind(...args){return {async first(){return structuredClone(row)},async run(){if(sql.startsWith('UPDATE')){if(args[2]!==row.revision)return {meta:{changes:0}};row={data:args[0],revision:row.revision+1};}return {meta:{changes:1}};}};}};}}};
const legacyImport=new Function('teams','mergeFixture',compile('app/legacy-import.ts')+';return importLegacy;')(model.teams,model.mergeFixture);
const {publicBranding,validateBranding}=await import('data:text/javascript,'+encodeURIComponent(ts.transpile(fs.readFileSync('app/venues.ts','utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022})));
const api=new Function('recordStrokes','toggleStrokeVerification','applyMatchSnapshot','publicBranding','validateBranding','importLegacy','env',...names,...authNames,'coursePreset',compile('app/api/cup/route.ts')+';return {GET,POST};')(stroke.recordStrokes,stroke.toggleStrokeVerification,applyMatchSnapshot,publicBranding,validateBranding,legacyImport,env,...names.map(k=>model[k]),...authNames.map(k=>auth[k]),coursePreset);
const request=(cookie='',token='',uid='')=>({headers:{...(cookie?{cookie}:{}),...(uid?{'oai-authenticated-user-id':uid}:{})},url:'https://example.test/api/cup?token='+token});
async function get(cookie='',token='',uid=''){const q=request(cookie,token,uid);const response=await api.GET(new Request(q.url,{headers:q.headers}));assert.equal(response.status,200);return response.json();}
async function post(body,cookie='',token='',uid=''){const q=request(cookie,token,uid);const response=await api.POST(new Request(q.url,{method:'POST',headers:{...q.headers,'Content-Type':'application/json'},body:JSON.stringify({revision:row.revision,...body})}));return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};}
const ok=r=>assert.equal(r.status,200,JSON.stringify(r.body));const denied=r=>assert.ok(r.status>=400,JSON.stringify(r.body));
let d=await get('','','owner');assert.equal(d.admin,false);assert.equal(d.canSetupAdmin,true);assert.equal(d.auth,undefined);assert.equal(d.owner,undefined);assert.equal(d.matches.length,3);
denied(await post({action:'settings',...d.settings},'','','owner'));
denied(await post({action:'admin-setup',password:'0427'},'','','intruder'));
for(const pin of ['123','12345','abcd'])denied(await post({action:'admin-setup',password:pin},'','','owner'));
let r=await post({action:'admin-setup',password:'0427'},'','','owner');ok(r);let admin=r.cookie;assert.ok(admin);assert.notEqual(JSON.parse(row.data).auth.admin.hash,'0427');
d=await get(admin);assert.equal(d.admin,true);assert.equal(d.auth,undefined);assert.equal(d.profiles[d.matches[0].a].account.credential,undefined);
denied(await post({action:'admin-setup',password:'0427'},'','','owner'));
denied(await post({action:'login',kind:'admin',password:'9999'}));
const team=model.teams[0],other=model.teams[3];
let rights={profile:true,roster:false,lineup:true,sign:true,verification:false,score:false,links:true};
ok(await post({action:'captain-account',team,username:'captain.one',password:'captain-test-password',permissions:rights},admin));
r=await post({action:'login',kind:'captain',username:'CAPTAIN.ONE',password:'captain-test-password'});ok(r);let captain=r.cookie;
d=await get(captain);assert.equal(d.captainTeam,team);assert.equal(d.admin,false);assert.equal(d.profiles[team].account,undefined);
denied(await post({action:'roster',team,players:[{name:'Test',hcp:54}]},captain));denied(await post({action:'settings',...d.settings},captain));
denied(await post({action:'profile',team:other,color:'#123456',secondary:'#123456',logo:''},captain));
ok(await post({action:'profile',team,color:'#123456',secondary:'#173c30',logo:''},captain));
for(const t of [team,other])ok(await post({action:'roster',team:t,players:JSON.parse(row.data).rosters[t].map(p=>({...p,group:'A'}))},admin));
const rules={holes:9,hcpMax:36,allowance:75,winPoints:2,drawPoints:1};
const planBase={action:'fixture',a:team,b:other,date:'2026-12-01T09:00:00Z',rules,verify:false,venue:'Kremstal',gapMinutes:8,startHole:1,combination:'AB'};
for(const n of [11,21])denied(await post({...planBase,formats:Array(n).fill('Einzel'),matchGroups:Array(n).fill('A')},admin));
denied(await post({...planBase,formats:Array(12).fill('Einzel'),matchGroups:Array(11).fill('A')},admin));
denied(await post({...planBase,formats:Array(12).fill('Einzel'),matchGroups:Array(12).fill('E')},admin));
denied(await post({...planBase,formats:Array(12).fill('Einzel'),matchGroups:Array(12).fill('A')},captain));
const allGroups=Array.from({length:20},(_,i)=>['A','B','C','D'][Math.floor(i/5)]);
ok(await post({...planBase,formats:Array(20).fill('Einzel'),matchGroups:allGroups},admin));
const planned=JSON.parse(row.data).fixtures.at(-1);
for(const t of [team,other])ok(await post({action:'roster',team:t,players:JSON.parse(row.data).rosters[t].map((p,i)=>({...p,group:allGroups[i]}))},admin));
const grouped=JSON.parse(row.data);
denied(await post({action:'lineup',fixtureId:planned.id,team,players:[...grouped.rosters[team]].reverse()},admin));
for(const t of [team,other])ok(await post({action:'lineup',fixtureId:planned.id,team:t,players:grouped.rosters[t]},admin));
assert.deepEqual(JSON.parse(row.data).matches.filter(m=>m.fixtureId===planned.id).map(m=>m.group),allGroups);
const groupedMatch=JSON.parse(row.data).matches.find(m=>m.fixtureId===planned.id);
denied(await post({action:'match-config',id:groupedMatch.id,playersA:[grouped.rosters[team][5]],playersB:[grouped.rosters[other][0]],date:groupedMatch.date},admin));
ok(await post({action:'match-config',id:groupedMatch.id,playersA:[grouped.rosters[team][0]],playersB:[grouped.rosters[other][0]],date:groupedMatch.date},admin));
ok(await post({...planBase,action:'fixture-update',fixtureId:planned.id,formats:Array(12).fill('Einzel'),matchGroups:Array(12).fill('A')},admin));
assert.equal(JSON.parse(row.data).matches.filter(m=>m.fixtureId===planned.id).length,0);
assert.deepEqual(JSON.parse(row.data).fixtures.find(f=>f.id===planned.id).lineups,{});
ok(await post({action:'fixture-delete',fixtureId:planned.id},admin));
for(const t of [team,other])ok(await post({action:'roster',team:t,players:JSON.parse(row.data).rosters[t].map(p=>({...p,group:'A'}))},admin));
console.log('Passed: 12–20 match limits, admin permissions, A–D groups, group-filtered lineups, generated match metadata and replanning.');
ok(await post({action:'fixture',a:team,b:other,date:'2026-11-01T09:00:00Z',formats:['Klassischer Vierer',...Array(11).fill('Einzel')],matchGroups:Array(12).fill('A'),rules,verify:true,venue:'Kremstal',gapMinutes:10,startHole:10,combination:'AB'},admin));
state=JSON.parse(row.data);const fixture=state.fixtures.at(-1);assert.equal(model.playerCount(fixture),13);
for(const t of [team,other])ok(await post({action:'lineup',fixtureId:fixture.id,team:t,players:state.rosters[t].slice(0,13)},admin));
state=JSON.parse(row.data);let matches=state.matches.filter(m=>m.fixtureId===fixture.id),m=matches[0];assert.equal(matches.length,12);assert.equal(m.holes.length,9);assert.equal(matches[1].date,'2026-11-01T09:10:00.000Z');assert.equal(model.holeNumber(m,0),10);assert.equal(model.roundCourse(m,coursePreset('AB')).si.length,9);assert.equal(model.teamAllowance([{hcp:54}],rules),13.5);
denied(await post({action:'verification',fixtureId:fixture.id,verify:false},captain));
let pa=m.playerA,pb=m.playerB;
ok(await post({action:'hole',id:m.id,hole:0,value:1},'',pa));state=JSON.parse(row.data);m=state.matches.find(x=>x.id===m.id);assert.equal(model.score(m).n,0);
ok(await post({action:'hole',id:m.id,hole:0,value:-1},'',pb));state=JSON.parse(row.data);m=state.matches.find(x=>x.id===m.id);assert.equal(model.comparison(m,0).status,'conflict');
for(const token of [pa,pb]){d=await get('',token);assert.equal(model.comparison(d.matches.find(x=>x.id===m.id),0).status,'conflict');}
ok(await post({action:'verification',fixtureId:fixture.id,verify:false},admin));
state=JSON.parse(row.data);m=state.matches.find(x=>x.id===m.id);assert.equal(m.verify,false);assert.equal(m.holes[0],null);
for(let i=0;i<5;i++)ok(await post({action:'hole',id:m.id,hole:i,value:1},'',pa));
state=JSON.parse(row.data);m=state.matches.find(x=>x.id===m.id);assert.equal(model.score(m).label,'5 & 4');assert.equal(model.fixtureSummary(state,fixture).a,2);assert.equal(model.fixtureSummary(state,fixture).ready,false);
denied(await post({action:'fixture-update',fixtureId:fixture.id,a:team,b:other,date:fixture.date,formats:['Einzel'],rules,venue:'Test',gapMinutes:0,startHole:1},admin));
denied(await post({action:'fixture-sign',fixtureId:fixture.id,side:'A',name:'Captain',signature:'data:image/png;base64,AA=='},captain));
const m2=matches[1];for(const m2 of matches.slice(1))for(let i=0;i<9;i++)ok(await post({action:'hole',id:m2.id,hole:i,value:0},'',m2.playerB));
state=JSON.parse(row.data);assert.equal(model.fixtureSummary(state,fixture).a,13);assert.equal(model.fixtureSummary(state,fixture).b,11);assert.equal(model.fixtureSummary(state,fixture).ready,true);
ok(await post({action:'fixture-sign',fixtureId:fixture.id,side:'A',name:'Captain',signature:'data:image/png;base64,AA=='},captain));
denied(await post({action:'hole',id:m.id,hole:0,value:0},'',pa));denied(await post({action:'verification',fixtureId:fixture.id,verify:true},admin));
// Preserve the release gate from the concurrently updated source.
d=await get(captain);const protectedMatch=d.matches.find(x=>x.id===m.id);assert.equal(protectedMatch.pb[0],'Aufstellung noch gesperrt');assert.equal(d.rosters[other].length,0);assert.ok(!d.fixtures.find(f=>f.id===fixture.id).lineups[other]);
ok(await post({action:'lineup-release',at:'2020-01-01T00:00:00Z'},admin));d=await get(captain);assert.equal(d.lineupRelease.released,true);assert.ok(d.matches.find(x=>x.id===m.id).pb[0]!=='Aufstellung noch gesperrt');
ok(await post({action:'lineup-release',at:null},admin));
// Destructive controls are admin-only and examples never touch real team data.
denied(await post({action:'fixture-delete',fixtureId:fixture.id},captain));
denied(await post({action:'match-delete',id:m.id}));
denied(await post({action:'demo-generate',day:'2026-12-15'},captain));
const originalProfiles=JSON.stringify(JSON.parse(row.data).profiles),originalRosters=JSON.stringify(JSON.parse(row.data).rosters);
ok(await post({action:'demo-generate',day:'2026-12-15'},admin));
state=JSON.parse(row.data);let samples=state.fixtures.filter(f=>f.demo&&model.viennaDay(f.date)==='2026-12-15');assert.equal(samples.length,3);assert.equal(state.matches.filter(m=>samples.some(f=>f.id===m.fixtureId)).length,48);assert.equal(new Set(samples.flatMap(f=>[f.a,f.b])).size,6);assert.equal(model.viennaDay(samples[0].date),'2026-12-15');assert.equal(samples[0].date,'2026-12-15T08:00:00.000Z');
denied(await post({action:'demo-generate',day:'2026-12-15'},admin));
ok(await post({action:'demo-clear'},admin));state=JSON.parse(row.data);assert.equal(state.fixtures.length,1);assert.equal(state.fixtures[0].id,fixture.id);assert.equal(state.matches.length,12);assert.equal(JSON.stringify(state.profiles),originalProfiles);assert.equal(JSON.stringify(state.rosters),originalRosters);
ok(await post({action:'demo-generate',day:'2026-12-15'},admin));state=JSON.parse(row.data);const sample=state.fixtures.find(f=>f.demo),sampleMatches=state.matches.filter(m=>m.fixtureId===sample.id),otherSample=state.fixtures.filter(f=>f.demo&&f.id!==sample.id).map(f=>f.id);
assert.equal(model.score(sampleMatches[0]).end,true);ok(await post({action:'match-delete',id:sampleMatches[0].id},admin));state=JSON.parse(row.data);const changed=state.fixtures.find(f=>f.id===sample.id);assert.equal(changed.formats.length,15);assert.equal(changed.lineups[changed.a].length,16);assert.equal(model.playerCount(changed),16);assert.deepEqual(state.matches.filter(m=>m.fixtureId===sample.id).map(m=>m.slot),Array.from({length:15},(_,i)=>i));
ok(await post({action:'fixture-delete',fixtureId:sample.id},admin));state=JSON.parse(row.data);assert.ok(!state.matches.some(m=>m.fixtureId===sample.id));assert.ok(otherSample.every(id=>state.fixtures.some(f=>f.id===id)));
// Deleting a match after aggregate signing invalidates that old signature.
ok(await post({action:'match-delete',id:m2.id},admin));state=JSON.parse(row.data);assert.deepEqual(state.fixtures.find(f=>f.id===fixture.id).signatures,{});assert.equal(model.fixtureSummary(state,state.fixtures.find(f=>f.id===fixture.id)).a,12);
ok(await post({action:'demo-clear'},admin));ok(await post({action:'fixture-delete',fixtureId:fixture.id},admin));state=JSON.parse(row.data);assert.equal(state.fixtures.length,0);assert.equal(state.matches.length,0);assert.equal(JSON.stringify(state.profiles),originalProfiles);
ok(await post({action:'demo-generate',day:'2026-07-15'},admin));state=JSON.parse(row.data);assert.equal(state.fixtures[0].date,'2026-07-15T07:00:00.000Z');
console.log('Passed: admin-only deletion of started/signed matches and duels, signature invalidation, sample deletion/regeneration, real data preservation, six-team examples and Vienna winter/summer dates.');
// Revoking rights invalidates existing sessions immediately.
ok(await post({action:'captain-account',team,username:'captain.one',password:'',permissions:{...rights,lineup:false}},admin));
d=await get(captain);assert.equal(d.captainTeam,null);
r=await post({action:'login',kind:'captain',username:'captain.one',password:'captain-test-password'});ok(r);captain=r.cookie;
denied(await post({action:'lineup',fixtureId:state.fixtures[0].id,team,players:[]},captain));
// The merge endpoint uses the same admin session and revision protection.
const transferSource={teams:[{id:'1',name:team}],players:[{id:'new',name:'Import Test',teamId:'1',hcp:54,group:'D'}],duels:[]};
denied(await post({action:'legacy-import',source:transferSource}));
denied(await post({action:'legacy-import',source:transferSource},captain));
const countBeforeImport=(await get(admin)).matches.length;
ok(await post({action:'legacy-import',source:transferSource},admin));
d=await get(admin);assert.equal(d.matches.length,countBeforeImport);assert.equal(d.rosters[team].find(p=>p.name==='Import Test').group,'D');
const revisionBeforeInvalidImport=row.revision;
denied(await post({action:'legacy-import',source:{...transferSource,players:[{...transferSource.players[0],hcp:'wrong'}]}},admin));
assert.equal(row.revision,revisionBeforeInvalidImport);
console.log('Passed: legacy import is admin-only, preserves existing matches and groups, rejects invalid input without saving.');
// Admin password change revokes older admin sessions; logout revokes the current one.
// Branding is public, but only an admin can update it. Existing duels are preserved.
const venueBefore=JSON.parse(row.data).fixtures.map(f=>({id:f.id,venue:f.venue,course:f.course}));
denied(await post({action:'branding',branding:{venueId:'wels',sponsorName:'',sponsorLogo:''}}));
for(const id of ['kremstal','herzog-tassilo','staerk-ansfelden','metzenhof','wels','linz-luftenberg',null]){
 ok(await post({action:'branding',branding:{venueId:id,sponsorName:'Sponsor',sponsorLogo:''}},admin));
 const publicData=await get();assert.equal(publicData.branding.venueId,id);
}
denied(await post({action:'branding',branding:{venueId:'unknown',sponsorName:'',sponsorLogo:''}},admin));
denied(await post({action:'branding',branding:{venueId:null,sponsorName:'',sponsorLogo:'https://untrusted.test/logo.svg'}},admin));
assert.deepEqual(JSON.parse(row.data).fixtures.map(f=>({id:f.id,venue:f.venue,course:f.course})),venueBefore);
console.log('Passed: admin-only venue settings, six clubs, clearing selection, public branding and preserved fixtures.');

// The source-data import is permission checked, and a one-time migration survives clearing.
denied(await post({action:'snapshot-load',day:'2026-12-10'}));
const preservedReal=JSON.parse(row.data).fixtures.filter(f=>!f.demo).map(f=>f.id);
ok(await post({action:'snapshot-load',day:'2026-12-10'},admin));
d=await get();let sourceMatches=d.matches.filter(m=>m.snapshotVersion);assert.equal(sourceMatches.length,81);assert.equal(sourceMatches.filter(m=>!model.score(m).end).length,41);assert.equal(sourceMatches.filter(m=>model.score(m).end).length,40);assert.ok(sourceMatches[0].pa[0]!=='Aufstellung noch gesperrt');
for(const id of preservedReal)assert.ok(d.fixtures.some(f=>f.id===id));
const unmarked=JSON.parse(row.data);delete unmarked.matchSnapshotVersion;row.data=JSON.stringify(unmarked);
d=await get();assert.equal(d.matches.filter(m=>m.snapshotVersion).length,81);assert.equal(JSON.parse(row.data).matchSnapshotVersion,snapshot.version);
ok(await post({action:'demo-clear'},admin));d=await get();assert.equal(d.matches.filter(m=>m.snapshotVersion).length,0);
console.log('Passed: screenshot API import, admin-only reload, public demo names, 41 live / 40 final, existing duels retained, one-time migration and persistent clearing.');

// Independent player tokens can report and toggle only their own match.
const rawState=JSON.parse(row.data),rawFixture={id:'raw-fixture',a:model.teams[0],b:model.teams[1],formats:['Einzel'],lineups:{},signatures:{},date:'2026-12-10T09:00:00Z'};rawState.fixtures.push(rawFixture);
const rawMatch={id:'raw-strokes',fixtureId:rawFixture.id,a:rawFixture.a,b:rawFixture.b,pa:['Test A'],pb:['Test B'],playersA:[{hcp:0}],playersB:[{hcp:0}],format:'Einzel',totalHoles:18,holes:Array(18).fill(null),entries:{A:Array(18).fill(null),B:Array(18).fill(null)},verify:true,playerA:'raw-a-token',playerB:'raw-b-token',date:'2026-12-10T09:00:00Z'};
rawFixture.signatures={};rawState.matches.push(rawMatch);row.data=JSON.stringify(rawState);
const report={a:5,b:6,giveA:0,giveB:0};
denied(await post({action:'stroke-entry',id:rawMatch.id,side:'A',hole:0,report}));
denied(await post({action:'match-verification',id:rawMatch.id,verify:false}));
ok(await post({action:'stroke-entry',id:rawMatch.id,side:'B',hole:0,report},'','raw-a-token'));
let raw=(await get('','raw-a-token')).matches.find(m=>m.id===rawMatch.id);assert.equal(raw.holes[0],null);assert.equal(raw.strokeReports.B[0],null);assert.equal(raw.entries.A[0],1);
// Same winner but different raw values must still be a conflict.
ok(await post({action:'stroke-entry',id:raw.id,hole:0,report:{...report,b:7}},'','raw-b-token'));
raw=(await get()).matches.find(m=>m.id===raw.id);assert.equal(model.comparison(raw,0).status,'conflict');assert.equal(raw.holes[0],null);
ok(await post({action:'match-verification',id:raw.id,verify:false},'','raw-a-token'));
raw=(await get()).matches.find(m=>m.id===raw.id);assert.equal(raw.holes[0],1);assert.equal(raw.verify,false);assert.equal(raw.strokeReports.B[0].b,7);
ok(await post({action:'match-verification',id:raw.id,verify:true},'','raw-b-token'));
raw=(await get()).matches.find(m=>m.id===raw.id);assert.equal(raw.holes[0],null);assert.equal(model.comparison(raw,0).status,'conflict');
ok(await post({action:'stroke-entry',id:raw.id,hole:0,report},'','raw-b-token'));
raw=(await get()).matches.find(m=>m.id===raw.id);assert.equal(raw.holes[0],1);assert.equal(model.comparison(raw,0).status,'agreed');
denied(await post({action:'stroke-entry',id:raw.id,hole:1,report:{...report,a:0}},'','raw-a-token'));
denied(await post({action:'stroke-entry',id:raw.id,hole:18,report},'','raw-a-token'));
const lockedRaw=JSON.parse(row.data);lockedRaw.fixtures.find(f=>f.id===rawFixture.id).signatures={A:{name:'Signed'}};row.data=JSON.stringify(lockedRaw);
denied(await post({action:'stroke-entry',id:raw.id,hole:0,report},'','raw-a-token'));
denied(await post({action:'match-verification',id:raw.id,verify:false},'','raw-b-token'));
console.log('Passed: raw stroke comparison across player sessions, same-winner conflicts, per-match toggle by players, preserved reports, correction, authorization, input validation and signed fixture locks.');

ok(await post({action:'admin-pin',password:'0809'},admin));assert.equal((await get(admin)).admin,false);
r=await post({action:'login',kind:'admin',password:'0809'});ok(r);admin=r.cookie;ok(await post({action:'logout'},admin));assert.equal((await get(admin)).admin,false);
for(let i=0;i<8;i++)denied(await post({action:'login',kind:'admin',password:'9999'}));denied(await post({action:'login',kind:'admin',password:'0809'}));
for(let i=0;i<120;i++)denied(await post({action:'login',username:'flood'+i,password:'wrong-password'}));denied(await post({action:'login',kind:'admin',password:'0809'}));assert.ok(Object.keys(JSON.parse(row.data).auth.failures).length<=8,'failed logins must not grow without bound');
console.log('Passed: PIN setup/login/logout, hashed credentials, session revocation, captain permissions, private fields, variable match/player counts, staggered starts, 9-hole scoring, configurable handicaps/points, optional reconciliation, shared standings, fixture signing/lock, and login attempt limits.');

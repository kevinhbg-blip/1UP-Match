import snapshot from '../data/match-snapshot.json';
import {coursePreset} from './courses';
import {viennaDay} from './model';

export const snapshotVersion=snapshot.version;
export const snapshotNotice='Demo mit den Spielern und Endergebnissen aus deinen Bildern. 41 von 81 Matches laufen, 40 sind beendet. Die Lochverläufe sind simuliert; das Originaldatum ist nicht angegeben.';

export function snapshotHoles(result:string,winner:string,index:number,live=index%2===0):(number|null)[]{
 const [margin,left]=winner==='D'?[0,0]:result.split(' & ').map(Number);
 const total=18-left,played=live?Math.min(total-2,4+index%9):total,sign=winner==='B'?-1:1;
 return Array.from({length:18},(_,i)=>i>=played?null:(sign*(Math.floor((i+1)*margin/total)-Math.floor(i*margin/total))||0));
}
function localStart(day:string,time:string){
 const probe=new Date(day+'T12:00:00Z');
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vienna',hour:'2-digit',hourCycle:'h23'}).format(probe));
 return new Date(Date.parse(day+'T'+time+':00Z')-(hour-12)*3600000).toISOString();
}
// One-time migration. Preserve all real duels, accounts, logos and member edits.
// Clearing the sample later deliberately keeps the version marker, so it stays cleared.
export function applyMatchSnapshot(s:any,day=viennaDay(),reload=false){
 if(!reload&&s.matchSnapshotVersion===snapshotVersion)return false;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day+'T12:00:00Z').toISOString().slice(0,10)!==day)throw Error('Gültigen Demo-Spieltag wählen.');
 const obsolete=new Set(s.fixtures.filter((f:any)=>f.snapshotVersion||(!s.matchSnapshotVersion&&f.demo)).map((f:any)=>f.id));
 s.fixtures=s.fixtures.filter((f:any)=>!obsolete.has(f.id));
 s.matches=s.matches.filter((m:any)=>!obsolete.has(m.fixtureId));
 const key=(name:string)=>name.toLocaleLowerCase('de-AT').trim();
 const rosters=snapshot.players as Record<string,any[]>;
 const convert=(team:string,id:number)=>{
  const raw=rosters[team].find(p=>p.id===id)!;
  return {name:raw.name,hcp:raw.hcp??36,...(raw.hcp===null?{hcpUnverified:true,sourceHcp:raw.sourceHcp}:{}),snapshotMember:true};
 };
 for(const [team,list] of Object.entries(rosters)){
  s.rosters[team]??=[];
  const referenced=new Set(s.matches.flatMap((m:any)=>[...(m.playersA||[]),...(m.playersB||[])].map((p:any)=>key(p.name))));
  const dummyNames=['Max Muster','Anna Berger','Lukas Huber','Julia Gruber','Thomas Wagner','Sarah Steiner','Michael Hofer','Laura Leitner','Florian Bauer','Lisa Mayr','David Pichler','Eva Moser','Daniel Fuchs','Nina Eder','Markus Wolf','Sophie Maier','Paul Schwarz','Marie Auer','Felix Lang','Clara Winter'];
  s.rosters[team]=s.rosters[team].filter((p:any)=>{const i=dummyNames.indexOf(p.name),unchanged=i>=0&&p.id==='demo-'+i&&p.hcp===Math.round((4+i*1.7)*10)/10;return !unchanged||referenced.has(key(p.name));});
  for(const raw of list){
   const existing=s.rosters[team].find((p:any)=>key(p.name)===key(raw.name));
   if(!existing)s.rosters[team].push({id:crypto.randomUUID(),...convert(team,raw.id),group:''});
  }
 }
 let index=0;
 for(const source of snapshot.fixtures){
  const id='snapshot-'+source.id,rules={holes:18,hcpMax:36,allowance:75,winPoints:1,drawPoints:.5},course=coursePreset('AB');
  const f:any={id,a:source.a,b:source.b,date:localStart(day,source.matches[0].time),formats:source.matches.map(m=>m.format),lineups:{[source.a]:[],[source.b]:[]},rules,course,venue:'Golf Resort Kremstal',verify:false,startHole:1,gapMinutes:0,signatures:{},demo:true,snapshotVersion,sourceFile:source.sourceFile,sourceTotal:source.sourceTotal,sourceDate:null};
  s.fixtures.push(f);
  for(const row of source.matches){
   const playersA=row.a.map(id=>convert(source.a,id)),playersB=row.b.map(id=>convert(source.b,id)),holes=snapshotHoles(row.result,row.winner,index++);
   f.lineups[source.a].push(...playersA);f.lineups[source.b].push(...playersB);
   s.matches.push({id:id+'-'+row.slot,fixtureId:id,slot:row.slot,a:f.a,b:f.b,pa:playersA.map(p=>p.name),pb:playersB.map(p=>p.name),playersA,playersB,format:row.format,date:localStart(day,row.time),startHole:row.startHole,totalHoles:18,holes,entries:{A:[...holes],B:[...holes]},rules:{...rules},course,verify:false,venue:f.venue,signatures:{},playerA:crypto.randomUUID(),playerB:crypto.randomUUID(),demo:true,snapshotVersion,simulatedHoles:true,sourceResult:{label:row.result,winner:row.winner},hcpNote:[...playersA,...playersB].some((p:any)=>p.hcpUnverified)?'Wolfgang Bärenthaler: In der Vorlage steht −57. Für die Demo wird vorläufig Rechen-HCP 36 verwendet; tatsächliches Handicap bitte korrigieren.':undefined});
  }
 }
 s.matchSnapshotVersion=snapshotVersion;s.demo=true;
 return true;
}

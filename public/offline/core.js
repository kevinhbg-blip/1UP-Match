(function(root){
"use strict";
const GROUPS=["A","B","C","D"],FORMATS=["Klassischer Vierer","Fourball","Einzel"];
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const clone=x=>JSON.parse(JSON.stringify(x));
function initial(){return {version:2,teams:["Golden Youngstars","Greens","Red Hot Chillis","OG’s","Bachspin","Blackies"].map((name,i)=>({id:String(i+1),name,color:["#5d9a73","#537ea8","#b75a52","#c9a83d","#8366a8","#303936"][i],captain:["Kevin Hinterberger","Thomas Schober","Viktor Antal","Günter Obermair","Christian Butz","Georg Marchgraber"][i]})),players:[],duels:[],events:[],messages:[],photos:[],sponsors:[],config:{vierer:1,fourball:0,einzel:1,hcpEinzelPct:75,hcpDoppelPct:75,nennlisteUrl:""},nennliste:null}}
function normalize(raw){
if(!raw||!Array.isArray(raw.teams)||!Array.isArray(raw.players))throw Error("Ungültige Sicherung: Teams oder Spieler fehlen.");
const s={...initial(),...clone(raw),version:2};
s.teams=s.teams.map(t=>({id:String(t.id),name:String(t.name||"Team"),color:/^#[0-9a-f]{6}$/i.test(t.color)?t.color:"#28584a",captain:String(t.captain||""),logo:validLogo(t.logo)?t.logo:""}));
s.players=s.players.map(p=>Array.isArray(p)?{id:uid(),name:String(p[0]),teamId:String(p[1]),hcp:String(p[2]),status:p[3]||"Aktiv",role:p[4]||"Mitglied",club:p[5]||"",group:GROUPS.includes(p[6])?p[6]:""}:{...p,id:String(p.id||uid()),teamId:String(p.teamId),group:GROUPS.includes(p.group)?p.group:""});
s.config={...initial().config,...s.config};
if(raw.config?.viererMatches!==undefined){s.config.vierer=raw.config.viererEnabled===false?0:raw.config.viererMatches;s.config.einzel=raw.config.einzelMatches||1}
if(!Array.isArray(raw.duels)){
s.duels=[];const groups=new Map();
(raw.matches||[]).forEach(m=>{const k=m.duelId||m.enc||"Bestehendes Duell";if(!groups.has(k)){const names=(m.enc||"").split(" vs. ");const find=(id,n,fallback)=>s.teams.find(t=>t.id===String(id))?.id||s.teams.find(t=>t.name===n)?.id||s.teams[fallback]?.id;groups.set(k,{id:uid(),teamAId:find(m.teamAId,names[0],0),teamBId:find(m.teamBId,names[1],1),label:m.enc||"",date:"",signatures:{},matches:[]});s.duels.push(groups.get(k))}
groups.get(k).matches.push({id:String(m.id),group:m.group||"A",format:m.format==="Foursome"?"Klassischer Vierer":m.format,playerA:[],playerB:[],legacyA:m.a,legacyB:m.b,holes:(m.holes||Array(18).fill(0)).map(v=>v===1||v===-1?v:0),played:(m.holes||Array(18).fill(0)).map(v=>v!==0),status:m.status==="Beendet"?"done":m.status==="LIVE"?"live":"pending"})});
}
s.duels=s.duels.map(d=>({...d,id:String(d.id),teamAId:String(d.teamAId),teamBId:String(d.teamBId),signatures:d.signatures||{},matches:(d.matches||[]).map(m=>({...m,id:String(m.id),group:m.snapshotVersion?"":GROUPS.includes(m.group)?m.group:"A",playerA:(m.playerA||[]).map(String),playerB:(m.playerB||[]).map(String),holes:Array.from({length:18},(_,i)=>[1,-1].includes(m.holes?.[i])?m.holes[i]:0),played:Array.from({length:18},(_,i)=>m.played?.[i]??(m.holes?.[i]!==0&&m.holes?.[i]!==undefined)),status:["pending","live","done"].includes(m.status)?m.status:"pending"}))}));
s.events=(s.events||[]).map((e,i)=>Array.isArray(e)?{id:String(i),title:e[1],date:"",time:e[0],location:e[3],rsvp:false}:{...e,id:String(e.id)});
s.messages=(s.messages||[]).map(m=>typeof m==="string"?{id:uid(),text:m,channel:"team",teamId:s.teams[0]?.id,author:"Import",at:""}:m);
s.photos=Array.isArray(s.photos)?s.photos:[];s.sponsors=(Array.isArray(s.sponsors)?s.sponsors:[]).map(p=>({id:String(p.id||uid()),name:String(p.name||""),text:String(p.text||""),url:safeSponsorUrl(p.url),logo:validLogo(p.logo)?p.logo:"",active:p.active!==false}));return s;
}
const drive=m=>!m.snapshotVersion&&m.format==="Klassischer Vierer"&&m.group!=="A";
const started=m=>m.status!=="pending"||m.played.some(Boolean);
function newMatch(group,format){return {id:uid(),group,format,playerA:[],playerB:[],holes:Array(18).fill(0),played:Array(18).fill(false),status:"pending"}}
function configure(d,groups,counts){
let kept=0;const retained=d.matches.filter(started);
for(const m of retained){const target=groups.includes(m.group)?Number(counts[m.format]||0):0;if(!target||retained.filter(x=>x.group===m.group&&x.format===m.format).indexOf(m)>=target)kept++}
for(const m of d.matches.filter(m=>!started(m))){const target=groups.includes(m.group)?Number(counts[m.format]||0):0;const num=retained.filter(x=>x.group===m.group&&x.format===m.format).length;if(num<target)retained.push(m)}
for(const g of groups)for(const f of FORMATS){const count=retained.filter(m=>m.group===g&&m.format===f).length;for(let i=count;i<counts[f];i++)retained.push(newMatch(g,f))}
d.matches=retained;d.signatures={};return kept;
}
function score(m){const total=m.totalHoles||m.holes.length||18;let diff=0,played=0;for(let i=0;i<total;i++){if(!m.played?.[i])break;diff+=m.holes[i]||0;played++;if(Math.abs(diff)>total-played)break;}const remaining=total-played,autoFinished=played===total||Math.abs(diff)>remaining,end=m.status==='done'||autoFinished,dormie=!end&&played>0&&Math.abs(diff)===remaining;return {diff,played,remaining,end,autoFinished,dormie,winnerSide:diff===0?null:diff>0?'A':'B',text:played===0?'Noch nicht gestartet':diff===0?(end?'Geteilt':'All Square'):end?(Math.abs(diff)>remaining&&remaining>0?Math.abs(diff)+' & '+remaining:Math.abs(diff)+' UP'):Math.abs(diff)+' UP · '+(diff>0?'Team A':'Team B')}}
function settleMatch(m){const s=score(m);if(s.autoFinished){m.status='done';m.finishedAt??=new Date().toISOString();for(let i=s.played;i<m.holes.length;i++){m.played[i]=false;m.holes[i]=0;for(const k of ['A','B']){if(m.entries?.[k])m.entries[k][i]=null;if(m.strokeReports?.[k])m.strokeReports[k][i]=null;}}}else if(m.status!=='done'){m.status=m.played.some(Boolean)||m.strokeReports?'live':'pending';delete m.finishedAt;}return s;}

function points(m){if(m.status!=="done")return [0,0];const {diff}=score(m);return diff>0?[1,0]:diff<0?[0,1]:[.5,.5]}
function duelScore(d){return d.matches.reduce((a,m)=>{const p=points(m);return [a[0]+p[0],a[1]+p[1]]},[0,0])}
function leaderboard(s){return s.teams.map(t=>({...t,points:s.duels.reduce((sum,d)=>{const p=duelScore(d);return sum+(d.teamAId===t.id?p[0]:d.teamBId===t.id?p[1]:0)},0)})).sort((a,b)=>b.points-a.points)}
function handicap(v,pct){const n=Number(String(v).replace(",","."));return String(v).trim()!==""&&Number.isFinite(n)?Math.round(Math.min(n,36)*pct/100):"–"}
function parseCSV(text){
const first=text.split(/\r?\n/)[0],sep=first.includes("\t")?"\t":first.includes(";")?";":",";
const rows=[];let row=[],cell="",quote=false;
for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quote&&text[i+1]==='"'){cell+='"';i++}else quote=!quote}else if(c===sep&&!quote){row.push(cell.trim());cell=""}else if((c==="\n"||c==="\r")&&!quote){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell=""}else cell+=c}
if(quote)throw Error("Nicht geschlossenes Anführungszeichen in CSV.");row.push(cell.trim());if(row.some(Boolean))rows.push(row);if(!rows.length)return [];
const h=rows[0].map(c=>c.toLowerCase()),header=h.some(c=>/^(name|spieler|vorname|nachname|club|klub|hcp|handicap|gruppe|team)$/.test(c));
const col=(re,def)=>header?h.findIndex(c=>re.test(c)):def;
const ni=col(/^(name|spieler)$/,0),vi=col(/^vorname$/,-1),li=col(/^nachname$/,-1),ci=col(/^(club|klub|verein)$/,1),hi=col(/^(hcp|handicap|vorgabe)$/,2),gi=col(/^gruppe$/,-1),ti=col(/^team$/,-1);
return rows.slice(header?1:0).map(r=>({name:vi>=0||li>=0?((r[vi]||"")+" "+(r[li]||"")).trim():r[ni]||"",club:r[ci]||"",hcp:r[hi]||"",group:(r[gi]||"").toUpperCase(),team:r[ti]||""})).filter(r=>r.name);
}

function safeSponsorUrl(value){try{const url=new URL(value);return ["https:","http:"].includes(url.protocol)?url.href:""}catch{return ""}}
function validLogo(value){return typeof value==="string"&&value.length<=400000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)}
function populateDemoPlayers(s){
if(s.demoRosterVersion===1)return false;
const first=["Lukas","Anna","Felix","Sophie","Maximilian","Laura","Julian","Marie","Tobias","Emma","Florian","Katharina","Daniel","Leonie","Simon","Clara","David","Johanna","Leon","Lena","Matthias","Theresa","Paul","Hannah","Sebastian","Elisa","Moritz","Marlene","Alexander","Valerie","Jonas","Carina","Fabian","Nora","Philipp","Luisa","Benedikt","Sarah","Niklas","Julia","Vincent","Amelie"];
const last=["Bergmann","Waldner","Sonnleitner","Feldhofer","Steinberger","Auer","Lindner","Hartmann","Brunner","Kirchner","Eichler","Winter","Huber","Seidl","Kogler","Reiter","Brandl","Leitner","Fuchs","Hofer","Stadler","Winkler","Moser","Gruber","Eder","Schuster","Bauer","Keller","Wagner","Baumgartner","Neumann","Franke","Berger","Albrecht","Wieser","Schmid","Kramer","Thaler","Koller","Engel","Riedl","Forster","Fischer"];
const names=new Set(s.players.map(p=>p.name.toLowerCase())),ids=new Set(s.players.map(p=>p.id));
s.teams.forEach((t,ti)=>{const target=[32,34,36,38,33,35][ti%6],count=s.players.filter(p=>p.teamId===t.id).length;
for(let j=count;j<target;j++){let n=ti*41+j,name;do{name=first[n%first.length]+" "+last[Math.floor(n/first.length)%last.length];n++}while(names.has(name.toLowerCase()));names.add(name.toLowerCase());
const g=Math.min(3,Math.floor(j*4/target)),pos=(j*4/target)%1,hcp=([1.2,8.5,16.1,25.2][g]+pos*[6.5,6.9,8.2,14.5][g]).toFixed(1);
let id="demo-"+t.id+"-"+j;while(ids.has(id))id+="-x";ids.add(id);
s.players.push({id,name,teamId:t.id,hcp,status:"Aktiv",role:"Mitglied",club:"Golfclub Sonnental (fiktiv)",group:GROUPS[g],demo:true});
}});
s.demoRosterVersion=1;return true;
}


// Add the user-provided field once, preserving edited matches and real club data.
function applyMatchSnapshot(s,day,reload=false){
const snapshot=typeof module!=="undefined"?require("./match-snapshot-data.js"):root.CupMatchSnapshot;
if(!snapshot||!reload&&s.matchSnapshotVersion===snapshot.version)return false;
day=day||new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Vienna"});
if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day+"T12:00:00Z").toISOString().slice(0,10)!==day)throw Error("Gültigen Demo-Spieltag wählen.");
const key=v=>String(v).toLocaleLowerCase("de-AT").replace(/[’'\s.]/g,"");
const aliases={redhotchillis:"redhotchilis",bachspin:"backspin"};
const teamKey=v=>aliases[key(v)]||key(v),mapped={};
for(const name of Object.keys(snapshot.players)){let t=s.teams.find(t=>teamKey(t.name)===key(name));if(!t){t={id:uid(),name,color:"#28584a",captain:""};s.teams.push(t)}mapped[name]=t.id;}
// Only the explicitly identified screenshot samples are replaced by a manual reload.
s.duels=s.duels.filter(d=>!d.snapshotVersion);
const used=new Set(s.duels.flatMap(d=>d.matches.flatMap(m=>[...m.playerA,...m.playerB])));
s.players=s.players.filter(p=>!p.demo||used.has(p.id));
const member={};
for(const [name,list] of Object.entries(snapshot.players))for(const raw of list){
const teamId=mapped[name];let p=s.players.find(p=>p.teamId===teamId&&key(p.name)===key(raw.name));
if(!p){p={id:"snapshot-"+key(name)+"-"+raw.id,name:raw.name,teamId,hcp:raw.hcp===null?"":String(raw.hcp),status:"Aktiv",role:"Mitglied",club:"Golf Resort Kremstal",group:"",snapshotMember:true,...(raw.hcp===null?{hcpNote:raw.hcpNote,sourceHcp:raw.sourceHcp}:{})};s.players.push(p);}
member[name+":"+raw.id]=p.id;
}
let index=0;
for(const fixture of snapshot.fixtures){
const d={id:"snapshot-"+fixture.id,teamAId:mapped[fixture.a],teamBId:mapped[fixture.b],date:day,signatures:{},snapshotVersion:snapshot.version,sourceTotal:fixture.sourceTotal,sourceFile:fixture.sourceFile,matches:[]};
for(const row of fixture.matches){
const live=index%2===0,[margin,left]=row.winner==="D"?[0,0]:row.result.split(" & ").map(Number),total=18-left,played=live?Math.min(total-2,4+index%9):total,sign=row.winner==="B"?-1:1;
const holes=Array.from({length:18},(_,i)=>i>=played?0:(sign*(Math.floor((i+1)*margin/total)-Math.floor(i*margin/total))||0));
d.matches.push({id:d.id+"-"+row.slot,group:"",format:row.format,playerA:row.a.map(id=>member[fixture.a+":"+id]),playerB:row.b.map(id=>member[fixture.b+":"+id]),holes,played:Array.from({length:18},(_,i)=>i<played),status:live?"live":"done",startHole:row.startHole,time:row.time,snapshotVersion:snapshot.version,simulatedHoles:true,sourceResult:{label:row.result,winner:row.winner},hcpA:row.a.map(id=>snapshot.players[fixture.a].find(p=>p.id===id).hcp),hcpB:row.b.map(id=>snapshot.players[fixture.b].find(p=>p.id===id).hcp)});index++;
}
s.duels.push(d);
}
s.matchSnapshotVersion=snapshot.version;return true;
}


function matchTiming(m,now=Date.now()){
 const played=Array.isArray(m.played)?m.played.filter(Boolean).length:Number(m.played)||0;
 const total=Number(m.totalHoles)||18,ended=m.status==='done';
 const startHole=Number.isInteger(m.startHole)&&m.startHole>=1&&m.startHole<=18?m.startHole:1;
 const last=Array.isArray(m.played)?m.played.lastIndexOf(true):played-1;
 const offset=ended?Math.max(0,last):Math.min(last+1,total-1);
 const hole=(startHole-1+offset)%18+1;
 const stamp=(v)=>typeof v==='string'&&v.trim()?Date.parse(v):NaN;
 const actual=stamp(m.startedAt),finished=stamp(m.finishedAt),scheduled=stamp(m.date);
 const start=Number.isFinite(actual)?actual:scheduled;
 const startTime=Number.isFinite(actual)?new Date(actual).toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'}):/^\d{2}:\d{2}$/.test(m.time||'')?m.time:Number.isFinite(start)?new Date(start).toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'}):'–';
 let elapsed=null,mode='unknown';
 if(m.simulatedHoles){elapsed=played*12*60000;mode='demo';}
 else if(Number.isFinite(actual)&&(!ended||Number.isFinite(finished))){elapsed=Math.max(0,(ended?finished:now)-actual);mode='actual';}
 const minutes=elapsed===null?null:Math.floor(elapsed/60000);
 const duration=minutes===null?'–':`${Math.floor(minutes/60)}:${String(minutes%60).padStart(2,'0')} h`;
 return {hole,played,total,ended,startTime,startLabel:Number.isFinite(actual)||m.simulatedHoles?'Start':'Start (Plan)',duration,durationMode:mode,durationLabel:mode==='demo'?'Dauer (ca.)':'Dauer',holeLabel:ended?`Beendet · Loch ${hole}`:played||m.status==='live'?`Loch ${hole}`:`Startloch ${hole}`};
}

// Shared stroke-report rules (mirrors app/stroke-input.ts).
function validStrokeReport(r){return r&&[r.a,r.b].every(v=>v==='X'||Number.isInteger(v)&&v>=1&&v<=30)&&[r.giveA,r.giveB].every(v=>Number.isInteger(v)&&v>=0&&v<=10);}
function strokeWinner(r){if(!validStrokeReport(r))throw Error('Schläge 1–30 oder X und Vorgaben 0–10 eingeben.');if(r.a==='X'&&r.b==='X')return 0;if(r.a==='X')return -1;if(r.b==='X')return 1;const a=r.a-r.giveA,b=r.b-r.giveB;return a===b?0:a<b?1:-1;}
function strokeComparison(m,i){const a=m.strokeReports?.A?.[i]??null,b=m.strokeReports?.B?.[i]??null;if(!a&&!b)return null;return {a,b,status:m.verify===false?'direct':!a||!b?'pending':['a','b','giveA','giveB'].every(k=>a[k]===b[k])?'agreed':'conflict'};}
function strokeArrays(m){const n=m.holes.length;m.entries??={A:m.holes.map((v,i)=>m.played&&!m.played[i]?null:v),B:m.holes.map((v,i)=>m.played&&!m.played[i]?null:v)};m.strokeReports??={A:Array(n).fill(null),B:Array(n).fill(null)};}
function recordStrokes(m,side,hole,report){if(!['A','B'].includes(side)||!Number.isInteger(hole)||hole<0||hole>=m.holes.length||!validStrokeReport(report))throw Error('Ungültige Spielereingabe.');strokeArrays(m);m.strokeReports[side][hole]={a:report.a,b:report.b,giveA:report.giveA,giveB:report.giveB};const winner=strokeWinner(report);m.entries[side][hole]=winner;const c=strokeComparison(m,hole);if(m.verify===false)m.holes[hole]=winner;else m.holes[hole]=c?.status==='agreed'?winner:null;return c;}
function toggleStrokeVerification(m,value,side){if(typeof value!=='boolean'||!['A','B'].includes(side))throw Error('Ungültiger Abgleich.');strokeArrays(m);m.verify=value;for(let i=0;i<m.holes.length;i++){const c=strokeComparison(m,i);if(!value){const r=m.strokeReports[side][i]||m.strokeReports[side==='A'?'B':'A'][i];if(r)m.holes[i]=strokeWinner(r);else if(m.holes[i]===null)m.holes[i]=m.entries[side][i]??m.entries[side==='A'?'B':'A'][i]??null;}else if(c)m.holes[i]=c.status==='agreed'?strokeWinner(c.a):null;else {const a=m.entries.A[i],b=m.entries.B[i];m.holes[i]=a!==null&&a===b?a:null;}}}

const api={settleMatch,validStrokeReport,strokeWinner,strokeComparison,strokeArrays,recordStrokes,toggleStrokeVerification,matchTiming,applyMatchSnapshot,safeSponsorUrl,populateDemoPlayers,validLogo,GROUPS,FORMATS,uid,clone,initial,normalize,drive,started,newMatch,configure,score,points,duelScore,leaderboard,handicap,parseCSV};
if(typeof module!=="undefined")module.exports=api;else root.Cup=api;
})(globalThis);


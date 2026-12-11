'use client';
import {score,comparison,hcpLabel} from './model';
import {matchTiming} from './match-timing';
import {Badge} from './team-management';
export default function LiveMatchCard({match:m,data,open,now=Date.now(),index=0}:any){
 const s=score(m),started=s.n>0||Object.values(m.entries||{}).some((hs:any)=>hs.some((h:any)=>h!==null));
 const timing=matchTiming({...m,played:s.n,status:s.end?'done':started?'live':'pending'},now);
 const win=m.rules?.winPoints??1,draw=m.rules?.drawPoints??.5;
 const points=[s.end?(s.d>0?win:s.d===0?draw:0):0,s.end?(s.d<0?win:s.d===0?draw:0):0];
 const conflict=m.holes.some((_:any,i:number)=>comparison(m,i).status==='conflict');
 const label=s.end?points.map(v=>v.toLocaleString('de-AT')).join(' : '):s.n?s.d?`${Math.abs(s.d)} UP`:'A.S.':'–';
 function side(k:string){const names=k==='A'?m.pa:m.pb;return <span className={'live-card-side side-'+k+(s.d!==0&&(s.d>0?k==='A':k==='B')?' leading':'')}><Badge team={k==='A'?m.a:m.b} profiles={data.profiles}/><span className="live-card-names">{names.map((name:string,i:number)=>{const p=m[k==='A'?'playersA':'playersB']?.[i];return <span key={i}>{name}<small>HCP {p?.hcpUnverified?'unklar':typeof p?.hcp==='number'?hcpLabel(p.hcp).replace('.',','):'–'}</small></span>})}{s.end&&s.d!==0&&s.winnerSide===k&&<span className="winner-trophy" role="img" aria-label="Match gewonnen">🏆</span>}</span></span>}
 return <button className={'boardmatch live-match-card '+(s.end?'decided '+(s.d>0?'sideA':s.d<0?'sideB':'tied'):'')} onClick={()=>open(m)} aria-label={`Match ${index+1}: ${m.pa.join(' & ')} gegen ${m.pb.join(' & ')}, ${label}, ${timing.holeLabel}, Start ${timing.startTime}, ${timing.durationLabel} ${timing.duration}`}>
  <span className="live-card-top"><span>{m.format}{m.group?' · Gruppe '+m.group:''}</span><span className={conflict?'conflicttext':''}>{conflict?'Abgleich offen':s.end?'Beendet':started?'Live':'Geplant'}</span></span>
  <span className="live-card-versus">{side('A')}<span className="live-card-score"><strong>{label}</strong><small>{s.end?<>{s.label}{s.d!==0&&<span className="winner-trophy" role="img" aria-label="Match gewonnen"> 🏆</span>}</>:'Matchplay'}</small></span>{side('B')}</span>
  <span className="live-card-info"><span><b>{timing.holeLabel}</b><small>{timing.played}/{timing.total} gespielt</small></span><span><small>{timing.startLabel}</small><b>{timing.startTime}</b></span><span title={timing.durationMode==='demo'?'Demo-Schätzung: zwölf Minuten pro abgeschlossenem Loch.':timing.durationMode==='unknown'?'Tatsächliche Start- oder Endzeit wurde noch nicht erfasst.':'Gemessen ab der ersten Spieleingabe.'}><small>{timing.durationLabel}</small><b>{timing.duration}</b>{timing.durationMode==='demo'&&<small>Demo</small>}</span></span>
 </button>;
}

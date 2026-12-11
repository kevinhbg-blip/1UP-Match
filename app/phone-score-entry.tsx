'use client';
import {useState,useRef} from 'react';
import {Badge} from './team-management';
import {score,matchAllocation,holeNumber} from './model';
import {strokeComparison,strokeWinner} from './stroke-input';
export default function PhoneScoreEntry({match:m,action,busy,locked=false,profiles}:any){
 const [side,S]=useState('A'),[hole,H]=useState(0),drafts=useRef<Record<string,any>>({});
 const actor=m.role==='admin'?side:m.role==='playerA'?'A':m.role==='playerB'?'B':null;
 const result=score(m),c:any=strokeComparison(m,hole),verify=m.verify!==false,canEdit=!!actor&&!locked&&(!result.end||hole<result.n);
 const allocation=matchAllocation(m),physical=holeNumber(m,hole),info=m.course?.holes?.[physical-1];
 const defaults={a:info?.par||4,b:info?.par||4,giveA:allocation?.valid&&!/Vierball|Fourball/.test(m.format)?allocation.holes[hole]?.find((r:any)=>r.side==='A')?.count||0:0,giveB:allocation?.valid&&!/Vierball|Fourball/.test(m.format)?allocation.holes[hole]?.find((r:any)=>r.side==='B')?.count||0:0};
 const conflicts=m.holes.map((_:any,i:number)=>i).filter((i:number)=>strokeComparison(m,i)?.status==='conflict');
 const report=m.strokeReports?.[actor||'A']?.[hole],draftKey=m.id+':'+actor+':'+hole+':'+JSON.stringify(m.strokeReports?.[actor||'A']?.[hole]);
 return <section className="phone-entry" aria-label="Mobile Spielereingabe">
 <div className="phone-heading"><span className="eyebrow">1UP MATCH · SPIELEREINGABE</span><h2>{m.venue||'Club Ryder Cup'}</h2><p>{m.format} · {m.pa.join(' & ')} gegen {m.pb.join(' & ')}</p></div>
 {m.role==='admin'&&<label className="phone-field">Eingabe für<select value={side} onChange={e=>S(e.target.value)}><option value="A">{m.pa.join(' & ')}</option><option value="B">{m.pb.join(' & ')}</option></select></label>}
 <div className="phone-holebar"><button aria-label="Vorheriges Loch" disabled={hole===0} onClick={()=>H(hole-1)}>‹</button><div className="phone-current"><small>Loch</small><strong>{physical}</strong></div><div><small>Par</small><strong>{info?.par||'–'}</strong></div><div><small>Index</small><strong>{info?.si||m.course?.si?.[physical-1]||'–'}</strong></div><button aria-label="Nächstes Loch" disabled={hole>=m.holes.length-1} onClick={()=>H(hole+1)}>›</button></div>
 <label className="phone-toggle"><span><b>Ergebnisse vergleichen</b><small>{verify?'Beide Matchseiten müssen dieselben Werte melden.':'Aus · Eine Meldung zählt direkt.'}</small></span><input type="checkbox" role="switch" checked={verify} disabled={busy||!canEdit} onChange={e=>action({action:'match-verification',id:m.id,side:actor,verify:e.target.checked})}/></label>
 {!verify&&<p className="phone-notice">Der Vergleich ist für dieses Match ausgeschaltet. Beim erneuten Einschalten werden vorhandene Meldungen wieder verglichen.</p>}
 {verify&&conflicts.length>0&&<div className="phone-alert" role="alert">Werte stimmen nicht überein · Loch {conflicts.map((i:number)=>holeNumber(m,i)).join(', ')}. Bitte die Meldungen gemeinsam prüfen.</div>}
 <>{result.end&&<div className="phone-final" role="status"><b>Match beendet</b><strong>{result.label}{result.winner&&' 🏆'}</strong><span>{result.winner?result.winner+' gewinnt':'Match geteilt'}</span></div>}</><PhoneDraft key={draftKey} {...{m,action,busy,locked,profiles,hole,actor,canEdit,verify,c}} initial={drafts.current[draftKey]||report||defaults} onDraft={(r:any)=>{drafts.current[draftKey]=r}}/>
 <div className={'phone-comparison '+(verify&&c?.status==='conflict'?'is-conflict':'')} aria-live="polite"><b>{!verify?'Direkte Wertung':c?.status==='conflict'?'Abweichung – bitte gemeinsam klären':c?.status==='agreed'?'Werte stimmen überein':c?'Gegeneingabe noch offen':'Noch keine Schlagzahlen gemeldet'}</b>{c&&(['A','B'] as const).map(s=><p key={s}><span>{(s==='A'?m.pa:m.pb).join(' & ')} meldet</span><strong>{c[s.toLowerCase()]?`${c[s.toLowerCase()].a} : ${c[s.toLowerCase()].b}`:'– : –'}</strong><small>{c[s.toLowerCase()]?`Vorgabe ${c[s.toLowerCase()].giveA} : ${c[s.toLowerCase()].giveB}`:'Noch offen'}</small></p>)}</div>
 <div className="phone-holelist" aria-label="Lochauswahl">{m.holes.map((_:any,i:number)=>{const status=strokeComparison(m,i)?.status;return <button key={i} aria-label={`Loch ${holeNumber(m,i)}${status==='conflict'?', Abweichung':''}`} aria-pressed={i===hole} className={(i===hole?'is-current ':'')+(verify&&status==='conflict'?'is-conflict':'')} onClick={()=>H(i)}>{holeNumber(m,i)}{verify&&status==='conflict'&&<span>!</span>}</button>})}</div>
 {locked&&<p>Das gesamte Teamduell ist bestätigt. Die Eingaben sind gesperrt.</p>}{!actor&&<p>Zum Erfassen den persönlichen Spielerlink deiner Matchseite öffnen.</p>}
 </section>;
}
function PhoneDraft({m,action,busy,hole,actor,canEdit,initial,verify,c,profiles,onDraft}:any){
 const [r,R]=useState(initial),[saved,S]=useState(false),[message,M]=useState('');
 const changed=(key:string,value:any)=>{const next={...r,[key]:value};R(next);onDraft(next);S(false);M('')};
 const winner=strokeWinner(r);
 return <><details className="phone-help"><summary>So funktioniert die Wertung</summary><p className="phone-instruction">Erfasse für beide Matchseiten die <b>Brutto-Schläge</b> und die erhaltenen Vorgabeschläge. Im Vierer zählt der gemeinsame Ball; im Vierball tragt ihr hier den besten Nettowert ein und setzt die Vorgabe auf 0.</p></details>
 {(['A','B'] as const).map(s=>{const key=s==='A'?'a':'b',give=s==='A'?'giveA':'giveB',names=s==='A'?m.pa:m.pb;return <div className={'phone-player '+(verify&&c?.status==='conflict'?'is-conflict':'')} key={s}>
 <div className="phone-player-name"><Badge team={s==='A'?m.a:m.b} profiles={profiles}/><div><b>{names.join(' & ')}</b><small>{s===actor?'Deine Matchseite':'Gegenseite'}</small></div></div>
 <div className="phone-stepper"><button aria-label={`Weniger Schläge ${s}`} disabled={!canEdit||busy||r[key]==='X'||r[key]<=1} onClick={()=>changed(key,r[key]-1)}>−</button><output aria-label={`Schläge ${s}`} className={verify&&c?.status==='conflict'?'is-conflict':''}>{r[key]}</output><button aria-label={`Mehr Schläge ${s}`} disabled={!canEdit||busy||r[key]==='X'||r[key]>=30} onClick={()=>changed(key,r[key]+1)}>+</button></div>
 <div className="phone-player-tools"><button className="phone-pickup" aria-pressed={r[key]==='X'} disabled={!canEdit||busy} onClick={()=>changed(key,r[key]==='X'?4:'X')}>{r[key]==='X'?'Schlagzahl eingeben':'Loch streichen'}</button><label>Vorgabe<input type="number" min="0" max="10" inputMode="numeric" value={r[give]} disabled={!canEdit||busy} onChange={e=>changed(give,Math.min(10,Math.max(0,Number(e.target.value)||0)))}/></label></div>
 </div>})}
 <div className="phone-result"><small>Lochwertung nach Vorgabe · Vorschau</small><strong>{winner===0?'Loch geteilt':(winner===1?m.pa:m.pb).join(' & ')+' gewinnt'}</strong></div>
 {canEdit&&<div className="phone-save"><button disabled={busy} onClick={async()=>{if(await action({action:'stroke-entry',id:m.id,side:actor,hole,report:r})){S(true);M('Loch gespeichert.')}}}>{busy?'Wird gespeichert …':saved?'Gespeichert':'Loch speichern'}</button><span role="status">{message||'Erst „Loch speichern“ übernimmt diese Werte.'}</span></div>}
 </>;
}

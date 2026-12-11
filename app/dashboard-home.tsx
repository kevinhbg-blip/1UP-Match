'use client';
import PartnerPlaceholder from './partner-placeholder';
import {useState} from 'react';
import {snapshotNotice} from './match-snapshot';
import {teams,score,fixtureSummary} from './model';
import {Badge} from './team-management';
import VenueBrand from './venue-brand';
import {venuePresentation} from './venues';
export default function DashboardHome({data,branding,onLive,onFixture}:any){
 const allMatches=data.matches||[],allFixtures=[...(data.fixtures||[])].sort((a:any,b:any)=>b.date.localeCompare(a.date));
 const years=[...new Set<string>([...allFixtures.map((f:any)=>f.date?.slice(0,4)),...allMatches.map((m:any)=>m.date?.slice(0,4))].filter((v:any)=>/^\d{4}$/.test(v)))].sort().reverse(),current=String(new Date().getFullYear());
 const [selectedSeason,Y]=useState(''),season=selectedSeason||(years.includes(current)?current:years[0]||current);
 const fixtures=allFixtures.filter((f:any)=>f.date?.startsWith(season)),matches=allMatches.filter((m:any)=>(allFixtures.find((f:any)=>f.id===m.fixtureId)?.date||m.date||'').startsWith(season));
 const active=(m:any)=>!score(m).end&&(score(m).n>0||Object.values(m.entries||{}).some((hs:any)=>hs.some((v:any)=>v!==null))),runningFixtures=fixtures.filter((f:any)=>matches.some((m:any)=>m.fixtureId===f.id&&active(m)));
 const live=matches.filter((m:any)=>!score(m).end&&(score(m).n>0||Object.values(m.entries||{}).some((hs:any)=>hs.some((v:any)=>v!==null)))).length,finished=matches.filter((m:any)=>score(m).end).length;
 const standings=teams.map(t=>({name:t,points:matches.reduce((n:number,m:any)=>{const s=score(m);return n+(!s.end||m.a!==t&&m.b!==t?0:s.d===0?m.rules?.drawPoints??.5:s.winner===t?m.rules?.winPoints??1:0)},0)})).sort((a,b)=>b.points-a.points);
 const place=venuePresentation(branding);
 return <div className="dashboard-home">
 <section className="dashboard-hero season-banner"><img className="dashboard-panorama" src="/assets/golf-panorama.jpg" alt="Panorama des Golf Resort Kremstal" fetchPriority="high" width="950" height="569"/><div className="dashboard-hero-content"><span className="dashboard-kicker">CLUB RYDER CUP · SAISON {season}</span><h1>Ein Club. <br/>Sechs Teams. <br/><em>Ein Cup.</em></h1><p>{place.venue?.name||'Gemeinsam für den nächsten Punkt.'}</p><button className="dashboard-primary" onClick={onLive}>Live verfolgen</button><div className="dashboard-venue"><VenueBrand branding={branding}/></div></div> <section className="dashboard-leaderboard"><div className="dashboard-section-heading"><div><span className="dashboard-kicker">AKTUELLER SAISONSTAND</span><h2>Saisonwertung</h2><p className="season-explanation">Gesamtpunkte · Nur beendete Matches</p></div><label className="dashboard-season">Saison<select value={season} onChange={e=>Y(e.target.value)}>{(years.length?years:[current]).map(y=><option key={y}>{y}</option>)}</select></label></div><div className="dashboard-table-wrap"><table><thead><tr><th scope="col">Platz</th><th scope="col">Team</th><th scope="col">Punkte</th></tr></thead><tbody>{standings.map((t,i)=><tr key={t.name}><td>{i+1}</td><th scope="row"><Badge team={t.name} profiles={data.profiles}/><span>{t.name}</span></th><td><strong>{t.points.toLocaleString('de-AT')}</strong></td></tr>)}</tbody></table></div></section><a className="dashboard-photo-credit" href="https://www.1golf.eu/club/golf-resort-kremstal/" target="_blank" rel="noopener noreferrer">Bild: Golf Resort Kremstal · 1golf.eu</a></section>
 <PartnerPlaceholder placement="season-banner-bottom" title="Partner der Saison"/>


 {fixtures.some((f:any)=>f.snapshotVersion)&&<details className="dashboard-demo"><summary>Live-Demo · Daten aus deinen Ergebnisvorlagen</summary><p>{snapshotNotice}</p></details>}
 <section className="dashboard-section" aria-labelledby="dashboard-duels"><div className="dashboard-section-heading"><div><span className="dashboard-kicker">GERADE AUF DEM PLATZ</span><h2 id="dashboard-duels">Laufende Teambegegnungen</h2></div><button className="dashboard-text-button" onClick={onLive}>Alle Duelle ansehen</button></div><div className="dashboard-duels">{runningFixtures.map((f:any,i:number)=>{const r=fixtureSummary(data,f),n=r.matches.filter((m:any)=>!score(m).end&&(score(m).n>0||Object.values(m.entries||{}).some((hs:any)=>hs.some((v:any)=>v!==null)))).length,done=r.matches.filter((m:any)=>score(m).end).length;return <button className={'dashboard-duel '+(i===0?'featured':'')} key={f.id} onClick={()=>onFixture(f)}><span className="dashboard-duel-meta"><span className={n?'dashboard-live-label':''}>{n?'Live · Aktuelles Teamduell':done===r.matches.length&&done?'Beendetes Teamduell':'Geplantes Teamduell'}</span><span>{new Date(f.date).toLocaleDateString('de-AT',{day:'2-digit',month:'2-digit',year:'numeric'})}</span></span><span className="dashboard-versus"><span><Badge team={f.a} profiles={data.profiles}/><b>{f.a}</b></span><strong>{r.a.toLocaleString('de-AT')} : {r.b.toLocaleString('de-AT')}</strong><span><b>{f.b}</b><Badge team={f.b} profiles={data.profiles}/></span></span><small>{r.matches.length} Matches · {n} live · {done} beendet · Gewertet werden nur beendete Matches</small></button>})}</div>{!runningFixtures.length&&<p className="dashboard-empty">Aktuell wird keine Teambegegnung ausgetragen. Geplante und beendete Begegnungen findest du unter „Alle Duelle ansehen“.</p>}</section>
 <PartnerPlaceholder placement="live-fixtures-bottom" title="Gemeinsam am Spieltag"/>
 <div className="dashboard-stats"><div><span className="dashboard-stat-icon" aria-hidden="true">⚑</span><strong>{fixtures.length}</strong><span>Teamduelle</span></div><div><span className="dashboard-stat-icon play" aria-hidden="true">▷</span><strong>{live}</strong><span>Matches live</span></div><div><span className="dashboard-stat-icon" aria-hidden="true">✓</span><strong>{finished}</strong><span>Matches beendet</span></div></div>


 {branding?.sponsorLogo?<aside className="dashboard-partners"><span>ANZEIGE · CLUBPARTNER</span><div><img src={branding.sponsorLogo} alt={branding.sponsorName||'Sponsor'}/><b>{branding.sponsorName}</b></div></aside>:<PartnerPlaceholder placement="page-footer"/>}
 </div>;
}

export function matchTiming(m:any,now=Date.now()){
 const played=Array.isArray(m.played)?m.played.filter(Boolean).length:Number(m.played)||0;
 const total=Number(m.totalHoles)||18,ended=m.status==='done';
 const startHole=Number.isInteger(m.startHole)&&m.startHole>=1&&m.startHole<=18?m.startHole:1;
 const last=Array.isArray(m.played)?m.played.lastIndexOf(true):played-1;
 const offset=ended?Math.max(0,last):Math.min(last+1,total-1);
 const hole=(startHole-1+offset)%18+1;
 const stamp=(v:any)=>typeof v==='string'&&v.trim()?Date.parse(v):NaN;
 const actual=stamp(m.startedAt),finished=stamp(m.finishedAt),scheduled=stamp(m.date);
 const start=Number.isFinite(actual)?actual:scheduled;
 const startTime=Number.isFinite(actual)?new Date(actual).toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'}):/^\d{2}:\d{2}$/.test(m.time||'')?m.time:Number.isFinite(start)?new Date(start).toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'}):'–';
 let elapsed:number|null=null,mode='unknown';
 if(m.simulatedHoles){elapsed=played*12*60000;mode='demo';}
 else if(Number.isFinite(actual)&&(!ended||Number.isFinite(finished))){elapsed=Math.max(0,(ended?finished:now)-actual);mode='actual';}
 const minutes=elapsed===null?null:Math.floor(elapsed/60000);
 const duration=minutes===null?'–':`${Math.floor(minutes/60)}:${String(minutes%60).padStart(2,'0')} h`;
 return {hole,played,total,ended,startTime,startLabel:Number.isFinite(actual)||m.simulatedHoles?'Start':'Start (Plan)',duration,durationMode:mode,durationLabel:mode==='demo'?'Dauer (ca.)':'Dauer',holeLabel:ended?`Beendet · Loch ${hole}`:played||m.status==='live'?`Loch ${hole}`:`Startloch ${hole}`};
}

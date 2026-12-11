const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,p)=>m._compile(ts.transpile(fs.readFileSync(p,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}),p);
const C=require('../public/offline/core.js'),{score}=require('../app/model.ts'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),Card=require('../app/live-match-card.tsx').default;
const make=(values,total=18)=>({id:'finish',a:'Team A',b:'Team B',pa:['Anna'],pb:['Ben'],holes:[...values,...Array(total-values.length).fill(null)],totalHoles:total,verify:false,format:'Einzel'});
const before=make([1,1,...Array(13).fill(0)]);assert.equal(score(before).end,false);assert.equal(score(before).remaining,3);
const victory=make([1,1,...Array(13).fill(0),1]);assert.equal(score(victory).label,'3 & 2');assert.equal(score(victory).winner,'Team A');
const dormie=make([1,1,...Array(14).fill(0)]);assert.equal(score(dormie).end,false);assert.equal(score(dormie).dormie,true);
for(const values of [victory.holes,victory.holes.map(v=>v===null?null:-v),Array(18).fill(0),[1,...Array(17).fill(0)]]){
 const m={...make([]),holes:values},local={...m,holes:values.map(v=>v??0),played:values.map(v=>v!==null),status:'live'};C.settleMatch(local);const r=score(m),s=C.score(local);assert.equal(s.diff,r.d);assert.equal(s.played,r.n);assert.equal(local.status,r.end?'done':'live');assert.equal(s.remaining,r.remaining);assert.equal(local.finishedAt!==undefined,r.end);
 if(r.d!==0){assert.equal(C.points(local)[r.d>0?0:1],1);assert.match(renderToStaticMarkup(React.createElement(Card,{match:m,data:{profiles:{}},open(){}})),/🏆/)}else assert.doesNotMatch(renderToStaticMarkup(React.createElement(Card,{match:m,data:{profiles:{}},open(){}})),/🏆/);
}
assert.equal(score({...victory,startHole:10}).label,'3 & 2');assert.equal(score(make([1,1,1,0,0,0,1],9)).label,'4 & 2');
const stale={holes:[1,1,...Array(13).fill(0),1,-1,-1],played:Array(18).fill(true),status:'live'};C.settleMatch(stale);assert.equal(C.score(stale).text,'3 & 2');assert.equal(stale.played.filter(Boolean).length,16);const at=stale.finishedAt;C.settleMatch(stale);assert.equal(stale.finishedAt,at);
console.log('PASS: 16th-hole 3 & 2 finish, dormie stays live, both winners, 18-hole tie, final-hole win, shifted tee, nine-hole match, ignored post-finish holes and trophy only for winners.');

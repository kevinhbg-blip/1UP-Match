const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(mod,path)=>mod._compile(ts.transpile(fs.readFileSync(path,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}),path);
const C=require('../public/offline/core.js'),R=require('../app/stroke-input.ts'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),Phone=require('../app/phone-score-entry.tsx').default;
for(const rules of [C,R]){
 const m={holes:Array(18).fill(null),verify:true};const r={a:5,b:6,giveA:0,giveB:0};
 rules.recordStrokes(m,'A',0,r);assert.equal(rules.strokeComparison(m,0).status,'pending');assert.equal(m.holes[0],null);
 rules.recordStrokes(m,'B',0,{...r,b:7});assert.equal(rules.strokeComparison(m,0).status,'conflict');assert.equal(m.holes[0],null);
 rules.toggleStrokeVerification(m,false,'B');assert.equal(m.holes[0],1);assert.equal(m.strokeReports.A[0].b,6);
 rules.toggleStrokeVerification(m,true,'A');assert.equal(m.holes[0],null);
 rules.recordStrokes(m,'B',0,r);assert.equal(m.holes[0],1);assert.equal(rules.strokeComparison(m,0).status,'agreed');
 rules.recordStrokes(m,'A',1,{a:'X',b:7,giveA:0,giveB:0});rules.recordStrokes(m,'B',1,{a:'X',b:7,giveA:0,giveB:0});assert.equal(m.holes[1],-1);
 assert.equal(rules.strokeWinner({a:5,b:4,giveA:2,giveB:0}),1);assert.equal(rules.strokeWinner({a:'X',b:'X',giveA:0,giveB:0}),0);
 assert.throws(()=>rules.recordStrokes(m,'A',0,{...r,giveA:-1}));assert.throws(()=>rules.recordStrokes(m,'A',18,r));
}
const m={id:'mobile',role:'playerA',a:'Golden Youngstars',b:'Greens',pa:['Anna'],pb:['Max'],format:'Einzel',totalHoles:18,startHole:10,holes:Array(18).fill(null),strokeReports:{A:[{a:5,b:6,giveA:0,giveB:0}],B:[{a:5,b:7,giveA:0,giveB:0}]}};
let html=renderToStaticMarkup(React.createElement(Phone,{match:m,action(){}}));assert.match(html,/role="alert"/);assert.match(html,/is-conflict/);assert.match(html,/Loch 10, Abweichung/);assert.match(html,/Mehr Schläge A/);assert.match(html,/role="switch"/);assert.match(html,/5 : 6/);assert.match(html,/5 : 7/);
html=renderToStaticMarkup(React.createElement(Phone,{match:{...m,verify:false},action(){}}));assert.doesNotMatch(html,/role="alert"/);assert.match(html,/Direkte Wertung/);
html=renderToStaticMarkup(React.createElement(Phone,{match:{...m,role:'viewer'},action(){}}));assert.doesNotMatch(html,/>Loch speichern</);
assert.equal(fs.readFileSync('app.js','utf8'),fs.readFileSync('public/offline/app.js','utf8'));assert.equal(fs.readFileSync('core.js','utf8'),fs.readFileSync('public/offline/core.js','utf8'));
console.log('PASS: independent stroke reports, same-winner mismatch, player toggle, correction, pickup, handicap, bounds, smartphone controls, rotated hole numbers, red warnings, readonly spectators and mirrored browser files.');

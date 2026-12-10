import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const data=JSON.parse(fs.readFileSync(path.join(root,'data/match-snapshot.json'),'utf8'));
const source='// Generated from data/match-snapshot.json. Run node scripts/build-match-snapshot.mjs after editing.\n(function(root){const data='+JSON.stringify(data)+';if(typeof module!=="undefined")module.exports=data;else root.CupMatchSnapshot=data;})(globalThis);\n';
for(const name of ['match-snapshot-data.js','public/offline/match-snapshot-data.js'])fs.writeFileSync(path.join(root,name),source);

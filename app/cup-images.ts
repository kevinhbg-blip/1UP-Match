// Team logos, the sponsor logo and captain signatures are stored outside the
// main `cup` row. D1 caps a single row at about 2 MB, and every poll of
// /api/cup would otherwise resend all image data.
const IMAGE_PATH='/api/cup/image?id=';
const IMAGE_DATA=/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i;
const IMAGE_REF=/^\/api\/cup\/image\?id=[0-9a-f]{64}$/;
const KEEP_UNREFERENCED_MS=10*60*1000;
let tableReady:Promise<unknown>|null=null;

export function isImageRef(value:unknown){return typeof value==='string'&&IMAGE_REF.test(value);}

export function ensureImageTable(db:any){
 tableReady??=db.prepare('CREATE TABLE IF NOT EXISTS cup_image (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL)').run().catch((e:unknown)=>{tableReady=null;throw e;});
 return tableReady;
}

function imageSlots(s:any):[any,string][]{
 const slots:[any,string][]=[];
 for(const p of Object.values(s.profiles||{}) as any[])if(p)slots.push([p,'logo']);
 for(const f of s.fixtures||[])for(const sig of Object.values(f.signatures||{}) as any[])if(sig)slots.push([sig,'image']);
 if(s.branding)slots.push([s.branding,'sponsorLogo']);
 return slots;
}

export function hasInlineImages(s:any){return imageSlots(s).some(([o,k])=>typeof o[k]==='string'&&IMAGE_DATA.test(o[k]));}

async function imageId(value:string){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
 return Array.from(bytes).map(v=>v.toString(16).padStart(2,'0')).join('');
}

// Moves every inline data URL into cup_image and leaves a same-origin URL in its place.
export async function externalizeImages(db:any,s:any){
 const pending=imageSlots(s).filter(([o,k])=>typeof o[k]==='string'&&IMAGE_DATA.test(o[k]));
 if(!pending.length)return;
 await ensureImageTable(db);
 for(const [o,k] of pending){
  const id=await imageId(o[k]);
  await db.prepare('INSERT OR IGNORE INTO cup_image (id,data,created) VALUES (?,?,?)').bind(id,o[k],Date.now()).run();
  o[k]=IMAGE_PATH+id;
 }
}

// Deletes images no longer referenced. Recent rows are kept so that a parallel
// save that has stored its image but not yet its state never loses it.
export async function pruneImages(db:any,s:any){
 const ids=imageSlots(s).map(([o,k])=>o[k]).filter(isImageRef).map((v:string)=>v.slice(IMAGE_PATH.length));
 await ensureImageTable(db);
 await db.prepare('DELETE FROM cup_image WHERE created<? AND id NOT IN (SELECT value FROM json_each(?))').bind(Date.now()-KEEP_UNREFERENCED_MS,JSON.stringify(ids)).run();
}

export async function imageResponse(db:any,id:string|null){
 if(!id||!/^[0-9a-f]{64}$/.test(id))return new Response('Nicht gefunden',{status:404});
 await ensureImageTable(db);
 const row=await db.prepare('SELECT data FROM cup_image WHERE id=?').bind(id).first();
 const match=typeof row?.data==='string'?/^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/=]+)$/i.exec(row.data):null;
 if(!match)return new Response('Nicht gefunden',{status:404});
 const binary=atob(match[2]),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return new Response(bytes,{headers:{'Content-Type':match[1].toLowerCase(),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
}

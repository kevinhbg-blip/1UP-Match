import {env} from 'cloudflare:workers';
import {imageResponse} from '../../../cup-images';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 try{return await imageResponse(env.DB,new URL(req.url).searchParams.get('id'));}
 catch{return new Response('Nicht gefunden',{status:404});}
}

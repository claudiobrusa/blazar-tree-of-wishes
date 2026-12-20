import type { Color, Wish } from './model';
export type SharedWish = {id:string;name:string;message:string;color:Color;created_at:string};
export type ParchmentInput = {id:string;name:string;message:string;color:Color;consent:boolean;website:string;code?:string};
export const forTree = (w:SharedWish):Wish => ({...w,charity:'none'});
async function decode<T>(response:Response):Promise<T>{const data=await response.json();if(!response.ok)throw new Error(data.error||'offline');return data as T;}
export const getWishes=()=>fetch('/api/wishes',{cache:'no-store'}).then(decode<{wishes:SharedWish[];count:number;codes?:boolean}>);
export const getMine=(code:string)=>fetch('/api/mine?c='+encodeURIComponent(code),{cache:'no-store'}).then(decode<{wish:SharedWish|null}>);
export class AlreadyWritten extends Error{constructor(public wish:SharedWish|null){super('already')}}
export async function saveWish(input:ParchmentInput):Promise<{wish:SharedWish}>{
  const response=await fetch('/api/wishes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});
  if(response.status===409){const data=await response.clone().json().catch(()=>({}));if(data.error==='already')throw new AlreadyWritten(data.wish??null)}
  return decode<{wish:SharedWish}>(response);
}

import type { Color, Wish } from './model';
export type SharedWish = {id:string;name:string;message:string;color:Color;created_at:string};
export type ParchmentInput = {id:string;name:string;message:string;color:Color;consent:boolean;website:string};
export const forTree = (w:SharedWish):Wish => ({...w,charity:'none'});
async function decode<T>(response:Response):Promise<T>{const data=await response.json();if(!response.ok)throw new Error(data.error||'offline');return data as T;}
export const getWishes=()=>fetch('/api/wishes',{cache:'no-store'}).then(decode<{wishes:SharedWish[];count:number}>);
export const saveWish=(input:ParchmentInput)=>fetch('/api/wishes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)}).then(decode<{wish:SharedWish}>);

import type { Campaign, Submission, Wish } from './model';
const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/,'');
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const live = Boolean(url && key);
export const demo = !live || new URLSearchParams(location.search).get('demo') === '1';
const candidate = new URLSearchParams(location.hash.slice(1)).get('invite') ?? '';
export const token = /^[a-f0-9]{64}$/.test(candidate) ? candidate : '';
export class ApiError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}
export async function request<T>(path:string, body: unknown, access?: string): Promise<T> {
  if(!url || !key) throw new ApiError('offline',503);
  const headers: Record<string,string> = {apikey:key,'Content-Type':'application/json'};
  if(access) headers.Authorization = `Bearer ${access}`;
  const response = await fetch(url+path,{method:'POST',headers,body:JSON.stringify(body),referrerPolicy:'no-referrer'});
  const data = await response.json();
  if(!response.ok) throw new ApiError(data.message ?? 'offline',response.status);
  return data as T;
}
export function rpc<T>(name:string, body: unknown = {}, access?:string) {
  return request<T>('/rest/v1/rpc/'+name,body,access);
}
export const getCampaign = () => rpc<Campaign>('public_tree');
export const getOwnWish = () => rpc<{valid:boolean;wish:Wish|null}>('lookup_invite',{token});
export const sendWish = (submission:Submission) => rpc<Wish>('submit_wish',{token,submission});

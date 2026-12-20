// Codice d'invito anonimo arrivato con il link della mail (?c=...). Si ricorda nel browser e si toglie dall'indirizzo.
const key='blazar-wishtree-code';
const valid=(c:string|null):c is string=>!!c&&/^[A-Z2-7]{14}$/.test(c);
type Store=Pick<Storage,'getItem'|'setItem'>;
const store=():Store|undefined=>{try{return globalThis.localStorage}catch{return undefined}};
export function takeInviteCode(search:string,storage:Store|undefined=store()):string{
  const fromLink=new URLSearchParams(search).get('c')?.trim().toUpperCase()??null;
  if(valid(fromLink)){try{storage?.setItem(key,fromLink)}catch{/* niente */}return fromLink}
  try{const saved=storage?.getItem(key)??null;return valid(saved)?saved:''}catch{return ''}
}
/** L'indirizzo senza il codice, così non resta visibile né condiviso per sbaglio. */
export function withoutCode(href:string):string{
  const url=new URL(href);url.searchParams.delete('c');return url.pathname+(url.search?url.search:'')+url.hash;
}

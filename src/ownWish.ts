// Ricorda nel browser l'augurio già inviato: ogni persona ne scrive uno solo.
const key='blazar-wishtree-own';
type Store=Pick<Storage,'getItem'|'setItem'>;
const store=():Store|undefined=>{try{return globalThis.localStorage}catch{return undefined}};
export function readOwnWish(storage:Store|undefined=store()):string{
  try{return storage?.getItem(key)??''}catch{return ''}
}
export function rememberOwnWish(id:string,storage:Store|undefined=store()):void{
  try{storage?.setItem(key,id)}catch{/* archiviazione non disponibile */}
}

// Traguardi festeggiati: ogni 100 auguri accesi sull'albero.
export const STEP=100;
/** Il traguardo più alto superato passando da `before` a `after` auguri, oppure 0. */
export function crossedMilestone(before:number,after:number,step=STEP):number{
  if(!(before>=0)||after<=before)return 0;
  const reached=Math.floor(after/step)*step;
  return reached>before&&reached>0?reached:0;
}
/** Anteprima dalla URL: ?festa=100 mostra la festa senza aspettare il traguardo. */
export function previewMilestone(search:string,step=STEP):number{
  const raw=new URLSearchParams(search).get('festa');
  const n=raw&&/^\d{1,5}$/.test(raw)?Number(raw):0;
  return n>0&&n%step===0?n:0;
}
/** Piccoli fuochi ogni 10 auguri (i multipli di 100 hanno la festa grande). */
export const SPARK=10;
export function previewSparks(search:string):number{
  const raw=new URLSearchParams(search).get('fuochi');
  const n=raw&&/^\d{1,5}$/.test(raw)?Number(raw):0;
  return n>0&&n%SPARK===0&&n%STEP!==0?n:0;
}

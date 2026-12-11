const hex=(bytes:Uint8Array)=>Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');

export async function makeInvitations(count:number, base:string) {
  if(!Number.isInteger(count)||count<1||count>500) throw new Error('invalid');
  return Promise.all(Array.from({length:count},async ()=>{
    const token=hex(crypto.getRandomValues(new Uint8Array(32)));
    const hash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))));
    const link=new URL(base);link.hash='invite='+token;
    return {link:link.href,hash};
  }));
}

export type CsvValue=string|number;
export function csv(rows:CsvValue[][]) {
  return '\uFEFF'+rows.map(row=>row.map(cell=>{
    const value=String(cell);
    const safe=/^[\s]*[=+@-]|^[\t\r\n]/.test(value)?"'"+value:value;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n')+'\r\n';
}

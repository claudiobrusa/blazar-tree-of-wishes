// Genera N codici d'invito firmati. Il segreto arriva da WISH_CODE_SECRET, mai dal repository.
// Uso: WISH_CODE_SECRET=... node scripts/wish-codes.mjs 800 > codici.txt
import {makeCode} from '../worker/api.mjs';
const n=Number(process.argv[2]||0), secret=process.env.WISH_CODE_SECRET;
if(!secret||!(n>0)){console.error('Serve WISH_CODE_SECRET e un numero di codici.');process.exit(1)}
const seen=new Set();
while(seen.size<n)seen.add(await makeCode(secret));
console.log([...seen].join('\n'));

import fs from 'node:fs'; import { edge } from './edge.mjs'; import * as A from './ayrintili.mjs';
const b = await edge(); await b.js(fs.readFileSync(new URL('./motor.js', import.meta.url), 'utf8'));
const four = [A.eggs, A.caterpillar, A.chrysalis, A.butterfly];
const s = await b.js(`(async()=>{const c=new OffscreenCanvas(1500,760),g=c.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,1500,760);${JSON.stringify(four)}.forEach((l,i)=>g.drawImage(print(l,{w:100,h:100,size:350,seed:i+7,warp:.5,scale:.5}),i*370+10,10));
let x=10;for(const [n,r] of [['Merkür',40],['Venüs',62],['Dünya',66],['Mars',48],['Jüpiter',150],['Satürn',95],['Uranüs',62],['Neptün',62]]){const p=planet(n,r);g.drawImage(p,x+(n==='Satürn'?-30:0),570-p.height/2);x+=(n==='Satürn'?390:p.width+10)}
const u=new Uint8Array(await(await c.convertToBlob()).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)})()`);
fs.writeFileSync(process.argv[2], Buffer.from(s, 'base64')); await b.close(); process.exit(0);

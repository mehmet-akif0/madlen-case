// Bütün nesneleri tek resimde gösterir: node tools/cizim/tablo.mjs çıktı.png
import fs from 'node:fs'; import { edge } from './edge.mjs'; import { ART, THINGS } from '../../lib/art.ts';
const b = await edge(); await b.js(fs.readFileSync(new URL('./motor.js', import.meta.url), 'utf8'));
const items = Object.entries(ART).map(([n, l]) => l.map(([c, d, w]) => [c === 'A' ? THINGS[n].b[0] : c === 'a' ? THINGS[n].b[1] : c, d, w]));
console.log(Object.keys(ART).join(' '));
const url = await b.js(`(async()=>{const it=${JSON.stringify(items)};const C=10,S=150,c=new OffscreenCanvas(C*S,Math.ceil(it.length/C)*S),g=c.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,c.width,c.height);it.forEach((l,i)=>g.drawImage(print(l,{seed:i+1,size:260}),(i%C)*S+8,Math.floor(i/C)*S+8,S-16,S-16));const bl=await c.convertToBlob();const u=new Uint8Array(await bl.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)})()`);
fs.writeFileSync(process.argv[2], Buffer.from(url, 'base64')); await b.close(); process.exit(0);

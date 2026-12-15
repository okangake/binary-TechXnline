// Node 22: global WebSocket. Fetch DAYS of ticks in 2000-second windows, reconnecting when the server closes.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
fs.mkdirSync(DIR, { recursive: true });
const SYM=process.argv[2]||'1HZ75V', DAYS=+process.argv[3]||14, H=2000;
const now=Math.floor(Date.now()/1000), jobs=[]; for(let h=0;h<Math.ceil(DAYS*86400/H);h++) jobs.push(now-(h+1)*H);
const got=new Map(); let conns=0;
function connect(){ return new Promise(done=>{ const w=new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public?app_id=1089'); conns++;
  const pend=new Map(); let rid=0;
  const next=()=>{ while(pend.size<8 && jobs.length){ const s=jobs.pop(); const id=++rid; pend.set(id,s); w.send(JSON.stringify({ticks_history:SYM,start:s,end:s+H-1,count:2000,style:'ticks',req_id:id})); } if(!pend.size&&!jobs.length) w.close(); };
  w.onopen=next;
  w.onmessage=e=>{ const m=JSON.parse(e.data); const s=pend.get(m.req_id); pend.delete(m.req_id);
    if(m.error){ if(/rate|limit/i.test(m.error.message)) jobs.push(s); else console.error(m.error.message); }
    else { const t=m.history.times,p=m.history.prices; for(let i=0;i<t.length;i++) got.set(t[i],p[i]); }
    next(); };
  w.onclose=()=>{ for(const s of pend.values()) jobs.push(s); done(); };
  w.onerror=()=>{}; }); }
while(jobs.length && conns<200){ await connect(); if(jobs.length) await new Promise(r=>setTimeout(r,1500)); }
const ks=[...got.keys()].sort((a,b)=>a-b); fs.writeFileSync(`${DIR}/${SYM}.json`, JSON.stringify(ks.map(k=>[k,got.get(k)])));
console.log(SYM,'ticks',ks.length,new Date(ks[0]*1000).toISOString(),'→',new Date(ks.at(-1)*1000).toISOString(),'coverage',(ks.length/(ks.at(-1)-ks[0]+1)*100).toFixed(1)+'%','connections',conns);

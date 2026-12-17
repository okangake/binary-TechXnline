const fs=require('fs');
const PAY={EVEN:1.95,ODD:1.95}; const OVER=[1.09,1.23,1.4,1.63,1.95,2.43,3.21,4.72,8.93], UNDER=[null,8.93,4.72,3.21,2.43,1.95,1.63,1.4,1.23,1.09];
const SYMS=['1HZ10V','1HZ25V','1HZ50V','1HZ75V','1HZ100V'];
function load(s){ const t=JSON.parse(fs.readFileSync(require('path').join(__dirname,'data',s+'.json'))); // split into contiguous segments
  const segs=[]; let cur=[]; for(let i=0;i<t.length;i++){ if(i&&t[i][0]-t[i-1][0]!==1){ if(cur.length)segs.push(cur); cur=[]; } cur.push(+(+t[i][1]).toFixed(2).slice(-1)); } segs.push(cur);
  return segs.map(a=>{ const d=Int8Array.from(a); const L=d.length; const E=new Int32Array(L+1), LO=[1,2,3].map(()=>new Int32Array(L+1));
    for(let i=0;i<L;i++){ E[i+1]=E[i]+(d[i]%2===0); for(let k=1;k<=3;k++) LO[k-1][i+1]=LO[k-1][i]+(d[i]<=k); }
    d.E=E; d.LO=LO; return d; }); }
// count in window of W ending at i (inclusive)
const evensIn=(s,i,W)=>s.E[i+1]-s.E[i+1-W]; const lowIn=(s,i,W,k)=>s.LO[k-1][i+1]-s.LO[k-1][i+1-W];
// strategy = fn(history array h (digits so far, last is current tick)) -> null | {type, k}
// outcome: contract bought after tick i, 1-tick duration -> exit = digit at i+2 (entry spot i+1, exit next)
function wins(tr,d){ if(tr.type==='EVEN')return d%2===0; if(tr.type==='ODD')return d%2===1; if(tr.type==='OVER')return d>tr.k; return d<tr.k; }
function pay(tr){ return tr.type==='EVEN'||tr.type==='ODD'?1.95: tr.type==='OVER'?OVER[tr.k]:UNDER[tr.k]; }
function run3(segs, strat){ const r=[[0,0,0],[0,0,0]]; for(const seg of segs){ const L=seg.length, mid=Math.floor(L/2);
   for(let i=110;i<L-2;i++){ const tr=strat(seg,i); if(!tr)continue; const h=i<mid?0:1; r[h][0]++; if(wins(tr,seg[i+2])){r[h][1]++;r[h][2]+=pay(tr)-1;} else r[h][2]-=1; } }
 const mk=(n,w,pl)=>({n, wr:n?w/n*100:0, roi:n?pl/n*100:0}); return [mk(...r[0]),mk(...r[1]),mk(r[0][0]+r[1][0],r[0][1]+r[1][1],r[0][2]+r[1][2])]; }
const strategies={};
const isE=d=>d%2===0;
for(const N of [3,4,5,6,7,8]){
 strategies[`E/O: after ${N} same parity in a row, bet the OPPOSITE`]=(s,i)=>{ const p=isE(s[i]); for(let j=1;j<N;j++) if(isE(s[i-j])!==p) return null; return {type:p?'ODD':'EVEN'}; };
 strategies[`E/O: after ${N} same parity in a row, bet the SAME`]=(s,i)=>{ const p=isE(s[i]); for(let j=1;j<N;j++) if(isE(s[i-j])!==p) return null; return {type:p?'EVEN':'ODD'}; };
}
for(const W of [20,50,100]) for(const th of [40,35]){
 strategies[`E/O: even% in last ${W} < ${th}%, bet EVEN (catch-up)`]=(s,i)=>{ const pc=evensIn(s,i,W)/W*100; if(pc<th) return {type:'EVEN'}; if(pc>100-th) return {type:'ODD'}; return null; };
 strategies[`E/O: even% in last ${W} < ${th}%, bet ODD (trend)`]=(s,i)=>{ const pc=evensIn(s,i,W)/W*100; if(pc<th) return {type:'ODD'}; if(pc>100-th) return {type:'EVEN'}; return null; };
}
strategies['E/O: alternating E,O,E,O -> bet next alternation']=(s,i)=>{ for(let j=0;j<3;j++) if(isE(s[i-j])===isE(s[i-j-1])) return null; return {type:isE(s[i])?'ODD':'EVEN'}; };
for(let d=0;d<10;d++){ strategies[`E/O: after last digit ${d}, bet EVEN`]=(s,i)=>s[i]===d?{type:'EVEN'}:null; strategies[`E/O: after last digit ${d}, bet ODD`]=(s,i)=>s[i]===d?{type:'ODD'}:null; }
for(const k of [1,2,3]){ // popular low-risk Over/Under
 strategies[`O/U: always OVER ${k}`]=()=>({type:'OVER',k}); strategies[`O/U: always UNDER ${9-k}`]=()=>({type:'UNDER',k:9-k});
 for(const N of [2,3,4]){
  strategies[`O/U: after ${N} digits <=${k} in a row, bet OVER ${k}`]=(s,i)=>{ for(let j=0;j<N;j++) if(s[i-j]>k) return null; return {type:'OVER',k}; };
  strategies[`O/U: after ${N} digits >=${9-k} in a row, bet UNDER ${9-k}`]=(s,i)=>{ for(let j=0;j<N;j++) if(s[i-j]<9-k) return null; return {type:'UNDER',k:9-k}; };
 }
 for(const W of [25,50,100]){
  strategies[`O/U: digits <=${k} rare in last ${W} (<${(k+1)*10-5}%), bet OVER ${k}`]=(s,i)=>{ const c=lowIn(s,i,W,k); return c/W*100<(k+1)*10-5?{type:'OVER',k}:null; };
  strategies[`O/U: digits <=${k} frequent in last ${W} (>${(k+1)*10+5}%), bet OVER ${k}`]=(s,i)=>{ const c=lowIn(s,i,W,k); return c/W*100>(k+1)*10+5?{type:'OVER',k}:null; };
 }
}
for(const k of [4,5]){ strategies[`O/U: always OVER ${k}`]=()=>({type:'OVER',k}); strategies[`O/U: always UNDER ${k}`]=()=>({type:'UNDER',k}); }
for(let d=0;d<10;d++) for(const k of [1,2,7,8]){ if(k<=2) strategies[`O/U: after last digit ${d}, bet OVER ${k}`]=(s,i)=>s[i]===d?{type:'OVER',k}:null; else strategies[`O/U: after last digit ${d}, bet UNDER ${k}`]=(s,i)=>s[i]===d?{type:'UNDER',k}:null; }

const out={}; const rows=[];
for(const sym of SYMS){ const segs=load(sym); let total=0; const cnt=Array(10).fill(0); segs.forEach(sg=>{ total+=sg.length; for(const d of sg) cnt[d]++; }); const all={length:total};
 out[sym]={ticks:all.length, digitPct:cnt.map(c=>+(c/all.length*100).toFixed(2))};
 for(const [name,f] of Object.entries(strategies)){ const [a,b,t]=run3(segs,f); rows.push({sym,name,inN:a.n,inROI:a.roi,inWR:a.wr,outN:b.n,outROI:b.roi,outWR:b.wr,allN:t.n,allROI:t.roi,allWR:t.wr}); } }
fs.writeFileSync(require('path').join(__dirname,'data','results.json'),JSON.stringify({meta:out,rows}));
console.log(JSON.stringify(out));
console.log('strategies tested:',Object.keys(strategies).length,'x',SYMS.length,'indices');
// best in-sample per index, and their out-of-sample
for(const sym of SYMS){ const r=rows.filter(x=>x.sym===sym&&x.inN>=5000).sort((a,b)=>b.inROI-a.inROI).slice(0,5);
 console.log('\n'+sym+' top 5 by first-half ROI -> second-half ROI');
 r.forEach(x=>console.log(`  ${x.name.padEnd(62)} 1st ${x.inROI.toFixed(2).padStart(6)}% (n=${x.inN}) | 2nd ${x.outROI.toFixed(2).padStart(6)}% (n=${x.outN}) win ${x.outWR.toFixed(2)}%`)); }
const pos=rows.filter(x=>x.allN>=5000&&x.allROI>0); console.log('\nstrategy/index combos with positive ROI over all data (n>=5000):',pos.length,'of',rows.filter(x=>x.allN>=5000).length);
const both=rows.filter(x=>x.inN>=5000&&x.inROI>0&&x.outROI>0); console.log('positive in BOTH halves:',both.length, both.map(x=>x.sym+' '+x.name+' '+x.inROI.toFixed(2)+'/'+x.outROI.toFixed(2)).join('\n  '));

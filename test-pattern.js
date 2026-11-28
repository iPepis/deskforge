const g=require('./gen.js');
function edges(t){const e=new Map(),k=i=>[t[i],t[i+1],t[i+2]].map(v=>v.toFixed(4)).join(',');
  for(let i=0;i<t.length;i+=9)for(let j=0;j<3;j++){const a=k(i+j*3),b=k(i+((j+1)%3)*3);if(a===b)continue;e.set(a+'>'+b,(e.get(a+'>'+b)||0)+1);}
  let bad=0;for(const[key,n]of e){const[a,b]=key.split('>');if((e.get(b+'>'+a)||0)!==n)bad++;}return bad;}
function degenerate(t){let n=0;for(let i=0;i<t.length;i+=9){const ux=t[i+3]-t[i],uy=t[i+4]-t[i+1],uz=t[i+5]-t[i+2],vx=t[i+6]-t[i],vy=t[i+7]-t[i+1],vz=t[i+8]-t[i+2];
  if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<1e-9)n++;}return n;}
const area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;};
function run(label,L,o){
  const R=g.planParts(L,Object.assign({bw:220,bd:220,joints:true,clearance:0.2,cuts:{},ends:{}},o));
  // expected volume: heightfield minus every hole tunnel (hole area × wall thickness)
  let holesVol=0,holeCount=0;
  R.pieces.forEach(p=>{const G=p.grid;if(!G.P)return;const seen=new Set();
    G.P.forEach((row,b)=>row.forEach((c,a)=>{if(!c||seen.has(c.gid))return;seen.add(c.gid);}));});
  const vols=R.pieces.map(p=>{const G=p.grid;let v=0;G.H.forEach((row,b)=>row.forEach((h,a)=>v+=h*(G.xs[a+1]-G.xs[a])*(G.ys[b+1]-G.ys[b])));return v;});
  console.log(label,'parts',R.pieces.length,'tris',R.pieces.map(p=>p.tris.length/9).join('/'),'bad',R.pieces.map(p=>edges(p.tris)).join('/'),
    'degen',R.pieces.map(p=>degenerate(p.tris)).join('/'),'removed mm3',R.pieces.map((p,i)=>(vols[i]-p.vol).toFixed(0)).join('/'));
  return R;
}
const h={1:95,2:30,3:60,4:18};
const E={cols:[60,78,50],rows:[78,36],cells:[[1,2,3],[4,4,4]],h,t:1.35,f:1,patOpts:{size:9,web:2.4}};
run('no pattern',Object.assign({},E,{pat:{1:'none',2:'none',3:'none',4:'none'}}),{});
run('all hex',Object.assign({},E,{pat:{1:'hex',2:'hex',3:'hex',4:'hex'}}),{});
run('pens only',Object.assign({},E,{pat:{1:'hex',2:'none',3:'none',4:'none'}}),{});
run('hex + cuts + ends',Object.assign({},E,{pat:{1:'hex',2:'hex',3:'hex',4:'hex'}}),{cuts:{'v,0,1':true,'h,1,0':true},ends:{'v,1,3':'tab','v,0,3':'pocket'}});
run('small holes',Object.assign({},E,{pat:{1:'hex',2:'hex',3:'hex',4:'hex'},patOpts:{size:6,web:2.4}}),{});
// single wall: removed volume must equal hole area × thickness
const one={cols:[60],rows:[60],cells:[[1]],h:{1:50},t:1.35,f:1,pat:{1:'hex'},patOpts:{size:9,web:2.4}};
const R1=run('single box',one,{});
const holes=g.PATTERNS.hex.holes(1.35+3,1.35+60-3,1+5,50-4,{size:9,web:2.4});
console.log('one wall holes',holes.length,'expected removed per box',(4*holes.reduce((s,p)=>s+area(p),0)*1.35).toFixed(0));
// per-wall overrides: one hex wall on a solid project, and a deeper/shallower start
const W1=Object.assign({},E,{pat:{1:'none',2:'none',3:'none',4:'none'},walls:{'v,0,0':{pattern:'hex',bottom:5}}});
run('one wall hex',W1,{});
run('one wall hex, starts 30mm up',Object.assign({},W1,{walls:{'v,0,0':{pattern:'hex',bottom:30}}}),{});
run('all hex, one wall solid',Object.assign({},E,{pat:{1:'hex',2:'hex',3:'hex',4:'hex'},walls:{'v,0,0':{pattern:'none',bottom:5}}}),{});
// start too high: holes drop to the highest start that fits; too low a wall stays solid
run('wall start 80 on 95 tall pens',Object.assign({},E,{pat:{1:'none',2:'none',3:'none',4:'none'},walls:{'v,0,0':{pattern:'hex',bottom:80}}}),{});
run('wall start 40 on 18 tall tray',Object.assign({},E,{pat:{1:'none',2:'none',3:'none',4:'none'},walls:{'h,2,1':{pattern:'hex',bottom:40}}}),{});
console.log('fitBottom 95mm, ask 80 ->',g.fitBottom('hex',60,1,95,80,{size:9,web:2.4}),' 18mm ->',g.fitBottom('hex',60,1,18,40,{size:9,web:2.4}),' 12mm ->',g.fitBottom('hex',60,1,12,40,{size:9,web:2.4}));
// a box spanning several squares: one continuous run per wall
const M={cols:[40,40,40],rows:[50,50],cells:[[1,1,1],[2,2,3]],h:{1:60,2:40,3:40},t:1.35,f:1,pat:{1:'hex',2:'hex',3:'hex'},patOpts:{size:9,web:2.4}};
const RM=run('merged box',M,{});
const runsOf=p=>new Set(p.grid.P.flat().filter(Boolean).map(c=>c.gid)).size;
console.log('wall runs in merged layout',runsOf(RM.pieces[0]));

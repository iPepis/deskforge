const g=require('./gen.js');
const h={1:95,2:30,3:60,4:18};
function edges(t){const e=new Map(),k=i=>[t[i],t[i+1],t[i+2]].map(v=>v.toFixed(3)).join(',');
  for(let i=0;i<t.length;i+=9)for(let j=0;j<3;j++){const a=k(i+j*3),b=k(i+((j+1)%3)*3);e.set(a+'>'+b,(e.get(a+'>'+b)||0)+1);}
  let bad=0;for(const[key,n]of e){const[a,b]=key.split('>');if((e.get(b+'>'+a)||0)!==n)bad++;}return bad;}
function hAt(p,x,y,dx=0){const G=p.grid;x-=dx;
  for(let b=0;b<G.ys.length-1;b++)if(y>G.ys[b]&&y<G.ys[b+1])for(let a=0;a<G.xs.length-1;a++)if(x>G.xs[a]&&x<G.xs[a+1])return G.H[b][a];return 0;}
function clash(list,W,D){let n=0;for(let x=-10;x<W+10;x+=0.31)for(let y=-10;y<D+10;y+=0.31){let k=0;for(const [p,dx] of list)if(hAt(p,x,y,dx)>0)k++;if(k>1)n++;}return n;}
function run(label,L,o){
  const R=g.planParts(L,Object.assign({bw:220,bd:220,joints:true,clearance:0.2,cuts:{},ends:{}},o));
  console.log(label,'parts',R.pieces.length,'eff',R.eff.length,'ineff',R.ineff.length,'auto',R.auto.length,'missing',R.missing,
    'joints',R.pieces.map(p=>p.joints).join('/'),'bad',R.pieces.map(p=>edges(p.tris)).join('/'),'clash',clash(R.pieces.map(p=>[p,0]),R.W,R.D),'ok',R.ok,
    'ends',JSON.stringify(Object.values(R.endInfo).map(e=>e.status)));
  return R;
}
const E={cols:[60,78,50],rows:[78,36],cells:[[1,2,3],[4,4,4]],h,t:1.35,f:1};
run('corner partial',{cols:[70,70,62],rows:[60,60,60],cells:[[1,0,0],[2,0,0],[3,3,4]],h,t:1.35,f:1},{cuts:{'h,2,0':true}});
run('partial no-separate',E,{cuts:{'v,0,1':true}});
run('pens cut out (L-cut)',E,{cuts:{'v,0,1':true,'h,1,0':true}});
run('front row cut',E,{cuts:{'h,1,0':true,'h,1,1':true,'h,1,2':true}});
run('auto',{cols:[90,90,90],rows:[80,80],cells:[[1,2,3],[4,4,4]],h,t:1.35,f:1},{bw:180,bd:180});
// old part with pocket on its right wall, new part with tab on its left wall
const A=run('old+pocket',{cols:[60],rows:[70],cells:[[1]],h:{1:60},t:1.35,f:1},{ends:{'v,0,1':'pocket'}});
const B=run('new+tab',{cols:[50],rows:[70],cells:[[1]],h:{1:40},t:1.35,f:1},{ends:{'v,0,0':'tab'}});
console.log('old/new together clash',clash([[A.pieces[0],0],[B.pieces[0],A.W]],A.W+B.W,A.D),
  'tab sits in pocket',hAt(B.pieces[0],A.W-2.5,1.35+70/4,A.W)>0, hAt(A.pieces[0],A.W-2.5,1.35+70/4)===0);
// a pocket and a tab on a split line next to an empty square: tab must touch its wall
run('split line + outer tab',{cols:[60,60],rows:[50,50],cells:[[1,2],[3,0]],h,t:1.35,f:1},{cuts:{'v,0,1':true},ends:{'v,1,1':'tab','h,1,1':'pocket'}});
// every part must be one connected solid (no floating tabs or wall pieces)
function islands(p){const G=p.grid,H=G.H,seen=H.map(r=>r.map(()=>0));let n=0;
  for(let b=0;b<H.length;b++)for(let a=0;a<H[0].length;a++){if(!H[b][a]||seen[b][a])continue;n++;const st=[[b,a]];seen[b][a]=1;
    while(st.length){const[y,x]=st.pop();for(const[dy,dx]of[[1,0],[-1,0],[0,1],[0,-1]]){const yy=y+dy,xx=x+dx;
      if(H[yy]&&H[yy][xx]&&!seen[yy][xx]&&G.xs[xx+1]-G.xs[xx]>1e-6&&G.ys[yy+1]-G.ys[yy]>1e-6){seen[yy][xx]=1;st.push([yy,xx]);}}}}return n;}
const cases=[[{cols:[70,70,62],rows:[60,60,60],cells:[[1,0,0],[2,0,0],[3,3,4]],h,t:1.35,f:1},{cuts:{'h,2,0':true},ends:{'v,2,3':'pocket','v,0,1':'tab'}}],
 [{cols:[60,60],rows:[50,50],cells:[[1,2],[3,0]],h,t:1.35,f:1},{cuts:{'v,0,1':true},ends:{'v,1,1':'tab','h,1,1':'pocket'}}],
 [E,{cuts:{'v,0,1':true,'h,1,0':true},ends:{'v,1,3':'tab','h,0,1':'pocket'}}]];
for(const [L,o] of cases){const R=g.planParts(L,Object.assign({bw:220,bd:220,joints:true,clearance:0.2},o));
  console.log('islands',R.pieces.map(islands).join('/'),'bad',R.pieces.map(p=>edges(p.tris)).join('/'),'clash',clash(R.pieces.map(p=>[p,0]),R.W,R.D),JSON.stringify(Object.values(R.endInfo).map(e=>e.status)));}

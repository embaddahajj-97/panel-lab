/* Panel Lab CAD — small solid-modelling kernel (no dependencies).
   Solids are lists of convex polygons; booleans use BSP trees (the classic csg.js method).
   Units: mm. Works in the browser (window.CADK) and in Node (module.exports). */
(function(root){
'use strict';
const EPS=1e-5;
// ---------- vectors ----------
const v=(x,y,z)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.sqrt(dot(a,a)),
 unit=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
// ---------- plane / polygon ----------
function Plane(n,w){this.n=n;this.w=w}
Plane.from=(a,b,c)=>{const n=unit(cross(sub(b,a),sub(c,a)));return new Plane(n,dot(n,a))};
Plane.prototype.flip=function(){this.n=mul(this.n,-1);this.w=-this.w};
Plane.prototype.clone=function(){return new Plane(this.n.slice(),this.w)};
const CO=0,FR=1,BK=2,SP=3;
Plane.prototype.split=function(poly,cf,cb,f,b){
 let pt=0;const types=[];
 for(const p of poly.v){const t=dot(this.n,p)-this.w,ty=t<-EPS?BK:t>EPS?FR:CO;pt|=ty;types.push(ty)}
 if(pt===CO)(dot(this.n,poly.plane.n)>0?cf:cb).push(poly);
 else if(pt===FR)f.push(poly);else if(pt===BK)b.push(poly);
 else{const F=[],B=[];for(let i=0;i<poly.v.length;i++){const j=(i+1)%poly.v.length,ti=types[i],tj=types[j],vi=poly.v[i],vj=poly.v[j];
   if(ti!==BK)F.push(vi);if(ti!==FR)B.push(ti!==BK?vi.slice():vi);
   if((ti|tj)===SP){const t=(this.w-dot(this.n,vi))/dot(this.n,sub(vj,vi)),m=lerp(vi,vj,t);F.push(m);B.push(m.slice())}}
  if(F.length>=3)f.push(new Poly(F,poly.plane.clone()));if(B.length>=3)b.push(new Poly(B,poly.plane.clone()))}};
function Poly(vs,plane){this.v=vs;this.plane=plane||Plane.from(vs[0],vs[1],vs[2])}
Poly.prototype.clone=function(){return new Poly(this.v.map(p=>p.slice()),this.plane.clone())};
Poly.prototype.flip=function(){this.v.reverse();this.plane.flip()};
// ---------- BSP node ----------
function Node(polys){this.plane=null;this.front=null;this.back=null;this.polys=[];if(polys)this.build(polys)}
Node.prototype.clone=function(){const n=new Node();n.plane=this.plane&&this.plane.clone();n.front=this.front&&this.front.clone();n.back=this.back&&this.back.clone();n.polys=this.polys.map(p=>p.clone());return n};
Node.prototype.invert=function(){for(const p of this.polys)p.flip();this.plane&&this.plane.flip();this.front&&this.front.invert();this.back&&this.back.invert();const t=this.front;this.front=this.back;this.back=t};
Node.prototype.clipPolys=function(polys){if(!this.plane)return polys.slice();let f=[],b=[];for(const p of polys)this.plane.split(p,f,b,f,b);
 if(this.front)f=this.front.clipPolys(f);b=this.back?this.back.clipPolys(b):[];return f.concat(b)};
Node.prototype.clipTo=function(bsp){this.polys=bsp.clipPolys(this.polys);this.front&&this.front.clipTo(bsp);this.back&&this.back.clipTo(bsp)};
Node.prototype.all=function(){let p=this.polys.slice();if(this.front)p=p.concat(this.front.all());if(this.back)p=p.concat(this.back.all());return p};
Node.prototype.build=function(polys){if(!polys.length)return;if(!this.plane)this.plane=polys[0].plane.clone();const f=[],b=[];
 for(const p of polys)this.plane.split(p,this.polys,this.polys,f,b);
 if(f.length){if(!this.front)this.front=new Node();this.front.build(f)}if(b.length){if(!this.back)this.back=new Node();this.back.build(b)}};
// ---------- solid ----------
function Solid(polys){this.p=polys||[]}
Solid.prototype.clone=function(){return new Solid(this.p.map(q=>q.clone()))};
Solid.prototype.union=function(o){if(!this.p.length)return o.clone();if(!o.p.length)return this.clone();const a=new Node(this.clone().p),b=new Node(o.clone().p);a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());return new Solid(a.all())};
Solid.prototype.subtract=function(o){if(!this.p.length||!o.p.length)return this.clone();const a=new Node(this.clone().p),b=new Node(o.clone().p);a.invert();a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all());a.invert();return new Solid(a.all())};
Solid.prototype.intersect=function(o){if(!this.p.length||!o.p.length)return new Solid();const a=new Node(this.clone().p),b=new Node(o.clone().p);a.invert();b.clipTo(a);b.invert();a.clipTo(b);b.clipTo(a);a.build(b.all());a.invert();return new Solid(a.all())};
Solid.prototype.map=function(f,flip){return new Solid(this.p.map(q=>{const vs=q.v.map(f);if(flip)vs.reverse();return new Poly(vs)}))};
Solid.prototype.translate=function(d){return this.map(p=>add(p,d))};
Solid.prototype.rotate=function(axis,deg,c){const a=deg*Math.PI/180,C=Math.cos(a),S=Math.sin(a),k=unit(axis),o=c||[0,0,0];
 return this.map(p=>{const q=sub(p,o),r=add(add(mul(q,C),mul(cross(k,q),S)),mul(k,dot(k,q)*(1-C)));return add(r,o)})};
Solid.prototype.scale=function(s,c){const o=c||[0,0,0];return this.map(p=>add(o,[(p[0]-o[0])*s[0],(p[1]-o[1])*s[1],(p[2]-o[2])*s[2]]),s[0]*s[1]*s[2]<0)};
Solid.prototype.mirror=function(axis,at){const i={x:0,y:1,z:2}[axis];return this.map(p=>{const q=p.slice();q[i]=2*(at||0)-q[i];return q},true)};
Solid.prototype.triangles=function(){const t=[];for(const q of this.p)for(let i=1;i<q.v.length-1;i++)t.push([q.v[0],q.v[i],q.v[i+1]]);return t};
Solid.prototype.props=function(){let V=0,A=0,cx=0,cy=0,cz=0;const bb=[1e18,1e18,1e18,-1e18,-1e18,-1e18];
 for(const[a,b,c]of this.triangles()){const dv=dot(a,cross(b,c))/6;V+=dv;cx+=dv*(a[0]+b[0]+c[0])/4;cy+=dv*(a[1]+b[1]+c[1])/4;cz+=dv*(a[2]+b[2]+c[2])/4;A+=len(cross(sub(b,a),sub(c,a)))/2;
  for(const p of[a,b,c])for(let k=0;k<3;k++){bb[k]=Math.min(bb[k],p[k]);bb[k+3]=Math.max(bb[k+3],p[k])}}
 return{volume:V,area:A,com:V?[cx/V,cy/V,cz/V]:[0,0,0],bbox:this.p.length?bb:[0,0,0,0,0,0]}};
// ---------- 2D helpers ----------
const area2=pts=>{let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
function clean2(pts){const out=[];for(const p of pts){const l=out[out.length-1];if(!l||Math.hypot(p[0]-l[0],p[1]-l[1])>1e-6)out.push(p)}
 if(out.length>1&&Math.hypot(out[0][0]-out[out.length-1][0],out[0][1]-out[out.length-1][1])<1e-6)out.pop();return out}
function earcut2(pts){// simple polygon (CCW) -> triangles of indices
 const n=pts.length,idx=[...Array(n).keys()],tri=[];let guard=0;
 const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const inside=(p,a,b,c)=>cr(a,b,p)>=-1e-12&&cr(b,c,p)>=-1e-12&&cr(c,a,p)>=-1e-12;
 while(idx.length>3&&guard++<n*n){let cut=false;for(let i=0;i<idx.length;i++){const ia=idx[(i+idx.length-1)%idx.length],ib=idx[i],ic=idx[(i+1)%idx.length],a=pts[ia],b=pts[ib],c=pts[ic];
   if(cr(a,b,c)<=1e-12)continue;let ok=true;for(const j of idx){if(j===ia||j===ib||j===ic)continue;if(inside(pts[j],a,b,c)){ok=false;break}}
   if(ok){tri.push([ia,ib,ic]);idx.splice(i,1);cut=true;break}}if(!cut)break}
 if(idx.length===3)tri.push([idx[0],idx[1],idx[2]]);return tri}
// prism from a simple 2D polygon (local x,y) extruded along local z from z0 to z1, then placed by frame
function prism(pts2,z0,z1){let p=clean2(pts2);if(p.length<3)return new Solid();if(area2(p)<0)p=p.slice().reverse();
 const polys=[],n=p.length,B=p.map(q=>[q[0],q[1],z0]),T=p.map(q=>[q[0],q[1],z1]);
 for(const[a,b,c]of earcut2(p)){polys.push(new Poly([B[a],B[c],B[b]].map(x=>x.slice())));polys.push(new Poly([T[a],T[b],T[c]].map(x=>x.slice())))}
 for(let i=0;i<n;i++){const j=(i+1)%n;polys.push(new Poly([B[i].slice(),B[j].slice(),T[j].slice(),T[i].slice()]))}
 return new Solid(polys.filter(q=>len(q.plane.n)>0.5))}
// sketch planes: local (u,v,n) -> world
const PLANES={Top:{u:[1,0,0],v:[0,1,0],n:[0,0,1]},Front:{u:[1,0,0],v:[0,0,1],n:[0,-1,0]},Right:{u:[0,1,0],v:[0,0,1],n:[1,0,0]}};
function toPlane(s,plane,off){const P=PLANES[plane]||PLANES.Top,o=off||0;
 const m=q=>add(add(mul(P.u,q[0]),mul(P.v,q[1])),mul(P.n,q[2]+o));
 const det=dot(cross(P.u,P.v),P.n);return s.map(m,det<0)}
// profile: {outer:[[x,y]..], holes:[[[x,y]..]..]}
function extrude(profiles,depth,opt){opt=opt||{};let d0=0,d1=depth;if(opt.mid){d0=-depth/2;d1=depth/2}else if(depth<0){d0=depth;d1=0}
 let s=new Solid();for(const pr of profiles){let b=prism(pr.outer,d0,d1);for(const h of pr.holes||[])b=b.subtract(prism(h,d0-1,d1+1));s=s.union(b)}
 return toPlane(s,opt.plane||'Top',opt.offset||0)}
// revolve a closed profile (x = radius >= 0, y = height) about the sketch Y axis
function revolve(profile,deg,opt){opt=opt||{};let p=clean2(profile.map(q=>[Math.max(0,q[0]),q[1]]));if(p.length<3)return new Solid();if(area2(p)<0)p=p.slice().reverse();
 const full=deg>=359.999,segs=Math.max(8,Math.round(64*Math.min(360,deg)/360)),A=Math.min(360,deg)*Math.PI/180,polys=[];
 const at=(q,k)=>{const a=k/segs*A;return[q[0]*Math.cos(a),q[0]*Math.sin(a),q[1]]};
 for(let k=0;k<segs;k++)for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const vs=[at(a,k),at(b,k),at(b,k+1),at(a,k+1)].filter((q,j,arr)=>arr.findIndex(r=>Math.hypot(r[0]-q[0],r[1]-q[1],r[2]-q[2])<1e-7)===j);
  if(vs.length>=3){const pl=new Poly(vs);if(len(pl.plane.n)>0.5)polys.push(pl)}}
 if(!full){const tri=earcut2(p);for(const[a,b,c]of tri){polys.push(new Poly([at(p[a],0),at(p[c],0),at(p[b],0)]));polys.push(new Poly([at(p[a],segs),at(p[b],segs),at(p[c],segs)]))}}
 // sketch Y axis is the world Z axis of this local frame; map local (x,y,z)=(r cos, r sin, h) to sketch plane: X=x, Y=h, N=y
 const s=new Solid(polys.filter(q=>len(q.plane.n)>0.5)).map(q=>[q[0],q[2],-q[1]]);
 if(s.props().volume<0)for(const q of s.p)q.flip();
 return toPlane(s,opt.plane||'Front',opt.offset||0)}
function box(w,d,h){return prism([[0,0],[w,0],[w,d],[0,d]],0,h)}
function circle2(r,n){n=n||48;return Array.from({length:n},(_,i)=>[r*Math.cos(i/n*2*Math.PI),r*Math.sin(i/n*2*Math.PI)])}
function cylinder(r,h,n){return prism(circle2(r,n),0,h)}
function cone(r1,r2,h,n){n=n||48;const polys=[],B=circle2(r1,n).map(q=>[q[0],q[1],0]),T=circle2(Math.max(r2,1e-4),n).map(q=>[q[0],q[1],h]);
 polys.push(new Poly(B.slice().reverse().map(q=>q.slice())));polys.push(new Poly(T.map(q=>q.slice())));
 for(let i=0;i<n;i++){const j=(i+1)%n;polys.push(new Poly([B[i].slice(),B[j].slice(),T[j].slice(),T[i].slice()]))}return new Solid(polys)}
function sphere(r,n){n=n||24;const polys=[],P=(i,j)=>{const t=i/n*Math.PI,f=j/(2*n)*2*Math.PI;return[r*Math.sin(t)*Math.cos(f),r*Math.sin(t)*Math.sin(f),r*Math.cos(t)]};
 for(let i=0;i<n;i++)for(let j=0;j<2*n;j++){const vs=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)].filter((q,k,arr)=>arr.findIndex(r2=>Math.hypot(r2[0]-q[0],r2[1]-q[1],r2[2]-q[2])<1e-7)===k);if(vs.length>=3)polys.push(new Poly(vs))}
 return new Solid(polys)}
function torus(R,r,n){n=n||32;const prof=circle2(r,24).map(q=>[q[0]+R,q[1]]);return revolve(prof,360,{plane:'Top'})}
const api={Solid,Poly,Plane,extrude,revolve,box,cylinder,cone,sphere,torus,prism,toPlane,circle2,earcut2,area2,PLANES};

/* Feature edges: real crease edges only. Seams between coplanar pieces (from boolean splits and
   T-junctions) are ignored by splitting every line into intervals and comparing face normals. */
Solid.prototype.featureEdges=function(deg,view){const cosT=Math.cos((deg||20)*Math.PI/180),G=new Map(),q=(x,s)=>Math.round(x*s);
 for(const P of this.p){const n=P.plane.n,v=P.v;for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const L=Math.hypot(d[0],d[1],d[2]);if(L<1e-7)continue;d=d.map(x=>x/L);
  const ax=Math.abs(d[0])>1e-9?0:Math.abs(d[1])>1e-9?1:2;if(d[ax]<0)d=d.map(x=>-x);const ta=a[0]*d[0]+a[1]*d[1]+a[2]*d[2],tb=b[0]*d[0]+b[1]*d[1]+b[2]*d[2],f=[a[0]-ta*d[0],a[1]-ta*d[1],a[2]-ta*d[2]];
  const key=q(d[0],2e4)+','+q(d[1],2e4)+','+q(d[2],2e4)+'|'+q(f[0],200)+','+q(f[1],200)+','+q(f[2],200);let g=G.get(key);if(!g){g={d,f,s:[]};G.set(key,g)}g.s.push([Math.min(ta,tb),Math.max(ta,tb),n])}}
 const out=[];for(const g of G.values()){const ts=[];for(const s of g.s)ts.push(s[0],s[1]);ts.sort((x,y)=>x-y);const u=[];for(const t of ts)if(!u.length||t-u[u.length-1]>1e-5)u.push(t);
  let run=null;const flush=()=>{if(run){out.push([run[0],run[1],g]);run=null}};
  for(let i=0;i<u.length-1;i++){const m=(u[i]+u[i+1])/2,ns=[];for(const s of g.s)if(s[0]<m&&s[1]>m)ns.push(s[2]);let crease=ns.length===1;if(view&&!crease){let pos=false,neg=false;for(const n of ns){const d=n[0]*view[0]+n[1]*view[1]+n[2]*view[2];if(d>1e-6)pos=true;else if(d<-1e-6)neg=true}crease=pos&&neg}
   for(let a=0;a<ns.length&&!crease;a++)for(let b=a+1;b<ns.length;b++){const c=ns[a][0]*ns[b][0]+ns[a][1]*ns[b][1]+ns[a][2]*ns[b][2];if(c<cosT&&c>-0.9999){crease=true;break}}
   if(crease){if(run&&Math.abs(run[1]-u[i])<1e-6)run[1]=u[i+1];else{flush();run=[u[i],u[i+1]]}}else flush()}flush()}
 return out.map(([t0,t1,g])=>[[g.f[0]+g.d[0]*t0,g.f[1]+g.d[1]*t0,g.f[2]+g.d[2]*t0],[g.f[0]+g.d[0]*t1,g.f[1]+g.d[1]*t1,g.f[2]+g.d[2]*t1]])};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CADK=api;
})(typeof window!=='undefined'?window:globalThis);

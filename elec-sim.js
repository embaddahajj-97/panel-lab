/* Panel Lab · Electronics simulator
   Modified nodal analysis with Newton–Raphson for diodes, LEDs, BJTs, MOSFETs, op-amps,
   backward-Euler for capacitors/inductors, and latched logic for 555, 74HC gates and relays.
   Everything is on a 0.1" grid: boards supply holes and internal strips, wires join points,
   component pins sit on grid points. */
(function(root){
'use strict';
const VT=0.025852;

/* ------------------------------ boards ------------------------------ */
const railOK=x=>(x-3)%6!==5;
function breadboard(cols){return()=>{const H=[];
 for(let c=1;c<=cols;c++){const x=c+1;
  [['a',4],['b',5],['c',6],['d',7],['e',8]].forEach(([r,y])=>H.push({x,y,g:'T'+c,lab:r+c}));
  [['f',11],['g',12],['h',13],['i',14],['j',15]].forEach(([r,y])=>H.push({x,y,g:'B'+c,lab:r+c}))}
 for(let x=3;x<=cols;x++)if(railOK(x)){H.push({x,y:1,g:'RT+',lab:'+ rail'},{x,y:2,g:'RT-',lab:'− rail'},{x,y:17,g:'RB+',lab:'+ rail'},{x,y:18,g:'RB-',lab:'− rail'})}
 return H}}
const UNO_TOP=[['SCL',8],['SDA',9],['AREF',10],['GND',11],['D13',12],['D12',13],['D11',14],['D10',15],['D9',16],['D8',17],['D7',19],['D6',20],['D5',21],['D4',22],['D3',23],['D2',24],['D1',25],['D0',26]];
const UNO_BOT=[['IOREF',10],['RESET',11],['3V3',12],['5V',13],['GND',14],['GND',15],['VIN',16],['A0',18],['A1',19],['A2',20],['A3',21],['A4',22],['A5',23]];
const BOARDS={
 bb_full:{n:'Breadboard (830 points)',w:66,h:20,holes:breadboard(63)},
 bb_half:{n:'Half breadboard (400 points)',w:33,h:20,holes:breadboard(30)},
 perf:{n:'Perfboard',w:32,h:22,holes:()=>{const H=[];for(let y=1;y<=20;y++)for(let x=1;x<=30;x++)H.push({x,y,g:'P'+x+'_'+y,lab:'pad '+x+','+y});return H}},
 strip:{n:'Stripboard',w:32,h:22,holes:()=>{const H=[];for(let y=1;y<=20;y++)for(let x=1;x<=30;x++)H.push({x,y,g:'S'+y,lab:'strip '+y});return H}},
 uno:{n:'Arduino Uno',w:27,h:21,holes:()=>UNO_TOP.map(([l,x])=>({x,y:1,g:l==='GND'?'GND':l,lab:l})).concat(UNO_BOT.map(([l,x])=>({x,y:20,g:l==='GND'?'GND':l,lab:l})))}};

/* ---------------------------- components ---------------------------- */
const dip=n=>{const f=[];for(let i=0;i<n/2;i++)f.push([i,0]);for(let i=0;i<n/2;i++)f.push([n/2-1-i,-3]);return f};
const LEDC={red:{vf:1.8,col:'#ff2a2a'},green:{vf:2.1,col:'#2bea62'},blue:{vf:3.0,col:'#3d8bff'},yellow:{vf:2.0,col:'#ffd21f'},white:{vf:3.0,col:'#ffffff'},orange:{vf:1.95,col:'#ff8a1f'}};
const C={
 res:{n:'Resistor',cat:'Passive',two:1,span:4,pins:['1','2'],def:{R:1000,W:0.25}},
 pot:{n:'Potentiometer',cat:'Passive',foot:[[0,0],[2,0],[4,0]],pins:['1','Wiper','3'],def:{R:10000,pos:0.5}},
 ldr:{n:'LDR (light sensor)',cat:'Passive',two:1,span:2,pins:['1','2'],def:{light:0.7}},
 ntc:{n:'Thermistor NTC 10k',cat:'Passive',two:1,span:2,pins:['1','2'],def:{temp:25}},
 cap:{n:'Ceramic capacitor',cat:'Passive',two:1,span:2,pins:['1','2'],def:{C:1e-7}},
 ecap:{n:'Electrolytic capacitor',cat:'Passive',two:1,span:2,pins:['+','−'],def:{C:1e-4}},
 ind:{n:'Inductor',cat:'Passive',two:1,span:4,pins:['1','2'],def:{L:1e-3}},
 fuse:{n:'Fuse',cat:'Passive',two:1,span:4,pins:['1','2'],def:{A:0.5}},
 diode:{n:'Diode 1N4007',cat:'Semiconductors',two:1,span:4,pins:['Anode','Cathode'],def:{}},
 zener:{n:'Zener diode',cat:'Semiconductors',two:1,span:4,pins:['Anode','Cathode'],def:{Vz:5.1}},
 led:{n:'LED',cat:'Semiconductors',two:1,span:1,pins:['Anode (+)','Cathode (−)'],def:{color:'red'}},
 rgb:{n:'RGB LED (common cathode)',cat:'Semiconductors',foot:[[0,0],[1,0],[2,0],[3,0]],pins:['Red','Cathode (−)','Green','Blue'],def:{}},
 npn:{n:'NPN transistor BC547',cat:'Semiconductors',foot:[[0,0],[1,0],[2,0]],pins:['Collector','Base','Emitter'],def:{beta:200}},
 pnp:{n:'PNP transistor BC557',cat:'Semiconductors',foot:[[0,0],[1,0],[2,0]],pins:['Collector','Base','Emitter'],def:{beta:200}},
 nmos:{n:'N-MOSFET IRLZ44N',cat:'Semiconductors',foot:[[0,0],[1,0],[2,0]],pins:['Gate','Drain','Source'],def:{}},
 pmos:{n:'P-MOSFET IRF9540',cat:'Semiconductors',foot:[[0,0],[1,0],[2,0]],pins:['Gate','Drain','Source'],def:{}},
 reg7805:{n:'7805 regulator 5V',cat:'ICs',foot:[[0,0],[1,0],[2,0]],pins:['IN','GND','OUT'],def:{}},
 ams33:{n:'AMS1117 regulator 3.3V',cat:'ICs',foot:[[0,0],[1,0],[2,0]],pins:['IN','GND','OUT'],def:{}},
 ic555:{n:'555 timer',cat:'ICs',foot:dip(8),pins:['GND','TRIG','OUT','RESET','CTRL','THR','DIS','VCC'],def:{}},
 lm358:{n:'LM358 dual op-amp',cat:'ICs',foot:dip(8),pins:['OUT1','IN1−','IN1+','GND','IN2+','IN2−','OUT2','VCC'],def:{}},
 and7408:{n:'74HC08 quad AND',cat:'ICs',foot:dip(14),pins:['1A','1B','1Y','2A','2B','2Y','GND','3Y','3A','3B','4Y','4A','4B','VCC'],def:{}},
 or7432:{n:'74HC32 quad OR',cat:'ICs',foot:dip(14),pins:['1A','1B','1Y','2A','2B','2Y','GND','3Y','3A','3B','4Y','4A','4B','VCC'],def:{}},
 nand7400:{n:'74HC00 quad NAND',cat:'ICs',foot:dip(14),pins:['1A','1B','1Y','2A','2B','2Y','GND','3Y','3A','3B','4Y','4A','4B','VCC'],def:{}},
 xor7486:{n:'74HC86 quad XOR',cat:'ICs',foot:dip(14),pins:['1A','1B','1Y','2A','2B','2Y','GND','3Y','3A','3B','4Y','4A','4B','VCC'],def:{}},
 not7404:{n:'74HC04 hex NOT',cat:'ICs',foot:dip(14),pins:['1A','1Y','2A','2Y','3A','3Y','GND','4Y','4A','5Y','5A','6Y','6A','VCC'],def:{}},
 lamp:{n:'Lamp 6V',cat:'Output',two:1,span:2,pins:['1','2'],def:{}},
 motor:{n:'DC motor',cat:'Output',two:1,span:2,pins:['+','−'],def:{}},
 buzzer:{n:'Buzzer 5V',cat:'Output',two:1,span:2,pins:['+','−'],def:{}},
 seg7:{n:'7-segment display',cat:'Output',foot:[[0,0],[1,0],[2,0],[3,0],[4,0],[4,-6],[3,-6],[2,-6],[1,-6],[0,-6]],pins:['e','d','COM','c','dp','b','a','COM','f','g'],def:{ca:false}},
 relay:{n:'Relay 5V',cat:'Output',foot:[[0,0],[1,0],[2,0],[3,0],[4,0]],pins:['Coil 1','Coil 2','COM','NO','NC'],def:{}},
 button:{n:'Push button',cat:'Input',two:1,span:2,pins:['1','2'],def:{}},
 sw:{n:'Toggle switch',cat:'Input',two:1,span:2,pins:['1','2'],def:{on:false}},
 spdt:{n:'Slide switch SPDT',cat:'Input',foot:[[0,0],[1,0],[2,0]],pins:['A','COM','B'],def:{pos:0}},
 bat9:{n:'9V battery',cat:'Power',free:1,src:1,pins:['+','−'],def:{V:9,r:1.5}},
 bat2aa:{n:'2 × AA battery (3V)',cat:'Power',free:1,src:1,pins:['+','−'],def:{V:3,r:0.3}},
 bat4aa:{n:'4 × AA battery (6V)',cat:'Power',free:1,src:1,pins:['+','−'],def:{V:6,r:0.6}},
 coin:{n:'Coin cell CR2032 (3V)',cat:'Power',free:1,src:1,pins:['+','−'],def:{V:3,r:20}},
 liion:{n:'Li-ion 18650 (3.7V)',cat:'Power',free:1,src:1,pins:['+','−'],def:{V:3.7,r:0.08}},
 supply:{n:'Bench power supply',cat:'Power',free:1,src:1,pins:['+','−'],def:{V:5,r:0.01}},
 psu24:{n:'Power supply 24 V DC (DIN rail)',cat:'Power',free:1,src:1,pins:['+V','−V'],def:{V:24,r:0.02,A:5}},
 meter:{n:'Multimeter',cat:'Instruments',free:1,pins:['Red (V/A)','Black (COM)'],def:{mode:'V'}},
 scope:{n:'Oscilloscope',cat:'Instruments',free:1,pins:['CH1','CH2','GND'],def:{tdiv:0.2,vdiv:2}}};

function footprint(c){const T=C[c.type];if(T.free)return null;if(T.two)return[[0,0],[c.span||T.span,0]];return T.foot}
const rotP=(x,y,r)=>{for(let i=0;i<r;i++)[x,y]=[-y,x];return[x,y]};
function pinsOf(c){const T=C[c.type];if(!T)return[];if(T.free)return c.p.map(p=>p.slice());const r=((c.rot||0)%4+4)%4;return footprint(c).map(([dx,dy])=>{const[x,y]=rotP(dx,dy,r);return[c.x+x,c.y+y]})}

/* ------------------------------ netlist ------------------------------ */
function build(st){const par=new Map(),find=k=>{let r=k;while(par.get(r)!==r)r=par.get(r);while(par.get(k)!==r){const n=par.get(k);par.set(k,r);k=n}return r},
 add=k=>{if(!par.has(k))par.set(k,k)},uni=(a,b)=>{add(a);add(b);const x=find(a),y=find(b);if(x!==y)par.set(x,y)};
 const holes=new Map(),rep={},uno=[];
 for(const b of st.boards){const B=BOARDS[b.type];if(!B)continue;const lab={};for(const h of B.holes()){const k=(b.x+h.x)+','+(b.y+h.y);add(k);holes.set(k,{b,h});const g=b.id+':'+h.g;if(rep[g])uni(k,rep[g]);else rep[g]=k;if(b.type==='uno'&&!lab[h.lab])lab[h.lab]=k}if(b.type==='uno')uno.push({b,lab})}
 for(const w of st.wires)uni(w.a.join(','),w.b.join(','));
 const cp=new Map();for(const c of st.comps){if(!C[c.type])continue;const P=pinsOf(c).map(p=>p.join(','));P.forEach(add);cp.set(c.id,P)}
 const netId=new Map();let nn=0;const groups=new Map();
 for(const k of par.keys()){const r=find(k);if(!netId.has(r)){netId.set(r,nn);groups.set(nn,[]);nn++}groups.get(netId.get(r)).push(k)}
 const net=k=>{if(!par.has(k))return -1;return netId.get(find(k))};
 let gnd=-1;if(uno.length&&uno[0].lab.GND)gnd=net(uno[0].lab.GND);
 if(gnd<0)for(const c of st.comps)if(C[c.type]&&C[c.type].src){gnd=net(cp.get(c.id)[1]);break}
 const used=new Set();for(const P of cp.values())P.forEach(k=>used.add(net(k)));
 const nodeOf=new Map();let n=0;for(const id of used){if(id===gnd)continue;nodeOf.set(id,n++)}
 const node=id=>id===gnd?-1:(nodeOf.has(id)?nodeOf.get(id):null);
 const compNodes=new Map();for(const[id,P]of cp)compNodes.set(id,P.map(k=>node(net(k))));
 const unoNodes=uno.map(u=>{const o={};for(const l in u.lab){const nd=node(net(u.lab[l]));o[l]=nd}return{b:u.b,nodes:o}});
 return{n,holes,groups,net,gnd,node,compNodes,unoNodes}}

/* ------------------------------ helpers ------------------------------ */
function dexp(x){if(x>90){const e=Math.exp(90);return[e*(1+x-90),e]}if(x<-60)return[0,0];const e=Math.exp(x);return[e,e]}
function pnjlim(vn,vo,vt,vc){if(vn>vc&&Math.abs(vn-vo)>2*vt){if(vo>0){const a=1+(vn-vo)/vt;vn=a>0?vo+vt*Math.log(a):vc}else vn=vt*Math.log(Math.max(vn/vt,1e-30))}return vn}
function Junc(Is,n){this.Is=Is;this.nvt=n*VT;this.vc=this.nvt*Math.log(this.nvt/(Math.SQRT2*Is));this.vl=0}
let LIMITED=false;
Junc.prototype.lin=function(v){const v0=v;v=pnjlim(v,this.vl,this.nvt,this.vc);if(Math.abs(v-v0)>1e-9)LIMITED=true;this.vl=v;const[e,de]=dexp(v/this.nvt);return[this.Is*(e-1),this.Is*de/this.nvt+1e-12,v]};
Junc.prototype.I=function(v){return this.Is*(dexp(v/this.nvt)[0]-1)};
function stampJ(S,a,k,J,off){off=off||0;const[i,g,vl]=J.lin(S.V(a)-S.V(k)-off);const ieq=i-g*vl-g*off;S.cond(a,k,g);S.cur(a,ieq);S.cur(k,-ieq)}
const ledJ=col=>{const vf=(LEDC[col]||LEDC.red).vf;return new Junc(0.02/Math.exp(vf/(2*VT)),2)};

/* ------------------------------ devices ------------------------------ */
const DEV={};
const R2=(fR)=>(c,nd)=>({stamp(S){S.cond(nd[0],nd[1],1/Math.max(fR(c),1e-4))},accept(A){const R=Math.max(fR(c),1e-4),v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:v/R,p:v*v/R,R}}});
DEV.res=(c,nd)=>({heat:0,stamp(S){S.cond(nd[0],nd[1],c.burnt?1e-12:1/Math.max(+c.props.R||1,1e-3))},
 accept(A){const R=Math.max(+c.props.R||1,1e-3),v=A.V(nd[0])-A.V(nd[1]),i=c.burnt?0:v/R,p=v*i,W=+c.props.W||0.25;if(p>2*W)this.heat+=A.dt;else this.heat=Math.max(0,this.heat-A.dt);if(this.heat>1.5&&!c.burnt){c.burnt=true;A.warn('Resistor '+fmtR(R)+' burnt — too much power ('+p.toFixed(2)+' W for a '+W+' W resistor)')}this.info={v,i,p,hot:p>W}}});
DEV.ldr=R2(c=>Math.pow(10,6-3*Math.max(0,Math.min(1,+c.props.light))));
DEV.ntc=R2(c=>10000*Math.exp(3950*(1/(273.15+(+c.props.temp))-1/298.15)));
DEV.lamp=(c,nd)=>({stamp(S){S.cond(nd[0],nd[1],1/120)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:v/120,p:v*v/120,bright:Math.min(1.4,v*v/120/0.3)}}});
DEV.motor=(c,nd)=>({stamp(S){S.cond(nd[0],nd[1],1/8)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:v/8,speed:Math.max(-1.5,Math.min(1.5,v/6))};c._ang=((c._ang||0)+this.info.speed*A.dt*2000)%360}});
DEV.buzzer=(c,nd)=>({stamp(S){S.cond(nd[0],nd[1],1/250)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:v/250,on:v/250>0.006}}});
DEV.fuse=(c,nd)=>({t:0,stamp(S){S.cond(nd[0],nd[1],c.blown?1e-12:1/0.2)},accept(A){const v=A.V(nd[0])-A.V(nd[1]),i=c.blown?0:v/0.2;if(Math.abs(i)>(+c.props.A||0.5))this.t+=A.dt;else this.t=0;if(this.t>0.05&&!c.blown){c.blown=true;A.warn('Fuse blown ('+Math.abs(i).toFixed(2)+' A > '+c.props.A+' A)')}this.info={v,i}}});
DEV.pot=(c,nd)=>({stamp(S){const R=Math.max(+c.props.R||1,2),p=Math.max(0,Math.min(1,+c.props.pos));S.cond(nd[0],nd[1],1/Math.max(1,R*p));S.cond(nd[1],nd[2],1/Math.max(1,R*(1-p)))},accept(A){this.info={vw:A.V(nd[1])-A.V(nd[0])}}});
DEV.cap=DEV.ecap=(c,nd)=>({vp:0,t:0,stamp(S){const g=(+c.props.C||1e-9)/S.dt;if(c.burnt){S.cond(nd[0],nd[1],1e-12);return}S.cond(nd[0],nd[1],g);S.cur(nd[0],-g*this.vp);S.cur(nd[1],g*this.vp)},
 accept(A){const v=A.V(nd[0])-A.V(nd[1]),g=(+c.props.C||1e-9)/A.dt,i=c.burnt?0:g*(v-this.vp);this.vp=v;let rev=false;if(c.type==='ecap'&&v<-0.6){rev=true;this.t+=A.dt;if(v<-2.5&&this.t>1&&!c.burnt){c.burnt=true;A.warn('Electrolytic capacitor connected backwards — it popped!')}}else this.t=0;this.info={v,i,rev}}});
DEV.ind=(c,nd)=>({ip:0,stamp(S){const g=S.dt/(+c.props.L||1e-6);S.cond(nd[0],nd[1],g+1e-9);S.cur(nd[0],this.ip);S.cur(nd[1],-this.ip)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.ip+=A.dt/(+c.props.L||1e-6)*v;this.info={v,i:this.ip}}});
DEV.button=(c,nd)=>({stamp(S){S.cond(nd[0],nd[1],c._pressed?100:1e-10)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:c._pressed?v*100:0}}});
DEV.sw=(c,nd)=>({stamp(S){S.cond(nd[0],nd[1],c.props.on?100:1e-10)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:c.props.on?v*100:0}}});
DEV.spdt=(c,nd)=>({stamp(S){const b=+c.props.pos===1;S.cond(nd[1],nd[0],b?1e-10:100);S.cond(nd[1],nd[2],b?100:1e-10)},accept(A){this.info={}}});
DEV.diode=(c,nd)=>{const J=new Junc(5e-9,1.8);return{stamp(S){stampJ(S,nd[0],nd[1],J)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:J.I(v)}}}};
DEV.zener=(c,nd)=>{const J=new Junc(5e-9,1.8),Jr=new Junc(1e-6,1);return{stamp(S){stampJ(S,nd[0],nd[1],J);stampJ(S,nd[1],nd[0],Jr,+c.props.Vz||5.1)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={v,i:J.I(v)-Jr.I(-v-(+c.props.Vz||5.1))}}}};
DEV.led=(c,nd)=>{let J=ledJ(c.props.color),col=c.props.color;return{t:0,stamp(S){if(col!==c.props.color){J=ledJ(c.props.color);col=c.props.color}if(c.burnt){S.cond(nd[0],nd[1],1e-12);return}stampJ(S,nd[0],nd[1],J)},
 accept(A){const v=A.V(nd[0])-A.V(nd[1]),i=c.burnt?0:J.I(v);if(i>0.05)this.t+=A.dt;else this.t=0;if(this.t>0.15&&!c.burnt){c.burnt=true;A.warn('LED burnt ('+(i*1000).toFixed(0)+' mA) — add a resistor in series (e.g. 220–470 Ω)')}this.info={v,i,bright:Math.max(0,Math.min(1.5,i/0.012))}}}};
DEV.rgb=(c,nd)=>{const J=[ledJ('red'),ledJ('green'),ledJ('blue')],P=[0,2,3];return{stamp(S){P.forEach((p,k)=>stampJ(S,nd[p],nd[1],J[k]))},accept(A){const b=P.map((p,k)=>Math.max(0,Math.min(1.5,J[k].I(A.V(nd[p])-A.V(nd[1]))/0.012)));this.info={b}}}};
DEV.seg7=(c,nd)=>{const segs=[6,5,3,1,0,8,9,4],J=segs.map(()=>ledJ('red'));return{stamp(S){S.cond(nd[2],nd[7],100);segs.forEach((p,k)=>c.props.ca?stampJ(S,nd[2],nd[p],J[k]):stampJ(S,nd[p],nd[2],J[k]))},
 accept(A){this.info={b:segs.map((p,k)=>{const v=c.props.ca?A.V(nd[2])-A.V(nd[p]):A.V(nd[p])-A.V(nd[2]);return Math.max(0,Math.min(1.5,J[k].I(v)/0.01))})}}}};
function bjt(c,nd,p){const Is=1e-14,br=3,Je=new Junc(Is,1),Jc=new Junc(Is,1);
 return{stamp(S){const[Cn,B,E]=nd,bf=+c.props.beta||200;const[iF,gF,ve]=Je.lin(p*(S.V(B)-S.V(E))),[iR,gR,vc]=Jc.lin(p*(S.V(B)-S.V(Cn)));
  const Ic=iF-iR-iR/br,Ib=iF/bf+iR/br,a=gF,b=-gR-gR/br,a2=gF/bf,b2=gR/br;
  const cC=p*(Ic-a*ve-b*vc),cB=p*(Ib-a2*ve-b2*vc);
  S.lin(Cn,[[B,a+b],[E,-a],[Cn,-b]],cC);S.lin(B,[[B,a2+b2],[E,-a2],[Cn,-b2]],cB);S.lin(E,[[B,-(a+b+a2+b2)],[E,a+a2],[Cn,b+b2]],-(cC+cB))},
  accept(A){const[Cn,B,E]=nd,bf=+c.props.beta||200,vbe=p*(A.V(B)-A.V(E)),vbc=p*(A.V(B)-A.V(Cn)),iF=Je.I(vbe),iR=Jc.I(vbc),ic=iF-iR-iR/br,ib=iF/bf+iR/br,vce=vbe-vbc;
   this.info={ic:p*ic,ib:p*ib,vbe:p*vbe,vce:p*vce,mode:vbe<0.5?'off (cut-off)':vce<0.25?'fully on (saturated)':'amplifying (active)'}}}}
DEV.npn=(c,nd)=>bjt(c,nd,1);DEV.pnp=(c,nd)=>bjt(c,nd,-1);
function mos(c,nd,p,Vth,k){const lam=0.01,s=0.04;
 const ev=(vgs,vds)=>{const u=(vgs-Vth)/s,sp=u>30?u*s:s*Math.log1p(Math.exp(u)),sg=u>30?1:1/(1+Math.exp(-u));let id,gm,gds;
  if(vds<sp){id=k*(sp*vds-vds*vds/2)*(1+lam*vds);gm=k*vds*(1+lam*vds)*sg;gds=k*(sp-vds)*(1+lam*vds)+k*(sp*vds-vds*vds/2)*lam}else{id=k/2*sp*sp*(1+lam*vds);gm=k*sp*(1+lam*vds)*sg;gds=k/2*sp*sp*lam}return[id,gm,gds+1e-9]};
 return{stamp(S){const[G,D,Sr]=nd;let dN=D,sN=Sr;if(p*(S.V(D)-S.V(Sr))<0){dN=Sr;sN=D}
  const vgs=p*(S.V(G)-S.V(sN)),vds=p*(S.V(dN)-S.V(sN)),[id,gm,gds]=ev(vgs,vds),c0=p*(id-gm*vgs-gds*vds);
  S.lin(dN,[[G,gm],[dN,gds],[sN,-gm-gds]],c0);S.lin(sN,[[G,-gm],[dN,-gds],[sN,gm+gds]],-c0);S.cond(G,Sr,1e-9)},
  accept(A){const[G,D,Sr]=nd;let vd=A.V(D),vs=A.V(Sr),sg=1;if(p*(vd-vs)<0){[vd,vs]=[vs,vd];sg=-1}const vgs=p*(A.V(G)-vs),vds=p*(vd-vs),id=ev(vgs,vds)[0]*sg*p;this.info={id,vgs:p*(A.V(G)-A.V(Sr)),vds:A.V(D)-A.V(Sr),mode:vgs<Vth?'off':'on'}}}}
DEV.nmos=(c,nd)=>mos(c,nd,1,1.8,25);DEV.pmos=(c,nd)=>mos(c,nd,-1,3,8);
function reg(Vo,drop){return(c,nd)=>({stamp(S){const[I,Gn,O]=nd,vin=S.V(I),vg=S.V(Gn),head=vin-vg-drop;let Vt,din,dg,g=20;
  if(head<=0){Vt=vg;din=0;dg=1;g=1e-6}else if(head<Vo){Vt=vin-drop;din=1;dg=0}else{Vt=Vo+vg;din=0;dg=1}
  const c0=-g*(Vt-din*vin-dg*vg);S.lin(O,[[O,g],[I,-g*din],[Gn,-g*dg]],c0);S.lin(I,[[O,-g],[I,g*din],[Gn,g*dg]],-c0);S.cond(I,Gn,1/2000)},
  accept(A){const[I,Gn,O]=nd;this.info={vin:A.V(I)-A.V(Gn),vout:A.V(O)-A.V(Gn)}}})}
DEV.reg7805=reg(5,2);DEV.ams33=reg(3.3,1.1);
DEV.ic555=(c,nd)=>{const[GND,TRIG,OUT,RST,CTRL,THR,DIS,VCC]=nd;return{Q:1,stamp(S){S.cond(VCC,CTRL,1/5000);S.cond(CTRL,GND,1/10000);S.cond(VCC,GND,1/3000);S.cond(TRIG,GND,1e-9);S.cond(THR,GND,1e-9);S.cond(RST,GND,1e-9);
  const g=1/10,pw=S.V(VCC)-S.V(GND)>3;if(this.Q&&pw){S.lin(OUT,[[OUT,g],[VCC,-g]],1.5*g);S.lin(VCC,[[OUT,-g],[VCC,g]],-1.5*g)}else S.cond(OUT,GND,g);S.cond(DIS,GND,this.Q&&pw?1e-9:1/10)},
  latch(A){const vg=A.V(GND),vcc=A.V(VCC)-vg,vc=A.V(CTRL)-vg,vt=A.V(TRIG)-vg,vh=A.V(THR)-vg,vr=A.V(RST)-vg;let q=this.Q;if(vcc<3||vr<0.7)q=0;else if(vt<vc/2)q=1;else if(vh>vc)q=0;const ch=q!==this.Q;this.Q=q;return ch},
  accept(A){this.info={out:this.Q?'HIGH':'LOW',vout:A.V(OUT)-A.V(GND)}}}};
function opamp(S,o,inn,inp,vcc,gnd){const vh=S.V(vcc)-1.5,vl=S.V(gnd)+0.02;if(vh<=vl+0.05){S.cond(o,gnd,1e-6);return}
 const mid=(vh+vl)/2,half=(vh-vl)/2,A=2e4,u=A*(S.V(inp)-S.V(inn))/half,th=Math.tanh(u),dp=A*(1-th*th),dvc=(1+th)/2,dg=(1-th)/2,Vt=mid+half*th,g=1/20;
 const c0=-g*(Vt-dp*S.V(inp)+dp*S.V(inn)-dvc*S.V(vcc)-dg*S.V(gnd)),co=[[o,g],[inp,-g*dp],[inn,g*dp],[vcc,-g*dvc],[gnd,-g*dg]],ret=th>0?vcc:gnd;
 S.lin(o,co,c0);S.lin(ret,co.map(([n,k])=>[n,-k]),-c0)}
DEV.lm358=(c,nd)=>({stamp(S){S.cond(nd[7],nd[3],1/9000);opamp(S,nd[0],nd[1],nd[2],nd[7],nd[3]);opamp(S,nd[6],nd[5],nd[4],nd[7],nd[3]);[1,2,4,5].forEach(i=>S.cond(nd[i],nd[3],1e-9))},accept(A){this.info={out1:A.V(nd[0])-A.V(nd[3]),out2:A.V(nd[6])-A.V(nd[3])}}});
const GATES4=[[0,1,2],[3,4,5],[8,9,7],[11,12,10]],GATES6=[[0,-1,1],[2,-1,3],[4,-1,5],[8,-1,7],[10,-1,9],[12,-1,11]];
function logic(gates,f){return(c,nd)=>{const VCC=nd[13],GND=nd[6];return{st:gates.map(()=>0),stamp(S){const pw=S.V(VCC)-S.V(GND)>1.5,g=1/25;S.cond(VCC,GND,1e-5);
  gates.forEach(([a,b,y],k)=>{S.cond(nd[a],GND,1e-9);if(b>=0)S.cond(nd[b],GND,1e-9);if(!pw)return;if(this.st[k]){S.lin(nd[y],[[nd[y],g],[VCC,-g]],0);S.lin(VCC,[[nd[y],-g],[VCC,g]],0)}else S.cond(nd[y],GND,g)})},
  latch(A){const vg=A.V(GND),half=(A.V(VCC)-vg)/2;let ch=false;gates.forEach(([a,b,y],k)=>{const x=A.V(nd[a])-vg>half?1:0,z=b>=0?(A.V(nd[b])-vg>half?1:0):0,o=f(x,z);if(o!==this.st[k]){this.st[k]=o;ch=true}});return ch},
  accept(A){this.info={outs:this.st.join(' ')}}}}}
DEV.and7408=logic(GATES4,(a,b)=>a&b);DEV.or7432=logic(GATES4,(a,b)=>a|b);DEV.nand7400=logic(GATES4,(a,b)=>1-(a&b));DEV.xor7486=logic(GATES4,(a,b)=>a^b);DEV.not7404=logic(GATES6,a=>1-a);
DEV.relay=(c,nd)=>({on:false,stamp(S){S.cond(nd[0],nd[1],1/70);S.cond(nd[2],nd[3],this.on?100:1e-10);S.cond(nd[2],nd[4],this.on?1e-10:100)},
 latch(A){const i=Math.abs(A.V(nd[0])-A.V(nd[1]))/70;let o=this.on;if(!o&&i>0.045)o=true;else if(o&&i<0.02)o=false;const ch=o!==this.on;this.on=o;return ch},accept(A){this.info={coil:(A.V(nd[0])-A.V(nd[1]))/70,on:this.on}}});
DEV.bat9=DEV.bat2aa=DEV.bat4aa=DEV.coin=DEV.liion=DEV.supply=DEV.psu24=(c,nd)=>({stamp(S){S.norton(nd[0],nd[1],+c.props.V||0,+c.props.r||0.1)},accept(A){const v=A.V(nd[0])-A.V(nd[1]),i=((+c.props.V||0)-v)/(+c.props.r||0.1);if(c.type==='psu24'&&Math.abs(i)>(+c.props.A||5))A.warn('24 V power supply overloaded ('+i.toFixed(1)+' A > '+(c.props.A||5)+' A)');if(Math.abs(i)>3&&c.type!=='supply'&&c.type!=='psu24')A.warn('Short circuit on the '+C[c.type].n+' ('+i.toFixed(1)+' A)!');if(c.type==='supply'&&Math.abs(i)>5)A.warn('Power supply overloaded ('+i.toFixed(1)+' A)');this.info={v,i}}});
DEV.meter=(c,nd)=>({stamp(S){S.cond(nd[0],nd[1],c.props.mode==='A'?20:1e-7)},accept(A){const v=A.V(nd[0])-A.V(nd[1]);this.info={reading:c.props.mode==='A'?v*20:v}}});
DEV.scope=(c,nd)=>({last:-1,stamp(S){S.cond(nd[0],nd[2],1e-6);S.cond(nd[1],nd[2],1e-6)},accept(A){const buf=c._buf||(c._buf=[]);if(A.t-this.last>=Math.max(0.0005,(+c.props.tdiv||0.2)/50)){this.last=A.t;buf.push([A.t,A.V(nd[0])-A.V(nd[2]),A.V(nd[1])-A.V(nd[2])]);const keep=(+c.props.tdiv||0.2)*10;while(buf.length&&buf[0][0]<A.t-keep)buf.shift()}this.info={v1:A.V(nd[0])-A.V(nd[2]),v2:A.V(nd[1])-A.V(nd[2])}}});

/* ------------------------------ solver ------------------------------ */
function gauss(A,b,n){for(let k=0;k<n;k++){let p=k,m=Math.abs(A[k*n+k]);for(let i=k+1;i<n;i++){const v=Math.abs(A[i*n+k]);if(v>m){m=v;p=i}}if(m<1e-18)return null;
 if(p!==k){for(let j=0;j<n;j++){const t=A[k*n+j];A[k*n+j]=A[p*n+j];A[p*n+j]=t}const t=b[k];b[k]=b[p];b[p]=t}
 const d=A[k*n+k];for(let i=k+1;i<n;i++){const f=A[i*n+k]/d;if(!f)continue;for(let j=k;j<n;j++)A[i*n+j]-=f*A[k*n+j];b[i]-=f*b[k]}}
 const x=new Float64Array(n);for(let i=n-1;i>=0;i--){let s=b[i];for(let j=i+1;j<n;j++)s-=A[i*n+j]*x[j];x[i]=s/A[i*n+i]}return x}
const PINIDX=l=>l[0]==='D'?+l.slice(1):l[0]==='A'?14+ +l.slice(1):-1;
function Sim(st,ard){this.st=st;this.N=build(st);this.n=this.N.n;this.v=new Float64Array(this.n);this.t=0;this.ard=ard||{pins:{}};this.devs=[];this.byId={};this.warns=[];this.reactive=false;
 for(const c of st.comps){if(C[c.type])c.props=Object.assign({},C[c.type].def,c.props||{});const f=DEV[c.type];if(!f)continue;const nd=this.N.compNodes.get(c.id);if(!nd||nd.some(x=>x===null))continue;const d=f(c,nd);d.c=c;d.info={};this.devs.push(d);this.byId[c.id]=d;if(/cap|ind|ic555|scope/.test(c.type))this.reactive=true}
 this.uno=this.N.unoNodes[0]||null}
Sim.prototype.V=function(i){return i==null||i<0?0:this.v[i]};
Sim.prototype.stampArd=function(S){const u=this.uno;if(!u)return;const G=u.nodes.GND!=null?u.nodes.GND:-1,nd=u.nodes;
 if(nd['5V']!=null)S.norton(nd['5V'],G,5,0.05);if(nd['3V3']!=null)S.norton(nd['3V3'],G,3.3,0.5);
 for(const l in nd){const i=PINIDX(l);if(i<0||nd[l]==null)continue;const p=this.ard.pins[i];if(!p)continue;
  if(p.mode===1)S.norton(nd[l],G,p.pwm!=null?(p._hi?5:0):(p.val?5:0),25);else if(p.mode===2)S.norton(nd[l],G,5,35000)}};
Sim.prototype.iterate=function(dt){const n=this.n,v=this.v;if(!n)return true;let conv=false;
 for(let it=0;it<150;it++){const G=new Float64Array(n*n),rhs=new Float64Array(n);
  const cond=(a,b,g)=>{if(a!=null&&a>=0){G[a*n+a]+=g;if(b!=null&&b>=0)G[a*n+b]-=g}if(b!=null&&b>=0){G[b*n+b]+=g;if(a!=null&&a>=0)G[b*n+a]-=g}},
   cur=(a,i)=>{if(a!=null&&a>=0)rhs[a]-=i},
   lin=(a,co,c0)=>{if(a==null||a<0)return;for(const[j,k]of co)if(j!=null&&j>=0)G[a*n+j]+=k;rhs[a]-=c0},
   S={n,dt,t:this.t,V:i=>i==null||i<0?0:v[i],cond,cur,lin,norton:(p,m,V,r)=>{cond(p,m,1/r);cur(p,-V/r);cur(m,V/r)}};
  for(let i=0;i<n;i++)G[i*n+i]+=1e-9;LIMITED=false;
  for(const d of this.devs)d.stamp(S);this.stampArd(S);
  const x=gauss(G,rhs,n);if(!x)break;let dm=0;
  for(let i=0;i<n;i++){let dv=x[i]-v[i];if(!isFinite(dv))dv=0;if(it>25)dv*=0.5;if(dv>4)dv=4;else if(dv<-4)dv=-4;v[i]+=dv;dm=Math.max(dm,Math.abs(dv))}
  if(dm<1e-7&&!LIMITED){conv=true;break}}return conv};
Sim.prototype.step=function(dt){for(const k in this.ard.pins){const p=this.ard.pins[k];if(p&&p.pwm!=null){p._acc=(p._acc||0)+p.pwm/255;p._hi=p._acc>=0.999;if(p._hi)p._acc-=1}}const self=this,warns=this.warns;const A={dt,t:this.t+dt,V:i=>self.V(i),warn:m=>{if(!warns.includes(m))warns.push(m)}};
 this.iterate(dt);for(let k=0;k<8;k++){let ch=false;for(const d of this.devs)if(d.latch&&d.latch(A))ch=true;if(!ch)break;this.iterate(dt)}
 this.t+=dt;for(const d of this.devs)d.accept&&d.accept(A)};
Sim.prototype.pinRead=function(i){const u=this.uno;if(!u)return 0;const l=i>=14?'A'+(i-14):'D'+i,nd=u.nodes[l];return nd==null?(this.ard.pins[i]&&this.ard.pins[i].mode===2?5:0):this.V(nd)-(u.nodes.GND!=null?this.V(u.nodes.GND):0)};
Sim.prototype.netV=function(netId){const nd=this.N.node(netId);return nd==null?null:this.V(nd)};

function fmtR(R){return R>=1e6?+(R/1e6).toPrecision(3)+' MΩ':R>=1e3?+(R/1e3).toPrecision(3)+' kΩ':+R.toPrecision(3)+' Ω'}
const api={BOARDS,C,LEDC,footprint,pinsOf,rotP,build,Sim,fmtR,UNO_TOP,UNO_BOT};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ESIM=api;
})(typeof window!=='undefined'?window:globalThis);

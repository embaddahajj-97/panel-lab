/* Ready-made example circuits for the Electronics Lab */
(function(root){
const Y={'+':1,'-':2,a:4,b:5,c:6,d:7,e:8,f:11,g:12,h:13,i:14,j:15,'+b':17,'-b':18};
function mk(){let id=1;const st={boards:[{id:'b'+id++,type:'bb_full',x:0,y:0}],comps:[],wires:[],code:''};
 const E={st,
  board:(type,x,y)=>{st.boards.push({id:'b'+id++,type,x,y})},
  part:(type,x,y,rot,span,props)=>{const c={id:'c'+id++,type,x,y,rot:rot||0,props:Object.assign({},props||{})};if(span)c.span=span;st.comps.push(c);return c},
  two:(type,a,b,props)=>{const dx=b[0]-a[0],dy=b[1]-a[1],rot=dy===0?(dx>0?0:2):(dy>0?1:3);return E.part(type,a[0],a[1],rot,Math.abs(dx||dy),props)},
  free:(type,pins,body,props)=>{const c={id:'c'+id++,type,p:pins,body,props:Object.assign({},props||{})};st.comps.push(c);return c},
  wire:(a,b,color)=>{st.wires.push({id:'w'+id++,a,b,color:color||'#2f6fdf'})}};
 return E}
const R='#e03131',K='#1f2328',G='#2b8a3e',Bl='#1971c2',O='#f08c00',Yl='#e8b400',Wt='#adb5bd';
const bat=(E,type,props)=>E.free(type||'bat9',[[3,1],[3,2]],[-9,-3],props);
const BLINK=`// Blink: the LED on pin 13 turns on and off every second
void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(13, HIGH);
  Serial.println("LED on");
  delay(1000);
  digitalWrite(13, LOW);
  Serial.println("LED off");
  delay(1000);
}
`;
const EX=[
 {n:'LED with resistor',d:'A 9 V battery lights a red LED through a 470 Ω resistor. Try a 47 Ω resistor and watch the LED burn.',f:()=>{const E=mk();bat(E);
  E.two('res',[6,1],[6,4],{R:470,W:0.25});E.two('led',[6,6],[7,6],{color:'red'});E.wire([7,4],[7,2],K);return E.st}},
 {n:'Push button and LED',d:'Press the button (while running) to light the LED.',f:()=>{const E=mk();bat(E);
  E.two('button',[6,1],[6,4]);E.two('res',[6,6],[10,6],{R:470,W:0.25});E.two('led',[10,5],[11,5],{color:'green'});E.wire([11,4],[11,2],K);return E.st}},
 {n:'Transistor switch (NPN)',d:'A small base current through 10 kΩ switches a bigger LED current. Flip the switch.',f:()=>{const E=mk();bat(E);
  E.two('sw',[6,1],[6,4],{on:false});E.two('res',[6,6],[10,6],{R:10000,W:0.25});E.part('npn',9,8,0,0,{beta:200});E.wire([11,5],[11,2],K);
  E.two('res',[13,1],[13,4],{R:470,W:0.25});E.two('led',[13,5],[9,5],{color:'yellow'});return E.st}},
 {n:'555 LED blinker',d:'Classic astable 555: R1 1 kΩ, R2 47 kΩ, C 10 µF → about 1.5 flashes per second.',f:()=>{const E=mk();bat(E);
  E.wire([3,2],[3,18],K);E.wire([4,1],[4,17],R);E.part('ic555',20,11,0);
  E.wire([20,14],[22,18],K);E.wire([20,4],[19,1],R);E.wire([23,15],[23,17],R);
  E.two('res',[21,1],[21,4],{R:1000,W:0.25});E.two('res',[21,6],[22,6],{R:47000,W:0.25});E.wire([22,7],[21,12],Bl);
  E.two('ecap',[21,15],[21,18],{C:10e-6});E.two('res',[22,13],[26,13],{R:470,W:0.25});E.two('led',[26,15],[27,15],{color:'red'});E.wire([27,14],[27,18],K);return E.st}},
 {n:'Arduino: Blink',d:'Arduino Uno blinks an LED on pin 13 (and the board’s own L LED). Edit the code in the Code tab.',f:()=>{const E=mk();E.board('uno',4,22);
  E.wire([16,23],[30,15],O);E.two('res',[30,13],[34,13],{R:220,W:0.25});E.two('led',[34,12],[35,12],{color:'red'});E.wire([35,14],[36,18],K);E.wire([15,23],[33,18],K);E.st.code=BLINK;return E.st}},
 {n:'Arduino: button turns on LED',d:'The button pulls pin 2 to GND (INPUT_PULLUP). Hold it while running.',f:()=>{const E=mk();E.board('uno',4,22);
  E.wire([16,23],[30,15],O);E.two('res',[30,13],[34,13],{R:220,W:0.25});E.two('led',[34,12],[35,12],{color:'green'});E.wire([35,14],[36,18],K);E.wire([15,23],[33,18],K);
  E.two('button',[40,12],[42,12]);E.wire([28,23],[40,15],Yl);E.wire([42,15],[42,18],K);
  E.st.code=`// Button on pin 2 (to GND), LED on pin 13
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(2) == LOW) {
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
  delay(20);
}
`;return E.st}},
 {n:'Arduino: potentiometer dims LED',d:'analogRead(A0) reads the knob, analogWrite(9) sets the LED brightness. Turn the knob while running.',f:()=>{const E=mk();E.board('uno',4,22);
  E.part('pot',44,12,0,0,{R:10000,pos:0.3});E.wire([44,15],[45,18],K);E.wire([48,15],[17,42],R);E.wire([46,15],[22,42],G);E.wire([33,18],[18,42],K);
  E.wire([20,23],[30,15],O);E.two('res',[30,13],[34,13],{R:220,W:0.25});E.two('led',[34,12],[35,12],{color:'blue'});E.wire([35,14],[36,18],K);E.wire([15,23],[39,18],K);
  E.st.code=`// Potentiometer on A0 controls LED brightness on pin 9
void setup() {
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int value = analogRead(A0);      // 0 ... 1023
  int brightness = value / 4;      // 0 ... 255
  analogWrite(9, brightness);
  Serial.print("A0 = ");
  Serial.println(value);
  delay(200);
}
`;return E.st}},
 {n:'Voltage divider + multimeter',d:'Two 10 kΩ resistors split 9 V in half. The multimeter reads the middle point.',f:()=>{const E=mk();bat(E);
  E.two('res',[6,1],[6,4],{R:10000,W:0.25});E.two('res',[6,6],[10,6],{R:10000,W:0.25});E.wire([10,4],[10,2],K);E.free('meter',[[6,5],[9,2]],[12,-12],{mode:'V'});return E.st}},
 {n:'RC charging on the oscilloscope',d:'Close the switch: the 100 µF capacitor charges through 10 kΩ (τ = 1 s). Yellow = capacitor, cyan = supply.',f:()=>{const E=mk();bat(E);
  E.wire([3,2],[3,18],K);E.two('sw',[6,1],[6,4],{on:false});E.two('res',[6,6],[10,6],{R:10000,W:0.25});E.two('ecap',[10,7],[10,11],{C:100e-6});E.wire([10,15],[10,18],K);
  E.two('res',[12,7],[12,13],{R:47000,W:0.25});E.wire([12,4],[10,4],Bl);E.wire([12,15],[11,18],K);
  E.free('scope',[[10,8],[6,7],[4,18]],[16,-16],{tdiv:0.5,vdiv:2});return E.st}},
 {n:'7805 regulator 9 V → 5 V',d:'The 7805 keeps 5 V on its output. The multimeter shows it.',f:()=>{const E=mk();bat(E);
  E.part('reg7805',20,6,0);E.wire([20,4],[19,1],R);E.wire([21,4],[21,2],K);E.two('res',[22,7],[26,7],{R:330,W:0.25});E.two('led',[26,5],[27,5],{color:'green'});E.wire([27,4],[27,2],K);
  E.free('meter',[[22,8],[23,2]],[30,-12],{mode:'V'});return E.st}},
 {n:'Night light (LDR + transistor)',d:'In the dark the LDR resistance rises, the transistor turns on and the LED lights. Move the light slider.',f:()=>{const E=mk();bat(E);
  E.two('res',[6,1],[6,4],{R:10000,W:0.25});E.two('ldr',[6,6],[8,6],{light:0.8});E.wire([8,4],[9,2],K);E.two('res',[6,7],[10,7],{R:1000,W:0.25});E.part('npn',9,8,0,0,{beta:200});
  E.wire([11,5],[11,2],K);E.two('res',[13,1],[13,4],{R:470,W:0.25});E.two('led',[13,5],[9,5],{color:'white'});return E.st}},
 {n:'Logic AND gate (74HC08)',d:'The LED lights only when both switches are on. 5 V bench supply.',f:()=>{const E=mk();E.free('supply',[[3,1],[3,2]],[-12,-4],{V:5,r:0.01});
  E.wire([3,2],[3,18],K);E.wire([4,1],[4,17],R);E.part('and7408',30,11,0);E.wire([30,4],[31,1],R);E.wire([36,15],[36,18],K);
  E.two('sw',[30,17],[30,14],{on:false});E.two('sw',[31,17],[31,14],{on:false});E.wire([32,12],[40,12],Bl);E.two('res',[40,13],[44,13],{R:330,W:0.25});E.two('led',[44,14],[45,14],{color:'red'});E.wire([45,15],[45,18],K);return E.st}}];
const api={EX,BLINK};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EEX=api;
})(typeof window!=='undefined'?window:globalThis);

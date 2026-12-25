/* one engine, one clutch, five gears and reverse. c: clutch pedal (1 floor, 0 up). g: gas. b: brake. w: engine rpm. v: km/h, always positive; gear 6 is reverse. */
function Car(){this.w=0;this.v=0;this.on=false;this.gear=0;this.back=false;this.lock=0;this.away=false;this.lug=0}
Car.K={0:0,1:7.5,2:13,3:19,4:25.5,5:32.5,6:7};   /* km/h for every 1000 rpm */
Car.BITE=.66;Car.FULL=.26;Car.IDLE=850;
Car.prototype.start=function(){this.on=true;this.w=1250;this.lock=0;this.away=false};
/* the gear that suits this speed */
Car.fit=function(v){for(var n=1;n<5;n++)if(v/Car.K[n]*1000<=3000)return n;return 5};
Car.prototype.grip=function(c){return Math.max(0,Math.min(1,(Car.BITE-c)/(Car.BITE-Car.FULL)))};
Car.prototype.u=function(){return this.gear?this.v/Car.K[this.gear]*1000:0};
/* may the lever go into this gear now? "ok", "clutch" (pedal is up) or "roll" (still moving the other way) */
Car.prototype.may=function(n,c){if(!n)return this.gear&&this.on&&c<.45&&this.lock>0?"clutch":"ok";if(this.v>4&&(n===6)!==this.back)return"roll";return c>.72||(!this.on&&this.v<1)?"ok":"clutch"};
Car.prototype.shift=function(n){this.gear=n;this.lock=0;this.away=false;if(n&&this.v<4)this.back=n===6};
Car.prototype.step=function(c,g,b,dt){
  var e=this.gear?this.grip(c):0,ev=null,n=Math.max(1,Math.ceil(dt/.003)),h=dt/n,k=Car.K[this.gear]||1,r=7.5/k;
  for(var i=0;i<n;i++){
    var u=this.gear?this.v/k*1000:0,cut=this.w>6700,top=this.on?(cut?-.2:.17+1.15*g):0,want=Car.IDLE+5950*g,te=this.on?Math.max(-.3,Math.min(top,(want-this.w)*.004)):-.4;
    var cap=1.18*Math.pow(e,1.45)+(e>.985?1:0),slip=this.w-u,tc=cap*Math.max(-1,Math.min(1,slip/110)),A=6.75*(e>.985&&Math.abs(slip)<200?2.1:1);
    this.w=Math.max(0,this.w+(te-tc)*5200*h);
    this.v=Math.max(0,this.v+(A*r*tc-(this.v>.05?.3+this.v*.006:0)-b*34)*h);
    if(this.on&&e>.05&&this.w<480){this.on=false;ev="stall";break}
    if(this.on&&this.gear===1&&cap>.8&&slip>3500){ev="tires";break}
  }
  if(this.v<1&&e<.05)this.away=false; /* standing still again: the next one is a new pull away */
  this.lug=this.on&&e>.9&&this.gear>1&&this.w<1250&&g>.25?Math.min(1,this.lug+dt*2):Math.max(0,this.lug-dt*3);
  if(this.on&&this.gear&&e>.97&&Math.abs(this.w-this.u())<190&&this.w>620&&!b)this.lock+=dt;else this.lock=0;
  if(!ev&&this.lock>.25&&!this.away){this.away=true;ev="away"}
  return ev};
/* two keys as two feet: a held key presses its pedal, letting go brings it back. the clutch comes up slowly from a standstill, quicker once the car is rolling */
function Feet(){this.c=0;this.g=0}
Feet.UP=1.4;Feet.ROLL=1.5;Feet.DOWN=5;Feet.GAS=.36;Feet.SLOW=.2;Feet.EASE=2.2;Feet.LOW=2050;Feet.HIGH=3550;
/* what a held gas pedal does from one moment to the next. standing still in gear the needle climbs into the gold (LOW to HIGH), slowly through it, then past it.
   once the clutch starts up the gas stays where it was: let go too early and it stalls, too late and the wheels spin. late: the gas was only pressed after that */
Feet.build=function(g,dt,car,c,late){
  if(!car)return Math.min(.44,g+Feet.GAS*dt);if(!car.on)return Math.max(0,g-Feet.EASE*dt);
  if(car.away||car.lock>0||car.v>9)return Math.min(1,g+.5*dt);
  if(car.gear&&c<.95&&!late)return g;var cap=!car.gear?.42:late?.44:.64;return g>=cap?g:Math.min(cap,g+(g<.2?Feet.GAS:Feet.SLOW)*dt)};
Feet.prototype.step=function(f,j,dt,car){
  var rolling=car&&car.v>9;if(j&&!this.was)this.late=this.c<.95;this.was=j;
  this.c=f?Math.min(1,this.c+Feet.DOWN*dt):Math.max(0,this.c-(rolling||!car||!car.gear||this.c>Car.BITE+.02?Feet.ROLL:Feet.UP)*dt);
  this.g=j?Feet.build(this.g,dt,car,this.c,this.late):Math.max(0,this.g-Feet.EASE*dt)};
/* a gear lever in an open gate. drag the knob, tap a gear, or call go(). can(n) answers "ok" or why not; on(n) when a gear (or 0, neutral) is taken; no(n,why) when it is refused */
function Lever(svg,o){
  var knob=svg.querySelector(".knob"),EX=2.85,XY={0:[0,0],1:[-3,-EX],2:[-3,EX],3:[0,-EX],4:[0,EX],5:[3,-EX],6:[3,EX]},pos=[0,0],cur=0,an=0,drag=null,said=0,me={};
  var draw=function(){knob.setAttribute("transform","translate("+pos[0].toFixed(3)+","+pos[1].toFixed(3)+")")};
  var can=o.can||function(){return"ok"},col=function(x){return x<-1.5?-3:x>1.5?3:0},num=function(x,y){return(x<0?1:x>0?5:3)+(y>0?1:0)};
  var press=function(){svg.querySelectorAll("g[role=button]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.g===String(cur))})};
  var take=function(n){if(n===cur)return;cur=n;press();o.on(n)};
  var refuse=function(n,why){var t=performance.now();if(t-said>650){said=t;if(o.no)o.no(n,why)}};
  /* walk the knob along the gate to q */
  var path=function(q){var p=[pos.slice()];if(pos[0]!==q[0]){if(pos[1])p.push([pos[0],0]);p.push([q[0],0])}p.push(q);return p};
  var slide=function(q,ms,done){var p=path(q),L=0,s=[],id=++an,t0=performance.now();for(var i=1;i<p.length;i++){var l=Math.abs(p[i][0]-p[i-1][0])+Math.abs(p[i][1]-p[i-1][1]);s.push(l);L+=l}
    var T=o.calm||!L?1:Math.min(420,(ms||110)+L*24),f=function(t){if(id!==an)return;var u=Math.max(0,Math.min(1,(t-t0)/T));u=u*u*(3-2*u);var d=u*L,i=0;while(i<s.length-1&&d>s[i])d-=s[i++];var a=p[i],b=p[i+1],z=s[i]?d/s[i]:1;pos=[a[0]+(b[0]-a[0])*z,a[1]+(b[1]-a[1])*z];draw();if(u<1)requestAnimationFrame(f);else if(done)done()};requestAnimationFrame(f)};
  me.go=function(n,quiet){if(quiet){an++;pos=XY[n].slice();cur=n;press();draw();return true}if(n===cur&&!drag)return true;var w;if(cur&&(w=can(0))!=="ok"){refuse(0,w);nudge(XY[cur],-Math.sign(XY[cur][1]));return false}
    if(n&&(w=can(n))!=="ok"){refuse(n,w);if(cur)take(0);slide([XY[n][0],0],90,function(){nudge(XY[n],Math.sign(XY[n][1]),true)});return false}
    if(cur&&n)take(0);slide(XY[n],110,function(){take(n)});return true};
  var nudge=function(q,dir,home){var x=q[0],y0=home?0:q[1],id=++an,t0=performance.now(),f=function(t){if(id!==an)return;var u=Math.min(1,(t-t0)/260);pos=[x,y0+dir*Math.sin(u*Math.PI)*.75+(u<1&&!o.calm?Math.sin(t/11)*.07:0)];draw();if(u<1)requestAnimationFrame(f);else{pos=[x,y0];draw();if(home)slide([0,0],80)}};requestAnimationFrame(f)};
  var pt=function(e){var m=svg.getScreenCTM();return[(e.clientX-m.e)/m.a,(e.clientY-m.f)/m.d]};
  var move=function(tx,ty){for(var i=0;i<3;i++){
      if(Math.abs(pos[1])<.5){var x=Math.max(-3,Math.min(3,tx)),c=col(x);if(Math.abs(ty)>.75&&Math.abs(x-c)<1.15)pos=[c,ty>0?.55:-.55];else{pos=[x,0];break}}
      else if(!cur&&Math.abs(Math.max(-3,Math.min(3,tx))-col(pos[0]))>1.5)pos[1]=0; /* not in gear yet and the hand pulls across: slip back to neutral */
      else{var c2=pos[0]=col(pos[0]),s=Math.sign(pos[1]),n=num(c2,pos[1]),y=Math.max(-EX,Math.min(EX,ty)),w;
        if(Math.sign(y)!==s&&Math.abs(y)>.01)y=s*.4;
        if(cur===n){if(Math.abs(y)<2.25&&(w=can(0))!=="ok"){refuse(0,w);y=s*2.35}}
        else if(Math.abs(y)>1.15&&(w=can(n))!=="ok"){refuse(n,w);y=s*(1.1+Math.random()*.12)}
        pos=[c2,y];if(cur===n&&Math.abs(y)<1.2)take(0);else if(cur!==n&&Math.abs(y)>2.1)take(n);if(Math.abs(y)>=.5)break}}
    draw()};
  knob.addEventListener("pointerdown",function(e){if(e.button)return;an++;var q=pt(e);drag={id:e.pointerId,dx:pos[0]-q[0],dy:pos[1]-q[1],m:0,x:e.clientX,y:e.clientY};knob.setPointerCapture(e.pointerId);knob.classList.add("held");if(o.grab)o.grab();e.preventDefault();e.stopPropagation()});
  /* touch-action is ignored on an svg group, so the page is held still here while a finger has the knob */
  ["touchstart","touchmove"].forEach(function(n){knob.addEventListener(n,function(e){if(e.cancelable)e.preventDefault()},{passive:false})});
  knob.addEventListener("pointermove",function(e){if(!drag||e.pointerId!==drag.id)return;drag.m=Math.max(drag.m,Math.hypot(e.clientX-drag.x,e.clientY-drag.y));var q=pt(e);move(q[0]+drag.dx,q[1]+drag.dy)});
  ["pointerup","pointercancel"].forEach(function(n){knob.addEventListener(n,function(e){if(!drag||e.pointerId!==drag.id)return;drag=null;knob.classList.remove("held");if(cur)slide(XY[cur],60);else slide([0,0],70);if(o.drop)o.drop(cur)})});
  svg.querySelectorAll("g[role=button]").forEach(function(b){/* a phone makes no click for a second finger, and the first one is holding the clutch: so a short touch counts by itself */
    var at=null,done=0;b.addEventListener("pointerdown",function(e){at=e.pointerType==="mouse"?null:[e.clientX,e.clientY,performance.now()]});b.addEventListener("pointerup",function(e){if(at&&Math.hypot(e.clientX-at[0],e.clientY-at[1])<14&&performance.now()-at[2]<900){done=performance.now();me.go(+b.dataset.g)}at=null});b.addEventListener("pointercancel",function(){at=null});
    b.addEventListener("click",function(){if(performance.now()-done>500)me.go(+b.dataset.g)});b.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();me.go(+b.dataset.g)}})});
  me.gear=function(){return cur};me.held=function(){return!!drag};draw();press();return me}
/* the car: two thumbs on a phone, F and J and the lever on a desk. physics in car.js, lever in lever.js, a real Miata in /snd/drive.mp3 */
(function(){
"use strict";
var d=document,$=function(s,c){return(c||d).querySelector(s)},sec=$(".drive");if(!sec)return;
var cab=$(".cabin",sec),say=$(".say",sec),line=$(".lead",sec),needle=$(".needle",sec),gearT=$(".gearno",sec),kmh=$(".kmh b",sec),cnt=$(".stalls b",sec),road=$(".road i",sec),go=$(".ignite",sec),snd=$(".snd",sec),after=$(".after",sec);
var calm=matchMedia("(prefers-reduced-motion: reduce)").matches,DESK=matchMedia("(hover:hover) and (pointer:fine)").matches;
var SOUND={"sync": 0.1, "eng": [[850.1, 0.3, 1.55283], [1299.9, 2.05283, 0.83081], [1750.2, 3.08365, 0.68563], [2250.0, 3.96927, 0.90667], [2850.1, 5.07594, 1.0105], [3549.0, 6.28644, 1.01438], [4298.5, 7.50081, 1.005], [5101.9, 8.70581, 0.98787], [5847.7, 9.89369, 0.90292]], "hit": {"start": [11.0166, 2.6], "stall": [13.7366, 1.45], "in": [15.3066, 0.55], "out": [15.9766, 0.2283], "grind": [16.3249, 0.703], "pedal": [17.1479, 0.2657], "bite": [17.5336, 0.6543], "chirp": [18.3079, 0.5844]}},WORD=["Neutral","First","Second","Third","Fourth","Fifth","Reverse"],low=function(n){return WORD[n].toLowerCase()};
var car=new Car(),P={},feet=null,held={},stalls=0,started=false,firing=0,offAt=0,on=false,lt=0,dist=0,ang=-120,note="",hush=0,best=0,noise=0,tyre=0,spun=false,geared=-1e4,wins=0;
cab.querySelectorAll(".ped").forEach(function(el){P[el.dataset.p]={el:el,v:0,y:0,v0:0,down:false,mouse:false,name:el.dataset.p}});

/* ---- sound: one file, nine engine loops that turn together, and the clunks ---- */
var ctx=null,buf=null,raw=null,want=true,out,bank=[],tone,vol,rumble,skew=0;
var fetchIt=function(){if(raw||typeof fetch!=="function")return;raw=fetch("/snd/drive.mp3?v=e4f8b518").then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()});raw.catch(function(){raw=null})};
var wakeSound=function(){
  if(ctx){if(ctx.state!=="running")ctx.resume();return}
  var A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A({latencyHint:"interactive"});ctx.resume();
  try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}
  out=ctx.createGain();out.gain.value=want?.9:0;var lim=ctx.createDynamicsCompressor();lim.threshold.value=-8;lim.ratio.value=6;out.connect(lim);lim.connect(ctx.destination);
  fetchIt();if(raw)raw.then(function(b){return new Promise(function(y,n){ctx.decodeAudioData(b.slice(0),y,n)})}).then(function(b){
    var x=b.getChannelData(0),m=0,k=0,n=Math.min(x.length,b.sampleRate*.19|0);for(var i=0;i<n;i++)if(Math.abs(x[i])>m){m=Math.abs(x[i]);k=i}skew=k/b.sampleRate-SOUND.sync;buf=b;
    vol=ctx.createGain();vol.gain.value=0;tone=ctx.createBiquadFilter();tone.type="lowpass";tone.frequency.value=1200;tone.Q.value=.4;tone.connect(vol);vol.connect(out);var t=ctx.currentTime+.05;
    SOUND.eng.forEach(function(e){var s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;s.loopStart=e[1]+skew;s.loopEnd=e[1]+e[2]+skew;g.gain.value=0;s.connect(g);g.connect(tone);s.start(t,e[1]+skew);bank.push([e[0],s,g])});
    if(late){hit(late,.95);late=null}},function(){})};
var late=null,hit=function(n,g,rate){if(!buf){if(n==="start")late=n;return}var k=SOUND.hit[n],s=ctx.createBufferSource(),v=ctx.createGain();s.buffer=buf;s.playbackRate.value=rate||1;v.gain.value=g;s.connect(v);v.connect(out);s.start(ctx.currentTime,k[0]+skew,k[1])};
var hum=function(){if(!bank.length)return;var t=ctx.currentTime,w=Math.max(430,car.w),die=car.on&&car.gear&&car.grip(P.c.v)>.12?Math.max(0,Math.min(1,(800-car.w)/320)):0,l=Math.log(w),live=car.on&&!firing,i,load=Math.min(1,P.g.v*1.25)*(car.gear&&car.grip(P.c.v)>.3?1:.72);
  for(i=0;i<bank.length;i++){var r=bank[i][0],a=i?Math.log(bank[i-1][0]):-9,b=i<bank.length-1?Math.log(bank[i+1][0]):99,c=Math.log(r),g=l<=c?(i?Math.max(0,(l-a)/(c-a)):1):(b<99?Math.max(0,(b-l)/(b-c)):1);bank[i][1].playbackRate.setTargetAtTime(w/r,t,.018);bank[i][2].gain.setTargetAtTime(Math.sin(g*Math.PI/2),t,.02)}
  tone.frequency.setTargetAtTime(700+load*load*7200+w*.12,t,.05);vol.gain.setTargetAtTime(live?(.5+.5*load)*(1+.5*die)*(1-.6*die*(.5+.5*Math.sin(t*46)))*(1-.35*car.lug*(Math.sin(t*42)>0?1:0)):0,t,live?(die?.014:.04):firing?.07:.02)};
var bell=function(){if(!ctx)return;[2093,4186,5587].forEach(function(f,i){var o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime;o.frequency.value=f;v.gain.setValueAtTime([.2,.075,.035][i],t);v.gain.exponentialRampToValueAtTime(.0001,t+1.6-i*.3);o.connect(v);v.connect(out);o.start(t);o.stop(t+1.7)})};
snd.addEventListener("click",function(){want=!want;wakeSound();if(out)out.gain.setTargetAtTime(want?.9:0,ctx.currentTime,.03);snd.classList.toggle("off",!want);snd.setAttribute("aria-label",want?"Turn sound off":"Turn sound on")});

/* ---- words ---- */
var next="",tell=function(k,t){next=k;if(note!==k&&(performance.now()>hush||k[0]==="!")){note=k;line.textContent=t}},shout=function(w,t,ms){say.textContent=w;note="!";line.textContent=t;hush=performance.now()+(ms||1500)};
var buzz=function(ms){if(navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}};
var shake=function(){if(calm)return;[cab,$(".dash",sec)].forEach(function(e){e.classList.remove("shake");void e.offsetWidth;e.classList.add("shake")});setTimeout(function(){cab.classList.remove("shake");$(".dash",sec).classList.remove("shake")},460)};
var how=DESK?"keys":"touch",K=function(touch,keys,other){return how==="keys"?keys:how==="mouse"&&other||touch};
var coach=function(t){
  var c=P.c.v,g=P.g.v,n=car.gear,e=car.grip(c),v=car.v;
  if(!started)return;
  if(!car.on){if(!firing)tell("off",K("Clutch to the floor, and it starts again.","Hold F, and it starts again."));return}
  if(c>.9&&g>.6&&v<4){noise++;if(noise>30){tell("noise","That is noise, not driving. Half of that.");return}}else noise=0;
  var fit=Car.fit(v);if(car.lug>.5){tell("lug","It is struggling. Clutch down, one gear lower.");return}
  if(!n){if(v>8){if(car.back)tell("rollb","You are rolling backwards. Brake.");else if(c>.72)tell("now"+fit,"Now "+low(fit)+".");else tell("roll","You are rolling in neutral. Clutch down, pick a gear.");return}
    if(c<.72)tell("clutch",K("Left thumb: hold the clutch down. Keep holding.","Hold F. That is the clutch. Keep it down.","Click the clutch. It stays down."));else tell("first",K("Right thumb: lever up and left. First gear.","Keep F down. Press 1, or drag the lever up and left.","Now the lever: up and left. First gear."));return}
  if(!car.away&&v<5&&(n===1||n===6)){
    if(e<.04){if(g<.1)tell("gas",K("Now hold the gas. Keep the clutch down.","Now hold J. A little gas.","Now press and hold the gas."));else if(car.w<Feet.LOW+60)tell("rev","Wait for it. The needle goes into the gold.");else if(car.w>Feet.HIGH+120)tell("much",K("Too much. Lift off the gas, and press it again.","Too much. Let go of J, and hold it again.","Too much gas. Slide it back a little."));else tell("up",K("Now. Let go of the clutch, keep the gas.","Now. Let go of F, keep J down.","Now. Click the clutch, and it comes up."))}
    else if(e<.95){if(g>.07)tell("bite","There. Feel it take? Wait for it.");else tell("die",K("It is dying. Give it gas.","It is dying. Hold J."))}return}
  if(!car.away&&v<5){tell("hi","That is "+low(n)+". Nobody starts in "+low(n)+". Try first.");return}
  if(n===6){tell("rev","Backwards. Slowly, and look behind you.");return}
  if(c>.6){if(car.away&&fit!==n)tell("now"+fit,"Now "+low(fit)+".");else tell("in"+n,K("Good. Clutch up.","Good. Let go of F, back on J."));return}
  if(n===5){if(car.away)tell("five","That is driving. Now do it in a car.");return}
  if(car.away){if(car.w>6000)tell("scream","It is screaming. Change gear.");else if(car.w>3100)tell("chg"+n,K("Off the gas, clutch down, "+low(n+1)+".","Let go of J, hold F, press "+(n+1)+"."));else if(g>.9)tell("climb","Good. Let it climb.");else tell("more"+n,n===1?"You are moving. More gas.":"More gas.")}};

/* the pedal whose turn it is lights up and says one word, until second gear is in and they know it */
var tips={c:$(".pc .tip",sec),g:$(".pg .tip",sec)},ring=$(".tgt",sec),show=function(){var k=next.replace(/\d+$/,""),n=car.gear,c=P.c.v,on=started&&!firing&&best<2&&how!=="keys",w={c:"",g:"",l:0};if(on){
    if(k==="off"||k==="clutch"||k==="roll"||k==="lug"||k==="chg"||k==="hi")w.c=c>.72&&k!=="off"?"":"Hold";
    if(k==="first"||(k==="now"&&c>.72)||(k==="hi"&&c>.72)){w.l=k==="now"?Car.fit(car.v):1;w.c="Keep"}
    if(k==="gas"){w.g="Hold";w.c="Keep"}if(k==="rev"){w.g="Keep";w.c="Wait"}if(k==="much"){w.g="Let go";w.c="Keep"}if(k==="die"||k==="more")w.g="Hold";
    if(k==="up"||(k==="in"&&c>.6)){w.c=how==="mouse"?"Click":"Let go";w.g="Keep"}if(k==="bite")w.g="Keep"}
  for(var p in tips){var t=tips[p],x=w[p],g=x&&x!=="Keep"&&x!=="Wait";if(t.textContent!==x)t.textContent=x;t.classList.toggle("on",!!x);P[p].el.classList.toggle("turn",!!g)}
  if(ring.g!==w.l){ring.g=w.l;ring.style.display=w.l?"block":"none";if(w.l)ring.setAttribute("transform","translate("+[-3,-3,0,0,3][w.l-1]+","+(w.l%2?-2.85:2.85)+")")}};

/* ---- lever ---- */
var lever=Lever($(".box",sec),{calm:calm,can:function(n){return car.may(n,P.c.v)},grab:function(){still();ignite(true)},drop:function(){rest()},
  on:function(n){car.shift(n);gearT.textContent=n===6?"R":n||"N";if(started){hit(n?"in":"out",n?.8:.6);buzz(n?14:6);if(n===6)shout("Reverse.","You meant that, I hope.",1400)}},
  no:function(n,why){if(!started)return;if(why==="roll"){hit("grind",.7);buzz([20,20,40]);shout("No.",n===6?"Not while we are moving forward.":"Not while we are rolling backwards.")}
    else if(n){hit("grind",.7);buzz([20,20,40]);cab.classList.add("needc");setTimeout(function(){cab.classList.remove("needc")},900);tell("!grind","Clutch first. The gearbox heard that.");note="!";hush=performance.now()+1500}else{cab.classList.add("needc");setTimeout(function(){cab.classList.remove("needc")},900);tell("!stuck","It won’t come out. Clutch down first.");note="!";hush=performance.now()+1500}}});

/* ---- pedals ---- */
var bite=$(".bite",cab);
var run=function(q){return cab.clientHeight*(q.name==="c"?.29:.15)};
var draw=function(q){q.el.style.setProperty("--v",q.v.toFixed(3));if(q.name==="c")bite.style.setProperty("--c",q.v.toFixed(3));var a=Math.round(q.v*100);if(q.a!==a){q.a=a;q.el.setAttribute("aria-valuenow",a);q.el.setAttribute("aria-valuetext",a+"% pressed")}};
var set=function(q,v){var w=q.v;q.v=Math.max(0,Math.min(1,v));if(q.name==="c"&&started&&w<.93&&q.v>=.93)hit("pedal",.7);draw(q)};
var foot=function(k){if(!feet){feet=new Feet()}feet[k]=P[k].v;feet["use"+k]=true};
for(var id in P)(function(q){var el=q.el;
  el.addEventListener("pointerdown",function(e){if(e.button)return;still();ignite(true);q.down=true;q.mouse=e.pointerType==="mouse";how=q.mouse?"mouse":"touch";q.y=e.clientY;q.v0=q.v;q.dy=0;q.from=q.v;q.still=true;q.late=P.c.v<.95;q.goal=0;if(feet)feet["use"+q.name]=false;el.setPointerCapture(e.pointerId);el.classList.add("tap");el.focus({preventScroll:true});if(q.name==="b")set(q,1);e.preventDefault()});
  el.addEventListener("pointermove",function(e){if(!q.down||q.name==="b")return;q.dy=(e.clientY-q.y)/run(q);if(Math.abs(q.dy)>.05)q.still=false;if(q.v0+q.dy>1){q.y=e.clientY-(1-q.v0)*run(q);q.dy=1-q.v0}set(q,q.v0+q.dy)});
  /* a lifted thumb is a lifted foot: the pedal springs back. a mouse has one finger, so there the pedal stays where it was left */
  ["pointerup","pointercancel"].forEach(function(n){el.addEventListener(n,function(){q.down=false;if(q.name==="b")set(q,0);if(q.mouse&&q.still&&q.name==="c"){if(q.from>.9)q.mouse=false;else q.goal=1}if(q.mouse&&q.still&&q.name==="g"&&q.v<.36)q.goal=.36;rest()})});
  el.addEventListener("keydown",function(e){var k={ArrowDown:.05,ArrowUp:-.05,PageDown:.25,PageUp:-.25,End:1,Home:-1}[e.key];if(!k)return;e.preventDefault();ignite();q.mouse=true;how="mouse";if(feet)feet["use"+q.name]=false;el.classList.remove("tap");set(q,q.v+k)});
  el.addEventListener("blur",function(){el.classList.remove("tap")})})(P[id]);
var CODE={KeyF:"c",KeyJ:"g",KeyB:"b"},GEAR={Digit1:1,Digit2:2,Digit3:3,Digit4:4,Digit5:5,Digit0:0,KeyN:0,KeyR:6,Numpad1:1,Numpad2:2,Numpad3:3,Numpad4:4,Numpad5:5,Numpad0:0};
addEventListener("keydown",function(e){var a=d.activeElement,k=CODE[e.code],g=GEAR[e.code];if(!on||!half()||(a&&a.closest("#gears"))||e.ctrlKey||e.metaKey||e.altKey||(k===undefined&&g===undefined)||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))return;e.preventDefault();if(e.repeat)return;cab.classList.add("kb");DESK=true;if(k)how="keys";
  if(!started){ignite();}
  if(g!==undefined){lever.go(g);return}held[k]=true;$(".cap",P[k].el).classList.add("dn");if(k==="b")set(P.b,1);else if(!P[k].down)foot(k)});
addEventListener("keyup",function(e){var k=CODE[e.code];if(!k||!held[k])return;held[k]=false;$(".cap",P[k].el).classList.remove("dn");if(k==="b")set(P.b,0)});
addEventListener("blur",function(){for(var k in held)if(held[k]){held[k]=false;$(".cap",P[k].el).classList.remove("dn")}if(P.b.v)set(P.b,0)});

/* ---- ignition ---- */
var crank=function(){firing=performance.now();wakeSound();hit("start",.95);cab.classList.add("crank")};
var ignite=function(held){if(started){wakeSound();return}started=true;go.hidden=true;cab.classList.remove("cold");crank();say.textContent="Go on.";note="";if(held)owe=true;else settle()};
/* bring the whole car into the screen, once, when it starts, and never while a finger is on it */
var owe=false,moved=-1e4,still=function(){if(performance.now()-moved<900){scrollTo({top:scrollY,behavior:"instant"});owe=true}},rest=function(){if(owe&&!P.c.down&&!P.g.down&&!P.b.down&&!lever.held())settle()};
var settle=function(){owe=false;moved=performance.now();var r=sec.getBoundingClientRect(),h=innerHeight;if(r.height<=h*1.12&&Math.abs(r.top)>6)scrollTo({top:scrollY+r.top+(r.height>h?r.height-h:0),behavior:calm?"auto":"smooth"})};
go.addEventListener("click",function(){ignite();if(how!=="touch")P.c.el.focus({preventScroll:true});P.c.el.classList.add("tap")});
$(".again",sec).addEventListener("click",function(){car.v=0;car.w=Math.max(car.w,850);best=0;stalls=0;cnt.textContent=0;after.hidden=true;if(how!=="touch")P.c.el.focus({preventScroll:true});P.c.el.classList.add("tap");for(var k in P){set(P[k],0)}feet=null;lever.go(0,true);car.shift(0);gearT.textContent="N";say.textContent="Go on.";note="";hush=0});

var frame=function(t){if(!on)return;var dt=Math.min(.05,(t-lt)/1000||.016);lt=t;
  if(firing&&t-firing>950){firing=0;car.start();geared=car.gear&&P.c.v<.5?t:-1e4;cab.classList.remove("crank")}
  /* feet: keys, or springs under a lifted thumb */
  if(feet){feet.step(!!held.c,!!held.g,dt,car);if(feet.usec&&!P.c.down)set(P.c,feet.c);if(feet.useg&&!P.g.down)set(P.g,feet.g)}
  ["c","g"].forEach(function(k){var q=P[k];if(!q.down&&q.goal){if(q.v>=q.goal)q.goal=0;else set(q,Math.min(q.goal,q.v+dt*(k==="c"?7:1.5)))}if(q.down){var to=k==="c"?Math.min(1,q.v0+dt*7):q.v0+Feet.build(q.v,dt,car,P.c.v,q.late)-q.v;if(to!==q.v0){q.v0=Math.max(0,to);if(q.v0+q.dy>1)q.v0=1-q.dy;set(q,q.v0+q.dy)}}if(!q.down&&!q.mouse&&!(feet&&feet["use"+k])&&q.v>0)set(q,q.v-dt*(k==="g"?6:car.v>9||!car.gear||!car.on||q.v>Car.BITE+.02?Feet.ROLL*(car.gear&&car.on?1:3):Feet.UP))});
  var was=car.grip(P.c.v)>.12&&car.gear,ev=started?car.step(P.c.v,P.g.v,P.b.v,dt):null;
  if(was&&!frame.b&&car.on){hit("bite",car.v>8?.3:.55);if(car.v<3)buzz(18)}frame.b=was;
  if(ev==="stall"){spun=false;stalls++;cnt.textContent=stalls;offAt=t;hit("stall",.95);buzz([60,40,60]);shake();if(stalls>1)cab.classList.add("hint");shout("Again.",t-geared<1200?"It was in gear. Clutch down before you start it.":P.b.v?"Clutch down before you stop.":car.gear>1&&car.gear<6&&car.v<12?"Too slow for "+low(car.gear)+".":P.g.v<.08?"No gas. The engine had nothing to give you.":car.gear===1&&P.g.v<.21?"Too early. Let the needle reach the gold first.":P.c.v<.1?"The clutch came up too fast for that much gas.":"So close. A touch more gas, and wait for it.",1700)}
  else if(ev==="tires"){spun=true;if(t-tyre>1600){tyre=t;hit("chirp",.7);shake();shout("No.","That is wheelspin. Let go sooner, while the needle is in the gold.",1600)}}
  else if(ev==="away"){var n=car.gear;if(n===1&&spun&&best<1)shout("Moving.","On smoke, not skill. Softer next time. More gas.",2100);else if(n===1&&best<1){shout("Bon.",stalls?"You stalled "+(stalls===1?"once":stalls+" times")+". Then you didn’t. More gas now.":wins?"That is not luck any more. More gas.":"First try. I will not be saying that twice. More gas.",2100);wins++;bell();cab.classList.remove("hint")}else if(n<6&&n>best)shout(WORD[n]+".",n===5?"That is driving. Now do it in a car.":K("Clean. More gas.","Clean. Hold J."),n===5?4000:1100);spun=false;if(n<6)best=Math.max(best,n)}
  if(started&&!car.on&&!firing&&P.c.v>.86&&t-offAt>650){crank();say.textContent="Go on."}
  next="";coach(t);show();var fin=car.on&&car.gear===5&&car.away;if(after.hidden===fin){after.hidden=!fin;sec.classList.toggle("fin",fin)}
  var bz=car.gear&&car.on&&car.grip(P.c.v)>.08&&car.grip(P.c.v)<.95&&car.w-car.u()>120||car.lug>.5;sec.classList.toggle("buzz",!!bz&&!calm);sec.classList.toggle("lit",car.on);sec.classList.toggle("gold",next==="up");
  var w=firing?250+Math.sin(t/40)*90:car.w,a=-120+Math.min(7000,w)/7000*240;ang+=(a-ang)*Math.min(1,dt*18);needle.setAttribute("transform","rotate("+(ang+(calm||!car.on?0:Math.sin(t/34)*.5)).toFixed(2)+" 50 50)");
  var s=Math.round(car.v);if(frame.s!==s){frame.s=s;kmh.textContent=s}dist=(dist+(car.back?-1:1)*car.v*dt*20+2400)%120;if(!calm)road.style.transform="translate3d("+(-dist).toFixed(1)+"px,0,0)";
  hum();requestAnimationFrame(frame)};
var awake=function(v){if(v&&!on){on=true;lt=performance.now();if(ctx&&started)ctx.resume();requestAnimationFrame(frame)}else if(!v&&on){on=false;if(ctx)ctx.suspend()}};
var half=function(){var r=cab.getBoundingClientRect();return Math.min(r.bottom,innerHeight)-Math.max(r.top,0)>=r.height*.5};
/* an iPhone opens the sound on a lifted finger, not always on a pressed one */
["pointerup","touchend"].forEach(function(n){sec.addEventListener(n,function(){if(started&&on&&ctx&&ctx.state!=="running")ctx.resume()})});
var seen=function(){var r=cab.getBoundingClientRect();return r.bottom>innerHeight*.12&&r.top<innerHeight*.88};
if("IntersectionObserver"in window){new IntersectionObserver(function(){awake(seen()&&!d.hidden)},{threshold:[0,.15,.4]}).observe(cab);new IntersectionObserver(function(es,o){if(es[es.length-1].isIntersecting){fetchIt();o.disconnect()}},{rootMargin:"900px 0px"}).observe(cab)}else{fetchIt();awake(true)}
d.addEventListener("visibilitychange",function(){awake(!d.hidden&&seen())});
var lay=function(){for(var k in P)draw(P[k])};
/* a picture that did not arrive is asked for again, up to four times: no pedal goes missing on a weak signal */
var again=function(el,svg){var u=svg?el.getAttribute("href"):(/url\("?([^")]+)/.exec(getComputedStyle(el).backgroundImage)||[])[1],n=0,go=function(){var i=new Image();i.onload=function(){if(n){if(svg)el.setAttribute("href",i.src);else el.style.backgroundImage="url("+i.src+")"}};i.onerror=function(){if(n++<4)setTimeout(go,500*n)};i.src=n?u+"&r="+n:u};if(u)go()};
if("IntersectionObserver"in window)new IntersectionObserver(function(es,o){if(es[es.length-1].isIntersecting){o.disconnect();sec.querySelectorAll(".pad,.rod,.names").forEach(function(e){again(e)});again(cab);sec.querySelectorAll("image").forEach(function(e){again(e,true)})}},{rootMargin:"600px 0px"}).observe(cab);
line.textContent=K("Start the engine. Clutch on the left, gas on the right, lever in the middle.","Start the engine. F is the clutch, J is the gas, 1 to 5 are the gears.");lay();addEventListener("resize",lay);if(d.fonts)d.fonts.ready.then(lay);
if(location.hash==="#test")window.__car={car:car,P:P,lever:lever,audio:function(){return{ctx:ctx&&ctx.state,bank:bank.length,skew:skew,vol:vol?vol.gain.value:0}}};
})();
(function(){
"use strict";
var d=document,root=d.documentElement,$=function(s,c){return(c||d).querySelector(s)},$$=function(s,c){return[].slice.call((c||d).querySelectorAll(s))};
var calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
if("scrollRestoration"in history)history.scrollRestoration="manual";
if(!location.hash)scrollTo(0,0);
addEventListener("pageshow",function(e){if(e.persisted&&!location.hash)scrollTo(0,0)});
var top=$(".top"),mb=$(".menu"),hero=$(".hero");
function menu(o){top.classList.toggle("open",o);mb.setAttribute("aria-expanded",o);mb.setAttribute("aria-label",o?"Close menu":"Open menu");d.body.style.overflow=o?"hidden":""}
mb.addEventListener("click",function(){menu(!top.classList.contains("open"))});
addEventListener("keydown",function(e){if(e.key==="Escape"&&top.classList.contains("open")){menu(false);mb.focus()}});
matchMedia("(min-width:941px)").addEventListener("change",function(){menu(false)});
$(".mode").addEventListener("click",function(){var n=root.dataset.theme==="dark"?"light":"dark";root.dataset.theme=n;try{localStorage.setItem("mm-theme",n)}catch(e){}});
/* lines that rise */
if("IntersectionObserver"in window&&!calm){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -8% 0px"});$$(".rise").forEach(function(e){io.observe(e.parentNode.classList.contains("up")?e.parentNode:e)})}else $$(".rise").forEach(function(e){e.classList.add("in")});
$$(".up").forEach(function(e){if(io)io.observe(e);else e.classList.add("in")});

/* hero: the scroll is the lever */
var N=104,cv=hero&&$("canvas",hero),upd=function(){};
if(hero){
  var g=cv.getContext("2d",{alpha:false}),imgs=[],kind,cur=0,want=0,last=0,drawn=-1,run=false,words=$$(".words>*",hero),under=$(".under",hero),stalled=false;
  /* first frame, last frame, element index */
  var BEATS=[[0,14,0],[15,43,1],[44,57,2],[58,73,3],[74,88,4],[89,104,5]];
  var pickKind=function(){return innerWidth<=innerHeight?"phone":"desk"};
  var url=function(i){return"/film/"+kind+"/"+("00"+i).slice(-3)+".webp?v=4c1941"};
  /* files load coarse to fine; only frames around the lever are decoded, off the main thread, and dropped again behind it */
  var blobs=[],busy={},ibm=typeof createImageBitmap==="function"&&typeof fetch==="function",AHEAD=12;
  var drop=function(i){if(imgs[i]&&imgs[i].close)imgs[i].close();imgs[i]=null};
  var decode=function(i){if(i<0||i>=N||imgs[i]||busy[i]||!blobs[i])return;busy[i]=1;var k=kind;createImageBitmap(blobs[i]).then(function(b){busy[i]=0;if(k!==kind||Math.abs(i-cur)>AHEAD+8){b.close();return}imgs[i]=b;if(near(Math.round(cur))!==drawn)kick()},function(){busy[i]=0})};
  var focus=function(){if(!ibm)return;var c=Math.round(cur),dir=want>=cur?1:-1,k;for(k=0;k<=AHEAD;k++)decode(c+k*dir);for(k=1;k<=4;k++)decode(c-k*dir);for(k=0;k<N;k++)if(imgs[k]&&k!==drawn&&Math.abs(k-c)>AHEAD+8)drop(k)};
  var load=function(){for(var z=0;z<N;z++)drop(z);kind=pickKind();imgs=[];blobs=[];busy={};drawn=-1;var k=kind,order=[],seen={};[16,8,4,2,1].forEach(function(st){for(var i=0;i<N;i+=st)if(!seen[i]){seen[i]=1;order.push(i)}});
    var live=0,next=function(){while(live<6&&order.length&&k===kind)(function(i){live++;var done=function(){live--;next()};
      if(ibm)fetch(url(i)).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){if(k===kind){blobs[i]=b;if(Math.abs(i-cur)<=AHEAD)decode(i)}done()},done);
      else{var m=new Image();m.onload=function(){imgs[i]=m;kick();done()};m.onerror=done;m.src=url(i)}})(order.shift())};next()};
  var near=function(i){for(var k=0;k<N;k++){if(imgs[i-k])return i-k;if(imgs[i+k])return i+k}return-1};
  var size=function(){var r=Math.min(devicePixelRatio||1,2),w=cv.clientWidth,h=cv.clientHeight;cv.width=Math.min(w*r,kind==="phone"?1080:1920);cv.height=Math.round(cv.width*h/w);drawn=-1};
  var paint=function(){var i=near(Math.round(cur));if(i<0||i===drawn)return;var m=imgs[i],W=cv.width,H=cv.height,mw=m.naturalWidth||m.width,mh=m.naturalHeight||m.height,s=Math.max(W/mw,H/mh),w=mw*s,h=mh*s,p=kind==="phone"?[.5,1]:[.78,.6];g.drawImage(m,(W-w)*p[0],(H-h)*p[1],w,h);drawn=i;cv.style.opacity=1};
  var beat=function(){var f=Math.round(cur),b=0;BEATS.forEach(function(x,i){if(f>=x[0]&&f<=x[1])b=i});words.forEach(function(w,i){w.classList.toggle("on",i===BEATS[b][2])});
    if(f>=16&&f<=30&&!stalled){stalled=true;hero.classList.add("stall")}else if(f<15&&stalled){stalled=false;hero.classList.remove("stall")}else if(f>33)hero.classList.remove("stall")};
  var tick=function(t){var dt=Math.min(.05,(t-last)/1000||.016);last=t;var gap=want-cur,step=Math.abs(gap)>70&&Math.abs(gap)>N*.9?gap:Math.sign(gap)*Math.min(Math.abs(gap),Math.max(72*dt*Math.min(1,Math.abs(gap)/6),.12));cur+=step;focus();paint();beat();if(Math.abs(want-cur)>.05)requestAnimationFrame(tick);else{cur=want;focus();paint();beat();run=false}};
  var kick=function(){if(!run){run=true;last=performance.now();requestAnimationFrame(tick)}};
  upd=function(){var r=hero.getBoundingClientRect(),len=r.height-$(".pin",hero).clientHeight;want=calm?N-1:Math.max(0,Math.min(1,-r.top/(len*.86)))*(N-1);kick()};
  addEventListener("resize",function(){if(pickKind()!==kind)load();size();upd()});
  load();size();if(calm){cur=want=N-1;words.forEach(function(w,i){w.classList.toggle("on",i===5)})}
}
/* words that light up */
var why=$$(".why li");
function onScroll(){upd();if(hero)top.classList.toggle("over",hero.getBoundingClientRect().bottom>innerHeight-24);
  if(why.length&&!calm){var m=innerHeight*.52,best=null,bd=1e9;why.forEach(function(l){var r=l.getBoundingClientRect(),x=Math.abs((r.top+r.bottom)/2-m);if(x<bd){bd=x;best=l}});why.forEach(function(l){l.classList.toggle("lit",l===best)})}}
addEventListener("scroll",onScroll,{passive:true});onScroll();

/* the road test clip: fetched when it comes near, runs only while it is on screen, never when motion is off */
var clip=$(".view video");
if(clip&&!calm&&"IntersectionObserver"in window)new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){if(!clip.src)clip.src=clip.dataset.src;var p=clip.play();if(p)p.catch(function(){})}else clip.pause()})},{rootMargin:"120px 0px"}).observe(clip);

/* pick a gear: the price list is a gate. on a phone the gate and the lesson share one screen, and the page lines itself up when the lever moves (never under a thumb that still holds it) */
var gate=$("#gears .gate");
if(gate){
  var data=JSON.parse($("#lessons").textContent),card=$(".card"),pick=$(".pick"),JOKE={n:"Reverse.",p:"No.",d:"Nobody starts in reverse. Pick a gear that goes somewhere.",t:"",k:"full-course"};
  var fit=function(){if(pickLever.held()||(innerWidth>820&&innerHeight>480))return;var r=pick.getBoundingClientRect(),H=$("#gears h2").getBoundingClientRect(),h=top.getBoundingClientRect().height,room=innerHeight-h,all=r.bottom-H.top,want=all+16<=room?h+(room-all)/2+r.top-H.top:h+Math.max(6,Math.min(r.top-H.bottom,(room-r.height)/2));/* the title is all in or all out, never sliced */if(r.top<h-2||r.bottom>innerHeight+2)scrollTo({top:scrollY+r.top-want,behavior:calm?"auto":"smooth"})};
  var last=2,pickLever=Lever(gate,{calm:calm,grab:function(){scrollTo({top:scrollY,behavior:"instant"})},on:function(k){if(!k)return;last=k;var x=data[k]||JOKE;$(".btn",card).hidden=k===6;card.classList.remove("sw");void card.offsetWidth;card.classList.add("sw");$("h3",card).textContent=x.n;$(".price",card).textContent=x.p;$("p",card).textContent=x.d;$(".len",card).textContent=x.t;$(".btn",card).href="/book/?lesson="+x.k;if(ready&&!pickLever.held())setTimeout(fit,60)},drop:function(k){if(!k)pickLever.go(last);setTimeout(fit,60)}}),ready=false;
  pickLever.go(1,true);ready=true;
}
/* booking: a preview, nothing leaves the page */
var fm=$("form");
if(fm){var q=new URLSearchParams(location.search).get("lesson");if(q&&fm.lesson)[].forEach.call(fm.lesson.options,function(o){if(o.value===q)o.selected=true});
  fm.addEventListener("change",function(){$(".err",fm).textContent=""});fm.addEventListener("submit",function(e){e.preventDefault();var er=$(".err",fm),v=new FormData(fm);er.textContent="";
    if(v.get("licence")==="G1"){er.textContent="A G1 is too soon. Come back with your G2 and we will start.";er.focus();return}
    var o=$(".done");$("dl",o).innerHTML="";[["Lesson",fm.lesson.selectedOptions[0].textContent],["Licence",v.get("licence")],["When",v.get("when")||"Flexible"],["Where",v.get("where")||"Not given"],["Name",v.get("name")],["Reach you at",v.get("contact")],["On camera",v.get("film")||"Not chosen"],["Note",v.get("note")||"None"]].forEach(function(r){var a=d.createElement("dt"),b=d.createElement("dd");a.textContent=r[0];b.textContent=r[1];$("dl",o).append(a,b)});
    fm.hidden=true;$(".intro").hidden=true;o.hidden=false;o.focus();scrollTo(0,0)})}
})();

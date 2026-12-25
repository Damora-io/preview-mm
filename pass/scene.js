/* The windshield. Everything is drawn in metres and projected: X right of our lane, Y up, Z ahead of the driver's eye. Reads the round, never changes it. */
(function(){"use strict";
window.Scene=function(cv,cfg){
var c=cv.getContext("2d"),S=cfg.scene,W=0,Hh=0,f=1,cx=0,hy=0,EYE=1.28,pan=0,cam=0,LINE=0,time=0,me={},TAU=6.2832;
me.size=function(){var r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=r.width;Hh=r.height;cv.width=Math.round(W*d);cv.height=Math.round(Hh*d);c.setTransform(d,0,0,d,0,0);f=Math.max(Math.min(W*1.36,Hh*1.3),Hh*.95);cx=pan=W/2;hy=Hh*(W>Hh*1.3?.46:.47)};
var X=function(x,z){return cx+f*(x-cam)/z},Y=function(y,z){return hy+f*(EYE-y)/z};
var quad=function(a,col){c.fillStyle=col;c.beginPath();a.forEach(function(p,i){var z=Math.max(.7,p[2]);c[i?"lineTo":"moveTo"](X(p[0],z),Y(p[1],z))});c.closePath();c.fill()};
var flat=function(x0,x1,z0,z1,col,y){if(z1<=.7)return;y=y||0;quad([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],col)};
var bill=function(x,z,fn,y){if(z<1.1||z>140)return;var k=f/z;c.save();c.translate(X(x,z),Y(y||0,z));c.scale(k,-k);c.globalAlpha=Math.min(1,(130-z)/30);fn();c.restore()};
var R=function(x,y,w,h,col,r){c.fillStyle=col;if(r&&c.roundRect){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}else c.fillRect(x,y,w,h)};
var O=function(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
var glow=function(x,y,r,col,a){var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+"00");var o=c.globalAlpha;c.globalAlpha=o*(a||.55);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.globalAlpha=o};
var txt=function(t,x,y,s,col,font){c.save();c.translate(x,y);c.scale(.01,-.01);c.fillStyle=col;c.textAlign="center";c.textBaseline="middle";c.font=(font||"700 ")+(s*100)+"px "+cfg.fonts.body+",Arial,sans-serif";c.fillText(t,0,0);c.restore()};
var hash=function(n){n=Math.sin(n*127.1+31.7)*43758.5453;return n-Math.floor(n)};
/* ---- things ---- */
var RED="#f0392b",AMB="#ffb325",GRN="#2fd07c",OFF="#3b2a2a";
var head=function(x,y,lit,s){c.save();c.translate(x,y);c.scale(s||1,s||1);R(-.36,-.98,.72,1.96,"#e9b21e",.12);R(-.29,-.91,.58,1.82,"#1d1115",.1);
  [["r",.6,RED],["a",0,AMB],["g",-.6,GRN]].forEach(function(l){var on=lit===l[0]||(lit==="ra"&&l[0]==="r");O(0,l[1],.23,on?l[2]:OFF);if(on)glow(0,l[1],1.5,l[2],.6)});if(lit==="ra"){O(0,-.6,.23,"#10160f");arrow(-.16,-.6,.18,-.6,.07,GRN);glow(0,-.6,1,GRN,.4)}c.restore()};
var lights=function(L,lit){[[2.95,L+15,-2.6],[-6.8,L+15,2.2]].forEach(function(p){bill(p[0],p[1],function(){R(-.09,0,.18,5.7,"#241318");R(Math.min(0,p[2]),5.5,Math.abs(p[2]),.14,"#241318");head(p[2],4.55,lit,1.5)})})};
var sign=function(x,z,fn,s){bill(x,z,function(){R(-.05,0,.1,2.3,"#cbb7b2");c.translate(0,2.55);c.scale(s||1.25,s||1.25);fn()})};
var octa=function(plain){c.fillStyle="#fff";c.beginPath();for(var i=0;i<8;i++){var a=(i+.5)*TAU/8;c[i?"lineTo":"moveTo"](Math.cos(a)*.46,Math.sin(a)*.46)}c.fill();c.fillStyle="#cf2222";c.beginPath();for(i=0;i<8;i++){a=(i+.5)*TAU/8;c[i?"lineTo":"moveTo"](Math.cos(a)*.42,Math.sin(a)*.42)}c.fill();if(!plain)txt("STOP",0,-.01,.27,"#fff")};
var person=function(col,ph,o){o=o||{};var s=Math.sin(ph)*.24;c.lineCap="round";c.strokeStyle="#22121a";c.lineWidth=.15;c.beginPath();c.moveTo(0,.82);c.lineTo(s,.05);c.moveTo(0,.82);c.lineTo(-s,.05);c.stroke();
  c.fillStyle=col;c.beginPath();c.moveTo(-.2,1.42);c.lineTo(.2,1.42);c.lineTo(.31,.66);c.lineTo(-.31,.66);c.fill();c.strokeStyle=col;c.lineWidth=.12;c.beginPath();c.moveTo(-.18,1.36);c.lineTo(-.3-s*.5,.92);c.moveTo(.18,1.36);c.lineTo(.3+s*.5,.92);c.stroke();
  O(0,1.62,.155,o.skin||"#c98e72");c.fillStyle=o.hair||"#2b1216";c.beginPath();c.arc(0,1.66,.165,0,Math.PI);c.fill();if(o.hat){R(-.2,1.7,.4,.1,o.hat,.05);c.fillStyle=o.hat;c.beginPath();c.arc(0,1.75,.15,0,Math.PI);c.fill()}if(o.bag)R(-.42,.66,.22,.28,o.bag,.04)};
/* a real car: a side profile pulled to its width, seen from wherever it points. a: 0 drives away from us, PI comes at us, PI/2 goes right, -PI/2 goes left */
var tone=function(col,k){var n=parseInt(col.slice(1),16),g=function(v){return Math.max(0,Math.min(255,Math.round(v*k)))};return"rgb("+g(n>>16)+","+g(n>>8&255)+","+g(n&255)+")"};
var PROF=[[-2.15,.32,.88],[-2.2,.86,.88],[-1.62,.98,.86],[-1.18,1.46,.66],[.22,1.47,.66],[1.0,.98,.86],[2.02,.84,.86],[2.16,.6,.84],[2.12,.32,.86]],GLASS={2:1,4:1};
var car=function(x,z,a,col,o){if(z<2.6||z>120||Math.abs(x)>60)return;o=o||{};var sa=Math.sin(a),ca=Math.cos(a),al=Math.min(1,(120-z)/30);c.save();c.globalAlpha=al;
  var W3=function(u,w,y){return[x+u*sa+w*ca,y,z+u*ca-w*sa]},poly=function(P,k){quad(P,k)},faces=[],eye=function(p,n){return(cam-p[0])*n[0]+(EYE-p[1])*n[1]+(0-p[2])*n[2]};
  poly([W3(-2.3,-1,.02),W3(2.3,-1,.02),W3(2.3,1,.02),W3(-2.3,1,.02)],"rgba(10,4,8,.5)");
  var wheel=function(u,w){[[.36,"#150a0f"],[.19,"#b9a5a2"]].forEach(function(r){var P=[];for(var i=0;i<14;i++){var t=i/14*TAU;P.push(W3(u+Math.cos(t)*r[0],w,.36+Math.sin(t)*r[0]))}poly(P,r[1])})};
  for(var i=0;i<PROF.length-1;i++){var p=PROF[i],q=PROF[i+1],du=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(du,dy),nu=-dy/l,ny=du/l;(function(i,p,q,nu,ny){var m=W3((p[0]+q[0])/2,0,(p[1]+q[1])/2),n=[nu*sa,ny,nu*ca];if(eye(m,n)>0)faces.push([Math.hypot(m[0]-cam,m[2]),function(){poly([W3(p[0],-p[2],p[1]),W3(p[0],p[2],p[1]),W3(q[0],q[2],q[1]),W3(q[0],-q[2],q[1])],tone(col,.78+.3*Math.max(0,ny)-.12*Math.max(0,nu*ca)));
      if(GLASS[i])poly([[.1,.12],[.9,.12],[.9,.88],[.1,.88]].map(function(k){var u=p[0]+(q[0]-p[0])*k[0],y=p[1]+(q[1]-p[1])*k[0],w=(p[2]+(q[2]-p[2])*k[0])*(k[1]*2-1);return W3(u,w,y)}),"#2c1a22");
      if(i===0||i===6||i===7){var back=i===0;if(i!==6)[-1,1].forEach(function(s){var u=back?-2.21:2.17,y0=back?.58:.62,y1=back?.8:.8,w0=s*.5,w1=s*.82;poly([W3(u,w0,y0),W3(u,w1,y0),W3(u,w1,y1),W3(u,w0,y1)],back?RED:"#fff1c9")})}}])})(i,p,q,nu,ny)}
  [-1,1].forEach(function(s){var n=[s*ca,0,-s*sa],m=W3(0,s*.86,.7);if(eye(m,n)>0)faces.push([Math.hypot(m[0]-cam,m[2])-.6,function(){poly(PROF.map(function(p){return W3(p[0],s*p[2],p[1])}),tone(col,.86));
    poly([W3(-1.36,s*.8,1.02),W3(-1.08,s*.69,1.38),W3(-.42,s*.68,1.39),W3(-.42,s*.82,1.02)],"#2c1a22");poly([W3(-.32,s*.82,1.02),W3(-.32,s*.68,1.39),W3(.14,s*.68,1.39),W3(.82,s*.82,1.02)],"#2c1a22");wheel(-1.32,s*.9);wheel(1.34,s*.9)}])});
  faces.sort(function(p,q){return q[0]-p[0]});faces.forEach(function(k){k[1]()});
  if(o.turn&&blink(0))[2.1,-2.14].forEach(function(u){var p=W3(u,o.turn*.84,.72);if(eye(p,[(u>0?1:-1)*sa,0,(u>0?1:-1)*ca])>-1){var k=f/p[2],gx=X(p[0],p[2]),gy=Y(p[1],p[2]);O(gx,gy,.11*k,AMB);glow(gx,gy,1*k,AMB,.8)}});c.restore()};
/* the car across from us turns left: straight to the middle, round the corner, then off in its own lane */
var turning=function(t,L){var u=Math.max(0,t-.3),s=u<1.2?3.5*u*u:5.04+8.4*(u-1.2),r=8.2,q=r*Math.PI/2;if(s<3)return[-4,L+17-s,Math.PI];s-=3;if(s<q){var h=s/r;return[-4+r*(1-Math.cos(h)),L+14-r*Math.sin(h),Math.PI-h]}return[-4+r+s-q,L+5.8,Math.PI/2]};
var YEL="#f7b512",blink=function(n){return Math.floor(time*2.4)%2===n};
var schoolFace=function(on,back){R(-1.22,.45,2.44,2.55,YEL,.18);R(-1.02,1.5,2.04,.85,"#2c1a22",.1);R(-1.2,1.28,2.4,.08,"#241318");R(-1.2,.5,2.4,.24,"#241318",.05);R(-.98,.02,.34,.5,"#180c11");R(.64,.02,.34,.5,"#180c11");R(-.86,2.52,1.72,.3,"#241318",.04);txt("SCHOOL BUS",0,2.66,.24,YEL);
  if(back){R(-.4,.8,.8,1.5,"#e2a00c",.05);R(-.3,1.6,.6,.62,"#2c1a22",.05)}else{O(-.9,1,.13,"#fff1c9");O(.9,1,.13,"#fff1c9")}
  [-1,1].forEach(function(s){var l=on&&blink(s>0?1:0);O(s*1.0,2.62,.17,l?RED:"#6b1d18");if(l)glow(s*1.0,2.62,1.5,RED,.75)})};
var box=function(x0,x1,h,z0,z1,side,col){z0=Math.max(.7,z0);if(z1<=z0)return;var x=x0>cam?x0:x1;quad([[x,.45,z0],[x,h,z0],[x,h,z1],[x,.45,z1]],col);if(side)side(x,z0,z1)};
var wins=function(col,lo,hi,step){return function(x,z0,z1){for(var z=z0+.8;z+step*.7<z1;z+=step)quad([[x,lo,z],[x,hi,z],[x,hi,z+step*.7],[x,lo,z+step*.7]],col)}};
var bandage=function(a,b){return function(x,z0,z1){quad([[x,a,z0],[x,b,z0],[x,b,z1],[x,a,z1]],"#241318")}};
var ambo=function(back){R(-1.05,.4,2.1,2.25,"#fff6f2",.14);R(-1.05,.98,2.1,.24,"#e2542f");R(-1.05,.4,2.1,.2,"#33202a");R(-.92,.02,.32,.45,"#180c11");R(.6,.02,.32,.45,"#180c11");if(back){R(-.78,1.35,.7,.8,"#2c1a22",.05);R(.08,1.35,.7,.8,"#2c1a22",.05)}else{R(-.86,1.35,1.72,.78,"#2c1a22",.1);O(-.8,.82,.12,"#fff1c9");O(.8,.82,.12,"#fff1c9")}
  R(-.85,2.62,1.7,.2,"#33202a",.05);[-1,1].forEach(function(s){var l=Math.floor(time*6)%2===(s>0?1:0);O(s*.62,2.74,.16,l?RED:"#5a1d1b");if(l)glow(s*.62,2.74,1.8,RED,.8)})};
/* ---- the street ---- */
var street=function(q,L,dist,o){var i,z,edge=2.2,left=o.multi?-12.6:o.median?-7.6:-6.1,far=130;LINE=L;
  var g=c.createLinearGradient(0,0,0,hy);S.sky.forEach(function(k,n){g.addColorStop(n/(S.sky.length-1),k)});c.fillStyle=o.night?"#1a0a1c":g;c.fillRect(0,0,W,hy+2);
  c.fillStyle=o.night?"#2a1020":S.far;c.globalAlpha=.55;for(i=0;i<26;i++){var hh=(10+hash(i*3.1)*42)*Hh/520,w=W/18,x0=((i*W/18-(cam*2))%(W*1.45))-W*.1;c.fillRect(x0,hy-hh,w+1,hh+2)}c.globalAlpha=1;
  g=c.createLinearGradient(0,hy,0,Hh);g.addColorStop(0,o.night?"#2a1020":S.sky[2]);g.addColorStop(.09,S.walk);g.addColorStop(1,S.walk);c.fillStyle=g;c.fillRect(0,hy,W,Hh-hy);
  flat(edge,edge+.28,.7,far,S.curb);flat(left-.28,left,.7,far,S.curb);flat(left,edge,.7,far,S.road);
  for(z=9-(dist%9);z<far;z+=9){if(o.multi)flat(-1.76,-1.62,z,z+3,S.line);if(o.one)[-5.4,-9].forEach(function(x){flat(x-.07,x+.07,z,z+3,S.line)})}
  var mid=o.multi?-5.3:-1.95;if(o.median||o.one){}else{flat(mid-.16,mid-.05,.7,far,S.yellow);flat(mid+.05,mid+.16,.7,far,S.yellow)}
  if(o.multi&&!o.one)[-4.15,-2.75].forEach(function(x){flat(x-.04,x+.04,.7,far,"#8d7a7c")});
  if(o.cross){flat(-90,90,L+3.4,L+14,S.road);if(o.cross!=="bare"){for(i=left+.4;i<edge-.3;i+=1.05)flat(i,i+.55,L+1,L+2.9,S.line)}flat(o.median?-1.4:mid+.2,edge-.1,L,L+.55,S.line)}
  if(o.line)flat(mid+.2,edge-.1,L,L+.5,S.line);
  if(o.median){flat(-2.6,-1.5,.7,far,S.curb,.22);flat(-2.45,-1.65,.7,far,S.grass,.23);if(EYE>.22)quad([[-1.5,0,.7],[-1.5,.22,.7],[-1.5,.22,far],[-1.5,0,far]],"#cfa9a2")}
  /* haze where the road meets the sky */
  g=c.createLinearGradient(0,hy-4,0,hy+f*EYE/38);g.addColorStop(0,o.night?"rgba(42,16,32,1)":S.sky[2]+"f2");g.addColorStop(1,(o.night?"#2a1020":S.sky[2])+"00");c.fillStyle=g;c.fillRect(0,hy-1,W,f*EYE/38+2);return{left:left,edge:edge}};
var town=function(add,L,dist,o,E){var SL=13,k0=Math.floor(dist/SL),k,s;for(k=k0;k<k0+9;k++)for(s=-1;s<=1;s+=2)(function(k,s){var z0=k*SL-dist,z1=z0+11.4,h=5+hash(k*2.3+s)*9,x=s>0?E.edge+3.1:E.left-3.1;if(z1<1)return;if(o.cross&&z1>L+1.5&&z0<L+15.5)return;
    if(o.rail&&z1>L+2&&z0<L+11)return;var col=o.night?"#1b0a14":S.build[Math.floor(hash(k*1.7+s*5)*S.build.length)],a=Math.max(0,Math.min(1,(118-z0)/45));
    add(Math.max(z1,1),function(){c.globalAlpha=a;var zz=Math.max(.7,z0);quad([[x,0,zz],[x,h,zz],[x,h,z1],[x,0,z1]],col);if(z0>.7)quad([[x,0,z0],[x,h,z0],[x+s*30,h,z0],[x+s*30,0,z0]],o.night?"#12060e":S.build[2]);
      for(var y=2.7,r=0;y+1.3<h;y+=2.4,r++)for(var i=0;i<4;i++){var a0=z0+1+i*2.6;if(a0<.9)continue;quad([[x,y,a0],[x,y+1.25,a0],[x,y+1.25,a0+1.5],[x,y,a0+1.5]],hash(k*7+i*3+r*11+s)>.55?S.window:"#371019")}
      if(z0>-9){var b0=Math.max(.8,z0+.8);quad([[x,.3,b0],[x,2,b0],[x,2,z1-.8],[x,.3,z1-.8]],hash(k+s)>.4?"#ffb98a":"#8f3040")}c.globalAlpha=1})})(k,s);
  for(k=Math.floor(dist/26);k<dist/26+5;k++)(function(k){var z=k*26+6-dist;if(z<1.2||(o.cross&&z>L+2&&z<L+15)||o.nolamp)return;add(z,function(){bill(E.edge+1,z,function(){R(-.06,0,.12,5.4,"#2a1218");R(-1.2,5.3,1.25,.1,"#2a1218");O(-1.1,5.25,.16,S.window);glow(-1.1,5.25,1.3,S.window,.5)})})})(k)};
var mirror=function(m,o){var w=Math.min(190,W*.36),h=w*.32,x=W/2-w/2,y=me.top||10;me.mr=[x-4,y-4,w+8,h+8];c.save();var fl=m&&Math.floor(time*6)%2;c.fillStyle=fl?RED:"#17060a";if(fl){c.shadowColor=RED;c.shadowBlur=22}c.beginPath();c.roundRect?c.roundRect(x-4,y-4,w+8,h+8,12):c.rect(x-4,y-4,w+8,h+8);c.fill();c.shadowBlur=0;c.beginPath();c.roundRect?c.roundRect(x,y,w,h,8):c.rect(x,y,w,h);c.clip();
  c.fillStyle=o.night?"#241024":S.sky[1];c.fillRect(x,y,w,h*.5);c.fillStyle=S.walk;c.fillRect(x,y+h*.5,w,h);c.fillStyle=S.road;c.beginPath();c.moveTo(x+w*.48,y+h*.48);c.lineTo(x+w*.52,y+h*.48);c.lineTo(x+w*.9,y+h);c.lineTo(x+w*.1,y+h);c.fill();c.fillStyle=S.yellow;c.beginPath();c.moveTo(x+w*.5,y+h*.5);c.lineTo(x+w*.62,y+h);c.lineTo(x+w*.6,y+h);c.fill();
  if(m){var k=Math.min(1,m)*h*.3+2;c.save();c.translate(x+w*.47,y+h*(.55+.42*Math.min(1,m)));c.scale(k,-k);ambo(false);c.restore()}c.restore()};
var dash=function(shk){var y=Hh-Math.max(34,Hh*.085);c.fillStyle=S.dash;c.beginPath();c.moveTo(0,Hh+20);c.lineTo(0,y+10);c.quadraticCurveTo(W/2,y-14,W,y+10);c.lineTo(W,Hh+20);c.fill();c.strokeStyle=S.stitch;c.globalAlpha=.75;c.lineWidth=1.6;c.setLineDash([7,5]);c.beginPath();c.moveTo(0,y+17);c.quadraticCurveTo(W/2,y-7,W,y+17);c.stroke();c.setLineDash([]);c.globalAlpha=1};
var BK="#1d1115",WH="#ffffff",line=function(P,w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.lineJoin="round";c.beginPath();P.forEach(function(p,i){c[i?"lineTo":"moveTo"](p[0],p[1])});c.stroke()},shape=function(P,col){c.fillStyle=col;c.beginPath();P.forEach(function(p,i){c[i?"lineTo":"moveTo"](p[0],p[1])});c.closePath();c.fill()};
var arrow=function(x0,y0,x1,y1,w,col){var a=Math.atan2(y1-y0,x1-x0),h=w*2.1;line([[x0,y0],[x1-Math.cos(a)*h*.7,y1-Math.sin(a)*h*.7]],w,col);shape([[x1,y1],[x1-Math.cos(a-.55)*h*1.5,y1-Math.sin(a-.55)*h*1.5],[x1-Math.cos(a+.55)*h*1.5,y1-Math.sin(a+.55)*h*1.5]],col)};
var plate=function(w,h){R(-w/2,-h/2,w,h,BK,.07);R(-w/2+.025,-h/2+.025,w-.05,h-.05,WH,.055)},no=function(){c.strokeStyle="#d3202a";c.lineWidth=.09;c.beginPath();c.arc(0,0,.4,0,TAU);c.stroke();line([[-.28,.28],[.28,-.28]],.09,"#d3202a")},yes=function(){c.strokeStyle="#1f8f4d";c.lineWidth=.08;c.beginPath();c.arc(0,0,.4,0,TAU);c.stroke()};
var dia=function(col){c.save();c.rotate(Math.PI/4);R(-.52,-.52,1.04,1.04,BK,.09);R(-.49,-.49,.98,.98,col,.07);c.restore()};
var mini=function(x,y,k,col){c.save();c.translate(x,y);c.scale(k,k);R(-.3,-.16,.6,.24,col,.05);R(-.2,.02,.4,.2,col,.06);R(-.27,-.26,.13,.14,col,.03);R(.14,-.26,.13,.14,col,.03);c.restore()},walker=function(x,y,k){c.save();c.translate(x,y);c.scale(k,k);c.translate(0,-.9);person(BK,1.4,{skin:BK,hair:BK});c.restore()};
var SIGNS={
  yield:function(){shape([[-.62,.5],[.62,.5],[0,-.6]],"#d3202a");shape([[-.4,.375],[.4,.375],[0,-.33]],WH)},
  noentry:function(){plate(1.1,1.1);O(0,0,.46,"#d3202a");R(-.32,-.085,.64,.17,WH)},
  nouturn:function(){plate(1.1,1.1);c.strokeStyle=BK;c.lineWidth=.1;c.beginPath();c.moveTo(.16,-.24);c.lineTo(.16,.06);c.arc(0,.06,.16,0,Math.PI);c.lineTo(-.16,-.02);c.stroke();shape([[-.32,-.02],[0,-.02],[-.16,-.24]],BK);no()},
  noleft:function(){plate(1.1,1.1);line([[.14,-.26],[.14,.1],[-.06,.1]],.1,BK);shape([[-.04,.27],[-.04,-.07],[-.3,.1]],BK);no()},
  oneway:function(){R(-.75,-.27,1.5,.54,BK,.05);R(-.725,-.245,1.45,.49,WH,.04);R(-.7,-.22,1.4,.44,BK,.03);shape([[-.62,.09],[.24,.09],[.24,.2],[.64,0],[.24,-.2],[.24,-.09],[-.62,-.09]],WH)},
  keepright:function(){plate(.95,1.2);c.fillStyle=BK;c.beginPath();c.moveTo(-.34,.42);c.lineTo(-.02,.42);c.lineTo(-.02,.12);c.quadraticCurveTo(-.03,-.02,-.18,-.08);c.quadraticCurveTo(-.33,-.02,-.34,.12);c.fill();c.strokeStyle=BK;c.lineWidth=.12;c.lineCap="butt";c.beginPath();c.moveTo(-.14,-.48);c.bezierCurveTo(-.12,-.18,.22,-.2,.22,.12);c.lineTo(.22,.26);c.stroke();shape([[.22,.47],[.08,.24],[.36,.24]],BK)},
  nopass:function(){plate(1.1,1.1);mini(-.17,0,.46,BK);mini(.17,0,.46,BK);no()},
  railahead:function(){dia(YEL);line([[0,-.42],[0,.42]],.12,BK);[-.06,.06].forEach(function(y){line([[-.36,y],[.36,y]],.045,BK)});[-.3,-.2,.2,.3].forEach(function(x){line([[x,-.11],[x,.11]],.045,BK)})},
  slippery:function(){dia(YEL);mini(0,.16,.62,BK);[-1,1].forEach(function(s){line([[s*.12,-.06],[s*.2,-.16],[s*.06,-.26],[s*.16,-.38]],.045,BK)})},
  merge:function(){dia(YEL);arrow(-.06,-.42,-.06,.44,.1,BK);line([[.26,-.34],[.22,-.12],[-.02,.12]],.1,BK)},
  narrow:function(){dia(YEL);line([[-.24,-.42],[-.24,-.12],[-.1,.12],[-.1,.42]],.075,BK);line([[.24,-.42],[.24,-.12],[.1,.12],[.1,.42]],.075,BK)},
  twoway:function(){dia(YEL);arrow(.18,-.36,.18,.38,.1,BK);arrow(-.18,.36,-.18,-.38,.1,BK);[-.3,-.06,.18].forEach(function(y){line([[0,y],[0,y+.1]],.035,BK)})},
  signals:function(){dia(YEL);R(-.15,-.38,.3,.76,BK,.06);O(0,.23,.095,RED);O(0,0,.095,AMB);O(0,-.23,.095,GRN)},
  stopahead:function(){dia(YEL);c.save();c.translate(0,-.1);c.scale(.62,.62);octa(true);c.restore();arrow(0,.24,0,.52,.07,BK)},
  works:function(){dia("#f58220");c.save();c.scale(.42,.42);c.translate(-.2,-.95);person(BK,1.2,{skin:BK,hair:BK});c.restore();line([[.02,.06],[.3,-.26]],.05,BK);shape([[.16,-.38],[.5,-.38],[.34,-.18]],BK)},
  school:function(){shape([[-.55,-.55],[.55,-.55],[.55,.18],[0,.66],[-.55,.18]],BK);shape([[-.51,-.51],[.51,-.51],[.51,.16],[0,.6],[-.51,.16]],"#d7f22c");walker(-.16,-.02,.44);walker(.18,-.08,.36)},
  nopark:function(){plate(1.05,1.4);c.save();c.translate(0,.13);txt("P",0,0,.62,BK);no();c.restore();arrow(0,-.52,.36,-.52,.06,BK);arrow(0,-.52,-.36,-.52,.06,BK)}};
me.signs=Object.keys(SIGNS);
var last=null,ghost=document.createElement("canvas"),melt=0,grow=0;
var STOPAT=[-9.6,-7.5],flow=function(open,dt){me.tr.forEach(function(v,n){if(open){v.u+=9*dt;if(v.u>31)v.u=-31}else if(v.u<STOPAT[n]+.1)v.u=Math.min(STOPAT[n],v.u+Math.min(9,(STOPAT[n]-v.u)*1.8)*dt);else if(v.u<60)v.u+=9*dt})};
/* ---- one picture ---- */
me.draw=function(r,dt,view){time+=dt;view=view||{};var q0=r&&r.list[Math.min(r.i,r.list.length-1)],key=r?r.seed+":"+Math.min(r.i,r.list.length-1):"";
  if(key!==last){if(last!==null&&cv.width){ghost.width=cv.width;ghost.height=cv.height;var gc=ghost.getContext("2d"),mr=me.mr,kd=cv.width/W;gc.drawImage(cv,0,0);if(mr)gc.clearRect((mr[0]-26)*kd,(mr[1]-26)*kd,(mr[2]+52)*kd,(mr[3]+52)*kd);melt=1;grow=0}last=key;cam=q0&&q0.gear&&r.g.gears[q0.gear].art==="lanes"?-10.8:0;me.tr=null}
  c.save();c.clearRect(0,0,W,Hh);if(view.shake)c.translate(Math.sin(time*70)*view.shake*7,Math.cos(time*57)*view.shake*3);
  var q=r?r.list[Math.min(r.i,r.list.length-1)]:{},k=q.road,m=r&&r.m||{},L=(r?r.D:60)+4.4,items=[],add=function(z,fn){items.push([z,fn])},art=q.gear&&r.phase!=="over"?r.g.gears[q.gear].art:null,dist=r?r.dist:view.dist||0,o={};
  /* lever questions: everything stands on the road. off = metres still to roll before we stop, below 0 once we drive on */
  var off=q.gear&&r.gi===r.i?r.sd-(r.dist-r.d0):0,rel=!!(q.gear&&r.phase==="note"&&r.last&&r.last.ok),rolls=rel&&r.v>.4;
  cam+=((k==="siren"&&m.x?m.x*1.15:rolls&&art==="bike"?-1.1:rolls&&art==="tow"?-3.5:art==="lanes"?(rolls?-11.7:-10.8):0)-cam)*Math.min(1,dt*3);
  if(k&&"red amber late green stop flash dark siren".indexOf(k)>=0)o.cross=k==="siren"?"bare":"full";
  if(k==="median")o.median=true;if(k==="tram")o.multi=true;if(k==="rail")o.rail=true;if(art==="night")o.night=true;if(k==="flag"||k==="walk")o.line=true;if(art==="tow"||art==="fire"||art==="lanes")o.multi=true;if(art==="lanes")o.one=true;
  if(art==="red"||art==="green"||art==="amber"||art==="redarrow"){o.cross="full";L=9+off}else if(q.gear)L=300;if(k==="rail"||k==="tram")o.line=true;
  var want=W/2;if(art&&art.indexOf("sign:")===0)want=W/2-Math.min(W*.12,60);if(k==="walk"&&m.p!==null&&m.p<1)want=Math.max(W/2,Math.min(W*.77,f*6.2/Math.max(6,L+6.4)));pan+=(want-pan)*Math.min(1,dt*4);cx=pan;
  var E=street(q,L,dist,o);town(add,L,dist,o,E);
  if(k==="red")add(L+15,function(){lights(L,m.shut?"r":"g")});
  if(k==="amber"||k==="late")add(L+15,function(){lights(L,m.c)});
  if(k==="green")add(L+15,function(){lights(L,"g")});
  if(k==="dark")add(L+15,function(){lights(L,"")});
  if(k==="flash")add(L+15,function(){lights(L,blink(0)?"r":"")});
  if(art==="red")add(L+15,function(){lights(L,rel&&r.t>.9?"g":"r")});if(art==="redarrow")add(L+15,function(){lights(L,rel&&r.t>.9?"g":"ra")});if(art==="amber")add(L+15,function(){lights(L,blink(0)?"a":"")});if(art==="green")add(L+15,function(){lights(L,blink(0)?"g":"")});
  /* cross traffic: runs while we are held, brakes at its own line before we get our green, and whoever is already in the junction clears it */
  if(k==="red"||k==="green"||art==="red"||art==="green"||art==="amber"||art==="redarrow"){var runs=k==="red"||art==="red";if(!me.tr)me.tr=runs?[{d:1,z:5.8,c:"#e9b7ae",u:-24},{d:-1,z:11.4,c:"#a23b4a",u:-12}]:[{d:1,z:5.8,c:"#c9525e",u:STOPAT[0]},{d:-1,z:11.4,c:"#a23b4a",u:60}];
    flow(k==="red"?m.shut&&m.s<.5:art==="red"&&!rel,dt);me.tr.forEach(function(v){if(v.u<59)add(L+v.z,function(){car(v.d*v.u,L+v.z,v.d*Math.PI/2,v.c)})})}
  if(k==="stop")add(L+.8,function(){sign(2.95,L+.8,function(){octa();R(-.4,-.74,.8,.24,"#fff",.03);R(-.37,-.71,.74,.18,"#cf2222",.02);txt("ALL-WAY",0,-.625,.15,"#fff")},1.5)});
  if((k==="stop"||k==="flash"||k==="dark")&&m.go!==undefined){var tc=turning(m.go,L);if(tc[0]<44)add(tc[1],function(){car(tc[0],tc[1],tc[2],"#ef9f94",{turn:-1})})}
  if(k==="walk"){for(var i=-5.7;i<2;i+=1.1)flat(i,i+.6,L+5,L+7.8,S.line);[3,-6.9].forEach(function(x){add(L+4.8,function(){sign(x,L+4.8,function(){R(-.36,-.46,.72,.92,"#fff",.05);c.save();c.scale(.42,.42);c.translate(0,-.92);person("#241318",1.4,{skin:"#241318",hair:"#241318"});c.restore()},1.4)})});var px=m.p===null||m.p===undefined?2.75:m.p;add(L+6.4,function(){bill(px,L+6.4,function(){person("#e2542f",m.p===null||px<-5.6?0:time*8,{bag:"#f0b04a"})})})}
  if(k==="bus"||k==="median"){var bx=k==="median"?[-6.4,-3.9]:[-5.1,-2.6],zz=L+5,on=k==="median"||m.shut,run=m.open||0;zz-=on?0:run*run*2.4;add(zz+3,function(){box(bx[0],bx[1],3,zz,zz+10,function(x,a,b){wins("#2c1a22",1.7,2.4,1.5)(x,a,b);bandage(1.25,1.36)(x,a,b)},"#dd9d0a");bill((bx[0]+bx[1])/2,zz,function(){schoolFace(on);if(on){c.translate(1.62,1.25);c.scale(.75,.75);octa()}})});
    if(k==="bus")[0,1,2].forEach(function(n){var u=Math.max(0,(m.s||0)+(m.open||0)-.2-n*.35)*2.6,x=-2.2+u;add(L+2.6+n*.3,function(){if((m.shut||u)&&x<4.6)bill(x,L+2.6+n*.3,function(){c.scale(.72,.72);person(["#f0b04a","#c9525e","#ffd6d0"][n],u?time*11+n:0,{bag:"#5a1626"})})})})}
  if(k==="behind"){var bz=L+20+(m.shut?0:(m.open||0)*(m.open||0)*3);add(bz,function(){bill(0,bz,function(){schoolFace(m.shut,true);if(m.shut&&r.D<18){R(-1.5,3.3,3,1.25,"#1d0208",.2);txt(Math.max(0,Math.round(r.D+20))+" m",0,3.92,.95,"#fff")}})});if(m.shut)[0,1].forEach(function(n){add(bz-.4,function(){bill(2.7+n*.6,bz-.4,function(){c.scale(.72,.72);person(["#f0b04a","#ffd6d0"][n],0,{bag:"#5a1626"})})})})}
  if(k==="siren"&&m.s>0){var az=1.6+m.s*13;add(az,function(){box(-4.15,-2.05,2.62,az,az+5.4,bandage(.98,1.22),"#d9c8c4");bill(-3.1,az,function(){ambo(true)})})}
  if(k==="rail"){flat(-90,90,L+5,L+6.9,"#6d5450");[5.1,6.6].forEach(function(z){flat(-90,90,L+z,L+z+.12,"#d9c4bf")});
    if(m.shut&&(L<44)){if(me.train===undefined||me.q!==r.i){me.train=0;me.tail=0;me.q=r.i}me.train+=dt;if(m.s>1.9)me.tail+=dt}else if(!m.shut)me.tail+=dt;
    if(me.q===r.i&&me.train>0){var hd=40-me.train*24,tl=me.tail?44-me.tail*24:90;add(L+6,function(){for(var x=hd,n=0;x<Math.min(tl,70);x+=13.2,n++)if(x>-34)(function(x,n){bill(x,L+6,function(){R(0,.55,12.8,3.5,n?"#7d2a3a":"#f0b04a",.2);R(0,1.35,12.8,.35,"#ffd6d0");if(n)for(var i=0;i<4;i++)R(.9+i*2.9,2.3,2,.95,"#ffd08a",.08);else R(.5,2.3,2.2,1,"#2c1a22",.1);for(i=0;i<4;i++)O(1.6+i*3.1,.5,.48,"#180c11")})})(x,n)})}
    var arm=m.shut?1:Math.max(0,1-(m.open||0)*1.4),li=m.shut;add(L+1.4,function(){[3,-6.8].forEach(function(px,n){bill(px,L+1.4,function(){R(-.09,0,.18,3.5,"#e9dcd8");c.save();c.translate(0,3.25);[-.78,.78].forEach(function(a){c.save();c.rotate(a);R(-.95,-.16,1.9,.32,RED,.03);R(-.88,-.09,1.76,.18,"#fff",.02);c.restore()});c.restore();R(-.62,2.05,1.24,.1,"#241318");[-1,1].forEach(function(s){var l=li&&blink(s>0?1:0);O(s*.5,2.1,.27,"#1d1115");O(s*.5,2.1,.2,l?RED:"#5a1d1b");if(l)glow(s*.5,2.1,1.7,RED,.75)});
      c.save();c.translate(0,1.05);c.rotate((n?-1:1)*(-(1-arm)*1.35));for(var i=0;i<6;i++)R((n?1:-1)*i*.72-(n?0:.72),-.07,.72,.15,i%2?"#fff":RED);c.restore()})})})}
  if(k==="flag"){for(var n=0;n<9;n++)(function(n){var z=L-8+n*4;if(z>1.2)add(z,function(){bill(2.5,z,function(){c.fillStyle="#f2702b";c.beginPath();c.moveTo(-.2,0);c.lineTo(.2,0);c.lineTo(.05,.72);c.lineTo(-.05,.72);c.fill();R(-.13,.3,.26,.14,"#fff")})})})(n);
    add(L+1.6,function(){bill(2.95,L+1.6,function(){person("#ff7a1f",0,{hat:"#fff3d6"});R(-.22,1,.44,.09,"#fff7a8");R(-.64,0,.07,2.1,"#e9dcd8");c.translate(-.6,2.35);c.scale(1.25,1.25);if(m.shut)octa();else{c.save();c.rotate(.7854);R(-.36,-.36,.72,.72,"#f7b512",.04);c.restore();txt("SLOW",0,-.01,.24,"#241318")}})});
    add(L+13,function(){bill(3.6,L+13,function(){R(-1.6,.5,3.2,1.5,"#f2a01b",.15);R(-.4,1.9,1.4,1.3,"#2c1a22",.1);R(-1.8,0,3.6,.6,"#241318",.3)})})}
  if(k==="zone")add(L+1.6,function(){sign(2.9,L+1.6,function(){R(-.42,-.52,.84,1.04,"#241318",.06);R(-.39,-.49,.78,.98,"#fff",.05);txt("MAXIMUM",0,.34,.15,"#241318");txt("40",0,-.08,.56,"#241318");R(-.42,-.86,.84,.28,"#241318",.03);R(-.39,-.83,.78,.22,"#fff",.03);txt("BEGINS",0,-.725,.15,"#241318")},1.7)});
  if(k==="tram"){var tz=L+1.3+(m.shut?0:(m.open||0)*(m.open||0)*2.2);add(tz+4,function(){box(-4.75,-2.15,3.3,tz,tz+26,function(x,a,b){wins("#ffd08a",1.6,2.6,1.9)(x,a,b);if(m.shut)[2,12].forEach(function(d){quad([[x+.02,.5,tz+d],[x+.02,2.7,tz+d],[x+.02,2.7,tz+d+1.5],[x+.02,.5,tz+d+1.5]],"#fff1c9")})},"#a81e2a");bill(-3.45,tz,function(){R(-1.3,.35,2.6,3,"#c22a35",.25);R(-1,1.7,2,1.1,"#2c1a22",.15);R(-1.3,1.35,2.6,.14,"#fff");R(-.7,2.95,1.4,.28,"#1d1115",.05);txt("501 QUEEN",0,3.09,.2,AMB);R(-1.15,.8,.36,.2,RED,.05);R(.79,.8,.36,.2,RED,.05)})});
    [0,1,2].forEach(function(n){var u=Math.max(0,(m.s||0)+(m.open||0)-n*.4)*2.5+(n===0?.5:0),x=-2+u;add(L+3.4+n*.5,function(){if(x<4.6)bill(x,L+3.4+n*.5,function(){person(["#f0b04a","#3f6d78","#ffd6d0"][n],u>.55||(n&&u)?time*9+n:0,{bag:n===1?"#5a1626":null})})})})}
  if(k==="bay"){var bo=m.o||0,by=L+1+bo*bo*13+(m.open||0)*(m.open||0)*14;quad([[2.2,0,L-7],[5.15,0,L-1],[5.15,0,L+15],[2.2,0,L+21]],S.road);var bx2=3.75*(1-bo*bo*(3-2*bo));add(by,function(){if(bx2>1.4)box(bx2-1.28,bx2+1.28,3.1,by,by+11,wins("#2c1a22",1.7,2.6,1.7),"#8f1c26");bill(bx2,by,function(){R(-1.28,.4,2.56,2.75,"#c22a35",.2);R(-1.05,1.75,2.1,.95,"#2c1a22",.12);R(-1.28,1.35,2.56,.14,"#fff");R(-.95,.02,.32,.45,"#180c11");R(.63,.02,.32,.45,"#180c11");R(.78,.75,.34,.2,"#7d1a18",.05);var l=blink(0)&&bo<.95;R(-1.14,.72,.36,.28,l?AMB:"#7a4a12",.05);if(l)glow(-.96,.86,1.5,AMB,.9);txt("YIELD",-.55,1.1,.2,"#fff")})})}
  if(art&&art.indexOf("sign:")===0){var sg=SIGNS[art.slice(5)];if(sg)add(10.5+off,function(){bill(3.1,10.5+off,function(){R(-.1,0,.2,2.6,"#cbb7b2");c.translate(0,2.75);c.scale(2.35,2.35);sg()})})}
  if(art==="bike")add(9+off,function(){bill(1.35,9+off,function(){c.strokeStyle="#180c11";c.lineWidth=.07;c.beginPath();c.ellipse(0,.36,.05,.35,0,0,TAU);c.stroke();R(-.03,.36,.06,.6,"#e2542f");c.translate(0,.42);person("#f0b04a",.5,{hat:"#fff3d6"})})});
  if(art==="tow")add(15+off,function(){bill(1.1,15+off,function(){R(-1.1,.4,2.2,1,"#e9dcd8",.1);R(-.95,1.3,1.9,1,"#c9525e",.15);R(-.75,1.5,1.5,.6,"#2c1a22",.08);R(-.9,.02,.32,.45,"#180c11");R(.58,.02,.32,.45,"#180c11");R(-.07,1.2,.14,1.6,"#241318");[-1,1].forEach(function(s){var l=blink(s>0?1:0);O(s*.7,2.45,.16,l?AMB:"#7a4a12");if(l)glow(s*.7,2.45,2,AMB,.9)})})});
  var fz=17+off+(rel?r.t*r.t*4:0);if(art==="fire")add(fz,function(){bill(0,fz,function(){R(-1.25,.4,2.5,2.7,"#c9202a",.12);R(-1.25,1,2.5,.2,"#ffe9e2");R(-.95,1.4,1.9,1.3,"#8f1720",.05);for(var i=0;i<4;i++)R(-.8,1.52+i*.28,1.6,.08,"#e9dcd8");R(-1,.02,.32,.45,"#180c11");R(.68,.02,.32,.45,"#180c11");[-1,1].forEach(function(s){var l=Math.floor(time*6)%2===(s>0?1:0);O(s*1,3.05,.17,l?RED:"#5a1d1b");if(l)glow(s*1,3.05,2,RED,.8)})})});
  items.sort(function(a,b){return b[0]-a[0]});items.forEach(function(i){i[1]();c.globalAlpha=1});
  if(o.night){c.fillStyle="rgba(16,4,18,.45)";c.fillRect(0,0,W,Hh);var g=c.createRadialGradient(cx,hy+Hh*.22,10,cx,hy+Hh*.22,Hh*.5);g.addColorStop(0,"rgba(255,226,170,.42)");g.addColorStop(1,"rgba(255,226,170,0)");c.fillStyle=g;c.fillRect(0,hy,W,Hh)}
  if(melt>0){melt-=dt/.4;grow+=dt*(r?r.v:0)/11;if(melt>0){var gs=1+grow;c.globalAlpha=Math.min(1,melt);c.save();c.translate(cx,hy);c.scale(gs,gs);c.drawImage(ghost,-cx,-hy,W,Hh);c.restore();c.globalAlpha=1}}
  if(r)mirror(k==="siren"&&m.t>.8&&!(m.s>0)?.25+Math.min(.75,(m.t-.8)/4):art==="lanes"?.55:0,o);dash();c.restore()};
return me}})();

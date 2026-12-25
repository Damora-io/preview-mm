/* Would you pass? The rules, pure: no DOM, no clock, no Math.random. Same seed + same inputs = same marks (bot.mjs proves it).
   20 moments. Road moments are driven with two pedals, gear moments are answered with the lever (1 to 4).
   D = metres from the front bumper to the point that matters (the stop line, 20 m behind the bus, 5 m before the rail...). Below 0 = past it. */
(function(root,make){if(typeof module!=="undefined"&&module.exports)module.exports=make(require("./seed.js"));else root.Round=make(root.DGSeed)})(this,function(Seed){
"use strict";
var TPS=60,H=1/TPS,TOP=13.9,N=20,PASS=16;            /* TOP: 50 km/h */
var KMH=function(v){return v*3.6};
/* every road moment: at() sets it up, run() returns null, "ok" or the name of the mistake */
/* an all-way stop. the other car is across from us, already stopped, so it goes first: it turns across our path once we have stopped (m.go seconds ago) */
var GO=2.9,stopLike=function(){return{D:58,at:function(m){m.halt=false;m.low=99;m.go=0;m.early=false},run:function(R,m){
  if(R.D>=0&&R.D<20)m.low=Math.min(m.low,R.v);
  if(R.v===0&&R.D>7&&R.D<30)m.early=true;
  if(R.v===0&&R.D>=0&&R.D<=7)m.halt=true;if(m.halt)m.go+=H;
  if(R.D<0){if(!m.halt)return m.early?"short":m.low<4?"roll":"ran";if(m.go<GO)return"cut";if(R.D<-9)return"ok"}return null}}};
/* one that waits: hold(m) is true while the way is closed. it opens `wait` seconds after the car has stopped close enough */
var waitLike=function(o){return{D:o.D||60,at:function(m){m.shut=true;m.s=0;m.near=o.near||16;if(o.at)o.at(m)},run:function(R,m){
  if(m.shut&&R.v===0&&R.D>=0&&R.D<=m.near)m.s+=H;if(m.shut&&m.s>=o.wait)m.shut=false;if(!m.shut)m.open=(m.open||0)+H;
  if(R.D<0&&m.shut)return o.bad(R,m);if(!m.shut&&(R.D<(o.end===undefined?-9:o.end)||(o.go&&R.v>1.5&&m.open>.4)))return"ok";return null}}};
var T={
  red:waitLike({wait:1.9,bad:function(){return"red"}}),
  amber:{D:66,at:function(m){m.a=0;m.s=0;m.c="g"},run:function(R,m){
    if(m.c==="g"&&R.D<=40&&!m.a)m.c="a";if(m.c==="a"){m.a+=H;if(m.a>3.3)m.c="r"}
    if(m.c==="r"&&R.v===0&&R.D>=0&&R.D<16){m.s+=H;if(m.s>1.9)m.c="g"}
    if(R.D<0&&m.c==="r")return"red";if(R.D<0&&m.c==="a")return"amber";return R.D<-9?"ok":null}},
  late:{D:62,at:function(m){m.a=0;m.s=0;m.c="g";m.box=0},run:function(R,m){   /* amber when it is too late to stop: carry on */
    if(m.c==="g"&&!m.a&&R.D<=Math.max(2,R.v*R.v/16*.62))m.c="a";if(m.c==="a"){m.a+=H;if(m.a>3.3)m.c="r"}
    if(m.c==="r"&&R.v===0&&R.D>=0){m.s+=H;if(m.s>1.9)m.c="g"}
    if(R.D<0&&R.v===0){m.box+=H;if(m.box>.5)return"box"}else m.box=0;return R.D<-9?(m.s?"okstop":"ok"):null}},
  green:{D:60,at:function(m){m.w=0},run:function(R,m){if(R.v<1&&R.D>0&&R.D<45)m.w+=H;if(m.w>1.1)return"asleep";return R.D<-9?"ok":null}},
  stop:stopLike(),flash:stopLike(),dark:stopLike(),
  walk:{D:58,at:function(m){m.p=null},run:function(R,m){   /* walks right to left: leaves our half first. x of the walker */
    if(m.p===null&&R.D<=44)m.p=2.6;if(m.p!==null)m.p-=1.45*H;var on=m.p!==null&&m.p>-5.6;
    if(R.D<0&&on)return m.p>-1.9?"walk":"half";return R.D<-9?"ok":null}},
  bus:waitLike({D:60,wait:3,near:26,bad:function(){return"bus"},end:-7}),
  median:{D:58,at:function(m){m.w=0},run:function(R,m){if(R.v<1&&R.D>-6&&R.D<48)m.w+=H;if(m.w>1.1)return"median";return R.D<-9?"ok":null}},
  behind:waitLike({D:58,wait:2.4,near:26,go:true,bad:function(){return"close"},end:-1}),
  siren:{D:52,at:function(m){m.t=0;m.s=0;m.x=0},run:function(R,m){m.t+=H;   /* the crossing street is D 0 to -11 */
    if(m.t>1&&R.b)m.x=Math.min(1,m.x+H*1.1);
    if(R.v===0&&m.t>1){if(R.D<1&&R.D>-13)return"box2";m.s+=H;if(m.s>2.5)return"ok"}else m.s=0;return m.t>9&&!m.s?"siren":null}},
  rail:waitLike({D:62,wait:4.4,near:14,bad:function(R){return R.v<4?"rail5":"rail"},end:-12}),
  flag:waitLike({wait:2.4,near:14,bad:function(){return"flag"},end:-7}),
  zone:{D:58,start:13.4,at:function(){},run:function(R){if(R.D<0&&KMH(R.v)>42.5)return"fast";return R.D<-26?"ok":null}},
  tram:waitLike({D:58,wait:3,near:14,bad:function(){return"tram"},end:-7}),
  bay:{D:58,at:function(m){m.o=0},run:function(R,m){if((m.o>0||(R.t>.6&&R.v<5.6&&R.D<30))&&m.o<1)m.o=Math.min(1,m.o+H/1.8);
    if(R.D<0&&m.o<1)return"bay";return m.o>=1?"ok":null}}
};
var SHOWN={red:1,stop:1};
function pick(rnd,a,n){a=a.slice();var o=[];while(o.length<n&&a.length)o.push(a.splice(Math.floor(rnd()*a.length),1)[0]);return o}
function shuffle(rnd,a){return pick(rnd,a,a.length)}
function validate(g){var e=[];["roads","gears","doors"].forEach(function(k){if(!g[k])e.push("game."+k+" is missing")});if(e.length)return e;
  g.doors.forEach(function(d){d.roads.concat(d.always||[]).forEach(function(r){if(!T[r])e.push(d.id+": no road moment called "+r);else if(!g.roads[r])e.push("no words for "+r)});
    if((d.always||[]).length+d.roads.length<N/2)e.push(d.id+": needs 10 road moments");if(d.gears.length<N/2)e.push(d.id+": needs 10 lever questions");d.gears.forEach(function(q){if(!g.gears[q])e.push(d.id+": no lever question called "+q)})});
  for(var q in g.gears){var x=g.gears[q];if(x.a.length!==4)e.push(q+": needs 4 answers");if(!(x.ok>=0&&x.ok<4))e.push(q+": ok must be 0 to 3");if(!x.q||!x.why)e.push(q+": needs q and why")}return e}
/* seen: ids this player already had. they go to the back of the queue, so nothing repeats before everything has come up */
function fresh(rnd,a,n,seen,first){var s=shuffle(rnd,a),f=s.filter(function(x){return seen.indexOf(x)<0}),lead=f.filter(function(x){return first&&first.indexOf(x)>=0}).slice(0,4);f=lead.concat(f.filter(function(x){return lead.indexOf(x)<0}));var o=s.filter(function(x){return seen.indexOf(x)>=0}).sort(function(p,q){return seen.indexOf(p)-seen.indexOf(q)});return shuffle(rnd,f.concat(o).slice(0,n))}
function create(seed,g,door,seen){seen=(seen||[]).slice();var rnd=Seed.rng(seed),d=g.doors.filter(function(x){return x.id===door})[0]||g.doors[0],al=d.always||[],roads=al.concat(fresh(rnd,d.roads.filter(function(r){return al.indexOf(r)<0}),N/2-al.length,seen));
  roads=[roads[0]].concat(shuffle(rnd,roads.slice(1)));var gears=fresh(rnd,d.gears,N/2,seen,d.first),list=[];
  /* two driven, two answered, so the hands change often but not every time */
  for(var i=0;i<N/2;i+=2){list.push({road:roads[i]},{road:roads[i+1]},{gear:gears[i]},{gear:gears[i+1]})}
  list.forEach(function(x){if(x.gear)x.order=shuffle(rnd,[0,1,2,3])});
  var R={seen:seen,seed:seed,door:d.id,g:g,list:list,i:0,n:0,t:0,phase:"road",v:9,D:0,dist:0,gas:false,brake:false,b:0,m:{},marks:[],score:0,over:false,log:[],need:true};begin(R);return R}
function begin(R){var q=R.list[R.i];R.t=0;R.m={};R.last=null;if(q.road){var k=T[q.road];R.phase="road";R.D=k.D;if(k.start)R.v=Math.max(R.v,k.start);k.at(R.m)}else{R.phase="gear";R.gi=R.i;R.d0=R.dist;R.sd=R.v*R.v/14}}   /* d0, sd: where the question began and how far the car still rolls, so the picture stays fixed to the road */
function mark(R,ok,why){R.marks.push({q:R.list[R.i],ok:ok,why:why});if(ok)R.score++;R.last=R.marks[R.marks.length-1];R.phase="note";R.t=0;return{type:ok?"right":"wrong",why:why}}
function input(R,k,v){if(R.over)return false;
  if(k==="gas"||k==="brake"){v=!!v;if(R[k]===v)return false;R[k]=v}
  else if(k==="gear"){if(R.phase!=="gear"||R.t<.25||!(v>=1&&v<=4))return false;R.ans=v}
  else if(k==="next"){if(R.phase!=="note"||R.last.ok||R.t<.35)return false;R.nxt=true}
  else return false;
  R.log.push([R.n,k,k==="gear"?v:v?1:0]);return true}
/* long enough to read what she says. the next moment is driven? then the words ride along and nobody waits */
function read(R){var x=R.g.gears[R.last.q.gear],n=R.list[R.i+1];return n&&n.gear?Math.max(2.7,Math.min(5,.8+x.why.split(" ").length*.28)):2.7}
/* the street keeps moving while she speaks */
function after(R){var m=R.m;if(!R.last.q.road)return;["open","go"].forEach(function(k){if(m[k]!==undefined)m[k]+=H});if(R.last.q.road==="siren")m.s+=H;if(R.last.q.road==="bay")m.open=(m.open||0)+H}
function on(R,ev){R.nxt=false;R.i++;if(R.i>=N){R.over=true;ev.push({type:"over"})}else{begin(R);ev.push({type:"next"})}}
function tick(R){if(R.over)return[];var ev=[];R.n++;R.t+=H;
  var drive=R.phase==="road",g=drive?R.gas:false,b=drive&&R.brake;
  R.b=b?Math.min(1,R.b+H*2.6):0;
  if(drive){var a=b?-(3.2+5*R.b):g?3.4*(1-R.v/TOP*.72):-.45;R.v=Math.max(0,Math.min(TOP,R.v+a*H));if(b&&R.v<.12)R.v=0}
  else if(R.phase==="gear")R.v=Math.max(0,R.v-7*H);
  else if(R.last.ok&&!(R.list[R.i+1]&&R.list[R.i+1].gear))R.v=Math.min(9.5,R.v+3*H);else R.v=Math.max(0,R.v-6*H);
  R.D-=R.v*H;R.dist+=R.v*H;
  if(drive){var q=R.list[R.i],w=T[q.road].run(R,R.m);if(!w&&R.t>32)w="wait";if(w)ev.push(mark(R,w==="ok"||w==="okstop",w))}
  else if(R.phase==="gear"){if(R.ans){var x=R.list[R.i],p=x.order[R.ans-1];x.got=R.ans-1;R.ans=0;ev.push(mark(R,p===R.g.gears[x.gear].ok,"gear"))}}
  else if(R.last.ok){after(R);if(R.t>(R.last.q.gear?read(R):1.7))on(R,ev)}
  else if(R.nxt)on(R,ev);
  return ev}
function replay(seed,log,g,door,seen){var R=create(seed,g,door,seen),i=0,guard=0;while(!R.over&&guard++<TPS*900){while(i<log.length&&log[i][0]===R.n){if(!input(R,log[i][1],log[i][2]))return{ok:false,why:"input refused at "+R.n};i++}tick(R)}
  return R.over?{ok:true,score:R.score,passed:R.score>=PASS,marks:R.marks,seconds:Math.round(R.n/TPS)}:{ok:false,why:"never finished"}}
return{GO:GO,TPS:TPS,N:N,PASS:PASS,TOP:TOP,TYPES:T,validate:validate,create:create,input:input,tick:tick,replay:replay}});

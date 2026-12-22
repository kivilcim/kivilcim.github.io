/* Painted ship plating for the maritime case page.
   The page background is a still 1536px tile (hull.webp) made by this same shader. In the hero the shader runs live:
   a lamp follows the pointer across the steel and picks out the load line mark. Without WebGL the tile stays. */
(function(){
var FS=`precision highp float;
uniform vec2 uRes,uLamp,uMark;uniform float uDpr,uLive,uUnit;uniform sampler2D uTex;
const float T=1536.;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float ns(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,n),b=mod(i+1.,n);
  return mix(mix(h2(a),h2(vec2(b.x,a.y)),f.x),mix(h2(vec2(a.x,b.y)),h2(b),f.x),f.y);}
float per(vec2 p,float c){return ns(p/T*c,c);}
float bead(float d,float s){float w=5.5;float r=clamp(1.-d*d/(w*w),0.,1.);return sqrt(r)*(1.+.1*sin(s*1.15+2.*sin(s*.11)));}
float mark(vec2 p){vec2 q=(p-uMark)/uUnit;q=q/vec2(1300.,900.)+vec2(.30462,.5);
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;return texture2D(uTex,q).r;}
float H(vec2 p){
  float row=floor(p.y/384.),ox=mod(row,2.)*384.;
  float dy=abs(mod(p.y+192.,384.)-192.),dx=abs(mod(p.x+ox+384.,768.)-384.);
  // plating pulled in between the frames after welding
  vec2 c=vec2(mod(p.x,96.)/96.,mod(p.y,384.)/384.);
  float dish=mix(sin(c.x*3.14159),.5-.5*cos(c.x*6.28318),.7)*pow(sin(c.y*3.14159),.6);
  float h=-dish*(3.+6.*per(p,8.));
  h+=(per(p,6.)-.5)*9.;
  h+=bead(dy,p.x)*1.5+bead(dx,p.y)*1.5;
  h+=(per(p,170.)-.5)*.75+(per(p,480.)-.5)*.6;   // roller and spray texture
  h+=mark(p)*3.4;
  return h;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;
  float e=.75;float h=H(p);
  vec3 n=normalize(vec3(h-H(p+vec2(e,0.)),h-H(p+vec2(0.,e)),e*2.6));
  vec3 L=normalize(vec3(-.35,-.8,.62));
  float base=dot(n,L);float flatL=L.z;
  float wear=per(p,34.)*.6+per(p,90.)*.4;
  float salt=smoothstep(.55,.95,per(vec2(p.x,p.y*.12),64.))*per(p,14.);
  vec3 paint=vec3(.058,.142,.198);
  vec3 col=paint*(1.+(base-flatL)*1.25)*(.95+.1*wear)+vec3(.5,.62,.68)*salt*.022;
  float m=mark(p);
  col=mix(col,vec3(.55,.62,.65)*(.82+.5*(base-flatL)+.12*wear)*(1.-.5*smoothstep(.55,.8,per(p,140.)*.7+per(p,30.)*.3)),m*.55);
  if(uLive>0.){
    vec3 v=vec3(uLamp-p,190.);float d=length(v);v/=d;
    float fall=1./(1.+pow(d/430.,2.6));
    float dif=max(dot(n,v),0.);
    float spec=pow(max(dot(n,normalize(v+vec3(0.,0.,1.))),0.),46.);
    vec3 lamp=vec3(.80,.93,1.);
    float edge=smoothstep(uRes.y/uDpr,uRes.y/uDpr-240.,p.y);
    col+=(paint*1.25*dif*dif+vec3(.30)*m*dif*.8+lamp*spec*.26)*lamp*fall*uLive*edge;
  }
  col+=(h2(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(col,1.);}`;
/* Load line mark: 300 mm ring, 450 mm bar level with the summer line, grid 540 mm forward of the ring. 1 unit = 1 mm. */
function markTex(){var c=document.createElement('canvas');c.width=1300;c.height=900;var x=c.getContext('2d');
  x.fillStyle='#000';x.fillRect(0,0,1300,900);x.translate(396,450);x.strokeStyle=x.fillStyle='#fff';x.lineWidth=25;
  x.filter='blur(1.6px)';
  x.beginPath();x.arc(0,0,137.5,0,7);x.stroke();x.fillRect(-225,0,450,25);
  var g=540;x.fillRect(g-12,-190,25,390);
  x.font='600 58px "Schibsted Grotesk",Arial,sans-serif';x.textBaseline='middle';
  [['TF',-190,-1],['F',-105,-1],['T',-85,1],['S',0,1],['W',85,1],['WNA',175,1]].forEach(function(l){
    var y=l[1];x.fillRect(l[2]<0?g-150:g,y,150,25);x.textAlign=l[2]<0?'right':'left';
    if(l[2]<0)x.fillText(l[0],g-162,y+14);else x.fillText(l[0],g+162,y+14);});
  return c;}
function make(cv,o){
  var gl=cv.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:!!o.keep});if(!gl)return null;
  var P=gl.createProgram();
  [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FS]].forEach(function(s){var h=gl.createShader(s[0]);gl.shaderSource(h,s[1]);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)){window.__hullErr=gl.getShaderInfoLog(h)}gl.attachShader(P,h)});
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))return null;gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var a=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,markTex());
  [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)});gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  var U={};['uRes','uLamp','uMark','uDpr','uLive','uUnit'].forEach(function(k){U[k]=gl.getUniformLocation(P,k)});
  return function(s){cv.width=Math.round(s.w*s.dpr);cv.height=Math.round(s.h*s.dpr);gl.viewport(0,0,cv.width,cv.height);
    gl.uniform2f(U.uRes,cv.width,cv.height);gl.uniform2f(U.uLamp,s.x,s.y);gl.uniform2f(U.uMark,s.mx,s.my);
    gl.uniform1f(U.uDpr,s.dpr);gl.uniform1f(U.uLive,s.live);gl.uniform1f(U.uUnit,s.u);gl.drawArrays(gl.TRIANGLES,0,3)};}
window.__hullMake=make;
var hero=document.getElementById('maritime'),cv=hero&&hero.querySelector('.hull-live');if(!cv)return;
var draw=make(cv,{});if(!draw)return;
var s={live:1},tx,ty,raf=0,seen=true,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function size(){var r=hero.getBoundingClientRect(),m=hero.querySelector('.hull-mark').getBoundingClientRect();s.w=r.width;s.h=r.height;s.dpr=Math.min(devicePixelRatio||1,r.width<=700?2:1.5);
  s.u=m.width/1075;s.mx=m.left-r.left+235*s.u;s.my=m.top-r.top+205*s.u; // the drawn mark sits exactly on the flat SVG one
  if(tx===undefined||calm){s.x=tx=s.mx+s.u*190;s.y=ty=s.my-s.u*60}}
function frame(){raf=0;var t=performance.now();s.x+=(tx-s.x)*.09;s.y+=(ty-s.y)*.09;draw(s);
  if(Math.abs(tx-s.x)+Math.abs(ty-s.y)>.6)ask();}
function ask(){if(!raf&&seen)raf=requestAnimationFrame(frame)}
function start(){size();draw(s);hero.classList.add('live')}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){draw=make(cv,{})||draw;start()});else start();
new ResizeObserver(function(){if(hero.classList.contains('live')){size();draw(s)}}).observe(hero);
if(!calm){
  new IntersectionObserver(function(e){seen=e[0].isIntersecting;ask()}).observe(hero);
  hero.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var r=hero.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;ask()});
  // on touch, scrolling carries the lamp along the mark
  addEventListener('scroll',function(){if(matchMedia('(hover:hover)').matches)return;var r=hero.getBoundingClientRect();tx=s.w*(.2+.9*Math.min(1,Math.max(0,-r.top/500)));ask()},{passive:true});
}
})();

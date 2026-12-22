/* Vucos case study: a small working version of the package grid. One state, two screens that read it. */
(function(){
 var root=document.querySelector('.vc-play');if(!root)return;
 var PLANS=['free','standard','premium'],NAME={free:'Free with ads',standard:'Standard',premium:'Premium'};
 var T={winter:{t:'Winter Sleep',m:'2014 · Drama'},bear:{t:'The Bear',m:'2022– · Drama · Comedy'},odyssey:{t:'The Odyssey',m:'2026 · Adventure',rent:5.99}};
 var start=function(){return{grid:{winter:['free','standard','premium'],bear:['standard','premium'],odyssey:[]},plan:'standard',title:'bear',premium:12.99,rented:{},playing:false}};
 var S=start(),euro=function(n){return '€'+n.toFixed(2).replace('.',',')};
 var price=function(p){return p==='premium'?S.premium:p==='standard'?7.99:0};
 var $=function(q){return root.querySelector(q)},$$=function(q){return [].slice.call(root.querySelectorAll(q))};
 // the only place that decides a lock
 function entitlement(){
  var on=S.grid[S.title],t=T[S.title];
  if(on.indexOf(S.plan)>=0)return{ok:true,why:'Included in '+NAME[S.plan],cta:S.playing?'Pause':'Play',act:'play'};
  if(S.rented[S.title])return{ok:true,why:'Rented for 48 hours',cta:S.playing?'Pause':'Play',act:'play'};
  var up=PLANS.filter(function(p){return on.indexOf(p)>=0}),higher=up.filter(function(p){return PLANS.indexOf(p)>PLANS.indexOf(S.plan)}),p=higher[0]||up[0];
  if(p)return{why:'Included with '+NAME[p],cta:p==='free'?'Switch to Free':'Get '+NAME[p]+' · '+euro(price(p))+'/mo',act:'plan',plan:p};
  if(t.rent)return{why:'New to rent',cta:'Rent '+euro(t.rent),act:'rent'};
  return{why:'Not in any plan',cta:'Not available',act:''};
 }
 function render(say){
  var e=entitlement(),t=T[S.title];if(!e.ok)S.playing=false;
  $$('[data-tick]').forEach(function(c){var k=c.dataset.tick.split(':');c.checked=S.grid[k[0]].indexOf(k[1])>=0});
  $$('[data-plan]').forEach(function(r){r.checked=r.value===S.plan});
  $$('[data-title]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.title===S.title)});
  $('[data-price]').textContent=euro(S.premium);
  $('[data-step="-1"]').disabled=S.premium<9.5;$('[data-step="1"]').disabled=S.premium>15.5;
  $$('.pl-scr').forEach(function(s){
   s.classList.toggle('ok',!!e.ok);s.classList.toggle('playing',S.playing);
   [].forEach.call(s.querySelectorAll('img'),function(i){i.classList.toggle('on',i.dataset.art===S.title)});
   s.querySelector('.pl-t').textContent=t.t;s.querySelector('.pl-m').textContent=t.m;s.querySelector('.pl-w').textContent=e.why;
   var b=s.querySelector('.pl-cta');b.textContent=e.cta;b.disabled=!e.act;
   b.setAttribute('aria-label',e.cta+' '+t.t+', on the '+(s.classList.contains('ph')?'phone':'TV'));
  });
  if(say)$('.pl-say').textContent='On '+NAME[S.plan]+', viewers see: '+t.t+', '+e.why.charAt(0).toLowerCase()+e.why.slice(1)+'. '+(e.ok?'':'The button reads “'+e.cta+'”.');
 }
 root.addEventListener('change',function(ev){
  var d=ev.target.dataset;
  if(d.tick){var k=d.tick.split(':'),g=S.grid[k[0]],i=g.indexOf(k[1]);if(ev.target.checked&&i<0)g.push(k[1]);if(!ev.target.checked&&i>=0)g.splice(i,1);S.title=k[0]}
  else if('plan' in d)S.plan=ev.target.value;else return;
  render(true);
 });
 root.addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b)return;
  if(b.dataset.title){S.title=b.dataset.title;S.playing=false}
  else if(b.dataset.step)S.premium=Math.round((S.premium+ +b.dataset.step)*100)/100;
  else if(b.classList.contains('pl-reset'))S=start();
  else if(b.classList.contains('pl-cta')){var e=entitlement();if(e.act==='plan')S.plan=e.plan;if(e.act==='rent')S.rented[S.title]=true;if(e.act==='play')S.playing=!S.playing}
  else return;
  render(true);
 });
 render(false);root.hidden=false;
})();

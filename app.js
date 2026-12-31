const byId=id=>document.getElementById(id);
const seats=[2,2,4,6];
let guests=5;
function allocate(){
  let best=null;
  for(let mask=1; mask<1<<seats.length; mask++){
    const ids=seats.map((_,i)=>i).filter(i=>mask&(1<<i));
    const capacity=ids.reduce((n,i)=>n+seats[i],0);
    if(capacity>=guests && (!best || capacity<best.capacity || (capacity===best.capacity && ids.length<best.ids.length)))best={capacity,ids};
  }
  byId('tables').replaceChildren(...seats.map((size,i)=>{
    const table=document.createElement('div');
    table.className='table'+(best.ids.includes(i)?' active':'');
    table.innerHTML='<b>T'+(i+1)+'</b><small>'+size+' seats</small>';
    for(let j=0;j<size;j++){
      const chair=document.createElement('i');
      chair.style.transform='rotate('+360*j/size+'deg) translateY(calc(var(--dia) * -0.61))';
      table.appendChild(chair);
    }
    return table;
  }));
  byId('guests').value=guests;
  byId('minus').disabled=guests<=1;
  byId('plus').disabled=guests>=14;
  const spare=best.capacity-guests;
  byId('seating').textContent=best.ids.map(i=>'T'+(i+1)).join(' + ')+' · '+best.capacity+' seats · '+(spare?spare+' unused':'Exact fit');
}
byId('minus').onclick=()=>{guests--;allocate()};
byId('plus').onclick=()=>{guests++;allocate()};
allocate();
const modes=document.querySelectorAll('[data-price]');
// Approximate city centres for this offline, illustrative fare demo.
const cities={
  Ahmedabad:[23.02,72.57],Amritsar:[31.63,74.87],Bengaluru:[12.97,77.59],
  Bhubaneswar:[20.3,85.82],Chandigarh:[30.73,76.78],Chennai:[13.08,80.27],
  Coimbatore:[11.02,76.96],Delhi:[28.61,77.21],Goa:[15.49,73.83],
  Guwahati:[26.14,91.74],Hyderabad:[17.39,78.49],Indore:[22.72,75.86],
  Jaipur:[26.91,75.79],Kochi:[9.93,76.27],Kolkata:[22.57,88.36],
  Lucknow:[26.85,80.95],Madurai:[9.93,78.12],Mangaluru:[12.91,74.86],
  Mumbai:[19.08,72.88],Mysuru:[12.3,76.64],Nagpur:[21.15,79.09],
  Patna:[25.59,85.14],Pune:[18.52,73.86],Tirupati:[13.63,79.42],
  Trivandrum:[8.52,76.94],Varanasi:[25.32,82.97],Vijayawada:[16.51,80.65],
  Visakhapatnam:[17.69,83.22]
};
const fromCity=byId('origin'),toCity=byId('destination');
for(const name of Object.keys(cities)){
  fromCity.add(new Option(name,name));toCity.add(new Option(name,name));
}
fromCity.value='Chennai';toCity.value='Bengaluru';
function distance(a,b){
  const [lat,lng]=cities[a].map(x=>x*Math.PI/180);
  const [lat2,lng2]=cities[b].map(x=>x*Math.PI/180);
  const h=Math.sin((lat2-lat)/2)**2+Math.cos(lat)*Math.cos(lat2)*Math.sin((lng2-lng)/2)**2;
  return 12742*Math.asin(Math.sqrt(h));
}
const referenceKm=distance('Chennai','Bengaluru');
function price(){
  const mode=document.querySelector('[data-price][aria-pressed=true]');
  const a=fromCity.value,b=toCity.value;
  const km=distance(a,b),floor={bus:120,train:80,jet:2200}[mode.dataset.model];
  const base=Math.round((floor+(Number(mode.dataset.price)-floor)*km/referenceKm)/10)*10;
  const passengers=Number(byId('passengers').value);
  byId('fare').textContent=km?'₹'+(base*passengers).toLocaleString('en-IN'):'—';
  byId('routeNote').textContent=km?'₹'+base.toLocaleString('en-IN')+' per person · Sample fares only':'Select two different cities.';
  byId('swap').disabled=!km;
}
function chooseScene(container,kind){
  const canvas=document.querySelector(container+' .showcase canvas');
  if(canvas.dataset.scene===kind)return;
  canvas.dataset.scene=kind;
  canvas.dispatchEvent(new Event('scenechange'));
}
modes.forEach(m=>m.onclick=()=>{
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b===m)));
  chooseScene('#transport',m.dataset.model);price();
});
byId('swap').onclick=()=>{
  [fromCity.value,toCity.value]=[toCity.value,fromCity.value];
  price();
};
for(const input of [byId('passengers'),fromCity,toCity])input.onchange=price;
price();

const menu=[
  {name:'Cappuccino',price:160,count:1},
  {name:'Cold brew',price:180,count:0},
  {name:'Butter croissant',price:120,count:1}
];
function cartTotal(){
  const amount=menu.reduce((sum,item)=>sum+item.price*item.count,0);
  const count=menu.reduce((sum,item)=>sum+item.count,0);
  byId('subtotal').textContent=byId('service').value+' · '+count+(count===1?' item':' items')+' · ₹'+amount.toLocaleString('en-IN');
}
for(const item of menu){
  const row=document.createElement('div');
  row.className='controls menu-item';
  const name=document.createElement('div');
  name.textContent=item.name;
  const unit=document.createElement('small');
  unit.textContent='₹'+item.price;
  name.appendChild(unit);
  const counter=document.createElement('div');
  counter.className='counter';
  const amount=document.createElement('output');
  const remove=document.createElement('button'),add=document.createElement('button');
  remove.textContent='−';add.textContent='+';
  remove.setAttribute('aria-label','Remove '+item.name);
  add.setAttribute('aria-label','Add '+item.name);
  function update(delta){
    item.count+=delta;
    amount.value=item.count;
    remove.disabled=item.count===0;
    add.disabled=item.count>=20;
    cartTotal();
  }
  remove.onclick=()=>update(-1);
  add.onclick=()=>update(1);
  counter.append(remove,amount,add);
  row.append(name,counter);
  byId('menu').append(row);
  update(0);
}
byId('service').onchange=cartTotal;
for(const view of ['ordering','planner']){
  byId(view).onclick=()=>{
    const ordering=view==='ordering';
    chooseScene('#coffee',ordering?'coffee':'table');
    byId('cart').hidden=!ordering;
    byId('plan').hidden=ordering;
    byId('ordering').setAttribute('aria-pressed',String(ordering));
    byId('planner').setAttribute('aria-pressed',String(!ordering));
  };
}

const toggle=byId('toggle');
const header=document.querySelector('header');
function openNav(open){
  toggle.setAttribute('aria-expanded',String(open));
  header.classList.toggle('open',open);
}
toggle.onclick=()=>openNav(toggle.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',event=>{
  if(!toggle.contains(event.target)) openNav(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && header.classList.contains('open')){openNav(false);toggle.focus()}
});

const stage=byId('stage'), hero=document.querySelector('.hero');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let paused=motion.matches;
function setPaused(value){
  paused=value;
  document.documentElement.classList.toggle('still',paused);
  window.dispatchEvent(new Event('motionchange'));
}
setPaused(paused);
const links=[...byId('nav').querySelectorAll('a')];
const sections=links.map(link=>document.querySelector(link.hash));
// One decoded texture, one tile per paint. The turn follows the current scroll
// position in either direction, without restarting a timeline or seeking a video.
const turn=byId('turn'), brush=turn.getContext('2d',{alpha:false});
const sequence=new Image();
const track=document.querySelector('.portrait-track');
const shot=document.querySelector('.portrait-shot');
const decor=shot.querySelector('.decor'), arc=shot.querySelector('.arc-light');
const about=byId('about');
const narrow=matchMedia('(max-width:760px)');
const clamp01=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
let queued=false,ready=false,lastTile=-1,focused=false;
function loadPortrait(){
  if(paused||sequence.src||!brush)return;
  sequence.src='rotation.webp';
  sequence.decode().then(()=>{ready=true;schedule()}).catch(()=>{
    // Release the sticky track if the static fallback is needed.
    track.classList.add('fallback');schedule();
  });
}
function paintTurn(progress){
  // Render the current scroll position in the same animation frame.
  // The final 10% of travel holds the profile before the shot exits.
  const t=clamp01((progress-.09)/.81);
  const tile=80-Math.round(80*t);
  if(tile!==lastTile){
    const n=turn.width;
    brush.drawImage(sequence,(tile%9)*n,Math.floor(tile/9)*n,n,n,0,0,n,n);
    lastTile=tile;
  }
  const phone=narrow.matches;
  const lift=phone ? 25*ease(t) : 0;
  turn.style.transform='translate3d('+((phone?4:6)*t)+'%,'+lift+'%,0) scale('+(1+(phone ? .13 : .04)*t)+')';
  arc.style.transform='translate(-50%,-50%) rotate('+(-36+78*t)+'deg)';
  arc.style.opacity=String(ease(clamp01(t*3))*.92);
}
let lastProgress=-1,lastWidth=0;
function followScroll(progress){
  if(!ready&&!paused)loadPortrait();
  if(lastProgress===progress && lastWidth===innerWidth && stage.classList.contains('turning')===(ready&&!paused))return;
  lastProgress=progress;lastWidth=innerWidth;
  if(ready&&!paused)paintTurn(progress);
  stage.classList.toggle('turning',ready&&!paused);
  const clear=ease(clamp01(progress/.22));
  hero.style.opacity=String(1-clear);
  hero.style.transform=narrow.matches?'translateY('+clear*24+'px)':'scale('+(1+.075*clear)+')';
  decor.style.opacity=String(1-clear);
  if(focused!==(clear===1)){
    focused=clear===1;
    hero.inert=focused;
    window.dispatchEvent(new CustomEvent('portraitfocus',{detail:focused}));
  }
}
// Keep layout reads out of the scroll loop. ResizeObserver also covers
// font loads, menu changes and the two different project demo heights.
let activeSection=-1,metrics=null,lastReveal=-1;
const progressBar=byId('progress');
function measure(){
  const h=innerHeight;
  metrics={h,runway:track.offsetHeight-shot.offsetHeight,aboutTop:about.offsetTop,
    starts:sections.map(s=>s===about?about.offsetTop:s.offsetTop),
    maxScroll:Math.max(1,document.documentElement.scrollHeight-h)};
}
function remeasure(){metrics=null;schedule()}
const sizes=new ResizeObserver(remeasure);
for(const el of new Set([document.body,track,shot,...sections]))sizes.observe(el);
function position(){
  const y=window.scrollY;
  if(!metrics)measure();
  const {runway,h,aboutTop,starts,maxScroll}=metrics;
  const progress=paused||runway<=0?0:clamp01(y/runway);
  const reveal=paused?1:ease(clamp01((h+y-aboutTop)/Math.min(300,h*.36)));
  let active=0;
  starts.forEach((start,i)=>{if(start<y+h*.38)active=i});
  if(active!==activeSection){
    links.forEach((link,i)=>{if(active===i)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')});
    activeSection=active;
  }
  header.classList.toggle('solid',y>40);
  if(reveal!==lastReveal){
    about.style.opacity=String(reveal);
    about.style.transform='translateY('+((1-reveal)*28)+'px)';
    lastReveal=reveal;
  }
  followScroll(progress);
  progressBar.style.transform='scaleX('+y/maxScroll+')';
  queued=false;
}
function schedule(){
  if(!queued){queued=true;requestAnimationFrame(position)}
}
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',remeasure);
motion.addEventListener('change',()=>{setPaused(motion.matches);remeasure()});
position();

// Keep the requested deep link beneath the opening, including on refresh.
(()=>{
  const root=document.documentElement,opening=byId('opening');
  const lights=byId('lights'),c=lights.getContext('2d');
  const sections=[header,document.querySelector('main'),byId('contact')];
  let start,frame,endTimer,cleanTimer,playing=false;
  function align(){
    const destination=byId(location.hash.slice(1))||byId('top');
    const y=destination===byId('top') ? 0 : window.scrollY+destination.getBoundingClientRect().top-75;
    window.scrollTo({top:y,behavior:'instant'});
    position();
  }
  const {sin,cos,PI}=Math;
  const angles=Array.from({length:121},(_,i)=>{
    const a=i*PI/60;
    return [cos(a),sin(a),sin(3*a),cos(3*a),cos(2*a),sin(2*a)];
  });
  let lastDraw=-Infinity;
  function draw(now){
    if(!playing)return;
    const t=(now-start)/1000;
    if(t>4.2)return;
    if(now-lastDraw<15){frame=requestAnimationFrame(draw);return}
    lastDraw=now;
    const ratio=Math.min(1,1440/innerWidth,1000/innerHeight);
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio),scale=Math.min(w,h)*.49;
    if(lights.width!==w||lights.height!==h){lights.width=w;lights.height=h}
    c.clearRect(0,0,w,h);
    c.save();c.translate(w*.5,h*.5);c.globalCompositeOperation='lighter';
    const rush=1+Math.pow(Math.max(0,t-2.4),3)*.7;
    c.rotate(-.2+.07*t);
    for(let j=0;j<54;j++){
      const k=j/54,r=scale*(.88+k*.45)*rush;
      const angle=t*(.46+.135*k)+k*1.1;
      const hue=j<28?'251,99,139':'255,148,78';
      c.beginPath();
      const p=.12*cos(angle+k*3),q=.12*sin(angle+k*3);
      const u=.08*cos(angle),v=.08*sin(angle),tilt=.79+.14*sin(k*4+t);
      for(const [ca,sa,s3,c3,c2,s2] of angles){
        const z=s3*p+c3*q+c2*u+s2*v;
        c.lineTo(ca*r*(1.25+z),sa*r*(tilt+z));
      }
      c.strokeStyle='rgba('+hue+','+(.047+.04*cos(k*6+t*3))+')';c.lineWidth=1.1;c.stroke();
      const z=.12*sin(4*angle+k*3)+.08*cos(angle);
      const x=cos(angle)*r*(1.25+z),y=sin(angle)*r*(.79+z+.14*sin(k*4+t));
      const g=c.createRadialGradient(x,y,0,x,y,12);
      g.addColorStop(0,'rgba('+hue+',.55)');g.addColorStop(1,'rgba('+hue+',0)');
      c.fillStyle=g;c.fillRect(x-12,y-12,24,24);
    }
    for(let i=1;i<460;i++){
      const a=i*2.4+t*.075,r=((i*.41803+t*.053)%1)*scale*2.4*rush;
      const x=cos(a)*r*1.35,y=sin(a)*r;
      c.beginPath();c.moveTo(x,y);c.lineTo(x*(.997-.04*(rush-1)),y*(.997-.04*(rush-1)));
      c.strokeStyle=i%2?'#ffc192':'#d492ff';c.globalAlpha=Math.min(.66,r/scale*.5)*(.6+.4*sin(i+t*2));c.lineWidth=i%4===0?1.6:.75;c.stroke();
    }
    c.restore();frame=requestAnimationFrame(draw);
  }
  const narration=byId('welcome');
  // Attempt the greeting on every visit. If autoplay is blocked, keep the
  // interaction fallback alive even after the opening sequence has left.
  let voiceEvents;
  function startVoice(){
    voiceEvents?.abort();
    const events=voiceEvents=new AbortController();
    const {signal}=events;
    // Native autoplay may have started before this deferred script ran.
    // Only rewind a previous visit restored from the back-forward cache.
    if(narration.ended || (narration.paused && narration.currentTime>0))narration.currentTime=0;
    if(!narration.paused){events.abort();return}
    function speak(){
      if(signal.aborted||document.hidden||!narration.paused||narration.ended)return;
      if(narration.error)narration.load();
      const attempt=narration.play();
      // A rejected autoplay attempt is normal on first visits. A real
      // interaction will call play() synchronously with user activation.
      attempt?.catch(()=>{});
    }
    narration.addEventListener('playing',()=>events.abort(),{signal,once:true});
    for(const event of ['pointerdown','pointerup','touchend','click','keydown']){
      window.addEventListener(event,speak,{signal,passive:true,capture:true});
    }
    // Retry without a click when a background tab opens or media becomes ready.
    narration.addEventListener('canplay',speak,{signal,once:true});
    window.addEventListener('focus',speak,{signal});
    window.addEventListener('pageshow',speak,{signal,once:true});
    document.addEventListener('visibilitychange',speak,{signal});
    speak();
  }
  window.addEventListener('pagehide',()=>{
    voiceEvents?.abort();
    narration.pause();
  });
  function finish(){
    clearTimeout(cleanTimer);opening.hidden=true;opening.className='';
    root.classList.remove('screening');
    sections.forEach(s=>s.inert=false);
    align();
    requestAnimationFrame(align);
    position();window.dispatchEvent(new Event('filmend'));
  }
  function closeFilm(fast=false){
    if(!playing)return;
    playing=false;clearTimeout(endTimer);cancelAnimationFrame(frame);
    align();
    opening.classList.add('exit');
    if(fast)opening.classList.add('quick');
    if(paused){finish();return}
    cleanTimer=setTimeout(finish,fast?440:1000);
  }
  function play(){
    if(!opening.hidden)return;
    playing=true;root.classList.add('screening');
    sections.forEach(s=>s.inert=true);
    opening.hidden=false;
    opening.focus({preventScroll:true});
    start=performance.now();
    startVoice();
    if(!paused)frame=requestAnimationFrame(draw);
    endTimer=setTimeout(()=>closeFilm(),paused?2800:6950);
  }
  window.addEventListener('motionchange',()=>{if(paused)closeFilm(true)});
  // A visitor can move straight to the portfolio with normal scroll or keyboard navigation.
  // The full intro still plays by default and the greeting can finish independently.
  let touchOrigin = null;
  opening.addEventListener('wheel', event => {
    if (!event.ctrlKey && event.deltaY > 4) closeFilm(true);
  }, {passive:true});
  opening.addEventListener('touchstart', event => {
    touchOrigin = event.touches.length === 1 ? event.touches[0].clientY : null;
  }, {passive:true});
  opening.addEventListener('touchmove', event => {
    if (touchOrigin !== null && event.touches.length === 1 && touchOrigin - event.touches[0].clientY > 32) closeFilm(true);
  }, {passive:true});
  opening.addEventListener('keydown', event => {
    if (['Escape','PageDown','ArrowDown',' '].includes(event.key)) closeFilm(true);
  });
  window.addEventListener('hashchange',()=>closeFilm(true));
  window.addEventListener('load',()=>{if(playing)align()},{once:true});
  window.addEventListener('pageshow',e=>{if(e.persisted){if(opening.hidden)play();else startVoice()}});
  play();
})();

// The heading changes visually while its accessible name stays complete.
(()=>{
  const roles=[['Full Stack','Developer',1],['Android App','Developer',.8],['Automation','Engineer',.85],['Web Scraping','Developer',.72],['Generative AI','Developer',.74]];
  const heading=byId('name'),lines=heading.querySelectorAll('span');
  let index=0,n=0,erase=false,timer=0,visible=false;
  function paint(){
    const [first,second,factor]=roles[index];
    heading.style.setProperty('--type-size',factor);
    lines[0].textContent=first.slice(0,n);
    lines[1].textContent=second.slice(0,Math.max(0,n-first.length));
    lines[0].classList.toggle('typing',n<=first.length);
    lines[1].classList.toggle('typing',n>first.length);
  }
  function update(){
    clearTimeout(timer);
    if(paused){
      index=0;n=19;erase=false;paint();
      lines.forEach(s=>s.classList.remove('typing'));return;
    }
    if(focused||!visible||document.hidden||!byId('opening').hidden)return;
    const total=roles[index][0].length+roles[index][1].length;
    n+=erase?-1:1;
    let delay=erase?38:84;
    if(n>=total){n=total;erase=true;delay=2150}
    if(n<=0){index=(index+1)%roles.length;erase=false;n=0;delay=180}
    paint();
    timer=setTimeout(update,delay);
  }
  const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()});
  watch.observe(heading);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('motionchange',update);
  window.addEventListener('filmend',update);
  window.addEventListener('portraitfocus',update);
})();

// A hinged display and keyboard deck with individually raised keys.
for(const studio of document.querySelectorAll('.studio')){
  studio.append(byId('machine').content.cloneNode(true));
  const keyboard=studio.querySelector('.keys');
  for(const row of ['1234567890−=','QWERTYUIOP[]','ASDFGHJKL;↵','⇧ZXCVBNM,./','⌃⌥⌘_⌘◀▲▶']){
    const group=document.createElement('div');
    for(const char of row){
      const key=document.createElement('i');
      if(char==='_')key.style.flex='5';
      else key.textContent=char;
      group.append(key);
    }
    keyboard.append(group);
  }
}
// Only update a visible laptop, at most once per browser frame.
const visibleStudios=new Set();
const studioObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)visibleStudios.add(target);
    else visibleStudios.delete(target);
    target.classList.toggle('resting',!isIntersecting);
  }
});
document.querySelectorAll('.studio').forEach(el=>studioObserver.observe(el));
let tiltFrame=0,mouseX=0,mouseY=0;
window.addEventListener('pointermove',event=>{
  if(paused||event.pointerType==='touch'||!visibleStudios.size)return;
  mouseX=event.clientX;mouseY=event.clientY;
  if(tiltFrame)return;
  tiltFrame=requestAnimationFrame(()=>{
    tiltFrame=0;
    const dx=mouseX/innerWidth-.5,dy=mouseY/innerHeight-.5;
    for(const el of visibleStudios){
      const laptop=el.querySelector('.notebook');
      laptop.style.setProperty('--yaw',(-23+dx*21).toFixed(2)+'deg');
      laptop.style.setProperty('--pitch',(-13-dy*11).toFixed(2)+'deg');
    }
  });
},{passive:true});

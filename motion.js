(()=>{
'use strict';
const {sin,cos,PI,sqrt,min,max,round,pow}=Math,tau=2*PI;
const limit=(x,a,b)=>min(b,max(a,x));
const pointer={x:0,y:0};
let px=0,py=0;
const tags=['React','Java','TypeScript','SQL','Node.js','Python','n8n','Git','Django','Next.js','MCP','Crawl4AI','Android','PostgreSQL','CSS','Codex','Linux'];
let yaw=.3,pitch=.2,drag=null,spin=.12;
const stars=Array.from({length:1230},(_,i)=>{
  const y=1-2*(i+.5)/1230,q=sqrt(1-y*y);
  return [q*cos(i*2.4),y,q*sin(i*2.4)];
});
function sphere(c,w,h,t){
  const r=min(w,h)*.39;
  c.save();c.translate(w/2,h/2);
  const a=yaw+px*.1,b=pitch+py*.1;
  const globe=(x,y,z)=>{
    const u=x*cos(a)+z*sin(a),v=z*cos(a)-x*sin(a);
    return [u*r,(y*cos(b)-v*sin(b))*r,v*cos(b)+y*sin(b)];
  };
  // Batch dots at similar depths instead of parsing 1,230 colors per frame.
  const layers=Array.from({length:12},()=>new Path2D());
  for(const p of stars){
    const [x,v,z]=globe(...p);
    const radius=.95+z*.38;
    const path=layers[limit(Math.floor((1+z)*6),0,11)];
    path.moveTo(x+radius,v);path.arc(x,v,radius,0,tau);
  }
  layers.forEach((path,i)=>{
    c.fillStyle='rgba(254,153,125,'+(.08+.4*i/11)+')';c.fill(path);
  });
  for(let i=0;i<3;i++){
    c.beginPath();c.ellipse(0,0,r*1.16,r*(.35+.13*sin(t*.41+i)),i*PI/3+a*.14,0,tau);
    c.strokeStyle=['#ff9a6a80','#ca87ff88','#ff6b9677'][i];c.stroke();
  }
  const items=tags.map((name,i)=>{
    const y=1-(i+.5)*2/tags.length,q=sqrt(1-y*y);
    return [...globe(q*cos(i*2.4),y,q*sin(i*2.4)),name];
  }).sort((u,v)=>u[2]-v[2]);
  for(const [x,y,z,name] of items){
    const depth=(z+1)/2,s=limit(w/420,.77,1.2)*(.73+depth*.47);
    c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=.19+depth*.81;
    c.font='750 15px Manrope, sans-serif';c.textAlign='center';c.textBaseline='middle';
    const len=c.measureText(name).width+24;
    c.beginPath();c.roundRect(-len/2,-16,len,32,16);c.fillStyle='#21131ff5';c.fill();
    c.strokeStyle=z>.4?'#fa985fdd':'#be709985';c.stroke();
    c.fillStyle='#fff';c.fillText(name,0,0);c.restore();
  }
  c.restore();
}

const scenes=[...document.querySelectorAll('canvas[data-scene]')].map((canvas,id)=>({
  id,canvas,c:canvas.getContext('2d'),kind:canvas.dataset.scene,
  visible:false,decor:!!canvas.closest('.decor')
}));
const rendererURL=new URL('renderer.js?v=fast-1',document.currentScript.src);
let worker=null,paintLocal=null,busy=false,redraw=false;
async function fallback(){
  worker?.terminate();worker=null;
  paintLocal=(await import(rendererURL)).paintScene;
  busy=false;drawAll();
}
function setupRenderer(){
  if(!window.Worker||!window.OffscreenCanvas||!OffscreenCanvas.prototype.transferToImageBitmap)return fallback();
  try{
    worker=new Worker(rendererURL,{type:'module'});
    worker.onerror=fallback;
    worker.onmessage=({data})=>{
      for(const {id,kind,bitmap} of data){
        const s=scenes[id];
        if(canDraw(s)&&s.kind===kind&&s.canvas.width===bitmap.width&&s.canvas.height===bitmap.height){
          s.c.clearRect(0,0,bitmap.width,bitmap.height);
          s.c.drawImage(bitmap,0,0);
        }
        bitmap.close();
      }
      busy=false;
      if(redraw)drawAll();
    };
  }catch{fallback()}
}
const globeCanvas=document.querySelector('[data-scene="sphere"]');
globeCanvas.onpointerdown=e=>{
  drag={x:e.clientX,y:e.clientY};globeCanvas.setPointerCapture(e.pointerId);
};
globeCanvas.onpointermove=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x;spin=limit(dx*.06,-1,1);
  yaw+=dx*.011;pitch=limit(pitch+(e.clientY-drag.y)*.012,-1.4,1.4);
  drag={x:e.clientX,y:e.clientY};if(paused)drawAll();
};
globeCanvas.onlostpointercapture=()=>drag=null;
let time=0,previous=0,frame=0;
let hideDecor=false;
window.addEventListener('portraitfocus',e=>{hideDecor=e.detail;if(!hideDecor)wake()});
const canDraw=scene=>scene.visible&&(!scene.decor||!hideDecor);

// Keep at most one batch in flight. If an interaction or resize arrives
// during a render, submit only the most recent state after it finishes.
function drawAll(){
  redraw=false;
  if(document.hidden)return;
  const jobs=[];
  for(const s of scenes){
    if(!canDraw(s)||!s.w||!s.h||!s.c)continue;
    const {w,h,ratio,id,kind,c,canvas}=s;
    if(kind==='sphere'){
      c.setTransform(ratio,0,0,ratio,0,0);
      c.clearRect(0,0,w,h);sphere(c,w,h,time);
      continue;
    }
    if(busy){redraw=true;continue}
    const job={id,kind,w,h,ratio,x:px,y:py,t:time,width:canvas.width,height:canvas.height};
    if(worker)jobs.push(job);
    else if(paintLocal)paintLocal(job,c);
  }
  if(jobs.length){busy=true;worker.postMessage(jobs)}
}
setupRenderer();
function animate(now){
  frame=0;
  if(document.hidden||paused||document.documentElement.classList.contains("screening")||!scenes.some(canDraw))return;
  if(now-previous>=32){
    const dt=min(.06,(now-previous)/1000);
    previous=now;time+=dt;
    px+=(pointer.x-px)*.105;py+=(pointer.y-py)*.105;
    if(!drag){yaw+=spin*dt;spin+=(.145-spin)*.049}
    drawAll();
  }
  frame=requestAnimationFrame(animate);
}
function wake(){if(!frame&&!paused)frame=requestAnimationFrame(animate)}

let refresh=0;
function invalidate(){
  if(!refresh)refresh=requestAnimationFrame(()=>{
    refresh=0;drawAll();wake();
  });
}
const visibility=new IntersectionObserver(entries=>{
  for(const entry of entries){
    scenes.find(s=>s.canvas===entry.target).visible=entry.isIntersecting;
  }
  invalidate();
});
const size=new ResizeObserver(entries=>{
  for(const entry of entries){
    const s=scenes.find(s=>s.canvas===entry.target);
    const {width:w,height:h}=entry.contentRect;
    if(!w||!h){s.w=s.h=0;continue}
    const ratio=s.kind==='flow'?1:min(1.5,devicePixelRatio||1,420/h);
    Object.assign(s,{w,h,ratio});
    if(s.canvas.width!==round(w*ratio))s.canvas.width=round(w*ratio);
    if(s.canvas.height!==round(h*ratio))s.canvas.height=round(h*ratio);
  }
  invalidate();
});
for(const s of scenes){
  visibility.observe(s.canvas);size.observe(s.canvas);
  if(!s.canvas.closest('.showcase'))continue;
  s.canvas.addEventListener('scenechange',()=>{
    s.kind=s.canvas.dataset.scene;
    s.c.clearRect(0,0,s.canvas.width,s.canvas.height);
    invalidate();
    if(!paused)s.canvas.animate([{transform:'translateY(8px) scale(.91)',opacity:.45},{transform:'none',opacity:1}],{duration:320,easing:'ease-out'});
  });
}
document.addEventListener('visibilitychange',invalidate);
window.addEventListener('motionchange',wake);
window.addEventListener('filmend',invalidate);
window.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||paused)return;
  pointer.x=2*e.clientX/innerWidth-1;pointer.y=2*e.clientY/innerHeight-1;
},{passive:true});
const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const el=entry.target;reveal.unobserve(el);el.classList.add('in');
    const n=el.querySelector('.numbers b');
    if(n&&!paused){
      const target=Number(n.textContent.replaceAll(',','')),start=performance.now();
      el.setAttribute('aria-label',n.textContent+' '+el.querySelector('span').textContent);
      const count=now=>{
        const t=paused?1:limit((now-start)/950,0,1);
        n.textContent=round(target*(1-pow(1-t,3))).toLocaleString('en-US');
        if(t<1)requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
    }
  }
},{rootMargin:'0px 0px -4% 0px'});
document.querySelectorAll('.about>div:first-child,.numbers a,.section>h2,article,.entry,.skills-grid,.degree,footer .wrap').forEach(el=>{
  el.classList.add('reveal');reveal.observe(el);
});
document.querySelectorAll('.demo').forEach(el=>{
  function pulse(){
    if(paused)return;
    const target=el.querySelector('.result:not([hidden] *),.total b')||el.querySelector('.total b');
    if(target)target.animate([{transform:'translateY(5px)',opacity:.6},{transform:'translateY(0)',opacity:1}],{duration:300});
  }
  el.addEventListener('change',pulse);
  el.addEventListener('click',e=>{if(e.target.closest('button'))pulse()});
});
})();

// Multiline code follows pointer travel without intercepting page controls.
(()=>{
  const blocks=[
    ['def greet(name):','    msg = "Hello " + name','    return msg','greet("Tharun")'],
    ['const menu = [','  "Latte",','  "Cold brew"','];'],
    ['SELECT city, fare','FROM trips','WHERE seats > 0','ORDER BY fare;'],
    ['async def run():','    data = await crawl()','    return data'],
    ['function App() {','  return <Menu />;','}'],
    ['class Route {','  String city;','  int fare;','}'],
    ['for page in pages:','    rows = parse(page)','    save(rows)'],
    ['const pin = {','  lat: 13.08,','  lng: 80.27','};'],
    ['def predict(x):','    y = model(x)','    return y.argmax()'],
    ['async function ask() {','  const a = await ai();','  return a.text;','}'],
    ['git add src/','git commit -m "UI"','git push origin main'],
    ['val order = Order(','    table = 4,','    items = cart',')']
  ];
  const token=/(\b(?:def|const|function|return|class|int|String|for|in|async|await|val|SELECT|FROM|WHERE|ORDER BY|git)\b|"[^"]*"|\b\d+(?:\.\d+)?\b|[a-zA-Z_]+(?=\())/g;
  const live=new Set();
  let lead=null,previous=-1,point=null,frame=0,idle=0;
  const bound=(v,low,high)=>Math.max(low,Math.min(high,v));
  // A shared viewport clip keeps even the ends of released lines and rings
  // out of protected regions. Merge intervals so overlapping controls never
  // cancel one another out (for example a select inside its label).
  const layer=document.createElement('div');
  layer.className='cursor-fx';
  layer.setAttribute('aria-hidden','true');
  document.body.append(layer);
  const controls='a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[contenteditable="true"],.orb canvas';
  const protectedElements=[...document.querySelectorAll(controls)];
  const portrait=document.getElementById('turn');
  const footer=document.querySelector('footer');
  const waves=new Set();
  let zones=[],dirty=true,lastWave=null,refreshUntil=0,maskFrame=0,lastClip='';
  function protect(left,top,right,bottom,pad=9){
    const l=Math.max(0,Math.floor(left-pad)),r=Math.min(innerWidth,Math.ceil(right+pad));
    const t=Math.max(0,Math.floor(top-pad)),b=Math.min(innerHeight,Math.ceil(bottom+pad));
    if(l<r&&t<b)zones.push({l,r,t,b});
  }
  function clipPath(){
    const ys=[...new Set([0,innerHeight,...zones.flatMap(z=>[z.t,z.b])])].sort((a,b)=>a-b);
    let path='';
    for(let i=1;i<ys.length;i++){
      const top=ys[i-1],bottom=ys[i];
      let edge=0;
      const band=zones.filter(z=>z.t<bottom&&z.b>top).sort((a,b)=>a.l-b.l);
      for(const {l,r} of band){
        if(l>edge)path+='M'+edge+' '+top+'H'+l+'V'+bottom+'H'+edge+'Z';
        edge=Math.max(edge,r);
      }
      if(edge<innerWidth)path+='M'+edge+' '+top+'H'+innerWidth+'V'+bottom+'H'+edge+'Z';
    }
    return path?'path("'+path+'")':'inset(100%)';
  }
  function syncMask(){
    dirty=false;
    zones=[];
    const face=portrait.getBoundingClientRect();
    if(face.bottom>0&&face.top<innerHeight){
      if(stage.classList.contains('turning')){
        protect(face.left+.145*face.width,face.top,face.left+.855*face.width,face.top+.76*face.height,13);
      }else{
        const r=shot.getBoundingClientRect();
        protect(r.left,r.top,r.right,r.bottom,0);
      }
    }
    const foot=footer.getBoundingClientRect();
    if(innerWidth>760&&foot.top<innerHeight){
      protect(foot.left+foot.width*.41,foot.top,foot.left+foot.width*.93,foot.bottom);
    }
    for(const el of protectedElements){
      if(el.closest('[inert]'))continue;
      const r=el.getBoundingClientRect();
      if(r.width&&r.height&&r.top<innerHeight&&r.bottom>0)protect(r.left,r.top,r.right,r.bottom);
    }
    const clip=clipPath();
    if(clip!==lastClip){layer.style.clipPath=clip;lastClip=clip}
  }
  function intersects(x,y,w=0,h=0){
    return zones.some(z=>x+w>=z.l&&x<=z.r&&y+h>=z.t&&y<=z.b);
  }
  function ripple(x,y,now){
    const dx=x-(lastWave?.x??x),dy=y-(lastWave?.y??y);
    const distance=Math.hypot(dx,dy);
    if(lastWave&&(now-lastWave.time<72||distance<19))return;
    if(waves.size>=7){
      const first=waves.values().next().value;first.remove();waves.delete(first);
    }
    lastWave={x,y,time:now};
    const drop=document.createElement('div');
    drop.className='glass-wake';
    const angle=distance?Math.atan2(dy,dx):0;
    const size=bound(25+distance*.19,25,44);
    drop.style.cssText='left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+size+'px;rotate:'+angle+'rad';
    const bead=document.createElement('i');
    drop.append(bead);layer.append(drop);waves.add(drop);
    const rise=18+Math.random()*21;
    bead.style.rotate=(-angle)+'rad';
    const offset=(Math.random()-.5)*32;
    const float=bead.animate([
      {opacity:0,transform:'translate(0,0) scale(.45)'},
      {opacity:.95,transform:'translate(0,0) scale(1)',offset:.15},
      {opacity:.62,transform:'translate('+offset*.45+'px,'+(-rise*.45)+'px) scale(.72)',offset:.55},
      {opacity:0,transform:'translate('+offset+'px,'+(-rise)+'px) scale(.18)'}
    ],{duration:850,fill:'both',easing:'ease-out'});
    float.onfinish=()=>{drop.remove();waves.delete(drop)};
  }
  function fragment(x,y,now){
    previous=(previous+1+Math.floor(Math.random()*(blocks.length-1)))%blocks.length;
    const block=blocks[previous],size=innerWidth<520?11:13;
    const width=Math.ceil(Math.max(...block.map(s=>s.length))*size*.62)+14;
    const height=block.length*size*1.38;
    const el=document.createElement('span');
    el.className='code-flight';
    el.setAttribute('aria-hidden','true');
    const rows=[];
    const lean=Math.random()*2-1;
    for(const line of block){
      const row=document.createElement('span');
      for(const [i,text] of line.split(token).entries()){
        if(i%2===0){row.append(text);continue}
        const word=document.createElement(/^["0-9]/.test(text)?'i':line.includes(text+'(')?'em':'b');
        word.textContent=text;
        row.append(word);
      }
      const i=rows.length;
      const x0=4+Math.sin(i*1.65+lean*2)*5;
      const tilt=lean*3+Math.sin(i*1.4)*2;
      const pose=(x,y,rotation,scale)=>'translate3d('+x+'px,'+y+'px,0) rotate('+rotation+'deg) scale('+scale+')';
      const origin=pose(x0,0,tilt,1);
      row.style.transform=origin;
      el.append(row);
      rows.push({row,origin,pose,x0,tilt});
    }
    el.style.fontSize=size+'px';
    layer.append(el);
    return {el,rows,width,height,startX:x,startY:y,born:now,side:x+width+32<innerWidth?1:-1};
  }
  function release(){
    if(!lead)return;
    const {el,rows,left,top,width,height,dx,dy,side}=lead;
    lead=null;
    if(live.size>=3){
      const oldest=live.values().next().value;
      oldest.remove();live.delete(oldest);
    }
    live.add(el);
    // Separate curved paths, biased against the pointer's recent travel.
    const up=top>110?-1:1;
    const direction=left<90?1:left+width>innerWidth-90?-1:dx===0?side:-Math.sign(dx);
    const speed=Math.min(1,Math.hypot(dx,dy)/180);
    let pending=rows.length;
    rows.forEach(({row,origin,pose,x0,tilt},i)=>{
      const fan=i-(rows.length-1)/2;
      const bend=(i%2?1:-1)*(22+Math.random()*32);
      const drift=direction*(24+speed*44+Math.random()*25)+fan*28;
      const rise=up*(74+speed*30+Math.random()*30)-fan*25;
      const spin=(i%2?1:-1)*(9+Math.random()*14);
      const path=(t,scale)=>{
        const curve=Math.sin(Math.PI*t);
        const x=bound(x0+drift*t+bend*curve,-left+6,innerWidth-left-width+6);
        const y=bound(rise*t*t+up*(18+6*i)*curve,-top+8,innerHeight-height-top-8);
        return pose(x,y,tilt+spin*t+curve*fan*3,scale);
      };
      const anim=row.animate([
        {opacity:1,transform:origin},
        {opacity:.91,transform:path(.18,1.02),offset:.18},
        {opacity:.72,transform:path(.44,.98),offset:.44},
        {opacity:.39,transform:path(.72,.87),offset:.72},
        {opacity:0,transform:path(1,.65)}
      ],{delay:18*i,duration:620+Math.random()*270,easing:'ease-out',fill:'both'});
      anim.onfinish=()=>{if(--pending===0){el.remove();live.delete(el)}};
    });
  }
  function paint(now){
    frame=0;
    const {x,y}=point;
    if(dirty)syncMask();
    if(intersects(x,y)){clear();dirty=false;return}
    ripple(x,y,now);
    if(lead){
      const distance=Math.hypot(x-lead.startX,y-lead.startY);
      if(distance>=105&&now-lead.born>=140)release();
    }
    if(!lead)lead=fragment(x,y,now);
    const f=lead;
    f.dx=x-f.startX;f.dy=y-f.startY;
    // Prefer a full block on the free side of the pointer.
    const right=x+22,left=x-f.width-22,above=y-f.height-17,below=y+15;
    const sides=f.side>0?[right,left]:[left,right];
    const choices=[[sides[0],below],[sides[1],below],[sides[0],above],[sides[1],above],
      [x-f.width/2,above],[x-f.width/2,below]];
    const fit=choices.find(([l,t])=>l>=8&&t>=8&&l+f.width<=innerWidth-8&&t+f.height<=innerHeight-8&&
      !intersects(l-8,t-9,f.width+16,f.height+18));
    if(!fit){
      clearTimeout(idle);f.el.remove();lead=null;
      return;
    }
    [f.left,f.top]=fit;
    f.side=f.left>x?1:-1;
    f.el.style.transform='translate3d('+f.left+'px,'+f.top+'px,0)';
    clearTimeout(idle);
    idle=setTimeout(release,150);
  }
  function clear(){
    clearTimeout(idle);cancelAnimationFrame(frame);frame=0;point=null;
    if(lead)lead.el.remove();
    lead=null;
    for(const el of live)el.remove();
    live.clear();
    for(const drop of waves)drop.remove();
    waves.clear();lastWave=null;
    dirty=true;
  }
  function geometryChange(){
    if(point||layer.childElementCount)clear();
    dirty=true;
    // CSS reveals can move a control after the scroll event.
    refreshUntil=performance.now()+1100;
  }
  let lastMask=0;
  function trackMotion(now){
    maskFrame=0;
    if(!layer.childElementCount){dirty=true;return}
    if(now-lastMask>32||now>=refreshUntil){syncMask();lastMask=now}
    if(now<refreshUntil)maskFrame=requestAnimationFrame(trackMotion);
  }
  function follow(e){
    if(paused||document.hidden||e.pointerType==='touch'||!e.isPrimary)return;
    if(e.buttons||e.target.closest?.(controls)||document.documentElement.classList.contains('screening')){
      if(point||layer.childElementCount)clear();
      return;
    }
    const x=e.clientX,y=e.clientY;
    if(point&&point.x===x&&point.y===y)return;
    point={x,y};
    if(!frame)frame=requestAnimationFrame(paint);
    if(!maskFrame&&performance.now()<refreshUntil)maskFrame=requestAnimationFrame(trackMotion);
  }
  window.addEventListener('pointermove',follow,{passive:true,capture:true});
  document.documentElement.addEventListener('pointerleave',clear);
  for(const event of ['scroll','resize','blur','motionchange','pagehide','pointercancel','pointerdown','filmend','change','click']){
    window.addEventListener(event,geometryChange,{passive:true,capture:true});
  }
  document.addEventListener('focusin',geometryChange);
  document.addEventListener('transitionrun',e=>{
    if(e.propertyName==='transform'&&e.target.matches('.reveal'))geometryChange();
  });
  document.addEventListener('visibilitychange',clear);
})();

/* Standalone 3D meshes. Orthographic projection, depth testing and studio reflection
   maps keep these small illustrations independent of external libraries or WebGL. */
const {sin,cos,PI,sqrt,abs,min,max,round,pow}=Math, tau=2*PI;
const unit=([x,y,z])=>{const n=Math.hypot(x,y,z)||1;return [x/n,y/n,z/n]};
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const limit=(x,a,b)=>min(b,max(a,x));

let px=0,py=0;
const palettes=[
 [[20,5,38],[127,44,176],[255,118,129],[152,159,255]],
 [[35,4,14],[217,52,32],[255,187,84],[255,134,182]],
 [[56,32,38],[248,201,142],[255,210,160],[255,223,211]],
 [[21,3,6],[98,34,13],[200,89,36],[198,98,61]],
 [[19,13,34],[139,128,179],[255,140,102],[147,183,255]],
 [[47,39,62],[242,236,243],[245,186,156],[164,167,255]],
 [[5,5,14],[22,14,36],[255,81,39],[140,148,246]]
];
const maps=new Map();
function material(id){
  if(maps.has(id))return maps.get(id);
  const [shadow,base,hot,cold]=palettes[id];
  const buf=new Uint8ClampedArray(256*256*4);
  const metal=id===0||id===1||id===4;
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const x=i/127.5-1,y=j/127.5-1,z=sqrt(max(0,1-x*x-y*y));
    const r=2*z*x,s=2*z*y;
    const rim=pow(1-z,2.1),light=pow(max(0,.52+.47*y-.21*x),1.4);
    const strip=pow(max(0,1-abs(s-.39*r-.43)),12);
    const gloss=pow(max(0,.86*z-.39*x+.328*y),80);
    const warm=pow(max(0,x*.9-y*.33),3)+rim*.35;
    const cool=pow(max(0,-x*.93-y*.32),4)+rim*.4;
    const warmKey=warm*1.5+pow(max(0,.85*r+.14-s*.28),6)*.65;
    const coolKey=cool*1.6+pow(max(0,-.8*r+.12-.35*s),7);
    const stripe=metal?.48*pow(max(0,1-abs(s+r*.26+.55)),5):0;
    for(let k=0;k<3;k++){
      const diffuse=(base[k]-shadow[k])*light*(metal?.78:1);
      const key=strip*(metal?175:30)+gloss*(metal?245:95);
      const reflection=hot[k]*warmKey+cold[k]*coolKey;
      buf[(j*256+i)*4+k]=shadow[k]+diffuse+key+reflection*(metal?1:.41)+base[k]*stripe;
    }
    buf[(j*256+i)*4+3]=255;
  }
  const map=new Uint32Array(buf.buffer);maps.set(id,map);return map;
}
function mesh(){
  const points=[],faces=[];
  function surface(u,v,fn,mat){
    const start=points.length;
    const at=(a,b)=>fn(a*tau,b);
    for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
      const a=i/u,b=j/v,p=at(a,b);
      const du=sub(at(a+.0001,b),at(a-.0001,b));
      const dv=sub(at(a,min(1,b+.0001)),at(a,max(0,b-.0001)));
      points.push([...p,...unit(cross(du,dv))]);
      if(i&&j){
        const c=start+i*(v+1)+j;
        faces.push([c-v-2,c-1,c,mat],[c-v-2,c,c-v-1,mat]);
      }
    }
  }
  function ring(path,radius,mat,steps=60,sides=14){
    surface(steps,sides,(u,v)=>{
      const p=path(u), tangent=unit(sub(path(u+.001),path(u-.001)));
      const n=unit(cross(tangent,[0,0,1])),b=cross(tangent,n);
      return p.map((x,i)=>x+radius*(cos(v*tau)*n[i]+sin(v*tau)*b[i]));
    },mat);
  }
  function ball(x,y,z,a,b,c,mat,n=24){
    surface(n,n/2,(u,t)=>{const v=(t-.5)*(PI-.001);return [x+a*cos(u)*cos(v),y+b*sin(v),z+c*sin(u)*cos(v)]},mat);
  }
  function polygon(vertices,mat){
    const normal=unit(cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])));
    const start=points.length;
    for(const p of vertices)points.push([...p,...normal]);
    for(let i=2;i<vertices.length;i++)faces.push([start,start+i-1,start+i,mat]);
  }
  function lathe(profile,mat){
    for(let i=1;i<profile.length;i++){
      const [ra,ya]=profile[i-1],[rb,yb]=profile[i];
      surface(52,1,(u,t)=>{let r=ra+t*(rb-ra);return [r*cos(u),ya+(yb-ya)*t,r*sin(u)]},mat);
    }
  }
  return {points,faces,surface,ring,ball,polygon,lathe};
}
function model(kind){
  const m=mesh(),{ring,lathe,ball,polygon,surface}=m;
  if(kind==='knot'){
    ring(u=>[(.55+.19*cos(3*u))*cos(2*u),(.55+.19*cos(3*u))*sin(2*u),.26*sin(3*u)],.139,0,140,18);
  }else if(kind==='prism'){
    ring(u=>[.62*cos(u)+.124*cos(2*u),.62*sin(u)-.124*sin(2*u),.16*sin(3*u)],.155,1,88,20);
  }else if(kind==='coffee'){
    lathe([[.01,-.57],[.55,-.57],[.96,-.49],[1,-.45],[.99,-.42],[.94,-.41],[.57,-.48],[.01,-.49]],2);
    lathe([[.29,-.49],[.32,-.39],[.46,-.32],[.57,-.19],[.625,-.02],[.651,.26],[.65,.32],[.626,.345],[.593,.322],[.58,.235]],5);
    ring(u=>[.674+.263*cos(u),-.017+.189*sin(u),0],.063,5,44,12);
    ball(0,.248,0,.596,.026,.596,3,32);
    for(let i=0;i<5;i++){
      const k=i;
      surface(28,3,(u,t)=>{
        const r=(.135+k*.059)*(.76+t*.24);
        return [r*sin(u),.279,.095*k-.18+.11*cos(u)-.082*cos(2*u)+t*.032];
      },2);
    }
    ball(0,.283,.015,.018,.004,.36,2,14);
  }else if(['bus','train','table'].includes(kind)){
    // All coordinates are in the same world as the coffee and aircraft meshes.
    function box(x,y,z,w,h,d,mat){
      for(let a=0;a<3;a++)for(let sign of [-1,1]){
        const side=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([p,q])=>{
          const v=[];v[a]=sign;v[(a+1)%3]=p;v[(a+2)%3]=q;
          return [x+w*v[0]/2,y+h*v[1]/2,z+d*v[2]/2];
        });
        polygon(side,mat);
      }
    }
    function disc(x,y,z,r,h,mat){
      surface(38,1,(u,v)=>[x+r*cos(u),y+(v-.5)*h,z+r*sin(u)],mat);
      for(const sign of [-1,1])surface(38,1,(u,v)=>[x+r*cos(u)*(v+.001),y+sign*h/2,z+r*sin(u)*(v+.001)],mat);
    }
    if(kind==='table'){
      disc(0,.27,0,.81,.11,2);
      disc(0,.21,0,.76,.045,1);
      disc(0,-.18,0,.095,.75,4);
      disc(0,-.56,0,.45,.06,6);
      for(let side of [-1,1]){
        const x=side*.99;
        box(x,-.05,0,.49,.095,.56,1);
        box(side*1.2,.19,0,.087,.5,.56,1);
        for(const z of [-.21,.21])for(const dx of [-.17,.17])box(x+dx,-.33,z,.052,.5,.052,4);
        disc(side*.48,.335,0,.197,.022,5);disc(side*.48,.349,0,.146,.01,2);
        for(const z of [-.26,.26])box(.48*side,.341,z,.31,.014,.026,4);
        disc(side*.32,.415,-.39,.07,.16,4);
      }
      disc(0,.465,0,.1,.28,1);
      for(let i=-1;i<=1;i++){
        const x=i*.097;
        box(x,.64,.03*i,.016,.18,.016,4);
        ball(x,.747,i*.03,.073,.085,.07,i===0?2:1,14);
      }
    }else{
      const train=kind==='train';
      if(!train){
        box(0,-.025,0,2.28,.83,.71,1);
        box(0,.412,0,2.29,.064,.73,5);
        box(-.25,.47,0,1.08,.072,.45,4);
        box(0,-.416,0,2.29,.077,.73,6);
        box(1.149,.145,0,.023,.43,.656,6);
        box(1.167,-.24,0,.021,.072,.32,6);
        for(let j=0;j<4;j++)box(1.18,-.21-j*.028,0,.012,.012,.26,4);
        for(const side of [-1,1]){
          box(0,-.12,.358*side,2.27,.089,.015,2);
          for(let i=0;i<6;i++){
            box(-.94+i*.312,.146,.36*side,.276,.39,.015,6);
            box(-.94+i*.312,.22,.371*side,.272,.015,.009,4);
          }
          box(.921,-.01,.365*side,.293,.73,.02,6);
          box(.92,-.008,.382*side,.013,.72,.011,4);
          box(1.155,-.249,side*.256,.039,.106,.13,2);
          box(1.145,.267,side*.41,.075,.16,.055,4);
          box(1.09,.32,side*.388,.13,.022,.089,6);
        }
      }else{
        box(-.21,0,0,1.96,.731,.67,5);
        box(-.21,.38,0,1.96,.06,.65,4);
        box(-.09,-.38,0,2.19,.114,.61,6);
        for(const side of [-1,1]){
          polygon([[.764,.363,.334*side],[1.28,-.164,.334*side],[1.28,-.365,.334*side],[.764,-.365,.334*side]],5);
          polygon([[.786,.267,.342*side],[1.055,-.01,.342*side],[.615,-.01,.342*side],[.615,.267,.342*side]],6);
          box(.04,-.17,.34*side,2.46,.099,.014,1);
          box(.04,-.256,.34*side,2.46,.034,.014,0);
          for(let j=0;j<6;j++)box(-1.016+j*.266,.127,.34*side,.218,.244,.015,6);
          box(1.292,-.224,.218*side,.028,.055,.13,2);
        }
        for(const [a,b,mat] of [[0,.155,5],[.155,.77,6],[.77,1,5]]){
          polygon([[a,-1],[a,1],[b,1],[b,-1]].map(([t,z])=>[.768+.514*t,.367-.528*t,.335*z]),mat);
        }
        box(1.272,-.26,0,.022,.202,.67,5);
        for(let k=0;k<2;k++)for(let i=0;i<2;i++){
          const x=-.61+k*.4;
          polygon([[x,.42,.01],[x+.15,.6,.01],[x+.18,.6,.01],[x+.03,.42,.01]].map(([q,y,z])=>[q,y,z+i*.02]),4);
        }
        box(-.25,.602,0,.6,.027,.17,4);
        for(const side of [-1,1])box(0,-.557,.245*side,3,.035,.052,4);
        for(let i=-5;i<=5;i++)box(i*.27,-.61,0,.106,.05,.86,6);
      }
      for(const side of [-1,1])for(const x of (train?[-.91,-.64,.59,.86]:[-.75,.68])){
        const r=train?.119:.206,y=train?-.428:-.37;
        ball(x,y,.314*side,r,r,.099,6,18);
        ball(x,y,.393*side,r*.56,r*.56,.039,4,14);
        ball(x,y,.426*side,r*.2,r*.2,.012,2,8);
      }
    }
  }else if(kind==='jet'){
    ball(0,0,0,1.19,.137,.132,5,40);
    ball(.941,.071,0,.132,.03,.088,6,18);
    for(const side of [-1,1]){
      const z=side;
      const wing=[[.32,0,.065],[-.42,.09,1.06],[-.56,.09,1.07],[-.29,-.026,.055]];
      const tail=[[-.72,.04,.04],[-1.04,.08,.42],[-1.15,.08,.42],[-1.025,.04,.036]];
      for(const shape of [wing,tail]){
        const top=shape.map(([x,y,d])=>[x,y,d*z]),bot=top.map(([x,y,d])=>[x,y-.038,d]);
        polygon(top,5);polygon(bot,4);
        for(let j=0;j<4;j++){const k=(j+1)%4;polygon([top[j],top[k],bot[k],bot[j]],4)}
      }
      polygon([[-.42,.09,1.06*z],[-.56,.09,1.07*z],[-.58,.215,1.11*z]],1);
      ball(.04,-.048,.44*z,.225,.09,.091,1,22);
      ball(.232,-.048,.44*z,.032,.067,.066,6,16);
      for(let i=0;i<13;i++){
        const x=.75-i*.115;
        ball(x,.044,z*(.124*sqrt(1-(x/1.19)**2)),.022,.025,.012,6,8);
      }
    }
    for(const side of [-1,1])polygon([[-.62,.092,.03*side],[-1.018,.505,0],[-1.15,.505,0],[-1.048,.018,.033*side]],1);
  }else if(kind==='freight'){
    for(let i=0;i<8;i++){
      const c=[(i&1)?.36:-.36,(i&2)?.36:-.36,(i&4)?.36:-.36];
      for(let a=0;a<3;a++)for(let side of [-1,1]){
        const p=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([b,d])=>{
          let q=c.slice();q[a]+=.31*side;q[(a+1)%3]+=.31*b;q[(a+2)%3]+=.31*d;return q;
        });
        polygon(p,i===7?1:a===1?2:a===0?0:4);
      }
    }
  }
  m.transformed=m.points.map(()=>new Float32Array(6));
  return m;
}
function render(m,ctx,scale,ax,ay,az,offset=0){
  const w=ctx.canvas.width,h=ctx.canvas.height;
  if(!m.pix||m.pix.width!==w||m.pix.height!==h){
    m.pix=ctx.createImageData(w,h);m.pixels=new Uint32Array(m.pix.data.buffer);m.depth=new Float32Array(w*h);
  }
  const {pixels,depth,transformed:out}=m;
  pixels.fill(0);depth.fill(-Infinity);
  const ca=cos(ax),sa=sin(ax),cb=cos(ay),sb=sin(ay),cc=cos(az),sc=sin(az);
  for(let i=0;i<m.points.length;i++){
    const p=m.points[i],q=out[i];
    for(let j=0;j<6;j+=3){
      const x=cb*p[j]+sb*p[j+2],tmp=cb*p[j+2]-sb*p[j],y=ca*p[j+1]-sa*tmp;
      q[j]=x*cc-y*sc;q[j+1]=y*cc+x*sc;q[j+2]=sa*p[j+1]+ca*tmp;
    }
    q[0]=w/2+q[0]*scale;q[1]=h/2+offset-q[1]*scale;
  }
  for(const [i,j,k,id] of m.faces){
    const a=out[i],b=out[j],c=out[k];
    const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1];
    const denom=bx*cy-by*cx;
    if(abs(denom)<.001)continue;
    const x0=max(0,Math.ceil(min(a[0],b[0],c[0]))),x1=min(w-1,max(a[0],b[0],c[0]));
    const y0=max(0,Math.ceil(min(a[1],b[1],c[1]))),y1=min(h-1,max(a[1],b[1],c[1]));
    if(x0>x1||y0>y1)continue;
    const mat=material(id),inv=1/denom;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((x-a[0])*cy-(y-a[1])*cx)*inv,v=((y-a[1])*bx-(x-a[0])*by)*inv;
      if(u<0||v<0||u+v>1)continue;
      const t=1-u-v,z=a[2]*t+b[2]*u+c[2]*v,n=y*w+x;
      if(z<=depth[n])continue;
      const nx=a[3]*t+b[3]*u+c[3]*v,ny=a[4]*t+b[4]*u+c[4]*v,nz=a[5]*t+b[5]*u+c[5]*v;
      const s=(nz<0?-127:127)/sqrt(nx*nx+ny*ny+nz*nz+.00001);
      depth[n]=z;pixels[n]=mat[round(127.5+nx*s)+256*round(127.5+ny*s)];
    }
  }
  ctx.putImageData(m.pix,0,0);
}
function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function flow(c,w,h,t){
  for(const side of [0,1]){
    const grad=c.createLinearGradient(side?w:0,0,side?w*.63:w*.37,0);
    grad.addColorStop(0,side?'#ff975f75':'#efb4ff75');grad.addColorStop(1,'#ff81c600');
    c.strokeStyle=grad;c.lineWidth=.8;
    for(let j=0;j<13;j++){
      const y=h*(side?.69:.72)+j*3,x=side?w:0,dir=side?-1:1;
      const amp=sin(t*.75+j*.11+side)*h*.052+py*14;
      c.beginPath();c.moveTo(x,y+amp);
      c.bezierCurveTo(x+dir*w*.14,y-h*.21+amp+j*8,x+dir*w*.21,y+h*.2-j*6,x+dir*w*.39,y-amp);
      c.stroke();
    }
  }
  for(let i=1;i<62;i++){
    const k=(i*13.217)%1;
    const x=w*(i%2?.68+k*.32:k*.32)+sin(t*.4+i)*8+px*7;
    const y=h*((i*.618-t*.013+1000)%1);
    c.globalAlpha=.28+.22*sin(i+t);
    dot(c,x,y,i%4===1?1.6:.8,i%3?'#ffccac':'#f3baef');
  }
  c.globalAlpha=1;
}
function radar(c,w,h,t){
  c.save();c.translate(w/2,h/2);c.scale(1,.73);const r=h*.53;
  for(let n=3;n>=0;n--){
    c.beginPath();c.arc(0,n*4,r,0,tau);c.fillStyle=n?'#381725':'#180f1b';c.fill();
    c.strokeStyle=n?'#f3594b66':'#ffaf78';c.stroke();
  }
  for(let i=1;i<=4;i++){
    c.strokeStyle='#fbae8955';c.beginPath();c.arc(0,0,r*i/4,0,tau);c.stroke();
    c.moveTo(0,0);c.lineTo(r*cos(i*PI/2),r*sin(i*PI/2));c.stroke();
  }
  const a=t*1.6;
  for(let j=0;j<30;j++){
    c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a-j*.04-.04,a-j*.04);
    c.fillStyle='rgba(255,116,70,'+(.6-j*.02)+')';c.fill();
  }
  for(const [angle,d] of [[.3,.41],[2.63,.77],[3.9,.54],[5.6,.8]]){
    const p=(a+tau-angle)%tau;
    dot(c,r*d*cos(angle),r*d*sin(angle),3+max(0,1-p)*3,'#ffc189');
  }
  c.restore();
}
function draw({canvas,kind,c,m,w,h,ratio},t){
  if(!w||!h||!c)return;
  c.setTransform(ratio,0,0,ratio,0,0);
  if(!m)c.clearRect(0,0,w,h);
  const d=ratio*min(w,h);
  if(kind==='flow')return flow(c,w,h,t);
  if(kind==='radar')return radar(c,w,h,t);
  if(kind==='knot')return render(m,c,d*.51,.49+py*.33+.24*sin(.5*t),.34*cos(.41*t)+px*.45,t*.24);
  if(kind==='prism')return render(m,c,d*.51,.38+py*.36,.46*sin(t*.55)+px*.42,-.36-t*.26);
  if(kind==='freight')return render(m,c,d*.383,.48+py*.2,t*.38+.68,.04);
  if(kind==='table')return render(m,c,d*.516,.45+py*.09,.42+.28*sin(.6*t)+px*.28,0,d*.025);
  if(kind==='bus'||kind==='train'){
    const train=kind==='train';
    const scale=min(d*(train?.556:.62),w*ratio/(train?3.18:2.97));
    render(m,c,scale,.24+py*.075,-.48+.18*sin(.76*t)+px*.15,0,-.04*d);
    c.save();c.globalCompositeOperation='destination-over';c.translate(w/2,h*.84);
    c.lineWidth=1.5;c.strokeStyle='#ffdaca88';c.setLineDash([11,9]);c.lineDashOffset=t*38;
    c.beginPath();c.moveTo(-w*.45,-h*.15);c.lineTo(w*.45,h*.15);c.stroke();c.restore();
    return;
  }
  const cup=kind==='coffee';
  if(cup)render(m,c,d*.57,.42+py*.13,.5*sin(t*.6)+px*.44,-.06,d*.037);
  else render(m,c,d*.52,.71+.16*sin(t*.6)+py*.13,.31+px*.34,.18+.06*sin(t*.5),d*.02*sin(t));
  c.save();c.translate(w/2,h/2);
  if(cup){
    for(let i=-1;i<=1;i++){
      c.beginPath();
      for(let j=0;j<30;j++){
        const x=i*h*.1+sin(j*.21-t*2+i)*h*.024;
        c.lineTo(x,-h*(.15+j*.012));
      }
      const grad=c.createLinearGradient(0,-h*.15,0,-h*.5);
      grad.addColorStop(0,'#fff1ce00');grad.addColorStop(.45,'#fff1ce9e');grad.addColorStop(1,'#fff1ce00');
      c.strokeStyle=grad;c.lineWidth=2;c.stroke();
    }
  }else{
    c.globalCompositeOperation='destination-over';c.setLineDash([4,6]);c.lineDashOffset=-t*19;
    c.strokeStyle='#ffad9488';c.lineWidth=1.25;
    c.beginPath();c.moveTo(-w*.42,h*.31);c.bezierCurveTo(-w*.1,-h*.45,w*.25,h*.34,w*.42,-h*.31);c.stroke();
    for(const side of [-1,1])dot(c,side*w*.42,-side*h*.31,3.4,'#ffcca6');
  }
  c.restore();
}

// A model is constructed only when its canvas first appears. Reuse its depth
// and color buffers across frames and discard them on a change of model.
const models=new Map();
export function paintScene(job,c){
  const {id,kind,x,y,t}=job;
  px=x;py=y;
  let m=null;
  if(kind!=='flow'&&kind!=='radar'){
    if(models.get(id)?.kind!==kind)models.set(id,{kind,mesh:model(kind)});
    m=models.get(id).mesh;
  }
  draw({...job,c,m},t);
}
if(typeof document==='undefined'){
  const surfaces=new Map();
  self.onmessage=({data:jobs})=>{
    const frames=[];
    for(const job of jobs){
      const {id,kind,width,height}=job;
      let canvas=surfaces.get(id);
      if(!canvas||canvas.width!==width||canvas.height!==height){
        canvas=new OffscreenCanvas(width,height);
        surfaces.set(id,canvas);
      }
      paintScene(job,canvas.getContext('2d'));
      frames.push({id,kind,bitmap:canvas.transferToImageBitmap()});
    }
    self.postMessage(frames,frames.map(f=>f.bitmap));
  };
}

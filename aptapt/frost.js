// 霜层从同一条连续掌迹结出。枝干长到分叉处，下一层才开始析出。
const FrostScene=(()=>{
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
 let sidelight=true;
 function setSidelight(on){sidelight=Boolean(on);}
 const poster=new Image();poster.src='./frost-plate.svg';
 // A short, dry stress fracture: several tiny broadband impulses, no pitched note or glide.
 let samples,owner;
 function crack(s,f,x,strength){
  const a=s.audio;if(!s.sound||!a||a.state!=='running'||document.hidden||a.currentTime<f.nextSound)return;
  f.nextSound=a.currentTime+.26+Math.random()*.32;
  if(owner!==a){owner=a;samples=Array.from({length:6},(_,i)=>{
   const rate=a.sampleRate,b=a.createBuffer(1,Math.ceil(rate*.24),rate),v=b.getChannelData(0);
   for(let n=0;n<4+i%3;n++){
    const start=Math.floor(rate*(n===0?.003:Math.random()**1.8*.16)),decay=.002+Math.random()*.009,amp=.3+Math.random()*.45;let last=0;
    for(let j=0;j<rate*decay*6&&start+j<v.length;j++){const noise=Math.random()*2-1;last=.54*last+.46*noise;v[start+j]+=amp*last*Math.min(1,j/(rate*.0007))*Math.exp(-j/(rate*decay));}
   }return b;});}
  const n=a.createBufferSource(),filter=a.createBiquadFilter(),g=a.createGain(),p=a.createStereoPanner();
  n.buffer=samples[Math.floor(Math.random()*samples.length)];filter.type='highpass';filter.frequency.value=850;filter.Q.value=.55;
  g.gain.value=.32+strength*.26;p.pan.value=clamp(x*1.3-.65,-1,1);n.connect(filter);filter.connect(g);g.connect(p);p.connect(a.destination);n.start();n.onended=()=>{n.disconnect();filter.disconnect();g.disconnect();p.disconnect();};
 }
 function segment(f,x,y,X,Y,scale){
  const dx=(X-x)*scale.ax,dy=(Y-y)*scale.ay,a=Math.atan2(dy,dx),rand=()=>{f.rng=(Math.imul(1664525,f.rng)+1013904223)>>>0;return f.rng/4294967296};
  const lines=[],len=.05+rand()*.095;
  function branch(px,py,angle,L,born,depth){
   const qx=px+Math.cos(angle)*L/scale.ax,qy=py+Math.sin(angle)*L/scale.ay,duration=.34+L*8;
   lines.push({x:px,y:py,X:qx,Y:qy,born,duration,depth});
   if(depth>0){const count=depth===2?10:4;
    for(let j=1;j<=count;j++){const u=(j-.3)/(count+.25);
     branch(px+(qx-px)*u,py+(qy-py)*u,angle+((j%2)?1:-1)*(.43+.23*rand()),L*(depth===2?.46:.38)*(1-.52*u)*(.76+rand()*.3),born+duration*u,depth-1);}
   }
  }
  lines.push({x,y,X,Y,born:0,duration:.32,depth:3});
  for(let j=0;j<2;j++){const u=.28+j*.5,side=(f.count+j)%2?1:-1;branch(x+(X-x)*u,y+(Y-y)*u,a+side*(.62+.27*rand()),len*(j?.67:1),.32*u+.04,2);}
  f.parts.push({sheetRadius:.095+rand()*.035,rot:a+(rand()-.5)*.24,rim:Array.from({length:16},(_,j)=>(j%4===0?1.2:j%2?.64:.84)+rand()*.15),sealed:false,age:0,lines,sounded:false,at:.52+rand()*.8,x:X});f.count++;
 }
 // Render all overlapping ice polygons as one filled silhouette. Do not draw interior outlines.
 function sheet(c,parts,r){
  if(!parts.length)return;
  const m=Math.min(r.w,r.h);
  c.save();c.beginPath();
  for(const q of parts){
    const l=q.lines[0],cx=(l.x+l.X)*r.w*.5,cy=(l.y+l.Y)*r.h*.5;
    const z=(.11+.89*ease((q.age+.02)/1.65))*ease((16-q.age)/3.2);
    if(z<=0)continue;
    const R=m*q.sheetRadius*z;
    for(let j=0;j<q.rim.length;j++){
      const a=j*Math.PI*2/q.rim.length,rad=R*q.rim[j];
      const u=rad*Math.cos(a),v=.78*rad*Math.sin(a);const x=cx+u*Math.cos(q.rot)-v*Math.sin(q.rot),y=cy+u*Math.sin(q.rot)+v*Math.cos(q.rot);
      if(j)c.lineTo(x,y);else c.moveTo(x,y);
    }c.closePath();
  }
  // Clip the same path for shared colour and light, so adjacent patches merge without seams.
  c.save();c.clip();
  const wash=c.createLinearGradient(0,0,r.w*.83,r.h);wash.addColorStop(0,'rgba(218,240,247,.30)');wash.addColorStop(.37,'rgba(249,255,255,.42)');wash.addColorStop(.65,'rgba(204,232,242,.31)');wash.addColorStop(1,'rgba(168,207,220,.26)');
  c.fillStyle=wash;c.fillRect(0,0,r.w,r.h);
  // Long planes of sidelight run across the whole ice surface.
  for(let j=0;j<7;j++){const x=(j*.28-.65)*r.w;c.fillStyle=j%2?'rgba(252,255,252,.105)':'rgba(75,123,143,.035)';c.beginPath();c.moveTo(x,0);c.lineTo(x+r.w*(j%2?.07:.02),0);c.lineTo(x+r.w*.71,r.h);c.lineTo(x+r.w*.62,r.h);c.closePath();c.fill();}
  c.restore();c.restore();
 }
 function draw(c,s,r,dt,hands,input,p,w,h){
  if(r.w<1||r.h<1)return;
  c.save();c.translate(r.x,r.y);c.beginPath();c.rect(0,0,r.w,r.h);c.clip();
  if(!s.immersiveMode){if(poster.complete&&poster.naturalWidth)c.drawImage(poster,0,0,r.w,r.h);c.restore();return;}
  const f=s.frost??={tracks:new Map(),parts:[],count:0,rng:18,nextSound:0};
  const min=Math.min(r.w,r.h),sc={ax:r.w/min,ay:r.h/min};const bg=c.createLinearGradient(0,0,r.w,r.h);bg.addColorStop(0,sidelight?'#e3e6de':'#f3f0e7');bg.addColorStop(.52,sidelight?'#a8bfc4':'#d1dfe1');bg.addColorStop(1,sidelight?'#849fa6':'#aec4ca');c.fillStyle=bg;c.fillRect(0,0,r.w,r.h);
  // Diffuse daylight visible through the pane and its transparent frost film.
  const light=c.createLinearGradient(0,r.h*.2,r.w,r.h*.72);light.addColorStop(0,'rgba(255,248,233,0)');light.addColorStop(.26,'rgba(255,251,240,.40)');light.addColorStop(.44,'rgba(255,251,240,0)');light.addColorStop(.72,'rgba(102,133,144,.10)');light.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=light;c.fillRect(0,0,r.w,r.h);
  const points=hands.filter(q=>q.name==='Open_Palm').map(q=>({id:q.side,...q.palm}));
  if(!hands.length&&input.mouseActive)points.push({id:'mouse',...p});
  const seen=new Set();
  for(const q of points){const x=clamp((q.x*w-r.x)/r.w),y=clamp((q.y*h-r.y)/r.h);seen.add(q.id);const last=f.tracks.get(q.id);
   if(!last){f.tracks.set(q.id,{x,y});continue;}
   const dx=x-last.x,dy=y-last.y,d=Math.hypot(dx*sc.ax,dy*sc.ay);
   if(dt>0&&d>=.031){const n=Math.min(7,Math.floor(d/.031));for(let k=0;k<n;k++)segment(f,last.x+dx*k/n,last.y+dy*k/n,last.x+dx*(k+1)/n,last.y+dy*(k+1)/n,sc);f.tracks.set(q.id,{x,y});}
  }
  for(const k of f.tracks.keys())if(!seen.has(k))f.tracks.delete(k);
  if(f.parts.length>120)f.parts.splice(0,f.parts.length-120);
  for(const part of f.parts)part.age+=dt;
  sheet(c,f.parts,r);
  const glints=[];
  for(const part of f.parts){if(!part.sealed&&part.age>=1.55){part.sealed=true;s.frostMusic?.seal(part.x);}const age=part.age,alpha=clamp((16-age)/4);if(age>=part.at&&!part.sounded){part.sounded=true;crack(s,f,part.x,.6);}
   c.globalAlpha=alpha;
   for(let depth=3;depth>=0;depth--){
    let path=null;const cacheable=age>3.5&&typeof Path2D!=='undefined';
    if(cacheable){if(part.w!==r.w||part.h!==r.h){part.paths=[];part.w=r.w;part.h=r.h;}path=part.paths[depth];}
    if(!path){const pen=typeof Path2D!=='undefined'?(path=new Path2D()):c;if(!path)c.beginPath();for(const l of part.lines){if(l.depth!==depth||age<=l.born)continue;const t=ease((age-l.born)/l.duration);const x=l.x*r.w,y=l.y*r.h,dx=(l.X-l.x)*r.w*t,dy=(l.Y-l.y)*r.h*t,L=Math.hypot(dx,dy);if(L<.01)continue;
      // Taper every blade to a single pixel-independent point; the shadow sits on one edge only.
      const half=[.43,.63,1.02,.85][depth],nx=-dy/L*half,ny=dx/L*half;
      if(sidelight&&depth>=1&&depth<=2&&t>.08&&t<.997){
        // A narrow bevel at the moving tip, softened at the beginning and end.
        const strength=Math.sin(Math.PI*t),back=Math.min(.29,6/L);
        glints.push([x+dx,y+dy,dx*back,dy*back,nx*strength,ny*strength]);
      }
      pen.moveTo(x,y);pen.lineTo(x+dx*.25+nx,y+dy*.25+ny);pen.lineTo(x+dx,y+dy);pen.lineTo(x+dx*.15-nx*.36,y+dy*.15-ny*.36);pen.closePath();}if(cacheable)part.paths[depth]=path;}
    c.save();c.translate(sidelight?.78:.42,sidelight?.95:.56);c.fillStyle=sidelight?'rgba(50,81,92,.52)':'rgba(69,106,119,.34)';if(path)c.fill(path);else c.fill();c.restore();
    c.fillStyle=['rgba(255,255,255,.90)','rgba(249,255,255,.94)','#fbffff','rgba(243,253,253,.85)'][depth];if(path)c.fill(path);else c.fill();
   }
  }
  if(glints.length){
    c.globalAlpha=1;c.beginPath();
    for(const [x,y,dx,dy,nx,ny] of glints){
      c.moveTo(x+nx*.2,y+ny*.2);c.lineTo(x-dx*.72+nx*1.45,y-dy*.72+ny*1.45);
      c.lineTo(x-dx,y-dy);c.lineTo(x-dx*.72-nx*.7,y-dy*.72-ny*.7);c.closePath();
    }
    c.fillStyle='#ffffff';c.fill();
  }
  f.parts=f.parts.filter(q=>q.age<16);c.restore();
 }
 return {draw,setSidelight};
})();

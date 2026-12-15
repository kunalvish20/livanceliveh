import {WIDTH as W,HEIGHT as H,project,boundary,islandCenters} from './geometry.js';
import {hub,cities} from './cities.js';
import {config as C} from './config.js';
const rand=([a,b])=>a+Math.random()*(b-a), clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease=t=>t*t*(3-2*t), mix=(a,b,t)=>a+(b-a)*t;
const [hx,hy]=project(hub[1],hub[2]);
const locations=cities.map(([name,lon,lat])=>({name,xy:project(lon,lat)}));
const shape=new Path2D(boundary);
export function mount(section){
 const figure=section.querySelector('.network-figure'), bg=figure.querySelector('.network-particles'), fg=figure.querySelector('.network-connections');
 const bc=bg.getContext('2d'),ctx=fg.getContext('2d'); if(!bc||!ctx)return null;
 const styles=getComputedStyle(section), blue=styles.getPropertyValue('--brand-blue').trim()||'#2563eb',orange=styles.getPropertyValue('--brand-orange').trim()||'#f97316',ink=styles.getPropertyValue('--brand-ink').trim()||'#172438';
 let frame=0,resizeFrame=0,visible=false,dead=false,clock=0,last=0,drawn=0,cap=C.desktop,slots=[],bag=[],recent='',width=0,scale=1,quality=1,slow=0,frames=0,arrival=-1e6,entered=false;
 const entrance=[];
 const circle=(c,x,y,r,color,alpha=1)=>{c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 const ring=(x,y,r,color,alpha)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();};
 function fit(){
  const r=figure.getBoundingClientRect();if(r.width<1||r.height<1)return false;
  width=r.width;scale=r.width/W;const dpr=Math.min(devicePixelRatio||1,C.dprMax,quality===1?2:1.5);
  for(const c of [bg,fg]){c.width=Math.round(r.width*dpr);c.height=Math.round(r.height*dpr);}
  bc.setTransform(bg.width/W,0,0,bg.height/H,0,0);ctx.setTransform(fg.width/W,0,0,fg.height/H,0,0);
  cap=width<300?C.compact:innerWidth<=C.mobileWidth?C.mobile:C.desktop;if(quality<1)cap=Math.min(cap,3);
  slots=slots.slice(0,cap);while(slots.length<cap)slots.push({start:clock+slots.length*450+Math.random()*200});
  // Stable seeded values and cached raster: thousands of particles are painted only on resize.
  let seed=2771;const stable=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const step=innerWidth<=C.mobileWidth?C.mobileGrid:C.desktopGrid;
  bc.clearRect(0,0,W,H);bc.save();bc.clip(shape,'evenodd');
  const groups=Array.from({length:9},()=>new Path2D());
  for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step){const v=stable(),r=(innerWidth<=C.mobileWidth?1.35:1.0)+stable()*.55,px=x+step*.5+(stable()-.5)*.35,py=y+step*.5+(stable()-.5)*.35,g=groups[v>.992?8:Math.floor(v*8)];g.moveTo(px+r,py);g.arc(px,py,r,0,Math.PI*2);}
  groups.forEach((g,i)=>{bc.globalAlpha=(innerWidth<=C.mobileWidth?.30:.23)+Math.min(i,7)*.033;bc.fillStyle=i===8?orange:blue;bc.fill(g);});
  bc.restore();for(const [x,y] of islandCenters)circle(bc,x,y,.8,blue,.38);bc.globalAlpha=1;
  draw();figure.classList.add('is-ready');return true;
 }
 function nextCity(){if(!bag.length){bag=locations.slice();for(let i=bag.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}}const busy=new Set(slots.map(s=>s.city?.name));let i=bag.findIndex(c=>!busy.has(c.name)&&c.name!==recent);if(i<0)i=bag.findIndex(c=>!busy.has(c.name));if(i<0){bag=locations.filter(c=>!busy.has(c.name));i=0;}const c=bag.splice(i,1)[0];recent=c.name;return c;}
 function create(start){const city=nextCity(),[x,y]=city.xy,dx=hx-x,dy=hy-y,len=Math.hypot(dx,dy),bend=Math.min(72,len*(.16+Math.random()*.10))*(dx<0?-1:1)*(Math.random()<.22?-1:1);const cx=(x+hx)/2-dy/len*bend,cy=(y+hy)/2+dx/len*bend;const gradient=ctx.createLinearGradient(x,y,hx,hy);gradient.addColorStop(0,blue);gradient.addColorStop(.64,blue);gradient.addColorStop(1,orange);return {start,city,x,y,cx,cy,gradient,lead:rand(C.lead),draw:rand(C.draw),hold:rand(C.hold),fade:rand(C.fade),arrived:false};}
 function draw(){ctx.clearRect(0,0,W,H);for(let i=0;i<slots.length;i++){let s=slots[i];if(clock<s.start)continue;if(!s.city){s=slots[i]=create(clock);}const elapsed=clock-s.start, t=elapsed-s.lead,life=s.draw+s.hold+s.fade;if(t>=life){slots[i]={start:clock+rand(C.gap)};continue;}
 const p=ease(clamp(t/s.draw)),alpha=t<0?ease(clamp(elapsed/s.lead)):t>s.draw+s.hold?1-ease((t-s.draw-s.hold)/s.fade):1;
 if(t>=s.draw&&!s.arrived){s.arrived=true;arrival=clock;}
 if(p>0){const ax=mix(s.x,s.cx,p),ay=mix(s.y,s.cy,p),bx=mix(s.cx,hx,p),by=mix(s.cy,hy,p);ctx.globalAlpha=alpha*.78;ctx.strokeStyle=s.gradient;ctx.lineWidth=Math.max(1.25,.9/scale);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.quadraticCurveTo(ax,ay,mix(ax,bx,p),mix(ay,by,p));ctx.stroke();}
 circle(ctx,s.x,s.y,Math.max(2.5,1.5/scale),blue,alpha*.78);ring(s.x,s.y,4.5,blue,alpha*.24);
 }
 const pulse=(clock%4200)/4200;ring(hx,hy,9+9*pulse,orange,.20*(1-pulse));ring(hx,hy,9,orange,.38);const hit=clamp(1-(clock-arrival)/950);if(hit>0)ring(hx,hy,12+4*(1-hit),orange,hit*.32);circle(ctx,hx,hy,5.5,'#fff');circle(ctx,hx,hy,Math.max(3.8,2.5/scale),orange);ctx.globalAlpha=1;
 const fontSize=Math.max(14,Math.min(21,11/scale));ctx.font=`700 ${fontSize}px Figtree, Arial, sans-serif`;ctx.textBaseline='middle';ctx.lineWidth=3.5;ctx.strokeStyle='#fff';ctx.strokeText('New Delhi',hx+16,hy-13);ctx.fillStyle=ink;ctx.fillText('New Delhi',hx+16,hy-13);
 }
 function tick(now){frame=0;if(dead||!visible||document.hidden)return;const dt=last?Math.min(now-last,100):0;last=now;clock+=dt;frames++;if(dt>27)slow++;if(frames===100){if(slow>45&&quality===1){quality=.7;slots=[];fit();}frames=slow=0;}
 if(quality===1||now-drawn>=30){draw();drawn=now;}frame=requestAnimationFrame(tick);}
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
 function enter(){if(entered)return;entered=true;if(!section.animate)return;const targets=[section.querySelector('.network-eyebrow'),...section.querySelectorAll('.network-heading-mask>span'),section.querySelector('.network-description'),section.querySelector('.network-cta'),section.querySelector('.network-note'),bg];targets.forEach((el,i)=>{if(!el)return;const isMap=el===bg;const a=el.animate(isMap?[{opacity:.55},{opacity:1}]:[{opacity:.65,transform:`translateY(${i===1||i===2?22:9}px)`},{opacity:1,transform:'translateY(0)'}],{duration:isMap?1100:760,delay:isMap?100:i*65,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});entrance.push(a);});}
 function update(){if(dead)return;if(visible&&!document.hidden){if(!width&&!fit())return;enter();if(!frame)frame=requestAnimationFrame(tick);}else stop();}
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;update();},{threshold:0});io.observe(figure);
 function resize(){if(resizeFrame)cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(Math.abs(figure.getBoundingClientRect().width-width)>.5||!width){slots=[];fit();}update();});}
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(figure);addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',update);
 const beforePrint=()=>{stop();figure.classList.remove('is-ready');};const afterPrint=()=>{if(width)figure.classList.add('is-ready');update();};addEventListener('beforeprint',beforePrint);addEventListener('afterprint',afterPrint);
 return {destroy(){dead=true;stop();if(resizeFrame)cancelAnimationFrame(resizeFrame);io.disconnect();ro?.disconnect();removeEventListener('resize',resize);document.removeEventListener('visibilitychange',update);removeEventListener('beforeprint',beforePrint);removeEventListener('afterprint',afterPrint);entrance.forEach(a=>a.cancel());figure.classList.remove('is-ready');}};
}

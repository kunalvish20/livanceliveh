/* Original reference gallery and schematic map. Local visual interactions only. */
(() => {
  const gallery=document.querySelector('[data-demo-gallery]');
  if(gallery){
    const photos=[...gallery.querySelectorAll('img')],toggle=gallery.querySelector('[data-demo-gallery-toggle]');
    if(!photos.length){gallery.hidden=true;}else{
      let active=Math.max(0,photos.findIndex(x=>x.classList.contains('is-active'))),paused=matchMedia('(prefers-reduced-motion: reduce)').matches, timer=null,visible=false;
      function show(i){active=i;photos.forEach((p,j)=>{p.classList.toggle('is-active',j===i);p.setAttribute('aria-hidden',String(j!==i));});}
      function update(){clearInterval(timer);timer=null;if(toggle){toggle.textContent=paused?'▶':'Ⅱ';toggle.setAttribute('aria-pressed',String(paused));toggle.setAttribute('aria-label',paused?'Play workspace photo slideshow':'Pause workspace photo slideshow');toggle.hidden=photos.length<2;}if(!paused&&visible&&!document.hidden&&photos.length>1)timer=setInterval(()=>show((active+1)%photos.length),5500);}
      show(active);toggle?.addEventListener('click',()=>{paused=!paused;update();});document.addEventListener('visibilitychange',update);
      if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;update();},{threshold:.15}).observe(gallery);else visible=true;
      update();
    }
  }
})();

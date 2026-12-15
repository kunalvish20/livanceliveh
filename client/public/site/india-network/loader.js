// No network requests for the animation until the section approaches the viewport.
const section=document.querySelector('[data-india-network]');
if(section && 'IntersectionObserver' in window && 'requestAnimationFrame' in window && 'Path2D' in window){
 const media=matchMedia('(prefers-reduced-motion: reduce)'); let loading=false,instance=null,near=false;
 const initialize=()=>{if(!near||media.matches||loading||instance)return;loading=true;import('./renderer.js').then(({mount})=>{if(!media.matches&&section.isConnected)instance=mount(section);}).catch(()=>{}).finally(()=>{loading=false;});};
 const observer=new IntersectionObserver(([entry])=>{near=entry.isIntersecting;initialize();},{rootMargin:'300px 0px'});observer.observe(section);
 const change=()=>{if(media.matches){instance?.destroy();instance=null;}else initialize();};
 if(media.addEventListener)media.addEventListener('change',change);else media.addListener?.(change);
 addEventListener('pagehide',()=>{instance?.destroy();instance=null;},{passive:true});addEventListener('pageshow',e=>{if(e.persisted)initialize();},{passive:true});
}

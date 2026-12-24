const hero=document.querySelector('.opening')
const desktop=matchMedia('(min-width: 961px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
const connection=navigator.connection
let resources
let near=false, active=false, loading=false, failed=false, frame, draw
function tick(now){
 draw(now)
 frame=requestAnimationFrame(tick)
}
async function update(){
 const allowed=desktop.matches && !connection?.saveData && !['2g','slow-2g'].includes(connection?.effectiveType)
 const run=near && allowed && !document.hidden && !failed
 hero.classList.toggle('still',!allowed || failed)
 if(!run){cancelAnimationFrame(frame);active=false;return}
 if(active || loading)return
 if(draw){active=true;frame=requestAnimationFrame(tick);return}
 loading=true
 try{
   if(!resources){
     const css=document.createElement('link')
     css.rel='stylesheet';css.href='/assets/css/sea.css'
     const styles=new Promise((ok,no)=>{css.onload=ok;css.onerror=no})
     document.head.append(css)
     resources=Promise.all([import('./scene.js'),styles])
   }
   const [scene]=await resources
   if(!near || document.hidden || !desktop.matches)return
   draw=await scene.init()
   hero.addEventListener('webglcontextlost',()=>{failed=true;update()},true)
 }catch(err){failed=true;console.warn('Static panorama',err)}
 finally{loading=false;update()}
}
function watch(){
 desktop.addEventListener('change',update)
 connection?.addEventListener('change',update)
 document.addEventListener('visibilitychange',update)
 new IntersectionObserver(([e])=>{near=e.isIntersecting;update()}).observe(hero)
}
if(document.readyState==='complete')requestAnimationFrame(watch)
else addEventListener('load',()=>requestAnimationFrame(watch),{once:true})

(()=>{
 const en=document.documentElement.lang==='en'
 const bar=document.querySelector('.masthead')
 const dial=document.createElement('a')
 dial.className='bearing'
 dial.href='#top'
 dial.setAttribute('aria-label',en?'Back to top':'Наверх')
 dial.title=dial.getAttribute('aria-label')
 const ticks=Array.from({length:48},(_,i)=>'<path transform="rotate('+i*7.5+')" '+(i%12===0?'stroke="#ffda91" stroke-width="4" ':'')+'d="M0 -43v'+(i%12===0?10:i%3===0?6:3)+'"/>').join('')
 dial.innerHTML='<svg viewBox="-51 -51 102 102" aria-hidden="true"><circle r="48" stroke="#575143" fill="none"/><g stroke="#c1b399" stroke-width="1.6">'+ticks+'</g><circle class="course" r="48" pathLength="100" fill="none" stroke="currentColor" stroke-width="3" transform="rotate(-90)"/><g class="needle"><path fill="#f3cb7c" d="M0-34 9 0 0-4-9 0Z"/><path fill="#8d8577" d="M0 34 9 0 0 4-9 0Z"/><circle r="3" fill="#ffda91"/></g></svg>'
 bar.append(dial)
 bar.classList.add('has-dial')
 const narrow = matchMedia('(max-width:960px)')
 let blocks = []
 function measure(){
   blocks = []
   if(narrow.matches){
     const box = dial.getBoundingClientRect()
     const range = document.createRange()
     for(const el of document.querySelectorAll('.switch button, .scope canvas, .section-head h2, .readout dd, .readout dt, .experience span, .method p, .roster-copy, .opening-copy h1')){
       range.selectNodeContents(el)
       const rects = el.matches('button,canvas') ? el.getClientRects() : range.getClientRects()
       for(const rect of rects){
         if(rect.right > box.left - 3)
           blocks.push([rect.top + scrollY - box.bottom - 3, rect.bottom + scrollY - box.top + 3])
       }
     }
   }
   alignNeedle()
 }
 function alignNeedle(){
   dial.classList.toggle('obstructed', blocks.some(([a,b])=> scrollY > a && scrollY < b))
   const range = document.documentElement.scrollHeight - innerHeight
   const angle = range > 0 ? Math.max(0, Math.min(1, scrollY / range)) * 360 : 0
   const axis = Math.round(angle / 90) * 90
   const delta = angle - axis
   // Hold each cardinal direction across a wheel step, then ease back to true progress.
   const hold = Math.min(18, Math.max(7, 76 * 360 / Math.max(1, range)))
   const distance = Math.abs(delta)
   const t = Math.max(0, (distance - hold) / (45 - hold))
   const heading = axis + Math.sign(delta) * (distance - hold * (1 - t) ** 2)
   dial.style.setProperty('--heading', (distance <= hold ? axis : heading) + 'deg')
 }
 addEventListener('scroll',alignNeedle,{passive:true})
 addEventListener('resize',measure)
 new ResizeObserver(measure).observe(document.body)
 document.fonts.ready.then(measure)
 document.querySelector('.switch').addEventListener('click',()=>requestAnimationFrame(measure))
 measure()
})()

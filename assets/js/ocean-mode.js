const seventh=new URLSearchParams(location.search).get('sail')==='7'
const sixth=seventh||new URLSearchParams(location.search).get('sail')==='6'
const fifth = sixth || new URLSearchParams(location.search).get('sail')==='5'
// Steady response of a damped oscillator to the long components of the swell.
function cruiserMotion(t){
 const forcing=[[.83,1.05,.2],[1.16,.65,2.1],[1.77,.27,.12]]
 let pitch=0,heave=0,speed=0,sea=0,rise=0
 for(const [w,a,offset] of forcing){
   const q=w*t+offset
   const response=(frequency,damping)=>{
     const r=w/frequency
     return [a/Math.hypot(1-r*r,2*damping*r),q-Math.atan2(2*damping*r,1-r*r)]
   }
   const [h,b]=response(1.09,.71),[p,c]=response(.94,.58)
   heave+=1.46*h*Math.sin(b)
   pitch+=.0075*p*Math.cos(c)
   speed+=w*(1.46*h*Math.cos(b)+3.21*p*Math.sin(c))
   sea+=a*Math.sin(q)
   rise+=w*a*Math.cos(q)
 }
 const surge=.84*Math.sin(.71*t+.4)
 const hit=Math.max(0,Math.min(1,.31+.105*(speed+rise)+.081*(heave-428*pitch+sea)))
 return {pitch,heave,surge,hit,sea}
}

const layered=new URLSearchParams(location.search).get('sail')==='4'
const pass3=new URLSearchParams(location.search).get('sail')==='3'
const underway=new URLSearchParams(location.search).has('sail')
;(()=>{
 const original=new URLSearchParams(location.search).get('v')==='3'
 if(original||underway) document.querySelector('#compare')?.remove()
 const script=document.createElement('script')
 script.src=fifth?"/assets/js/wake5.js":(pass3||layered)?'/assets/js/wake3.js':underway?'/assets/js/sailing.js?v=4':original?'/assets/js/ocean-v3.js':'/assets/js/ocean.js?v=5'
 document.body.append(script)
})(); if(underway||new URLSearchParams(location.search).has('smoke')){
 const smoke=document.createElement('script')
 smoke.src=seventh?"/assets/js/layers7.js":sixth?"/assets/js/layers6.js":fifth?"/assets/js/layers5.js":layered?'/assets/js/layers.js':pass3?'/assets/js/sky3.js?v=3':underway?'/assets/js/wind.js?v=4':'/assets/js/exhaust.js?v=4'
 document.body.append(smoke)
}





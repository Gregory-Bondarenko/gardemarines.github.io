(()=>{
 const hero=document.querySelector('.opening')
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 if(!hero || navigator.connection?.saveData) return
 const mobile=matchMedia('(max-width:720px)')
 const layer=document.createElement('div')
 layer.className='sea'
 layer.setAttribute('aria-hidden','true')
 const canvas=document.createElement('canvas'), c=canvas.getContext('2d',{alpha:false})
 if(!c) return
 layer.append(canvas)
 const {sin,cos,PI}=Math, tau=2*PI
 let seed=41
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const particles=Array.from({length:440},()=>[rand(),rand(),rand(),rand()])
 // Generate turbulent, feathered smoke textures once.
 function puff(size,cloud){
   const el=document.createElement('canvas')
   el.width=el.height=size
   const ctx=el.getContext('2d'), pixels=ctx.createImageData(size,size)
   const field=new Float32Array(size*size)
   for(let n=4;n<size;n*=2){
     const grid=Float32Array.from({length:(n+1)**2},rand)
     for(let i=0;i<field.length;i++){
       let x=i%size*n/size,y=Math.floor(i/size)*n/size,k=(y|0)*(n+1)+(x|0)
       x%=1;y%=1
       field[i]+=((grid[k]*(1-x)+grid[k+1]*x)*(1-y)+(grid[k+n+1]*(1-x)+grid[k+n+2]*x)*y)*Math.pow(4/n,.66)
     }
   }
   for(let i=0;i<field.length;i++){
     let x=i%size/size*2-1,y=Math.floor(i/size)/size*2-1
     let a=Math.max(0,1-x*x-y*y),v=field[i]
     let l=cloud?50+v*34:12+v*14
     pixels.data.set([l*1.1,l,l*.93,255*a*a*Math.max(0,v-.56)],i*4)
   }
   ctx.putImageData(pixels,0,0)
   return el
 }
 let fog,smoke,img,small,frame=0,last=0,t=0,visible=false,generation=0
 function atmosphere(){
   for(let j=0;j<7;j++){
     let x=(j*337+t*6)%2200-350
     c.globalAlpha=.34
     c.drawImage(fog,x-340,10+sin(j*3)*58,680,148)
   }
   for(const [x,y] of [[886,248],[966,251],[1045,256]]){
     for(let j=0;j<56;j++){
       const u=(j/56+t*.135)%1, age=j/56+t*.135
       const eddy=sin(age*31+x)+.6*sin(age*77+x)+.35*sin(age*123)
       const r=(31+u*95)*(1+.23*eddy)
       const px=x+u*392,py=y-3-93*u-8*sin(u*PI)+eddy*(2+u*10)
       c.globalAlpha=(x===1045?.26:.48)*(1-u)**1.4
       c.drawImage(smoke,px-r*.65,py-r*.5,r*1.3,r)
     }
   }
   c.globalAlpha=1
 }
 function flag(){
   // Cloth strips share a fixed hoist and a travelling wave.
   for(let i=0;i<32;i++){
     const u=i/32,w=sin(u*8-t*5),y=257+u*(1+2*w),h=8+u*cos(8*u-5*t)
     c.fillStyle='rgb('+(206+32*w)+','+(211+32*w)+','+(209+32*w)+')'
     c.fillRect(1288+i*.55,y,.85,h)
     c.fillStyle='#153858'
     for(const v of [u,1-u])c.fillRect(1288+i*.55,y+(h-1.6)*v,.85,1.6)
   }
 }
 function water(){
   // Perspective increases displacement towards the foreground.
   for(let y=426;y<500;y+=2){
     let z=(y-426)/74,dx=z*(7*sin(y*.22-t*2)+4*sin(t*1.3+y*.46))
     let dy=1.8*z*sin(y*.305-t*1.7)
     c.drawImage(img,0,(y+dy)*scale,img.width,2*scale,dx+(small?593/scale:0),y,img.width/scale,2.4)
   }
   for(let i=0;i<particles.length;i++){
     const [a,b,d,f]=particles[i]
     const z=b*b, x=(a*1550+t*(14+z*28))%1550-25
     let y=426+z*72+sin(28*b-t*2)*z*3
     let light=Math.exp(-((x-1434)**2)/(1100+z*4900))
     c.globalAlpha=(.07+.46*light)*(.5+.5*sin(t*(2+3*d)+f*tau))**3
     c.fillStyle=light>.15?'#ffcd7e':'#c3bcb0'
     c.fillRect(x,y,(2+12*f)*(.6+z),.7+z)
   }
   // Short wind waves: longer crests travel faster and brighten on the sunward face.
   for(let i=0;i<90;i++){
     const [a,b,d,f]=particles[i]
     const z=.1+b*b, length=22+z*85*d, speed=12+Math.sqrt(length)*3
     const x=(a*1700+t*speed)%1700-120, y=427+z*60
     const h=z*(1.4+3*d), phase=t*1.7+tau*f
     c.beginPath()
     for(let k=0;k<=20;k++){
       const q=k/20
       c.lineTo(x+length*q,y-h*sin(q*PI)**3*(1+.25*sin(phase+q*7))+.6*sin(phase+q*17))
     }
     c.strokeStyle=x>1270?'#ffbf74':'#dfc8b1'
     c.globalAlpha=(.07+.15*f)*sin(t*.9+i)**2
     c.lineWidth=.55+z*.75
     c.stroke()
   }
   // Bow spray follows ballistic arcs. Foam trails aft along the waterline.
   c.fillStyle='#ffe2be'
   for(let i=0;i<230;i++){
     const [a,b,d,f]=particles[i],u=(a+t*(.75+b*.65))%1
     c.globalAlpha=.62*(1-u)**2
     c.fillRect(560-25*u*d-6*f,417-4*u*(1-u)*(3+b*10)+3*f,1.5,.9)
     c.globalAlpha=.42*sin(PI*u)
     c.fillRect(550+u*195,418+u*(5+11*d)+2*sin(u*14+f*6-t*2),1+b*6,.85)
     c.globalAlpha=.33*sin(PI*u)
     c.fillRect(1415+u*102,420+u*16*f+3*sin(13*u+5*b-t),2+d*8,1)
   }
   c.globalAlpha=1
 }
 let scale
 function draw(){
   c.setTransform(canvas.width/img.width,0,0,canvas.height/img.height,0,0)
   c.drawImage(img,0,0)
   if(small)c.translate(-593,0)
   c.scale(scale,scale)
   atmosphere();flag();water()
 }
 function animate(now){
   if(now-last>=1000/(small?24:30)-1){
     t+=Math.min(.08,(now-last)/1000);last=now;draw()
   }
   frame=requestAnimationFrame(animate)
 }
 function play(){
   cancelAnimationFrame(frame)
   if(visible && !document.hidden && !still.matches && img)frame=requestAnimationFrame(animate)
 }
 async function load(){
   const id=++generation
   img=null;play();layer.remove();hero.classList.remove('sailing')
   if(still.matches)return
   const source=new Image()
   small=mobile.matches
   source.src=small?'/assets/images/aurora-mobile.avif':'/assets/images/aurora.webp'
   try{await source.decode()}catch{return}
   if(id!==generation)return
   img=source
   fog??=puff(256,true);smoke??=puff(96,false)
   canvas.width=small?1120:img.width;canvas.height=img.height
   scale=small?571/500:img.width/1500

   draw();hero.prepend(layer);hero.classList.add('sailing');play()
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe(hero)
 document.addEventListener('visibilitychange',play)
 for(const query of [mobile,still])query.addEventListener('change',load)
 if(document.readyState==='complete')load()
 else window.addEventListener('load',load,{once:true})
})()


(async()=>{
 const root=document.querySelector('.opening'),study=root.hasAttribute('data-study')
 const canvas=document.createElement('canvas'), gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false})
 if(!gl)return
 const vert=`#version 300 es
 out vec2 uv;
 void main(){
  vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
 }`
 const frag=`#version 300 es
 precision highp float;
 precision highp sampler3D;
 in vec2 uv;
 uniform sampler3D field;
 uniform sampler2D image;
 uniform vec2 stack;
 uniform vec2 pennant;
 uniform float t;
 out vec4 result;
 float sq(float x){return x*x;}
 float N(vec3 p){return texture(field,p/64.).r-.5;}
 float turbulence(vec3 p){
   float sum=0.,amp=.96;
   for(int i=0;i<5;i++){
     sum+=amp*N(p);
     p=mat3(.8,.6,0.,-.48,.64,.6,.36,-.48,.8)*p*2.08+vec3(3.2,5.7,1.9);
     amp*=.52;
   }
   return sum;
 }
 // Approximate flow coordinates: hot exhaust rises first, then entrains ambient air.
 vec2 plume(vec2 p,float seed,float wind){
   float x=max(0.,p.x);
   float lift=8.*(1.-exp(-x/23.))+.138*x;
   float rad=9.5+.118*x;
   float y=p.y+lift;
   if(p.x < -14. || abs(y)>rad*2.8)return vec2(0.);
   float age=max(0.,x-.55*y);
   float inlet=smoothstep(-12.,-5.,p.x)*mix(smoothstep(-.8,1.4,-p.y+.055*x),1.,smoothstep(12.,42.,x));
   // Advect fluctuations from the stack, keeping the pulse attached to its parcel.
   float travel=x+11.*(1.-exp(-x/21.));
   float puff=travel-wind;
   float air=smoothstep(0.,175.,age);
   float pulse=N(vec3(puff*.034,seed,3.8))+.46*N(vec3(.076*puff,5.2,seed));
   float bend=.29*sin(.019*puff+t*.26)+.14*sin(.046*puff+seed)
             +.42*N(vec3(.021*puff,seed,t*.24));
   y+=rad*air*bend;
   float radius=rad*(1.+.42*pulse);
   // Curl the free shear layers into large billows. Finer turbulence breaks up the rim.
   vec3 q=vec3(puff/25.,y/19.,seed+t*.206);
   vec2 eddy=vec2(N(q*.69),N(q*.76+3.1));
   float d=y/radius+.57*eddy.x;
   float angle=.96*N(q*.92+1.6)+.19*d;
   q.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*eddy*(1.09+1.65*air);
   q.xy+=vec2(N(q*1.41),N(q*1.58+8.))*.45;
   float coarse=turbulence(q*1.48);
   float ragged=turbulence(q*4.3+vec3(3.,t*.11,0.));
   float rimZone=smoothstep(.22,1.3,abs(d));
   float billow=1.-d*d+coarse*(1.13+.48*air)+.58*eddy.y+.66*ragged*rimZone;
   float core=smoothstep(-.19,.96,billow);
   float density=core*(1.+.20*exp(-age/86.))*(1.+.48*pulse+.39*coarse);
   density*=inlet*exp(-age/315.)*(1.-smoothstep(323.,640.,age));
   density*=1.-smoothstep(1.95,2.7,abs(y/rad));
   float light=smoothstep(-.15,.82,-d+.64*coarse+.18*ragged);
   float rim=light*(.21+.79*(1.-smoothstep(.0,1.2,billow)));
   return vec2(density,density*rim);
 }
 vec3 clouds(vec2 coord){
   vec3 fine=textureLod(image,coord,0.).rgb;
   float amt=.21*(1.-smoothstep(.43,.79,coord.y));
   return mix(fine,textureLod(image,coord,3.55).rgb,amt);
 }
 void main(){
   vec2 p=uv*vec2(1500.,450.);
   // Only the sky texture is sampled here. All ship geometry lives in its own SVG.
   vec2 tex=p/vec2(1500.,500.);
   vec3 base=clouds(tex);
   float cycle=fract(t/21.);
   vec2 delta=vec2(130.,-4.)/vec2(1500.,500.);
   float altitude=1.-smoothstep(196.,401.,p.y);
   vec3 cloudA=clouds(tex-delta*cycle);
   vec3 cloudB=clouds(tex+delta*(1.-cycle));
   vec3 sky=mix(base,mix(cloudA,cloudB,smoothstep(.04,.96,cycle)),altitude);
   float wind=t*31.+4.8*sin(.75*t)+1.4*sin(1.7*t);
   vec2 volume=vec2(0.);
   if(p.x>stack.x-15. && p.y>12. && p.y<365.){
     vec2 source=mix(stack,vec2(1045.,256.),smoothstep(0.,126.,p.x-stack.x));
     volume=1.48*plume(p-source,15.9,wind)*smoothstep(12.,84.,p.y)*(1.-smoothstep(262.,332.,p.y));
   }
   float opacity=1.-exp(-1.96*volume.x);
   float light=volume.y/max(.001,volume.x);
   vec3 soot=mix(vec3(.128,.116,.108),vec3(.265,.221,.19),smoothstep(980.,1510.,p.x));
   soot+=light*vec3(.57,.306,.13)*(.42+.58*smoothstep(990.,1410.,p.x));
   soot*=1.-.30*opacity;
   vec3 color=mix(sky,soot,opacity);
   vec2 flag=p-pennant;
   if(flag.x>-3. && flag.x<20. && abs(flag.y-4.)<14.){
     // The leading edge is pinned. Each fold travels downwind before the fly responds.
     float span=clamp(flag.x/15.,0.,1.);
     float delayed=t-.32*span;
     float air=31.*delayed+4.8*sin(.75*delayed)+1.4*sin(1.7*delayed);
     float gust=3.6*cos(.75*delayed)+2.38*cos(1.7*delayed);
     float eddy=N(vec3(air*.041,5.7,delayed*.16));
     float snap=N(vec3(air*.139,11.3,delayed*.26));
     float tension=smoothstep(-5.4,5.4,gust+9.*eddy+3.*snap);
     float lift=N(vec3(air*.054,7.23,1.8))+.43*N(vec3(air*.11,3.8,7.2));
     float phase=4.5*span-air*.229+2.7*eddy+.72*snap;
     float corner=clamp((flag.y-4.)/8.,-.65,.65);
     float len=13.45+2.15*tension+.83*cos(phase)+.8*snap+corner*(1.4*sin(phase)+snap);
     float u=clamp(flag.x/len,0.,1.);
     float tip=u*u;
     float fold=sin(phase)+.31*sin(phase*1.72+3.1*lift);
     float lash=sin(phase*2.36+3.8*snap+1.5*corner);
     float top=u*(2.45-3.1*tension+4.7*lift)+(1.86-.94*tension)*u*fold
               +tip*(.52+.72*abs(snap))*lash;
     float v=(flag.y-top)/(8.1+u*(.65*cos(phase)+.62*snap));
     float inside=min(min(flag.x,len-flag.x),min(v,1.-v)*8.);
     float aa=max(.48,.52*fwidth(flag.x));
     float cloth=smoothstep(-aa,aa,inside);
     float crossDist=abs(abs(v-.5)-abs(u-.5));
     float blur=clamp(aa*.10,.045,.14);
     float crossMask=1.-smoothstep(.119-blur,.119+blur,crossDist);
     vec3 textile=mix(vec3(.94,.89,.82),vec3(.053,.192,.356),crossMask);
     textile*=.85+.14*cos(phase)+.075*tip*lash;
     color=mix(color,textile,cloth);
   }
   result=vec4(color,1.);
 }`
 const program=gl.createProgram()
 for(const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=name=>gl.getUniformLocation(program,name)
 let seed=381
 const bytes=Uint8Array.from({length:64**3},()=>{seed=seed*16807%2147483647;return seed&255})
 gl.bindTexture(gl.TEXTURE_3D,gl.createTexture())
 gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,bytes)
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.activeTexture(gl.TEXTURE1)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT)
 gl.uniform1i(loc('image'),1)
 const clock=loc('t'),stack=loc('stack'),pennant=loc('pennant')
 const markup=await (await fetch('/assets/images/aurora-layer.svg')).text()
 const ship=document.importNode(new DOMParser().parseFromString(markup,'image/svg+xml').documentElement,true)
 const group=ship.querySelector('#cruiser')
 const sky=new Image()
 sky.src='/assets/images/sky.png'
 await sky.decode()
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sky)
 gl.generateMipmap(gl.TEXTURE_2D)
 let frame,visible=false
 const scene=document.createElement('div')
 scene.className='layers'
 scene.setAttribute('aria-hidden','true')
 scene.style.cssText='position:absolute;pointer-events:none;overflow:hidden;z-index:'+(study?'0':'-2')
 for(const element of [canvas,ship])element.style.cssText='position:absolute;inset:0;width:100%;height:100%;max-width:none'
 scene.append(canvas,ship)
 function render(now){
   const t=now*.001
   const {pitch,heave,surge}=cruiserMotion(t)
   const c=Math.cos(pitch),s=Math.sin(pitch)
   const dx=990+surge-990*c+410*s,dy=410+heave-990*s-410*c
   group.setAttribute('transform','matrix('+[c,s,-s,c,dx,dy].join(' ')+')')
   function attach(location,x,y){gl.uniform2f(location,c*x-s*y+dx,s*x+c*y+dy)}
   attach(stack,1045,256)
   attach(pennant,1287,256)
   gl.uniform1f(clock,t)
   gl.drawArrays(gl.TRIANGLES,0,3)
   frame=requestAnimationFrame(render)
 }
 function play(){
   cancelAnimationFrame(frame)
   if(visible&&!document.hidden)frame=requestAnimationFrame(render)
 }
 function size(){
   const w=root.clientWidth,h=root.clientHeight,mobile=!study&&innerWidth<=720
   const scale=study?h/660:mobile?w/981:Math.max(w/1500,h/500)
   const left=study?w-1500*scale:mobile?-519*scale:(w-1500*scale)/2
   const top=study||mobile?0:(h-scale*500)/2
   Object.assign(scene.style,{left:left+'px',top:top+'px',width:1500*scale+'px',height:450*scale+'px'})
   canvas.width=Math.round(1500*scale*devicePixelRatio);canvas.height=Math.round(450*scale*devicePixelRatio)
   gl.viewport(0,0,canvas.width,canvas.height)
 }
 size()
 root.append(scene)
 new ResizeObserver(size).observe(root)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;play()}).observe(root)
 document.addEventListener('visibilitychange',play)
})()


(()=>{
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
 uniform vec4 photo;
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
   float lift=12.*(1.-exp(-x/26.))+.142*x;
   float rad=8.5+.109*x;
   float y=p.y+lift;
   if(p.x < -14. || abs(y)>rad*2.8)return vec2(0.);
   float age=max(0.,x-.55*y);
   float inlet=smoothstep(-12.,-5.,p.x)*smoothstep(-.8,1.4,-p.y+.055*x);
   float puff=x+11.*(1.-exp(-x/21.))-wind;
   float mixAir=smoothstep(0.,150.,age);
   float swell=.36*N(vec3(puff*.045,seed,t*.24));
   float bend=sin(.019*puff+t*.26)*.23+sin(.046*puff+seed)*.16;
   y+=rad*mixAir*bend;
   float radius=rad*(1.+swell);
   vec3 q=vec3(puff/25.,y/19.,seed+t*.17);
   vec2 eddy=vec2(N(q*.69),N(q*.76+3.1));
   q.xy+=eddy*(.72+mixAir);
   q.xy+=vec2(N(q*1.41),N(q*1.58+8.))*.39;
   float detail=turbulence(q*1.9);
   float d=y/radius+.48*eddy.x;
   float billow=1.-d*d+detail*(.97+.63*mixAir)+.54*eddy.y;
   float density=smoothstep(-.23,1.27,billow)*inlet;
   density*=exp(-age/221.)*(1.-smoothstep(260.,580.,age));
   density*=1.+.42*N(q*.85+3.)+.32*detail;
   float rim=smoothstep(.04,.77,-d+.54*detail)*(.35+.65*(1.-smoothstep(.15,.83,billow)));
   return vec2(density,density*rim);
 }
 void main(){
   vec2 p=vec2(865.,64.)+uv*vec2(635.,209.);
   vec2 tex=(p-photo.xy)/photo.zw;
   vec3 base=texture(image,tex).rgb;
   float wind=t*31.+2.6*sin(.75*t);
   vec2 a=plume(p-vec2(886.,249.),2.1,wind);
   vec2 b=plume(p-vec2(966.,252.),7.4,wind);
   vec2 c=plume(p-vec2(1045.,256.),15.9,wind);
   vec2 volume=.83*a+.91*b+1.12*c;
   float opacity=1.-exp(-1.96*volume.x);
   float light=volume.y/max(.001,volume.x);
   float oldX=max(0.,p.x-1045.);
   float oldY=p.y-256.+oldX*.157;
   float cover=smoothstep(1030.,1060.,p.x)*(1.-smoothstep(.5,1.45,abs(oldY)/(10.+.116*oldX)));
   float lum=dot(base,vec3(.299,.587,.114));
   float rig=1.-smoothstep(.04,.123,lum);
   float mast=1.-smoothstep(3.,7.,abs(p.x-1233.));
   float yard=1.-smoothstep(1.,3.,abs(p.y-235.+.09*(p.x-1230.)));
   float keep=max(mast,yard)*(1.-smoothstep(28.,42.,abs(p.x-1233.)))*rig;
   float erase=cover*(1.-smoothstep(.17,.43,lum));
   vec3 haze=mix(vec3(.58,.42,.33),vec3(.94,.56,.27),smoothstep(1070.,1490.,p.x));
   vec3 sky=mix(base,haze,erase*.48);
   vec3 soot=mix(vec3(.128,.116,.108),vec3(.265,.221,.19),smoothstep(980.,1510.,p.x));
   soot+=light*vec3(.57,.306,.13)*(.42+.58*smoothstep(990.,1410.,p.x));
   soot*=1.-.33*opacity;
   vec3 color=mix(sky,soot,opacity);
   float chimneys=max(1.-smoothstep(10.,14.,abs(p.x-966.)),1.-smoothstep(10.,14.,abs(p.x-1045.)));
   keep=max(keep,chimneys*smoothstep(252.,257.,p.y));
   float fade=smoothstep(0.,.07,uv.y)*(1.-smoothstep(.94,1.,uv.y));
   result=vec4(color,(1.-keep)*fade);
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
 gl.uniform1i(loc('image'),1)
 const clock=loc('t'),origin=performance.now()
 let frame,version=0,ready=false,visible=false,previous
 canvas.className='exhaust'
 canvas.setAttribute('aria-hidden','true')
 canvas.style.cssText='position:absolute;max-width:none;pointer-events:none;'+(study?'':'z-index:-1;')
 function render(now){
   gl.uniform1f(clock,(now-origin)*.001)
   gl.drawArrays(gl.TRIANGLES,0,3)
   frame=requestAnimationFrame(render)
 }
 function play(){
   cancelAnimationFrame(frame)
   if(ready&&visible&&!document.hidden)frame=requestAnimationFrame(render)
 }
 async function size(){
   const w=root.clientWidth,h=root.clientHeight,mobile=!study&&innerWidth<=720
   const scale=study?h/660:mobile?w/981:Math.max(w/1500,h/500)
   const left=study?w-1500*scale:mobile?-519*scale:(w-1500*scale)/2
   const top=study||mobile?0:(h-scale*500)/2
   Object.assign(canvas.style,{left:left+865*scale+'px',top:top+64*scale+'px',width:635*scale+'px',height:209*scale+'px'})
   canvas.width=Math.round(635*scale*devicePixelRatio);canvas.height=Math.round(209*scale*devicePixelRatio)
   gl.viewport(0,0,canvas.width,canvas.height)
   if(previous===mobile)return
   previous=mobile
   const id=++version,img=new Image()
   ready=false;play()
   img.src='/assets/images/aurora'+(mobile?'-mobile.avif':'.webp')
   await img.decode()
   if(id!==version)return
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   gl.uniform4f(loc('photo'),mobile?519:0,0,mobile?981:1500,500)
   root.append(canvas);ready=true;play()
 }
 new ResizeObserver(size).observe(root)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe(root)
 document.addEventListener('visibilitychange',play)
})()

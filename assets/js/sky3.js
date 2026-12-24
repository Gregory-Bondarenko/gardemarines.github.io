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
   float lift=8.*(1.-exp(-x/23.))+.138*x;
   float rad=9.5+.118*x;
   float y=p.y+lift;
   if(p.x < -14. || abs(y)>rad*2.8)return vec2(0.);
   float age=max(0.,x-.55*y);
   float inlet=smoothstep(-12.,-5.,p.x)*mix(smoothstep(-.8,1.4,-p.y+.055*x),1.,smoothstep(12.,42.,x));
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
   density*=exp(-age/319.)*(1.-smoothstep(323.,640.,age));
   density*=1.+.42*N(q*.85+3.)+.32*detail;
   float rim=smoothstep(.04,.77,-d+.54*detail)*(.35+.65*(1.-smoothstep(.15,.83,billow)));
   return vec2(density,density*rim);
 }
 vec3 samplePhoto(vec2 pt){
   return texture(image,(pt-photo.xy)/photo.zw).rgb;
 }
 // Reconstruct sky behind thin spars and stays before advecting the cloud field.
 vec3 background(vec2 pt){
   vec3 col=samplePhoto(pt);
   if(pt.x<535. || pt.y<100. || pt.x>1415.)return col;
   float x=pt.x,y=pt.y;
   float center=x<1050.?851.:1235.;
   float dx=abs(x-center);
   float radius=31.+smoothstep(134.,228.,y)*11.;
   float spar=(1.-smoothstep(radius*.64,radius,dx))*smoothstep(98.,105.,y);
   vec3 left=samplePhoto(vec2(center-radius-4.,y));
   vec3 right=samplePhoto(vec2(center+radius+4.,y));
   vec3 bridge=mix(left,right,smoothstep(-radius,radius,x-center));
   if(y<165.)bridge=mix(bridge,mix(samplePhoto(vec2(center-34.,y-7.)),samplePhoto(vec2(center+34.,y-7.)),smoothstep(-radius,radius,x-center)),.25);
   vec2 dy=vec2(0.,2.85);
   vec3 sides=(samplePhoto(pt+dy)+samplePhoto(pt-dy))*.5;
   vec3 across=(samplePhoto(pt+vec2(3.,0.))+samplePhoto(pt-vec2(3.,0.)))*.5;
   vec3 clean=max(across,sides);
   float lines=smoothstep(.008,.045,clean.r-col.r);
   col=mix(col,clean,lines);
   return mix(col,bridge,spar);
 }
 void main(){
   vec2 p=uv*vec2(1500.,450.);
   vec2 screen=p;
   // Rigid broadside view: pitch about the centre of flotation plus heave.
   float phase=t*1.28+.32*sin(t*.71);
   float pitch=.0069*sin(phase)+.0023*sin(2.07*t+.9);
   float heave=1.48*sin(phase-.74)+.68*sin(2.07*t);
   float surge=1.15*sin(phase+.3);
   float hullMask=smoothstep(487.,551.,p.x)*(1.-smoothstep(1430.,1496.,p.x))*smoothstep(40.,102.,p.y)*(1.-smoothstep(1425.,1439.,p.x));
   vec2 pivot=vec2(990.,410.);
   vec2 local=p-pivot-vec2(surge,heave);
   p=mix(p,pivot+mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*local,hullMask);
   vec2 tex=(p-photo.xy)/photo.zw;
   vec3 painted=texture(image,tex).rgb;
   // Screen coordinates never inherit roll. Only the silhouette samples the rigid transform.
   vec3 clear=background(p);
   vec3 localSky=max(.5*(samplePhoto(p+vec2(0.,2.))+samplePhoto(p-vec2(0.,2.))),.5*(samplePhoto(p+vec2(2.,0.))+samplePhoto(p-vec2(2.,0.))));
   float dark=max(localSky.r-painted.r,localSky.g-painted.g);
   float rigging=smoothstep(.008,.068,dark)*smoothstep(94.,105.,p.y);
   float spar=max(1.-smoothstep(1.,3.,abs(p.x-851.)),1.-smoothstep(1.,3.,abs(p.x-1234.)));
   rigging=max(rigging,spar*smoothstep(104.,110.,p.y));
   float deck=smoothstep(306.,356.,p.y)*smoothstep(548.,570.,p.x)*(1.-smoothstep(1425.,1431.,p.x));
   deck=max(deck,smoothstep(400.,405.,p.y)*smoothstep(556.,562.,p.x)*(1.-smoothstep(1426.,1429.,p.x)));
   float stacks=smoothstep(239.,252.,p.y)*smoothstep(792.,822.,p.x)*(1.-smoothstep(1049.,1079.,p.x));
   float solid=max(deck,stacks);
   float detail=(1.-smoothstep(.095,.22,painted.r))*smoothstep(104.,143.,p.y)*(1.-smoothstep(9.,42.,min(abs(p.x-851.),abs(p.x-1234.))));
   float wireZone=(1.-smoothstep(1268.,1290.,p.x))*smoothstep(563.,782.,p.x);
   wireZone=max(wireZone,smoothstep(310.,366.,p.y));
   float cut=max(detail,max(solid,rigging*wireZone));
   float cycle=fract(t/17.);
   vec2 flow=vec2(145.,-4.)*(1.-.6*smoothstep(25.,245.,screen.y));
   vec3 cloudA=background(screen-flow*cycle);
   vec3 cloudB=background(screen+flow*(1.-cycle));
   vec3 moving=mix(cloudA,cloudB,smoothstep(.05,.95,cycle));
   float low=1.-smoothstep(142.,213.,screen.y);
   float openSky=1.-smoothstep(525.,735.,screen.x);
   float east=smoothstep(1265.,1380.,screen.x)*(1.-smoothstep(165.,235.,screen.y));
   float travel=max(low,max(openSky,east)*(1.-smoothstep(244.,323.,screen.y)));
   vec3 backdrop=mix(background(screen),samplePhoto(screen),smoothstep(1264.,1280.,screen.x));
   float oldPennant=(1.-smoothstep(6.,9.,abs(screen.x-1294.)))*(1.-smoothstep(4.,6.,abs(screen.y-261.)));
   backdrop=mix(backdrop,samplePhoto(vec2(1305.,screen.y)),oldPennant);
   vec3 fixedSky=mix(backdrop,moving,travel);
   vec3 base=mix(fixedSky,painted,cut);
   // Integral of the same gust speed that drives the cloth.
   float wind=t*31.+4.8*sin(.75*t)+1.4*sin(1.7*t);
   vec2 volume=vec2(0.);
   if(p.x>1030.)volume=1.48*plume(p-vec2(1045.,256.),15.9,wind);
   float opacity=1.-exp(-1.96*volume.x);
   float light=volume.y/max(.001,volume.x);
   float oldX=max(0.,screen.x-1045.);
   float oldY=screen.y-256.+oldX*.157;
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
   // Two soft cloud strata move through the sunset light. Preserve dark rigging.
   float upper=1.-smoothstep(185.,338.,screen.y);
   float skyMask=upper*smoothstep(.058,.24,lum)*(1.-smoothstep(.76,.97,lum));
   vec3 drift=vec3((screen.x-t*8.6)/138.,(screen.y+.069*screen.x)/54.,t*.012);
   float cloudMass=turbulence(drift+vec3(0.,0.,3.));
   float veil=turbulence(vec3((screen.x-t*4.4)/78.,(screen.y+.035*screen.x)/22.,4.+.009*t));
   float shade=clamp( .28*cloudMass+.13*veil,-.18,.19);
   color*=1.+shade*skyMask*(1.-opacity)*(1.-cut);
   float alpha=1.-keep;
   // A pinned fly with two travelling folds. The cross follows material coordinates.
   vec2 flag=p-vec2(1287.4,256.6);
   if(flag.x>-.6 && flag.x<18. && abs(flag.y-4.)<9.){
     float gust=3.6*cos(.75*t)+2.38*cos(1.7*t);
     float len=14.8+.65*sin(1.9*t)+gust*.09;
     float u=clamp(flag.x/len,0.,1.);
     float phase=7.6*u-wind*.237;
     float flutter=sin(phase)+.36*sin(phase*1.93+u*1.1);
     float top=u*(1.55*flutter+.65*sin(2.4*t)-.14*gust+.45);
     float v=(flag.y-top)/(8.1+.68*u*cos(phase));
     float inside=min(min(flag.x,len-flag.x),min(v,1.-v)*8.);
     float aa=max(.46,.52*fwidth(flag.x));
     float cloth=smoothstep(-aa,aa,inside);
     float crossDist=abs(abs(v-.5)-abs(u-.5));
     float crossMask=1.-smoothstep(.077,.163,crossDist);
     vec3 textile=mix(vec3(.94,.89,.82),vec3(.053,.192,.356),crossMask);
     textile*=.85+.14*cos(phase)+.065*sin(phase*2.);
     vec3 clearSky=texture(image,(vec2(1306.,p.y)-photo.xy)/photo.zw).rgb;
     float oldFlag=smoothstep(-.4,.75,flag.x)*(1.-smoothstep(11.,13.,flag.x))*(1.-smoothstep(3.9,5.25,abs(flag.y-4.)));
     vec3 behind=mix(base,clearSky,oldFlag);
     float absorption=clamp(9.*max(opacity,erase),0.,1.);
     vec3 under=mix(behind,mix(mix(behind,haze,erase*.48),soot,opacity),absorption);
     float mask=max(oldFlag,smoothstep(.0,.12,cloth));
     color=mix(mix(base,color,alpha),mix(under,textile,cloth),mask);
     alpha=1.;
   }
   vec3 scene=mix(base,color,alpha);
   result=vec4(scene,1.-smoothstep(426.,448.,screen.y));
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
 const clock=loc('t'),origin=0
 let frame,version=0,ready=false,visible=false,previous
 canvas.className='exhaust'
 canvas.setAttribute('aria-hidden','true')
 canvas.style.cssText='position:absolute;max-width:none;pointer-events:none;'+(study?'z-index:0;':'z-index:-2;')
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
   Object.assign(canvas.style,{left:left+'px',top:top+'px',width:1500*scale+'px',height:450*scale+'px'})
   canvas.width=Math.round(1500*scale*devicePixelRatio);canvas.height=Math.round(450*scale*devicePixelRatio)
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



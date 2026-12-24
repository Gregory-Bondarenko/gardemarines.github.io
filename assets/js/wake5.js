(()=>{
const host=document.querySelector('.opening'),study=host.hasAttribute('data-study')
const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:true})
if(!gl)return
canvas.className='ocean'
if(study)canvas.style.zIndex='1'
const vertex=`#version 300 es
precision highp float;
uniform float time;
uniform vec3 frame;
out vec3 world;
out vec2 slope;
out float compression;
out vec2 exposure;

const float f=1110.;
void main(){
 int ix=gl_VertexID%901, iy=gl_VertexID/901;
 float u=float(ix)/900., v=float(iy)/320.;
 float d=.7+v*v*(frame.z-405.+100.);
 float z=4600./d;
 vec2 p=vec2((frame.x+(u*1.14-.07)*frame.y-750.)/f,1.)*z;
 vec2 ship=p;
 p.x-=time*4.25;
 vec3 offset=vec3(0.);
 slope=vec2(0.);compression=0.;
 // Irregular directional spectrum with a secondary cross swell.
 vec3 heights=vec3(0.);
 const vec3 steps=vec3(.88,2.7,6.6);
 float breaking=0.;
 for(int i=0;i<30;i++){
   float n=float(i);
   float k=.297*exp(.145*n)*(.99+.05*sin(17.7*n));
   float a=.83+.69*sin(n*2.39)+.38*cos(n*8.15);
   if(i%5==1)a=-.57+.38*cos(n*1.1);
   vec2 dir=vec2(cos(a),sin(a));
   float phase=k*dot(p,dir)-sqrt(9.81*k)*time+n*n*2.153;
   float strength=(.068+.019*cos(4.7*n))*exp(-.04*n)*(1.-smoothstep(.85,3.8,k*z/f));
   float s=sin(phase),c=cos(phase);
   offset+=vec3(-dir*s,c)*strength/k;
   compression+=strength*c;
   slope-=strength*dir*s;
   // Heights along the incoming light ray, measured from this crest.
   heights+=strength/k*cos(phase+steps*k*dot(dir,vec2(.524,.852)));
   breaking+=strength*(c-.36*s)*(1.-smoothstep(4.,15.,k));
 }
 vec3 obstruction=(heights-offset.z)/steps;
 exposure=vec2(1.-smoothstep(.005,.145,max(obstruction.x,max(obstruction.y,obstruction.z))),breaking);
 // Hull travels to the left. Project two divergent ridges from the shoulders.
 // At z=289 m the bow and stern project to x=562 and x=1425.
 float astern=ship.x+49.;
 float gap=289.-ship.y;
 if(gap > -12. && gap<140. && astern > -12.){
   for(int i=0;i<2;++i){
     float run=astern-float(i)*225.;
     float spread=max(0.,run)*.354;
     float width=2.2+spread*.142;
     float dist=(gap-spread)/width;
     float envelope=exp(-dist*dist*.75)*smoothstep(-10.,5.,run)*exp(-max(0.,run)/92.);
     float amp=(i==0?.86:.54)*envelope;
     float phase=dist*2.45+.32*sin(run*.38-time*1.12);
     offset.z+=amp*cos(phase);
     slope+=vec2(.354,1.)*amp*(sin(phase)*2.45+1.5*dist*cos(phase))/width;
     compression+=.18*amp*cos(phase);
   }
 }
 world=vec3(p.x+offset.x,offset.z,p.y+offset.y);
 float depth=world.z;
 vec2 screen=vec2(750.+f*(world.x+time*4.25)/depth,405.+(4600.-f*world.y)/depth);

 gl_Position=vec4((screen.x-frame.x)/frame.y*2.-1.,1.-2.*(screen.y-385.)/(frame.z-385.),1.-16./depth,1.)*depth;
}`
const fragment=`#version 300 es
precision highp float;
uniform float time;
uniform vec3 frame;
uniform sampler2D grain;
uniform vec4 motion;
uniform float seaLevel;
uniform vec2 size;
in vec3 world;
in vec2 slope;
in float compression;
in vec2 exposure;

out vec4 outColor;
float noise(vec2 p){return texture(grain,p/256.).r;}
float sq(float x){return x*x;}
void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec2 pixel=vec2(frame.x+frame.y*uv.x,frame.z-(frame.z-385.)*uv.y);
 float x=pixel.x,y=pixel.y;
 float pitch=motion.x,heave=motion.y,surge=motion.z;
 float stem=562.+surge;
 float bow=smoothstep(stem-6.,stem+6.,x)*(1.-smoothstep(1424.+surge,1428.+surge,x));
 float run=max(0.,x-stem);
 float swell=1.24*sin(.047*x-time*1.29)+.82*sin(.088*x-time*1.85)+.53*sin(.195*x-time*3.66);
 float immersion=heave+pitch*(x-990.);
 float impact=.25+.87*motion.w;
 swell-=seaLevel*exp(-run/140.);
 float waveFront=x-stem;
 float bowPulse=impact*exp(-abs(waveFront-7.)/18.);
 float chop=noise(vec2(waveFront*.16-3.1*time,1.3*time))-.5;
 float hullLine=420.+min(immersion-.85,swell)-bowPulse*(6.7+2.35*chop)-smoothstep(-1.,15.,x-stem)*exp(-run/40.)*(1.6+.77*swell);
 float edge=mix(405.,hullLine,bow);
 // Allow the spray to cross the hull silhouette.
 if(y<edge && (abs(x-stem)>36. || y<391.))discard;
 vec2 p=world.xz;
 float dist=world.z;
 vec3 view=normalize(vec3(-(x-750.)/1110.,(y-405.)/1110.,-1.));
 vec2 grad=slope;
 float amp=.047+.033*noise(p*.23-time*.15);
 vec2 q=p*2.65;
 for(int j=0;j<5;j++){
   vec2 tc=(q+vec2(-1.3,.61)*time*(float(j)+1.))/256.;
   grad+=(texture(grain,tc).gb-.5)*amp*2.;
   amp*=.88;q=mat2(1.71,1.22,-1.22,1.71)*q;
 }
 vec3 n=normalize(vec3(-grad.x,1.-compression*.76,-grad.y));
 vec3 r=reflect(-view,n);
 float h=max(.0,r.y);
 float fr=.025+.975*pow(1.-clamp(dot(view,n),0.,1.),5.);
 vec3 sun=normalize(vec3(.616,.057,1.));
 float hot=exp(-sq((x-1434.)/198.));
 float skyLight=exp(-h*5.)*(.018+.64*smoothstep(.22,.62,r.x))*smoothstep(530.,1470.,x);
 vec3 sky=mix(vec3(.059,.060,.066),vec3(.69,.31,.12),skyLight);
 sky+=vec3(.93,.39,.09)*exp(-sq((r.x-sun.x)*6.)-h*6.);
 sky*=.47+.78*noise(r.xz*36.+r.y*17.);
 float mirror=x+grad.x*(y-405.)*1.65;
 float metal=smoothstep(540.,590.,mirror)*(1.-smoothstep(1410.,1450.,mirror))*exp(-max(0.,y-422.)*.022);
 sky=mix(sky,vec3(.012,.009,.007),metal*.94);
 vec3 deep=vec3(.004,.008,.011)*(.54+max(0.,world.y)*.65);
 vec3 col=mix(deep,sky,fr*.83);
 float spec=max(dot(r,sun),0.);
 float glitter=pow(spec,750.)*3.+pow(spec,74.)*.19;
 col+=vec3(1.,.51,.155)*glitter*hot*(.18+.82*exposure.x)*(1.-metal*.9);
 col+=vec3(.026,.054,.047)*smoothstep(.1,.45,compression)*(.4+hot);
 col*=mix(.67,1.08,exposure.x)*(.86+.14*smoothstep(-.5,.1,world.y));
 float side=max(x-550.,0.);
 float wakeY=419.+side*.054;
 float wake=exp(-sq((y-wakeY-3.*sin(x*.06-time*2.))/(3.+side*.032)))*exp(-side*.005)*smoothstep(515.,555.,x);
 float wash=exp(-abs(y-edge)*.32)*bow;
 float aft=exp(-sq((y-420.)/6.))*smoothstep(1410.,1430.,x);
 float trail=noise(p*.56)+.55*noise(p*2.)+.27*noise(p*7.);
 float foam=smoothstep(1.25,1.72,trail+.46*wake+.24*wash+.38*aft+compression*.65);
 col=mix(col,vec3(.64,.55,.44)*(.65+.45*hot),foam*min(1.,wake+wash+aft+smoothstep(.31,.53,compression)));
 // Sparse whitecaps, torn apart by smaller eddies on the lee face.
 vec2 drift=p-vec2(.57,.34)*time;
 float bubbles=.5*noise(drift*2.1)+.32*noise(drift*6.37)+.18*noise(drift*19.);
 float crest=smoothstep(.285,.445,exposure.y+.084*(noise(drift*.81)-.5));
 float lace=smoothstep(.54,.87,bubbles+.21*crest);
 float holes=smoothstep(.22,.72,.68*noise(drift*12.7)+.32*noise(drift*30.));
 float cap=crest*(.055+.84*lace)*(.35+.65*holes)*(1.-smoothstep(115.,320.,dist));
 vec3 froth=mix(vec3(.085,.096,.105),vec3(.58,.47,.36),exposure.x);
 col=mix(col,froth,cap);
 col=mix(col,vec3(.012,.012,.014)+hot*vec3(.55,.21,.03),smoothstep(245.,960.,dist));
 col=pow(col/(1.+col),vec3(.49));
 // White water is generated at the stem and carried aft. Its lifetime and
 // width increase as it mixes with the turbulent boundary layer.
 if(y<475. && x>495.){

   float aftRun=max(x-1419.,0.);
   float churn=noise(vec2(x*.111-time*1.85,y*.36))-.5;
   float fleck=noise(vec2(x*.37-time*4.4,y*.82))-.5;
   float seams=churn+.72*fleck;
   float waterline=hullLine+1.5;
   float hull=smoothstep(535.,562.,x)*(1.-smoothstep(1419.,1432.,x));
   float contact=exp(-abs(y-waterline-1.-churn)*.39)*hull;
   col*=1.-.33*exp(-abs(y-waterline)*.104)*hull;
   float v=run*.35355/1110.;
   float ridge=419.5+16.*v/max(.2,1.-v)+7.*(1.-exp(-run/55.));
   float trailWidth=3.1+run*.012;
   float streak=exp(-sq((y-ridge-1.6-swell-seams*2.)/trailWidth))*exp(-run/182.)*smoothstep(527.,561.,x);
   float breaker=0.;
   float prop=smoothstep(1410.,1431.,x)*exp(-sq((y-421.-swell-aftRun*.043)/(2.3+aftRun*.07)));
   float froth=clamp(breaker*1.25+.41*contact+.58*streak+.65*prop,0.,1.);
   froth*=smoothstep(-.56,.54,seams+.18*froth);
   vec3 tint=mix(vec3(.77,.715,.65),vec3(1.,.817,.54),hot);
   // Pressurised sheet at the stem; shear breaks the sheet into foam along the hull.
   float wakeAge=run/22.;
   vec2 flow=vec2(run-21.*time,y-waterline);
   float curl=noise(flow*vec2(.047,.19)+vec2(.0,.32*time))-.5;
   float bits=noise(flow*vec2(.21,.57)+curl*1.4)-.5;
   float mist=noise(flow*vec2(.63,.9)+bits*1.4)-.5;
   float airy=.82*curl+.74*bits+.44*mist;
   float w=flow.y-1.6-2.8*airy;
   float fringe=exp(-abs(w)/(2.3+1.45*sin(.033*flow.x)+.8*curl))*hull;
   float roll=exp(-sq((w-3.-sin(flow.x*.072)*2.)/(2.4+.014*run)))*exp(-wakeAge/6.)*smoothstep(stem+5.,stem+20.,x);
   // Two free-surface ridges: the stem pile-up and the outboard spilling crest.
   float along=max(0.,waveFront+12.);
   float bowY=417.7-impact*6.6*exp(-sq((waveFront-4.)/13.))+min(8.,along*.106)+swell*.57;
   float relief=airy*1.7+chop;
   float wedge=smoothstep(-18.,1.,waveFront+relief*2.)*exp(-along/68.);
   float sheet=wedge*exp(-sq((y-bowY-relief)/(1.9+.023*along)))*(1.+impact);
   float curlOver=exp(-sq((y-bowY-3.-relief*1.4)/(1.4+along*.024)))*wedge;
   float shadow=exp(-sq((y-bowY-5.)/2.5))*wedge;
   col*=1.-.46*shadow;
   float stream=exp(-sq((y-419.-aftRun*.056-4.*airy)/(3.5+aftRun*.11)))*smoothstep(1415.,1432.,x);
   float bowWash=exp(-abs(w-1.)/3.)*hull*exp(-run/175.);
   float slap=smoothstep(.15,1.,-.53*swell+.26*curl)*fringe;
   float white=fringe*.39+roll*.38+sheet*.83+stream*.93+streak*.62+curlOver*.9+bowWash*.44+slap*.52;
   float oceanFoam=smoothstep(.04,1.14,white+airy*.91)*min(1.,white*1.55);
   col=mix(col,tint,clamp(max(froth,oceanFoam)*(.88+.21*mist),0.,1.));
 }
 float alpha=smoothstep(edge,edge+1.5,y);
 outColor=vec4(col,alpha);
}`
const program=gl.createProgram()
for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
 const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
 gl.attachShader(program,shader)
}
gl.linkProgram(program)
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
gl.useProgram(program)
let seed=123
const bytes=Uint8Array.from({length:256*256*4},()=>{seed=seed*16807%2147483647;return seed&255})
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
gl.generateMipmap(gl.TEXTURE_2D)
const indices=new Uint32Array(900*320*6)
for(let i=0;i<900*320;i++){
 const a=i+Math.floor(i/900)
 indices.set([a,a+901,a+1,a+1,a+901,a+902],i*6)
}
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
gl.enable(gl.DEPTH_TEST)
const loc=name=>gl.getUniformLocation(program,name),clock=loc('time')
function resize(){
 const w=host.clientWidth,h=host.clientHeight
 let mobile=innerWidth<=720
 let span=study?(matchMedia('(max-aspect-ratio:1/1)').matches?980:1500):mobile?981:w/Math.max(w/1500,h/500)
 let start=study?1500-span:mobile?519:(1500-span)/2
 let end=study?660:mobile?500:250+h*span/(2*w)
 let tall=(end-385)*w/span
 canvas.width=Math.round(w*Math.min(devicePixelRatio,2));canvas.height=Math.round(tall*canvas.width/w)
 canvas.style.height=tall+'px'
 if(!study&&mobile)canvas.style.top=385*w/span+'px'
 else canvas.style.top='auto'
 gl.viewport(0,0,canvas.width,canvas.height)
 gl.uniform3f(loc('frame'),start,span,end)
 gl.uniform2f(loc('size'),canvas.width,canvas.height)
}
const spray=document.createElement('canvas'),ctx=spray.getContext('2d')
spray.style.cssText='position:absolute;pointer-events:none;max-width:none;z-index:'+(study?'2':'-1')
spray.setAttribute('aria-hidden','true')
host.append(spray)
function placeSpray(){
 const w=host.clientWidth,h=host.clientHeight
 const mobile=!study && innerWidth<=720
 const scale=study?h/660:mobile?w/981:Math.max(w/1500,h/500)
 const left=study?w-1500*scale:mobile?-519*scale:(w-1500*scale)/2
 const top=study||mobile?0:(h-scale*500)/2
 Object.assign(spray.style,{width:1010*scale+'px',height:80*scale+'px',left:left+490*scale+'px',top:top+368*scale+'px'})
 spray.width=2020;spray.height=160
 ctx.setTransform(2,0,0,2,-980,-736)
}
new ResizeObserver(placeSpray).observe(host)
placeSpray()
// Reconstruct previous emission times so droplets keep their launch velocity across frames.
function sprayFrame(t){
 ctx.clearRect(490,368,1010,80)
 const tick=Math.floor(t*28)
 for(let j=tick-33;j<=tick;j++){
   const launch=j/28
   const age=t-launch
   let state=(j*1664525+1013904223)>>>0
   function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
   const {hit,heave,pitch,surge,sea}=cruiserMotion(launch)
   const intensity=Math.min(1,hit*hit*2)
   function burst(x,y,energy,count,bow){
     for(let i=0;i<count;i++){
       let u=random(),v=random(),fine=random()
       const speed=(8+23*u)*energy
       const duration=.30+.89*u
       const vx=bow?(-14+v*32):12+v*13
       const px=x+(v-.5)*(bow?12:9)+age*vx+age*age*6
       const py=y+random()*3-age*speed+age*age*19
       if(age>=duration || py>y+3 || age<0)continue
       const opacity=(1-age/duration)*(.16+.36*fine)*Math.min(1,energy)
       const r=.38+fine*.69
       ctx.fillStyle=bow?'#fff1d9':'#f3dec4'
       ctx.globalAlpha=opacity
       ctx.beginPath();ctx.ellipse(px,py,r,r*(1+.025*Math.abs(speed-38*age)),Math.atan2(vx,speed-38*age),0,Math.PI*2);ctx.fill()
     }
   }
   const level=418.5+Math.min(heave-428*pitch,-sea)
   burst(564+surge,level-6*hit,.32+.97*intensity,4+Math.floor(20*intensity),true)
   for(let i=0;i<5;i++){
     const x=591+random()*818
     const s=1.24*Math.sin(.047*x-launch*1.29*.84)+.82*Math.sin(.088*x-launch*1.85*.84)
     const strength=-s+.26*(heave+pitch*(x-990))
     if(strength>1.06)burst(x,420+Math.min(s,heave+pitch*(x-990)),Math.min(.82,.34*strength),9,false)
   }
 }
}

let id,origin=0
function render(now){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 const t=now*.001
 sprayFrame(t)
 const {pitch,heave,surge,hit,sea}=cruiserMotion(t)
 gl.uniform4f(loc('motion'),pitch,heave,surge,hit)
 gl.uniform1f(loc('seaLevel'),sea)
 gl.uniform1f(clock,t*.84)
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0)
 id=requestAnimationFrame(render)
}
host.prepend(canvas);resize();new ResizeObserver(resize).observe(host)
new IntersectionObserver(([e])=>{cancelAnimationFrame(id);if(e.isIntersecting)id=requestAnimationFrame(render)}).observe(host)
})()



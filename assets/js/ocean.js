(()=>{
const host=document.querySelector('.opening'),study=host.hasAttribute('data-study')
const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:true})
if(!gl)return
canvas.className='ocean'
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
 p.x-=time*2.7;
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
 world=vec3(p.x+offset.x,offset.z,p.y+offset.y);
 float depth=world.z;
 vec2 screen=vec2(750.+f*(world.x+time*2.7)/depth,405.+(4600.-f*world.y)/depth);

 gl_Position=vec4((screen.x-frame.x)/frame.y*2.-1.,1.-2.*(screen.y-385.)/(frame.z-385.),1.-16./depth,1.)*depth;
}`
const fragment=`#version 300 es
precision highp float;
uniform float time;
uniform vec3 frame;
uniform sampler2D grain;
uniform float soften;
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
 float bow=smoothstep(554.,574.,x)*(1.-smoothstep(1424.,1429.,x));
 float edge=405.+bow*(15.9+1.6*sin(.026*x+time*1.6)+1.2*sin(x*.085-time*2.));
 if(y<edge)discard;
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
 float farGlint=soften*smoothstep(115.,350.,dist);
 float glitter=pow(spec,mix(750.,320.,farGlint))*mix(3.,1.18,farGlint)+pow(spec,74.)*.19;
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
 outColor=vec4(col,smoothstep(edge,edge+2.,y));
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
const toggle=document.querySelector('#compare')
const softness=loc('soften')
function setMode(original){
 gl.uniform1f(softness,original?0:1)
 if(toggle){
   toggle.textContent=original?'Версия 3 / исходная':'Версия 5 / мягкие блики'
   toggle.setAttribute('aria-pressed',String(original))
 }
}
setMode(false)
if(toggle)toggle.onclick=()=>setMode(toggle.getAttribute('aria-pressed')!=='true')
let id,origin=performance.now()
function render(now){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform1f(clock,(now-origin)*.001)
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0)
 id=requestAnimationFrame(render)
}
host.prepend(canvas);resize();new ResizeObserver(resize).observe(host)
new IntersectionObserver(([e])=>{cancelAnimationFrame(id);if(e.isIntersecting)id=requestAnimationFrame(render)}).observe(host)
})()

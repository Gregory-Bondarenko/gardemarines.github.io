(function(){
  const english = document.documentElement.lang === 'en';
  const cv = document.getElementById('radarCanvas');
  if(!cv) return;
  const ctx = cv.getContext('2d');
  const W=620, CX=310, CY=310, RMAX=268, TAU=Math.PI*2, SPEED=0.0028;

  const TIER_R={cmd:130, off:130, grd:130, cdt:130, all:130};

  const PLAYERS=[
    {nick:'egorkochman', tier:'all'},
    {nick:'MaloyGnoy', tier:'all'},
    {nick:'Leps_on_TV', tier:'all'},
    {nick:'gggk303', tier:'all'},
    {nick:'Alex_DeviL777', tier:'all'},
    {nick:'Wit163rus', tier:'all'},
    {nick:'Yaruy_K', tier:'all'},
    {nick:'PoznyakAlexDi', tier:'all'},
    {nick:'Tima-ma', tier:'all'},
    {nick:'Roman_WOW_', tier:'all'},
    {nick:'Checkmatic', tier:'all'},
    {nick:'mcbay1988', tier:'all'},
    {nick:'Alexander-VIII', tier:'all'},
    {nick:'CEPbIU_76', tier:'all'},
    {nick:'Evgeniy_Ivshin', tier:'all'},
    {nick:'Alex_Messer', tier:'all'},
    {nick:'Prado_VOD', tier:'all'},
    {nick:'Naikon71', tier:'all'},
    {nick:'F0K1CH', tier:'all'},
    {nick:'Super-zverugin', tier:'all'},
    {nick:'BaLTaZaR014', tier:'all'},
    {nick:'ZEMJI9IHUH', tier:'all'},
    {nick:'komawars', tier:'all'},
    {nick:'dimonlamo', tier:'all'},
    {nick:'RoskeA-RoBBi', tier:'all'},
    {nick:'isaev_denis', tier:'all'},
    {nick:'Dennazzz', tier:'all'},
    {nick:'Intrepids7', tier:'all'},
    {nick:'FenomenRostov', tier:'all'},
    {nick:'BursAssassin', tier:'all'},
    {nick:'ChestorQQ_RU', tier:'all'},
    {nick:'T_o_t_t_i_8', tier:'all'},
    {nick:'GOLDBERG475', tier:'all'},
    {nick:'devasator91', tier:'all'},
    {nick:'lucky292pear', tier:'all'},
    {nick:'OziBlitz', tier:'all'},
    {nick:'Artemius_od', tier:'all'},
    {nick:'aleksey_449', tier:'all'},
    {nick:'vladimir_chevere', tier:'all'},
    {nick:'sagoyakov_roman-', tier:'all', labelOffsetX:10},
    {nick:'lll_QuaZar_lll', tier:'all'},
    {nick:'Ch3ckm4t1c', tier:'all'},
    {nick:'Right2fighT-', tier:'all'},
    {nick:'Redvoin RF', tier:'all'},
    {nick:'SharOn_RU', tier:'all'}
  ];

  function norm(a){let x=a%TAU;return x<0?x+TAU:x;}

  const dots=[];
  const n=PLAYERS.length;
  const r0=124, r1=176;
  const n0=Math.ceil(n/2), n1=Math.floor(n/2);

  // Сначала раскладываем все точки по углу на одном виртуальном кольце,
  // затем чётные/нечётные разводим на r0/r1.
  // Так угловые позиции строго чередуются и группы тоже строго чередуются.
  PLAYERS.forEach((p,idx)=>{
    const inner=(idx%2===0);
    const r=inner?r0:r1;
    // Все 45 точек равномерно по углу не парами, а одной лентой
    const ang=norm(-Math.PI/2 + (idx/n)*TAU);
    const rv=r+(Math.random()-0.5)*5;
    dots[idx]={
      x:CX+rv*Math.cos(ang), y:CY+rv*Math.sin(ang),
      angle:ang, nick:p.nick, tier:'all', labelOffsetX:p.labelOffsetX ?? 0,
      bright:0, revealed:false,
      group:idx%3,
    };
  });

  // Ручные корректировки позиций
  dots.forEach(d=>{
    if(d.nick==='egorkochman'){
      const ang=d.angle+0.14;
      const r=90;
      d.x=CX+r*Math.cos(ang); d.y=CY+r*Math.sin(ang);
      d.angle=ang;
    }
    if(d.nick==='Wit163rus'){
      const ang=d.angle+0.42;
      const r=Math.hypot(d.x-CX, d.y-CY);
      d.x=CX+r*Math.cos(ang); d.y=CY+r*Math.sin(ang);
      d.angle=ang;
    }
    if(d.nick==='RoskeA-RoBBi'){
      // чуть центрее уменьшаем радиус
      const ang=d.angle;
      const r=105;
      d.x=CX+r*Math.cos(ang); d.y=CY+r*Math.sin(ang);
    }
    if(d.nick==='Wit163rus'){
      const ang=d.angle;
      const r=200;
      d.x=CX+r*Math.cos(ang); d.y=CY+r*Math.sin(ang);
      d.group=1;
    }
    if(d.nick==='Mrwhitevoron'){
      const ang=d.angle+0.18;
      const r=Math.hypot(d.x-CX, d.y-CY);
      d.x=CX+r*Math.cos(ang); d.y=CY+r*Math.sin(ang);
      d.angle=ang;
    }
    if(d.nick==='BaLTaZaR014'){
      const ang=d.angle+0.16;
      const r=Math.hypot(d.x-CX, d.y-CY);
      d.x=CX+r*Math.cos(ang); d.y=CY+r*Math.sin(ang);
      d.angle=ang;
    }
  });
  // Keep each label stationary for the entire sweep. Reserve space only
  // for contacts whose visibility windows can overlap, including fade-out.
  function layoutLabels(){
    const fontSize=compact.matches?15:12;
    ctx.save();
    ctx.font='500 '+fontSize+'px Golos, sans-serif';
    ctx.textAlign='left';
    const placed=[];
    const origin=norm(-Math.PI/2+0.7);
    const visibleArc=0.1+SPEED/0.0008;
    const contacts=dots.map(d=>{
      const m=ctx.measureText(d.nick);
      const phase=norm(d.angle-origin);
      return {d,m,width:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,
        start:d.group*TAU+(phase>TAU-0.015?0:Math.max(0,phase-0.07))};
    }).sort((a,b)=>b.width-a.width);
    for(const {d,m,width,start} of contacts){
      const h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
      const neighbors=placed.filter(p=>Math.abs(p.start-start)<visibleArc);
      const markers=contacts.filter(p=>p.d!==d && Math.abs(p.start-start)<visibleArc);
      const right=d.x>CX, below=d.y>CY;
      let best=null;
      for(let shift=0;shift<=W;shift+=4){
        if(best && shift>best.score+24)break;
        for(const y of shift?[d.y+shift,d.y-shift]:[d.y]){
          const dy=Math.abs(y-CY)+h/2;
          if(dy>=254)continue;
          const room=Math.sqrt(254**2-dy**2)-width/2;
          if(room<0)continue;
          for(const side of [1,-1,0]){
            const x=Math.max(CX-room,Math.min(CX+room,d.x+side*(width/2+9)));
            if(Math.abs(x-d.x)<width/2+7 && shift<h/2+6)continue;
            if(neighbors.some(p=>Math.abs(x-p.x)<(width+p.width)/2+13 && Math.abs(y-p.y)<(h+p.h)/2+10))continue;
            // Keep every visible contact clear of other players' text.
            if(markers.some(p=>Math.abs(x-p.d.x)<width/2+10 && Math.abs(y-p.d.y)<h/2+10))continue;
            const score=Math.hypot(Math.max(0,Math.abs(x-d.x)-width/2),shift)
              +(side===(right?1:-1)?0:side===0?4:8)+((y>d.y)===below?0:3);
            if(!best||score<best.score)best={x,y,width,h,start,score};
          }
        }
      }
      placed.push(best);
      d.label={tx:best.x-width/2+m.actualBoundingBoxLeft,ty:best.y-h/2+m.actualBoundingBoxAscent};
    }
    ctx.restore();
  }

  let sweep=norm(-Math.PI/2+0.7), totalAngle=0;
  const TOTAL=4;

  function reset(){
    totalAngle=0; sweep=norm(-Math.PI/2+0.7);
    dots.forEach(d=>{d.bright=0;d.revealed=false;});
  }

  const scale=Math.min(2,window.devicePixelRatio || 1);
  const plate=document.createElement('canvas');
  cv.width=cv.height=plate.width=plate.height=Math.round(W*scale);
  ctx.scale(scale,scale);
  const dial=plate.getContext('2d');
  dial.scale(scale,scale);
  dial.translate(CX,CY);
  function paintDial(){
    dial.clearRect(-CX,-CY,W,W);
    const shade=dial.createRadialGradient(0,0,0,0,0,RMAX);
    shade.addColorStop(0,'#26231b');
    shade.addColorStop(1,'#151512');
    for(const r of [268,224,166,108,52]){
      dial.beginPath();
      dial.arc(0,0,r,0,TAU);
      if(r===268){dial.fillStyle=shade;dial.fill()}
      dial.strokeStyle=r===268?'#ab8b50':'#484131';
      dial.lineWidth=r===268?1.2:.75;
      dial.stroke();
    }
    dial.save(); for(let i=0;i<120;i++){
      if(i) dial.rotate(TAU/120);
      const major=i%15===0;
      if(major){
        dial.beginPath();dial.moveTo(0,-8);dial.lineTo(0,-257);
        dial.strokeStyle='#403a2d';dial.lineWidth=.8;dial.stroke();
      }
      dial.beginPath();dial.moveTo(0,-273);
      dial.lineTo(0,major?-285:i%5===0?-281:-276);
      dial.strokeStyle=major?'#eac16e':'#8c754b';dial.lineWidth=major?2:1;
      dial.stroke();
    }
    dial.restore(); dial.font='600 15px Spectral, Georgia, serif';
    dial.fillStyle='#eac16e';dial.textAlign='center';dial.textBaseline='middle';
    dial.fillText(english ? 'N' : 'С',0,-296);dial.fillText(english ? 'S' : 'Ю',0,296);
    dial.fillText(english ? 'W' : 'З',-296,0);dial.fillText(english ? 'E' : 'В',296,0);
    dial.font='500 12px Golos, sans-serif';
    dial.fillStyle='#beaa81';
    for(let deg=30;deg<360;deg+=30){
      if(deg%90===0)continue;
      const a=deg*TAU/360;
      dial.fillText(deg+'°',Math.sin(a)*297,-Math.cos(a)*297);
    }
    dial.beginPath();
    dial.moveTo(-5,-256);dial.lineTo(0,-267);dial.lineTo(5,-256);
    dial.fillStyle='#eac16e';dial.fill();
    dial.beginPath();dial.arc(0,0,9,0,TAU);dial.strokeStyle='#a78b50';dial.stroke();
    dial.beginPath();dial.arc(0,0,3,0,TAU);dial.fill();
  }
  paintDial();
  document.fonts.ready.then(paintDial);
  function drawBg(){
    ctx.clearRect(0,0,W,W);
    ctx.drawImage(plate,0,0,W,W);
  }

  const trail=Math.PI*.55;
  const fan=ctx.createConicGradient(-trail,0,0);
  fan.addColorStop(0,'rgba(234,193,110,0)');
  fan.addColorStop(trail/TAU*.5,'rgba(234,193,110,.035)');
  fan.addColorStop(trail/TAU,'rgba(234,193,110,.23)');
  function drawSweep(){
    ctx.save();
    ctx.translate(CX,CY);
    ctx.rotate(sweep);
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,RMAX,-trail,0);
    ctx.fillStyle=fan;ctx.fill();
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(RMAX,0);
    ctx.strokeStyle='#eac16e';ctx.lineWidth=1.2;ctx.stroke();
    ctx.restore();
  }

  const compact=matchMedia("(max-width: 720px)");
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function drawDots(){
    dots.forEach(d=>{
      const a=d.bright;
      if(a<0.01)return;
      ctx.save();ctx.globalAlpha=a*0.15;
      ctx.beginPath();ctx.arc(d.x,d.y,12,0,TAU);
      ctx.fillStyle='#eac16e';ctx.fill();ctx.restore();
      ctx.save();ctx.globalAlpha=a;
      ctx.beginPath();ctx.arc(d.x,d.y,3,0,TAU);
      ctx.fillStyle='#eac16e';ctx.fill();ctx.restore();
      if(a<0.08)return;
      ctx.font=compact.matches?"500 15px Golos, sans-serif":"500 12px Golos, sans-serif";
      const {tx,ty}=d.label;
      ctx.save();ctx.globalAlpha=a*0.92;
      ctx.fillStyle='#f7e6bd';
      ctx.textAlign="left";ctx.fillText(d.nick,tx,ty);
      ctx.restore();
    });
  }

  let frameId = null;
  function tick(){
    sweep=norm(sweep+SPEED);
    totalAngle+=SPEED;
    if(totalAngle>=TAU*TOTAL+0.01){reset();return;}

    const passes=totalAngle/TAU;
    dots.forEach(d=>{
      const lo=d.group, hi=d.group+1;
      const canReveal=passes>=lo&&passes<hi;
      const diff=norm(d.angle-sweep);
      const onBeam=diff<0.07||diff>TAU-0.015;

      if(onBeam&&canReveal&&!d.revealed){ d.revealed=true; }

      if(d.revealed){
        if(onBeam&&canReveal) d.bright=Math.min(1,d.bright+0.08);
        else                  d.bright=Math.max(0,d.bright-0.0008);
      }
    });

  }

  // Preserve the original 60 Hz simulation. Batch two ticks per mobile paint.
  const tickMs = 1000 / 60;
  let last = null;
  function frame(now){
    frameId = requestAnimationFrame(frame);
    const interval = compact.matches ? 2 : 1;
    if (last === null) last = now - interval * tickMs;
    const steps = Math.floor((now - last + 0.1) / tickMs);
    if (steps < interval) return;
    last += steps * tickMs;
    for (let i = 0; i < Math.min(steps, 6); i++) tick();
    drawBg();drawSweep();drawDots();
  }

  let visible = false;
  function syncRadar(){
    if (motion.matches || !visible) {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
      last = null;
    } else if (frameId === null) {
      frameId = requestAnimationFrame(frame);
    }
  }
  function refreshLayout(){
    if (!motion.matches) {
      layoutLabels();
      return;
    }
    // Fit three columns within the dial, without relying on sweep timing.
    drawBg();
    ctx.save();
    ctx.font='500 15px Golos, sans-serif';
    ctx.fillStyle='#f7e6bd';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    const rows=Math.ceil(dots.length/3);
    const step=Math.min(19,266/Math.max(1,rows-1));
    dots.forEach((d,i)=>{
      const x=CX+(Math.floor(i/rows)-1)*138;
      const y=CY+(i%rows-(rows-1)/2)*step;
      ctx.fillText(d.nick,x,y,130);
    });
    ctx.restore();
  }
  compact.addEventListener('change', refreshLayout);
  motion.addEventListener('change', () => { syncRadar(); refreshLayout(); });
  refreshLayout();
  document.fonts.load('500 15px Golos').then(refreshLayout, refreshLayout);
  document.fonts.ready.then(refreshLayout);
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    syncRadar();
  }).observe(cv);
})();

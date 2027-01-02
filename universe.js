/* AInventor — the shared living universe. One world across every page: an ambient dark cosmos
   behind the content, breathing slow, rippling, light dripping off the ring. Fails safe. */
(function(){
  "use strict";
  try{
    try{var _gs=document.createElement("style");_gs.textContent="a{color:#8a8d95}a:hover,a:focus-visible{color:#bcbfc6}nav a,footer a{color:#777a82}"+"html,body{background:#050506!important}"+":root{--bg:#050506!important;--bg-void:#050506!important;--accent:#a9abb1!important;--text:#aeb0b6!important;--text-primary:#aeb0b6!important;--fg:#aeb0b6!important;--bg-surface:rgba(14,15,18,0.62)!important;--bg-panel:rgba(12,13,15,0.6)!important;--panel:rgba(14,15,18,0.62)!important;--panel2:rgba(18,19,22,0.55)!important;--line:rgba(176,178,184,0.08)!important;--border:rgba(176,178,184,0.1)!important}"+"section,article,.panel,.card,.box,.tile,.shard,.module{background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}*,section,article,.panel,.card,.box,.tile,.shard,.module,.sec,.record,.hmap,details,summary,figure,header,nav,footer,.snapshot,.tiles,.tile,.bar,main,dl,dt,dd{border:none!important;outline:none!important;box-shadow:none!important}table,td,th,tr,thead,tbody{border:none!important}"+"#universe{opacity:0.72!important}"+"body,p,li,td,th,nav,footer,summary,button,input,textarea,select,.note{font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif!important;letter-spacing:.01em}"+"h1,h2,h3,h4,.lede,.hlede,.fsky-lede,.wlede,[class*='readout']{font-family:'Cormorant Garamond',Georgia,serif!important}"+"code,pre,kbd,samp{font-family:ui-monospace,'SFMono-Regular',Menlo,monospace!important}"+"body *{background-color:transparent!important}"+"#willow,#field,#rangescope,#bow,#evotimeline,#swarmfield{-webkit-mask-image:radial-gradient(ellipse 94% 92% at 50% 50%,#000 62%,transparent 100%);mask-image:radial-gradient(ellipse 94% 92% at 50% 50%,#000 62%,transparent 100%)}";(document.head||document.documentElement).appendChild(_gs);}catch(_e){}
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    var cv=document.getElementById("universe"); if(!cv) return;
    var ctx=cv.getContext("2d"); if(!ctx) return;
    var W=0,H=0,DPR=1,cx=0,cy=0,lastW=-1;
    var power=0.13, shown=0.13, stars=[], neb=[], ripples=[], branches=[], drips=[];
    var lastSpawn=0,lastBranch=0,lastDrip=0,pulse=0,last=performance.now();
    function resize(){
      var w=cv.clientWidth; if(lastW>0 && Math.abs(w-lastW)<2) return; lastW=w;
      DPR=Math.min(window.devicePixelRatio||1,2);W=w;H=cv.clientHeight;
      cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);
      cx=W*0.78;cy=H*0.4;build();
    }
    function build(){
      stars=[];var n=Math.round((W*H)/6400);
      for(var i=0;i<n;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.0+0.2,a:Math.random()*0.45+0.12,tw:Math.random()*6.28,sp:Math.random()*0.7+0.2});
      neb=[{x:W*0.8,y:H*0.3,r:Math.max(W,H)*0.5,c:[34,34,40]},{x:W*0.25,y:H*0.75,r:Math.max(W,H)*0.45,c:[26,27,32]},{x:W*0.8,y:H*0.42,r:Math.max(W,H)*0.26,c:[44,43,42]}];
    }
    function baseR(){return Math.min(W,H)*(0.05+0.075*shown);}
    function ripple(strong){ripples.push({r:baseR()*1.15,a:strong?0.7:0.4,w:strong?1.8:1.1,v:0.8+1.3*shown+(strong?0.6:0)});if(ripples.length>50)ripples.shift();}
    function branch(){branches.push({ang:Math.random()*6.283,len:0,maxLen:Math.min(W,H)*(0.16+0.34*shown),a:0,speed:2+3*shown,wob:(Math.random()-0.5)*0.5,born:performance.now()});if(branches.length>30)branches.shift();}
    function drip(){var ang=Math.PI*0.22+Math.random()*Math.PI*0.56,R=baseR();drips.push({x:cx+Math.cos(ang)*R*1.04,y:cy+Math.sin(ang)*R*1.04,vy:0.12+Math.random()*0.2,a:0,len:0,life:0,max:Math.min(W,H)*(0.1+0.2*shown)});if(drips.length>22)drips.shift();}
    function frame(now){
      var dt=Math.min(0.05,(now-last)/1000);last=now;shown+=(power-shown)*0.05;
      ctx.clearRect(0,0,W,H);ctx.globalAlpha=0.7;
      for(var i=0;i<neb.length;i++){var b=neb[i],g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r);var al=(0.022+0.035*shown)*(i===2?(0.5+0.5*pulse):1);g.addColorStop(0,"rgba("+b.c[0]+","+b.c[1]+","+b.c[2]+","+al+")");g.addColorStop(1,"rgba("+b.c[0]+","+b.c[1]+","+b.c[2]+",0)");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
      for(var s=0;s<stars.length;s++){var st=stars[s];var tw=reduce?1:(0.6+0.4*Math.sin(now*0.001*st.sp+st.tw));ctx.globalAlpha=0.7*st.a*tw*(0.5+0.5*shown);ctx.fillStyle="#d2d4da";ctx.beginPath();ctx.arc(st.x,st.y,st.r,0,6.2832);ctx.fill();}
      ctx.globalAlpha=0.7;
      for(var r=ripples.length-1;r>=0;r--){var rp=ripples[r];rp.r+=rp.v*dt*30;rp.a*=0.985;if(rp.a<0.02){ripples.splice(r,1);continue;}ctx.beginPath();ctx.arc(cx,cy,rp.r,0,6.2832);ctx.lineWidth=rp.w;ctx.strokeStyle="rgba(198,200,208,"+rp.a+")";ctx.stroke();}
      for(var bi=branches.length-1;bi>=0;bi--){var bb=branches[bi];bb.len+=bb.speed*dt*30;bb.a=Math.min(0.6,bb.a+dt*2.2);var life=(now-bb.born)/1000;if(life>2.4)bb.a*=0.92;if(bb.len>bb.maxLen&&bb.a<0.03){branches.splice(bi,1);continue;}ctx.save();ctx.translate(cx,cy);ctx.rotate(bb.ang);ctx.beginPath();ctx.moveTo(baseR()*1.05,0);for(var sp=1;sp<=10;sp++){var f=sp/10,x=baseR()*1.05+bb.len*f,y=Math.sin(f*6+bb.wob*6+now*0.002)*bb.len*0.06*f;ctx.lineTo(x,y);}ctx.strokeStyle="rgba(190,192,200,"+(bb.a*0.7)+")";ctx.lineWidth=1;ctx.stroke();ctx.restore();}
      for(var di=drips.length-1;di>=0;di--){var d=drips[di];d.vy+=0.012*dt*30;d.y+=d.vy*dt*30;d.len=Math.min(d.max,d.len+d.vy*dt*30);d.life+=dt;d.a=d.life<0.7?Math.min(0.5,d.a+dt*1.1):d.a-dt*0.4;if(d.a<=0.02&&d.life>0.7){drips.splice(di,1);continue;}var dg=ctx.createLinearGradient(d.x,d.y-d.len,d.x,d.y);dg.addColorStop(0,"rgba(196,198,206,0)");dg.addColorStop(1,"rgba(200,202,210,"+Math.max(0,d.a)+")");ctx.strokeStyle=dg;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(d.x,d.y-d.len);ctx.lineTo(d.x,d.y);ctx.stroke();ctx.fillStyle="rgba(206,208,216,"+Math.max(0,d.a*0.8)+")";ctx.beginPath();ctx.arc(d.x,d.y,1.4,0,6.2832);ctx.fill();}
      var R=baseR();var slow=0.5+0.5*Math.sin(now*0.00046);var beat=0.5+0.5*Math.sin(now*0.00046*1.4+1);pulse=reduce?0.5:(0.8*slow+0.2*beat);var glow=R*(1.7+0.4*pulse+0.6*shown);
      var hg=ctx.createRadialGradient(cx,cy,R*0.9,cx,cy,glow);hg.addColorStop(0,"rgba(120,122,130,"+(0.14+0.16*pulse)+")");hg.addColorStop(0.5,"rgba(70,72,80,"+(0.04+0.05*pulse)+")");hg.addColorStop(1,"rgba(70,72,80,0)");ctx.fillStyle=hg;ctx.beginPath();ctx.arc(cx,cy,glow,0,6.2832);ctx.fill();
      ctx.globalAlpha=1;ctx.fillStyle="#000";ctx.beginPath();ctx.arc(cx,cy,R,0,6.2832);ctx.fill();ctx.globalAlpha=0.7;
      ctx.save();ctx.translate(cx,cy);var lw=Math.max(1.2,R*0.05*(1+0.28*pulse));
      ctx.beginPath();ctx.arc(0,0,R*1.045,0,6.2832);ctx.lineWidth=lw;ctx.strokeStyle="rgba(200,202,210,"+(0.55+0.25*pulse)+")";ctx.shadowBlur=14*(1+0.6*pulse);ctx.shadowColor="rgba(190,192,200,0.8)";ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,R*1.06,0,6.2832);ctx.lineWidth=lw*0.5;ctx.strokeStyle="rgba(231,185,138,"+(0.3+0.2*pulse)+")";ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,R*1.06,-0.9,0.4);ctx.lineWidth=lw*0.7;ctx.strokeStyle="rgba(255,255,255,"+(0.4+0.3*pulse)+")";ctx.stroke();
      ctx.restore();ctx.shadowBlur=0;ctx.globalAlpha=1;
      requestAnimationFrame(frame);
    }
    window.addEventListener("resize",resize);resize();requestAnimationFrame(frame);
  }catch(e){}
})();

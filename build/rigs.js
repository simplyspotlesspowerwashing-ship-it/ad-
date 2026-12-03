// Organic silhouette rigs: closed Catmull-Rom outlines + tapered capsule limbs.
function spline(g,pts,closed=true){
  const n=pts.length;g.beginPath();
  const P=i=>pts[closed?((i%n)+n)%n:Math.max(0,Math.min(n-1,i))];
  g.moveTo(P(0)[0],P(0)[1]);
  for(let i=0;i<(closed?n:n-1);i++){const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);
    g.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1]);}
  if(closed)g.closePath();
}
function capsule(g,x1,y1,r1,x2,y2,r2){
  const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||0.001,a=Math.atan2(dy,dx),b=Math.acos(clamp((r1-r2)/d,-1,1));
  g.beginPath();g.arc(x1,y1,r1,a+b,a-b+Math.PI*2);g.arc(x2,y2,r2,a-b,a+b);g.closePath();g.fill();
}
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];

// ---------------- DOG (retriever) ----------------
function dog(g,o){
  const p=o.puppy||0,age=o.age||0,fl=o.fluff||0,s=o.s||1,t=o.t||0,f=o.f||1;
  const legL=lerp(80,40,p),ry=lerp(29,24,p)*(1+(o.fluff||0)*0.1),L=lerp(100,58,p),hr=lerp(24,24,p),mz=lerp(0.85,0.5,p);
  const sit=o.sit||0,lie=o.lie||0,bow=o.bow||0,sp=o.speed||0,ph=o.phase||0;
  const sil=o.color||'#120c09',far=o.farColor||'#090604';
  g.save();g.translate(o.x,o.y-(o.hop||0));g.scale(f*s,s);g.rotate(o.roll||0);
  const hipStand=legL*0.97+ry*0.3-Math.abs(Math.sin(ph))*2.5*Math.min(sp,1.2)+lerp(0,-3,age);
  const hipSit=ry*0.7,hipLie=ry*0.8;
  const hipH=lerp(lerp(hipStand,hipSit,sit),hipLie,lie);
  const thSit=-Math.asin(clamp((legL*1.05-hipSit)/L,0,.95));
  const th=sit*thSit+bow*0.3+age*0.03*(1-sit)*(1-lie);
  const Bx=-0.45*L,By=-hipH;
  const T=(x,y)=>{const[a,b]=rot(x,y,th);return[Bx+a,By+b]};
  // head placement (upright frame)
  const hl=o.headLift??lerp(1,0.5,age);
  const [nbx,nby]=T(1.02*L,-ry*0.7);
  let hx=nbx+lerp(28,16,p)+lie*16+bow*10, hy=nby-lerp(40,26,p)*hl+(1-hl)*14+lie*8+bow*18;
  const shake=Math.sin(t*(o.shakeF||0))*(o.shake||0);hx+=shake*5;
  const ht=(o.tilt||0)+(1-hl)*0.4+shake*0.22-bow*0.15;
  const H=(x,y)=>{const[a,b]=rot(x,y,ht);return[hx+a,hy+b]};
  // legs (targets)
  const L1=legL*0.5,L2=legL*0.5,str=legL*0.45*Math.min(sp,1.4);
  const [fsx,fsy]=T(0.93*L,ry*0.35),[bhx,bhy]=T(0.02*L,ry*0.25);
  const foot=(hx0,a,front)=>{let x=hx0+str*Math.sin(a)+(front?3:0),y=-Math.max(0,Math.cos(a))*legL*0.3*Math.min(sp,1);
    if(front){x=lerp(x,fsx+3,sit);x=lerp(x,fsx+legL*0.95,lie);x=lerp(x,fsx+legL*0.5,bow)}else{x=lerp(x,Bx+0.32*L,sit);x=lerp(x,Bx+0.45*L,lie)}
    y*=1-Math.max(sit,lie,bow);return[x,y]};
  const lw=lerp(1,0.8,p)*(1+fl*0.15);
  const drawLeg=(hx0,hy0,a,front,col)=>{g.fillStyle=col;const[fx,fy]=foot(hx0,a,front);
    const[jx,jy]=ik(hx0,hy0,fx,fy-4,L1,L2,front?1:-1);
    capsule(g,hx0,hy0,(front?11:13)*lw,jx,jy,6.5*lw);capsule(g,jx,jy,6*lw,fx,fy-5,5.2*lw);
    g.beginPath();g.ellipse(fx+4,fy-4,9*lw,5*lw,0,0,6.283);g.fill();
    if(fl>0.3||!front){const n=front?3:4;for(let i=0;i<n;i++){const u=(i+1)/(n+1);const qx=lerp(hx0,jx,u)-(front?7:-6)*lw,qy=lerp(hy0,jy,u);
      g.beginPath();g.ellipse(qx-(front?3:-3)*(0.6+fl),qy+2,3+fl*2,5+fl*2,0,0,6.283);g.fill();}}};
  drawLeg(fsx-4,fsy,ph+Math.PI*1.5,true,far);drawLeg(bhx+4,bhy,ph+Math.PI,false,far);
  g.fillStyle=sil;
  // tail (feathered)
  const wag=Math.sin(t*(o.wagF||8))*(o.wagA??0.2);const tUp=o.tailUp??lerp(0.35,-0.25,age);
  const [tbx,tby]=T(-0.1*L,-ry*0.7);const tl=lerp(78,30,p);
  let ang=Math.PI+0.35-tUp*1.0+wag;const cl=[[tbx,tby]];let cx0=tbx,cy0=tby;
  for(let i=1;i<=7;i++){ang+=(tUp>0?0.12:-0.05)+wag*0.06;cx0+=Math.cos(ang)*tl/7;cy0+=Math.sin(ang)*tl/7;cl.push([cx0,cy0])}
  const up=[],dn=[];cl.forEach((q,i)=>{const u=i/7,q2=cl[Math.min(i+1,7)],q1=cl[Math.max(i-1,0)];const nx=-(q2[1]-q1[1]),ny=q2[0]-q1[0],nl=Math.hypot(nx,ny)||1;
    const w1=lerp(7,1.5,u)*(1+fl*0.4),w2=lerp(7,2,u)+Math.sin(u*Math.PI)*lerp(10,3,p)*(1+fl);up.push([q[0]+nx/nl*w1,q[1]+ny/nl*w1]);dn.push([q[0]-nx/nl*w2,q[1]-ny/nl*w2])});
  spline(g,[...up,...dn.reverse()],true);g.fill();
  // body + neck + head outline
  const sag=age*4;
  const pts=[T(-0.12*L,-ry*0.78),T(0.06*L,-ry*1.0),T(0.45*L,-ry*0.9+sag),T(0.86*L,-ry*1.12),
    H(-0.95*hr,-0.15*hr),H(-0.5*hr,-0.85*hr),H(0.15*hr,-1.0*hr),H(0.72*hr,-0.62*hr),
    H((0.85+0.75*mz)*hr,-0.46*hr),H((0.92+1.02*mz)*hr,-0.32*hr),H((1.0+1.1*mz)*hr,0.02*hr),H((0.92+1.0*mz)*hr,0.48*hr),H((0.6+0.6*mz)*hr,0.68*hr),
    H(0.25*hr,0.72*hr),H(-0.35*hr,0.78*hr),
    T(1.1*L,-ry*0.15),T(1.02*L,ry*0.75),T(0.84*L,ry*1.0),T(0.55*L,ry*0.62),T(0.28*L,ry*0.48),T(0.14*L,ry*0.92),T(-0.16*L,ry*0.62),T(-0.2*L,-ry*0.25)];
  spline(g,pts,true);g.fill();
  if(sit>0.05){const[hx2,hy2]=T(0.06*L,ry*0.35);g.beginPath();g.ellipse(hx2,hy2+sit*4,L*0.2*(0.6+sit*0.4),ry*1.0,th,0,6.283);g.fill()}
  // fur fringe: chest, belly, neck
  const fr=[];
  for(const[a,b,k]of fr){const[qx,qy]=T(a*L,b*ry);const len=(3+fl*6)*k*lerp(1,0.5,p);g.beginPath();g.ellipse(qx,qy+len*0.4,6+fl*2,len+3,0.25,0,6.283);g.fill()}
  
  // ear
  const ef=(o.earFlap||0)+Math.sin(t*1.7)*0.02;const ear=[[-0.2,-0.78],[0.12,-0.68],[0.18,0.1],[0.02,0.9+0.25*p],[-0.3,0.95+0.25*p],[-0.52,0.4],[-0.5,-0.35]].map(([x,y])=>{const[a,b]=rot((x+0.2)*hr,(y+0.75)*hr,ef);return H(a-0.2*hr,b-0.75*hr)});
  g.fillStyle=o.earColor||sil;spline(g,ear,true);g.fill();
  if(fl>0){const q=ear[3];g.beginPath();g.ellipse(q[0],q[1]+2,4+fl*3,3+fl*3,0,0,6.283);g.fill()}
  // grey muzzle + brow (age): clipped soft gradient
  if(age>0&&o.grey!==false){g.save();spline(g,pts,true);g.clip();const[mx,my]=H((0.9+0.9*mz)*hr,0.05*hr);
    let rg=g.createRadialGradient(mx,my,0,mx,my,hr*1.0);rg.addColorStop(0,`rgba(165,155,142,${(o.eye?0.4:0.16)*age})`);rg.addColorStop(1,'rgba(165,155,142,0)');g.fillStyle=rg;g.fillRect(mx-hr*2,my-hr*2,hr*4,hr*4);
    const[bx2,by2]=H(0.35*hr,-0.45*hr);rg=g.createRadialGradient(bx2,by2,0,bx2,by2,hr*0.5);rg.addColorStop(0,`rgba(165,155,142,${0.25*age})`);rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(bx2-hr,by2-hr,hr*2,hr*2);g.restore()}
  if(o.eye){const[ex,ey]=H(0.5*hr,-0.25*hr);g.fillStyle=`rgba(255,238,210,${o.eye})`;g.beginPath();g.ellipse(ex,ey,2.4,2.4*(1-(o.blink||0))+0.01,0,0,6.283);g.fill()}
  if(o.band){const a=o.band;const[n1x,n1y]=H(-0.55*hr,0.65*hr),[n2x,n2y]=T(1.08*L,-ry*0.35);const[n3x,n3y]=[lerp(n1x,n2x,.5)+4,lerp(n1y,n2y,.5)+30*a];
    g.fillStyle=`rgba(158,34,28,${a})`;g.beginPath();g.moveTo(n1x-4,n1y-6);g.lineTo(n2x+4,n2y-2);g.lineTo(n3x,n3y);g.closePath();g.fill();
    g.fillStyle=`rgba(255,140,110,${0.4*a})`;g.beginPath();g.moveTo(n2x+4,n2y-2);g.lineTo(n3x,n3y);g.lineTo(n3x-3,n3y-3);g.closePath();g.fill()}
  g.fillStyle=sil;
  drawLeg(fsx,fsy,ph+Math.PI*0.5,true,sil);drawLeg(bhx+6,bhy,ph,false,sil);
  g.restore();
  const W2=(q)=>[o.x+f*s*q[0],o.y-(o.hop||0)+s*q[1]];
  return{tip:W2(H((0.95+1.12*mz)*hr,0.1*hr)),withers:W2(T(0.86*L,-ry*1.12)),croup:W2(T(0.06*L,-ry*1.0)),head:W2(H(0,-0.9*hr)),neck:W2(H(-0.6*hr,0.75*hr))};
}

// ---------------- HUMAN (side profile) ----------------
function human(g,o){
  const h=o.h,kid=o.kid||0,ph=o.phase||0,sp=o.speed||0,kn=o.kneel||0,t=o.t||0,f=o.f||1;
  const hr=h*lerp(0.062,0.08,kid),lu=h*0.25,ll=h*0.25,au=h*0.175,al=h*0.16;
  const sil=o.color||'#120c09',far=o.farColor||'#090604';
  g.save();g.translate(o.x,o.y);g.scale(f,1);
  const bob=Math.abs(Math.sin(ph))*h*0.012*Math.min(sp,1)+(o.laugh?Math.abs(Math.sin(t*13))*h*0.008*o.laugh:0);
  const hipY=-lerp(h*0.49-bob,h*0.27,kn),hipX=lerp(0,-h*0.03,kn);
  const lean=(o.lean||0)+kn*0.12+(o.laugh?Math.sin(t*13)*0.02*o.laugh:0)+sp*0.04;
  const tl=h*0.31;const TR=(x,y)=>{const[a,b]=rot(x,y,lean);return[hipX+a,hipY+b]};
  const[shX,shY]=TR(-0.005*h,-tl*0.93);
  const str=h*0.14*Math.min(sp,1.3);
  const foot=(a,near)=>{let x=hipX+str*Math.sin(a),y=-Math.max(0,Math.cos(a))*h*0.045*Math.min(sp,1);
    if(near){x=lerp(x,h*0.16,kn);y*=1-kn}else{x=lerp(x,-h*0.31,kn);y*=1-kn}return[x,y]};
  const leg=(a,near,col)=>{g.fillStyle=col;const[fx,fy]=foot(a,near);
    let[jx,jy]=ik(hipX,hipY,fx,fy-h*0.03,lu,ll,-1);
    if(!near&&kn>0){jx=lerp(jx,-h*0.1,kn);jy=lerp(jy,-h*0.03,kn)}
    capsule(g,hipX,hipY,h*0.05,jx,jy,h*0.033);capsule(g,jx,jy,h*0.031,fx,fy-h*0.03,h*0.022);
    // shoe
    spline(g,[[fx-h*0.025,fy-h*0.045],[fx+h*0.02,fy-h*0.035],[fx+h*0.07,fy-h*0.012],[fx+h*0.065,fy],[fx-h*0.03,fy],[fx-h*0.035,fy-h*0.02]],true);g.fill()};
  const arm=(near,col)=>{g.fillStyle=col;const tg=near?o.handN:o.handF;let bx,by;
    if(tg){[bx,by]=tg(shX,shY)}else{const a=ph+(near?Math.PI:0);bx=shX+Math.sin(a)*h*0.1*Math.min(sp,1)+h*0.015;by=shY+h*0.32}
    const[jx,jy]=ik(shX,shY,bx,by,au,al,1);
    capsule(g,shX,shY,h*0.03,jx,jy,h*0.021);capsule(g,jx,jy,h*0.02,bx,by,h*0.015);
    const fa=Math.atan2(by-jy,bx-jx);g.save();g.translate(bx,by);g.rotate(fa);g.beginPath();g.ellipse(h*0.02,0,h*0.028,h*0.016,0,0,6.283);g.fill();
    g.beginPath();g.ellipse(h*0.012,-h*0.012,h*0.012,h*0.007,-0.6,0,6.283);g.fill();g.restore();return[bx,by]};
  leg(ph,false,far);const hf=arm(false,far);
  g.fillStyle=sil;
  // backpack (behind torso)
  if(o.backpack){const q=TR(-0.1*h,-tl*0.6);g.save();g.translate(q[0],q[1]);g.rotate(lean);g.fillStyle=far;g.beginPath();g.roundRect(-h*0.05,-tl*0.32,h*0.085,tl*0.6,h*0.025);g.fill();g.restore();g.fillStyle=sil}
  // torso outline (sweater / coat)
  const bust=(o.bust??(1-kid))*h*0.016,hem=o.coat?h*0.2:h*0.06;
  const torso=[[-0.072*h,hem],[-0.07*h,0],[-0.058*h,-tl*0.35],[-0.07*h,-tl*0.72],[-0.058*h,-tl*0.96],[-0.02*h,-tl*1.04],
    [0.022*h,-tl*1.03],[0.045*h,-tl*0.9],[0.06*h+bust,-tl*0.7],[0.05*h,-tl*0.5],[0.048*h,-tl*0.25],[0.062*h,0],[0.07*h+(o.coat?0.02*h:0),hem]].map(([x,y])=>TR(x,y));
  spline(g,torso,true);g.fill();
  if(o.apron){g.fillStyle=sil;spline(g,[TR(0.03*h,-tl*0.8),TR(0.075*h,-tl*0.5),TR(0.09*h,0.05*h),TR(0.06*h,0.18*h),TR(0.02*h,0.15*h)],true);g.fill();g.fillStyle=sil}
  // neck + head
  const[nx,ny]=TR(0.0,-tl*1.02);capsule(g,nx,ny,h*0.02,nx+h*0.006,ny-h*0.05,h*0.019);
  const hx=nx+h*0.008+Math.sin(lean)*h*0.02,hy=ny-h*0.05-hr*0.75;const ht=(o.headTilt||0)+lean*0.3;
  const HD=(x,y)=>{const[a,b]=rot(x*hr,y*hr,ht);return[hx+a,hy+b]};
  spline(g,[[-0.95,0],[-0.62,-0.85],[0.1,-1.0],[0.72,-0.62],[0.84,-0.28],[0.9,-0.08],[1.13,0.16],[0.92,0.27],[0.97,0.38],[0.88,0.47],[0.93,0.55],[0.78,0.8],[0.35,0.88],[0.12,1.05],[-0.4,0.95],[-0.78,0.55]].map(([x,y])=>HD(x,y)),true);g.fill();
  // hair cap + ponytail
  spline(g,[[0.55,-0.86],[0.1,-1.1],[-0.6,-0.98],[-1.05,-0.45],[-1.05,0.15],[-0.78,0.6],[-0.45,0.45],[-0.3,-0.2],[0.2,-0.55],[0.62,-0.62]].map(([x,y])=>HD(x,y)),true);g.fill();
  if(o.pony){const sw=Math.sin(ph*2)*0.22*Math.min(sp,1)+Math.sin(t*1.4)*0.05+(o.laugh?Math.sin(t*13)*0.05:0);
    const base=HD(-0.95,-0.55);const pts=[];for(let i=0;i<=6;i++){const u=i/6;const a=1.95+sw*u*1.6;pts.push([base[0]+Math.cos(a)*hr*1.6*u-hr*0.25*u,base[1]+Math.sin(a)*hr*1.6*u])}
    const l=[],r=[];pts.forEach((q,i)=>{const w=hr*lerp(0.28,0.05,i/6)*(1+Math.sin(i/6*Math.PI)*0.6);l.push([q[0]-w,q[1]]);r.push([q[0]+w*0.6,q[1]])});
    spline(g,[...l,...r.reverse()],true);g.fill();g.beginPath();g.arc(base[0],base[1],hr*0.26,0,6.283);g.fill()}
  if(o.bun){const b=HD(-0.85,-0.7);g.beginPath();g.arc(b[0],b[1],hr*0.38,0,6.283);g.fill()}
  leg(ph+Math.PI,true,sil);const hn=arm(true,sil);
  if(o.carry){g.fillStyle=sil;o.carry(g,shX,shY,h)}
  g.restore();
  return{hand:[o.x+f*hn[0],o.y+hn[1]],handF:[o.x+f*hf[0],o.y+hf[1]],head:[o.x+f*hx,o.y+hy]};
}

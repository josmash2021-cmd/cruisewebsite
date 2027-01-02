/* Cruise · la terminal en 3D (dueño 2027-01-01: "debe aparecer la estructura
   en 3D… el departures arriba y el arrivals abajo… bien detallado").
   Las formas y las calles son las reales (© OpenStreetMap); lo que dice cada
   nivel sale de la página de cada aeropuerto. La app dibuja lo mismo con
   lib/widgets/terminal_3d.dart: cambiar uno = cambiar los dos.
   Mundo en metros (x este, y norte, z arriba), pintado de atrás hacia
   adelante por caras; sin librerías. */
(function(){
'use strict';
var D2R=Math.PI/180,DECK=11,TH=17,GH=11,ROAD=13;
function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function rgb(c,a){return a==null||a>=1?'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')':'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a+')';}
var C={roof:[66,83,124],wall:[40,52,86],gRoof:[30,39,65],gWall:[21,28,48],gold:[240,203,66],goldW:[168,132,30],road:[41,52,82],
  low:[92,142,214],ground:[15,22,41],plane:[196,206,226],white:[255,255,255]};
function len(p){for(var s=0,i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;}
function at(p,s){for(var i=1;i<p.length;i++){var a=p[i-1],b=p[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<=d||i===p.length-1){var t=d?Math.min(1,s/d):0;return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,h:Math.atan2(b[0]-a[0],b[1]-a[1])};}s-=d;}return {x:p[0][0],y:p[0][1],h:0};}
function where(p,q){var best=1e9,bs=0,s=0;for(var i=1;i<p.length;i++){var a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/l)),d=Math.hypot(q[0]-a[0]-dx*t,q[1]-a[1]-dy*t);if(d<best){best=d;bs=s+Math.sqrt(l)*t;}s+=Math.sqrt(l);}return {d:best,s:bs};}
function dense(p,step){var out=[p[0]];for(var i=1;i<p.length;i++){var a=p[i-1],b=p[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(var k=1;k<=n;k++)out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}return out;}
/* los dos bordes de una calle */
function sides(p,w){var L=[],R=[];for(var i=0;i<p.length;i++){var a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;L.push([p[i][0]+nx,p[i][1]+ny]);R.push([p[i][0]-nx,p[i][1]-ny]);}return [L,R];}
/* corta un polígono (ya girado) entre dos profundidades */
function slab(poly,v0,v1){
  function cut(P,v,keepAbove){var o=[];for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length],ia=keepAbove?a[1]>=v:a[1]<=v,ib=keepAbove?b[1]>=v:b[1]<=v;if(ia)o.push(a);if(ia!==ib){var t=(v-a[1])/(b[1]-a[1]);o.push([a[0]+(b[0]-a[0])*t,v]);}}return o;}
  return cut(cut(poly,v0,true),v1,false);
}
var CAR_K=5,CAR={body:[206,212,226],roof:[236,240,248],low:[44,47,58],glass:[30,42,70],gold:[240,203,66,1],lamp:[255,248,222,1],red:[226,52,48,1]};
var PLANE=[[0,19],[1.9,15],[2.1,5],[17,-5],[17,-8],[2.1,-3.5],[1.7,-12],[7,-16.5],[7,-18.5],[0,-17],[-7,-18.5],[-7,-16.5],[-1.7,-12],[-2.1,-3.5],[-17,-8],[-17,-5],[-2.1,5],[-1.9,15]];
var SHIP=[[0,120],[9,100],[15,70],[16,-95],[12,-112],[-12,-112],[-16,-95],[-15,70],[-9,100]];
function placed(shape,x,y,h,k){var c=Math.cos(h),s=Math.sin(h);return shape.map(function(p){return [x+(p[0]*c+p[1]*s)*k,y+(-p[0]*s+p[1]*c)*k];});}

function Scene(m){
  var me=this;me.m=m;me.items=[];
  var box=m.box;
  (m.land||[]).forEach(function(p){me.items.push({k:'land',p:p});});
  (m.road||[]).forEach(function(l){me.items.push({k:'road',l:dense(l,30),z:.1});});
  (m.G||[]).forEach(function(g){me.items.push({k:'b',p:g,h:GH,g:1});});
  (m.T||[]).forEach(function(t){me.items.push({k:'b',p:t.p,h:TH,id:t.id});});
  (m.planes||[]).forEach(function(p){me.items.push({k:'fig',p:placed(PLANE,p[0],p[1],p[2]*D2R+Math.PI,1.15),z:3,h:3});});
  (m.ships||[]).forEach(function(p){me.items.push({k:'ship',id:p[4],s:p});});
  me.dep=(m.dep||[]).map(function(l){return dense(l,16);});
  me.arr=(m.arr||[]).map(function(l){return dense(l,16);});
  me.zDep=m.flip?0:DECK;me.zArr=m.flip?DECK:0;
  me.two=me.dep.length>0&&me.arr.length>0;
}
/* cam: {yaw(rad),pitch(rad),x,y,k,zx,w,h} ; st: {sel,level('dep'|'arr'),t,mix(0..1 selección),car} */
Scene.prototype.project=function(cam,x,y,z){
  var dx=x-cam.x,dy=y-cam.y,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),u=dx*c-dy*s,v=dx*s+dy*c,p=1/(1+v/cam.far);
  return [cam.cx+u*cam.k*p,cam.cy-(v*Math.sin(cam.pitch)+z*cam.zx*Math.cos(cam.pitch))*cam.k*p,v];
};
Scene.prototype.paint=function(g,cam,st){
  var me=this,F=[],c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch)*cam.zx,k=cam.k,far=cam.far;
  function R(p){var dx=p[0]-cam.x,dy=p[1]-cam.y;return [dx*c-dy*s,dx*s+dy*c];}
  function S(q,z){var p=1/(1+q[1]/far);return [cam.cx+q[0]*k*p,cam.cy-(q[1]*sp+z*cp)*k*p];}
  function face(d,pts,fill,stroke,lw){F.push([d,pts,fill,stroke,lw]);}
  var vis=function(a){return a>.01;};
  var sel=st.sel,mixS=st.mix||0,lv=st.level;
  function prism(P,z0,h,roof,wall,step,alpha,lit,rim){
    var q=P.map(R),n=q.length,i,area=0;
    for(i=0;i<n;i++){var a=q[i],b=q[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1];}
    var ccw=area>0;
    for(i=0;i<n;i++){
      var A=q[i],B=q[(i+1)%n],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<.5)continue;
      var nx=ccw?dy/L:-dy/L,ny=ccw?-dx/L:dx/L;if(ny>0.02)continue;          /* mira al otro lado */
      var shade=.72+.28*Math.max(0,-nx*.55-ny*.55),m=Math.max(1,Math.ceil(L/40));
      for(var j=0;j<m;j++){
        var t0=j/m,t1=(j+1)/m,a0=[A[0]+dx*t0,A[1]+dy*t0],a1=[A[0]+dx*t1,A[1]+dy*t1];
        var col=rgb([wall[0]*shade,wall[1]*shade,wall[2]*shade],alpha);
        face((a0[1]+a1[1])/2-.01,[S(a0,z0),S(a1,z0),S(a1,z0+h),S(a0,z0+h)],col,alpha==null||alpha>=1?col:null,.6);
        /* ventanas: una franja de luz por piso */
        if(lit&&k*L/m>7){for(var f=0;f<2;f++){var zA=z0+h*(.2+f*.42),zB=zA+h*.16;face((a0[1]+a1[1])/2-.02,[S(a0,zA),S(a1,zA),S(a1,zB),S(a0,zB)],lit);}}
      }
    }
    var v0=1e9,v1=-1e9;q.forEach(function(p){if(p[1]<v0)v0=p[1];if(p[1]>v1)v1=p[1];});
    var rc=rgb(roof,alpha);
    for(var v=v0;v<v1;v+=step){var w=Math.min(v1,v+step),cutp=slab(q,v,Math.min(v1,w+1.2));if(cutp.length>2)face((v+w)/2,cutp.map(function(p){return S(p,z0+h);}),rc);}
    if(rim)for(i=0;i<n;i++){var e0=q[i],e1=q[(i+1)%n];F.push([Math.min(e0[1],e1[1])-.05,[S(e0,z0+h),S(e1,z0+h)],null,rim,Math.max(1.2,Math.min(2.4,k*1.5))]);}
    return q;
  }
  function street(L,z,w,col,alpha,deck,edge){
    var sd=sides(L,w),A=sd[0].map(R),B=sd[1].map(R);
    for(var i=1;i<L.length;i++){
      var d=(A[i][1]+A[i-1][1]+B[i][1]+B[i-1][1])/4;
      if(deck){
        /* canto de la calle de arriba y sus columnas */
        [[A[i-1],A[i]],[B[i],B[i-1]]].forEach(function(e){face(Math.min(e[0][1],e[1][1]),[S(e[0],z-2.4),S(e[1],z-2.4),S(e[1],z),S(e[0],z)],rgb([col[0]*.5,col[1]*.5,col[2]*.5],alpha));});
        if(i%3===1){var m=[(A[i][0]+B[i][0])/2,(A[i][1]+B[i][1])/2],q=1.3;face(m[1]+.5,[S([m[0]-q,m[1]],0),S([m[0]+q,m[1]],0),S([m[0]+q,m[1]],z-2.4),S([m[0]-q,m[1]],z-2.4)],rgb([48,60,94],alpha));}
      }
      var cc=rgb(col,alpha);
      face(d+(deck?-w*.25:w*2),[S(A[i-1],z),S(A[i],z),S(B[i],z),S(B[i-1],z)],cc,alpha>=1?cc:null,.6);
      if(edge){[[A[i-1],A[i]],[B[i-1],B[i]]].forEach(function(e){F.push([d+(deck?-w*.25-.1:w*2-.1),[S(e[0],z),S(e[1],z)],null,edge,Math.max(1,k*1.1)]);});}
    }
  }
  /* rayas que corren por la calle activa */
  function flow(L,z,deck,col){
    var T=len(L),step=34,o=((st.t||0)*26)%step;
    for(var d=o;d<T;d+=step){var a=at(L,d),b=at(L,Math.min(T,d+11)),p=R([a.x,a.y]),q=R([b.x,b.y]);
      var fade=Math.min(1,d/60,(T-d)/60);if(fade<=0)continue;
      F.push([(p[1]+q[1])/2+(deck?-ROAD*.25-.2:ROAD*2-.2),[S(p,z+.05),S(q,z+.05)],null,rgb(col,.95*fade),Math.max(1.2,k*2)]);}
  }
  me.items.forEach(function(it){
    if(it.k==='land'){var q=it.p.map(R);face(1e6,q.map(function(p){return S(p,0);}),rgb([27,37,64]),'rgba(146,176,232,.55)',1.2);}
    else if(it.k==='road')street(it.l,0,8,C.road,1,false);
    else if(it.k==='b'){
      var on=!it.g&&sel&&(!it.id||(','+it.id+',').indexOf(','+sel+',')>=0),t=on?mixS:0;
      var roof=mix(it.g?C.gRoof:C.roof,[92,112,164],t),wall=mix(it.g?C.gWall:C.wall,[34,42,72],t);
      /* lo de enfrente se baja para que no tape la calle */
      prism(it.p,0,it.g?it.h*(1-.9*mixS):it.h,roof,wall,16,1,it.g?null:(on?'rgba(255,'+(190+Math.round(40*(1-t)))+','+Math.round(235-175*t)+','+(.3+.55*t)+')':'rgba(150,180,235,.30)'),t>.02?rgb(C.gold,t):null);
    }
    else if(it.k==='fig')prism(it.p,it.z,it.h,C.plane,[120,132,160],60,1);
    else if(it.k==='ship'){
      var h=it.s,on2=sel&&it.id===sel,tt=on2?mixS:0,sc=h[3]||1;
      prism(placed(SHIP,h[0],h[1],h[2]*D2R,sc),0,13,[226,232,244],mix([44,60,104],C.goldW,tt*.5),500,1);
      [[.9,13,9],[.8,22,8],[.66,30,7]].forEach(function(d){prism(placed(SHIP.map(function(p){return [p[0]*.86,p[1]*d[0]-4];}),h[0],h[1],h[2]*D2R,sc),d[1],d[2],[238,242,250],[196,206,226],500,1,'rgba(40,70,130,.5)');});
      prism(placed([[-5,-50],[5,-50],[5,-34],[-5,-34]],h[0],h[1],h[2]*D2R,sc),37,10,mix([210,60,60],C.gold,tt),[168,44,44],500,1);
    }
  });
  var depOn=lv==='dep'||!me.two,arrOn=lv==='arr'||!me.two,dim=.62;
  me.arr.forEach(function(l){var a=arrOn;street(l,me.zArr+.15,ROAD,a?mix([52,66,104],C.gold,.16):mix([44,56,90],C.low,.12),a||!me.zArr?1:1-.62*mixS,me.zArr>0,a?'rgba(240,203,66,.95)':'rgba(126,164,226,.45)');if(a)flow(l,me.zArr+.2,me.zArr>0,C.gold);});
  me.dep.forEach(function(l){var a=depOn;street(l,me.zDep+.15,ROAD,a?mix([52,66,104],C.gold,.16):mix([44,56,90],C.low,.12),a||!me.zDep?1:1-.62*mixS,me.zDep>0,a?'rgba(240,203,66,.95)':'rgba(126,164,226,.45)');if(a)flow(l,me.zDep+.2,me.zDep>0,C.gold);});
  /* El carro: una SUV blanca con rines dorados, en metros de verdad (5.7 × 2.06
     × 1.9) por K. Solo salen las caras que miran a la cámara, de abajo hacia
     arriba. La app dibuja la misma (terminal_3d.dart, _suv). */
  function suv(cx,cy,z0,h,K){
    var ch=Math.cos(h),sh=Math.sin(h),out=[],zk=K/cam.zx;
    function T(p){var q=R([cx+(p[0]*ch+p[1]*sh)*K,cy+(-p[0]*sh+p[1]*ch)*K]);return [q[0],q[1],p[2]*zk];}
    function put(pts,col,line,w){
      var q=pts.map(T),nx=0,ny=0,nz=0,i,a,b;
      for(i=0;i<q.length;i++){a=q[i];b=q[(i+1)%q.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);}
      if(-ny*cp+nz*sp<=0)return;
      nz/=cam.zx;var l=Math.hypot(nx,ny,nz)||1,sd=.55+.75*Math.max(0,(-nx*.42-ny*.5+nz*.76)/l);
      var c=col[3]?col.slice(0,3):[col[0]*sd,col[1]*sd,col[2]*sd].map(function(v){return Math.min(255,v);});
      out.push([q.map(function(v){return S(v,z0+v[2]);}),rgb(c),line?rgb(line):rgb(c),w||.5]);
    }
    /* un lado, y el mismo al otro */
    function both(pts,col,line,w){put(pts,col,line,w);put(pts.map(function(p){return [-p[0],p[1],p[2]];}).reverse(),col,line,w);}
    function disc(x,y,z,r){var o=[];for(var i=0;i<16;i++){var a=i/16*Math.PI*2;o.push([x,y+Math.cos(a)*r,z+Math.sin(a)*r]);}return o;}
    var sd=[],i;for(i=0;i<20;i++){var a=i/20*Math.PI*2,e=.55;sd.push(T([Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),e)*1.28,Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),e)*3.15,0]));}
    out.push([sd.map(function(v){return S(v,z0);}),'rgba(4,6,14,.5)',null,0]);
    var B=CAR.body,G=CAR.glass;
    both([[1,-2.85,.42],[1,2.85,.4],[1,2.9,.76],[1,2.76,1.03],[1,1.5,1.17],[1,-2.8,1.17]],B);
    put([[-1,2.85,.4],[-1,2.9,.76],[1,2.9,.76],[1,2.85,.4]].reverse(),CAR.low);
    put([[-1,2.9,.76],[-1,2.76,1.03],[1,2.76,1.03],[1,2.9,.76]].reverse(),B);
    put([[-1,2.76,1.03],[-1,1.5,1.17],[1,1.5,1.17],[1,2.76,1.03]].reverse(),B);
    put([[-1,-2.85,.42],[1,-2.85,.42],[1,-2.8,1.17],[-1,-2.8,1.17]],B);
    /* parrilla y faros; luces de atrás y su línea dorada */
    put([[-.5,2.9,.5],[-.5,2.92,.92],[.5,2.92,.92],[.5,2.9,.5]].reverse(),[70,74,88],CAR.gold,.7);
    [-1,1].forEach(function(m){
      var q=[[m*.56,2.93,.76],[m*.56,2.86,.98],[m*.97,2.84,.98],[m*.97,2.9,.76]];put(m>0?q.reverse():q,CAR.lamp);
      var r=[[m*.72,-2.87,.68],[m*.98,-2.87,.68],[m*.98,-2.83,1.14],[m*.72,-2.83,1.14]];put(m>0?r:r.reverse(),CAR.red);
    });
    put([[-.66,-2.87,.84],[.66,-2.87,.84],[.66,-2.87,.9],[-.66,-2.87,.9]],CAR.gold);
    both([[1.005,-2.8,.5],[1.005,2.84,.5],[1.005,2.86,.56],[1.005,-2.8,.56]],CAR.gold);
    both(disc(1.02,1.78,.42,.46),[14,15,20,1]);both(disc(1.02,-1.72,.42,.46),[14,15,20,1]);
    both(disc(1.03,1.78,.42,.29),CAR.gold);both(disc(1.03,-1.72,.42,.29),CAR.gold);
    both(disc(1.04,1.78,.42,.12),[14,15,20,1]);both(disc(1.04,-1.72,.42,.12),[14,15,20,1]);
    /* la cabina: techo, vidrios y parales */
    both([[1,-2.8,1.17],[1,1.5,1.17],[.8,.72,1.84],[.8,-2.42,1.88]],B);
    put([[-1,1.5,1.17],[-.8,.72,1.84],[.8,.72,1.84],[1,1.5,1.17]].reverse(),G);
    put([[-1,-2.8,1.17],[1,-2.8,1.17],[.8,-2.42,1.88],[-.8,-2.42,1.88]],G);
    both([[.985,-2.5,1.24],[.985,1.2,1.24],[.825,.62,1.76],[.825,-2.3,1.78]],G);
    both([[.99,.1,1.2],[.99,.24,1.2],[.82,.16,1.8],[.82,.02,1.8]],B);
    both([[.99,-1.22,1.2],[.99,-1.08,1.2],[.82,-1.1,1.8],[.82,-1.24,1.8]],B);
    both([[1.004,-2.7,1.15],[1.004,1.44,1.15],[1.004,1.4,1.2],[1.004,-2.66,1.2]],CAR.gold);
    put([[-.8,-2.42,1.88],[.8,-2.42,1.88],[.8,.72,1.84],[-.8,.72,1.84]],CAR.roof);
    put([[-.5,-1.5,1.89],[.5,-1.5,1.89],[.5,.1,1.87],[-.5,.1,1.87]],G);
    return out;
  }
  /* el carro y el círculo donde se para */
  if(st.stop){
    var p0=st.stop,r0=7+((st.t||0)%1.6)/1.6*16,al=1-((st.t||0)%1.6)/1.6,ring=[],i;
    for(i=0;i<26;i++){var an=i/26*Math.PI*2;ring.push(S(R([p0.x+Math.cos(an)*r0,p0.y+Math.sin(an)*r0]),p0.z+.4));}
    face(R([p0.x,p0.y])[1]-ROAD*.3,ring,null,'rgba(255,255,255,'+(.9*al*mixS).toFixed(3)+')',Math.max(1.2,k*1));
  }
  if(st.car){
    var cr=st.car;
    var K=Math.min(9,Math.max(CAR_K,46/(5.7*k))),ux=Math.sin(cr.h)*3*K,uy=Math.cos(cr.h)*3*K;
    /* ni la calle bajo sus ruedas le tapa la punta, ni la de arriba en Llegadas */
    var dd=me.two&&cr.z<1?-900:Math.min(R([cr.x+ux,cr.y+uy])[1],R([cr.x-ux,cr.y-uy])[1])-ROAD*.8;
    suv(cr.x,cr.y,cr.z+.3,cr.h,K).forEach(function(f,i){F.push([dd-i*.001,f[0],f[1],f[2],f[3]]);});
  }
  F.sort(function(a,b){return b[0]-a[0];});
  for(i=0;i<F.length;i++){
    var f=F[i],P=f[1];g.beginPath();g.moveTo(P[0][0],P[0][1]);for(var j=1;j<P.length;j++)g.lineTo(P[j][0],P[j][1]);
    if(f[2]){g.closePath();g.fillStyle=f[2];g.fill();}
    if(f[3]){if(!f[2]&&P.length>3)g.closePath();g.strokeStyle=f[3];g.lineWidth=f[4]||1;g.lineJoin='round';g.stroke();}
  }
};

/* ── la vista: cámara, toques, rótulos ─────────────────────────────── */
function View(host,o){
  var me=this;me.o=o;me.host=host;me.level=o.level||'dep';me.sel=null;me.mix=0;me.t0=performance.now();me.drag=0;
  host.classList.add('t3d');host.innerHTML='<canvas></canvas><div class="t3d-l"></div><span class="t3d-c">© OpenStreetMap</span>';
  me.cv=host.firstChild;me.g=me.cv.getContext('2d');me.lab=host.children[1];
  me._f=function(){me.frame();};
  me.still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  me.part(o.parts[0]);
  me._ro=window.ResizeObserver?new ResizeObserver(function(){me.size();}):null;if(me._ro)me._ro.observe(host);me.size();
  var d=null;
  me.cv.addEventListener('pointerdown',function(e){d={x:e.clientX,y:e.clientY,a:me.drag,m:0};try{me.cv.setPointerCapture(e.pointerId);}catch(x){}});
  me.cv.addEventListener('pointermove',function(e){if(!d)return;var dx=e.clientX-d.x;d.m=Math.max(d.m,Math.abs(dx),Math.abs(e.clientY-d.y));if(d.m>6)me.drag=Math.max(-70,Math.min(70,d.a+dx*.35));me.wake();});
  var up=function(e){if(d&&d.m<=6&&e.type==='pointerup')me.hit(e);d=null;};
  me.cv.addEventListener('pointerup',up);me.cv.addEventListener('pointercancel',up);
  me.wake();
}
View.prototype={
  part:function(m){
    var me=this;if(me.m===m)return;me.m=m;me.sc=new Scene(m);me.car=null;me.stop=null;
    me.cam=null;me.drag=0;me.born=performance.now();
    me.lab.innerHTML='';me.chips=[];
    (m.terms||[]).forEach(function(t){
      var b=document.createElement('button');b.type='button';b.className='t3d-t';b.innerHTML='<i></i><b></b>';b.lastChild.textContent=t.chip;b.setAttribute('aria-label',t.name);
      b.addEventListener('click',function(){me.o.onPick&&me.o.onPick(t.id);});me.lab.appendChild(b);me.chips.push({t:t,el:b});});
    me.lv=['dep','arr'].map(function(k){var s=document.createElement('span');s.className='t3d-v';s.innerHTML='<b></b><small></small>';me.lab.appendChild(s);return {k:k,el:s};});
  },
  size:function(){var r=this.host.getBoundingClientRect(),d=Math.min(2.5,window.devicePixelRatio||1);this.w=r.width;this.h=r.height;this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.height*d);this.d=d;this.wake();},
  select:function(id,level){
    var me=this;if(level)me.level=level;
    var p=me.o.parts.filter(function(m){return m.terms.some(function(t){return t.id===id;});})[0];
    if(p&&p!==me.m)me.part(p);
    if(me.sel!==id){me.sel=id;me.mix=0;me.drive();}
    me.wake();
  },
  /* otra parte del aeropuerto (MCO: A y B, o C), o volver a la vista entera */
  show:function(m){this.sel=null;this.run=this.car=this.stop=this.face=null;this.part(m);this.wake();},
  clear:function(){if(!this.sel)return;this.sel=null;this.run=this.car=this.stop=this.face=null;this.wake();},
  setLevel:function(l){if(this.level!==l){this.level=l;if(this.sel)this.drive();this.wake();}},
  term:function(){var s=this.sel;return s?this.m.terms.filter(function(t){return t.id===s;})[0]:null;},
  drive:function(){
    var me=this,t=me.term();me.run=null;me.car=null;me.stop=null;me.face=t&&t.f||null;if(!t)return;
    var two=me.sc.two,L=two?me.sc[me.level]:(me.sc.dep.length?me.sc.dep:(me.sc.arr.length?me.sc.arr:(me.m.road||[]))),q=(me.level==='dep'?t.dep:t.arr)||t.dep||t.arr;if(!q)return;
    if(me.m.run)L=me.m.run[t.id]?[me.m.run[t.id]]:[];
    var best=null;L.forEach(function(l){var w=where(l,q);if(!best||w.d<best.d)best={d:w.d,s:w.s,l:l};});
    /* de frente a la puerta: la calle a lo ancho y el edificio detrás */
    if(!me.face){var fx=t.c[0]-q[0],fy=t.c[1]-q[1];if(best&&best.d<=40){var A=at(best.l,best.s),nx=Math.cos(A.h),ny=-Math.sin(A.h),sg=nx*fx+ny*fy<0?-1:1;fx=nx*sg;fy=ny*sg;}var fl=Math.hypot(fx,fy)||1;me.face=[fx/fl,fy/fl];}
    var z=two?(me.level==='dep'?me.sc.zDep:me.sc.zArr):0;
    if(!best||best.d>55){me.stop={x:q[0],y:q[1],z:z};return;}
    var e=at(best.l,best.s);me.stop={x:e.x,y:e.y,z:z};
    me.run={l:best.l,a:Math.max(0,best.s-260),b:best.s,z:z,t:performance.now()};
  },
  /* el puerto entero: la fila de terminales cruza el cuadro en diagonal */
  row:function(w,h){
    var T=this.m.terms.map(function(t){return t.c;}),best=null,a,i;
    for(a=0;a<360;a+=5){
      var c=Math.cos(a*D2R),s=Math.sin(a*D2R),u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
      T.forEach(function(p){var u=p[0]*c-p[1]*s,v=p[0]*s+p[1]*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);});
      var k=Math.min((w-76)/(u1-u0),(h-92)/((v1-v0)*Math.sin(44*D2R)||1));
      /* los barcos hacia el fondo no tapan su terminal */
      for(i=0,s=0;i<this.m.terms.length;i++){var f=this.m.terms[i].f;s+=f[0]*Math.sin(a*D2R)+f[1]*Math.cos(a*D2R);}
      k*=1+.12*s/this.m.terms.length;
      if(!best||k>best.k)best={k:k,a:a,u:(u0+u1)/2,v:(v0+v1)/2};
    }
    var C=Math.cos(best.a*D2R),S=Math.sin(best.a*D2R);
    return {x:best.u*C+best.v*S,y:-best.u*S+best.v*C,k:best.k*.94,pitch:44,zx:2.4,yaw:best.a};
  },
  target:function(){
    var me=this,m=me.m,b=m.box,t=me.term(),w=me.w,h=me.h,yaw=-m.yaw*D2R;
    var s=Math.abs(Math.sin(yaw)),c=Math.abs(Math.cos(yaw)),W=(b[2]-b[0])*c+(b[3]-b[1])*s,H=(b[2]-b[0])*s+(b[3]-b[1])*c;
    if(!t&&m.port)return me.row(w,h);
    if(!t)return {x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,k:Math.min(w/(W*.98),h/(H*.8)),pitch:48,zx:1.7,yaw:-m.yaw};
    var q=(me.level==='dep'?t.dep:t.arr)||t.dep||t.arr||t.c;
    var f=me.face||[0,1],a=Math.atan2(f[0],f[1])/D2R;
    if(m.port){var sp=(m.ships||[]).filter(function(s){return s[4]===t.id;})[0]||[t.c[0],t.c[1]],dq=Math.hypot(sp[0]-q[0],sp[1]-q[1])||1,W2=Math.max(330,dq*1.35);return {x:(q[0]+sp[0])/2,y:(q[1]+sp[1])/2,k:Math.min(w/W2,h/(W2*.712)),pitch:30,zx:1.35,yaw:a+16};}
    return {x:q[0]+f[0]*16,y:q[1]+f[1]*16,k:Math.min(w/210,h/150),pitch:27,zx:1.9,yaw:a+13};
  },
  frame:function(){
    var me=this,now=performance.now(),dt=Math.min(.05,(now-(me.last||now))/1000);me.last=now;me.raf=0;
    if(!me.w||!me.host.isConnected){if(!me.host.isConnected)return;}
    var T=me.target(),c=me.cam,e=me.still||!c?1:1-Math.exp(-dt*4.2);
    if(!c)c=me.cam={x:T.x,y:T.y,k:T.k*(me.still?1:.8),pitch:T.pitch+(me.still?0:16),zx:T.zx,yaw:T.yaw,tw:me.still?0:26};
    else {['x','y','pitch','zx'].forEach(function(p){c[p]+=(T[p]-c[p])*e;});c.yaw+=(((T.yaw-c.yaw)%360+540)%360-180)*e;}
    c.k*=Math.pow(T.k/c.k,e);c.tw*=1-Math.min(1,dt*2.4);me.mix+=((me.sel?1:0)-me.mix)*(me.still?1:1-Math.exp(-dt*5));
    if(me.run){var r=me.run,u=me.still?1:Math.min(1,(now-r.t)/2600),s=r.a+(r.b-r.a)*(1-Math.pow(1-u,2.6)),p=at(r.l,s);me.car={x:p.x,y:p.y,h:p.h,z:r.z};}
    var cam={x:c.x,y:c.y,k:c.k,pitch:c.pitch*D2R,zx:c.zx,yaw:(c.yaw+c.tw+me.drag+(me.still?0:Math.sin((now-me.t0)/5200)*3))*D2R,cx:me.w/2,cy:me.h*(me.sel?.58:me.m.port?.6:.54),far:me.m.port&&!me.sel?16000:2400};
    me.view=cam;
    var g=me.g;g.setTransform(me.d,0,0,me.d,0,0);g.clearRect(0,0,me.w,me.h);
    me.sc.paint(g,cam,{sel:me.sel,mix:me.mix,level:me.level,t:(now-me.t0)/1000,car:me.car,stop:me.stop});
    me.labels(cam);
    if(!me.still||e<1&&Math.abs(T.k-c.k)>.001)me.wake();
  },
  labels:function(cam){
    var me=this,used=[],two=me.sc.two,t=me.term();
    me.chips.forEach(function(c){
      var on=c.t.id===me.sel,p=me.sc.project(cam,c.t.c[0],c.t.c[1],TH+(on?9:5)),x=Math.max(22,Math.min(me.w-22,p[0])),y=Math.max(on?44:32,Math.min(me.h-6,p[1]));
      c.el.classList.toggle('on',on);c.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';
      c.el.style.opacity=me.sel&&!on?(p[0]<24||p[0]>me.w-24||p[1]<34||p[1]>me.h?0:.5):1;c.el.style.pointerEvents=c.el.style.opacity==='0'?'none':'';
    });
    me.lv.forEach(function(v){
      var info=me.m.lv&&me.m.lv[v.k],L=me.sc[v.k];if(!two||!info||!L.length||!me.sel||!t){v.el.style.opacity=0;return;}
      var z=v.k==='dep'?me.sc.zDep:me.sc.zArr,q=t[v.k]||t.dep||t.arr,best=null;L.forEach(function(l){var w=where(l,q);if(!best||w.d<best.d)best={d:w.d,s:w.s,l:l};});
      /* a un lado del carro, cada nivel a su altura */
      var a=at(best.l,Math.min(len(best.l),best.s+46)),b=at(best.l,Math.max(0,best.s-46)),pa=me.sc.project(cam,a.x,a.y,z),pb=me.sc.project(cam,b.x,b.y,z),p=pa[0]>pb[0]?pa:pb,up=z>0;
      v.el.classList.toggle('on',v.k===me.level);v.el.firstChild.textContent=info[0];v.el.lastChild.textContent=info[1];
      var w=v.el.offsetWidth,x=Math.min(me.w-w-10,p[0]),y=p[1]+(up?-40:9);y=Math.max(8,Math.min(me.h-44,y));
      v.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';v.el.style.opacity=Math.max(0,me.mix*1.6-.6);
    });
  },
  hit:function(e){
    var me=this,r=me.cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,b=null;
    me.m.terms.forEach(function(t){[t.c,t.dep,t.arr].forEach(function(q){if(!q)return;var p=me.sc.project(me.view,q[0],q[1],8),d=Math.hypot(p[0]-x,p[1]-y);if(!b||d<b.d)b={d:d,id:t.id};});});
    if(b&&b.d<80&&me.o.onPick)me.o.onPick(b.id);
  },
  wake:function(){if(!this.raf&&!this.dead)this.raf=requestAnimationFrame(this._f);},
  destroy:function(){this.dead=true;if(this.raf)cancelAnimationFrame(this.raf);if(this._ro)this._ro.disconnect();}
};
window.Terminal3D=View;
})();

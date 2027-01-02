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
/* el lugar más cercano donde la calle va derecha: el carro cabe entero */
function straight(l,s){
  var T=len(l),best=s,bd=1e9;
  for(var d=0;d<=44;d+=4)for(var g=-1;g<=1;g+=2){
    var p=s+d*g;if(p<18||p>T-18)continue;
    var a=at(l,p-18).h,b=at(l,p).h,c=at(l,p+18).h,t=Math.max(Math.abs(Math.sin((a-b)/2)),Math.abs(Math.sin((c-b)/2)))*114.6;
    if(t<4)return p;
    if(t<bd-3){bd=t;best=p;}
  }
  return best;
}
/* los dos bordes de una calle */
function sides(p,w){var L=[],R=[];for(var i=0;i<p.length;i++){var a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;L.push([p[i][0]+nx,p[i][1]+ny]);R.push([p[i][0]-nx,p[i][1]-ny]);}return [L,R];}
/* corta un polígono (ya girado) entre dos profundidades */
function slab(poly,v0,v1){
  function cut(P,v,keepAbove){var o=[];for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length],ia=keepAbove?a[1]>=v:a[1]<=v,ib=keepAbove?b[1]>=v:b[1]<=v;if(ia)o.push(a);if(ia!==ib){var t=(v-a[1])/(b[1]-a[1]);o.push([a[0]+(b[0]-a[0])*t,v]);}}return o;}
  return cut(cut(poly,v0,true),v1,false);
}
var CAR_K=5;
/*CAR<*/var CAR_M=[[214,220,232,0,0],[30,33,42,0,0],[20,27,46,2,2],[214,220,232,0,2],[14,19,34,2,2.1],[26,28,36,1,0.3],[13,14,19,1,0.6],[196,204,220,1,0.7],[34,38,48,1,0.8],[244,250,255,1,0.9],[255,52,48,1,0.9],[128,136,154,1,0.2],[20,22,29,1,0.6]],CAR_V=[.81,-2.631,.5,.877,-2.631,.578,.9,-2.631,.753,.891,-2.631,.946,.85,-2.631,1.061,.756,-2.631,1.103,.378,-2.631,1.121,-.378,-2.631,1.121,-.756,-2.631,1.103,-.85,-2.631,1.061,-.891,-2.631,.946,-.9,-2.631,.753,-.877,-2.631,.578,-.81,-2.631,.5,.864,-2.558,.463,.936,-2.558,.56,.96,-2.558,.792,.95,-2.558,1.047,.907,-2.558,1.198,.806,-2.558,1.254,.403,-2.558,1.278,-.403,-2.558,1.278,-.806,-2.558,1.254,-.907,-2.558,1.198,-.95,-2.558,1.047,-.96,-2.558,.792,-.936,-2.558,.56,-.864,-2.558,.463,.895,-2.392,.36,.97,-2.392,.465,.995,-2.392,.732,.985,-2.392,1.033,.94,-2.392,1.212,.836,-2.392,1.278,.418,-2.392,1.306,-.418,-2.392,1.306,-.836,-2.392,1.278,-.94,-2.392,1.212,-.985,-2.392,1.033,-.995,-2.392,.732,-.97,-2.392,.465,-.895,-2.392,.36,.918,-1.932,.358,.994,-1.932,.465,1.02,-1.932,.736,1.01,-1.932,1.041,.964,-1.932,1.222,.857,-1.932,1.289,.428,-1.932,1.317,-.428,-1.932,1.317,-.857,-1.932,1.289,-.964,-1.932,1.222,-1.01,-1.932,1.041,-1.02,-1.932,.736,-.994,-1.932,.465,-.918,-1.932,.358,.918,-1.104,.353,.994,-1.104,.46,1.02,-1.104,.732,1.01,-1.104,1.039,.964,-1.104,1.222,.857,-1.104,1.289,.428,-1.104,1.318,-.428,-1.104,1.318,-.857,-1.104,1.289,-.964,-1.104,1.222,-1.01,-1.104,1.039,-1.02,-1.104,.732,-.994,-1.104,.46,-.918,-1.104,.353,.918,.0,.344,.994,.0,.453,1.02,.0,.727,1.01,.0,1.037,.964,.0,1.221,.857,.0,1.289,.428,.0,1.318,-.428,.0,1.318,-.857,.0,1.289,-.964,.0,1.221,-1.01,.0,1.037,-1.02,.0,.727,-.994,.0,.453,-.918,.0,.344,.918,1.104,.336,.994,1.104,.446,1.02,1.104,.721,1.01,1.104,1.034,.964,1.104,1.22,.857,1.104,1.289,.428,1.104,1.318,-.428,1.104,1.318,-.857,1.104,1.289,-.964,1.104,1.22,-1.01,1.104,1.034,-1.02,1.104,.721,-.994,1.104,.446,-.918,1.104,.336,.918,1.564,.333,.994,1.564,.442,1.02,1.564,.715,1.01,1.564,1.027,.964,1.564,1.212,.857,1.564,1.281,.428,1.564,1.31,-.428,1.564,1.31,-.857,1.564,1.281,-.964,1.564,1.212,-1.01,1.564,1.027,-1.02,1.564,.715,-.994,1.564,.442,-.918,1.564,.333,.913,1.932,.331,.989,1.932,.438,1.015,1.932,.703,1.005,1.932,1.007,.959,1.932,1.188,.852,1.932,1.254,.426,1.932,1.283,-.426,1.932,1.283,-.852,1.932,1.254,-.959,1.932,1.188,-1.005,1.932,1.007,-1.015,1.932,.703,-.989,1.932,.438,-.913,1.932,.331,.891,2.208,.33,.966,2.208,.432,.99,2.208,.684,.98,2.208,.975,.936,2.208,1.148,.832,2.208,1.212,.416,2.208,1.239,-.416,2.208,1.239,-.832,2.208,1.212,-.936,2.208,1.148,-.98,2.208,.975,-.99,2.208,.684,-.966,2.208,.432,-.891,2.208,.33,.856,2.392,.375,.928,2.392,.463,.951,2.392,.685,.942,2.392,.937,.899,2.392,1.086,.799,2.392,1.142,.4,2.392,1.165,-.4,2.392,1.165,-.799,2.392,1.142,-.899,2.392,1.086,-.942,2.392,.937,-.951,2.392,.685,-.928,2.392,.463,-.856,2.392,.375,.81,2.521,.414,.877,2.521,.49,.9,2.521,.683,.891,2.521,.899,.85,2.521,1.027,.756,2.521,1.074,.378,2.521,1.094,-.378,2.521,1.094,-.756,2.521,1.074,-.85,2.521,1.027,-.891,2.521,.899,-.9,2.521,.683,-.877,2.521,.49,-.81,2.521,.414,.704,2.604,.434,.763,2.604,.492,.783,2.604,.64,.775,2.604,.804,.74,2.604,.902,.657,2.604,.938,.329,2.604,.953,-.329,2.604,.953,-.657,2.604,.938,-.74,2.604,.902,-.775,2.604,.804,-.783,2.604,.64,-.763,2.604,.492,-.704,2.604,.434,.666,2.64,.44,.722,2.64,.492,.74,2.64,.625,.733,2.64,.774,.699,2.64,.862,.622,2.64,.894,.311,2.64,.908,-.311,2.64,.908,-.622,2.64,.894,-.699,2.64,.862,-.733,2.64,.774,-.74,2.64,.625,-.722,2.64,.492,-.666,2.64,.44,.79,-2.502,1.242,.87,-2.483,1.242,.929,-2.429,1.242,.95,-2.355,1.242,.95,1.196,1.242,.929,1.27,1.242,.87,1.323,1.242,.79,1.343,1.242,-.79,1.343,1.242,-.87,1.323,1.242,-.929,1.27,1.242,-.95,1.196,1.242,-.95,-2.355,1.242,-.929,-2.429,1.242,-.87,-2.483,1.242,-.79,-2.502,1.242,.745,-2.484,1.474,.835,-2.462,1.474,.901,-2.401,1.474,.925,-2.318,1.474,.925,.846,1.474,.901,.929,1.474,.835,.99,1.474,.745,1.012,1.474,-.745,1.012,1.474,-.835,.99,1.474,-.901,.929,1.474,-.925,.846,1.474,-.925,-2.318,1.474,-.901,-2.401,1.474,-.835,-2.462,1.474,-.745,-2.484,1.474,.675,-2.429,1.73,.775,-2.404,1.73,.848,-2.337,1.73,.875,-2.245,1.73,.875,.497,1.73,.848,.589,1.73,.775,.656,1.73,.675,.681,1.73,-.675,.681,1.73,-.775,.656,1.73,-.848,.589,1.73,-.875,.497,1.73,-.875,-2.245,1.73,-.848,-2.337,1.73,-.775,-2.404,1.73,-.675,-2.429,1.73,.6,-2.355,1.938,.71,-2.328,1.938,.791,-2.254,1.938,.82,-2.153,1.938,.82,.221,1.938,.791,.322,1.938,.71,.396,1.938,.6,.423,1.938,-.6,.423,1.938,-.71,.396,1.938,-.791,.322,1.938,-.82,.221,1.938,-.82,-2.153,1.938,-.791,-2.254,1.938,-.71,-2.328,1.938,-.6,-2.355,1.938,.535,-2.282,2.043,.655,-2.252,2.043,.743,-2.171,2.043,.775,-2.061,2.043,.775,.037,2.043,.743,.147,2.043,.655,.228,2.043,.535,.258,2.043,-.535,.258,2.043,-.655,.228,2.043,-.743,.147,2.043,-.775,.037,2.043,-.775,-2.061,2.043,-.743,-2.171,2.043,-.655,-2.252,2.043,-.535,-2.282,2.043,.42,-2.116,2.107,.54,-2.086,2.107,.628,-2.006,2.107,.66,-1.895,2.107,.66,-.184,2.107,.628,-.074,2.107,.54,.007,2.107,.42,.037,2.107,-.42,.037,2.107,-.54,.007,2.107,-.628,-.074,2.107,-.66,-.184,2.107,-.66,-1.895,2.107,-.628,-2.006,2.107,-.54,-2.086,2.107,-.42,-2.116,2.107,.5,-1.748,2.115,.5,-.166,2.115,-.5,-.166,2.115,-.5,-1.748,2.115,1.022,2.21,.4,1.022,2.184,.564,1.022,2.109,.712,1.022,1.992,.829,1.022,1.844,.904,1.022,1.68,.93,1.022,1.516,.904,1.022,1.368,.829,1.022,1.251,.712,1.022,1.176,.564,1.022,1.15,.4,-1.022,1.15,.4,-1.022,1.176,.564,-1.022,1.251,.712,-1.022,1.368,.829,-1.022,1.516,.904,-1.022,1.68,.93,-1.022,1.844,.904,-1.022,1.992,.829,-1.022,2.109,.712,-1.022,2.184,.564,-1.022,2.21,.4,1.03,2.125,.41,1.03,2.098,.562,1.03,2.021,.696,1.03,1.903,.795,1.03,1.757,.848,1.03,1.603,.848,1.03,1.458,.795,1.03,1.339,.696,1.03,1.262,.562,1.03,1.235,.41,1.03,1.262,.258,1.03,1.339,.124,1.03,1.457,.025,1.03,1.603,-.028,1.03,1.757,-.028,1.03,1.902,.025,1.03,2.021,.124,1.03,2.098,.258,-1.03,2.098,.258,-1.03,2.021,.124,-1.03,1.902,.025,-1.03,1.757,-.028,-1.03,1.603,-.028,-1.03,1.457,.025,-1.03,1.339,.124,-1.03,1.262,.258,-1.03,1.235,.41,-1.03,1.262,.562,-1.03,1.339,.696,-1.03,1.458,.795,-1.03,1.603,.848,-1.03,1.757,.848,-1.03,1.903,.795,-1.03,2.021,.696,-1.03,2.098,.562,-1.03,2.125,.41,1.034,2.025,.41,1.034,2.004,.528,1.034,1.944,.632,1.034,1.853,.709,1.034,1.74,.75,1.034,1.62,.75,1.034,1.508,.709,1.034,1.416,.632,1.034,1.356,.528,1.034,1.335,.41,1.034,1.356,.292,1.034,1.416,.188,1.034,1.507,.111,1.034,1.62,.07,1.034,1.74,.07,1.034,1.852,.111,1.034,1.944,.188,1.034,2.004,.292,-1.034,2.004,.292,-1.034,1.944,.188,-1.034,1.852,.111,-1.034,1.74,.07,-1.034,1.62,.07,-1.034,1.507,.111,-1.034,1.416,.188,-1.034,1.356,.292,-1.034,1.335,.41,-1.034,1.356,.528,-1.034,1.416,.632,-1.034,1.508,.709,-1.034,1.62,.75,-1.034,1.74,.75,-1.034,1.853,.709,-1.034,1.944,.632,-1.034,2.004,.528,-1.034,2.025,.41,1.038,1.768,.458,1.038,1.953,.535,1.038,1.871,.661,1.038,1.722,.707,1.038,1.701,.508,-1.038,1.701,.508,-1.038,1.722,.707,-1.038,1.871,.661,-1.038,1.953,.535,-1.038,1.768,.458,1.038,1.662,.508,1.038,1.645,.708,1.038,1.501,.669,1.038,1.411,.542,1.038,1.593,.46,-1.038,1.593,.46,-1.038,1.411,.542,-1.038,1.501,.669,-1.038,1.645,.708,-1.038,1.662,.508,1.038,1.581,.423,1.038,1.386,.469,1.038,1.378,.319,1.038,1.471,.194,1.038,1.606,.343,-1.038,1.606,.343,-1.038,1.471,.194,-1.038,1.378,.319,-1.038,1.386,.469,-1.038,1.581,.423,1.038,1.637,.32,1.038,1.533,.149,1.038,1.673,.095,1.038,1.821,.145,1.038,1.721,.319,-1.038,1.721,.319,-1.038,1.821,.145,-1.038,1.673,.095,-1.038,1.533,.149,-1.038,1.637,.32,1.038,1.753,.341,1.038,1.883,.189,1.038,1.977,.306,1.038,1.976,.462,1.038,1.779,.42,-1.038,1.779,.42,-1.038,1.976,.462,-1.038,1.977,.306,-1.038,1.883,.189,-1.038,1.753,.341,1.022,-1.07,.4,1.022,-1.096,.564,1.022,-1.171,.712,1.022,-1.288,.829,1.022,-1.436,.904,1.022,-1.6,.93,1.022,-1.764,.904,1.022,-1.912,.829,1.022,-2.029,.712,1.022,-2.104,.564,1.022,-2.13,.4,-1.022,-2.13,.4,-1.022,-2.104,.564,-1.022,-2.029,.712,-1.022,-1.912,.829,-1.022,-1.764,.904,-1.022,-1.6,.93,-1.022,-1.436,.904,-1.022,-1.288,.829,-1.022,-1.171,.712,-1.022,-1.096,.564,-1.022,-1.07,.4,1.03,-1.155,.41,1.03,-1.182,.562,1.03,-1.259,.696,1.03,-1.377,.795,1.03,-1.523,.848,1.03,-1.677,.848,1.03,-1.823,.795,1.03,-1.941,.696,1.03,-2.018,.562,1.03,-2.045,.41,1.03,-2.018,.258,1.03,-1.941,.124,1.03,-1.823,.025,1.03,-1.677,-.028,1.03,-1.523,-.028,1.03,-1.378,.025,1.03,-1.259,.124,1.03,-1.182,.258,-1.03,-1.182,.258,-1.03,-1.259,.124,-1.03,-1.378,.025,-1.03,-1.523,-.028,-1.03,-1.677,-.028,-1.03,-1.823,.025,-1.03,-1.941,.124,-1.03,-2.018,.258,-1.03,-2.045,.41,-1.03,-2.018,.562,-1.03,-1.941,.696,-1.03,-1.823,.795,-1.03,-1.677,.848,-1.03,-1.523,.848,-1.03,-1.377,.795,-1.03,-1.259,.696,-1.03,-1.182,.562,-1.03,-1.155,.41,1.034,-1.255,.41,1.034,-1.276,.528,1.034,-1.336,.632,1.034,-1.427,.709,1.034,-1.54,.75,1.034,-1.66,.75,1.034,-1.772,.709,1.034,-1.864,.632,1.034,-1.924,.528,1.034,-1.945,.41,1.034,-1.924,.292,1.034,-1.864,.188,1.034,-1.773,.111,1.034,-1.66,.07,1.034,-1.54,.07,1.034,-1.428,.111,1.034,-1.336,.188,1.034,-1.276,.292,-1.034,-1.276,.292,-1.034,-1.336,.188,-1.034,-1.428,.111,-1.034,-1.54,.07,-1.034,-1.66,.07,-1.034,-1.773,.111,-1.034,-1.864,.188,-1.034,-1.924,.292,-1.034,-1.945,.41,-1.034,-1.924,.528,-1.034,-1.864,.632,-1.034,-1.772,.709,-1.034,-1.66,.75,-1.034,-1.54,.75,-1.034,-1.427,.709,-1.034,-1.336,.632,-1.034,-1.276,.528,-1.034,-1.255,.41,1.038,-1.512,.458,1.038,-1.327,.535,1.038,-1.409,.661,1.038,-1.558,.707,1.038,-1.579,.508,-1.038,-1.579,.508,-1.038,-1.558,.707,-1.038,-1.409,.661,-1.038,-1.327,.535,-1.038,-1.512,.458,1.038,-1.618,.508,1.038,-1.635,.708,1.038,-1.779,.669,1.038,-1.869,.542,1.038,-1.687,.46,-1.038,-1.687,.46,-1.038,-1.869,.542,-1.038,-1.779,.669,-1.038,-1.635,.708,-1.038,-1.618,.508,1.038,-1.699,.423,1.038,-1.894,.469,1.038,-1.902,.319,1.038,-1.809,.194,1.038,-1.674,.343,-1.038,-1.674,.343,-1.038,-1.809,.194,-1.038,-1.902,.319,-1.038,-1.894,.469,-1.038,-1.699,.423,1.038,-1.643,.32,1.038,-1.747,.149,1.038,-1.607,.095,1.038,-1.459,.145,1.038,-1.559,.319,-1.038,-1.559,.319,-1.038,-1.459,.145,-1.038,-1.607,.095,-1.038,-1.747,.149,-1.038,-1.643,.32,1.038,-1.527,.341,1.038,-1.397,.189,1.038,-1.303,.306,1.038,-1.304,.462,1.038,-1.501,.42,-1.038,-1.501,.42,-1.038,-1.304,.462,-1.038,-1.303,.306,-1.038,-1.397,.189,-1.038,-1.527,.341,-.52,2.663,.558,-.6,2.645,.848,.6,2.645,.848,.52,2.663,.558,.72,2.599,.964,.912,2.484,1.005,.895,2.484,1.063,.7,2.576,1.039,.5,2.642,.947,.5,2.654,.9,1,-2.392,1.068,.99,-2.392,1.161,.93,-2.567,1.126,.93,-2.576,1.034,-.5,2.654,.9,-.5,2.642,.947,-.7,2.576,1.039,-.895,2.484,1.063,-.912,2.484,1.005,-.72,2.599,.964,-.93,-2.576,1.034,-.93,-2.567,1.126,-.99,-2.392,1.161,-1,-2.392,1.068,-.93,-2.654,1.028,.93,-2.654,1.028,.91,-2.64,1.092,-.91,-2.64,1.092,-.3,-2.659,.639,.3,-2.659,.639,.3,-2.659,.825,-.3,-2.659,.825,1.026,.926,.5,1.026,.951,.5,1.018,.951,1.15,1.018,.926,1.15,-1.018,.926,1.15,-1.018,.951,1.15,-1.026,.951,.5,-1.026,.926,.5,1.026,-.105,.5,1.026,-.079,.5,1.018,-.079,1.15,1.018,-.105,1.15,-1.018,-.105,1.15,-1.018,-.079,1.15,-1.026,-.079,.5,-1.026,-.105,.5,1,.938,1.266,1.21,.92,1.266,1.21,1.067,1.266,1,1.104,1.266,1,.938,1.44,1.21,.92,1.44,1.21,1.067,1.44,1,1.104,1.44,-1,.938,1.266,-1.21,.92,1.266,-1.21,1.067,1.266,-1,1.104,1.266,-1,.938,1.44,-1.21,.92,1.44,-1.21,1.067,1.44,-1,1.104,1.44],CAR_F=[4,1,0,14,15,1,4,0,1,15,16,2,4,0,2,16,17,3,4,0,3,17,18,4,4,0,4,18,19,5,4,0,5,19,20,6,4,0,6,20,21,7,4,0,7,21,22,8,4,0,8,22,23,9,4,0,9,23,24,10,4,0,10,24,25,11,4,0,11,25,26,12,4,1,12,26,27,13,4,1,14,28,29,15,4,0,15,29,30,16,4,0,16,30,31,17,4,0,17,31,32,18,4,0,18,32,33,19,4,0,19,33,34,20,4,0,20,34,35,21,4,0,21,35,36,22,4,0,22,36,37,23,4,0,23,37,38,24,4,0,24,38,39,25,4,0,25,39,40,26,4,1,26,40,41,27,4,1,28,42,43,29,4,0,29,43,44,30,4,0,30,44,45,31,4,0,31,45,46,32,4,0,32,46,47,33,4,0,33,47,48,34,4,0,34,48,49,35,4,0,35,49,50,36,4,0,36,50,51,37,4,0,37,51,52,38,4,0,38,52,53,39,4,0,39,53,54,40,4,1,40,54,55,41,4,1,42,56,57,43,4,0,43,57,58,44,4,0,44,58,59,45,4,0,45,59,60,46,4,0,46,60,61,47,4,0,47,61,62,48,4,0,48,62,63,49,4,0,49,63,64,50,4,0,50,64,65,51,4,0,51,65,66,52,4,0,52,66,67,53,4,0,53,67,68,54,4,1,54,68,69,55,4,1,56,70,71,57,4,0,57,71,72,58,4,0,58,72,73,59,4,0,59,73,74,60,4,0,60,74,75,61,4,0,61,75,76,62,4,0,62,76,77,63,4,0,63,77,78,64,4,0,64,78,79,65,4,0,65,79,80,66,4,0,66,80,81,67,4,0,67,81,82,68,4,1,68,82,83,69,4,1,70,84,85,71,4,0,71,85,86,72,4,0,72,86,87,73,4,0,73,87,88,74,4,0,74,88,89,75,4,0,75,89,90,76,4,0,76,90,91,77,4,0,77,91,92,78,4,0,78,92,93,79,4,0,79,93,94,80,4,0,80,94,95,81,4,0,81,95,96,82,4,1,82,96,97,83,4,1,84,98,99,85,4,0,85,99,100,86,4,0,86,100,101,87,4,0,87,101,102,88,4,0,88,102,103,89,4,0,89,103,104,90,4,0,90,104,105,91,4,0,91,105,106,92,4,0,92,106,107,93,4,0,93,107,108,94,4,0,94,108,109,95,4,0,95,109,110,96,4,1,96,110,111,97,4,1,98,112,113,99,4,0,99,113,114,100,4,0,100,114,115,101,4,0,101,115,116,102,4,0,102,116,117,103,4,0,103,117,118,104,4,0,104,118,119,105,4,0,105,119,120,106,4,0,106,120,121,107,4,0,107,121,122,108,4,0,108,122,123,109,4,0,109,123,124,110,4,1,110,124,125,111,4,1,112,126,127,113,4,0,113,127,128,114,4,0,114,128,129,115,4,0,115,129,130,116,4,0,116,130,131,117,4,0,117,131,132,118,4,0,118,132,133,119,4,0,119,133,134,120,4,0,120,134,135,121,4,0,121,135,136,122,4,0,122,136,137,123,4,0,123,137,138,124,4,1,124,138,139,125,4,1,126,140,141,127,4,0,127,141,142,128,4,0,128,142,143,129,4,0,129,143,144,130,4,0,130,144,145,131,4,0,131,145,146,132,4,0,132,146,147,133,4,0,133,147,148,134,4,0,134,148,149,135,4,0,135,149,150,136,4,0,136,150,151,137,4,0,137,151,152,138,4,1,138,152,153,139,4,1,140,154,155,141,4,0,141,155,156,142,4,0,142,156,157,143,4,0,143,157,158,144,4,0,144,158,159,145,4,0,145,159,160,146,4,0,146,160,161,147,4,0,147,161,162,148,4,0,148,162,163,149,4,0,149,163,164,150,4,0,150,164,165,151,4,0,151,165,166,152,4,1,152,166,167,153,4,1,154,168,169,155,4,0,155,169,170,156,4,0,156,170,171,157,4,0,157,171,172,158,4,0,158,172,173,159,4,0,159,173,174,160,4,0,160,174,175,161,4,0,161,175,176,162,4,0,162,176,177,163,4,0,163,177,178,164,4,0,164,178,179,165,4,0,165,179,180,166,4,1,166,180,181,167,4,1,168,182,183,169,4,0,169,183,184,170,4,0,170,184,185,171,4,0,171,185,186,172,4,0,172,186,187,173,4,0,173,187,188,174,4,0,174,188,189,175,4,0,175,189,190,176,4,0,176,190,191,177,4,0,177,191,192,178,4,0,178,192,193,179,4,0,179,193,194,180,4,1,180,194,195,181,14,0,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,0,195,194,193,192,191,190,189,188,187,186,185,184,183,182,4,2,196,197,213,212,4,2,197,198,214,213,4,2,198,199,215,214,4,2,199,200,216,215,4,2,200,201,217,216,4,2,201,202,218,217,4,2,202,203,219,218,4,2,203,204,220,219,4,2,204,205,221,220,4,2,205,206,222,221,4,2,206,207,223,222,4,2,207,208,224,223,4,2,208,209,225,224,4,2,209,210,226,225,4,2,210,211,227,226,4,2,211,196,212,227,4,2,212,213,229,228,4,2,213,214,230,229,4,2,214,215,231,230,4,2,215,216,232,231,4,2,216,217,233,232,4,2,217,218,234,233,4,2,218,219,235,234,4,2,219,220,236,235,4,2,220,221,237,236,4,2,221,222,238,237,4,2,222,223,239,238,4,2,223,224,240,239,4,2,224,225,241,240,4,2,225,226,242,241,4,2,226,227,243,242,4,2,227,212,228,243,4,2,228,229,245,244,4,2,229,230,246,245,4,2,230,231,247,246,4,2,231,232,248,247,4,2,232,233,249,248,4,2,233,234,250,249,4,2,234,235,251,250,4,2,235,236,252,251,4,2,236,237,253,252,4,2,237,238,254,253,4,2,238,239,255,254,4,2,239,240,256,255,4,2,240,241,257,256,4,2,241,242,258,257,4,2,242,243,259,258,4,2,243,228,244,259,4,3,244,245,261,260,4,3,245,246,262,261,4,3,246,247,263,262,4,3,247,248,264,263,4,3,248,249,265,264,4,3,249,250,266,265,4,3,250,251,267,266,4,3,251,252,268,267,4,3,252,253,269,268,4,3,253,254,270,269,4,3,254,255,271,270,4,3,255,256,272,271,4,3,256,257,273,272,4,3,257,258,274,273,4,3,258,259,275,274,4,3,259,244,260,275,4,3,260,261,277,276,4,3,261,262,278,277,4,3,262,263,279,278,4,3,263,264,280,279,4,3,264,265,281,280,4,3,265,266,282,281,4,3,266,267,283,282,4,3,267,268,284,283,4,3,268,269,285,284,4,3,269,270,286,285,4,3,270,271,287,286,4,3,271,272,288,287,4,3,272,273,289,288,4,3,273,274,290,289,4,3,274,275,291,290,4,3,275,260,276,291,16,3,276,277,278,279,280,281,282,283,284,285,286,287,288,289,290,291,4,4,292,293,294,295,11,5,296,297,298,299,300,301,302,303,304,305,306,11,5,307,308,309,310,311,312,313,314,315,316,317,18,6,318,319,320,321,322,323,324,325,326,327,328,329,330,331,332,333,334,335,18,6,336,337,338,339,340,341,342,343,344,345,346,347,348,349,350,351,352,353,18,7,354,355,356,357,358,359,360,361,362,363,364,365,366,367,368,369,370,371,18,7,372,373,374,375,376,377,378,379,380,381,382,383,384,385,386,387,388,389,5,8,390,391,392,393,394,5,8,395,396,397,398,399,5,8,400,401,402,403,404,5,8,405,406,407,408,409,5,8,410,411,412,413,414,5,8,415,416,417,418,419,5,8,420,421,422,423,424,5,8,425,426,427,428,429,5,8,430,431,432,433,434,5,8,435,436,437,438,439,11,5,440,441,442,443,444,445,446,447,448,449,450,11,5,451,452,453,454,455,456,457,458,459,460,461,18,6,462,463,464,465,466,467,468,469,470,471,472,473,474,475,476,477,478,479,18,6,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,495,496,497,18,7,498,499,500,501,502,503,504,505,506,507,508,509,510,511,512,513,514,515,18,7,516,517,518,519,520,521,522,523,524,525,526,527,528,529,530,531,532,533,5,8,534,535,536,537,538,5,8,539,540,541,542,543,5,8,544,545,546,547,548,5,8,549,550,551,552,553,5,8,554,555,556,557,558,5,8,559,560,561,562,563,5,8,564,565,566,567,568,5,8,569,570,571,572,573,5,8,574,575,576,577,578,5,8,579,580,581,582,583,4,12,584,585,586,587,6,9,593,592,591,590,589,588,4,10,594,595,596,597,6,9,603,602,601,600,599,598,4,10,604,605,606,607,4,10,608,609,610,611,4,12,612,613,614,615,4,11,616,617,618,619,4,11,620,621,622,623,4,11,624,625,626,627,4,11,628,629,630,631,4,0,636,637,638,639,4,0,636,637,633,632,4,0,633,634,638,637,4,0,634,635,639,638,4,0,639,636,632,635,4,0,647,646,645,644,4,0,643,642,646,647,4,0,642,641,645,646,4,0,645,644,640,641,4,0,644,647,643,640];/*>CAR*/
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
  var dx=x-cam.x,dy=y-cam.y,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),u=dx*c-dy*s,v=Math.max(dx*s+dy*c,-cam.far*.86),p=1/(1+v/cam.far);
  return [cam.cx+u*cam.k*p,cam.cy-(v*Math.sin(cam.pitch)+z*cam.zx*Math.cos(cam.pitch))*cam.k*p,v];
};
Scene.prototype.paint=function(g,cam,st){
  var me=this,F=[],c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch)*cam.zx,k=cam.k,far=cam.far;
  function R(p){var dx=p[0]-cam.x,dy=p[1]-cam.y;return [dx*c-dy*s,dx*s+dy*c];}
  /* Lo que queda detrás de la cámara no se proyecta: con la perspectiva se
     daba vuelta y tapaba el cuadro entero (Terminal V de PortMiami,
     2027-01-02). Nada pasa de NEAR, y la tierra se corta ahí. */
  var NEAR=-far*.86;
  function S(q,z){var v=q[1]<NEAR?NEAR:q[1],p=1/(1+v/far);return [cam.cx+q[0]*k*p,cam.cy-(v*sp+z*cp)*k*p];}
  /* el barco de otra terminal que queda delante de la elegida se baja, como los garajes */
  var selV=null;if(st.sel)(me.m.terms||[]).forEach(function(x){if(x.id===st.sel&&x.c)selV=R(x.c)[1];});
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
    if(it.k==='land'){var q=slab(it.p.map(R),NEAR*.93,1e9);if(q.length>2)face(1e6,q.map(function(p){return S(p,0);}),rgb([27,37,64]),'rgba(146,176,232,.55)',1.2);}
    else if(it.k==='road')street(it.l,0,8,C.road,1,false);
    else if(it.k==='b'){
      var on=!it.g&&sel&&(!it.id||(','+it.id+',').indexOf(','+sel+',')>=0),t=on?mixS:0;
      var roof=mix(it.g?C.gRoof:C.roof,[92,112,164],t),wall=mix(it.g?C.gWall:C.wall,[34,42,72],t);
      /* lo de enfrente se baja para que no tape la calle */
      prism(it.p,0,it.g?it.h*(1-.9*mixS):it.h,roof,wall,16,1,it.g?null:(on?'rgba(255,'+(190+Math.round(40*(1-t)))+','+Math.round(235-175*t)+','+(.3+.55*t)+')':'rgba(150,180,235,.30)'),t>.02?rgb(C.gold,t):null);
    }
    else if(it.k==='fig')prism(it.p,it.z,it.h,C.plane,[120,132,160],60,1);
    else if(it.k==='ship'){
      var h=it.s,on2=sel&&it.id===sel,tt=on2?mixS:0,sc=h[3]||1,lo=!on2&&selV!=null&&R([h[0],h[1]])[1]<selV?1-.93*mixS:1;
      prism(placed(SHIP,h[0],h[1],h[2]*D2R,sc),0,13*lo,[226,232,244],mix([44,60,104],C.goldW,tt*.5),500,1);
      [[.9,13,9],[.8,22,8],[.66,30,7]].forEach(function(d){prism(placed(SHIP.map(function(p){return [p[0]*.86,p[1]*d[0]-4];}),h[0],h[1],h[2]*D2R,sc),d[1]*lo,d[2]*lo,[238,242,250],[196,206,226],500,1,'rgba(40,70,130,.5)');});
      prism(placed([[-5,-50],[5,-50],[5,-34],[-5,-34]],h[0],h[1],h[2]*D2R,sc),37*lo,10*lo,mix([210,60,60],C.gold,tt),[168,44,44],500,1);
    }
  });
  var depOn=lv==='dep'||!me.two,arrOn=lv==='arr'||!me.two,dim=.62;
  me.arr.forEach(function(l){var a=arrOn;street(l,me.zArr+.15,ROAD,a?mix([52,66,104],C.gold,.16):mix([44,56,90],C.low,.12),a||!me.zArr?1:1-.62*mixS,me.zArr>0,a?'rgba(240,203,66,.95)':'rgba(126,164,226,.45)');if(a)flow(l,me.zArr+.2,me.zArr>0,C.gold);});
  me.dep.forEach(function(l){var a=depOn;street(l,me.zDep+.15,ROAD,a?mix([52,66,104],C.gold,.16):mix([44,56,90],C.low,.12),a||!me.zDep?1:1-.62*mixS,me.zDep>0,a?'rgba(240,203,66,.95)':'rgba(126,164,226,.45)');if(a)flow(l,me.zDep+.2,me.zDep>0,C.gold);});
  /* El carro: una SUV moderna, en metros de verdad (5.7 × 2.04 × 1.9) por K.
     Su forma sale de tool/terminals/car.py, la misma en la app. Las caras que
     miran a la cámara, de la más lejana a la más cercana. */
  function suv(cx,cy,z0,h,K){
    var ch=Math.cos(h),sh=Math.sin(h),out=[],zk=K/cam.zx,Q=[],i,j;
    function T(x,y,z){var q=R([cx+(x*ch+y*sh)*K,cy+(-x*sh+y*ch)*K]);return [q[0],q[1],z*zk];}
    for(i=0;i<CAR_V.length;i+=3)Q.push(T(CAR_V[i],CAR_V[i+1],CAR_V[i+2]));
    [[1.5,3.3,.16],[1.3,3.1,.24],[1.1,2.95,.34]].forEach(function(o){var sd=[];for(i=0;i<24;i++){var a=i/24*Math.PI*2;sd.push(S(T(Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.55)*o[0],Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.55)*o[1],0),z0));}out.push([-1e9+out.length,sd,'rgba(4,6,14,'+o[2]+')',null,0]);});
    for(i=0;i<CAR_F.length;i+=CAR_F[i]+2){
      var n=CAR_F[i],m=CAR_M[CAR_F[i+1]],q=[],nx=0,ny=0,nz=0,d=0;
      for(j=0;j<n;j++)q.push(Q[CAR_F[i+2+j]]);
      for(j=0;j<n;j++){var A=q[j],B=q[(j+1)%n];nx+=(A[1]-B[1])*(A[2]+B[2]);ny+=(A[2]-B[2])*(A[0]+B[0]);nz+=(A[0]-B[0])*(A[1]+B[1]);d+=A[2]*sp-A[1]*cp;}
      if(-ny*cp+nz*sp<=0)continue;
      nz/=cam.zx;var l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      var k1=1,sky=0;
      if(m[3]===0)k1=.60+.52*Math.max(0,-nx*.34-ny*.50+nz*.80);
      else if(m[3]===2){k1=.9;sky=Math.pow(Math.max(0,-nx*.3-ny*.5+nz*.7),2)*.5+.05;}
      var col=rgb([Math.min(255,m[0]*k1+90*sky),Math.min(255,m[1]*k1+124*sky),Math.min(255,m[2]*k1+190*sky)]);
      out.push([d/n+m[4]*K,q.map(function(v){return S(v,z0+v[2]);}),col,col,.6]);
    }
    return out.sort(function(a,b){return a[0]-b[0];});
  }
  /* el carro y el círculo donde se para */
  if(st.stop){
    var p0=st.stop,r0=7+((st.t||0)%1.6)/1.6*16,al=1-((st.t||0)%1.6)/1.6,ring=[],i;
    for(i=0;i<26;i++){var an=i/26*Math.PI*2;ring.push(S(R([p0.x+Math.cos(an)*r0,p0.y+Math.sin(an)*r0]),p0.z+.4));}
    face(R([p0.x,p0.y])[1]-ROAD*.3,ring,null,'rgba(255,255,255,'+(.9*al*mixS).toFixed(3)+')',Math.max(1.2,k*1));
  }
  if(st.car){
    var cr=st.car;
    /* entero siempre: ni la calle, ni la esquina, ni el nivel de arriba le tapan nada */
    suv(cr.x,cr.y,cr.z+.3,cr.h,Math.min(9,Math.max(CAR_K,46/(5.7*k)))).forEach(function(f,i){F.push([-900-i*.001,f[1],f[2],f[3],f[4]]);});
  }
  F.sort(function(a,b){return b[0]-a[0];});
  /* Las caras seguidas que se pintan igual van en UN solo trazo (dueño
     2027-01-02, "se laggea"): eran ~2.000 rellenos y ~2.000 bordes por
     cuadro, y el mapa de al lado se quedaba sin tiempo. */
  g.lineJoin='round';
  for(i=0;i<F.length;){
    var f=F[i],n=i;g.beginPath();
    do{
      var P=F[n][1];g.moveTo(P[0][0],P[0][1]);for(var j=1;j<P.length;j++)g.lineTo(P[j][0],P[j][1]);
      if(f[2]||P.length>3)g.closePath();n++;
    }while(f[2]&&n<F.length&&n-i<96&&F[n][2]===f[2]&&F[n][3]===f[3]&&(F[n][4]||1)===(f[4]||1));
    if(f[2]){g.fillStyle=f[2];g.fill();}
    if(f[3]){g.strokeStyle=f[3];g.lineWidth=f[4]||1;g.stroke();}
    i=n;
  }
};

/* ── la vista: cámara, toques, rótulos ─────────────────────────────── */
function View(host,o){
  var me=this;me.o=o;me.host=host;me.level=o.level||'dep';me.sel=null;me.mix=0;me.t0=performance.now();me.drag=0;
  host.classList.add('t3d');host.innerHTML='<canvas></canvas><div class="t3d-l"></div><span class="t3d-c">© OpenStreetMap</span>';
  me.cv=host.firstChild;
  /* Medido en la computadora del dueño (2027-01-02): con el lienzo acelerado
     por la tarjeta de video cada cuadro de este dibujo (unas 2.000 caras
     chicas) tardaba 65-130 ms y la página entera quedaba en 10 cuadros por
     segundo; pintado por el procesador tarda ~5 ms y la página va a 58.
     willReadFrequently es lo que le pide eso al navegador. */
  me.g=me.cv.getContext('2d',{willReadFrequently:true})||me.cv.getContext('2d');me.lab=host.children[1];
  me._f=function(){me.frame();};
  me.still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  me.part(o.parts[0]);
  me._ro=window.ResizeObserver?new ResizeObserver(function(){me.size();}):null;if(me._ro)me._ro.observe(host);me.size();
  var d=null;
  me.cv.addEventListener('pointerdown',function(e){d={x:e.clientX,y:e.clientY,a:me.drag,m:0};try{me.cv.setPointerCapture(e.pointerId);}catch(x){}});
  me.cv.addEventListener('pointermove',function(e){if(!d)return;var dx=e.clientX-d.x;d.m=Math.max(d.m,Math.abs(dx),Math.abs(e.clientY-d.y));if(d.m>6)me.drag=Math.max(-70,Math.min(70,d.a+dx*.35));me.hot=performance.now()+900;me.wake();});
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
  size:function(){var r=this.host.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);this.hot=performance.now()+2600;this.w=r.width;this.h=r.height;this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.height*d);this.d=d;this.wake();},
  select:function(id,level){
    var me=this;if(level)me.level=level;
    var p=me.o.parts.filter(function(m){return m.terms.some(function(t){return t.id===id;});})[0];
    if(p&&p!==me.m)me.part(p);
    if(me.sel!==id){me.sel=id;me.mix=0;me.drive();}
    me.hot=performance.now()+3200;me.wake();
  },
  /* otra parte del aeropuerto (MCO: A y B, o C), o volver a la vista entera */
  show:function(m){this.sel=null;this.run=this.car=this.stop=this.face=null;this.part(m);this.hot=performance.now()+2600;this.wake();},
  clear:function(){if(!this.sel)return;this.sel=null;this.run=this.car=this.stop=this.face=null;this.hot=performance.now()+2200;this.wake();},
  setLevel:function(l){if(this.level!==l){this.level=l;if(this.sel)this.drive();this.hot=performance.now()+3200;this.wake();}},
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
    best.s=straight(best.l,best.s);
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
    var me=this,now=performance.now();me.raf=0;
    /* El ritmo: 60 por segundo mientras algo cambia (la cámara, el carro, lo
       elegido, el dedo); con solo el vaivén y las rayas, 30. Y mientras el
       mapa de la página vuela o carga, la mitad: el mapa va primero. */
    var hot=(me.hot||0)>now,busy=!!(me.o.busy&&me.o.busy()),gap=busy?(hot?0:30):0;
    if(gap&&me.lastPaint&&now-me.lastPaint<gap-5){me.wake();return;}
    me.lastPaint=now;
    var dt=Math.min(.08,(now-(me.last||now))/1000);me.last=now;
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

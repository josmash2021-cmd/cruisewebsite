/* Cruise · reserva nueva (book2) — núcleo compartido.
   Define window.B2: idioma, textos, llamadas al servidor, UN solo mapa,
   panel/hoja, ruta, pines y encuadre. flow.js (pasos 1-8) y trip.js (viaje
   en vivo) trabajan sobre esto.

   Rendimiento (la razón de esta página): aquí no hay setInterval, ni
   MutationObserver, ni medidas de layout en bucles. El mapa solo se
   redimensiona cuando su caja cambia de verdad (ResizeObserver) y nunca
   cambia de tamaño al pasar de un paso a otro: en el teléfono ocupa toda la
   pantalla y la hoja va encima; en la computadora es la columna derecha.
   requestAnimationFrame solo mientras algo se anima (el trazo de la ruta). */
(function(){
'use strict';

var CFG={
  mapbox:'pk.eyJ1Ijoiam9zbWFzaDMzIiwiYSI6ImNtcmt5YTZpazAxMjcyd3E1aDFoeTQ5dHgifQ.EsikYLhcdCRwxDNDwe9ALg',
  stripe:'pk_live_51T8W4JIO4JMEXI8bqM5p5Q16jeIRiaiOmp1zgAiISQFx0v67Sl2HvGAOdNRC00JfCqwgF6T2VD9J6bjXjucmA3SG00Rwg6MHdk',
  api:'https://cruise-api-proxy.cruise-api.workers.dev',
  key:'5dd56c3389b34d950d6c8391754b7541a854b88263343495fae21c7f93e335ad',
  railway:'https://cruiseapp2-production.up.railway.app',
  stat:'https://cruiseapp2-production.up.railway.app/static',
  /* Birmingham, AL: el mismo punto de arranque que book.html */
  center:[-86.8025,33.5207],zoom:11
};
var LANG=String(document.documentElement.lang||'es').slice(0,2)==='en'?'en':'es';
var STR={es:{},en:{}};
var reduceMotion=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
var mqMobile=window.matchMedia?matchMedia('(max-width: 768px)'):null;

function t(key,vars){
  var s=STR[LANG][key];
  if(s==null)s=STR.es[key];
  if(s==null)return key;
  if(typeof s==='function')return s(vars||{});
  if(vars)s=s.replace(/\{(\w+)\}/g,function(m,k){return vars[k]!=null?String(vars[k]):m;});
  return s;
}
function addStrings(o){
  if(!o)return;
  for(var l in o){if(!STR[l])STR[l]={};for(var k in o[l])STR[l][k]=o[l][k];}
}
if(window.B2_STRINGS)addStrings(window.B2_STRINGS);

function lsGet(k){try{return localStorage.getItem(k);}catch(_){return null;}}
function user(){try{var u=JSON.parse(lsGet('vr_au')||'null');return u&&typeof u==='object'?u:null;}catch(_){return null;}}
function token(){return lsGet('vr_at')||null;}
function isMobile(){return mqMobile?mqMobile.matches:innerWidth<=768;}

/* ── red ─────────────────────────────────────────────────────────────── */
function _handle(r){
  return r.text().then(function(txt){
    var data=null;
    try{data=txt?JSON.parse(txt):null;}catch(_){data={raw:txt};}
    if(!r.ok){
      var d=data&&(data.detail||data.error||data.message);
      if(d&&typeof d!=='string'){try{d=JSON.stringify(d);}catch(_){d=null;}}
      var e=new Error(d||('HTTP '+r.status));e.status=r.status;e.data=data;throw e;
    }
    return data;
  });
}
/* Proxy de Cloudflare con la web key, igual que book.html (Authorization:
   Bearer <web key>). El token del pasajero va en el cuerpo como user_token
   donde book.html lo manda; opts.auth==='user' lo usa como Bearer (así llama
   book.html a /auth/web/set-default-payment). */
function api(path,opts){
  opts=opts||{};
  var init={method:opts.method||(opts.body!==undefined?'POST':'GET'),headers:{'Authorization':'Bearer '+CFG.key}};
  if(opts.auth==='user'){var tk=token();if(tk)init.headers.Authorization='Bearer '+tk;}
  if(opts.body!==undefined){init.headers['Content-Type']='application/json';init.body=typeof opts.body==='string'?opts.body:JSON.stringify(opts.body);}
  if(opts.keepalive)init.keepalive=true;
  if(opts.signal)init.signal=opts.signal;
  return fetch(CFG.api+path,init).then(_handle);
}
/* Railway directo, con el JWT del pasajero: /auth/web/* (por el proxy esas
   rutas con token de usuario devolvían 401 — ver book.html L6553). */
function railway(path,opts){
  opts=opts||{};
  var init={method:opts.method||(opts.body!==undefined?'POST':'GET'),headers:{}};
  var tk=token();if(tk)init.headers.Authorization='Bearer '+tk;
  if(opts.body!==undefined){init.headers['Content-Type']='application/json';init.body=typeof opts.body==='string'?opts.body:JSON.stringify(opts.body);}
  if(opts.keepalive)init.keepalive=true;
  return fetch(CFG.railway+path,init).then(_handle);
}

/* ── hora del lugar de recogida ──────────────────────────────────────────
   Como la app (regla #68): la hora de una reserva es la del lugar de
   recogida. El servicio es Alabama + Florida; ahí la frontera central/este
   va por el meridiano −85 (Alabama y el oeste del panhandle = centro; la
   península = este) — la misma regla de respaldo que usa el servidor.
   Fuera de esa caja: la zona del navegador. */
function zoneFor(lat,lng){
  lat=Number(lat);lng=Number(lng);
  if(isFinite(lat)&&isFinite(lng)&&lat>=24&&lat<=35&&lng>=-88.6&&lng<=-79.7){
    if(lng< -85)return 'America/Chicago';
    /* este del meridiano y al norte de la línea FL/AL/GA = Georgia (este) */
    return 'America/New_York';
  }
  try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch(_){return 'UTC';}
}
var _dtf={};
function _parts(ms,zone){
  var f=_dtf[zone];
  if(!f){f=_dtf[zone]=new Intl.DateTimeFormat('en-US',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',weekday:'short'});}
  var o={};f.formatToParts(new Date(ms)).forEach(function(p){o[p.type]=p.value;});
  return {y:+o.year,m:+o.month,d:+o.day,h:(+o.hour)%24,mi:+o.minute,s:+o.second,wd:o.weekday};
}
/* reloj de pared en la zona → milisegundos UTC */
function wallToUtc(y,m,d,h,mi,zone){
  var guess=Date.UTC(y,m-1,d,h,mi);
  for(var i=0;i<2;i++){
    var p=_parts(guess,zone),asUtc=Date.UTC(p.y,p.m-1,p.d,p.h,p.mi);
    var want=Date.UTC(y,m-1,d,h,mi);
    guess+=want-asUtc;
  }
  return guess;
}
function fmtTime(when,lat,lng){
  var ms=when instanceof Date?when.getTime():(typeof when==='number'?when:Date.parse(when));
  if(!isFinite(ms))return '';
  var p=_parts(ms,zoneFor(lat,lng)),h=p.h%12||12;
  return h+':'+(p.mi<10?'0':'')+p.mi+' '+(p.h>=12?'PM':'AM');
}

/* ── mapa ────────────────────────────────────────────────────────────── */
var mapEl=document.getElementById('b2-map');
var panel=document.getElementById('b2-panel');
var mapUi=document.getElementById('b2-mapui');
var map=null,_mapResolve,mapReady=new Promise(function(r){_mapResolve=r;});
var _styleReady=false;

/* Recoloreo navy del sitio: copia de book.html (~L8030-8095), sin cambios. */
function navy(map){
  /* única diferencia con la copia: se salta la capa que el estilo no tiene
     (GL no lanza, escribe un error en la consola por cada una) */
  function _sp(lid,prop,val){try{if(map.getLayer(lid))map.setPaintProperty(lid,prop,val);}catch(e){}}
  function _sl(lid,prop,val){try{if(map.getLayer(lid))map.setLayoutProperty(lid,prop,val);}catch(e){}}
  _sp('background','background-color','#0A1128');
  _sp('land','background-color','#0A1128');
  _sp('landcover','fill-color','#0F1A36');
  _sp('landuse','fill-color','#0F1A36');
  _sp('water','fill-color','#070E22');
  _sp('water-shadow','fill-color','#070E22');
  _sp('building','fill-color','#111D3A');
  _sp('building-outline','fill-color','#111D3A');
  try{var _lbl=null,_lys=map.getStyle().layers;for(var i=0;i<_lys.length;i++)if(_lys[i].type==='symbol'&&_lys[i].layout&&_lys[i].layout['text-field']){_lbl=_lys[i].id;break;}
  map.addLayer({id:'vr3dB',source:'composite','source-layer':'building',filter:['all',['==','extrude','true'],['has','height']],type:'fill-extrusion',minzoom:15,paint:{'fill-extrusion-color':['interpolate',['linear'],['get','height'],0,'#1a2548',40,'#3d4f8c',150,'#8a6e1c'],'fill-extrusion-height':['interpolate',['linear'],['zoom'],15,0,15.8,['get','height']],'fill-extrusion-base':['get','min_height'],'fill-extrusion-opacity':.6,'fill-extrusion-vertical-gradient':true}},_lbl);}catch(e){}
  var GOLD='#D4AF37',GOLD_CASE='#B8960C';
  var GREY_ROAD='#2A2E3A',GREY_MINOR='#1E2128',GREY_CASE='#161820';
  ['road-motorway-trunk','road-motorway','road-trunk','road-motorway-trunk-link','road-motorway-navigation','road-trunk-navigation',
   'bridge-motorway-trunk','bridge-motorway','bridge-trunk','bridge-motorway-trunk-link',
   'tunnel-motorway-trunk','tunnel-motorway','tunnel-trunk','tunnel-motorway-trunk-link',
   'road-major','road-highway','motorway','trunk','highway','road-highway-motorway','road-highway-trunk'].forEach(function(lid){_sp(lid,'line-color',GOLD);});
  ['road-motorway-trunk-case','road-motorway-case','road-trunk-case','bridge-motorway-trunk-case','bridge-motorway-case','bridge-trunk-case',
   'tunnel-motorway-trunk-case','tunnel-motorway-case','tunnel-trunk-case','road-highway-case','road-major-case','motorway-case','trunk-case','highway-case'].forEach(function(lid){_sp(lid,'line-color',GOLD_CASE);});
  ['road-primary','road-secondary-tertiary','road-primary-link','road-secondary-tertiary-link','bridge-primary','bridge-secondary-tertiary','bridge-primary-link',
   'tunnel-primary','tunnel-secondary-tertiary','tunnel-primary-link'].forEach(function(lid){_sp(lid,'line-color',GREY_ROAD);});
  ['road-primary-case','road-secondary-tertiary-case','bridge-primary-case','bridge-secondary-tertiary-case','tunnel-primary-case','tunnel-secondary-tertiary-case'].forEach(function(lid){_sp(lid,'line-color',GREY_CASE);});
  ['road-street','road-minor','road-minor-low','road-street-low','road-service-link','road-path','road-pedestrian',
   'bridge-street','bridge-minor','tunnel-street','tunnel-minor'].forEach(function(lid){_sp(lid,'line-color',GREY_MINOR);});
  ['road-street-case','road-minor-case','bridge-street-case','bridge-minor-case','tunnel-street-case','tunnel-minor-case'].forEach(function(lid){_sp(lid,'line-color',GREY_CASE);});
  try{
    var allLayers=map.getStyle().layers,fwPat=/(motorway|trunk|highway)/i;
    allLayers.forEach(function(l){
      if(!l||!l.id||!fwPat.test(l.id)||/label|shield|number/.test(l.id))return;
      _sp(l.id,'line-color',/case/.test(l.id)?GOLD_CASE:GOLD);
    });
  }catch(e){}
  ['settlement-label','settlement-subdivision-label','settlement-minor-label'].forEach(function(lid){
    _sp(lid,'text-color','#8090b0');_sp(lid,'text-halo-color','#0a0e1a');_sp(lid,'text-halo-width',2);_sl(lid,'text-allow-overlap',false);
  });
  ['state-label','country-label'].forEach(function(lid){_sp(lid,'text-color','#6a7a98');_sp(lid,'text-halo-color','#0a0e1a');});
}

/* El mapa "de noche" con la lectura de Google, el mismo de la página de
   inicio (dueño 2026-12-24: "lo del mapa hazlo igual para el mapa de la
   página de book"). dark-v11 dibuja TODAS las calles en una sola capa
   (road-simple) y de un solo gris, y los ids de navy() son de un estilo
   anterior: casi ninguno existe. Aquí: jerarquía por clase (autopista dorado
   apagado > avenida > calle), agua más oscura que la tierra, parques en verde
   oscuro, letra Roboto y, hasta acercarse, solo los nombres de las vías
   principales. Aquí sí se ven los negocios: la gente busca su puerta. */
function night(map){
  function pp(id,prop,val){try{if(map.getLayer(id))map.setPaintProperty(id,prop,val);}catch(e){}}
  function sl(id,prop,val){try{if(map.getLayer(id))map.setLayoutProperty(id,prop,val);}catch(e){}}
  var LAND='#111a31';
  var byClass=['match',['get','class'],
    /* autopistas en azul claro, no doradas: en esta página el dorado es la
       línea del viaje, y dos cosas doradas se confundían */
    ['motorway','trunk'],'#7383b0',
    ['motorway_link','trunk_link'],'#5f6f9c',
    'primary','#5c6b93',
    ['secondary','tertiary'],'#445278',
    '#2c3858'];
  ['road-simple','bridge-simple','tunnel-simple'].forEach(function(id){pp(id,'line-color',byClass);});
  pp('bridge-case-simple','line-color','#0a1124');
  pp('land','background-color',LAND);
  pp('water','fill-color','#060c1a');
  pp('waterway','line-color','#060c1a');
  pp('landuse','fill-color',['match',['get','class'],['park','pitch','golf_course','cemetery','grass','wood','scrub'],'#112b2c','#141f3b']);
  pp('landcover','fill-color','#112b2c');
  pp('national-park','fill-color','#112b2c');
  pp('aeroway-polygon','fill-color','#1c2a4d');
  pp('aeroway-line','line-color','#31416d');
  pp('building','fill-color','#17223f');
  var FONT=['Roboto Medium','Arial Unicode MS Regular'];
  ['road-label-simple','settlement-major-label','settlement-minor-label','settlement-subdivision-label',
   'poi-label','airport-label','natural-point-label','natural-line-label','water-point-label',
   'water-line-label','waterway-label','state-label'].forEach(function(id){sl(id,'text-font',FONT);});
  pp('road-label-simple','text-color','#93a0bd');
  pp('road-label-simple','text-halo-color',LAND);
  pp('road-label-simple','text-halo-width',1.2);
  try{
    if(map.getLayer('road-label-simple'))map.setFilter('road-label-simple',['all',['has','name'],
      ['step',['zoom'],['match',['get','class'],['motorway','trunk','primary','secondary'],true,false],14,true]]);
  }catch(e){}
  ['settlement-major-label','settlement-minor-label'].forEach(function(id){
    pp(id,'text-color','#e3e8f4');pp(id,'text-halo-color',LAND);pp(id,'text-halo-width',1.4);
  });
  pp('settlement-subdivision-label','text-color','#8591ad');
  sl('poi-label','visibility','visible');
  pp('poi-label','text-color','#a9b8dc');
  pp('poi-label','text-halo-color',LAND);
  pp('poi-label','text-halo-width',1.2);
  pp('airport-label','text-color','#c9d3ea');
}

/* Detalle de cerca, a la manera de Google (dueño 2026-12-24: "los highway
   son líneas pero en Google están así… algunos comercios, los highway y los
   semáforos"). Todo sale de los mismos tiles que el mapa ya descargó:
   - autopistas y avenidas como superficie ancha con borde, y rayas de carril
     (los tiles no traen cuántos carriles hay: las rayas son un dibujo, 3
     carriles en autopista y 2 en avenida, no un dato);
   - escudos de ruta (595, 84) con el número del tile;
   - semáforos donde el tile los marca;
   - comercios con su círculo de color y su nombre.
   Las imágenes se dibujan aquí mismo, sin archivos nuevos. */
function detail(map){
  var SRC='composite';
  function has(id){try{return !!map.getLayer(id);}catch(e){return false;}}
  function img(name,w,h,draw){
    try{
      if(map.hasImage(name))return;
      var k=2,c=document.createElement('canvas');c.width=w*k;c.height=h*k;
      var x=c.getContext('2d');x.scale(k,k);draw(x,w,h);
      map.addImage(name,x.getImageData(0,0,w*k,h*k),{pixelRatio:k});
    }catch(e){}
  }
  /* asfalto + rayas de carril, para line-pattern (alto = ancho de la vía) */
  img('b2-pat-hw',26,48,function(x,w,h){
    x.fillStyle='#6272a4';x.fillRect(0,0,w,h);x.fillStyle='rgba(236,240,250,.62)';
    x.fillRect(0,h/2-h/6-1.1,11,2.2);x.fillRect(0,h/2+h/6-1.1,11,2.2);
  });
  img('b2-pat-av',26,48,function(x,w,h){
    x.fillStyle='#465480';x.fillRect(0,0,w,h);x.fillStyle='rgba(236,240,250,.5)';
    x.fillRect(0,h/2-1.2,11,2.4);
  });
  /* ── imágenes ── */
  var POI={ /* clase del tile → color y dibujo (viewBox 24) */
    food:{c:'#f08a3c',d:'M8 3v6.5a2.2 2.2 0 0 0 1.6 2.1V21h1.8v-9.4A2.2 2.2 0 0 0 13 9.5V3h-1.3v5.4h-.9V3H9.6v5.4h-.9V3zM17.5 3c-1.5.6-2.5 2.6-2.5 5.2V13h1.7v8h1.8V3z'},
    shop:{c:'#3d8bff',d:'M6.2 8.5h11.6l-.9 11.5H7.1zM9 8.5V7a3 3 0 0 1 6 0v1.5h-1.6V7a1.4 1.4 0 0 0-2.8 0v1.5z'},
    grocery:{c:'#3d8bff',d:'M3.5 5h2.6l1.9 9h8.9l1.9-6.7H8.2l-.4-1.7zM9.3 16.3a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm6.6 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z'},
    health:{c:'#ef5565',d:'M10 5h4v5h5v4h-5v5h-4v-5H5v-4h5z'},
    fuel:{c:'#8f7cf0',d:'M6 4h7.5v16H6zm1.8 2v4.2h3.9V6zM13.5 9h1.6l2.4 2.3v6a.9.9 0 0 0 1.8 0V9.6l-1.9-2 1.1-1 2.5 2.5v8.2a2.6 2.6 0 0 1-5.2 0v-5.4l-.7-.7h-1.6z'},
    stay:{c:'#e06bb5',d:'M3.5 6h1.8v6.5H12V8.6h5.2a3.3 3.3 0 0 1 3.3 3.3V18h-1.8v-2.6H5.3V18H3.5zm4.4 1.6a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2z'},
    park:{c:'#3fb875',d:'M12 2.8l5 6.6h-2.8l3.8 5.4h-5v4.4h-2v-4.4H6l3.8-5.4H7z'},
    other:{c:'#7d8db3',d:'M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6z'}
  };
  Object.keys(POI).forEach(function(k){
    img('b2-poi-'+k,26,26,function(x,w,h){
      x.beginPath();x.arc(w/2,h/2,12,0,6.2832);x.fillStyle='#fff';x.fill();
      x.beginPath();x.arc(w/2,h/2,10.4,0,6.2832);x.fillStyle=POI[k].c;x.fill();
      x.save();x.translate(w/2-7.2,h/2-7.2);x.scale(.6,.6);x.fillStyle='#fff';x.fill(new Path2D(POI[k].d),'evenodd');x.restore();
    });
  });
  img('b2-light',14,30,function(x,w,h){
    function rr(a,b,c,d,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+c,b,a+c,b+d,r);x.arcTo(a+c,b+d,a,b+d,r);x.arcTo(a,b+d,a,b,r);x.arcTo(a,b,a+c,b,r);x.closePath();}
    rr(.5,.5,w-1,h-1,5);x.fillStyle='#fff';x.fill();
    rr(2,2,w-4,h-4,3.6);x.fillStyle='#1b2030';x.fill();
    [['#f25b4b',7.4],['#f6c443',15],['#48c774',22.6]].forEach(function(p){x.beginPath();x.arc(w/2,p[1],3,0,6.2832);x.fillStyle=p[0];x.fill();});
  });
  img('b2-sh-i',26,26,function(x,w,h){ /* interestatal: escudo azul con la franja roja */
    var sh=new Path2D('M3 4.5c3 1 6.3.3 10-2 3.700 2.300 7 3 10 2 .6 6.300-.5 14-10 19.500C3.500 18.500 2.400 10.800 3 4.500z');
    x.fillStyle='#fff';x.fill(sh);
    x.save();x.translate(w/2,h/2);x.scale(.86,.86);x.translate(-w/2,-h/2);
    x.fillStyle='#2f66d0';x.fill(sh);
    x.save();x.clip(sh);x.fillStyle='#d94a48';x.fillRect(0,0,w,8.6);x.restore();
    x.restore();
  });
  img('b2-sh-r',28,22,function(x,w,h){ /* ruta estatal o nacional: placa blanca */
    function rr(a,b,c,d,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+c,b,a+c,b+d,r);x.arcTo(a+c,b+d,a,b+d,r);x.arcTo(a,b+d,a,b,r);x.arcTo(a,b,a+c,b,r);x.closePath();}
    rr(1,1,w-2,h-2,7);x.fillStyle='#10131c';x.fill();
    rr(2.4,2.4,w-4.8,h-4.8,5.6);x.fillStyle='#f4f6fa';x.fill();
  });
  /* ── capas ── */
  var before=has('road-label-simple')?'road-label-simple':undefined;
  var BIG=['match',['get','class'],['motorway','trunk'],true,false];
  var MID=['match',['get','class'],['primary','secondary'],true,false];
  var LINE=['==',['geometry-type'],'LineString'];
  function wide(k){ /* ancho de la superficie, en px, por zoom */
    return ['interpolate',['exponential',1.6],['zoom'],13.5,2.6*k,15,8*k,16,13*k,17,21*k,18,33*k];
  }
  function add(l){try{if(!has(l.id))map.addLayer(l,before);}catch(e){}}
  /* rampas de entrada y salida: también calle, más angostas */
  var RAMP=['match',['get','class'],['motorway_link','trunk_link'],true,false];
  /* flecha del sentido de la vía, como la pintada en el asfalto: fina, para
     que quepa dentro de un carril sin pisar las rayas */
  img('b2-arrow',20,8,function(x,w,h){
    x.fillStyle='rgba(236,240,250,.9)';
    x.beginPath();x.moveTo(1,3.1);x.lineTo(11.5,3.1);x.lineTo(11.5,.8);x.lineTo(19,4);x.lineTo(11.5,7.2);x.lineTo(11.5,4.9);x.lineTo(1,4.9);x.closePath();x.fill();
  });
  /* Dos pasadas: primero lo que va a nivel del suelo y luego los puentes,
     para que la calle de arriba tape las rayas de carril de la de abajo
     (dueño 2026-12-25: las rayas de una vía salían encima del puente). */
  function surf(S,X){
  add({id:'b2-ramp-case'+S,type:'line',source:SRC,'source-layer':'road',minzoom:13.5,filter:['all',LINE,X,RAMP],
    /* borde sin punta redonda: en la unión con otra vía la punta dibujaba un
       arco oscuro encima del asfalto (dueño 2026-12-25: "arregla esas uniones") */
    layout:{'line-cap':'butt','line-join':'round'},
    paint:{'line-color':'#0b1226','line-width':wide(.62)}});
  add({id:'b2-ramp'+S,type:'line',source:SRC,'source-layer':'road',minzoom:13.5,filter:['all',LINE,X,RAMP],
    layout:{'line-cap':'round','line-join':'round'},
    paint:{'line-color':'#56669a','line-width':wide(.52)}});
  add({id:'b2-hw-case'+S,type:'line',source:SRC,'source-layer':'road',minzoom:13.5,filter:['all',LINE,X,BIG],
    layout:{'line-cap':'butt','line-join':'round'},
    paint:{'line-color':'#0b1226','line-width':wide(1.1)}});
  add({id:'b2-hw'+S,type:'line',source:SRC,'source-layer':'road',minzoom:13.5,filter:['all',LINE,X,BIG],
    layout:{'line-cap':'butt','line-join':'round'},
    paint:{'line-color':'#6272a4','line-width':wide(1)}});
  add({id:'b2-av-case'+S,type:'line',source:SRC,'source-layer':'road',minzoom:14.5,filter:['all',LINE,X,MID],
    layout:{'line-cap':'butt','line-join':'round'},
    paint:{'line-color':'#0b1226','line-width':wide(.78)}});
  add({id:'b2-av'+S,type:'line',source:SRC,'source-layer':'road',minzoom:14.5,filter:['all',LINE,X,MID],
    layout:{'line-cap':'butt','line-join':'round'},
    paint:{'line-color':'#465480','line-width':wide(.68)}});
  /* rayas de carril: dos en autopista (3 carriles), una en avenida. Van
     DENTRO del dibujo de la calle (un patrón: asfalto + rayas), no en una
     capa aparte: así la vía que pasa por encima tapa entera a la de abajo y
     sus rayas no se ven a través (dueño 2026-12-25). */
  function pat(id,filter,image,k,z0){
    add({id:id,type:'line',source:SRC,'source-layer':'road',minzoom:z0,filter:['all',LINE,X,filter],
      layout:{'line-cap':'butt','line-join':'round'},
      paint:{'line-pattern':image,'line-width':wide(k),
        'line-opacity':['interpolate',['linear'],['zoom'],z0,0,z0+.6,1]}});
  }
  pat('b2-lane-a'+S,BIG,'b2-pat-hw',1,15.4);
  pat('b2-lane-c'+S,MID,'b2-pat-av',.68,15.8);
  /* flechas del sentido, muy de cerca (dueño: "faltan las flechas si se le
     hace mucho zoom"). Solo en vías de un sentido: el tile dice cuáles son y
     la línea viene dibujada en el sentido en que se maneja. Van en cada
     pasada, para que un puente tape las flechas de la vía de abajo, y en
     avenida (raya al centro) van en el carril derecho, no encima de la raya
     (dueño 2026-12-25: "arregla las flechas"). */
  function arrows(id,filter,off){
    var lay={'symbol-placement':'line','symbol-spacing':['interpolate',['linear'],['zoom'],16.4,170,18,260],
      'icon-image':'b2-arrow','icon-rotation-alignment':'map','icon-pitch-alignment':'map',
      'icon-size':['interpolate',['linear'],['zoom'],16.4,.7,18,1.05],
      'icon-allow-overlap':true,'icon-ignore-placement':true,'icon-padding':2};
    if(off)lay['icon-offset']=['interpolate',['linear'],['zoom'],16.4,['literal',[0,3.5]],18,['literal',[0,5.4]]];
    add({id:id,type:'symbol',source:SRC,'source-layer':'road',minzoom:16.4,
      filter:['all',LINE,X,['==',['to-string',['get','oneway']],'true'],filter],layout:lay,
      paint:{'icon-opacity':['interpolate',['linear'],['zoom'],16.4,0,16.9,1]}});
  }
  /* solo en las vías a nivel del suelo: en un cruce de puentes unas flechas
     salían cruzadas encima de otra vía (dueño 2026-12-25) */
  if(!S){arrows('b2-arrows'+S,['match',['get','class'],['motorway','trunk','tertiary','street','motorway_link','trunk_link','primary_link','secondary_link'],true,false],false);
    arrows('b2-arrows-m'+S,MID,true);}
  }
  /* el borde ancho y oscuro que el estilo base pone a los puentes asomaba a
     los lados de estas vías y se cortaba en seco donde empieza el puente */
  try{if(has('bridge-case-simple'))map.setPaintProperty('bridge-case-simple','line-opacity',['interpolate',['linear'],['zoom'],13.3,1,14,0]);}catch(e){}
  surf('',['!=',['get','structure'],'bridge']);
  surf('-br',['==',['get','structure'],'bridge']);
  /* semáforos y escudos van por encima de los nombres de calle */
  function top(l){try{if(!has(l.id))map.addLayer(l,has('poi-label')?'poi-label':undefined);}catch(e){}}
  /* UN semáforo por cruce, en el centro (dueño: "en Google sale uno"). El
     tile trae uno por cada sentido y carril que llega al cruce (aquí salían
     cuatro encimados): se juntan los que están a menos de 45 m y se dibuja
     uno solo en el punto medio. */
  var LSRC='b2-lights-src';
  try{if(!map.getSource(LSRC))map.addSource(LSRC,{type:'geojson',data:{type:'FeatureCollection',features:[]}});}catch(e){}
  top({id:'b2-lights',type:'symbol',source:LSRC,minzoom:15.3,
    layout:{'icon-image':'b2-light','icon-size':['interpolate',['linear'],['zoom'],15.3,.6,17.5,1],'icon-allow-overlap':true,'icon-ignore-placement':true}});
  function lights(){
    try{
      var src=map.getSource(LSRC);if(!src)return;
      if(map.getZoom()<15.2){if(map.__b2LightsN){map.__b2LightsN=0;src.setData({type:'FeatureCollection',features:[]});}return;}
      var fs=map.querySourceFeatures(SRC,{sourceLayer:'road',filter:['all',['==',['geometry-type'],'Point'],['==',['get','class'],'traffic_signals']]});
      var seen={},cl=[];
      for(var i=0;i<fs.length;i++){
        var c=fs[i].geometry&&fs[i].geometry.coordinates;if(!c)continue;
        var key=c[0].toFixed(6)+','+c[1].toFixed(6);if(seen[key])continue;seen[key]=1;   /* el mismo punto llega en varios tiles */
        var hit=null,kx=Math.cos(c[1]*Math.PI/180)*111320;
        for(var j=0;j<cl.length;j++){
          var dx=(cl[j].x-c[0])*kx,dy=(cl[j].y-c[1])*110540;
          if(dx*dx+dy*dy<45*45){hit=cl[j];break;}
        }
        if(hit){hit.sx+=c[0];hit.sy+=c[1];hit.n++;hit.x=hit.sx/hit.n;hit.y=hit.sy/hit.n;}
        else cl.push({x:c[0],y:c[1],sx:c[0],sy:c[1],n:1});
      }
      var sig=cl.length+':'+cl.map(function(k){return k.x.toFixed(5)+k.y.toFixed(5);}).join('');
      if(sig===map.__b2LightsSig)return;
      map.__b2LightsSig=sig;map.__b2LightsN=cl.length;
      src.setData({type:'FeatureCollection',features:cl.map(function(k){return {type:'Feature',properties:{},geometry:{type:'Point',coordinates:[k.x,k.y]}};})});
    }catch(e){}
  }
  if(!map.__b2LightsOn){
    map.__b2LightsOn=true;
    var lt=null,later=function(){clearTimeout(lt);lt=setTimeout(lights,180);};
    map.on('moveend',later);
    map.on('sourcedata',function(e){if(e&&e.sourceId===SRC&&e.isSourceLoaded)later();});
  }
  map.__b2LightsSig='';
  lights();
  top({id:'b2-shields',type:'symbol',source:SRC,'source-layer':'road',minzoom:10.5,
    filter:['all',LINE,['has','ref'],['<=',['length',['get','ref']],5],['match',['get','class'],['motorway','trunk','primary','secondary'],true,false]],
    /* pocos escudos: cada tramo de la vía traía el suyo y de lejos salían cinco «595» seguidos */
    layout:{'symbol-placement':'line','symbol-spacing':['interpolate',['linear'],['zoom'],11,700,16,1100],'icon-padding':70,
      'icon-image':['case',['in','interstate',['coalesce',['get','shield'],'']],'b2-sh-i','b2-sh-r'],
      'icon-rotation-alignment':'viewport','text-rotation-alignment':'viewport','text-pitch-alignment':'viewport','icon-pitch-alignment':'viewport',
      'text-field':['get','ref'],'text-font':['DIN Pro Bold','Arial Unicode MS Bold'],'text-size':10.5,'text-letter-spacing':.02,
      'text-offset':['case',['in','interstate',['coalesce',['get','shield'],'']],['literal',[0,.18]],['literal',[0,.05]]],
      'icon-size':['interpolate',['linear'],['zoom'],11,.78,16,1]},
    paint:{'text-color':['case',['in','interstate',['coalesce',['get','shield'],'']],'#ffffff','#10131c']}});
  /* comercios: círculo de color + nombre del mismo color, a la derecha */
  if(has('poi-label')){
    var cls=['coalesce',['get','class'],''];
    var kind=['match',cls,
      ['food_and_drink'],'food',
      ['food_and_drink_stores'],'grocery',
      ['store_like','commercial_services'],'shop',
      ['medical'],'health',
      ['motorist'],'fuel',
      ['lodging'],'stay',
      ['park_like'],'park',
      'other'];
    try{
      map.setLayoutProperty('poi-label','icon-image',['concat','b2-poi-',kind]);
      map.setLayoutProperty('poi-label','icon-size',['interpolate',['linear'],['zoom'],14,.7,17,1]);
      map.setLayoutProperty('poi-label','text-anchor','left');
      map.setLayoutProperty('poi-label','text-justify','left');
      map.setLayoutProperty('poi-label','text-offset',[1.05,0]);
      map.setLayoutProperty('poi-label','text-size',['interpolate',['linear'],['zoom'],14,11.5,17,13.5]);
      map.setLayoutProperty('poi-label','text-max-width',9);
      map.setPaintProperty('poi-label','icon-opacity',1);
      map.setPaintProperty('poi-label','text-color',['match',kind,
        'food','#ffa565','grocery','#7ab4ff','shop','#7ab4ff','health','#ff8a95','fuel','#b3a4ff','stay','#f29bd2','park','#6fd49a','#a9b8dc']);
      map.setFilter('poi-label',['all',['has','name'],['<=',['get','filterrank'],['step',['zoom'],1,15,2,16,3,17,4]]]);
    }catch(e){}
  }
}

/* inclinación en reposo del mapa de reservar (dueño 2026-12-24: "falta
   inclinación"): la misma suave de la página de inicio. La página del viaje
   en vivo (trip.js) sigue plana: su encuadre se calcula visto desde arriba. */
var REST_PITCH=25;

function _lastCenter(){
  try{var o=JSON.parse(lsGet('b2_last_loc')||'null');if(o&&isFinite(o.lng)&&isFinite(o.lat))return [o.lng,o.lat];}catch(_){}
  return null;
}
var userMoved=false,lastFit=null;
/* tamaños que dan los ResizeObserver: el encuadre y los rótulos nunca leen
   el layout (ni siquiera cuando el mapa se mueve cuadro a cuadro) */
var _mapW=0,_mapH=0,_panelH=0;
function initMap(){
  if(!window.mapboxgl||!mapEl){console.warn('[B2] Mapbox GL no cargó');return;}
  mapboxgl.accessToken=CFG.mapbox;
  var c=_lastCenter();
  map=new mapboxgl.Map({
    container:mapEl,style:'mapbox://styles/mapbox/dark-v11',
    center:c||CFG.center,zoom:c?14:CFG.zoom,pitch:REST_PITCH,
    attributionControl:false,antialias:false,trackResize:false,
    /* la cámara se inclina sola al dibujar la ruta (dueño 2026-12-22); el dedo nunca inclina */
    maxPitch:45,dragRotate:false,pitchWithRotate:false,touchPitch:false,
    fadeDuration:120,cooperativeGestures:false,keyboard:false,
    /* en una pantalla grande y densa el mapa pintaba 4 millones de puntos por
       cuadro y el vuelo de la cámara iba a tirones: nunca más de ~3 millones */
    pixelRatio:(function(){try{var d=window.devicePixelRatio||1,r=mapEl.getBoundingClientRect(),a=Math.max(1,r.width*r.height);return Math.max(1.25,Math.min(d,Math.sqrt(3e6/a)));}catch(_){return window.devicePixelRatio||1;}})(),
    /* lo ya bajado se queda a mano: al alejarse hay con qué pintar */
    maxTileCacheSize:600
  });
  try{map.touchZoomRotate.disableRotation();}catch(_){}
  map.on('style.load',function(){
    navy(map);
    night(map);
    detail(map);
    /* imagen transparente del "escudo": una capa de símbolos sobre la ruta
       que aparta los nombres de calle (regla #112 de la app) */
    try{if(!map.hasImage('b2-shield'))map.addImage('b2-shield',{width:18,height:18,data:new Uint8Array(18*18*4)});}catch(_){}
    _styleReady=true;
    /* tras un cambio de estilo las rutas se vuelven a poner */
    Object.keys(ROUTES).forEach(function(id){var r=ROUTES[id];_addRouteLayers(id,r.coords,r.o,false);});
  });
  map.once('load',function(){B2.map=map;_mapResolve(map);});
  /* El mapa completo desde el primer momento (dueño 2027-01-02: al elegir un
     aeropuerto o un puerto la vista se aleja y el mapa quedaba a medio
     cargar unos segundos, con un solo cuadro pintado). En cuanto el mapa
     descansa se bajan, sin mover nada, los cuadros de la zona vista de lejos:
     cuando la cámara se aleja ya hay mapa que mostrar. */
  map.once('idle',function(){
    try{var c0=map.getCenter();
      map.easeTo({center:c0,zoom:9.4,pitch:0,bearing:0,duration:1200,preloadOnly:true});
      setTimeout(function(){try{map.easeTo({center:c0,zoom:11.6,pitch:0,bearing:0,duration:600,preloadOnly:true});}catch(_){}},900);
    }catch(_){}
  });
  /* los rótulos se reacomodan al terminar cualquier movimiento (también los de trip.js) */
  var _lsT=0;
  map.on('moveend',function(){clearTimeout(_lsT);_lsT=setTimeout(_labelSides,80);});
  /* el usuario movió el mapa: ya no se re-encuadra solo */
  ['dragstart','wheel','touchstart'].forEach(function(ev){map.on(ev,function(e){if(e&&e.originalEvent)userMoved=true;});});
  /* movieron el mapa de verdad: sale el botón de recentrar (dueño 2026-12-22) */
  ['dragstart','wheel','zoomstart','rotatestart','pitchstart'].forEach(function(ev){map.on(ev,function(e){if(e&&e.originalEvent)_rcShow(true);});});
  /* solo un cambio real de tamaño redimensiona el lienzo */
  if(window.ResizeObserver){
    var lw=0,lh=0;
    new ResizeObserver(function(ents){
      var r=ents[0].contentRect;
      _mapW=r.width;_mapH=r.height;
      if(Math.abs(r.width-lw)<1&&Math.abs(r.height-lh)<1)return;
      lw=r.width;lh=r.height;
      map.resize();
    }).observe(mapEl);
  }else{
    addEventListener('resize',function(){map.resize();});
  }
}

/* ── rutas (capas GL con degradado dorado→blanco, fuente con lineMetrics) ── */
var ROUTES={};
function _routeLayerIds(id){var s='b2r-'+id;return [s+'-glow',s+'-case',s+'-line',s+'-shield'];}
function _removeRouteLayers(id){
  if(!map)return;
  _routeLayerIds(id).forEach(function(l){try{if(map.getLayer(l))map.removeLayer(l);}catch(_){}});
}
function _addRouteLayers(id,coords,o,animate){
  var sid='b2r-'+id,data={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords}};
  var src=map.getSource(sid);
  if(src)src.setData(data);else map.addSource(sid,{type:'geojson',data:data,lineMetrics:true});
  _removeRouteLayers(id);
  var L={'line-cap':'round','line-join':'round'},w=o.width||(isMobile()?5.5:6.5),T=animate?[0,1]:[1,1];
  if(o.style==='faint'){
    map.addLayer({id:sid+'-line',type:'line',source:sid,layout:L,paint:{'line-color':'#ffffff','line-opacity':.28,'line-width':w}});
  }else{
    map.addLayer({id:sid+'-glow',type:'line',source:sid,layout:L,paint:{'line-color':'#E8C547','line-width':w+10,'line-opacity':.22,'line-blur':8,'line-trim-offset':T}});
    map.addLayer({id:sid+'-case',type:'line',source:sid,layout:L,paint:{'line-color':'#06070a','line-width':w+3,'line-opacity':.8,'line-trim-offset':T}});
    map.addLayer({id:sid+'-line',type:'line',source:sid,layout:L,paint:{'line-width':w,'line-gradient':['interpolate',['linear'],['line-progress'],0,'#E8C547',1,'#FFFFFF'],'line-trim-offset':T}});
  }
  /* escudo invisible: los nombres que tocan la línea se apartan */
  try{map.addLayer({id:sid+'-shield',type:'symbol',source:sid,layout:{'symbol-placement':'line','symbol-spacing':9,'icon-image':'b2-shield','icon-allow-overlap':true,'icon-ignore-placement':false,'icon-rotation-alignment':'map'}});}catch(_){}
  /* los semáforos van ENCIMA de la línea del viaje (si no, la línea los tapaba) */
  try{if(map.getLayer('b2-lights'))map.moveLayer('b2-lights');}catch(_){}
  if(animate&&o.style!=='faint')_animateTrim(id);
}
var _trimRaf=0;
function _animateTrim(id){
  var sid='b2r-'+id,ids=[sid+'-glow',sid+'-case',sid+'-line'],st=0,dur=1100;
  cancelAnimationFrame(_trimRaf);
  function frame(now){
    if(!st)st=now;
    var k=Math.min(1,(now-st)/dur),p=1-Math.pow(1-k,3);
    ids.forEach(function(l){if(map.getLayer(l))map.setPaintProperty(l,'line-trim-offset',[p,1],{validate:false});});
    if(k<1)_trimRaf=requestAnimationFrame(frame);else _trimRaf=0;
  }
  _trimRaf=requestAnimationFrame(frame);
}
function drawRoute(id,coords,o){
  o=o||{};
  if(!coords||coords.length<2){clearRoute(id);return Promise.resolve();}
  ROUTES[id]={coords:coords,o:{style:o.style||'gold',width:o.width}};
  return mapReady.then(function(){
    if(!ROUTES[id]||ROUTES[id].coords!==coords)return;
    var anim=o.animate!==false&&!reduceMotion&&(o.style||'gold')==='gold';
    if(_styleReady)_addRouteLayers(id,coords,ROUTES[id].o,anim);
  });
}
function clearRoute(id){
  delete ROUTES[id];
  if(!map)return;
  _removeRouteLayers(id);
  try{if(map.getSource('b2r-'+id))map.removeSource('b2r-'+id);}catch(_){}
}

/* ── pines (DOM sobre chevrones, como pins.js / la app #106) ─────────── */
var ICON={
  dot:'<circle cx="0" cy="-25" r="4.6" fill="#000"/>',
  plane:'<path d="M0-4l-1.6 1.2V1L-6 3.6V5l4.4-1.4V6.4L-3 7.6V8.8L0 8l3 .8V7.6L1.6 6.4V3.6L6 5V3.6L1.6 1V-2.8z" fill="#000" transform="translate(0,-25) scale(.95)"/>',
  flag:'<path d="M-3.5-31v12M-3.5-31h7.5l-1.6 3 1.6 3h-7.5" fill="none" stroke="#000" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  ship:'<path d="M-6-23h12l-2 4h-8zM-4-27h8v4h-8zM-1-30h2v3h-2z" fill="#000"/>'
};
/* los pines son los de la app, dibujados por la app misma (2026-12-22, dueño:
   "utiliza los pines que utilizamos en la app"): copa dorada con su ícono sobre
   dos chevrones. El CENTRO de la imagen es el punto exacto. */
var _PIN_BASE=(function(){var s=document.querySelector('script[src*="book2/core.js"]');return (s?s.src.replace(/core\.js.*$/,''):'assets/book2/')+'pins/';})();
var _PIN_FILE={dot:'person',flag:'home',plane:'plane',ship:'ship'};
function _pinSvg(kind,icon){
  return '<img class="b2-pin__img" src="'+_PIN_BASE+(_PIN_FILE[icon]||(kind==='b'?'home':'person'))+'.png?v=20261222a" width="53" height="103" alt="" draggable="false">';
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var PINS={pickup:null,dropoff:null,you:null};
function _pinMarker(slot,kind){
  var el=document.createElement('div');el.className='b2-pin b2-pin--'+kind;
  /* el letrero de la app (AnimatedMapLabel): cuadrito dorado con ícono,
     rótulo dorado chico, nombre y, debajo, la calle o la ciudad */
  el.innerHTML='<div class="b2-pin__lbl" hidden><span class="b2-pin__ic"></span><span class="b2-pin__tx"><small></small><b></b><i></i></span></div><div class="b2-pin__body"></div>';
  /* el centro de la imagen (entre los dos chevrones) es el punto exacto */
  var m=new mapboxgl.Marker({element:el,anchor:'center'});
  PINS[slot]={m:m,el:el,icon:null,on:false};
  return PINS[slot];
}
var _LBL_IC={
  pin:'M12 2.2a6.8 6.8 0 0 0-6.8 6.8c0 4.9 6.8 12.8 6.8 12.8s6.800-7.900 6.800-12.800A6.800 6.800 0 0 0 12 2.200zm0 9.300a2.500 2.500 0 1 1 0-5 2.500 2.500 0 0 1 0 5z',
  flag:'M6 3h1.800v1.200h4.700l.900 1.800H19v9h-5.700l-.900-1.800H7.800V21H6z',
  plane:'M21 15.800v-1.900l-7.700-4.700V4a1.400 1.400 0 0 0-2.800 0v5.200L2.800 13.900v1.900l7.700-2.300v4.900l-2 1.500V21.400l3.400-1 3.400 1v-1.500l-2-1.500v-4.900z',
  ship:'M12 2.500a2.700 2.700 0 0 0-1 5.200V9.200H7.800v1.900H11v7.900c-2.600-.4-4.600-2.300-5.100-4.800l1.800.5-2.900-4.200-2.300 4.600 1.500-.4c.700 4 4.100 6.900 8 6.900s7.300-2.900 8-6.900l1.500.4-2.300-4.600-2.900 4.200 1.800-.5c-.5 2.500-2.500 4.400-5.100 4.800v-7.900h3.200V9.200H13V7.700a2.700 2.700 0 0 0-1-5.200zm0 1.800a.9.9 0 1 1 0 1.800.9.9 0 0 1 0-1.800z'
};
function _setPin(slot,kind,ll,label,kicker,icon,delay,sub){
  var p=PINS[slot];
  if(!ll){if(p&&p.on){p.m.remove();p.on=false;}return;}
  if(!p)p=_pinMarker(slot,kind);
  var ic=icon||(kind==='b'?'flag':'dot');
  if(p.icon!==ic){p.el.querySelector('.b2-pin__body').innerHTML=_pinSvg(kind,ic);p.icon=ic;}
  var lbl=p.el.querySelector('.b2-pin__lbl');
  if(label){
    lbl.querySelector('small').textContent=kicker||'';
    lbl.querySelector('b').textContent=label;
    var li=lbl.querySelector('i');li.textContent=sub||'';li.hidden=!sub;
    /* avión = aeropuerto, ancla = puerto; si no, pin en la recogida y bandera en el destino */
    var gl=(ic==='plane'||ic==='ship')?ic:(kind==='b'?'flag':'pin');
    if(lbl.getAttribute('data-ic')!==gl){
      lbl.setAttribute('data-ic',gl);
      lbl.querySelector('.b2-pin__ic').innerHTML='<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="'+_LBL_IC[gl]+'"/></svg>';
    }
    lbl.hidden=false;
  }else lbl.hidden=true;
  /* un pin nuevo (o que cambió de lugar) cae y se clava; nunca aparece de golpe */
  var moved=!p.on||!p.ll||Math.abs(p.ll[0]-ll[0])>4e-4||Math.abs(p.ll[1]-ll[1])>4e-4;
  p.ll=[ll[0],ll[1]];
  p.m.setLngLat(ll);
  if(!p.on){p.m.addTo(map);p.on=true;}
  if(moved&&!reduceMotion){
    p.el.classList.remove('is-drop');void p.el.offsetWidth;
    p.el.style.setProperty('--pin-delay','0ms');
    p.el.style.setProperty('--lbl-delay',(delay||300)+'ms');
    p.el.classList.add('is-drop');
  }
}
/* cada rótulo apunta hacia el centro de lo visible: nunca se sale por el
   borde (se decide al poner los pines y al terminar un encuadre) */
function _labelSides(){
  if(!map)return;
  var W=_mapW||mapEl.clientWidth,pad=_pad(),cx=(pad.left+(W-pad.right))/2;
  ['pickup','dropoff'].forEach(function(k){
    var p=PINS[k];if(!p||!p.on)return;
    p.el.classList.toggle('is-left',map.project(p.m.getLngLat()).x>cx);
  });
}
/* [lng,lat] o {lat,lng} → [lng,lat] (trip.js manda los objetos del viaje) */
function _ll(x){
  if(!x)return null;
  if(Array.isArray(x))return (isFinite(x[0])&&isFinite(x[1]))?[+x[0],+x[1]]:null;
  var lng=x.lng!=null?x.lng:x.lon;
  return (x.lat!=null&&lng!=null&&isFinite(x.lat)&&isFinite(lng))?[+lng,+x.lat]:null;
}
function setPins(o){
  o=o||{};
  return mapReady.then(function(){
    _setPin('pickup','a',_ll(o.pickup),o.pickupLabel,o.pickupKicker||t('pinPickup'),o.pickupIcon,o.labelDelay,o.pickupSub);
    /* sin ícono pedido: un rótulo "MIA · …" (código de aeropuerto) lleva el avión */
    var di=o.dropoffIcon||(/^[A-Z]{3}(\s·|\s—|$)/.test(String(o.dropoffLabel||''))?'plane':null);
    _setPin('dropoff','b',_ll(o.dropoff),o.dropoffLabel,o.dropoffKicker||t('pinDropoff'),di,o.labelDelay,o.dropoffSub);
    _labelSides();
  });
}
/* punto dorado "Tú" (ubicación actual) */
function setYou(ll){
  return mapReady.then(function(){
    var p=PINS.you;
    if(!ll){if(p&&p.on){p.m.remove();p.on=false;}return;}
    if(!p){
      var el=document.createElement('div');el.className='b2-you';
      el.innerHTML='<span class="b2-you__halo"></span><span class="b2-you__dot"></span><span class="b2-you__tag">'+esc(t('you'))+'</span>';
      p=PINS.you={m:new mapboxgl.Marker({element:el,anchor:'center'}),el:el,on:false};
    }
    p.m.setLngLat(ll);
    if(!p.on){p.m.addTo(map);p.on=true;}
  });
}

/* ── encuadre: la ruta siempre libre del panel / la hoja ─────────────── */
var _sheetTarget=0;      /* alto final de la hoja mientras se anima (teléfono) */
var _padOverride=null;  /* {top,right,bottom,left} en px del lienzo (página Conoce del teléfono) */
/* fresh=true (encuadres, que salen de un toque) mide la hoja ahora mismo;
   sin él se usa lo último que dijo el ResizeObserver (rótulos tras moverse) */
function _pad(extra,fresh){
  var W=_mapW||mapEl.clientWidth,H=_mapH||mapEl.clientHeight,p;
  if(_padOverride)p={top:_padOverride.top,right:_padOverride.right,bottom:_padOverride.bottom,left:_padOverride.left};
  else if(isMobile()){
    var sh=panel&&!panel.classList.contains('is-full')?(_sheetTarget||((fresh||!_panelH)?panel.offsetHeight:_panelH)):0;
    p={top:96,right:40,bottom:sh+36,left:40};
  }else p={top:104,right:100,bottom:76,left:84};
  if(extra){for(var k in extra)p[k]=extra[k];}
  /* nunca más padding que lienzo (GL rechaza el encuadre y no hace nada) */
  var minW=80,minH=70;
  if(W-p.left-p.right<minW){var s=(W-minW)/Math.max(1,p.left+p.right);p.left*=s;p.right*=s;}
  if(H-p.top-p.bottom<minH){var s2=(H-minH)/Math.max(1,p.top+p.bottom);p.top*=s2;p.bottom*=s2;}
  return p;
}
function _ease(k){return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;}
/* con un viaje abierto la cámara es de trip.js: un encuadre viejo de la
   pantalla de reservar (un punto, zoom 15) no debe volver cada vez que la
   hoja cambia de alto — dejaba el mapa del viaje mirando a otro lado */
function _tripOwnsCamera(){try{return !!(window.B2Trip&&B2Trip.active&&B2Trip.active());}catch(_){return false;}}
var _cineEnd=0;   /* hasta cuándo dura el vuelo de entrada de una ruta (0 = no hay) */
var _fitSeq=0;
/* Con la cámara ya puesta se comprueba que la ruta ENTERA quedó dentro del
   hueco visible (dueño 2026-12-24: "debe verse completa la ruta"). Inclinada,
   el encuadre de Mapbox es aproximado, y en el teléfono el hueco entre el
   borde de arriba y la hoja es angosto. Si algo quedó fuera, se aleja lo
   justo sin mover el centro del hueco; hasta 3 veces. */
function _ensureWhole(coords,seq,tries){
  try{
    if(seq!==_fitSeq||userMoved||!lastFit||lastFit.coords!==coords||_tripOwnsCamera())return;
    if(map.isMoving()||Date.now()<_cineEnd-60)return;
    var pad=_pad(lastFit.o.padding,true),W=mapEl.clientWidth,H=mapEl.clientHeight;
    var x0=pad.left,x1=W-pad.right,y0=pad.top,y1=H-pad.bottom,bw=Math.max(40,x1-x0),bh=Math.max(40,y1-y0),over=0;
    var step=Math.max(1,Math.floor(coords.length/240));
    var see=function(c){
      var q=map.project(c);
      var ex=Math.max(x0-q.x,q.x-x1,0)/bw,ey=Math.max(y0-q.y,q.y-y1,0)/bh;
      if(ex>over)over=ex;if(ey>over)over=ey;
    };
    for(var i=0;i<coords.length;i+=step)see(coords[i]);
    see(coords[coords.length-1]);
    if(over<=0.012||(tries||0)>=3)return;
    var dz=Math.log(1+2*over+0.04)/Math.LN2;
    map.easeTo({zoom:map.getZoom()-dz,around:map.unproject([(x0+x1)/2,(y0+y1)/2]),duration:reduceMotion?0:260,essential:true});
    map.once('moveend',function(){_ensureWhole(coords,seq,(tries||0)+1);});
  }catch(_){}
}
function fit(coords,o){
  o=o||{};
  if(!coords||!coords.length||_tripOwnsCamera())return Promise.resolve();
  lastFit={coords:coords,o:o};userMoved=false;_rcShow(false);
  return mapReady.then(function(){
    if(!lastFit||lastFit.coords!==coords)return;
    var pad=_pad(o.padding,true),dur=reduceMotion?0:(o.duration!=null?o.duration:750);
    var seq=++_fitSeq;
    /* un encuadre largo con inclinación propia es el vuelo de entrada */
    _cineEnd=(o.pitch!=null&&dur>=900)?Date.now()+dur:0;
    /* nunca padding persistente en el mapa: con un easeTo({padding}) suelto el
       centro de TODOS los encuadres siguientes quedaba corrido */
    try{var tp=map.getPadding();if(tp&&(tp.top||tp.bottom||tp.left||tp.right))map.setPadding({top:0,bottom:0,left:0,right:0});}catch(_){}
    if(coords.length===1){
      map.easeTo({center:coords[0],zoom:o.zoom||15,offset:[(pad.left-pad.right)/2,(pad.top-pad.bottom)/2],bearing:0,pitch:o.pitch!=null?o.pitch:REST_PITCH,duration:dur,easing:_ease,essential:true});
      return;
    }
    var b=new mapboxgl.LngLatBounds(coords[0],coords[0]);
    for(var i=1;i<coords.length;i++)b.extend(coords[i]);
    var fo={padding:pad,maxZoom:o.maxZoom||16.2,bearing:0,pitch:o.pitch!=null?o.pitch:REST_PITCH,linear:true,duration:dur,easing:_ease,essential:true};
    /* primero se piden los cuadros de donde va a quedar la cámara: llegan mientras vuela */
    if(dur){try{map.fitBounds(b,Object.assign({},fo,{preloadOnly:true}));}catch(_){}}
    map.fitBounds(b,fo);
    if(!dur){_labelSides();_ensureWhole(coords,seq,0);}
    else map.once('moveend',function(){_ensureWhole(coords,seq,0);});
  });
}
/* ── botón de recentrar: solo existe mientras el mapa está movido ─────────
   Aparece suave cuando el pasajero mueve el mapa y se va igual al volver a
   encuadrar. En el teléfono va justo encima de la hoja. La página del viaje
   (trip.js) pone B2.onRecenter para recentrar a su manera. */
var _rc=null,_rcOn=false;
function _rcPlace(){
  if(!_rc)return;
  if(!isMobile()){_rc.style.bottom='';return;}
  try{var r=mapEl.getBoundingClientRect(),pb=panel.getBoundingClientRect();_rc.style.bottom=Math.max(14,Math.round(r.bottom-pb.top+14))+'px';}catch(_){}
}
function _rcShow(on){
  if(!_rc)_rc=document.getElementById('b2-recenter');
  if(!_rc)return;
  on=!!on&&!(panel&&panel.classList.contains('is-full'));
  if(on)_rcPlace();
  if(on===_rcOn)return;_rcOn=on;
  _rc.classList.toggle('is-on',on);
  _rc.tabIndex=on?0:-1;
}
function recentered(){userMoved=false;_rcShow(false);}
function refit(dur){
  if(!lastFit||_tripOwnsCamera())return;
  var o={};for(var k in lastFit.o)o[k]=lastFit.o[k];
  /* En el teléfono la hoja cambia de alto mientras la ruta entra (llegan los
     precios, se acomoda la lista) y cada cambio re-encuadraba en 0,4 s: el
     vuelo de entrada de 2,2 s se cortaba y no se veía. Ahora el vuelo sigue
     hacia el encuadre nuevo con el tiempo que le queda. */
  var left=_cineEnd-Date.now();
  o.duration=(left>250&&o.pitch!=null)?left:(dur==null?450:dur);
  fit(lastFit.coords,o);
}
function setFitPadding(p){_padOverride=p||null;}

/* ── panel (computadora) / hoja (teléfono) ───────────────────────────── */
var _back=null;
var mBack=document.getElementById('b2-mback');
/* _mount devuelve la vista (flow.js la usa para sus botones); B2.setPanel,
   el del contrato, devuelve el panel/hoja entero: trip.js lo mide para saber
   cuánto mapa tapa. */
function _mount(content,o){
  o=o||{};
  /* teléfono: la hoja cambia de alto deslizándose, nunca de golpe */
  var h0=(isMobile()&&panel&&!panel.classList.contains('is-full'))?panel.offsetHeight:0;
  var view=document.createElement('div');view.className='b2-view';
  if(typeof content==='string')view.innerHTML=content;else if(content)view.appendChild(content);
  var olds=panel.querySelectorAll('.b2-view:not(.is-leaving)');
  for(var i=0;i<olds.length;i++)(function(old){
    if(reduceMotion||o.instant){old.remove();return;}
    old.classList.add('is-leaving');
    var gone=false,rm=function(){if(gone)return;gone=true;old.remove();};
    old.addEventListener('animationend',rm,{once:true});
    setTimeout(rm,320);
  })(olds[i]);
  panel.classList.toggle('is-full',!!o.full);
  panel.classList.toggle('is-half',!!o.half&&!o.full);
  document.documentElement.classList.toggle('b2-full',!!o.full);
  if(!reduceMotion&&!o.instant){
    view.classList.add('is-entering');
    view.addEventListener('animationend',function(){view.classList.remove('is-entering');},{once:true});
  }
  panel.appendChild(view);
  if(h0&&!o.full&&!reduceMotion&&panel.animate){
    var h1=panel.offsetHeight;
    if(Math.abs(h1-h0)>6){
      _sheetTarget=h1;
      var an=panel.animate([{height:h0+'px'},{height:h1+'px'}],{duration:360,easing:'cubic-bezier(.22,.8,.24,1)'});
      an.onfinish=an.oncancel=function(){if(_sheetTarget===h1)_sheetTarget=0;};
      /* la cámara acompaña a la hoja: un solo encuadre hacia el alto final */
      if(lastFit&&!_padOverride)refit(420);
    }
  }
  _back=typeof o.back==='function'?o.back:null;
  /* botón redondo del mapa (teléfono): flecha solo si hay back y la vista no
     trae la suya; el logo solo si flow.js lo pide (logo:true). Con back:null y
     sin logo (trip.js dibuja su propia flecha) no se muestra nada. */
  if(mBack){
    var own=!!view.querySelector('.b2-head2 [data-b2-back]');
    mBack.classList.toggle('is-on',!!_back&&!own);
    mBack.classList.toggle('is-logo',!_back&&!!o.logo);
  }
  var bs=view.querySelectorAll('[data-b2-back]');
  for(var j=0;j<bs.length;j++)bs[j].addEventListener('click',function(e){e.preventDefault();if(_back)_back();});
  return view;
}
function setPanel(content,o){_mount(content,o);return panel;}
function goBack(){if(_back)_back();}
if(mBack){var _mbb=mBack.querySelector('.b2-mb-back');if(_mbb)_mbb.addEventListener('click',goBack);}
addEventListener('keydown',function(e){
  if(e.key!=='Escape'||e.defaultPrevented)return;
  var a=document.activeElement;if(a&&/INPUT|TEXTAREA/.test(a.tagName)&&a.value)return;
  if(_back){e.preventDefault();_back();}
});

/* en el teléfono, cuando la hoja cambia de alto la ruta se re-encuadra sola
   (un evento por cambio real, nunca un sondeo) */
if(window.ResizeObserver&&panel){
  var _ph=0,_phRaf=0;
  new ResizeObserver(function(ents){
    var h=ents[0].contentRect.height;
    var bb=ents[0].borderBoxSize;bb=bb&&(bb[0]||bb);
    _panelH=bb&&bb.blockSize?bb.blockSize:panel.offsetHeight;
    if(_rcOn)_rcPlace();
    if(Math.abs(h-_ph)<8){_ph=h;return;}
    _ph=h;
    /* la ruta se ve completa SIEMPRE (dueño 2026-12-22): también si movieron el mapa */
    if(!isMobile()||!lastFit||_sheetTarget||panel.classList.contains('is-full')||_padOverride)return;
    cancelAnimationFrame(_phRaf);
    _phRaf=requestAnimationFrame(function(){refit(380);});
  }).observe(panel);
}

/* ── avisos ─────────────────────────────────────────────────────────── */
function toast(msg,kind){
  if(!msg)return;
  var host=document.getElementById('b2-toasts');if(!host)return;
  var el=document.createElement('div');el.className='b2-toast'+(kind?' b2-toast--'+kind:'');el.setAttribute('role','status');el.textContent=String(msg);
  host.appendChild(el);
  setTimeout(function(){el.classList.add('is-out');setTimeout(function(){el.remove();},300);},3400);
}

/* ── controles del mapa ─────────────────────────────────────────────── */
function _wireMapUi(){
  var zi=document.getElementById('b2-zin'),zo=document.getElementById('b2-zout'),rc=document.getElementById('b2-recenter');
  if(zi)zi.addEventListener('click',function(){mapReady.then(function(m){m.zoomIn({duration:250});});});
  if(zo)zo.addEventListener('click',function(){mapReady.then(function(m){m.zoomOut({duration:250});});});
  if(rc){rc.tabIndex=-1;rc.addEventListener('click',function(){
    var own=false;try{own=typeof B2.onRecenter==='function'&&B2.onRecenter()===true;}catch(_){own=false;}
    if(own){recentered();return;}
    if(lastFit)refit(600);else recentered();
  });}
}

/* ── viaje en vivo: trip.js ─────────────────────────────────────────── */
function startTrip(booking){
  function go(){try{window.B2Trip.start(booking);}catch(e){console.warn('[B2] B2Trip.start',e);}}
  if(window.B2Trip&&typeof window.B2Trip.start==='function'){go();return true;}
  addEventListener('b2trip:ready',go,{once:true});
  return false;
}

var B2=window.B2={
  lang:LANG,cfg:CFG,
  /* el mapa vuela o todavía carga: lo demás de la página le deja el tiempo */
  mapBusy:function(){try{return !!(map&&(map.isMoving()||!map.loaded()));}catch(e){return false;}},
  t:t,addStrings:addStrings,api:api,railway:railway,user:user,token:token,
  mapReady:mapReady,map:null,isMobile:isMobile,recentered:recentered,onRecenter:null,
  setPanel:setPanel,_setView:_mount,drawRoute:drawRoute,clearRoute:clearRoute,setPins:setPins,fit:fit,
  toast:toast,goHome:function(){if(typeof B2._home==='function')B2._home();},
  fmtTime:fmtTime,
  /* extras (no son parte del contrato, pero trip.js puede usarlos) */
  esc:esc,zoneFor:zoneFor,wallToUtc:wallToUtc,parts:_parts,setYou:setYou,refit:refit,clearFit:function(){lastFit=null;},fitIsFor:function(c){return !!lastFit&&lastFit.coords===c&&!userMoved;},
  setFitPadding:setFitPadding,goBack:goBack,startTrip:startTrip,mapUi:mapUi,panel:panel,
  reduceMotion:reduceMotion,_home:null
};

initMap();
_wireMapUi();
})();

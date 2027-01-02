/* Cruise · reserva nueva (book2) — pasos 1-8.
   1 Inicio · 2 Buscar dirección · 3 Aerolínea · 4 Elegir carro · 5 Conoce ·
   6 Día y hora · 7 Pago · 8 ¡Viaje reservado! → trip.js (B2Trip.start).
   Las llamadas al servidor son las de book.html, con los mismos campos y en
   el mismo orden (cotización → create-intent → confirmar en Stripe →
   /bookings/web/create). Sin setInterval: cada cosa se pide cuando hace falta. */
(function(){
'use strict';
var B2=window.B2;if(!B2)return;
var t=B2.t,esc=B2.esc,CFG=B2.cfg,EN=B2.lang==='en';
var SVC=['AL','FL'];
var TIERS=window.B2_TIERS||[],AIRPORTS=window.B2_AIRPORTS||[],IATA=window.B2_IATA||{},PORTS=window.B2_PORTS||[];
var TIER={};TIERS.forEach(function(x){TIER[x.key]=x;});
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var RM=B2.reduceMotion;
var MBX='https://api.mapbox.com';

/* ── estado del viaje que se arma ──────────────────────────────────── */
var S={
  pickup:null,dropoff:null,   /* {lat,lng,address,name,sub,state,current,kind,airport} */
  route:null,                 /* {key,coords,meters,seconds} */
  quote:null,                 /* {key,tiers,quote_id} */
  quoteErr:false,quoting:false,
  tier:'STANDARD',seen:{},
  when:null,whenWall:null,whenArrive:null,whenMode:'depart',
  airport:null,               /* {code,name,side,terminal,airline,flight,lat,lng} */
  pay:null,                   /* {type,brand,last4,pm,label} */
  resOnly:undefined,          /* undefined = aún no se sabe → como book.html, se trata como "solo reservas" */
  riderNote:'',               /* nota para el conductor (≤ 60, una sola línea); viaja al crear la reserva */
  gps:null,busy:false,step:0
};

/* ── íconos de línea ──────────────────────────────────────────────── */
function sv(p,w){return '<svg width="'+(w||20)+'" height="'+(w||20)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';}
var IC={
  cal:sv('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',18),
  plane:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.5 15.5v-2l-8.5-5.2V3.6a1.4 1.4 0 0 0-2.8 0v4.7L1.7 13.5v2l8.5-2.6v5.4l-2.3 1.7v1.6l3.7-1.1 3.7 1.1v-1.6l-2.3-1.7v-5.4l8.5 2.6z"/></svg>',
  ship:sv('<path d="M3 15l2 5h14l2-5H3z"/><path d="M6 15V9h12v6M9 9V5h6v4"/>',18),
  user:sv('<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/>',24),
  idc:sv('<rect x="3" y="5.5" width="18" height="13" rx="2.4"/><circle cx="8.6" cy="11" r="2.1"/><path d="M5.8 15.6c.5-1.4 1.5-2 2.8-2s2.3.6 2.8 2M14 10h4.2M14 13.2h4.2"/>',24),
  pass:sv('<rect x="5" y="3" width="14" height="18" rx="2.2"/><circle cx="12" cy="10.2" r="3.1"/><path d="M9 16.6h6"/>',24),
  face:sv('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="10.6" r="2.7"/><path d="M7.6 17c.8-2 2.4-3 4.4-3s3.6 1 4.4 3"/>',24),
  lock:sv('<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>',16),
  cam:sv('<path d="M4 8.5h3l1.6-2.3h6.8L17 8.5h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5z"/><circle cx="12" cy="13.6" r="3.4"/>',20),
  up:sv('<path d="M12 15.5V5M7.8 9.2L12 5l4.2 4.2M5 19h14"/>',20),
  idok:sv('<path d="M12 3l7.5 2.8v5.6c0 4.6-3 8-7.5 9.6-4.5-1.6-7.5-5-7.5-9.6V5.8L12 3z"/><path d="M8.6 12.2l2.4 2.4 4.6-4.9"/>',24),
  gift:sv('<rect x="3.5" y="9" width="17" height="11.5" rx="2"/><path d="M3.5 13h17M12 9v11.5"/><path d="M12 9c-1.7-3.8-6.2-4-6.2-1.4C5.8 9 8.6 9 12 9zm0 0c1.7-3.8 6.2-4 6.2-1.4 0 1.4-2.8 1.4-6.2 1.4z"/>',24),
  pin:sv('<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  shop:sv('<path d="M4 9.5L5.5 4h13L20 9.5M4 9.5h16M4 9.5V20h16V9.5M9.5 20v-5h5v5"/>'),
  fork:sv('<path d="M7 3v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M9 12v9M17 21V3c-2 1-3 3.5-3 6v4h3"/>'),
  clock:sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  map:sv('<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>'),
  gps:sv('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="7"/>'),
  back:sv('<path d="M15 5l-7 7 7 7"/>',20),
  x:sv('<path d="M6 6l12 12M18 6L6 18"/>',18),
  chev:sv('<path d="M9 5l7 7-7 7"/>',16),
  down:sv('<path d="M6 9l6 6 6-6"/>',14),
  swap:sv('<path d="M8 4v16M8 4L4.5 7.5M8 4l3.5 3.5M16 20V4M16 20l-3.5-3.5M16 20l3.5-3.5"/>',18),
  plus:sv('<path d="M12 5v14M5 12h14"/>',18),
  check:sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>',18),
  card:sv('<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="M3 10h18M7 15h3"/>'),
  note:sv('<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.3-4.6A7.5 7.5 0 1 1 20 11.5z"/><path d="M9 10h6M9 13.2h3.6"/>'),
  seat:sv('<circle cx="9" cy="7" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1"/><path d="M16 4a3 3 0 0 1 0 6M21 20v-1a5 5 0 0 0-3-4.6"/>',22),
  bag:sv('<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 20v1M15 20v1M5 12h14"/>',22),
  verified:sv('<path d="M12 3l2.3 1.7 2.8-.2.9 2.7 2.3 1.6-.9 2.7.9 2.7-2.3 1.6-.9 2.7-2.8-.2L12 21l-2.3-1.7-2.8.2-.9-2.7-2.3-1.6.9-2.7-.9-2.7 2.3-1.6.9-2.7 2.8.2z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',22),
  hourglass:sv('<path d="M7 3h10M7 21h10M8 3v3.5L12 11l4-4.5V3M8 21v-3.5L12 13l4 4.5V21"/>',22),
  snow:sv('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',22),
  plug:sv('<path d="M9 3v5M15 3v5M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0V8zM12 17v4"/>',22),
  leaf:sv('<path d="M5 19c0-8 5.5-13.5 15-14-.5 9.5-6 15-14 15"/><path d="M5 19c3-4.5 6.2-7.3 9.5-9"/>',22),
  quiet:sv('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',22),
  shield:sv('<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6L12 3z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',22),
  year:sv('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17M8.5 15l2.2 2.2 4.6-4.4"/>',22),
  bolt:'<svg width="14" height="14" viewBox="0 0 24 24" fill="#E8C547" aria-hidden="true"><path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z"/></svg>',
  apple:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.2 1-4 2.5-1.7 3-.4 7.3 1.2 9.7.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.2-.6 2.9-1.4z"/></svg>',
  gpay:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC04" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z"/></svg>'
};

/* ── utilidades ───────────────────────────────────────────────────── */
function money(c){return '$'+(Math.max(0,Math.round(Number(c)||0))/100).toFixed(2);}
function moneyShort(c){c=Math.max(0,Math.round(Number(c)||0));return '$'+(c%100===0?String(c/100):(c/100).toFixed(2));}
function miles(m){return (m/1609.344).toFixed(1)+' mi';}
function dur(sec){var m=Math.max(1,Math.round((Number(sec)||0)/60));if(m<60)return m+' min';var h=Math.floor(m/60),r=m%60;return r?h+' h '+r+' min':h+' h';}
function km(a,b){var r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lng-a.lng)*r,x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)*Math.sin(dn/2);return 12742*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));}
function distLabel(p){var o=S.pickup||S.gps;if(!o||!p||!isFinite(p.lat))return '';var d=km(o,p)*0.621371;return d<10?d.toFixed(1)+' mi':Math.round(d)+' mi';}
function lsGet(k){try{return localStorage.getItem(k);}catch(_){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(_){}}
function lsDel(k){try{localStorage.removeItem(k);}catch(_){}}
function uuid(){try{return crypto.randomUUID();}catch(_){return Date.now().toString(36)+Math.random().toString(36).slice(2);}}
function ll(p){return p?[p.lng,p.lat]:null;}
function href(page){return page;} /* rutas relativas: el HTML ya vive en / o /en/ */
function isMember(){var u=B2.user();return !!B2.token()&&!(u&&String(u.role||'').toLowerCase()==='driver');}
function isDriver(){var u=B2.user();return !!(u&&String(u.role||'').toLowerCase()==='driver');}
function firstName(){var u=B2.user();if(!u)return '';var n=String(u.first_name||u.name||'').trim();return n.split(/\s+/)[0]||'';}
function stateOk(st){return !st||SVC.indexOf(st)>=0;}
function tierName(k){return t('tier_'+k);}
/* el nombre ya escapado; Electric Pro lleva el rayo dorado al lado (como la app) */
function tierNameHtml(k){return esc(tierName(k))+(k==='ELECTRIC_PRO'?'<span class="b2-bolt">'+IC.bolt+'</span>':'');}
/* Electric Pro (quoted:true) solo si la cotización la trae */
function shownTiers(){return TIERS.filter(function(x){return !x.quoted||!!qFor(x.key);});}
function tierImg(k){return CFG.stat+'/tiers/'+(TIER[k]?TIER[k].img:'standard')+'.png';}

/* ── el pin del destino: avión si es aeropuerto, barco si es puerto ── */
/* todo puerto lleva el ícono de puerto (dueño 2026-12-24), venga del botón
   Puerto, del buscador o de tocarlo en el mapa */
var PORT_RX=/port everglades|portmiami|port of miami|port miami|port canaveral|cruise (port|terminal)|terminal de cruceros|puerto de cruceros/i;
function looksPort(p){return !!p&&(p.kind==='port'||PORT_RX.test(String(p.name||'')+' '+String(p.address||'')));}
function iconFor(p){return !p?null:(p.airport?'plane':(looksPort(p)?'ship':null));}
/* las dos líneas del letrero, como en la app (mapLabelLines): un lugar con
   nombre lleva debajo su calle; una dirección lleva debajo su ciudad */
function labelLines(p){
  if(!p)return {title:'',sub:''};
  var title=shortName(p),tr=function(x){return x.trim();};
  var parts=String(p.address||'').split(',').map(tr).filter(Boolean);
  var place=function(arr){
    var keep=[];
    for(var i=0;i<arr.length&&keep.length<2;i++){
      if(/^(USA|United States|Estados Unidos)$/i.test(arr[i]))break;
      keep.push(arr[i].replace(/\s+\d{5}(-\d{4})?$/,''));
    }
    return keep.join(', ');
  };
  if(p.current)return {title:title,sub:String(p.sub||'')};
  if(p.airport){var a=S.airport;return {title:title,sub:(a&&a.airline)||''};}
  if(p.port&&S.port&&!S.port.skip)return {title:title,sub:S.port.airline||''};
  if(p.kind==='poi'||looksPort(p)){
    var src=String(p.sub||'').split(',').map(tr).filter(Boolean).concat(parts);
    var street=src.filter(function(x){return /^\d/.test(x);})[0]||src.filter(function(x){return x!==title;})[0]||'';
    return {title:title,sub:street===title?'':street};
  }
  var rest=parts.length>1&&parts[0]===title?parts.slice(1):(String(p.sub||'').split(',').map(tr).filter(Boolean));
  return {title:title,sub:place(rest)};
}
function shortName(p){
  if(!p)return '';
  if(p.current)return t('currentLocation');
  if(p.airport){var a=S.airport;return p.airport+(a&&a.terminalShort?' · '+a.terminalShort:'');}
  if(p.port&&S.port&&!S.port.skip)return portTitle();
  return p.name||p.address||'';
}

/* ═══ red: Mapbox (geocodificar, buscar, ruta) ═══════════════════════ */
function stateFromFeature(f){
  if(!f)return null;
  var ctx=(f.context||[]).concat([f]);
  for(var i=0;i<ctx.length;i++){var c=ctx[i];if(c&&String(c.id||'').indexOf('region')===0&&c.short_code)return String(c.short_code).toUpperCase().replace('US-','');}
  return null;
}
function reverseGeocode(lat,lng){
  var u=MBX+'/geocoding/v5/mapbox.places/'+lng+','+lat+'.json?access_token='+encodeURIComponent(CFG.mapbox)+'&limit=1&language='+(EN?'en':'es');
  return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
    var f=d&&d.features&&d.features[0];if(!f)return null;
    var ctx=f.context||[],nb=null,pl=null;
    ctx.forEach(function(c){var id=String(c.id||'');if(!nb&&/^(neighborhood|locality)/.test(id))nb=c.text;if(!pl&&id.indexOf('place')===0)pl=c.text;});
    var addr=String(f.place_name||'').replace(/,\s*(United States|Estados Unidos)$/,''),street=(f.address?f.address+' ':'')+(f.text||'');
    return {address:addr,street:street||addr.split(',')[0],area:[nb,pl].filter(Boolean).join(', ')||addr.split(',').slice(1,3).join(',').trim(),state:stateFromFeature(f)};
  }).catch(function(){return null;});
}
var _sess=uuid();
function suggest(q,signal){
  var o=S.pickup||S.gps||(B2.map?{lng:B2.map.getCenter().lng,lat:B2.map.getCenter().lat}:{lng:CFG.center[0],lat:CFG.center[1]});
  /* misma fuente que book.html (Search Box suggest/retrieve, address+poi, US,
     proximity); origin solo añade la distancia de cada resultado */
  var u=MBX+'/search/searchbox/v1/suggest?q='+encodeURIComponent(q)+'&access_token='+encodeURIComponent(CFG.mapbox)+
    '&session_token='+_sess+'&language='+(EN?'en':'es')+'&limit=8&types=address,poi&country=us'+
    '&proximity='+o.lng+','+o.lat+'&origin='+o.lng+','+o.lat;
  return fetch(u,{signal:signal}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){return (d&&d.suggestions)||[];});
}
function retrieve(id){
  var u=MBX+'/search/searchbox/v1/retrieve/'+encodeURIComponent(id)+'?access_token='+encodeURIComponent(CFG.mapbox)+'&session_token='+_sess;
  return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
    _sess=uuid();
    var f=d&&d.features&&d.features[0];if(!f)return null;
    var c=f.geometry.coordinates,pr=f.properties||{},rc=pr.context&&pr.context.region&&(pr.context.region.region_code||pr.context.region.region_code_full);
    var rp=pr.coordinates&&pr.coordinates.routable_points&&pr.coordinates.routable_points[0];
    return {lat:c[1],lng:c[0],rp:rp?{lat:rp.latitude,lng:rp.longitude}:null,address:pr.full_address||pr.name||'',name:pr.name||'',state:rc?String(rc).toUpperCase().replace('US-',''):null,
      category:((pr.poi_category||[]).join(' ')+' '+(pr.feature_type||'')).toLowerCase(),poi:pr.feature_type==='poi'};
  });
}
var _routeCache={};
function routeKey(p,d){return [p.lat,p.lng,d.lat,d.lng].map(function(n){return Number(n).toFixed(5);}).join(',');}
function getRoute(){
  var p=S.pickup,d=S.dropoff;if(!p||!d)return Promise.resolve(null);
  var k=routeKey(p,d);
  if(S.route&&S.route.key===k)return Promise.resolve(S.route);
  /* La ruta ya pedida antes sale de la memoria, pero también hay que volver a
     ponerla como la ruta del viaje: sin esto, al elegir por segunda vez el
     mismo destino (o volver atrás y entrar de nuevo) la ruta quedaba vacía y
     no había línea, ni animación de entrada, ni encuadre, ni precios. */
  if(_routeCache[k])return _routeCache[k].then(function(out){
    if(out&&S.pickup===p&&S.dropoff===d)S.route=out;
    return out;
  });
  var u=MBX+'/directions/v5/mapbox/driving/'+p.lng+','+p.lat+';'+d.lng+','+d.lat+'?geometries=geojson&overview=full&access_token='+encodeURIComponent(CFG.mapbox);
  var pr=fetch(u).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
    var r=j&&j.routes&&j.routes[0];if(!r)throw new Error('no route');
    /* como book.html: la línea llega hasta los dos pines */
    var c=[[p.lng,p.lat]].concat(r.geometry.coordinates).concat([[d.lng,d.lat]]);
    var out={key:k,coords:c,meters:r.distance||0,seconds:r.duration||0};
    if(S.pickup===p&&S.dropoff===d)S.route=out;
    return out;
  });
  _routeCache[k]=pr;pr.catch(function(){delete _routeCache[k];});
  return pr;
}

/* ═══ red: cotización y chofer cercano (proxy, igual que book.html) ═══ */
function quoteKey(){
  if(!S.route)return '';
  return S.route.key+'|'+S.route.meters+'|'+S.route.seconds+'|'+(S.airport?S.airport.code:'')+'|'+(isMember()?'m':'g');
}
var _qTimer=0;
/* "Pidiendo ahora" del panel (dueño 2026-12-27): un id al azar de este
   navegador, para que el panel vea a quien está reservando sin cuenta. No es
   ningún dato de la persona; nunca sale de la cotización y la reserva. */
function visitorId(){
  try{var v=localStorage.getItem('cr_vid');
    if(!v||!/^[A-Za-z0-9_-]{12,64}$/.test(v)){var a=new Uint8Array(16);crypto.getRandomValues(a);v=Array.prototype.map.call(a,function(b){return('0'+b.toString(16)).slice(-2)}).join('');localStorage.setItem('cr_vid',v)}
    return v}catch(e){return null}
}
/* paso a paso como la app: escribiendo una dirección, la recogida elegida,
   el destino elegido. Nunca rompe la página: cualquier error se ignora. */
function webIntent(step,field){
  try{
    var b={visitor:visitorId(),user_token:B2.token()||null,step:step,
      when:S.when?'scheduled':'now',scheduled_at:S.when?new Date(S.when).toISOString():null};
    if(field)b.field=field;
    if(S.pickup&&isFinite(S.pickup.lat))b.pickup={lat:S.pickup.lat,lng:S.pickup.lng,address:S.pickup.address||null};
    if(S.dropoff&&isFinite(S.dropoff.lat))b.dropoff={lat:S.dropoff.lat,lng:S.dropoff.lng,address:S.dropoff.address||null};
    if(!b.visitor&&!b.user_token)return;
    B2.api('/bookings/web/intent',{method:'POST',body:b}).catch(function(){});
  }catch(e){}
}
var _wiType=0;
function webTyping(which){var n=Date.now();if(n-_wiType<20000)return;_wiType=n;webIntent('typing',which==='dropoff'?'dropoff':'pickup');}
function fetchQuote(){
  var k=quoteKey();if(!k)return Promise.resolve(null);
  if(S.quote&&S.quote.key===k)return Promise.resolve(S.quote);
  if(S.quoting&&S._qk===k)return S._qp;
  var body={
    mode:'ride',hours:0,
    is_airport:!!S.airport&&!S.airport.lab,airport_code:S.airport&&!S.airport.lab?S.airport.code:null,
    user_token:B2.token()||null,
    pickup:{lat:S.pickup.lat,lng:S.pickup.lng,address:S.pickup.address||null},
    dropoff:{lat:S.dropoff.lat,lng:S.dropoff.lng,address:S.dropoff.address||null},
    visitor:visitorId(),
    when:S.when?'scheduled':'now',
    scheduled_at:S.when?new Date(S.when).toISOString():null
  };
  S.quoting=true;S.quoteErr=false;S._qk=k;
  S._qp=B2.api('/bookings/web/quote',{method:'POST',body:body}).then(function(d){
    S.quoting=false;
    if(!d||!d.tiers)throw new Error('no tiers');
    if(quoteKey()!==k)return null;  /* la ruta cambió mientras respondía */
    S.quote={key:k,tiers:d.tiers,quote_id:d.quote_id||null};
    rememberPromo();
    /* la cotización firmada vence a los 10 min: se renueva a los 8 con UN solo
       temporizador (como book.html), solo para pasajeros con sesión */
    clearTimeout(_qTimer);
    if(isMember())_qTimer=setTimeout(function(){if(S.quote&&S.quote.key===quoteKey()){S.quote=null;fetchQuote().then(function(){if(S.step===4||S.step===7)rerender();});}},480000);
    return S.quote;
  }).catch(function(e){S.quoting=false;S.quoteErr=true;console.warn('[B2] cotización',e&&e.message);throw e;});
  return S._qp;
}
function qFor(k){return (S.quote&&S.quote.key===quoteKey()&&S.quote.tiers)?S.quote.tiers[k]||null:null;}
function qId(q){return (q&&(q.quote_id||q.pricing_quote_id))||(S.quote&&S.quote.quote_id)||null;}
function qFree(q){return !!(q&&q.is_free===true&&qId(q));}
/* promo que el SERVIDOR aplicó a este pasajero (copia de _vrQuotePromo) */
function qPromo(q){
  if(!q||!isMember())return null;
  if(qFree(q))return {kind:'free',originalCents:Number(q.original_cents)||0,off:Number(q.original_cents)||0};
  var cents=Number(q.cents)||0,orig=Number(q.original_cents)||0,off=Number(q.discount_cents)||0,pct=Number(q.discount_percent)||0,kind=q.discount_kind;
  if(!(cents>0))return null;
  if(!(off>0)&&orig>cents)off=orig-cents;
  if(!(orig>0)&&off>0)orig=cents+off;
  if(kind==='amount'&&off>0)return {kind:'amount',originalCents:orig,off:off,label:'−'+moneyShort(off)};
  if(kind==='percent'&&pct>0)return {kind:'percent',originalCents:orig,off:off,label:'−'+Math.round(pct)+'%'};
  return null;
}
/* lo que dijo la última cotización de ESTA cuenta sobre su promo de monto:
   respaldo de la tarjeta del Inicio si /auth/web/promotions no responde */
function promoKey(){var u=B2.user();return u&&u.id?'b2_promo_'+u.id:null;}
function rememberPromo(){
  var k=promoKey();if(!k||!S.quote)return;
  var q=S.quote.tiers.STANDARD||S.quote.tiers[Object.keys(S.quote.tiers)[0]],p=qPromo(q);
  if(p&&p.kind==='amount')lsSet(k,JSON.stringify({off:p.off,ts:Date.now()}));
  else lsDel(k);
}
function knownPromo(){
  var k=promoKey();if(!k||!isMember())return null;
  try{var o=JSON.parse(lsGet(k)||'null');if(o&&o.off>0&&Date.now()-o.ts<30*864e5)return o;}catch(_){}
  return null;
}
/* La tarjeta de $10 del Inicio la decide el SERVIDOR para esta cuenta
   (GET /auth/web/promotions = el /promotions/me?amounts=true de la app,
   2026-12-16): sale solo si de verdad la tiene. Mientras responde no se
   pinta nada (sin parpadeo); si la llamada falla queda lo que dijo la última
   cotización (el respaldo de antes). Una vez por cuenta y por carga. */
var _promo={uid:null,val:undefined,busy:false,failed:false};
function loadPromo(){
  var u=B2.user(),uid=u&&u.id!=null?String(u.id):null;
  if(!isMember()||!uid){_promo={uid:null,val:undefined,busy:false,failed:false};return;}
  if(_promo.uid===uid)return;
  _promo={uid:uid,val:undefined,busy:true,failed:false};
  B2.railway('/auth/web/promotions?lang='+encodeURIComponent(B2.lang)).then(function(d){
    if(_promo.uid!==uid)return;
    var best=null;
    ((d&&d.promotions)||[]).forEach(function(p){
      if(p&&p.kind==='amount'&&p.status==='active'&&Number(p.remaining_uses)>0&&Number(p.amount_cents)>0&&(!best||Number(p.amount_cents)>Number(best.amount_cents)))best=p;
    });
    _promo.busy=false;_promo.val=best?{off:Number(best.amount_cents)}:null;
    var k=promoKey();if(k){if(best)lsSet(k,JSON.stringify({off:Number(best.amount_cents),ts:Date.now()}));else lsDel(k);}
    if(S.step===1)rerender();
  }).catch(function(){if(_promo.uid!==uid)return;_promo.busy=false;_promo.failed=true;if(S.step===1)rerender();});
}
function homePromo(){
  var u=B2.user();if(!isMember()||!u||_promo.uid!==String(u.id))return null;
  if(_promo.busy)return null;
  if(_promo.failed)return knownPromo();
  return _promo.val||null;
}
var _nearAt=0;
function checkInstant(){
  var p=S.pickup||S.gps;if(!p||Date.now()-_nearAt<45000)return;
  _nearAt=Date.now();
  B2.api('/bookings/web/nearby-driver',{method:'POST',body:{lat:p.lat,lng:p.lng}}).then(function(d){
    /* solo reservas (servidor 2026-12-04): la misma respuesta lo dice */
    /* solo se repinta si cambia lo que se ve ("sin saber" ya se pinta como solo reservas) */
    if(d&&typeof d.reservations_only==='boolean'){var was=S.resOnly===false;S.resOnly=d.reservations_only;if(was!==(S.resOnly===false)&&(S.step===4||S.step===1))rerender();}
  }).catch(function(){});
}

/* ═══ lugares recientes (solo este navegador) ═══════════════════════ */
function recents(){try{var a=JSON.parse(lsGet('b2_recent')||'[]');return Array.isArray(a)?a:[];}catch(_){return [];}}
function addRecent(p){
  if(!p||p.current||!isFinite(p.lat))return;
  var a=recents().filter(function(x){return !(Math.abs(x.lat-p.lat)<1e-4&&Math.abs(x.lng-p.lng)<1e-4);});
  a.unshift({name:p.name||'',address:p.address||'',sub:p.sub||'',lat:p.lat,lng:p.lng,state:p.state||null,kind:p.kind||null,airport:p.airport||null});
  lsSet('b2_recent',JSON.stringify(a.slice(0,6)));
}

/* ═══ aeropuertos ═══════════════════════════════════════════════════ */
function airportNear(lat,lng,maxKm){
  var best=null,bd=maxKm||3.5;
  AIRPORTS.forEach(function(a){var d=km({lat:lat,lng:lng},a);if(d<bd){bd=d;best=a;}});
  return best;
}
function airportByCode(c){for(var i=0;i<AIRPORTS.length;i++)if(AIRPORTS[i].code===c)return AIRPORTS[i];return null;}
function looksAirport(p){return /airport|aeropuerto|aeródromo/.test(((p.category||'')+' '+(p.name||'')).toLowerCase());}
function airlinesOf(a){
  var out=[],seen={};
  (a.terminals||[]).forEach(function(tm){(tm.airlines||[]).forEach(function(n){if(seen[n])return;seen[n]=1;out.push({name:n,terminal:tm.name,doors:tm.doors||[]});});});
  return out;
}
function termShort(n){return String(n||'').replace(/\s*\(.*\)\s*$/,'').trim();}

/* ═══ mapa por paso ═════════════════════════════════════════════════ */
var _eta=$('#b2-eta');
function setEta(on){
  if(!_eta)return;
  if(on&&S.route){_eta.innerHTML='<b>'+esc(dur(S.route.seconds))+'</b><span>'+esc(miles(S.route.meters))+'</span>';_eta.hidden=false;}
  else _eta.hidden=true;
}
function showRoute(opts){
  opts=opts||{};
  /* Una ruta es de DOS direcciones (dueño 2027-01-02: se quitó el destino y
     el mapa seguía con la ruta, el pin y los minutos de antes): sin una de
     las dos ya no hay ruta, y queda solo el pin de la que sigue puesta. */
  if(!(S.pickup&&S.dropoff)){S.route=null;S.quote=null;showHere();return;}
  if(!S.route){B2.clearRoute('trip');return;}
  B2.setYou(null);
  /* primera vez que se muestra una ruta: la misma secuencia de la app —
     los pines hacen "pop", UN vuelo de cámara de 2.2 s (un poco inclinado),
     la línea empieza a dibujarse a los 550 ms, los rótulos salen cuando la
     línea llega y al final la vista se endereza con la ruta completa */
  var cine=opts.animate===true&&opts.fit!==false&&!RM;
  if(cine){
    var rt=S.route;B2.clearRoute('trip');
    setTimeout(function(){if(S.route===rt)B2.drawRoute('trip',rt.coords,{style:'gold',animate:true});},550);
    setTimeout(function(){if(S.route===rt&&B2.fitIsFor(rt.coords))B2.fit(rt.coords,{duration:1100});},2450);
  }else B2.drawRoute('trip',S.route.coords,{style:'gold',animate:opts.animate});
  var pk=S.pickup,dr=S.dropoff;
  /* los pines van en las dos puntas de la ruta: donde empieza y donde termina la línea */
  var rc=S.route.coords,pA=rc&&rc.length?rc[0]:ll(pk),pB=rc&&rc.length?rc[rc.length-1]:ll(dr);
  B2.setPins({pickup:pA,dropoff:pB,labelDelay:cine?1650:300,
    pickupLabel:opts.labels===false?null:shortName(pk),pickupSub:labelLines(pk).sub,pickupKicker:t('pinPickup'),pickupIcon:iconFor(pk),
    dropoffLabel:opts.labels===false?null:shortName(dr),dropoffSub:labelLines(dr).sub,dropoffKicker:t('pinDropoff'),dropoffIcon:iconFor(dr)});
  if(opts.fit!==false)B2.fit(S.route.coords,cine?{duration:2200,pitch:32}:{duration:opts.duration});
  setEta(true);
}
function showHere(){
  B2.clearRoute('trip');setEta(false);
  var p=S.pickup;
  if(p&&p.current){B2.setPins({});B2.setYou(ll(p));B2.fit([ll(p)],{zoom:15.2});}
  else if(p){B2.setYou(null);B2.setPins({pickup:ll(p),pickupLabel:shortName(p),pickupSub:labelLines(p).sub,pickupIcon:iconFor(p)});B2.fit([ll(p)],{zoom:15});}
  else if(S.dropoff){var d=S.dropoff;B2.setYou(null);B2.setPins({dropoff:ll(d),dropoffLabel:shortName(d),dropoffSub:labelLines(d).sub,dropoffIcon:iconFor(d)});B2.fit([ll(d)],{zoom:15});}
  else{B2.setYou(null);B2.setPins({});}
}

/* ═══ vistas ════════════════════════════════════════════════════════ */
function head(title,back){
  return '<div class="b2-head2">'+(back?'<button type="button" class="b2-bk" data-b2-back aria-label="'+esc(t('back'))+'">'+IC.back+'</button>':'<span class="b2-bk-sp"></span>')+'<b>'+esc(title)+'</b><span class="b2-bk-sp"></span></div>';
}
function rail(a,as,b,bs){
  return '<div class="b2-rail"><span class="b2-ring"><i></i></span><div class="b2-pl"><b>'+esc(a)+'</b>'+(as?'<span>'+esc(as)+'</span>':'')+'</div>'+
    '<span class="b2-conn"></span><span></span>'+
    '<span class="b2-ring w"></span><div class="b2-pl"><b>'+esc(b)+'</b>'+(bs?'<span>'+esc(bs)+'</span>':'')+'</div></div>';
}
function place2(p){ /* [principal, secundaria] para un lugar */
  if(!p)return ['',''];
  if(p.current)return [t('currentLocation'),p.sub||p.address||''];
  if(p.airport){var a=S.airport;return [p.airport+' — '+(a&&a.airline?a.airline:(p.name||'')),a&&a.terminal?a.terminal:(p.sub||'')];}
  if(p.port&&S.port&&!S.port.skip)return [portTitle(),S.port.airline||p.sub||''];
  var main=p.name||String(p.address||'').split(',')[0],sub=p.sub||String(p.address||'').replace(main,'').replace(/^[\s,]+/,'');
  return [main,sub];
}
function dayLabel(ms){
  var z=zone(),p=B2.parts(ms,z),n=B2.parts(Date.now(),z);
  var a=Date.UTC(p.y,p.m-1,p.d),b=Date.UTC(n.y,n.m-1,n.d),dd=Math.round((a-b)/864e5);
  if(dd===0)return t('today');if(dd===1)return t('tomorrow');
  return t('wd_'+p.wd)+' '+p.d;
}
function whenLabel(ms){return dayLabel(ms)+' · '+B2.fmtTime(ms,zl().lat,zl().lng);}
function zl(){return S.pickup||S.gps||{lat:NaN,lng:NaN};}
function zone(){var p=zl();return B2.zoneFor(p.lat,p.lng);}
function arriveMs(){return S.when&&S.route?S.when+S.route.seconds*1000:null;}

var _render=null;
function rerender(){if(_render)_render();}

/* ── tus reservas (dueño 2026-12-26, dibujo Ux3Z1PSTktHMyFYLtBJMUn) ──
   Soporte puede crear varias reservas para un pasajero desde el panel. La
   página ya no abre sola una que falta más de una hora: con sesión, el
   inicio las lista bajo Programar/Aeropuerto/Puerto, la más próxima primero
   (hasta 3), y tocar una abre su viaje como cualquier viaje del servidor
   (adoptServer). GET /auth/web/reservations se pide al abrir, al volver a la
   pestaña y al volver al inicio; nunca en un sondeo. La hora es la del lugar
   de recogida (regla #68): el servidor la manda en pickup_local. */
var RV={list:null,busy:false,sig:''};
var RV_PLANE='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="#E8C547"/></svg>';
var RV_CAL='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3" fill="none" stroke="#E8C547" stroke-width="2.2"/><path d="M8 3v4M16 3v4M4 10h16" stroke="#E8C547" stroke-width="2.2" stroke-linecap="round"/></svg>';
function rvWhen(x){
  var L=x&&x.pickup_local;
  if(!L){var ms=x&&Date.parse(x.scheduled_at);return isFinite(ms)?dayLabel(ms)+' · '+B2.fmtTime(ms,x.pickup_lat,x.pickup_lng):'';}
  /* Hoy / Mañana contra el día de HOY en la zona de la recogida */
  var off=Number(L.day_offset);
  try{if(L.zone&&L.date){var n=B2.parts(Date.now(),L.zone),p=String(L.date).split('-');var o=Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(n.y,n.m-1,n.d))/864e5);if(isFinite(o))off=o;}}catch(_){}
  var day=off===0?t('today'):off===1?t('tomorrow'):(EN?t('wd_'+L.weekday)+' '+t('mo_'+L.month)+' '+L.day:t('wd_'+L.weekday)+' '+L.day+' '+t('mo_'+L.month));
  return day+' · '+(L.clock||'');
}
function rvStatus(x){
  var n=x.driver_name||t('rvDriver'),s=String(x.status||'').toLowerCase();
  if(!x.driver_assigned)return {c:'wait',s:t('rvSearching')};
  if(/^(in_trip|in_progress|on_trip|rider_onboard)$/.test(s))return {c:'ok',s:t('rvOnTrip')};
  if(s.indexOf('arrived')>=0)return {c:'ok',s:t('rvArrived',{n:n})};
  if(/^(driver_en_route|en_route_to_pickup|driver_arriving)$/.test(s))return {c:'ok',s:t('rvOnWay',{n:n})};
  return {c:'ok',s:t('rvConfirmed',{n:n})};
}
function rvRowHtml(x){
  var st=rvStatus(x),route=[x.pickup_name||'',x.dropoff_name||''].filter(Boolean).join(' → ');
  return '<button type="button" class="b2-rv__row" data-rv="'+esc(String(x.id))+'"><span class="b2-rv__ic">'+(x.airport_code?RV_PLANE:RV_CAL)+'</span>'+
    '<span class="b2-rv__sp"><b class="b2-rv__w">'+esc(rvWhen(x))+'</b><span class="b2-rv__r">'+esc(route)+'</span><span class="b2-rv__st '+st.c+'">● '+esc(st.s)+'</span></span>'+
    '<span class="b2-rv__chev" aria-hidden="true">›</span></button>';
}
/* Reserva cancelada sin conductor (dueño 2026-12-28, viaje #896): al volver
   a la página, una tarjeta dice qué pasó, que no se cobró nada y deja
   reservar de nuevo con las mismas direcciones. Sale de lo que guardó la
   pantalla del viaje en este navegador (vr_cxl, 24 h) y, con sesión, de
   GET /auth/web/reservations (cancelled: las de las últimas 24 h, aunque
   la página estuviera cerrada). ✕ la esconde en este navegador. */
var RV_CALX='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#ff8a80" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M10 13.5l4 4M14 13.5l-4 4"/></svg>';
function cxlSeen(){var o={};try{var l=JSON.parse(lsGet('vr_cxl_seen')||'[]');if(Array.isArray(l))l.forEach(function(i){o[String(i)]=1;});}catch(_){}return o;}
function cxlList(){
  var seen=cxlSeen(),have={},out=[];
  var add=function(x){if(!x||x.id==null)return;var id=String(x.id);if(seen[id]||have[id])return;have[id]=1;out.push(x);};
  (RV.cancelled||[]).forEach(add);
  try{var l=JSON.parse(lsGet('vr_cxl')||'[]');if(Array.isArray(l))l.forEach(function(x){if(x&&Date.now()-(Number(x.ts)||0)<86400000)add(x);});}catch(_){}
  return out;
}
function cxlPlace(p){
  if(!p)return null;var lat=Number(p.lat),lng=Number(p.lng);if(!isFinite(lat)||!isFinite(lng))return null;
  var a=String(p.address||''),parts=a.split(',');
  return {lat:lat,lng:lng,address:a,name:p.name||parts[0].trim(),sub:parts.slice(1).join(',').trim(),state:stateOfText(a)};
}
function cxlCardHtml(){
  var l=cxlList();if(!l.length)return '';
  var x=l[0],pu=x.pu||{},when=x.at?rvWhen({scheduled_at:x.at,pickup_local:x.pickup_local,pickup_lat:pu.lat,pickup_lng:pu.lng}):'';
  var route=[pu.name||'',x.drName||(x.dr&&x.dr.name)||''].filter(Boolean).join(' → ');
  return '<div class="b2-rv b2-cx"><div class="b2-rv__hd"><b class="b2-rv__t">'+esc(t(x.res===false?'cxRideTitle':'cxTitle'))+'</b>'+
    '<button type="button" class="b2-cx__x" data-cxx="'+esc(String(x.id))+'" aria-label="'+esc(t('cxHide'))+'">✕</button></div>'+
    '<div class="b2-rv__row b2-cx__row"><span class="b2-rv__ic">'+RV_CALX+'</span><span class="b2-rv__sp">'+(when?'<b class="b2-rv__w">'+esc(when)+'</b>':'')+
    '<span class="b2-rv__r">'+esc(route)+'</span><span class="b2-rv__st no">'+esc(t(x.refunded?'cxRefund':'cxWhy'))+'</span></span></div>'+
    (cxlPlace(x.pu)&&cxlPlace(x.dr)?'<button type="button" class="b2-cx__btn" data-cxr="'+esc(String(x.id))+'">'+esc(t('cxRebook'))+'</button>':'')+'</div>';
}
function cxlHide(id){
  if(id==null)return;var o=cxlSeen();o[String(id)]=1;
  lsSet('vr_cxl_seen',JSON.stringify(Object.keys(o).slice(-20)));
  paintResv();
}
function cxlFind(id){var f=null;cxlList().forEach(function(x){if(String(x.id)===String(id))f=x;});return f;}
/* mismas direcciones, a elegir carro y hora otra vez (también desde la pantalla del viaje) */
B2._rebook=function(r){
  if(!r)return;cxlHide(r.id);
  _resumed=false;resetFlow();closeConoce(true);B2.setFitPadding(null);
  var p=cxlPlace(r.pu),d=cxlPlace(r.dr);
  if(!p||!d){renderHome();loadResv();return;}
  if(p.state&&!stateOk(p.state)){renderBlocked(p.state);return;}
  S.pickup=p;rezoneWhen();pickPlace('dropoff',d);
};
function rvSlotHtml(){return cxlCardHtml()+resvCardHtml();}
function resvCardHtml(){
  var l=RV.list;if(!isMember()||!l||!l.length)return '';
  return '<div class="b2-rv"><div class="b2-rv__hd"><b class="b2-rv__t">'+esc(t('rvTitle'))+' <span class="b2-rv__n">'+l.length+'</span></b>'+
    '<a class="b2-rv__all" href="'+href('profile')+'#scheduled">'+esc(t('rvAll'))+' ›</a></div>'+l.slice(0,3).map(rvRowHtml).join('')+'</div>';
}
/* la tarjeta se cambia en su lugar: el inicio no se vuelve a pintar (ni el mapa se mueve) */
function paintResv(){$$('[data-rvslot]').forEach(function(el){var h=rvSlotHtml();if(el.__h!==h){el.__h=h;el.innerHTML=h;}});}
function loadResv(){
  if(!isMember()){if(RV.list||RV.cancelled){RV.list=null;RV.cancelled=null;RV.sig='';paintResv();}return;}
  if(RV.busy)return;RV.busy=true;
  B2.railway('/auth/web/reservations').then(function(d){
    RV.busy=false;
    var l=d&&Array.isArray(d.reservations)?d.reservations:[];
    var cx=d&&Array.isArray(d.cancelled)?d.cancelled:[];
    var sig=JSON.stringify(l.map(function(x){return [x.id,x.status,x.scheduled_at,x.driver_name,x.pickup_name,x.dropoff_name];}).concat(cx.map(function(x){return ['cx',x.id];})));
    RV.list=l;RV.cancelled=cx;if(sig!==RV.sig){RV.sig=sig;paintResv();}
  }).catch(function(){RV.busy=false;});
}
function openResv(id){
  var x=null;(RV.list||[]).forEach(function(r){if(String(r.id)===String(id))x=r;});
  if(!x||S.step===9)return;
  B2.api('/bookings/web/'+encodeURIComponent(String(x.id))+'/status').catch(function(){return null;}).then(function(d){
    if(S.step===9)return;
    var trip={},k;
    for(k in x)if(Object.prototype.hasOwnProperty.call(x,k))trip[k]=x[k];
    if(d&&typeof d==='object')for(k in d)if(Object.prototype.hasOwnProperty.call(d,k)&&d[k]!=null)trip[k]=d[k];
    trip.booking_id=x.id;
    if(!trip.scheduled_at)trip.scheduled_at=x.scheduled_at;
    _resumed=false;
    /* ya terminó o se canceló: la lista estaba vieja */
    if(!adoptServer(trip))loadResv();
  });
}

/* ── paso 1: inicio ───────────────────────────────────────────────── */
function renderHome(){
  S.step=1;_render=renderHome;closeConoce(true);
  loadPromo();
  var name=firstName(),pk=S.pickup,dr=S.dropoff,p1=place2(pk),d1=place2(dr);
  var promo=homePromo();
  var rec=recents().filter(function(r){return !(dr&&Math.abs(r.lat-dr.lat)<1e-4&&Math.abs(r.lng-dr.lng)<1e-4);});
  var whenTxt=S.when?whenLabel(S.when):t('schedule');
  var h='<div class="b2-scroll">'+
    '<h1>'+(name?esc(t('hello',{name:name})):esc(t('bookTitle')))+'</h1><div class="b2-sub">'+esc(t('whereToday'))+'</div>'+
    '<div class="b2-card b2-route">'+
      '<button type="button" class="b2-rrow" data-a="pickup"><span class="b2-ring"><i></i></span><span class="b2-pl"><b>'+(pk?esc(p1[0]):'<em>'+esc(S.locating?t('locating'):t('wherePickup'))+'</em>')+'</b>'+(pk&&p1[1]?'<span>'+esc(p1[1])+'</span>':'')+'</span></button>'+
      '<span class="b2-conn b2-conn--r"></span>'+
      '<button type="button" class="b2-rrow" data-a="dropoff"><span class="b2-ring w"></span><span class="b2-pl"><b>'+(dr?esc(d1[0]):'<em>'+esc(t('whereTo'))+'</em>')+'</b>'+(dr&&d1[1]?'<span>'+esc(d1[1])+'</span>':'')+'</span></button>'+
    '</div>'+
    '<div class="b2-chips">'+
      '<button type="button" class="b2-chip" data-a="when">'+IC.cal+'<span>'+esc(whenTxt)+'</span>'+IC.down+'</button>'+
      '<button type="button" class="b2-chip ghost" data-a="airport">'+IC.plane+'<span>'+esc(t('airport'))+'</span></button>'+
      '<button type="button" class="b2-chip ghost" data-a="port">'+IC.ship+'<span>'+esc(t('port'))+'</span></button>'+
    '</div>'+
    '<div data-rvslot>'+rvSlotHtml()+'</div>'+
    (promo?'<div class="b2-card b2-promo"><span class="b2-promo__ic">'+IC.gift+'</span><div><b>'+esc(t('promoTitle',{amt:moneyShort(promo.off)}))+'</b><div class="b2-sub">'+esc(t('promoSub'))+'</div></div></div>':'')+
    (rec.length?'<div class="b2-sec">'+esc(t('recent'))+'</div>'+rec.map(function(r,i){
      return '<button type="button" class="b2-li" data-rec="'+i+'"><i>'+(r.airport?IC.plane:(r.kind==='port'?IC.ship:IC.pin))+'</i><span><b>'+esc(r.name||String(r.address).split(',')[0])+'</b><span>'+esc(r.sub||r.address||'')+'</span></span><em>'+esc(distLabel(r))+'</em></button>';
    }).join(''):'')+
  '</div>'+
  (pk&&dr?'<div class="b2-foot"><button type="button" class="b2-btn" data-a="next">'+esc(t('seeCars'))+'</button></div>':'');
  var v=B2._setView(h,{back:null,half:true,logo:true});
  v.addEventListener('click',function(e){
    var b=e.target.closest('[data-a],[data-rec],[data-rv],[data-cxx],[data-cxr]');if(!b)return;
    var a=b.getAttribute('data-a');
    if(b.hasAttribute('data-cxx')){cxlHide(b.getAttribute('data-cxx'));return;}
    if(b.hasAttribute('data-cxr')){B2._rebook(cxlFind(b.getAttribute('data-cxr')));return;}
    if(b.hasAttribute('data-rv')){openResv(b.getAttribute('data-rv'));return;}
    if(b.hasAttribute('data-rec')){var r=rec[+b.getAttribute('data-rec')];if(r)pickPlace('dropoff',{lat:r.lat,lng:r.lng,address:r.address,name:r.name,sub:r.sub,state:r.state,kind:r.kind,category:r.airport?'airport':''});return;}
    if(a==='pickup')renderSearch('pickup');
    else if(a==='dropoff')renderSearch('dropoff');
    else if(a==='when')renderWhen(renderHome);
    else if(a==='airport')renderSearch('dropoff','airport');
    else if(a==='port')renderSearch('dropoff','port');
    else if(a==='next')toCars();
  });
  if(S.route)showRoute({animate:false});else showHere();
}

/* ═══ orden y limpieza de resultados: las reglas de la app (#70,
   lib/services/place_ranking.dart) — un mismo nombre en la misma ciudad es
   una fila; otro estado a más de 60 mi solo si coincide mejor que todo lo
   del estado del pasajero; fuera lo difuso que no comparte ninguna palabra;
   orden: texto → su estado → lugar con nombre antes que calle → distancia. */
var ST_NAMES={alabama:'AL',alaska:'AK',arizona:'AZ',arkansas:'AR',california:'CA',colorado:'CO',connecticut:'CT',delaware:'DE','district of columbia':'DC',florida:'FL',georgia:'GA',hawaii:'HI',idaho:'ID',illinois:'IL',indiana:'IN',iowa:'IA',kansas:'KS',kentucky:'KY',louisiana:'LA',maine:'ME',maryland:'MD',massachusetts:'MA',michigan:'MI',minnesota:'MN',mississippi:'MS',missouri:'MO',montana:'MT',nebraska:'NE',nevada:'NV','new hampshire':'NH','new jersey':'NJ','new mexico':'NM','new york':'NY','north carolina':'NC','north dakota':'ND',ohio:'OH',oklahoma:'OK',oregon:'OR',pennsylvania:'PA','rhode island':'RI','south carolina':'SC','south dakota':'SD',tennessee:'TN',texas:'TX',utah:'UT',vermont:'VT',virginia:'VA',washington:'WA','west virginia':'WV',wisconsin:'WI',wyoming:'WY','puerto rico':'PR'};
var ST_CODES={};for(var _sn in ST_NAMES)ST_CODES[ST_NAMES[_sn]]=1;
var STREET_W={road:'rd',drive:'dr',street:'st',avenue:'ave',boulevard:'blvd',lane:'ln',court:'ct',parkway:'pkwy',highway:'hwy',place:'pl',circle:'cir',terrace:'ter',trail:'trl',square:'sq',north:'n',south:'s',east:'e',west:'w',northeast:'ne',northwest:'nw',southeast:'se',southwest:'sw'};
var COUNTRY_RX=/^(usa|us|u\.s\.a\.|united states( of america)?|estados unidos)$/i,ZIP_RX=/\s*\d{5}(-\d{4})?$/;
function canon(v){
  return String(v||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9\s]/g,' ')
    .split(/\s+/).filter(Boolean).map(function(w){return STREET_W[w]||w;}).join(' ');
}
function _parts(text){var p=String(text||'').split(',').map(function(x){return x.trim();}).filter(Boolean);while(p.length&&COUNTRY_RX.test(p[p.length-1]))p.pop();return p;}
function _stateAt(p,i){var x=String(p[i]||'').replace(ZIP_RX,'').trim();if(x.length===2&&x===x.toUpperCase()&&ST_CODES[x])return x;return ST_NAMES[x.toLowerCase()]||null;}
function stateOfText(text){var p=_parts(text);for(var i=p.length-1;i>=0&&i>=p.length-2;i--){var c=_stateAt(p,i);if(c)return c;}return null;}
/* "ciudad estado" de una línea de dirección (la parte antes del estado) */
function cityOfText(text){var p=_parts(text);for(var i=p.length-1;i>=0&&i>=p.length-2;i--){var c=_stateAt(p,i);if(c)return canon((p[i-1]||'')+' '+c);}return '';}
function dedupeRows(rows){
  var out=[],seen={},kept=[];
  rows.forEach(function(r){
    var m=r.meta;if(!m){out.push(r);return;}
    var exact=canon(r.main+' '+r.sub);if(!exact||seen[exact])return;seen[exact]=1;
    var title=canon(r.main),at=-1;
    for(var i=0;i<kept.length;i++){var k=kept[i];if(k.title===title&&k.state===m.state&&k.city&&k.city===m.city){at=i;break;}}
    if(at<0){kept.push({title:title,state:m.state,city:m.city,mi:m.mi,idx:out.length});out.push(r);}
    else if(kept[at].mi==null&&m.mi!=null){out[kept[at].idx]=r;kept[at].mi=m.mi;}
  });
  return out;
}
var AIR_RX=/aeropuerto|airport|aeroport|\baero\b/;
/* Un lugar que solo LLEVA el nombre del aeropuerto (viaje #910, 2027-01-02:
   el buscador ofreció "Miami international airport" en una casa de Pembroke
   Pines, a 19 millas; la pasajera lo eligió y pagó 30 millas en vez de 57).
   Si el nombre EMPIEZA con el de uno de nuestros aeropuertos, es ese
   aeropuerto: el de la lista, nunca el punto que trae el buscador. */
function aptNamed(name){
  var n=canon(name);if(!AIR_RX.test(n))return null;
  for(var i=0;i<AIRPORTS.length;i++){
    var a=AIRPORTS[i],k=canon(a.name);if(k.indexOf('international')<0)continue;
    var c=k.replace(/ international.*$/,'');
    if(n.indexOf(k)===0||n.indexOf('aeropuerto internacional de '+c)===0||n.indexOf('aeropuerto internacional '+c)===0)return a;
  }
  return null;
}
function rankRows(q,rows,riderState){
  var query=canon(q),tokens=query.split(' ').filter(Boolean),num=(query.match(/^\d+/)||[])[0];
  var aptIntent=AIR_RX.test(query)||/^[a-z]{3}$/.test(query);
  var sc=rows.map(function(r){
    var m=r.meta;if(!m)return 0;
    var text=canon(r.main+' '+r.sub+' '+(m.extra||''));if(!text)return 0;
    var pts=0;
    if(num&&new RegExp('(^| )'+num+' ').test(text+' '))pts+=100;
    tokens.forEach(function(tk){if(/^\d+$/.test(tk))return;if(text.indexOf(tk)>=0)pts+=10;});
    if(m.apt&&m.curated&&aptIntent&&pts>0)pts+=15;   /* el aeropuerto de la tabla va antes que sus homónimos */
    return pts;
  });
  var keep=rows.map(function(_,i){return i;});
  var home=function(i){return !!(riderState&&rows[i].meta&&rows[i].meta.state===riderState);};
  /* lo difuso de Mapbox que no comparte ninguna palabra sale si algo coincide */
  if(sc.some(function(p){return p>0;}))keep=keep.filter(function(i){return sc[i]>0||!(rows[i].meta&&rows[i].meta.mapbox);});
  /* con un aeropuerto de verdad en la lista: fuera los negocios que solo se
     llaman "aeropuerto…" y el mismo aeropuerto repetido por Mapbox */
  var curApt=keep.filter(function(i){return rows[i].meta&&rows[i].meta.curated&&rows[i].meta.apt;});
  if(aptIntent&&curApt.length)keep=keep.filter(function(i){
    var m=rows[i].meta;if(!m||!m.mapbox)return true;
    /* el mismo aeropuerto que ya está en la lista (a la misma distancia del pasajero) */
    if(m.aptCat){return !curApt.some(function(j){var c=rows[j].meta;return (c.mi!=null&&m.mi!=null)?Math.abs(c.mi-m.mi)<2.5:canon(rows[j].main)===canon(rows[i].main);});}
    return !AIR_RX.test(canon(rows[i].main));
  });
  if(riderState){
    var ins=keep.filter(home);
    if(ins.length){
      var best=Math.max.apply(null,ins.map(function(i){return sc[i];}));
      keep=keep.filter(function(i){if(home(i)||sc[i]>best)return true;var mi=rows[i].meta&&rows[i].meta.mi;return mi!=null&&mi<=60;});
    }
  }
  keep.sort(function(a,b){
    if(sc[b]!==sc[a])return sc[b]-sc[a];
    var hb=home(b)?1:0,ha=home(a)?1:0;if(hb!==ha)return hb-ha;
    var ra=rows[a].meta&&rows[a].meta.road?1:0,rb=rows[b].meta&&rows[b].meta.road?1:0;if(ra!==rb)return ra-rb;
    var da=rows[a].meta?rows[a].meta.mi:null,db=rows[b].meta?rows[b].meta.mi:null;
    if(da!=null&&db!=null&&Math.abs(da-db)>0.05)return da-db;
    if(da!=null&&db==null)return -1;if(da==null&&db!=null)return 1;
    return a-b;
  });
  return keep.map(function(i){return rows[i];});
}
var MAX_ROWS=6;

/* ── paso 2: buscar dirección ─────────────────────────────────────── */
var _acAbort=null,_acTimer=0;
function renderSearch(which,mode){
  S.step=2;_render=null;
  /* se volvió a buscar una dirección que se quitó: el mapa ya no muestra la ruta de antes */
  if(S.route&&!(S.pickup&&S.dropoff)){S.route=null;S.quote=null;showHere();}
  var isP=which==='pickup',other=isP?S.dropoff:S.pickup,o2=place2(other);
  var title=isP?t('wherePickupQ'):t('whereToQ');
  var ph=mode==='airport'?t('searchAirport'):(mode==='port'?t('searchPort'):(isP?t('searchPickupPh'):t('searchDropoffPh')));
  var h='<div class="b2-scroll">'+head(title,true)+
    (other?'<div class="b2-card b2-other"><span class="b2-ring'+(isP?' w':'')+'">'+(isP?'':'<i></i>')+'</span><span class="b2-pl"><b>'+esc(o2[0])+'</b>'+(o2[1]?'<span>'+esc(o2[1])+'</span>':'')+'</span></div>':'')+
    '<label class="b2-inp"><span class="b2-ring'+(isP?'':' w')+'">'+(isP?'<i></i>':'')+'</span><input type="text" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="'+esc(ph)+'" aria-label="'+esc(ph)+'"><button type="button" class="b2-clear" hidden aria-label="'+esc(t('clear'))+'">'+IC.x+'</button></label>'+
    '<div class="b2-results" role="listbox"></div>'+
  '</div>';
  var v=B2._setView(h,{full:true,back:function(){abortAc();renderHome();}});
  var inp=$('input',v),clr=$('.b2-clear',v),list=$('.b2-results',v),items=[],active=-1;
  function paint(rows){
    items=rows;active=rows.length?0:-1;
    list.innerHTML=rows.map(function(r,i){
      return '<button type="button" class="b2-li'+(i===0?' is-active':'')+'" data-i="'+i+'" role="option"><i>'+r.icon+'</i><span><b>'+esc(r.main)+'</b>'+(r.sub?'<span>'+esc(r.sub)+'</span>':'')+'</span><em>'+esc(r.dist||'')+'</em></button>';
    }).join('');
  }
  function base(q){
    var rows=[];
    if(isP&&S.gps&&!q)rows.push({icon:IC.gps,main:t('currentLocation'),sub:S.gps.area||'',dist:'',go:function(){useGps();}});
    var ql=String(q||'').toLowerCase().trim(),code3=/^[a-z]{3}$/.test(ql);
    if(mode==='airport'||code3||/aeropuerto|airport|aero/.test(ql)){
      /* aeropuertos de book.html primero: por código, nombre o ciudad */
      var qq=ql.replace(/aeropuerto( internacional)?( de)?|international airport|airport|aero/g,'').trim();
      /* por código o por el comienzo de una palabra del nombre o de la ciudad
         ("mi" → MIA / Miami; nunca Birmingham ni el "MI" de Michigan) */
      var wp=new RegExp('(^|[\\s(\\-])'+qq.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');
      var match=function(a){return a.code.toLowerCase().indexOf(qq)===0||wp.test(a.name)||wp.test(a.cityState.split(',')[0]);};
      var o=zl(),aps=code3&&mode!=='airport'?AIRPORTS.filter(function(a){return a.code.toLowerCase()===ql;}):(qq?AIRPORTS.filter(match):AIRPORTS.slice());
      if(isFinite(o.lat)){
        aps.sort(function(a,b){return km(o,a)-km(o,b);});
        /* desde el buscador normal, un código o una palabra a medias solo trae
           aeropuertos de la zona (≈250 mi); el código exacto siempre sale */
        if(mode!=='airport')aps=aps.filter(function(a){return a.code.toLowerCase()===qq||km(o,a)<400;});
      }
      /* el botón Aeropuerto: todos los de los estados donde Cruise recoge */
      if(mode==='airport'&&!qq){var mine=aps.filter(function(a){return stateOk(a.cityState.split(', ')[1]);});if(mine.length)aps=mine;}
      aps.slice(0,mode==='airport'&&!qq?14:MAX_ROWS).forEach(function(a){rows.push(aptRow(a));});
    }
    if(mode==='port'||/(^|\s)(puerto|port|crucero|cruise)/.test(ql)){
      PORTS.forEach(function(p){var op=zl();rows.push({meta:{curated:true,lat:p.lat,lng:p.lng,state:p.state,city:cityOfText(p.address),mi:isFinite(op.lat)?km(op,p)*0.621371:null,extra:'port puerto crucero cruise terminal'},icon:IC.ship,main:p.name,sub:p.address,dist:distLabel(p),go:function(){pickPlace(which,{lat:p.lat,lng:p.lng,name:p.name,address:p.address,sub:p.address,state:p.state,kind:'port'});}});});
    }
    if(!ql&&mode!=='airport'&&mode!=='port'){
      recents().forEach(function(r){rows.push({icon:r.airport?IC.plane:(r.kind==='port'?IC.ship:IC.pin),main:r.name||String(r.address).split(',')[0],sub:r.sub||r.address,dist:distLabel(r),go:function(){pickPlace(which,{lat:r.lat,lng:r.lng,address:r.address,name:r.name,sub:r.sub,state:r.state,kind:r.kind,category:r.airport?'airport':''});}});});
    }
    return rows;
  }
  function aptRow(a){
    var o=zl(),cs=a.cityState.split(', ');
    return {meta:{curated:true,apt:true,code:a.code,lat:a.lat,lng:a.lng,state:cs[1]||null,city:canon(cs[0]+' '+(cs[1]||'')),mi:isFinite(o.lat)?km(o,a)*0.621371:null,extra:a.code+' airport aeropuerto aeropuerto internacional international'},
      icon:IC.plane,main:a.name+' ('+a.code+')',sub:a.cityState,dist:distLabel(a),go:function(){pickPlace(which,{lat:a.lat,lng:a.lng,name:a.name,address:a.name+', '+a.cityState,sub:a.cityState,state:(a.cityState.split(', ')[1]||null),category:'airport',airportCode:a.code});}};
  }
  function finish(q,rows){
    var rs=(S.pickup&&S.pickup.state)||(S.gps&&S.gps.state)||null;
    return rankRows(q,dedupeRows(rows),rs).slice(0,MAX_ROWS);
  }
  function tail(rows){
    rows.push({icon:IC.map,main:t('pickOnMap'),sub:t('pickOnMapSub'),dist:'',go:function(){abortAc();renderPickMap(which);}});
    return rows;
  }
  paint(tail(base('')));
  function run(){
    var q=inp.value.trim();
    clr.hidden=!q;
    clearTimeout(_acTimer);abortAc();
    if(q.length<3){paint(tail(q?finish(q,base(q)):base(q)));return;}
    _acTimer=setTimeout(function(){
      _acAbort=window.AbortController?new AbortController():null;
      suggest(q,_acAbort&&_acAbort.signal).then(function(sugs){
        var rows=base(q);
        sugs.forEach(function(s){
          /* lleva el nombre de uno de nuestros aeropuertos: sale el de la lista */
          var named=aptNamed(s.name||'');
          if(named){if(!rows.some(function(r){return r.meta&&r.meta.apt&&r.meta.code===named.code;}))rows.push(aptRow(named));return;}
          var isPoi=s.feature_type==='poi'||!!(s.poi_category&&s.poi_category.length);
          var main=s.name||s.full_address||s.place_formatted||'';
          var sub=isPoi?(s.full_address||s.place_formatted||''):(s.place_formatted||s.full_address||'');
          if(sub.indexOf(main)===0)sub=sub.substring(main.length).replace(/^[\s,]+/,'');
          if(sub===main)sub='';
          var cat=((s.poi_category||[]).join(' ')+' '+main).toLowerCase();
          var icon=/airport|aeropuerto|terminal/.test(cat)?IC.plane:(/restaurant|food|cafe|coffee|bar\b|pub|bakery|grill|pizza|taco|burger|comida|restaurante/.test(cat)?IC.fork:(isPoi?IC.shop:IC.pin));
          var mi=(typeof s.distance==='number'&&isFinite(s.distance))?s.distance/1609.344:null;
          var d=mi!=null?(mi<10?mi.toFixed(1):Math.round(mi))+' mi':'';
          var rc=s.context&&s.context.region&&(s.context.region.region_code||s.context.region.region_code_full);
          var line=s.full_address||s.place_formatted||'';
          rows.push({meta:{mapbox:true,state:rc?String(rc).toUpperCase().replace('US-',''):stateOfText(line),city:cityOfText(line),mi:mi,road:s.feature_type==='street',
              aptCat:AIR_RX.test(canon((s.poi_category||[]).join(' '))),lat:null,lng:null},
            icon:icon,main:main,sub:sub,dist:d,go:function(){
            if(!s.mapbox_id)return;
            inp.value=main;list.classList.add('is-busy');
            retrieve(s.mapbox_id).then(function(pl){
              list.classList.remove('is-busy');
              if(!pl){B2.toast(t('placeErr'),'err');return;}
              pl.name=isPoi?(pl.name||main):String(pl.address||main).split(',')[0];
              pl.sub=isPoi?(pl.address||sub):sub;
              pl.kind=isPoi?'poi':'address';
              pickPlace(which,pl);
            }).catch(function(){list.classList.remove('is-busy');B2.toast(t('placeErr'),'err');});
          }});
        });
        paint(tail(finish(q,rows)));
      }).catch(function(e){if(e&&e.name==='AbortError')return;paint(tail(finish(q,base(q))));});
    },180);
  }
  inp.addEventListener('input',run);
  inp.addEventListener('input',function(){if(inp.value.trim().length>=2)webTyping(which);});
  clr.addEventListener('click',function(){inp.value='';run();inp.focus();});
  inp.addEventListener('keydown',function(e){
    var n=items.length;if(!n)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+n)%n;
      $$('.b2-li',list).forEach(function(el,i){el.classList.toggle('is-active',i===active);});
      var a=list.children[active];if(a)a.scrollIntoView({block:'nearest'});
    }else if(e.key==='Enter'){e.preventDefault();var it=items[active<0?0:active];if(it)it.go();}
  });
  list.addEventListener('mousedown',function(e){e.preventDefault();});
  list.addEventListener('click',function(e){var b=e.target.closest('[data-i]');if(!b)return;var it=items[+b.getAttribute('data-i')];if(it)it.go();});
  /* el foco se pone tras el fundido de entrada (en iOS abre el teclado) */
  setTimeout(function(){try{inp.focus({preventScroll:true});}catch(_){}},60);
}
function abortAc(){clearTimeout(_acTimer);if(_acAbort){try{_acAbort.abort();}catch(_){}_acAbort=null;}}

/* elegir en el mapa: el pin queda fijo en el centro de lo visible */
function renderPickMap(which){
  S.step=2;_render=null;
  var isP=which==='pickup',cur=null,seq=0;
  var h='<div class="b2-scroll">'+head(isP?t('pickupOnMap'):t('dropoffOnMap'),true)+
    '<div class="b2-sub">'+esc(t('pickOnMapSub'))+'</div>'+
    '<div class="b2-card b2-pickaddr"><span class="b2-ring'+(isP?'':' w')+'">'+(isP?'<i></i>':'')+'</span><span class="b2-pl"><b>'+esc(t('moveMap'))+'</b><span>&nbsp;</span></span></div>'+
    '</div><div class="b2-foot"><button type="button" class="b2-btn" data-a="ok" disabled>'+esc(isP?t('confirmPickup'):t('confirmDropoff'))+'</button></div>';
  var v=B2._setView(h,{back:function(){done();renderSearch(which);}});
  /* sin encuadre guardado: si no, cada cambio de alto de la hoja devolvía el
     mapa a la ruta anterior y el pin se movía solo */
  var pin=$('#b2-centerpin');B2.setPins({});B2.setYou(null);B2.clearRoute('trip');setEta(false);B2.clearFit();
  var btn=$('[data-a="ok"]',v),lb=$('.b2-pickaddr b',v),ls=$('.b2-pickaddr .b2-pl span',v);
  function at(){ /* punto del lienzo bajo la punta del pin */
    var m=B2.map,el=m.getContainer(),W=el.clientWidth,H=el.clientHeight;
    var bottom=B2.isMobile()?B2.panel.offsetHeight:0;
    return {x:W/2,y:(H-bottom)/2+ (B2.isMobile()?20:0)};
  }
  function place(){
    var p=at();if(pin){pin.style.left=p.x+'px';pin.style.top=p.y+'px';pin.hidden=false;}
  }
  function onStart(){if(pin)pin.classList.add('is-up');btn.disabled=true;}
  function onEnd(){
    if(pin)pin.classList.remove('is-up');
    var p=at(),c=B2.map.unproject([p.x,p.y]),my=++seq;
    lb.textContent=t('locating');ls.textContent='\u00a0';
    reverseGeocode(c.lat,c.lng).then(function(r){
      if(my!==seq)return;
      cur={lat:c.lat,lng:c.lng,address:r?r.address:(c.lat.toFixed(5)+', '+c.lng.toFixed(5)),name:r?r.street:'',sub:r?r.area:'',state:r?r.state:null,kind:'address'};
      lb.textContent=cur.name||cur.address;ls.textContent=cur.sub||'\u00a0';btn.disabled=false;
    });
  }
  function done(){
    if(pin)pin.hidden=true;
    B2.mapReady.then(function(m){m.off('movestart',onStart);m.off('moveend',onEnd);});
  }
  B2.mapReady.then(function(m){
    var start=(isP?S.pickup:S.dropoff)||S.pickup||S.gps;
    requestAnimationFrame(function(){
      place();
      m.on('movestart',onStart);m.on('moveend',onEnd);
      if(start){var p=at(),el=m.getContainer();m.easeTo({center:[start.lng,start.lat],zoom:Math.max(m.getZoom(),16),offset:[0,p.y-el.clientHeight/2],duration:RM?0:600});}
      else onEnd();
    });
  });
  btn.addEventListener('click',function(){if(!cur)return;done();pickPlace(which,cur);});
}

/* El centro del aeropuerto de la tabla cae en las pistas: la ruta (y el
   precio, que el servidor calcula con estas mismas coordenadas) daba la vuelta
   al aeropuerto. Se usa la entrada que Mapbox marca para ese aeropuerto
   (routable point del POI), si está a menos de 8 km; si no, el centro. */
var _aptPts={};
function airportPoint(a){
  if(_aptPts[a.code])return _aptPts[a.code];
  var u=MBX+'/search/searchbox/v1/forward?q='+encodeURIComponent(a.name)+'&types=poi&poi_category=airport&limit=1&country=us&language='+(EN?'en':'es')+
    '&proximity='+a.lng+','+a.lat+'&access_token='+encodeURIComponent(CFG.mapbox);
  var pr=fetch(u).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
    var f=d&&d.features&&d.features[0];if(!f)return null;
    var pp=f.properties||{},rp=pp.coordinates&&pp.coordinates.routable_points&&pp.coordinates.routable_points[0];
    var c=rp?{lat:rp.latitude,lng:rp.longitude}:{lat:f.geometry.coordinates[1],lng:f.geometry.coordinates[0]};
    if(km(c,a)>8)return null;
    return {lat:c.lat,lng:c.lng,address:pp.full_address||''};
  }).catch(function(){return null;});
  _aptPts[a.code]=pr;pr.then(function(x){if(!x)delete _aptPts[a.code];});
  return pr;
}

/* la hora elegida es reloj de pared en la recogida: si la recogida cambia de
   zona, se conserva el reloj y se recalcula el instante (solo para mostrar) */
function rezoneWhen(){
  var w=S.whenWall;if(!w)return;
  S.when=B2.wallToUtc(w.y,w.m,w.d,w.h,w.mi,zone());
}

/* fija recogida o destino y sigue el flujo */
function pickPlace(which,p){
  abortAc();
  /* un reciente guardado, un lugar tocado en el mapa o lo que venga: con el
     nombre de un aeropuerto nuestro pero lejos de él, es el aeropuerto */
  if(!p.airportCode){
    var fk=aptNamed(p.name||String(p.address||'').split(',')[0]);
    if(fk&&isFinite(p.lat)&&km({lat:+p.lat,lng:+p.lng},fk)>8)
      p={lat:fk.lat,lng:fk.lng,name:fk.name,address:fk.name+', '+fk.cityState,sub:fk.cityState,state:(fk.cityState.split(', ')[1]||null),category:'airport',airportCode:fk.code};
  }
  if(p.airportCode&&!p._pt){
    var a0=airportByCode(p.airportCode);
    if(a0){airportPoint(a0).then(function(pt){if(pt){p.lat=pt.lat;p.lng=pt.lng;if(pt.address)p.address=pt.address;}p._pt=1;pickPlace(which,p);});return;}
  }
  var apt=null;
  if(p.airportCode)apt=airportByCode(p.airportCode);
  else if(p.category==='airport'||looksAirport(p))apt=airportNear(p.lat,p.lng,4);
  p.airport=apt?apt.code:null;
  /* un aeropuerto elegido en el buscador también va a su entrada (ver airportPoint) */
  if(apt&&p.rp&&km(p.rp,apt)<8){p.lat=p.rp.lat;p.lng=p.rp.lng;}
  if(which==='pickup'){
    if(p.state&&!stateOk(p.state)){renderBlocked(p.state);return;}
    S.pickup=p;
    if(S.airport&&S.airport.side==='from')S.airport=null;
    if(S.port&&S.port.side==='from')S.port=null;
  }else{
    S.dropoff=p;
    if(S.airport&&S.airport.side==='to')S.airport=null;
    if(S.port&&S.port.side==='to')S.port=null;
  }
  S.route=null;S.quote=null;
  rezoneWhen();
  addRecent(p);
  if(S.pickup)webIntent(S.pickup&&S.dropoff?'dropoff':'pickup');
  if(apt){if(TERM.p[apt.code])renderTerminal(which,apt.code);else renderAirline(which,apt);return;}
  p.port=portOf(p);
  if(p.port){renderTerminal(which,p.port);return;}
  if(S.pickup&&S.dropoff)toCars();
  else{if(which==='dropoff'&&!S.pickup)renderSearch('pickup');else renderHome();}
}
function useGps(){
  if(S.gps){S.pickup={lat:S.gps.lat,lng:S.gps.lng,address:S.gps.address||'',sub:S.gps.area||'',state:S.gps.state||null,current:true};S.route=null;S.quote=null;rezoneWhen();if(S.pickup.state&&!stateOk(S.pickup.state)){renderBlocked(S.pickup.state);return;}}
  if(S.pickup&&S.dropoff)toCars();else renderHome();
}
function renderBlocked(st){
  var h='<div class="b2-scroll">'+head(t('svcTitle'),true)+
    '<div class="b2-empty"><span class="b2-empty__ic">'+IC.pin+'</span><b>'+esc(t('svcTitle'))+(st?' ('+esc(st)+')':'')+'</b><p>'+esc(t('svcMsg',{states:SVC.join(', ')}))+'</p></div></div>'+
    '<div class="b2-foot"><button type="button" class="b2-btn" data-b2-back>'+esc(t('gotIt'))+'</button></div>';
  B2._setView(h,{back:function(){renderSearch('pickup');}});
}

/* ── paso 3: aerolínea ────────────────────────────────────────────── */
function renderAirline(which,apt){
  S.step=3;_render=null;
  var side=which==='pickup'?'from':'to',list=airlinesOf(apt);
  var cur=S.airport&&S.airport.code===apt.code&&S.airport.side===side?S.airport:null;
  var sel=cur?cur.airline:null,flight=cur?cur.flight:'';
  var h='<div class="b2-scroll">'+head(t('airlineQ'),true)+
    '<div class="b2-sub b2-sub--m">'+esc(side==='to'?t('airlineSubTo',{code:apt.code}):t('airlineSubFrom',{code:apt.code}))+'</div>'+
    '<div class="b2-airlines">'+list.map(function(a,i){
      var code=IATA[a.name.replace(/\s*\(.*\)\s*$/,'')];
      return '<button type="button" class="b2-li b2-al-row'+(a.name===sel?' is-on':'')+'" data-i="'+i+'"><span class="b2-al">'+(code?'<img src="'+CFG.stat+'/airlines/'+code+'.png" alt="" width="40" height="40" loading="lazy" decoding="async">':'')+'<span class="b2-al__fb">'+IC.plane+'</span></span><span><b>'+esc(a.name)+'</b><span>'+esc(a.terminal)+'</span></span><span class="b2-radio'+(a.name===sel?' on':'')+'"></span></button>';
    }).join('')+'</div>'+
    (side==='from'?'<label class="b2-field"><span>'+esc(t('flightLabel'))+'</span><input type="text" maxlength="10" autocomplete="off" placeholder="AA 1234" value="'+esc(flight||'')+'" data-flight></label>':'')+
  '</div><div class="b2-foot"><button type="button" class="b2-btn" data-a="ok"'+(sel?'':' disabled')+'>'+esc(t('continue'))+'</button><button type="button" class="b2-link" data-a="skip">'+esc(t('skipAirline'))+'</button></div>';
  var v=B2._setView(h,{full:true,back:function(){if(which==='dropoff')S.dropoff=null;else S.pickup=null;S.airport=null;renderSearch(which);}});
  /* logo que no carga = el avión de línea fina */
  $$('.b2-al img',v).forEach(function(im){im.addEventListener('error',function(){im.remove();});im.addEventListener('load',function(){im.parentNode.classList.add('has-img');});});
  var chosen=sel?list.filter(function(a){return a.name===sel;})[0]:null,btn=$('[data-a="ok"]',v);
  v.addEventListener('click',function(e){
    var r=e.target.closest('.b2-al-row');
    if(r){chosen=list[+r.getAttribute('data-i')];$$('.b2-al-row',v).forEach(function(x){var on=x===r;x.classList.toggle('is-on',on);x.querySelector('.b2-radio').classList.toggle('on',on);});btn.disabled=false;return;}
    var a=e.target.closest('[data-a]');if(!a)return;
    var fl=$('[data-flight]',v),fv=fl?fl.value.trim().toUpperCase():'';
    if(a.getAttribute('data-a')==='skip')chosen=null;
    else if(!chosen)return;
    S.airport={code:apt.code,name:apt.name,side:side,lat:apt.lat,lng:apt.lng,
      terminal:chosen?chosen.terminal:null,terminalShort:chosen?termShort(chosen.terminal):null,airline:chosen?chosen.name:null,flight:fv||''};
    S.quote=null;
    if(S.pickup&&S.dropoff)toCars();
    else renderSearch(side==='to'?'pickup':'dropoff');
  });
  if(S.pickup&&S.dropoff)getRoute().then(function(){if(S.step===3)showRoute();}).catch(function(){});
}

/* ── paso 3: la terminal en 3D, aeropuerto o puerto de cruceros (dueño
   2027-01-01). Los datos (terminal de cada aerolínea, nivel de Salidas y de
   Llegadas, calle de cada terminal) salen de terminals.js, generado. Elegir la
   terminal mueve la recogida o el destino a SU calle y a SU nivel: el precio y
   la ruta del conductor salen de ahí. Un puerto nunca lleva is_airport ni
   airport_code. ─────────────────────────────────────────────────────── */
var TERM=(window.B2_TERM||{p:{},s:{}});
function portOf(p){
  if(!p)return null;
  var ks=Object.keys(TERM.p).filter(function(k){return TERM.p[k].kind==='port';});
  for(var i=0;i<ks.length;i++){var b=TERM.p[ks[i]].box;if(p.lat>=b[0]&&p.lat<=b[1]&&p.lng>=b[2]&&p.lng<=b[3])return ks[i];}
  var n=(String(p.name||'')+' '+String(p.address||'')).toLowerCase();
  if(/port everglades/.test(n))return 'port_everglades';
  if(/portmiami|port (of )?miami\b|dodge island/.test(n))return 'portmiami';
  return null;
}
function portTitle(){var c=S.port;return c?c.name+(c.terminalShort?' · '+c.terminalShort:''):'';}
/* la calle de la terminal elegida; sin terminal, la entrada */
function terminalPoint(spec,tm,side){
  if(tm&&tm.dep)return side==='to'||spec.pickup==='dep'?tm.dep:(tm.arr||tm.dep);
  return spec.kind==='port'?spec.entrance:null;
}
function levelName(l){return l==='upper'?t('lvUpper'):l==='lower'?t('lvLower'):t('lvN',{n:l});}
function termOf(spec,id){return id==null?null:spec.terms.filter(function(x){return x.id===id;})[0]||null;}
function whereLine(spec,tm,side){
  var lv=(tm&&tm.lv)||spec.lv,k=side==='to'||spec.pickup==='dep'?'dep':'arr',a=side==='to'?'to':'from';
  if(!tm)return t(spec.kind==='port'?'wh_'+a+'_port':'wh_'+a+'_apt',{p:spec.city});
  if(spec.kind==='port')return t('wh_'+a+'_term',{t:tm.name});
  if(!lv)return t('wh_'+a+'_door');
  return t('wh_'+a+'_lv',{s:t(k==='dep'?'lvDep':'lvArr'),n:levelName(lv[k])});
}
function renderTerminal(which,code){
  S.step=3;_render=null;
  var spec=TERM.p[code],port=spec.kind==='port',p=S[which],side=which==='pickup'?'from':'to',apt=port?null:airportByCode(code);
  if(!p.ent)p.ent={lat:p.lat,lng:p.lng};
  var old=port?S.port:S.airport,cur=old&&(old.id||old.code)===code&&old.side===side?old:null;
  /* lista de aerolíneas (con todas sus terminales) o de navieras */
  var rows=[],by={};
  if(port){
    spec.lines.forEach(function(l){rows.push({n:l[0],img:CFG.stat+'/cruise_lines/'+l[1]+'.png',ts:l[2]});});
    if(spec.other.length)rows.push({n:t('otherLine'),other:1,ts:spec.other});
  }else spec.terms.forEach(function(tm){tm.air.forEach(function(a){
    if(by[a[0]]){by[a[0]].ts.push(tm.id);return;}
    rows.push(by[a[0]]={n:a[0],code:a[1],img:a[1]?CFG.stat+'/airlines/'+a[1]+'.png':'',ts:[tm.id]});
  });});
  var MAJ=['AA','DL','UA','WN','B6','AS','F9','G4','MX'];
  if(!port)rows.sort(function(a,b){var x=MAJ.indexOf(a.code),y=MAJ.indexOf(b.code);return (x<0?99:x)-(y<0?99:y)||a.n.localeCompare(b.n);});
  var pick=cur?cur.row||null:null,term=cur?cur.termId||null:null,ask=false,only=null,unsure=!!(cur&&cur.row&&!cur.termId);
  /* "Carnival Cruise Terminal D", "Terminal 3": ya dijo cuál */
  if(!cur){var m=/(?:terminal|concourse)\s+([A-Z]{1,2}|\d{1,2})\b/i.exec(String(p.name||''));
    if(m)spec.terms.forEach(function(x){if(x.chip.replace(/^T(?=\d)/,'').toUpperCase()===m[1].toUpperCase())term=x.id;});}
  var shapes=(spec.parts||[]).map(function(k){
    var m=TERM.s[k];if(!m)return null;
    m.terms.forEach(function(x){var tm=termOf(spec,x.id);x.chip=tm.chip==='Red'?t('sideRed'):tm.chip==='Blue'?t('sideBlue'):tm.chip;x.name=tm.name;});
    var lv=(termOf(spec,m.terms[0].id)||{}).lv||spec.lv;
    m.lv=lv?{dep:[t('lvDep').toUpperCase(),levelName(lv.dep)],arr:[t('lvArr').toUpperCase(),levelName(lv.arr)]}:null;
    return m;
  }).filter(Boolean),has3d=shapes.length>0&&!!window.Terminal3D;
  var h='<div class="b2-scroll b2-term">'+head(port?spec.city:code+(code==='PBI'?' · DJT':'')+' · '+spec.city,true)+
    (has3d?(shapes.length>1?'<div class="b2-tseg">'+shapes.map(function(m,i){return '<button type="button" data-part="'+i+'"'+(i?'':' class="on"')+'>'+esc(m.terms.length>1?t('termsN',{a:m.terms.map(function(x){return x.chip;}).join(t('andS'))}):termOf(spec,m.terms[0].id).name)+'</button>';}).join('')+'</div>':'')+'<div class="b2-3d" data-3d></div>':'')+
    '<div class="b2-where" data-where></div>'+
    (rows.length>7?'<label class="b2-tq">'+sv('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',18)+'<input type="search" autocomplete="off" spellcheck="false" placeholder="'+esc(t('airlineFind'))+'" aria-label="'+esc(t('airlineFind'))+'" data-q></label>':'')+
    '<div class="b2-airlines" data-list></div>'+
    (side==='from'&&!port?'<label class="b2-field"><span>'+esc(t('flightLabel'))+'</span><input type="text" maxlength="10" autocomplete="off" placeholder="AA 1234" value="'+esc(cur&&cur.flight||'')+'" data-flight></label>':'')+
  '</div><div class="b2-foot"><button type="button" class="b2-btn" data-a="ok" disabled>'+esc(t('continue'))+'</button><button type="button" class="b2-link" data-a="skip">'+esc(t(port?'skipCruise':'skipAirline'))+'</button></div>';
  var view3=null,v=B2._setView(h,{full:true,back:function(){if(view3)view3.destroy();S[which]=null;if(port)S.port=null;else S.airport=null;renderSearch(which);}});
  var box=$('[data-3d]',v),where=$('[data-where]',v),list=$('[data-list]',v),btn=$('[data-a="ok"]',v),q=$('[data-q]',v);
  function termText(r){
    if(port&&r.ts.length>1)return t('termsN',{a:r.ts.slice(0,-1).join(', ')+t('orS')+r.ts[r.ts.length-1]});
    return r.ts.map(function(id){return termOf(spec,id).name;}).join(t('orS'));
  }
  function paintList(){
    var f=q?q.value.trim().toLowerCase():'';
    var rs=rows.filter(function(r){return (!f||r.n.toLowerCase().indexOf(f)>=0||(r.code||'').toLowerCase()===f)&&(!only||f||r.ts.indexOf(only)>=0);});
    list.innerHTML=(only&&!f?'<div class="b2-only"><span>'+esc(t(port?'linesAt':'airlinesAt',{t:termOf(spec,only).name}))+'</span><button type="button" class="b2-link" data-all>'+esc(t('seeAll'))+'</button></div>':'')+
      rs.map(function(r){var on=pick===r.n;
        return '<button type="button" class="b2-li b2-al-row'+(on?' is-on':'')+'" data-n="'+esc(r.n)+'"><span class="b2-al">'+(r.img?'<img src="'+r.img+'" alt="" width="40" height="40" loading="lazy" decoding="async">':'')+'<span class="b2-al__fb">'+(port?IC.ship:IC.plane)+'</span></span><span><b>'+esc(r.n)+'</b><span>'+esc(termText(r))+'</span></span><span class="b2-radio'+(on?' on':'')+'"></span></button>';
      }).join('')+(rs.length?'':'<div class="b2-note">'+esc(t('airlineNone'))+'</div>');
    $$('.b2-al img',list).forEach(function(im){im.addEventListener('error',function(){im.remove();});im.addEventListener('load',function(){im.parentNode.classList.add('has-img');});if(im.complete&&im.naturalWidth)im.parentNode.classList.add('has-img');});
  }
  function paint(){
    var r=rows.filter(function(x){return x.n===pick;})[0]||null,tm=termOf(spec,term),h2;
    if(ask&&r){
      h2='<b>'+esc(t(r.other?'askOther':'askTerm',{a:r.n}))+'</b><div class="b2-tchips">'+r.ts.map(function(id){return '<button type="button" data-t="'+esc(id)+'"'+(id===term?' class="on"':'')+'>'+esc(termOf(spec,id).chip)+'</button>';}).join('')+(port?'<button type="button" class="wide'+(unsure?' on':'')+'" data-t="">'+esc(t('dontKnow'))+'</button>':'')+'</div>';
      if(tm||unsure)h2+='<span>'+esc(whereLine(spec,tm,side))+'</span>';
    }else if(tm||unsure)h2='<b>'+esc(whereLine(spec,tm,side))+'</b><span>'+esc([tm&&!port?tm.name:'',r&&!r.other?r.n:'',spec.outer&&side==='from'?t('outerLane'):''].filter(Boolean).join(' · ')||spec.city)+'</span>';
    else h2='<b>'+esc(t(port?'cruiseQ':'airlineQ'))+'</b><span>'+esc(t(has3d?(port?'pickLineSub':'pickAirlineSub'):'pickListSub'))+'</span>';
    where.innerHTML='<i>'+(port?IC.ship:IC.plane)+'</i><div>'+h2+'</div>';where.classList.toggle('on',!!(tm||unsure));
    btn.disabled=!(tm||unsure);
    if(view3&&tm&&shapes.some(function(m){return m.terms.some(function(x){return x.id===tm.id;});})){
      view3.select(tm.id,side==='to'||spec.pickup==='dep'?'dep':'arr');
      $$('[data-part]',v).forEach(function(b,i){b.classList.toggle('on',shapes[i]===view3.m);});
    }else if(view3)view3.clear();
  }
  function choose(r){
    pick=r.n;ask=r.ts.length>1;unsure=false;
    if(r.ts.length===1)term=r.ts[0];else if(r.ts.indexOf(term)<0)term=null;
    if(only&&r.ts.indexOf(only)<0)only=null;
    paint();
    $$('.b2-al-row',list).forEach(function(x){var on=x.getAttribute('data-n')===pick;x.classList.toggle('is-on',on);x.querySelector('.b2-radio').classList.toggle('on',on);});
    /* que se vea a dónde va: la terminal queda arriba */
    var sc=$('.b2-scroll',v);if(sc&&sc.scrollTop>60)sc.scrollTo({top:0,behavior:B2.reduceMotion?'auto':'smooth'});
  }
  function chooseTerm(id){
    term=id;unsure=false;
    var r=rows.filter(function(x){return x.n===pick;})[0];
    if(r&&r.ts.indexOf(id)<0){pick=null;ask=false;}
    if(!pick)only=id;
    if(q)q.value='';
    paint();paintList();
  }
  if(has3d)view3=new window.Terminal3D(box,{parts:shapes,level:side==='to'||spec.pickup==='dep'?'dep':'arr',onPick:chooseTerm,busy:function(){return B2.mapBusy();}});
  if(term&&!pick)only=term;
  if(pick){var r0=rows.filter(function(x){return x.n===pick;})[0];ask=!!r0&&r0.ts.length>1;}
  paint();paintList();
  if(q)q.addEventListener('input',paintList);
  v.addEventListener('click',function(e){
    var x=e.target.closest('.b2-al-row');
    if(x){choose(rows.filter(function(r){return r.n===x.getAttribute('data-n');})[0]);return;}
    if(e.target.closest('[data-all]')){only=null;paintList();return;}
    if((x=e.target.closest('[data-t]'))){var id=x.getAttribute('data-t');if(id)chooseTerm(id);else{term=null;unsure=true;paint();}return;}
    if((x=e.target.closest('[data-part]'))){term=null;pick=null;ask=false;only=null;view3.show(shapes[+x.getAttribute('data-part')]);paint();paintList();
      $$('[data-part]',v).forEach(function(b){b.classList.toggle('on',b===x);});return;}
    x=e.target.closest('[data-a]');if(!x)return;
    var skip=x.getAttribute('data-a')==='skip';
    if(!skip&&btn.disabled)return;
    var tm=skip?null:termOf(spec,term),r=skip?null:rows.filter(function(y){return y.n===pick;})[0]||null,fl=$('[data-flight]',v);
    var rec={side:side,termId:tm?tm.id:null,row:r?r.n:null,terminal:tm?tm.name:null,terminalShort:tm?(port?tm.name:termShort(tm.name)):null,airline:r&&!r.other?r.n:null};
    if(port){rec.id=code;rec.name=spec.city;rec.skip=skip;S.port=rec;}
    else{rec.code=code;rec.name=apt?apt.name:spec.city;rec.lat=apt?apt.lat:p.lat;rec.lng=apt?apt.lng:p.lng;rec.flight=fl?fl.value.trim().toUpperCase():'';rec.lab=!!(apt&&apt.lab);S.airport=rec;}
    setTerminalPoint(p,spec,tm,side);
    if(view3)view3.destroy();
    S.route=null;S.quote=null;
    if(S.pickup&&S.dropoff)toCars();
    else renderSearch(side==='to'?'pickup':'dropoff');
  });
  if(S.pickup&&S.dropoff)getRoute().then(function(){if(S.step===3)showRoute();}).catch(function(){});
}
function setTerminalPoint(p,spec,tm,side){
  var pt=terminalPoint(spec,tm,side),e=p.ent||{lat:p.lat,lng:p.lng};
  /* un puerto sin terminal elegida se queda donde lo puso la persona */
  if(pt&&(tm||spec.kind!=='port')){p.lat=pt[0];p.lng=pt[1];}
  else if(pt&&S.port&&S.port.airline){p.lat=pt[0];p.lng=pt[1];}
  else{p.lat=e.lat;p.lng=e.lng;}
}
/* cambiar recogida y destino: la terminal pasa de Salidas a Llegadas */
function swapTerminals(){
  [S.airport,S.port].forEach(function(c){
    if(!c)return;c.side=c.side==='to'?'from':'to';
    var spec=TERM.p[c.id||c.code],p=c.side==='to'?S.dropoff:S.pickup;
    if(spec&&p)setTerminalPoint(p,spec,termOf(spec,c.termId),c.side);
  });
}

/* ── paso 4: elegir carro ─────────────────────────────────────────── */
function toCars(){
  if(!S.pickup||!S.dropoff){renderHome();return;}
  if(S.pickup.state&&!stateOk(S.pickup.state)){renderBlocked(S.pickup.state);return;}
  checkInstant();
  preloadStripe();
  renderChoose();
}
function tierSub(k){var x=TIER[k];return t('sub_'+x.app)+' · '+t('seats',{n:x.seats});}
function priceBlock(k,big){
  var q=qFor(k);
  if(!q)return big?'<div class="b2-price"><b class="b2-sk b2-sk--p"></b></div>':'<div class="b2-p"><span class="b2-sk b2-sk--s"></span></div>';
  var free=qFree(q),pr=qPromo(q),cents=free?0:q.cents;
  var txt=free?t('free'):money(cents);
  if(!big)return '<div class="b2-p">'+esc(txt)+'</div>';
  return '<div class="b2-price">'+(pr&&pr.originalCents>cents?'<div><s>'+money(pr.originalCents)+'</s><span class="b2-off">'+esc(pr.kind==='free'?t('free'):pr.label)+'</span></div>':'')+'<b>'+esc(txt)+'</b></div>';
}
function selCents(){var q=qFor(S.tier);return q?(qFree(q)?0:q.cents):0;}
function payLine(){
  var p=S.pay;
  if(!p)return '<span class="b2-paic">'+IC.card+'</span><span class="b2-pay__t"><b>'+esc(t('choosePay'))+'</b></span>';
  return '<span class="b2-paic">'+payIcon(p)+'</span><span class="b2-pay__t"><b>'+esc(p.label)+'</b>'+(qPromo(qFor(S.tier))?'<span class="ok">✓ '+esc(t('promoApplied'))+'</span>':'')+'</span>';
}
function payIcon(p){
  if(p.type==='apple_pay')return '<span class="b2-brand b2-brand--dark">'+IC.apple+'</span>';
  if(p.type==='google_pay')return '<span class="b2-brand">'+IC.gpay+'</span>';
  if(p.type==='test')return '<span class="b2-brand b2-brand--dark">🧪</span>';
  var b=String(p.brand||'').toLowerCase();
  if(b==='visa')return '<span class="b2-brand"><b style="font:italic 800 11px Arial,sans-serif;color:#1434CB">VISA</b></span>';
  if(b==='mastercard')return '<span class="b2-brand"><svg width="24" height="15" viewBox="0 0 32 20"><circle cx="12" cy="10" r="7.5" fill="#EB001B"/><circle cx="20" cy="10" r="7.5" fill="#F79E1B"/><path d="M16 4.7a7.5 7.5 0 0 1 0 10.6 7.5 7.5 0 0 1 0-10.6z" fill="#FF5F00"/></svg></span>';
  if(b==='amex')return '<span class="b2-brand" style="background:#2E77BC"><b style="font:800 8px Arial,sans-serif;color:#fff">AMEX</b></span>';
  return '<span class="b2-brand b2-brand--dark">'+IC.card+'</span>';
}
/* ── nota para el conductor al reservar (dueño 2026-12-26) ──────────────
   La misma fila y la misma hoja chica que trip.js tiene DESPUÉS de reservar
   (sus clases b2t-*, de trip.css), pero antes: así el conductor la tiene
   desde que la reserva existe. 60 letras, una sola línea (el servidor rechaza
   una más larga: RIDER_NOTE_MAX). Se queda al ir y volver de un paso y al pasar por
   iniciar sesión; se borra al reservar y al empezar de nuevo. */
var NOTE_MAX=60;
function cleanNote(v){return String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,NOTE_MAX);}
function noteRow(){
  var n=cleanNote(S.riderNote);
  return '<button type="button" class="b2-pay b2-rn" data-a="note" aria-label="'+esc(t('rnote')+(n?': '+n:' '+t('rnoteOpt')))+'"><span class="b2-paic">'+IC.note+'</span>'+
    '<span class="b2-pay__t">'+(n?'<b>'+esc(n)+'</b>':'<b>'+esc(t('rnote'))+' <i>'+esc(t('rnoteOpt'))+'</i></b>')+'</span>'+
    '<span class="b2-rn__e">'+esc(t(n?'rnoteEdit':'rnoteAdd'))+'</span></button>';
}
function renderNote(next){
  var from=S.step;
  S.step=6;_render=null;
  var done=function(){S.step=from;next();};
  var node=document.createElement('div');
  node.className='b2t'+(B2.isMobile()?' b2t--m':'')+' b2t-sub-note';
  node.innerHTML='<div class="b2t-scroll b2t-in"><div class="b2t-head"><button type="button" class="b2t-back" data-k="nbk" aria-label="'+esc(t('back'))+'">'+IC.back+'</button><span>'+esc(t('rnote'))+'</span></div>'+
    '<div class="b2t-sub b2t-mt10">'+esc(t('rnoteSub'))+'</div>'+
    '<textarea class="b2t-input b2t-ta b2t-mt14" data-k="nin" maxlength="'+NOTE_MAX+'" rows="2" autocomplete="off" enterkeyhint="done" placeholder="'+esc(t('rnoteHint'))+'"></textarea>'+
    '<div class="b2t-cnt" data-k="ncnt"></div></div>'+
    '<div class="b2t-foot"><button type="button" class="b2t-btn" data-k="nok">'+esc(t('rnoteSave'))+'</button></div>';
  /* back:null — la hoja trae su propia flecha (como la de trip.js) */
  B2._setView(node,{back:null});
  var inp=$('[data-k="nin"]',node),cnt=$('[data-k="ncnt"]',node);
  inp.value=cleanNote(S.riderNote);
  var upd=function(){
    /* una sola línea y 60 letras: Enter, o un texto pegado con saltos o más largo, no pasan */
    if(/[\r\n]/.test(inp.value)||inp.value.length>NOTE_MAX){var at=inp.selectionStart;inp.value=inp.value.replace(/[\r\n]+/g,' ').slice(0,NOTE_MAX);try{inp.setSelectionRange(at,at);}catch(_){}}
    cnt.textContent=inp.value.length+'/'+NOTE_MAX;
  };
  var save=function(){S.riderNote=cleanNote(inp.value);done();};
  inp.addEventListener('input',upd);upd();
  inp.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save();}});
  $('[data-k="nok"]',node).addEventListener('click',save);
  $('[data-k="nbk"]',node).addEventListener('click',done);
  if(!B2.isMobile())setTimeout(function(){try{inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);}catch(_){}},150);
}
function ctaLabel(){
  var c=selCents(),q=qFor(S.tier);
  if(!q)return t('loading');
  if(S.resOnly!==false&&!S.when)return t('pickTimeCta');
  return t('reserveCta',{p:qFree(q)?t('free'):money(c)});
}
function renderChoose(o){
  o=o||{};
  S.step=4;_render=function(){renderChoose({instant:true});};
  if(isDriver()){renderDriverBlock();return;}
  if(!isMember()){renderAuthGate();return;}
  /* la verificación se pide al tocar Reservar (reserve); aquí solo se pregunta por adelantado */
  vfPrefetch();
  var pk=place2(S.pickup),dr=place2(S.dropoff);
  /* una categoría que la cotización ya no trae vuelve a Standard */
  if(TIER[S.tier]&&TIER[S.tier].quoted&&S.quote&&S.quote.key===quoteKey()&&!qFor(S.tier))S.tier='STANDARD';
  var others=shownTiers().filter(function(x){return x.key!==S.tier;}),sel=TIER[S.tier];
  var note=S.route?(S.when?t('arriveNote',{t:B2.fmtTime(arriveMs(),zl().lat,zl().lng)})+' · ':'')+dur(S.route.seconds)+' · '+miles(S.route.meters):'';
  var mob=B2.isMobile();
  var h='<div class="b2-scroll">'+
    (mob?'':'<h1>'+esc(t('bookTitle'))+'</h1><div class="b2-sub">'+esc(t('bookSub'))+'</div>')+
    (mob?'<button type="button" class="b2-rt" data-a="edit"><span class="b2-ring"><i></i></span><b>'+esc(shortName(S.pickup)||pk[0])+'</b><span class="b2-ar">→</span><span class="b2-ring w"></span><b>'+esc(shortName(S.dropoff)||dr[0])+'</b></button>'
        :'<div class="b2-card b2-route b2-route--c"><button type="button" class="b2-rrow" data-a="editP"><span class="b2-ring"><i></i></span><span class="b2-pl"><b>'+esc(pk[0])+'</b><span>'+esc(pk[1])+'</span></span></button><span class="b2-conn b2-conn--r"></span><button type="button" class="b2-rrow" data-a="editD"><span class="b2-ring w"></span><span class="b2-pl"><b>'+esc(dr[0])+'</b><span>'+esc(dr[1])+'</span></span></button><button type="button" class="b2-swap" data-a="swap" aria-label="'+esc(t('swap'))+'">'+IC.swap+'</button></div>')+
    '<div class="b2-chips"><button type="button" class="b2-chip" data-a="when">'+IC.cal+'<span>'+esc(S.when?whenLabel(S.when):t('schedule'))+'</span>'+IC.down+'</button></div>'+
    (note&&!mob?'<div class="b2-note">'+esc(note)+'</div>':'')+
    (S.resOnly!==false&&!S.when?'<div class="b2-note b2-note--gold">'+esc(t('resOnlyNote'))+'</div>':'')+
    (mob?'':'<div class="b2-sec">'+esc(t('chooseCar'))+'</div>')+
    (S.quoteErr&&!S.quote?'<div class="b2-card b2-qerr"><b>'+esc(t('quoteErr'))+'</b><button type="button" class="b2-link" data-a="retry">'+esc(t('retry'))+'</button></div>':'')+
    '<div class="b2-big'+(sel.vip?' is-vip':'')+'" data-tier="'+sel.key+'">'+
      '<div class="b2-big__top"><div><div class="b2-k">'+esc(sel.vip?t('exclusive'):t('selected'))+'</div><h3>'+tierNameHtml(sel.key)+'</h3>'+
      '<div class="b2-s">'+esc(t('seats',{n:sel.seats})+(S.when&&S.route?' · '+t('arrives',{t:B2.fmtTime(arriveMs(),zl().lat,zl().lng)}):' · '+t('sub_'+sel.app)))+'</div></div>'+priceBlock(sel.key,true)+'</div>'+
      '<img src="'+tierImg(sel.key)+'" alt="" width="640" height="240" decoding="async">'+
      '<div class="b2-tags"><span class="b2-tag">'+esc(t('freeWaitTag',{n:sel.wait}))+'</span><button type="button" class="b2-tag b2-tag--link" data-a="details">'+esc(t('seeDetails'))+'</button></div>'+
    '</div>'+
    others.map(function(x){
      return '<button type="button" class="b2-row" data-tier="'+x.key+'"><img src="'+tierImg(x.key)+'" alt="" width="640" height="240" loading="lazy" decoding="async"><span class="b2-row__t"><b>'+tierNameHtml(x.key)+(x.vip?'<span class="b2-ex">'+esc(t('exclusive'))+'</span>':'')+'</b><span>'+esc(tierSub(x.key))+'</span></span>'+priceBlock(x.key,false)+'</button>';
    }).join('')+
  '</div>'+
  '<div class="b2-foot">'+
    '<button type="button" class="b2-pay" data-a="pay">'+payLine()+'<span class="b2-chev">'+IC.chev+'</span></button>'+
    noteRow()+
    '<button type="button" class="b2-btn" data-a="go"'+(qFor(S.tier)?'':' disabled')+'>'+esc(ctaLabel())+'</button>'+
  '</div>';
  var v=B2._setView(h,{instant:o.instant,half:true,back:function(){renderHome();}});
  v.addEventListener('click',function(e){
    var row=e.target.closest('.b2-row');
    if(row){
      var k=row.getAttribute('data-tier');
      if(!S.seen[k])openConoce(k,row);
      else{S.tier=k;renderChoose({instant:true});}
      return;
    }
    var a=e.target.closest('[data-a]');if(!a)return;
    switch(a.getAttribute('data-a')){
      case 'details':openConoce(S.tier,$('.b2-big',v));break;
      case 'when':renderWhen(function(){renderChoose();});break;
      case 'pay':renderPay();break;
      case 'note':renderNote(function(){renderChoose();});break;
      case 'go':reserve();break;
      case 'edit':case 'editD':renderSearch('dropoff');break;
      case 'editP':renderSearch('pickup');break;
      case 'swap':var x=S.pickup;S.pickup=S.dropoff;S.dropoff=x;swapTerminals();S.route=null;S.quote=null;rezoneWhen();if(S.pickup&&S.pickup.state&&!stateOk(S.pickup.state)){renderBlocked(S.pickup.state);return;}renderChoose({instant:true});break;
      case 'retry':S.quoteErr=false;renderChoose({instant:true});break;
    }
  });
  /* ruta y cotización (cada una UNA vez por cambio de ruta) */
  var hadRoute=!!S.route;
  getRoute().then(function(r){
    if(S.step!==4)return;
    if(!hadRoute){showRoute({animate:true});renderChoose({instant:true});return;}
    if(!o.instant)showRoute({animate:false});
    if(!S.quote&&!S.quoting&&!S.quoteErr)fetchQuote().then(function(){if(S.step===4)renderChoose({instant:true});}).catch(function(){if(S.step===4)renderChoose({instant:true});});
  }).catch(function(){B2.toast(t('routeErr'),'err');});
}
function renderAuthGate(){
  saveFlow();
  var ret=location.pathname+location.search;
  var h='<div class="b2-scroll">'+head(t('signInTitle'),true)+
    '<div class="b2-empty"><span class="b2-empty__ic b2-empty__ic--bare">'+IC.user+'</span><b>'+esc(t('authTitle'))+'</b><p>'+esc(t('authSub'))+'</p></div></div>'+
    '<div class="b2-foot"><a class="b2-btn" href="'+esc(href('auth')+'?return='+encodeURIComponent(ret))+'">'+esc(t('continue'))+'</a></div>';
  B2._setView(h,{back:function(){renderHome();}});
  /* la ruta se ve igual: solo los precios piden cuenta (como book.html) */
  var hadR=!!S.route;
  getRoute().then(function(){if(S.step===4)showRoute({animate:!hadR});}).catch(function(){});
}
/* ═══ verificación de identidad (dueño 2026-12-22: "pida verificación en la
   web también como en la app"; rediseño 2026-12-27 "de forma modernizada") ══
   Se pide al tocar Reservar y solo si el SERVIDOR dice que hace falta
   (GET /auth/web/verification: los 3 primeros viajes no la piden). Pasos:
   aviso → identificación (licencia = frente y dorso; ID estatal o pasaporte =
   una foto) → selfie → revisar y enviar → "lo estamos revisando" →
   verificada → vuelve a elegir carro con todo igual (mismo carro, Reservar
   listo). Las fotos van a POST /auth/web/verification con los mismos campos
   de siempre y /bookings/web/create rechaza a quien no esté verificado, así
   que este paso no se puede saltar. La web no lee el texto de la
   identificación: la revisa el equipo en el panel.
   Teléfono: hoja que solo se abre o se cierra; un paso que no cabe va a
   pantalla completa (nunca desplazamiento por dentro). Computadora: el panel
   de la izquierda, como los demás pasos. */
var VF={known:false,need:false,status:'none',reason:'',left:null,doc:'license',shots:{},seq:['license_front','license_back','selfie_photo'],i:0,view:'',after:null,timer:0,sending:false,ret:false,prog:null,full:false,pre:null};
IC.redo=sv('<path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.3"/><path d="M4.2 4.4v3.9h3.9"/>',16);
IC.glare=sv('<circle cx="12" cy="12" r="3.4"/><path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M18.1 5.9l-1.4 1.4M7.3 16.7l-1.4 1.4"/><path d="M4 20L20 4"/>',20);
IC.corners=sv('<path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9M15 4h3.4A1.6 1.6 0 0 1 20 5.6V9M20 15v3.4a1.6 1.6 0 0 1-1.6 1.6H15M9 20H5.6A1.6 1.6 0 0 1 4 18.4V15"/>',20);
IC.read=sv('<path d="M4 6.5h16M4 11h10M4 15.5h6"/><circle cx="16.6" cy="15.6" r="3.2"/><path d="M18.9 17.9l2.1 2.1"/>',20);
IC.sun=sv('<circle cx="12" cy="12" r="3.8"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5"/>',20);
IC.nohat=sv('<path d="M3.5 16h17M6.5 16c0-5 2.5-8.5 5.5-8.5s5.5 3.5 5.5 8.5"/><path d="M4 21L20 3.5"/>',20);
IC.facef=sv('<path d="M8 3.8H6A2.2 2.2 0 0 0 3.8 6v2M16 3.8h2A2.2 2.2 0 0 1 20.2 6v2M20.2 16v2a2.2 2.2 0 0 1-2.2 2.2h-2M8 20.2H6A2.2 2.2 0 0 1 3.8 18v-2"/><path d="M9.6 9.8v.6M14.4 9.8v.6M9.4 14.6c.7.9 1.6 1.4 2.6 1.4s1.9-.5 2.6-1.4"/>',20);
IC.alert=sv('<path d="M12 3.6L21.4 20H2.6L12 3.6z"/><path d="M12 9.8v4.4M12 17.1v.2"/>',18);
IC.tick=sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>',12);
/* dibujos de línea (nunca un documento ni una cara de verdad) */
var VFART={
  front:'<svg viewBox="0 0 240 150" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="228" height="138" rx="16" stroke="#E8C547" stroke-opacity=".55" stroke-width="2.4"/><rect x="24" y="34" width="58" height="72" rx="8" stroke="#E8C547" stroke-opacity=".7" stroke-width="2.2"/><circle cx="53" cy="62" r="11" stroke="#E8C547" stroke-opacity=".7" stroke-width="2.2"/><path d="M36 98c3-9 9.5-13 17-13s14 4 17 13" stroke="#E8C547" stroke-opacity=".7" stroke-width="2.2"/><path d="M100 42h96M100 62h76M100 82h56" stroke="#fff" stroke-opacity=".28" stroke-width="7"/><path d="M24 124h88" stroke="#fff" stroke-opacity=".18" stroke-width="6"/><path d="M6 22h228" stroke="#E8C547" stroke-opacity=".25" stroke-width="2"/></svg>',
  back:'<svg viewBox="0 0 240 150" fill="none" stroke-linecap="round"><rect x="6" y="6" width="228" height="138" rx="16" stroke="#E8C547" stroke-opacity=".55" stroke-width="2.4"/><path d="M28 34v48M36 34v48M41 34v48M50 34v48M56 34v48M63 34v48M70 34v48M78 34v48M83 34v48M92 34v48M99 34v48M105 34v48M113 34v48M118 34v48M127 34v48M134 34v48M140 34v48M149 34v48M155 34v48M162 34v48M170 34v48M176 34v48M184 34v48M190 34v48M199 34v48M206 34v48M212 34v48" stroke="#fff" stroke-opacity=".32" stroke-width="3"/><path d="M28 104h150M28 122h104" stroke="#fff" stroke-opacity=".2" stroke-width="7"/></svg>',
  pass:'<svg viewBox="0 0 240 150" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="228" height="138" rx="12" stroke="#E8C547" stroke-opacity=".55" stroke-width="2.4"/><rect x="22" y="26" width="54" height="66" rx="6" stroke="#E8C547" stroke-opacity=".7" stroke-width="2.2"/><circle cx="49" cy="52" r="10" stroke="#E8C547" stroke-opacity=".7" stroke-width="2.2"/><path d="M33 86c2.6-8 8.6-12 16-12s13.4 4 16 12" stroke="#E8C547" stroke-opacity=".7" stroke-width="2.2"/><path d="M92 32h104M92 50h84M92 68h66" stroke="#fff" stroke-opacity=".26" stroke-width="6"/><path d="M22 112h196M22 128h196" stroke="#fff" stroke-opacity=".2" stroke-width="5" stroke-dasharray="7 5"/></svg>',
  face:'<svg class="b2v-person" viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="b2vhalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3B5191"/><stop offset=".75" stop-color="#2C3D72"/><stop offset="1" stop-color="#2C3D72" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="86" r="74" fill="url(#b2vhalo)"/><path d="M81 130h38v30H81z" fill="#F9C29C"/><path d="M81 136c12 10 26 10 38 0v-6H81z" fill="#F2A47C"/><path d="M22 200c5-29 30-46 59-48 5 7 12 10 19 10s14-3 19-10c29 2 54 19 59 48z" fill="#A9A6EE"/><ellipse cx="56" cy="98" rx="8" ry="11.5" fill="#F9C29C"/><ellipse cx="58" cy="99" rx="4" ry="6.5" fill="#F2A47C"/><ellipse cx="144" cy="98" rx="8" ry="11.5" fill="#F9C29C"/><ellipse cx="142" cy="99" rx="4" ry="6.5" fill="#F2A47C"/><path d="M100 44c25 0 42 17 42 46 0 26-15 50-42 50S58 116 58 90c0-29 17-46 42-46z" fill="#F9C29C"/><path d="M59 90c-6-22-4-42 8-53 9-9 22-13 36-13 15 0 28 4 38 12 4 3 9 6 13 8-3 2-7 3-11 2 4 11 4 28-2 44-2-9-3-17-7-23-14-1-29-6-40-13-8 3-15 5-21 3-9 7-13 19-14 33z" fill="#17305A"/><path d="M72 79c5-5 13-6 19-3M109 76c6-3 14-2 19 3" fill="none" stroke="#17305A" stroke-width="3.8" stroke-linecap="round"/><g class="b2v-eyes"><circle cx="82" cy="92" r="4.8" fill="#17305A"/><circle cx="118" cy="92" r="4.8" fill="#17305A"/><circle cx="83.6" cy="90.4" r="1.3" fill="#fff" opacity=".85"/><circle cx="119.6" cy="90.4" r="1.3" fill="#fff" opacity=".85"/></g><path d="M95.5 106.5c2.5-2.4 6.5-2.4 9 0-1.2 3.4-7.8 3.4-9 0z" fill="#EE9A70"/><path d="M89 117c6 5 16 5 22 0" fill="none" stroke="#17305A" stroke-width="3.4" stroke-linecap="round"/></svg>',
  hero:'<svg class="b2v-art-hero" viewBox="0 0 184 112" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="b2v-hc"><rect x="6" y="24" width="112" height="72" rx="12" fill="#131b33" stroke="#E8C547" stroke-width="2"/><rect x="18" y="38" width="30" height="36" rx="5" stroke="#E8C547" stroke-opacity=".75" stroke-width="1.8"/><circle cx="33" cy="51" r="6" stroke="#E8C547" stroke-opacity=".75" stroke-width="1.8"/><path d="M24 70c1.6-4.6 4.8-7 9-7s7.4 2.4 9 7" stroke="#E8C547" stroke-opacity=".75" stroke-width="1.8"/><path d="M58 44h46M58 56h36M58 68h24" stroke="#fff" stroke-opacity=".32" stroke-width="4"/><path d="M6 34h112" stroke="#E8C547" stroke-opacity=".22" stroke-width="1.6"/></g><g class="b2v-hp"><rect x="122" y="6" width="56" height="100" rx="13" fill="#0d1322" stroke="#fff" stroke-opacity=".75" stroke-width="2"/><path d="M143 13h14" stroke="#fff" stroke-opacity=".5" stroke-width="2.4"/><ellipse cx="150" cy="50" rx="15" ry="19" stroke="#E8C547" stroke-width="2" stroke-dasharray="3.5 4"/><circle cx="150" cy="47" r="5.5" stroke="#fff" stroke-opacity=".6" stroke-width="1.8"/><path d="M141 62c1.8-3.6 5-5.4 9-5.4s7.2 1.8 9 5.4" stroke="#fff" stroke-opacity=".6" stroke-width="1.8"/><path d="M140 90h20" stroke="#E8C547" stroke-width="3"/></g><g class="b2v-hk"><path d="M100 98l7 7 13-14" stroke="#5FD38A" stroke-width="3.2"/></g></svg>',
  scan:'<svg class="b2v-art-state" viewBox="0 0 160 104" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><clipPath id="b2vclip"><rect x="8" y="10" width="144" height="88" rx="14"/></clipPath><linearGradient id="b2vband" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8C547" stop-opacity="0"/><stop offset=".85" stop-color="#E8C547" stop-opacity=".22"/><stop offset="1" stop-color="#F5D96B" stop-opacity=".9"/></linearGradient></defs><rect x="8" y="10" width="144" height="88" rx="14" fill="#131b33" stroke="#E8C547" stroke-width="2"/><rect x="22" y="28" width="36" height="44" rx="6" stroke="#E8C547" stroke-opacity=".75" stroke-width="1.8"/><circle cx="40" cy="44" r="7" stroke="#E8C547" stroke-opacity=".75" stroke-width="1.8"/><path d="M29 66c2-5 6-7.6 11-7.6s9 2.6 11 7.6" stroke="#E8C547" stroke-opacity=".75" stroke-width="1.8"/><path d="M72 36h60M72 50h46M72 64h30M22 84h70" stroke="#fff" stroke-opacity=".28" stroke-width="5"/><g clip-path="url(#b2vclip)"><rect class="b2v-sweep" x="8" y="-14" width="144" height="26" fill="url(#b2vband)"/></g></svg>',
  ok:'<svg class="b2v-art-state b2v-art-ok" viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M60 10l38 14v28c0 25-16 44-38 54-22-10-38-29-38-54V24L60 10z" fill="rgba(232,197,71,.08)" stroke="#E8C547" stroke-width="3"/><path class="b2v-okc" d="M42 60l12 12 25-26" stroke="#5FD38A" stroke-width="5"/></svg>',
  err:'<svg class="b2v-art-state b2v-art-err" viewBox="0 0 120 110" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M60 10l52 90H8L60 10z" fill="rgba(232,133,71,.08)" stroke="#E88547" stroke-width="3"/><path d="M60 44v26M60 84v1" stroke="#E88547" stroke-width="5"/></svg>'
};
function vfSeq(doc){return doc==='license'?['license_front','license_back','selfie_photo']:['id_photo','selfie_photo'];}
function vfReset(){vhStop();VH={};VF.fromPhone=false;VF.doc='license';VF.shots={};VF.seq=vfSeq('license');VF.i=0;VF.view='';VF.sending=false;VF.ret=false;VF.prog=null;clearTimeout(VF.timer);VF.timer=0;}
function vfTake(d){
  VF.known=true;VF.at=Date.now();VF.need=!!(d&&d.needs_verification);
  VF.status=String((d&&d.verification_status)||'none').toLowerCase();VF.reason=(d&&d.verification_reason)||'';
  VF.left=d&&typeof d.free_rides_left==='number'?d.free_rides_left:null;
}
/* elegir carro pregunta por adelantado, sin quedarse con la pantalla: al tocar
   Reservar el aviso sale al instante */
/* el estado de la cuenta vale 20 s: al tocar Reservar se pregunta otra vez, así un
   aprobado o rechazado del panel se ve sin recargar la página (dueño 2026-12-27) */
function vfFresh(){return VF.known&&Date.now()-(VF.at||0)<20000;}
function vfPrefetch(){
  if(vfFresh()||VF.pre)return;
  VF.pre=B2.railway('/auth/web/verification').then(function(d){vfTake(d);},function(){}).then(function(){VF.pre=null;});
}
/* true = la verificación se queda con la pantalla; `again` vuelve al paso que la pidió */
function vfGate(again){
  if(vfFresh()&&!VF.need)return false;
  VF.after=again;
  /* la ruta se sigue viendo en el mapa detrás de la hoja */
  var hadR=!!S.route;
  getRoute().then(function(){if(S.step===4&&VF.view)showRoute({animate:!hadR});}).catch(function(){});
  if(vfFresh()){vfRoute();return true;}
  vfBusy(t('vfChecking'));
  B2.railway('/auth/web/verification').then(function(d){
    vfTake(d);
    if(VF.need)vfRoute();else{VF.view='';again();}
  }).catch(function(e){
    /* sin respuesta no se bloquea a ciegas: sigue, y el servidor es quien rechaza la reserva */
    if(e&&(e.status===401||e.status===403)){VF.view='';renderAuthGate();return;}
    VF.known=true;VF.need=false;VF.view='';again();
  });
  return true;
}
function vfRoute(){if(VF.status==='pending')vfPending();else if(VF.status==='rejected')vfRejected();else vfIntro();}
/* salir = volver adonde estaba (elegir carro, con todo igual) */
function vfLeave(){if(VF.sending)return;vhStop();var a=VF.after;vfReset();if(a)a();else renderHome();}
function vfTouch(){return B2.isMobile()||!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);}
/* ¿cabe el paso en la hoja del teléfono? Se arma oculto con las mismas reglas
   de la hoja y se mide; si no cabe va a pantalla completa */
function vfTooTall(h){
  var p=document.getElementById('b2-panel');if(!p||!p.parentNode)return false;
  var c=document.createElement('aside');c.className='b2-panel';c.setAttribute('aria-hidden','true');
  c.style.visibility='hidden';c.style.pointerEvents='none';
  c.innerHTML='<div class="b2-view">'+h+'</div>';
  p.parentNode.appendChild(c);
  /* tampoco una hoja que deje una tira de mapa de menos de 170 px: ahí también va completa */
  var s=c.querySelector('.b2-scroll'),tall=(!!s&&s.scrollHeight>s.clientHeight+1)||c.offsetHeight>p.parentNode.clientHeight-170;
  c.parentNode.removeChild(c);
  return tall;
}
function vfView(name,title,body,foot,o){
  o=o||{};VF.view=name;
  var h='<div class="b2-scroll b2v b2v--'+name+'">'+head(title,true)+(o.prog?vfProg(o.prog):'')+body+'</div>'+(foot?'<div class="b2-foot b2v-foot">'+foot+'</div>':'');
  var full=o.inPlace?VF.full:(B2.isMobile()&&(o.full||vfTooTall(h)));
  VF.full=full;
  var v=B2._setView(h,{full:full,back:o.back||vfLeave,instant:!!o.inPlace});
  if(o.prog)vfProgRun(v);
  /* lectores de pantalla: la pantalla nueva se anuncia por su título */
  if(o.focus!==false){
    var f=(o.focus&&$(o.focus,v))||$('[data-vf-focus]',v)||$('.b2-head2 b',v);
    if(f){if(!/^(BUTTON|A|INPUT|LABEL)$/.test(f.tagName))f.setAttribute('tabindex','-1');try{f.focus({preventScroll:true});}catch(_){}}
  }
  return v;
}
/* progreso Identificación → Selfie → Listo: f = cuánto lleva cada tramo, on = el tramo actual (3 = todo listo) */
function vfProg(p){
  var L=['vfProgId','vfProgSelfie','vfProgDone'],from=VF.prog||[0,0,0],h='<div class="b2v-prog"><div class="b2v-bars" aria-hidden="true">';
  for(var i=0;i<3;i++)h+='<span'+(i===p.on?' class="is-on"':'')+'><b style="transform:scaleX('+from[i]+')" data-to="'+p.f[i]+'"></b></span>';
  h+='</div><ol class="b2v-lbls" aria-label="'+esc(t('vfProg'))+'">';
  for(var j=0;j<3;j++){
    var st=(j<p.on||p.on===3)?'is-done':j===p.on?'is-on':'';
    h+='<li'+(st?' class="'+st+'"':'')+(j===p.on?' aria-current="step"':'')+'>'+(st==='is-done'?IC.tick:'')+'<span>'+esc(t(L[j]))+'</span></li>';
  }
  VF.prog=p.f.slice();
  return h+'</ol></div>';
}
function vfProgRun(v){
  var bs=v.querySelectorAll('.b2v-bars b[data-to]');
  requestAnimationFrame(function(){requestAnimationFrame(function(){for(var i=0;i<bs.length;i++)bs[i].style.transform='scaleX('+bs[i].getAttribute('data-to')+')';});});
}
function vfBusy(title){
  vfView('busy',t('vfHead'),'<div class="b2v-state b2v-state--busy"><span class="b2v-spin" aria-hidden="true"></span><p class="b2v-p" role="status">'+esc(title)+'</p></div>','',{focus:false});
}
function vfIntro(){
  vfReset();
  function tile(n,ic,a,b){return '<div class="b2v-tile"><em>'+n+'</em>'+ic+'<b>'+esc(t(a))+'</b><span>'+esc(t(b))+'</span></div>';}
  var body='<div class="b2v-hero">'+VFART.hero+'<p class="b2v-eye">'+esc(VF.left===0?t('vfEyeFree'):t('vfEye'))+'</p>'+
    '<h2 class="b2v-title" data-vf-focus>'+esc(t('vfTitle'))+'</h2><p class="b2v-lead">'+esc(t('vfLead'))+'</p><span class="b2v-mins">'+IC.clock+esc(t('vfMins'))+'</span></div>'+
    '<div class="b2v-two">'+tile('01',IC.idc,'vfStep1','vfStep1Sub')+tile('02',IC.face,'vfStep2','vfStep2Sub')+'</div>'+
    '<div class="b2v-docs"><span>'+esc(t('vfAccept'))+'</span><ul><li>'+esc(t('vfLicense'))+'</li><li>'+esc(t('vfStateId'))+'</li><li>'+esc(t('vfPassport'))+'</li></ul></div>'+
    '<p class="b2v-priv">'+IC.lock+'<span>'+esc(t('vfPrivacy'))+'</span></p>';
  var v=vfView('intro',t('vfHead'),body,'<button type="button" class="b2-btn" data-a="go">'+esc(t('vfStart'))+'</button>');
  $('[data-a="go"]',v).addEventListener('click',function(){if(vfTouch())vfShot();else vfHand();});
}
function vfAlt(f){return t(f==='selfie_photo'?'vfAltSelfie':f==='license_back'?'vfAltBack':VF.doc==='passport'?'vfAltPass':'vfAltFront');}
function vfPickLabel(face,kind){
  var touch=vfTouch(),cap=kind==='cam'?' capture="'+(face?'user':'environment')+'"':'';
  var cls=kind==='cam'?'b2-btn b2v-pick':kind==='up'?(touch?'b2v-ghost':'b2-btn')+' b2v-pick':'b2v-redo b2v-pick';
  var ic=kind==='redo'?IC.redo:kind==='cam'?IC.cam:IC.up;
  var txt=kind==='redo'?t('vfRetake'):kind==='cam'?t(face?'vfTakeSelfie':'vfTakePhoto'):t(touch?'vfUploadFile':'vfUploadPhoto');
  return '<label class="'+cls+'">'+ic+'<span>'+esc(txt)+'</span><input type="file" accept="image/*"'+cap+' data-pick></label>';
}
function vfFrame(field){
  var face=field==='selfie_photo',pass=VF.doc==='passport',shot=VF.shots[field];
  var art=face?VFART.face:field==='license_back'?VFART.back:pass?VFART.pass:VFART.front;
  var hint=t(face?'vfHintFace':field==='license_back'?'vfHintBack':pass?'vfHintPass':'vfHintFront');
  var side=face?'':VF.doc==='license'?t(field==='license_back'?'vfBack':'vfFront')+' · '+(field==='license_back'?'2':'1')+'/2':t(pass?'vfPhotoPage':'vfFront');
  var h='<div class="b2v-frame b2v-frame--'+(face?'face':'card')+(shot?' has-photo':'')+'">';
  if(shot)h+='<img class="b2v-img" src="'+shot.url+'" alt="'+esc(vfAlt(field))+'">';
  else if(!face)h+='<span class="b2v-art" aria-hidden="true">'+art+'</span>'+(RM?'':'<span class="b2v-scan" aria-hidden="true"></span>');
  /* selfie (dueño 2026-12-27, "moderniza eso"): óvalo fino, una luz dorada que gira alrededor y esquinas de cámara */
  /* selfie sin foto (dueño 2026-12-27, "así"): la persona dibujada a color dentro de cuatro esquinas doradas, una luz que la recorre y los ojos que parpadean; con foto, el óvalo de siempre */
  h+=face?(shot?'<span class="b2v-oval" aria-hidden="true"></span>':'<span class="b2v-fbox" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="b2v-fscan"></b></span>'+VFART.face):'<span class="b2v-cn" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  if(side)h+='<span class="b2v-side">'+esc(side)+'</span>';
  if(shot)h+='<span class="b2v-okb" aria-hidden="true">'+IC.check+'</span>'+vfPickLabel(face,'redo');
  return h+'<p class="b2v-fh" data-k="fh" aria-live="polite">'+(shot?'':esc(hint))+'</p></div>';
}
function vfTips(list){return '<ul class="b2v-tips">'+list.map(function(x){return '<li>'+x[0]+'<span>'+esc(t(x[1]))+'</span></li>';}).join('')+'</ul>';}
function vfSegHtml(){
  var o=[['license','vfLicenseShort'],['id_card','vfStateId'],['passport','vfPassport']],k=0,h='';
  o.forEach(function(x,n){var on=VF.doc===x[0];if(on)k=n;h+='<button type="button" role="radio" aria-checked="'+on+'" tabindex="'+(on?0:-1)+'" data-doc="'+x[0]+'"'+(on?' class="on"':'')+'>'+esc(t(x[1]))+'</button>';});
  return '<div class="b2v-seg" role="radiogroup" aria-label="'+esc(t('vfDocType'))+'" style="--i:'+k+'">'+h+'</div>';
}
/* cuánto lleva el tramo de la identificación / la selfie */
function vfShotProg(field){
  if(field==='selfie_photo')return {f:[1,VF.shots.selfie_photo?1:0,0],on:1};
  var n=VF.seq.length-1;return {f:[(VF.i+(VF.shots[field]?1:0))/n,0,0],on:0};
}
function vfImgBase(){var s=document.querySelector('script[src*="book2/flow.js"]');return (s?s.src.replace(/flow\.js.*$/,''):'assets/book2/')+'verify/';}
function vfDots(){var h='<div class="b2v-dots">';for(var k=0;k<VF.seq.length;k++)h+='<i'+(k<=VF.i?' class="on"':'')+'></i>';return h+'</div>';}
/* Pautas de la foto del documento como antes (dueño 2026-12-27: "debe tener esta
   parte"): la foto de la persona con su licencia, el título y las tres reglas.
   Lo demás (intro, foto tomada, selfie, revisión) sigue como la versión nueva. */
function vfRules(o,field){
  var kind=VF.doc==='license'?'License':VF.doc==='passport'?'Passport':'GovId',img;
  if(VF.doc==='license'){
    var fl=/,\s*FL\b|Florida/i.test(String((S.pickup&&S.pickup.address)||''));
    img='<img class="b2v-photo" src="'+esc(vfImgBase()+(field==='license_back'?'license_back':(fl?'license_fl':'license_al'))+'.jpg?v=20261222a')+'" alt="">';
  }else img=vfFrame(field);
  var title=VF.doc==='license'?t(field==='license_back'?'vfLicenseBack':'vfLicenseFront'):t(VF.doc==='passport'?'vfPassport':'vfGovId');
  var body=img+(VF.i===0?'<div class="b2v-rseg">'+vfSegHtml()+'</div>':'')+
    '<h2 class="b2v-rh">'+esc(t('vfRules'+kind))+'</h2><ul class="b2v-rules"><li>'+esc(t('vfRule'+kind+'Valid'))+'</li><li>'+esc(t('vfRule'+kind+'Physical'))+'</li><li>'+esc(t('vfRule'+kind+'Corners'))+'</li></ul>'+(VF.doc==='license'?'<p class="b2v-fh b2v-rfh" data-k="fh" aria-live="polite"></p>':'')+vfDots();
  var foot=vfTouch()?vfPickLabel(false,'cam')+vfPickLabel(false,'up'):vfPickLabel(false,'up');
  return vfView('shot',title,body,foot,{back:vfShotBack,full:true,inPlace:o.inPlace,focus:o.focus});
}
function vfShot(o){
  o=o||{};
  var field=VF.seq[VF.i],face=field==='selfie_photo',shot=VF.shots[field];
  if(shot)return vfPreview(field);
  if(!face)return vfWireShot(vfRules(o,field),field);
  var body=(face?'':vfSegHtml())+vfFrame(field)+
    (face?vfTips([[IC.sun,'vfTipLight'],[IC.nohat,'vfTipNoHat'],[IC.facef,'vfTipStraight']]):vfTips([[IC.glare,'vfTipGlare'],[IC.corners,'vfTipCorners'],[IC.read,'vfTipRead']]))+
    (face?'':'<p class="b2v-note">'+esc(t('vfNameNote'))+'</p>');
  var foot=shot?'<button type="button" class="b2-btn" data-a="next">'+esc(t(field==='license_front'&&!VF.ret?'vfToBack':'vfContinue'))+'</button>':
    (vfTouch()?vfPickLabel(face,'cam')+vfPickLabel(face,'up'):vfPickLabel(face,'up'));
  vfWireShot(vfView('shot',t(face?'vfSelfieHead':'vfIdHead'),body,foot,{back:vfShotBack,prog:vfShotProg(field),inPlace:o.inPlace,focus:o.focus}),field);
}
function vfWireShot(v,field){
  vfWireSeg(v);
  [].forEach.call(v.querySelectorAll('[data-pick]'),function(inp){inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0];if(!f)return;
    var bad=vfCheckFile(f);
    if(bad){inp.value='';vfErr(v,bad);return;}
    vfBusyPick(v,inp.parentNode);
    vfRead(f).then(function(p){
      if(VF.view!=='shot'||VF.seq[VF.i]!==field)return;
      VF.shots[field]=p;vfPreview(field);
    }).catch(function(){inp.value='';vfBusyPick(v,null);vfErr(v,'vfErrRead');});
  });});
  var nx=$('[data-a="next"]',v);
  if(nx)nx.addEventListener('click',function(){
    if(VF.ret){VF.ret=false;vfReview();return;}
    if(VF.i<VF.seq.length-1){VF.i++;vfShot();}else vfReview();
  });
}
/* La foto tomada, como en la app (dueño 2026-12-27): la foto entera sobre fondo
   oscuro, la X arriba, «Usar foto», «Reintentar» y «Foto 1 de 3». Sin marco ni título. */
function vfPreview(field){
  var shot=VF.shots[field];if(!shot){vfShot();return;}
  var face=field==='selfie_photo';
  function retake(){delete VF.shots[field];vfShot();}
  var body='<div class="b2v-pv'+(face?' b2v-pv--face':'')+'"><img src="'+shot.url+'" alt="'+esc(vfAlt(field))+'"></div>';
  var foot='<button type="button" class="b2-btn" data-a="use">'+esc(t('vfUsePhoto'))+'</button>'+
    '<button type="button" class="b2v-ghost" data-a="redo">'+esc(t('vfRetakeApp'))+'</button>'+
    '<span class="b2v-pvn">'+esc(t('vfPhotoOf').replace('{a}',VF.i+1).replace('{b}',VF.seq.length))+'</span>';
  var v=vfView('preview','',body,foot,{back:retake,full:true,focus:'[data-a="use"]'});
  var bk=$('[data-b2-back]',v);if(bk){bk.innerHTML=IC.x;bk.setAttribute('aria-label',t('vfRetakeApp'));}
  $('[data-a="redo"]',v).addEventListener('click',retake);
  $('[data-a="use"]',v).addEventListener('click',function(){
    if(VF.ret){VF.ret=false;vfReview();return;}
    if(VF.i<VF.seq.length-1){VF.i++;vfShot();}else vfReview();
  });
}
/* ── En la computadora las fotos se toman con el teléfono (dueño 2026-12-27) ──
   Un QR con un código de un solo uso (10 min). El teléfono toma las fotos y
   cada una aparece aquí sola: esta pantalla pregunta cada 2 s, sin recargar.
   El código va en el #fragmento del enlace: los navegadores no lo mandan a
   ningún servidor. Revisar y enviar sigue en la computadora. */
var VH={};
function vhStop(){if(VH&&VH.timer){clearTimeout(VH.timer);VH.timer=0;}}
function vhLogo(){var s=document.querySelector('script[src*="book2/flow.js"]');return (s?s.src.replace(/book2\/flow\.js.*$/,''):'assets/')+'media/logo-icon.png';}
function vhUrl(){return 'https://cruiseinride.com/v/#'+(B2.lang==='en'?'en':'es')+'-'+VH.token;}
function vhLab(f){return t({license_front:'vfLicenseFront',license_back:'vfLicenseBack',id_photo:VH.doc==='passport'?'vfPassport':'vfStateId',selfie_photo:'vfProgSelfie'}[f]);}
function vhRow(f){
  var s=VF.shots[f],face=f==='selfie_photo',st=s?'ok':(VH.seen?'go':'wait');
  return '<li class="b2vh-row is-'+st+'" data-f="'+f+'"><span class="b2vh-th'+(face?' is-face':'')+'">'+(s?'<img src="'+s.url+'" alt="'+esc(vfAlt(f))+'">':(face?IC.face:IC.idc))+'</span>'+
    '<span class="b2vh-nm">'+esc(vhLab(f))+'<small>'+esc(t(s?'vhFromPhone':(VH.seen?'vhTaking':'vhPending')))+'</small></span>'+
    '<span class="b2vh-st">'+(s?IC.check+'<b>'+esc(t('vhReady'))+'</b>':(VH.seen?'<i class="b2vh-spin" aria-hidden="true"></i><b>'+esc(t('vhWaiting'))+'</b>':'<b>'+esc(t('vhPending'))+'</b>'))+'</span></li>';
}
function vhRows(){return vfSeq(VH.doc).map(vhRow).join('');}
function vhProg(){var n=vfSeq(VH.doc),got=n.filter(function(f){return VF.shots[f]&&f!=='selfie_photo';}).length;return {f:[Math.min(1,got/Math.max(1,n.length-1)),VF.shots.selfie_photo?1:0,0],on:got>=n.length-1?1:0};}
function vfHand(){
  vhStop();
  if(VH.token&&VH.exp>Date.now()+20000){vhRender();vhPoll();return;}
  var keep=VH.doc;
  vfBusy(t('vfChecking'));
  B2.railway('/auth/web/verification/handoff',{body:{}}).then(function(d){
    VH={token:d.token,exp:Date.now()+(d.expires_in||600)*1000,seen:false,doc:keep||VF.doc||'license',busy:{}};
    VF.doc=VH.doc;VF.seq=vfSeq(VH.doc);
    vhRender();vhPoll();
  }).catch(function(e){
    if(e&&e.status===401){VF.view='';renderAuthGate();return;}
    /* sin el servidor del código: como antes, subir la foto aquí */
    B2.toast(t('vhUnavailable'),'err');VF.fromPhone=false;vfShot();
  });
}
function vhRender(){
  var qr=CruiseQR.svg(vhUrl(),{border:2,cls:'b2vh-qrsvg'});
  var body='<div class="b2vh'+(VH.seen?' is-seen':'')+'">'+
    '<div class="b2vh-conn" aria-live="polite"><span class="b2vh-dot"></span><span>'+esc(t('vhConnected'))+'</span></div>'+
    '<h2 class="b2v-h" data-vf-focus><span data-k="h">'+esc(t(VH.seen?'vhTitleSeen':'vhTitle'))+'</span></h2><p class="b2v-p" data-k="p">'+esc(t(VH.seen?'vhSubSeen':'vhSub'))+'</p>'+
    '<div class="b2vh-qrwrap"><div class="b2vh-card"><div class="b2vh-qr" data-k="qr">'+qr+'<span class="b2vh-logo"><img src="'+vhLogo()+'" alt=""></span></div>'+
    '<ol class="b2vh-steps"><li><em>1</em><span>'+esc(t('vhStep1'))+'</span></li><li><em>2</em><span>'+esc(t('vhStep2'))+'</span></li><li><em>3</em><span>'+esc(t('vhStep3'))+'</span></li></ol></div>'+
    '<p class="b2vh-exp">'+IC.clock+'<span>'+esc(t('vhExpires'))+'</span></p></div>'+
    '<ul class="b2vh-list" data-k="list">'+vhRows()+'</ul>'+
    '<button type="button" class="b2v-ghost b2vh-again" data-a="qr">'+esc(t('vhShowAgain'))+'</button></div>';
  var v=vfView('hand',t('vfHead'),body,'',{prog:vhProg(),back:function(){vhStop();vfIntro();}});
  $('[data-a="qr"]',v).addEventListener('click',function(){var w=$('.b2vh',v);if(!w)return;var on=w.classList.toggle('show-qr');this.textContent=t(on?'vhHideQr':'vhShowAgain');});
}
function vhSwap(el,txt){if(!el||el.textContent===txt)return;el.classList.add('b2vh-out');setTimeout(function(){el.textContent=txt;el.classList.remove('b2vh-out');},RM?0:180);}
function vhPoll(){
  vhStop();
  VH.timer=setTimeout(function(){
    if(VF.view!=='hand')return;
    B2.railway('/auth/web/verification/handoff/state',{body:{token:VH.token}}).then(function(s){
      if(VF.view==='hand')vhApply(s);
    }).catch(function(e){
      if(VF.view!=='hand')return;
      if(e&&e.status===410)vhRenew();else vhPoll();
    });
  },2000);
}
function vhApply(s){
  var w=$('.b2-view:not(.is-leaving) .b2vh');if(!w){vhPoll();return;}
  var list=$('[data-k="list"]',w);
  if(s.doc&&s.doc!==VH.doc){
    VH.doc=s.doc;VF.doc=s.doc;VF.seq=vfSeq(s.doc);
    ['license_front','license_back','id_photo'].forEach(function(f){if(VF.seq.indexOf(f)<0)delete VF.shots[f];});
    if(list)list.innerHTML=vhRows();
  }
  if(s.phone_seen&&!VH.seen){
    VH.seen=true;w.classList.add('is-seen');
    vhSwap($('[data-k="h"]',w),t('vhTitleSeen'));vhSwap($('[data-k="p"]',w),t('vhSubSeen'));
    if(list)list.innerHTML=vhRows();
  }
  (s.fields||[]).forEach(function(f){
    if(VF.shots[f]||VH.busy[f]||VF.seq.indexOf(f)<0)return;
    VH.busy[f]=true;
    B2.railway('/auth/web/verification/handoff/photo',{body:{token:VH.token,field:f}}).then(function(d){
      VH.busy[f]=false;
      var img=String(d&&d.image||'');if(!img)return;
      VF.shots[f]={url:'data:image/'+(img.slice(0,5)==='iVBOR'?'png':'jpeg')+';base64,'+img,b64:img};
      var row=list&&list.querySelector('[data-f="'+f+'"]');
      if(row){var tmp=document.createElement('ul');tmp.innerHTML=vhRow(f);var nr=tmp.firstChild;nr.classList.add('is-arriving');row.parentNode.replaceChild(nr,row);}
      vhDone();
    }).catch(function(){VH.busy[f]=false;});
  });
  if(!vhDone())vhPoll();
}
function vhDone(){
  var need=vfSeq(VH.doc);
  if(!need.every(function(f){return VF.shots[f];}))return false;
  if(VH.leaving)return true;
  VH.leaving=true;vhStop();
  setTimeout(function(){VH.leaving=false;if(VF.view!=='hand')return;VF.fromPhone=true;VF.seq=need;VF.i=need.length-1;vfReview();},RM?0:750);
  return true;
}
function vhRenew(){
  /* el código venció: uno nuevo en su lugar; las fotos que ya llegaron se quedan */
  B2.railway('/auth/web/verification/handoff',{body:{}}).then(function(d){
    if(VF.view!=='hand')return;
    VH.token=d.token;VH.exp=Date.now()+(d.expires_in||600)*1000;VH.seen=false;
    var w=$('.b2-view:not(.is-leaving) .b2vh');
    if(w){w.classList.remove('is-seen');var q=$('[data-k="qr"]',w);if(q){q.classList.add('b2vh-out');setTimeout(function(){q.innerHTML=CruiseQR.svg(vhUrl(),{border:2,cls:'b2vh-qrsvg'})+'<span class="b2vh-logo"><img src="'+vhLogo()+'" alt=""></span>';q.classList.remove('b2vh-out');},RM?0:200);}
      vhSwap($('[data-k="h"]',w),t('vhTitle'));vhSwap($('[data-k="p"]',w),t('vhSub'));var l=$('[data-k="list"]',w);if(l)l.innerHTML=vhRows();}
    vhPoll();
  }).catch(function(){vhPoll();});
}
function vhRetake(f){
  /* otra vez esa foto: se le pide al teléfono y se vuelve a esperar */
  delete VF.shots[f];VF.fromPhone=false;
  if(VH.token)B2.railway('/auth/web/verification/handoff/drop',{body:{token:VH.token,field:f}}).catch(function(){});
  vfHand();
}
function vfShotBack(){
  if(VF.ret){VF.ret=false;vfReview();return;}
  if(VF.i>0){VF.i--;vfShot();}else vfIntro();
}
/* tipo de documento: el resaltado se desliza y el marco cambia */
function vfWireSeg(v){
  var g=$('.b2v-seg',v);if(!g)return;
  var bs=[].slice.call(g.querySelectorAll('[data-doc]'));
  function pick(b){
    var doc=b.getAttribute('data-doc');if(doc===VF.doc)return;
    bs.forEach(function(x){var on=x===b;x.setAttribute('aria-checked',on?'true':'false');x.tabIndex=on?0:-1;x.classList.toggle('on',on);});
    g.style.setProperty('--i',bs.indexOf(b));
    VF.doc=doc;VF.seq=vfSeq(doc);VF.i=0;VF.ret=false;
    delete VF.shots.license_front;delete VF.shots.license_back;delete VF.shots.id_photo;
    setTimeout(function(){if(VF.view==='shot')vfShot({inPlace:true,focus:'.b2v-seg [aria-checked="true"]'});},RM?0:220);
  }
  bs.forEach(function(b,k){
    b.addEventListener('click',function(){pick(b);});
    b.addEventListener('keydown',function(e){
      var d=(e.key==='ArrowRight'||e.key==='ArrowDown')?1:(e.key==='ArrowLeft'||e.key==='ArrowUp')?-1:0;if(!d)return;
      e.preventDefault();var n=bs[(k+d+bs.length)%bs.length];n.focus();pick(n);
    });
  });
}
/* errores en palabras simples, dentro del marco (la hoja no cambia de alto) */
function vfCheckFile(f){
  var ty=String(f.type||'').toLowerCase();
  if(ty?ty.indexOf('image/')!==0:!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name||''))return 'vfErrType';
  if(f.size>30*1024*1024)return 'vfErrBig';
  return '';
}
function vfErr(v,key){var p=$('[data-k="fh"]',v);if(!p)return;p.textContent=t(key);p.classList.add('is-err');p.setAttribute('role','alert');}
function vfBusyPick(v,lab){
  [].forEach.call(v.querySelectorAll('.b2v-pick'),function(l){
    var on=l===lab,s=$('span',l),i=$('input',l);
    l.classList.toggle('is-busy',on);l.classList.toggle('is-off',!!lab&&!on);if(i)i.disabled=!!lab;
    if(on&&s){s.setAttribute('data-txt',s.textContent);s.textContent=t('vfOpening');}
    else if(s&&s.getAttribute('data-txt')){s.textContent=s.getAttribute('data-txt');s.removeAttribute('data-txt');}
  });
}
/* una foto del teléfono pesa varios MB: se reduce a 1600 px antes de enviarla */
function vfRead(file){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){
      try{
        var w=im.naturalWidth,h=im.naturalHeight,k=Math.min(1,1600/Math.max(w,h)),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);
        var d=c.toDataURL('image/jpeg',.86);URL.revokeObjectURL(url);res({url:d,b64:d.slice(d.indexOf(',')+1)});
      }catch(e){URL.revokeObjectURL(url);rej(e);}
    };
    im.onerror=function(){URL.revokeObjectURL(url);rej(new Error('image'));};
    im.src=url;
  });
}
function vfName(u){return [u.first_name,u.last_name].map(function(x){return String(x||'').trim();}).filter(Boolean).join(' ');}
function vfReview(){
  var lab={license_front:'vfFront',license_back:'vfBack',id_photo:VF.doc==='passport'?'vfPassport':'vfStateId',selfie_photo:'vfProgSelfie'};
  var cols=VF.seq.map(function(f){return f==='selfie_photo'?'.8fr':'1.586fr';}).join(' ');
  var th='<div class="b2v-thumbs" style="grid-template-columns:'+cols+'">'+VF.seq.map(function(f,k){
    var s=VF.shots[f];
    return '<button type="button" class="b2v-th'+(f==='selfie_photo'?' b2v-th--face':'')+'" data-edit="'+k+'" aria-label="'+esc(t('vfChange')+': '+t(lab[f]))+'">'+
      '<span class="b2v-thi">'+(s?'<img src="'+s.url+'" alt="'+esc(vfAlt(f))+'">':'')+'<i>'+IC.redo+'</i></span><span class="b2v-thc">'+esc(t(lab[f]))+'</span></button>';
  }).join('')+'</div>';
  var nm=vfName(B2.user()||{});
  var body=(VF.fromPhone?'<span class="b2vh-chip"><span class="b2vh-dot"></span>'+esc(t('vhAllArrived'))+'</span>':'')+
    '<h2 class="b2v-h" data-vf-focus>'+esc(t('vfReviewTitle'))+'</h2><p class="b2v-p">'+esc(t(VF.fromPhone?'vhReviewSub':'vfReviewSub'))+'</p>'+th+
    (nm?'<div class="b2v-acct">'+IC.user+'<div><span>'+esc(t('vfAccount'))+'</span><b>'+esc(nm)+'</b><em>'+esc(t('vfNameMatch'))+'</em></div></div>':'')+
    '<div class="b2v-sendrow" data-k="send"><p class="b2v-priv">'+IC.lock+'<span>'+esc(t('vfPrivacy'))+'</span></p></div>';
  var v=vfView('review',t('vfReviewHead'),body,'<button type="button" class="b2-btn" data-a="send"><span>'+esc(t('vfSend'))+'</span></button>',
    {prog:{f:[1,1,0],on:2},back:function(){if(VF.sending)return;if(VF.fromPhone){vfHand();return;}VF.i=VF.seq.length-1;vfShot();}});
  [].forEach.call(v.querySelectorAll('[data-edit]'),function(b){b.addEventListener('click',function(){
    if(VF.sending)return;
    if(VF.fromPhone){vhRetake(VF.seq[+b.getAttribute('data-edit')]);return;}
    VF.i=+b.getAttribute('data-edit');VF.ret=true;vfShot();
  });});
  $('[data-a="send"]',v).addEventListener('click',function(){vfSend(v);});
}
/* enviar: el botón se queda ocupado y una barra avanza mientras suben las
   fotos (fetch no informa el avance: la barra se acerca al 90 % y se llena al
   llegar la respuesta) */
function vfSend(v){
  if(VF.sending)return;
  if(navigator.onLine===false){vfSendErr(v,'vfErrNet');return;}
  var btn=$('[data-a="send"]',v),row=$('[data-k="send"]',v);
  VF.sending=true;v.classList.add('is-sending');
  btn.disabled=true;btn.classList.add('is-busy');btn.setAttribute('aria-busy','true');
  btn.innerHTML='<i class="b2v-bspin" aria-hidden="true"></i><span>'+esc(t('vfSendingBtn'))+'</span>';
  row.classList.remove('is-err');
  row.innerHTML='<div class="b2v-up" role="status"><span>'+esc(t('vfSendingLbl'))+'</span><div class="b2v-upbar"><b></b></div></div>';
  var bar=$('.b2v-upbar b',row),t0=Date.now(),raf=0,done=false;
  (function step(){if(done)return;var k=1-Math.exp(-(Date.now()-t0)/2400);bar.style.transform='scaleX('+(0.05+0.85*k)+')';raf=requestAnimationFrame(step);})();
  var body={id_document_type:VF.doc};
  VF.seq.forEach(function(f){if(VF.shots[f])body[f]=VF.shots[f].b64;});
  B2.railway('/auth/web/verification',{method:'POST',body:body}).then(function(d){
    done=true;cancelAnimationFrame(raf);
    bar.style.transition='transform .35s ease-out';bar.style.transform='scaleX(1)';
    setTimeout(function(){
      VF.sending=false;if(VF.view!=='review')return;
      VF.shots={};vfTake(d);
      if(!VF.need)vfDone();else if(VF.status==='rejected')vfRejected();else vfPending();
    },450);
  }).catch(function(e){
    done=true;cancelAnimationFrame(raf);VF.sending=false;v.classList.remove('is-sending');
    if(e&&(e.status===401||e.status===403)){VF.view='';renderAuthGate();return;}
    vfSendErr(v,e&&e.status===413?'vfErrBigSend':(!e||!e.status)?'vfErrNet':'vfErrSend');
  });
}
function vfSendErr(v,key){
  var btn=$('[data-a="send"]',v),row=$('[data-k="send"]',v);
  if(btn){btn.disabled=false;btn.classList.remove('is-busy');btn.removeAttribute('aria-busy');btn.innerHTML='<span>'+esc(t('vfSendAgain'))+'</span>';}
  if(row){row.classList.add('is-err');row.innerHTML='<p class="b2v-errl" role="alert">'+IC.alert+'<span>'+esc(t(key))+'</span></p>';}
}
/* mientras la pantalla de revisión esté a la vista: cada 3 s al principio, luego cada 8 s */
function vfPending(){
  clearTimeout(VF.timer);
  var body='<div class="b2v-state">'+VFART.scan+'<h2 class="b2v-h" data-vf-focus>'+esc(t('vfPendTitle'))+'</h2><p class="b2v-p">'+esc(t('vfPendSub'))+'</p>'+
    '<ul class="b2v-list"><li class="is-done">'+IC.check+'<span>'+esc(t('vfPendGot'))+'</span></li><li class="is-on"><i class="b2v-bspin" aria-hidden="true"></i><span>'+esc(t('vfPendCheck'))+'</span></li></ul></div>';
  var v=vfView('pending',t('vfHead'),body,'<button type="button" class="b2v-ghost" data-a="later">'+esc(t('vfLater'))+'</button>',{prog:{f:[1,1,.5],on:2}});
  $('[data-a="later"]',v).addEventListener('click',vfLeave);
  var n=0;
  (function tick(){
    clearTimeout(VF.timer);
    VF.timer=setTimeout(function(){
      if(VF.view!=='pending')return;
      B2.railway('/auth/web/verification').then(function(d){
        if(VF.view!=='pending')return;
        vfTake(d);
        if(!VF.need)vfDone();else if(VF.status==='rejected')vfRejected();else tick();
      }).catch(function(){if(VF.view==='pending')tick();});
    },(n++<12)?3000:8000);
  })();
}
function vfDone(){
  clearTimeout(VF.timer);VF.known=true;VF.need=false;
  var name=String((B2.user()||{}).first_name||'').trim(),sum='';
  /* lo que estaba reservando, para que se vea que sigue ahí */
  if(S.pickup&&S.dropoff&&TIER[S.tier]){
    var a=place2(S.pickup),b=place2(S.dropoff),q=qFor(S.tier);
    sum='<div class="b2v-sum"><span class="b2-k">'+esc(t('vfYourRide'))+'</span>'+rail(a[0],'',b[0],'')+
      '<div class="b2v-sumcar"><img src="'+esc(tierImg(S.tier))+'" alt=""><b>'+tierNameHtml(S.tier)+'</b>'+(q?'<span>'+esc(qFree(q)?t('free'):money(selCents()))+'</span>':'')+'</div></div>';
  }
  var body='<div class="b2v-state is-ok">'+VFART.ok+'<h2 class="b2v-h" data-vf-focus>'+esc(t('vfDoneTitle'))+'<span class="b2v-tick">'+IC.check+'</span></h2>'+
    '<p class="b2v-p">'+esc(name?t('vfDoneSubName',{n:name}):t('vfDoneSub'))+'</p></div>'+sum+'<p class="b2v-note">'+esc(t('vfDoneOnce'))+'</p>';
  var v=vfView('done',t('vfHead'),body,'<button type="button" class="b2-btn" data-a="go">'+esc(t('vfDoneBtn'))+'</button>',{prog:{f:[1,1,1],on:3}});
  $('[data-a="go"]',v).addEventListener('click',vfLeave);
}
function vfRejected(){
  clearTimeout(VF.timer);
  var why=/name/i.test(String(VF.reason||''))?t('vfRejName'):t('vfRejSub');
  var body='<div class="b2v-state is-err">'+VFART.err+'<h2 class="b2v-h" data-vf-focus>'+esc(t('vfRejTitle'))+'</h2><p class="b2v-p">'+esc(why)+'</p></div>'+
    '<ul class="b2v-list b2v-list--tips">'+['vfRejTip1','vfRejTip2','vfRejTip3'].map(function(k){return '<li>'+IC.check+'<span>'+esc(t(k))+'</span></li>';}).join('')+'</ul>';
  var v=vfView('rejected',t('vfHead'),body,'<button type="button" class="b2-btn" data-a="again">'+esc(t('vfRetry'))+'</button><a class="b2v-ghost" href="'+esc(href('contact'))+'">'+esc(t('vfSupport'))+'</a>');
  $('[data-a="again"]',v).addEventListener('click',function(){var a=VF.after;vfReset();VF.after=a;VF.status='none';vfShot();});
}
function renderDriverBlock(){
  var h='<div class="b2-scroll">'+head(t('bookTitle'),true)+
    '<div class="b2-empty"><span class="b2-empty__ic">'+IC.seat+'</span><b>'+esc(t('driverTitle'))+'</b><p>'+esc(t('driverSub'))+'</p></div></div>'+
    '<div class="b2-foot"><button type="button" class="b2-btn" data-a="sw">'+esc(t('driverBtn'))+'</button></div>';
  var v=B2._setView(h,{back:function(){renderHome();}});
  $('[data-a="sw"]',v).addEventListener('click',function(){
    /* mismo camino que book.html: cerrar la sesión de chofer y registrar pasajero */
    var u=B2.user()||{};
    function done(){
      try{sessionStorage.setItem('ca_switch_identifier',u.email||u.phone||'');lsDel('vr_at');lsDel('vr_au');lsDel('vr_photo_local');}catch(_){}
      location.href=href('auth')+'?role=rider&register=rider&return='+encodeURIComponent(location.pathname+location.search);
    }
    B2.railway('/auth/web/logout',{method:'POST',keepalive:true}).catch(function(){}).then(done);
  });
}

/* ── paso 5: "Conoce …" (la tarjeta crece hasta la página) ───────── */
var pageEl=$('#b2-page');
function specs(x){
  var seats=[IC.seat,t('seats',{n:x.seats}),t('specCapacity')],wait=[IC.hourglass,t('freeWait',{n:x.wait}),t('specWait')];
  switch(x.app){
    case 'suburban':return [seats,[IC.bag,t('specLargeBags'),t('specCargo')],[IC.verified,t('specChauffeur'),t('specChauffeurSub')],wait];
    case 'suv_xl':return [seats,[IC.bag,t('specXlLuggage'),t('specCargo')],[IC.snow,t('specClimate'),t('specClimateSub')],wait];
    case 'camry':return [seats,[IC.snow,t('specClimate'),t('specClimateSub')],[IC.plug,t('specCharger'),t('specChargerSub')],wait];
    case 'electric_pro':return [seats,[IC.leaf,t('specZero'),t('specAllElectric')],[IC.quiet,t('specQuiet'),t('specQuietSub')],wait];
    default:return [seats,[IC.year,t('specYear'),t('specModelYear')],[IC.shield,t('specCleanSafe'),t('specEfficient')],wait];
  }
}
function conoceHtml(x){
  var q=qFor(x.key),mob=B2.isMobile();
  var pk=place2(S.pickup),dr=place2(S.dropoff);
  var title=t('pt_'+x.app).replace(/\n/g,'<br>');
  var car=x.vip?'<img class="cv-top" src="'+topImg()+'" alt="" width="312" height="660" decoding="async">':'<img class="cv-side" src="'+tierImg(x.key)+'" alt="" width="640" height="240" decoding="async">';
  var sp=specs(x).map(function(s){return '<div class="cv-spec"><i>'+s[0]+'</i><div><b>'+esc(s[1])+'</b><span>'+esc(s[2])+'</span></div></div>';}).join('');
  var pkSub=S.when?dayLabel(S.when)+' · '+t('pickupAt',{t:B2.fmtTime(S.when,zl().lat,zl().lng)}):pk[1];
  var drSub=S.route?(S.when?t('arriveNote',{t:B2.fmtTime(arriveMs(),zl().lat,zl().lng)})+' · ':'')+dur(S.route.seconds)+' · '+miles(S.route.meters):dr[1];
  return '<div class="cv'+(x.vip?' cv--vip':'')+'">'+
    '<div class="cv-body">'+head(t('meet',{tier:tierName(x.key)}),true)+
      '<div class="cv-hero"><div class="cv-txt"><div class="cv-k">'+esc(t('pk_'+x.app))+'</div><div class="cv-t">'+title+'</div><div class="cv-s">'+esc(t('ps_'+x.app))+'</div></div>'+
      '<div class="cv-car">'+car+'</div></div>'+
      '<div class="cv-specs">'+sp+'</div>'+
      (mob?'<div class="cv-mapwin" aria-hidden="true"></div>':'<div class="b2-card cv-trip"><div class="b2-k b2-k--mute">'+esc(t('yourTrip'))+'</div>'+rail(pk[0],pkSub,dr[0],drSub)+'</div>')+
    '</div>'+
    '<div class="cv-bar"><div class="cv-pr"><b>'+(q?esc(qFree(q)?t('free'):money(q.cents)):'—')+'</b><span>'+esc(t('tripPrice'))+'</span></div><button type="button" class="b2-btn" data-a="pick">'+esc(t('selectTier',{tier:tierName(x.key)}))+'</button></div>'+
  '</div>';
}
function topImg(){var s=document.querySelector('script[src*="book2/flow.js"]');var base=s?s.src.replace(/flow\.js.*$/,''):'assets/book2/';return base+'suburban-top.webp';}
function relRect(r,p){return 'inset('+Math.max(0,r.top-p.top)+'px '+Math.max(0,p.right-r.right)+'px '+Math.max(0,p.bottom-r.bottom)+'px '+Math.max(0,r.left-p.left)+'px round 18px)';}
var _cvKey=null;
function openConoce(k,fromEl){
  var x=TIER[k];if(!x||!pageEl)return;
  var from=fromEl?fromEl.getBoundingClientRect():null,fromImgEl=fromEl?$('img',fromEl):null,fromImg=fromImgEl?fromImgEl.getBoundingClientRect():null;
  S.tier=k;S.seen[k]=true;_cvKey=k;
  renderChoose({instant:true});              /* debajo, la elegida ya es la grande */
  pageEl.innerHTML=conoceHtml(x);
  pageEl.hidden=false;
  document.documentElement.classList.add('b2-cv-open');
  var pr=pageEl.getBoundingClientRect();
  $('[data-b2-back]',pageEl).addEventListener('click',function(){closeConoce();});
  $('[data-a="pick"]',pageEl).addEventListener('click',function(){S.tier=k;closeConoce();});
  var hero=$('.cv-car img',pageEl),body=$('.cv-body',pageEl),bar=$('.cv-bar',pageEl);
  var mob=B2.isMobile();
  if(mob)requestAnimationFrame(fitWindow);
  /* teléfono: mientras crece la página es opaca; al terminar se esconde la hoja
     de abajo y la ventana deja ver el mapa */
  function reveal(){if(mob&&_cvKey===k){B2.panel.classList.add('is-under');pageEl.classList.remove('is-growing');}}
  if(RM||!from||!pageEl.animate){reveal();return;}
  if(mob)pageEl.classList.add('is-growing');
  var E='cubic-bezier(.2,.8,.2,1)';
  var a=pageEl.animate([{clipPath:relRect(from,pr)},{clipPath:'inset(0px 0px 0px 0px round 0px)'}],{duration:520,easing:E});
  a.onfinish=reveal;a.oncancel=reveal;
  $$('.b2-head2,.cv-hero,.cv-specs,.cv-trip',pageEl).forEach(function(el){el.animate([{opacity:0},{opacity:0,offset:.35},{opacity:1}],{duration:560,easing:'ease-out'});});
  bar.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,delay:220,easing:'ease-out',fill:'backwards'});
  if(hero&&fromImg){
    var hr=hero.getBoundingClientRect();
    if(x.vip){
      /* VIP: la SUV de lado se va y entra la foto de arriba */
      var ghost=fromImgEl.cloneNode();ghost.className='b2-ghost';
      ghost.style.cssText='left:'+fromImg.left+'px;top:'+fromImg.top+'px;width:'+fromImg.width+'px;height:'+fromImg.height+'px';
      document.body.appendChild(ghost);
      ghost.animate([{transform:'none',opacity:1},{transform:'translateX(240px)',opacity:0}],{duration:420,easing:'cubic-bezier(.5,0,.75,0)'}).onfinish=function(){ghost.remove();};
      hero.animate([{transform:'translateY(60px) scale(.82)',opacity:0},{transform:'none',opacity:1}],{duration:560,delay:200,easing:E,fill:'backwards'});
    }else{
      /* las demás: el carro de lado vuela hasta arriba */
      var dx=fromImg.left-hr.left,dy=fromImg.top-hr.top,sc=fromImg.width/Math.max(1,hr.width);
      hero.style.transformOrigin='0 0';
      hero.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+sc+')'},{transform:'none'}],{duration:560,easing:E});
    }
  }
}
/* teléfono: la ruta se encuadra dentro de la ventana del mapa de la página */
function fitWindow(){
  var w=$('.cv-mapwin',pageEl);if(!w||!S.route)return;
  var r=w.getBoundingClientRect(),m=B2.map?B2.map.getContainer().getBoundingClientRect():{top:0,left:0,right:innerWidth,bottom:innerHeight};
  B2.setFitPadding({top:r.top-m.top+26,left:r.left-m.left+24,right:m.right-r.right+24,bottom:m.bottom-r.bottom+22});
  B2.fit(S.route.coords,{duration:0});
}
function closeConoce(silent){
  if(!pageEl||pageEl.hidden)return;
  var k=_cvKey;_cvKey=null;
  B2.panel.classList.remove('is-under');
  B2.setFitPadding(null);
  function end(){pageEl.hidden=true;pageEl.innerHTML='';pageEl.classList.remove('is-growing');document.documentElement.classList.remove('b2-cv-open');}
  if(silent){end();return;}
  renderChoose({instant:true});
  if(S.route)B2.fit(S.route.coords,{duration:RM?0:500});
  var big=$('.b2-big',B2.panel);
  if(RM||!big||!pageEl.animate){end();return;}
  var pr=pageEl.getBoundingClientRect(),br=big.getBoundingClientRect();
  pageEl.classList.add('is-growing');
  $('.cv-body',pageEl).animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});
  $('.cv-bar',pageEl).animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'});
  pageEl.animate([{clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1},{clipPath:relRect(br,pr),opacity:.6}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)'}).onfinish=end;
}

/* ── paso 6: día y hora ───────────────────────────────────────────── */
var LEAD=60,STEP=5,DAYS=30;
function earliestMs(){var n=Date.now()+LEAD*60000,s=STEP*60000;return Math.ceil(n/s)*s;}
function renderWhen(next){
  S.step=6;_render=null;
  var z=zone(),mode=S.whenMode,routeS=S.route?S.route.seconds:null;
  if(mode==='arrive'&&!routeS)mode='depart';
  function minMs(){var e=earliestMs();return mode==='arrive'?Math.ceil((e+routeS*1000)/(STEP*60000))*(STEP*60000):e;}
  var curMs=mode==='arrive'?(S.whenArrive||null):(S.when||null);
  if(!curMs||curMs<minMs())curMs=minMs();
  var sel=B2.parts(curMs,z);   /* {y,m,d,h,mi} */
  var h='<div class="b2-scroll">'+head(t('whenTitle'),true)+
    '<div class="b2-tabs" role="tablist"><button type="button" role="tab" data-m="depart" class="'+(mode==='depart'?'on':'')+'">'+esc(t('tabDepart'))+'</button><button type="button" role="tab" data-m="arrive" class="'+(mode==='arrive'?'on':'')+'"'+(routeS?'':' aria-disabled="true"')+'>'+esc(t('tabArrive'))+'</button></div>'+
    '<div class="b2-wheel"><div class="b2-wcol" data-c="day" tabindex="0"></div><div class="b2-wcol" data-c="hr" tabindex="0"></div><div class="b2-wcol" data-c="mi" tabindex="0"></div><div class="b2-wcol" data-c="ap" tabindex="0"></div></div>'+
    '<div class="b2-card b2-wsum"></div>'+
    '<div class="b2-note">'+esc(routeS?t('leadNote'):(t('leadNote')+' '+t('arriveNeedsRoute')))+'</div>'+
  '</div><div class="b2-foot"><button type="button" class="b2-btn" data-a="ok">'+esc(t('next'))+'</button>'+(S.resOnly===false?'<button type="button" class="b2-link" data-a="now">'+esc(t('pickupNow'))+'</button>':'')+'</div>';
  var v=B2._setView(h,{back:function(){next();}});
  var cols={},sum=$('.b2-wsum',v),IH=40;
  $$('.b2-wcol',v).forEach(function(c){cols[c.getAttribute('data-c')]=c;});
  /* listas: cada una depende solo de las de su izquierda (día → AM/PM → hora → minuto) */
  function minP(){return B2.parts(minMs(),z);}
  function sameDay(a,b){return a.y===b.y&&a.m===b.m&&a.d===b.d;}
  function dayOpts(){
    var mp=minP(),out=[],base=Date.UTC(mp.y,mp.m-1,mp.d,12);
    for(var i=0;i<DAYS;i++){
      var dd=new Date(base+i*864e5),y=dd.getUTCFullYear(),m=dd.getUTCMonth()+1,d=dd.getUTCDate();
      var wd=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dd.getUTCDay()];
      out.push({y:y,m:m,d:d,label:i===0&&isToday(y,m,d)?t('today'):(isTomorrow(y,m,d)?t('tomorrow'):t('wd_'+wd)+' '+d)});
    }
    return out;
  }
  function isToday(y,m,d){var n=B2.parts(Date.now(),z);return n.y===y&&n.m===m&&n.d===d;}
  function isTomorrow(y,m,d){var n=B2.parts(Date.now()+864e5,z);return n.y===y&&n.m===m&&n.d===d;}
  function apOpts(day){var mp=minP();if(sameDay(day,mp)&&mp.h>=12)return ['PM'];return ['AM','PM'];}
  function hrOpts(day,ap){
    var mp=minP(),first=sameDay(day,mp),out=[];
    for(var h24=(ap==='AM'?0:12);h24<(ap==='AM'?12:24);h24++){if(first&&h24<mp.h)continue;out.push(h24);}
    return out;
  }
  function miOpts(day,h24){var mp=minP(),out=[];for(var m=0;m<60;m+=STEP){if(sameDay(day,mp)&&h24===mp.h&&m<mp.mi)continue;out.push(m);}return out;}
  var st={days:[],aps:[],hrs:[],mis:[],di:0,ai:0,hi:0,mi:0};
  function build(col,labels,idx){
    col.innerHTML='<div class="b2-wpad"></div>'+labels.map(function(l,i){return '<div class="b2-wi" data-i="'+i+'">'+esc(l)+'</div>';}).join('')+'<div class="b2-wpad"></div>';
    col.scrollTop=idx*IH;mark(col,idx);
  }
  function mark(col,idx){var it=col.children;for(var i=1;i<it.length-1;i++){var d=Math.abs(i-1-idx);it[i].className='b2-wi'+(d===0?' on':(d===1?' n':''));}}
  function fromSel(){ /* arma todas las listas desde el valor elegido */
    st.days=dayOpts();st.di=Math.max(0,idxOf(st.days,function(d){return d.y===sel.y&&d.m===sel.m&&d.d===sel.d;}));
    rebuildFrom('day',true);
  }
  function idxOf(a,f){for(var i=0;i<a.length;i++)if(f(a[i]))return i;return -1;}
  function rebuildFrom(c,initial){
    var day=st.days[st.di];
    if(c==='day'){
      if(initial)build(cols.day,st.days.map(function(d){return d.label;}),st.di);
      var ap=sel.h>=12?'PM':'AM';st.aps=apOpts(day);st.ai=Math.max(0,st.aps.indexOf(ap));
      build(cols.ap,st.aps,st.ai);c='ap';
    }
    if(c==='ap'){
      st.hrs=hrOpts(day,st.aps[st.ai]);var hi=st.hrs.indexOf(sel.h);
      if(hi<0){var h12=sel.h%12;hi=idxOf(st.hrs,function(h){return h%12===h12;});}
      st.hi=Math.max(0,hi);build(cols.hr,st.hrs.map(function(h){return String(h%12||12);}),st.hi);c='hr';
    }
    if(c==='hr'){
      st.mis=miOpts(day,st.hrs[st.hi]);st.mi=Math.max(0,st.mis.indexOf(sel.mi));
      build(cols.mi,st.mis.map(function(m){return (m<10?'0':'')+m;}),st.mi);
    }
    readSel();
  }
  function readSel(){
    var day=st.days[st.di];
    sel={y:day.y,m:day.m,d:day.d,h:st.hrs[st.hi],mi:st.mis[st.mi]};
    var ms=B2.wallToUtc(sel.y,sel.m,sel.d,sel.h,sel.mi,z);
    var pick=mode==='arrive'?ms-routeS*1000:ms,arr=mode==='arrive'?ms:(routeS?ms+routeS*1000:null);
    var lat=zl().lat,lng=zl().lng;
    sum.innerHTML=mode==='arrive'
      ?'<div class="b2-wrow"><span>'+esc(t('arrival'))+'</span><b>'+esc(dayLabel(arr)+' · '+B2.fmtTime(arr,lat,lng))+'</b></div><div class="b2-wrow"><span>'+esc(t('pickup'))+'</span><b>'+esc(B2.fmtTime(pick,lat,lng))+'</b></div>'
      :'<div class="b2-wrow"><span>'+esc(t('pickup'))+'</span><b>'+esc(dayLabel(pick)+' · '+B2.fmtTime(pick,lat,lng))+'</b></div>'+(arr?'<div class="b2-wrow"><span>'+esc(t('arrivalApprox'))+'</span><b>'+esc(B2.fmtTime(arr,lat,lng))+'</b></div>':'');
    return {pick:pick,arr:arr};
  }
  function settle(c){
    var col=cols[c],idx=Math.round(col.scrollTop/IH),key={day:'di',ap:'ai',hr:'hi',mi:'mi'}[c],arr={day:st.days,ap:st.aps,hr:st.hrs,mi:st.mis}[c];
    idx=Math.max(0,Math.min(arr.length-1,idx));
    if(idx===st[key]){mark(col,idx);return;}
    st[key]=idx;mark(col,idx);
    if(c==='day'){var ap=st.aps[st.ai];var d=st.days[st.di];st.aps=apOpts(d);st.ai=Math.max(0,st.aps.indexOf(ap));build(cols.ap,st.aps,st.ai);rebuildFrom('ap');}
    else if(c==='ap')rebuildFrom('ap');
    else if(c==='hr'){sel.h=st.hrs[st.hi];rebuildFrom('hr');}
    else readSel();
  }
  Object.keys(cols).forEach(function(c){
    var col=cols[c],tm=0;
    if('onscrollend' in window)col.addEventListener('scrollend',function(){settle(c);});
    else col.addEventListener('scroll',function(){clearTimeout(tm);tm=setTimeout(function(){settle(c);},120);},{passive:true});
    col.addEventListener('click',function(e){var it=e.target.closest('.b2-wi');if(!it)return;col.scrollTo({top:+it.getAttribute('data-i')*IH,behavior:RM?'auto':'smooth'});});
    col.addEventListener('keydown',function(e){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();col.scrollBy({top:e.key==='ArrowDown'?IH:-IH,behavior:RM?'auto':'smooth'});}});
  });
  fromSel();
  v.addEventListener('click',function(e){
    var tb=e.target.closest('[data-m]');
    if(tb){var m=tb.getAttribute('data-m');if(m==='arrive'&&!routeS){B2.toast(t('arriveNeedsRoute'));return;}if(m!==mode){S.whenMode=m;renderWhen(next);}return;}
    var a=e.target.closest('[data-a]');if(!a)return;
    if(a.getAttribute('data-a')==='now'){S.when=null;S.whenWall=null;S.whenArrive=null;next();return;}
    var r=readSel(),e0=earliestMs();
    if(r.pick<e0-1000){B2.toast(t('timePassed'),'err');renderWhen(next);return;}
    S.when=r.pick;S.whenArrive=mode==='arrive'?r.arr:null;
    /* el reloj de pared que eligió el pasajero en la recogida: eso va al servidor */
    var wp=B2.parts(r.pick,z);S.whenWall={y:wp.y,m:wp.m,d:wp.d,h:wp.h,mi:wp.mi};
    next();
  });
  if(S.route)showRoute({animate:false});
}

/* ── paso 7: pago ─────────────────────────────────────────────────── */
var _stripeP=null,_stripe=null,_payReq=null,_canPay=null,_cardPm=null,_pendingCs=null,_walletCtx=null;
function loadStripe(){
  if(_stripeP)return _stripeP;
  _stripeP=new Promise(function(res,rej){
    if(window.Stripe){res(window.Stripe);return;}
    var s=document.createElement('script');s.src='https://js.stripe.com/v3/';s.async=true;
    s.onload=function(){res(window.Stripe);};s.onerror=function(){_stripeP=null;rej(new Error('stripe'));};
    document.head.appendChild(s);
  }).then(function(St){
    if(!_stripe)_stripe=St(CFG.stripe);
    if(!_payReq){
      try{
        _payReq=_stripe.paymentRequest({country:'US',currency:'usd',total:{label:'Cruise Ride',amount:100},requestPayerName:true,requestPayerEmail:true});
        /* Apple Pay / Google Pay SOLO si Stripe confirma que este navegador y
           este dominio pueden pagar (AGENTS.md trampa #2) */
        _canPay=_payReq.canMakePayment().then(function(r){return r||null;}).catch(function(){return null;});
        _payReq.on('paymentmethod',onWalletPm);
        _payReq.on('cancel',function(){S.busy=false;_pendingCs=null;_walletCtx=null;setBusy(false);});
      }catch(e){_canPay=Promise.resolve(null);}
    }
    return _stripe;
  });
  return _stripeP;
}
function preloadStripe(){
  var go=function(){loadStripe().catch(function(){});};
  if(window.requestIdleCallback)requestIdleCallback(go,{timeout:3000});else setTimeout(go,800);
}
/* modo prueba: toda cuenta que el SERVIDOR marca de prueba (test_mode, los
   pasajeros de TEST_MODE_RIDER_IDS: la de Apple, la del dueño y las que se
   agreguen), además de los dos correos de siempre. Antes solo esos dos
   correos: las demás cuentas de prueba no veían cómo pagar sin tarjeta. El
   servidor decide de todos modos: sin esa marca exige la retención. */
function isTestAllowed(){
  try{var u=JSON.parse(lsGet('vr_au')||'null')||{},em=String(u.email||'').trim().toLowerCase();return u.test_mode===true||em==='josmash31@gmail.com'||em==='applereview@cruiseinride.com';}catch(_){return false;}
}
function choosePay(p){
  S.pay=p;
  /* como book.html: se recuerda el método elegido en la cuenta (sin esperar) */
  if(B2.token()&&p.type!=='test')B2.api('/auth/web/set-default-payment',{method:'POST',auth:'user',body:{method_type:p.type,display_name:p.label}}).catch(function(){});
}
function renderPay(){
  S.step=7;_render=function(){renderPay();};
  var q=qFor(S.tier),pr=qPromo(q),c=selCents();
  var rows='';
  if(_cardPm)rows+=payRow('card',payIcon({type:'card',brand:_cardPm.brand}),_cardPm.label,_cardPm.exp?t('expires',{d:_cardPm.exp}):'');
  rows+='<div data-wallets></div>';
  if(isTestAllowed())rows+=payRow('test','<span class="b2-brand b2-brand--dark">🧪</span>',t('testPay'),t('testPaySub'));
  var h='<div class="b2-scroll">'+head(t('payTitle'),true)+
    (pr?'<div class="b2-card b2-okcard"><b>✓ '+esc(t('promoApplied'))+'</b><div class="b2-sub">'+esc(pr.kind==='free'?t('promoFree'):t('promoThis',{amt:pr.kind==='amount'?moneyShort(pr.off):pr.label.replace('−','')}))+'</div></div>':'')+
    '<div class="b2-sec">'+esc(t('payMethods'))+'</div>'+
    '<div class="b2-payl">'+rows+'</div>'+
    '<button type="button" class="b2-li b2-addcard" data-a="add"><i class="gold">'+IC.plus+'</i><span><b class="gold">'+esc(t('addCard'))+'</b></span></button>'+
    '<div class="b2-cf" hidden></div>'+
    '<div class="b2-rnwrap">'+noteRow()+'</div>'+
    '<div class="b2-note">'+esc(t('holdNote'))+'</div>'+
  '</div><div class="b2-foot"><button type="button" class="b2-btn" data-a="go"'+(S.pay&&q?'':' disabled')+'>'+esc(q?t('reserveCta',{p:qFree(q)?t('free'):money(c)}):t('loading'))+'</button></div>';
  var v=B2._setView(h,{full:true,back:function(){renderChoose();}});
  markPay(v);
  v.addEventListener('click',function(e){
    var r=e.target.closest('[data-pay]');
    if(r){
      var ty=r.getAttribute('data-pay');
      if(ty==='card'&&_cardPm)choosePay({type:'card',brand:_cardPm.brand,last4:_cardPm.last4,label:_cardPm.label});
      else if(ty==='apple_pay')choosePay({type:'apple_pay',label:'Apple Pay'});
      else if(ty==='google_pay')choosePay({type:'google_pay',label:'Google Pay'});
      else if(ty==='test')choosePay({type:'test',label:t('testPay')});
      markPay(v);var b=$('[data-a="go"]',v);if(b&&qFor(S.tier))b.disabled=false;
      return;
    }
    var a=e.target.closest('[data-a]');if(!a)return;
    if(a.getAttribute('data-a')==='add')openCardForm(v);
    else if(a.getAttribute('data-a')==='note')renderNote(function(){renderPay();});
    else if(a.getAttribute('data-a')==='go')reserve();
  });
  loadStripe().then(function(){return _canPay;}).then(function(r){
    var w=$('[data-wallets]',v);if(!w||!r)return;
    var hh='';
    if(r.applePay)hh+=payRow('apple_pay',payIcon({type:'apple_pay'}),'Apple Pay','');
    if(r.googlePay)hh+=payRow('google_pay',payIcon({type:'google_pay'}),'Google Pay','');
    if(hh){w.outerHTML=hh;markPay(v);}
  }).catch(function(){});
  if(!q)fetchQuote().then(function(){if(S.step===7)renderPay();}).catch(function(){});
}
function payRow(type,icon,label,sub){
  return '<button type="button" class="b2-li b2-payrow" data-pay="'+type+'"><i class="b2-pi">'+icon+'</i><span><b>'+esc(label)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</span><span class="b2-radio"></span></button>';
}
function markPay(v){$$('[data-pay]',v).forEach(function(r){var on=!!(S.pay&&S.pay.type===r.getAttribute('data-pay'));r.classList.toggle('is-on',on);$('.b2-radio',r).classList.toggle('on',on);});}
var _cf=null;
function openCardForm(v){
  var box=$('.b2-cf',v);if(!box)return;
  box.hidden=false;
  box.innerHTML='<div class="b2-cf-f"><label>'+esc(t('cardNumber'))+'</label><div class="b2-cf-in" data-cf="num"></div></div>'+
    '<div class="b2-cf-2"><div class="b2-cf-f"><label>'+esc(t('cardExp'))+'</label><div class="b2-cf-in" data-cf="exp"></div></div><div class="b2-cf-f"><label>CVC</label><div class="b2-cf-in" data-cf="cvc"></div></div></div>'+
    '<div class="b2-cf-2"><div class="b2-cf-f"><label>'+esc(t('cardZip'))+'</label><input class="b2-cf-in" data-cf="zip" inputmode="numeric" autocomplete="postal-code" maxlength="10"></div><div class="b2-cf-f"><label>'+esc(t('cardCountry'))+'</label><select class="b2-cf-in" data-cf="country"><option value="US">United States</option><option value="PR">Puerto Rico</option><option value="CA">Canada</option><option value="MX">México</option></select></div></div>'+
    '<div class="b2-cf-err" role="alert"></div>'+
    '<button type="button" class="b2-btn b2-btn--sm" data-cf="add" disabled>'+esc(t('saveCard'))+'</button>';
  box.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});
  loadStripe().then(function(stripe){
    var style={base:{fontSize:'16px',color:'#fff',fontFamily:'Inter, system-ui, sans-serif','::placeholder':{color:'#7d7d88'}},invalid:{color:'#ff6b6b'}};
    var els=stripe.elements({locale:EN?'en':'es'});
    var num=els.create('cardNumber',{style:style,showIcon:true}),exp=els.create('cardExpiry',{style:style}),cvc=els.create('cardCvc',{style:style});
    num.mount($('[data-cf="num"]',box));exp.mount($('[data-cf="exp"]',box));cvc.mount($('[data-cf="cvc"]',box));
    var ok={num:false,exp:false,cvc:false},zip=$('[data-cf="zip"]',box),add=$('[data-cf="add"]',box),err=$('.b2-cf-err',box);
    function upd(){add.disabled=!(ok.num&&ok.exp&&ok.cvc&&zip.value.trim().length>=3);}
    [['num',num],['exp',exp],['cvc',cvc]].forEach(function(p){p[1].on('change',function(ev){ok[p[0]]=!!ev.complete;err.textContent=ev.error?ev.error.message:'';upd();});});
    zip.addEventListener('input',upd);
    add.addEventListener('click',function(){
      add.disabled=true;var old=add.textContent;add.textContent=t('processing');
      /* igual que book.html: createPaymentMethod con código postal y país */
      stripe.createPaymentMethod({type:'card',card:num,billing_details:{address:{postal_code:zip.value.trim(),country:$('[data-cf="country"]',box).value}}}).then(function(res){
        add.textContent=old;
        if(res.error){err.textContent=res.error.message||t('payErr');upd();return;}
        var c=res.paymentMethod.card||{},brand=c.brand||'card';
        var nice=brand==='card'?t('cardWord'):brand.charAt(0).toUpperCase()+brand.slice(1);
        _cardPm={id:res.paymentMethod.id,brand:brand,last4:c.last4||'',exp:c.exp_month?(('0'+c.exp_month).slice(-2)+'/'+String(c.exp_year).slice(-2)):'',label:nice+' •••• '+(c.last4||'')};
        choosePay({type:'card',brand:brand,last4:_cardPm.last4,label:_cardPm.label});
        renderPay();
      }).catch(function(){add.textContent=old;upd();err.textContent=t('netErr');});
    });
    _cf={num:num};
  }).catch(function(){box.innerHTML='<div class="b2-cf-err">'+esc(t('cardLoadErr'))+'</div>';});
}

/* ── reservar: mismas llamadas y en el mismo orden que book.html ──── */
function setBusy(on){
  var b=$('[data-a="go"]',B2.panel);if(!b)return;
  b.disabled=!!on;b.textContent=on?t('processing'):ctaLabel();
}
function rideData(){
  var q=qFor(S.tier),free=qFree(q),cents=free?0:((q&&q.cents>0)?q.cents:0);
  var pp=S.when?(S.whenWall||B2.parts(S.when,zone())):null;
  var date=pp?pp.y+'-'+('0'+pp.m).slice(-2)+'-'+('0'+pp.d).slice(-2):'',time=pp?('0'+pp.h).slice(-2)+':'+('0'+pp.mi).slice(-2):'';
  return {cents:cents,is_free:free,quote_id:(q&&qId(q))||null,quote_token:(q&&q.quote_token)||null,vehicle:S.tier,
    metadata:{trip_type:S.tier.toLowerCase(),pickup:addrOf(S.pickup,'pickup'),dropoff:addrOf(S.dropoff,'dropoff'),payment_method:S.pay?S.pay.type:null,date:date,time:time}};
}
/* dirección que viaja al servidor; un extremo aeropuerto se escribe como la
   app lo escribe: "MIA · Terminal D (North) — American Airlines" */
function addrOf(p,which){
  if(!p)return '';
  var a=S.airport;
  if(p.airport&&a&&a.code===p.airport&&((which==='dropoff'&&a.side==='to')||(which==='pickup'&&a.side==='from')))
    return a.code+(a.terminal?' · '+a.terminal:'')+(a.airline?' — '+a.airline:(a.name?' — '+a.name:''));
  if(p.port&&S.port&&!S.port.skip&&((which==='dropoff')===(S.port.side==='to')))return portTitle()+(S.port.airline?' — '+S.port.airline:'');
  if(p.current)return p.address||'';
  if(p.kind==='poi'&&p.name&&String(p.address||'').indexOf(p.name)!==0)return p.name+', '+p.address;
  return p.address||p.name||'';
}
function reserve(){
  if(S.busy)return;
  if(isDriver()){renderDriverBlock();return;}
  if(!isMember()){renderAuthGate();return;}
  if(vfGate(function(){renderChoose({instant:true});}))return;
  var d=rideData();
  /* antes de CUALQUIER retención: con "solo reservas" no hay viaje para
     ahora, y una reserva lleva ≥1 hora (book.html ~L9904) */
  if(S.resOnly!==false&&!S.when){B2.toast(t('resOnlyToast'));renderWhen(function(){renderChoose();});return;}
  if(S.when&&S.when<Date.now()+LEAD*60000-60000){B2.toast(t('leadToast'),'err');renderWhen(function(){renderChoose();});return;}
  if(!qFor(S.tier)){B2.toast(t('priceErr'),'err');return;}
  if(d.is_free&&d.quote_id&&d.cents===0){S.pay={type:'free',label:t('free')};createBooking(null);return;}
  if(d.cents<=0){B2.toast(t('priceErr'),'err');return;}
  if(!S.pay||(S.pay.type==='card'&&!_cardPm)){renderPay();return;}
  var ty=S.pay.type;
  if(ty==='test'){if(!isTestAllowed())return;createBooking(null);return;}
  if(ty==='card'){payCard(d);return;}
  if(ty==='apple_pay'||ty==='google_pay'){payWallet(d);return;}
}
function intentBody(d){
  return {amount:d.cents,currency:'usd',description:'Cruise '+d.vehicle+' Ride',metadata:d.metadata,quote_token:d.quote_token,user_token:B2.token()||null};
}
function payCard(d){
  if(!_cardPm){B2.toast(t('addCardFirst'),'err');return;}
  S.busy=true;setBusy(true);
  var pi=null;
  loadStripe().then(function(stripe){
    return B2.api('/payments/web/create-intent',{method:'POST',body:intentBody(d)}).then(function(data){
      if(!data||!data.client_secret)throw new Error((data&&data.detail)||'Intent error');
      return stripe.confirmCardPayment(data.client_secret,{payment_method:_cardPm.id});
    });
  }).then(function(res){
    if(!res)return;
    if(res.error){S.busy=false;payFailed(res.error);return;}
    pi=res.paymentIntent.id;
    createBooking(pi);
  }).catch(function(e){S.busy=false;payFailed(e);});
}
function payWallet(d){
  if(!_payReq){B2.toast(t('payErr'),'err');return;}
  S.busy=true;setBusy(true);_pendingCs=null;
  var lbl='Cruise '+d.vehicle+' Ride',items=[];
  if(d.metadata.pickup)items.push({label:t('from')+(d.metadata.pickup.length>34?d.metadata.pickup.slice(0,34)+'…':d.metadata.pickup),amount:0});
  if(d.metadata.dropoff)items.push({label:t('to')+(d.metadata.dropoff.length>34?d.metadata.dropoff.slice(0,34)+'…':d.metadata.dropoff),amount:0});
  if(S.when){var w=whenLabel(S.when);lbl+=' · '+w;items.push({label:t('when')+w,amount:0});}
  items.push({label:d.vehicle+' Ride',amount:d.cents});
  _payReq.update({total:{label:lbl,amount:d.cents},displayItems:items});
  _walletCtx={d:d};
  /* show() DENTRO del gesto del click (Safari cancela la hoja tras un await);
     el intent se pide en paralelo y el handler espera el client_secret */
  try{var sh=_payReq.show();if(sh&&sh.catch)sh.catch(function(){});}catch(e){S.busy=false;payFailed({message:t('payErr')});return;}
  B2.api('/payments/web/create-intent',{method:'POST',body:intentBody(d)}).then(function(data){
    if(!data||!data.client_secret)throw new Error((data&&data.detail)||'Intent error');
    _pendingCs=data.client_secret;
  }).catch(function(e){S.busy=false;_walletCtx=null;payFailed(e);});
}
function onWalletPm(ev){
  var tries=0;
  (function wait(){
    if(_pendingCs){
      var cs=_pendingCs;
      _stripe.confirmCardPayment(cs,{payment_method:ev.paymentMethod.id},{handleActions:false}).then(function(res){
        if(res.error){ev.complete('fail');S.busy=false;payFailed(res.error);return;}
        ev.complete('success');
        var pid=res.paymentIntent.id;
        if(res.paymentIntent.status==='requires_action'){
          _stripe.confirmCardPayment(cs).then(function(r2){if(r2.error){S.busy=false;payFailed(r2.error);}else createBooking(pid);}).catch(function(e2){S.busy=false;payFailed(e2);});
        }else createBooking(pid);
      }).catch(function(err){try{ev.complete('fail');}catch(_){}S.busy=false;payFailed(err);});
      return;
    }
    if(++tries>40){try{ev.complete('fail');}catch(_){}S.busy=false;payFailed({message:t('payTimeout')});return;}
    setTimeout(wait,250);
  })();
}
function payFailed(err){
  setBusy(false);_pendingCs=null;
  var m=(err&&(err.message||err.code))||t('payErr');
  B2.toast(m,'err');
}
function guest(){try{var g=JSON.parse(lsGet('vr_guest_info')||'null');return g&&typeof g==='object'?g:null;}catch(_){return null;}}
function createBooking(piId){
  S.busy=true;setBusy(true);
  var d=rideData(),gi=guest(),a=S.airport,note=cleanNote(S.riderNote);
  var body={
    pickup:{address:d.metadata.pickup,lat:S.pickup?S.pickup.lat:null,lng:S.pickup?S.pickup.lng:null},
    dropoff:{address:d.metadata.dropoff,lat:S.dropoff?S.dropoff.lat:null,lng:S.dropoff?S.dropoff.lng:null},
    vehicle_type:d.vehicle,amount_cents:d.cents,currency:'usd',payment_method:S.pay?S.pay.type:null,quote_token:d.quote_token,quote_id:d.quote_id||null,hours:0,
    scheduled_date:d.metadata.date||null,scheduled_time:d.metadata.time||null,
    is_airport:!!a&&!a.lab,airport_code:a&&!a.lab?a.code:null,terminal:a?a.terminal:(S.port?S.port.terminal:null),
    pickup_zone:a?(a.airline||null):(S.port?S.port.airline:null),flight_number:a&&a.flight?a.flight:null,
    trip_type:'ride',payment_intent_id:piId||null,
    user_token:B2.token()||null,
    rider_first_name:gi?gi.first_name:null,rider_last_name:gi?gi.last_name:null,rider_email:gi?gi.email:null,rider_phone:gi?gi.phone:null,
    contact_name:gi?(gi.first_name+' '+gi.last_name):null,contact_phone:gi?gi.phone:null,
    /* el vuelo y la nota del pasajero, cada uno en su línea, y la nota además
       sola en rider_note. Hoy /bookings/web/create no lee ninguno de los dos
       (la nota se guarda con sendNote justo después); quedan listos para
       cuando el servidor los tome al crear */
    notes:[a&&a.flight?('Flight: '+a.flight):'',note].filter(Boolean).join('\n'),
    rider_note:note||null
  };
  /* Reserva: SIN la clave scheduled_at — el servidor lee fecha + hora como el
     reloj del lugar de recogida y resuelve la zona él mismo (regla #68/#99).
     Viaje para ahora: scheduled_at null y sin fecha/hora. */
  if(!S.when){body.scheduled_at=null;body.scheduled_date=null;body.scheduled_time=null;}
  body.visitor=visitorId();
  B2.api('/bookings/web/create',{method:'POST',body:body}).then(function(data){
    S.busy=false;
    if(!data||!data.booking_id)throw Object.assign(new Error((data&&(data.detail||data.error))||'booking_failed'),{status:0});
    S.riderNote='';   /* la nota era de ESTA reserva */
    /* la reserva ya existe: la nota se escribe antes de mostrarla (la página
       del viaje la lee en su primera consulta), sin esperar más de 4 s */
    var shown=false,show=function(){if(shown)return;shown=true;onBooked(data,d);};
    if(!note){show();return;}
    setTimeout(show,4000);
    sendNote(data,note,0).then(show,function(){show();B2.toast(t('rnoteLost'),'err');});
  }).catch(function(e){
    S.busy=false;setBusy(false);
    if(e&&e.message==='verification_required'){VF.known=false;vfGate(function(){renderChoose({instant:true});});return;}
    var hadPay=!!piId||(S.pay&&S.pay.type!=='test'&&S.pay.type!=='free');
    if(hadPay)renderBookErr({message:e&&e.message,status:(e&&e.status)||0,pi:piId});
    else B2.toast((e&&e.message)||t('bookErr'),'err');
  });
}
/* La nota del pasajero en la reserva recién creada. /bookings/web/create no
   lee `notes` (escribe solo su línea "Web booking — …"), así que se guarda con
   el mismo POST …/rider-note de la página del viaje y la misma prueba (la
   llave de esta reserva o la sesión): reemplaza solo las palabras del
   pasajero y la espeja al conductor. Tres intentos; un rechazo (4xx) no se
   repite. */
function sendNote(data,note,n){
  var body={note:note},tk=B2.token();
  if(tk)body.user_token=tk;
  if(data.access_key)body.access_key=String(data.access_key);
  return B2.api('/bookings/web/'+encodeURIComponent(data.booking_id)+'/rider-note',{method:'POST',body:body}).catch(function(e){
    var st=(e&&e.status)||0;
    if(n>=2||(st>=400&&st<500))throw e;
    return new Promise(function(r){setTimeout(r,700*(n+1));}).then(function(){return sendNote(data,note,n+1);});
  });
}
function onBooked(data,d){
  var q=qFor(S.tier),hadPromo=!!qPromo(q);
  var a=S.airport;
  var srvAt=data&&data.scheduled_at&&isFinite(Date.parse(data.scheduled_at))?Date.parse(data.scheduled_at):null;
  if(S.when&&srvAt)S.when=srvAt;   /* la hora que resolvió el servidor manda */
  var rec={id:data.booking_id,ts:Date.now(),scheduled_at:S.when?new Date(S.when).toISOString():null,
    pickup:d.metadata.pickup,dropoff:d.metadata.dropoff,vehicle:S.tier,tier:TIER[S.tier]?TIER[S.tier].tier:'',
    dist_mi:S.route?Math.round(S.route.meters/1609.344*10)/10:null,dur_min:S.route?Math.ceil(S.route.seconds/60):null,
    pickup_lat:S.pickup.lat,pickup_lng:S.pickup.lng,dropoff_lat:S.dropoff.lat,dropoff_lng:S.dropoff.lng,
    /* la llave de ESTA reserva (servidor 2026-12-16): con ella trip.js lee el
       código de recogida y cambia la nota; solo vive en este navegador */
    access_key:data.access_key||null};
  /* mismo formato que book.html: la página vieja también lo reabre */
  lsSet('vr_active_booking',JSON.stringify(rec));
  if(hadPromo){lsDel(promoKey()||'_');_promo={uid:null,val:undefined,busy:false,failed:false};}
  addRecent(S.pickup);addRecent(S.dropoff);
  S.quote=null;  /* la cotización usada queda consumida */
  /* correo de confirmación de reserva (book.html _vrSendSchedConfirm: solo si
     hay correo de invitado guardado) */
  var gi=guest();
  if(S.when&&gi&&gi.email){
    B2.api('/emails/web/sched-confirm',{method:'POST',body:{to_email:String(gi.email).trim().toLowerCase(),to_name:(gi.first_name||'').trim()||'Guest',vehicle:S.tier,pickup:d.metadata.pickup,dropoff:d.metadata.dropoff,scheduled_when:whenLabel(S.when),price:money(d.cents),booking_id:data.booking_id}}).catch(function(){});
  }
  var booking={};for(var k in data)booking[k]=data[k];
  booking.id=data.booking_id;
  booking.pickup={lat:S.pickup.lat,lng:S.pickup.lng,address:d.metadata.pickup,name:place2(S.pickup)[0]};
  booking.dropoff={lat:S.dropoff.lat,lng:S.dropoff.lng,address:d.metadata.dropoff,name:place2(S.dropoff)[0]};
  booking.scheduled_at=rec.scheduled_at;booking.vehicle_type=S.tier;booking.amount_cents=d.cents;
  booking.airline=a?a.airline:null;booking.airport_code=a?a.code:null;booking.terminal=a?a.terminal:null;
  booking.route=S.route?{coords:S.route.coords,meters:S.route.meters,seconds:S.route.seconds}:null;
  booking.route_coords=S.route?S.route.coords:null;booking.dist_mi=rec.dist_mi;booking.dur_min=rec.dur_min;
  booking.ts=rec.ts;booking.vehicle=tierName(S.tier);
  booking.payment_label=S.pay?S.pay.label:null;
  if(S.when)renderDone(booking);
  else handoff(booking);
}
function renderBookErr(err){
  var st=err.status||0,why=String(err.message||''),refused=st>=400&&st<500&&why&&why.indexOf('HTTP ')!==0;
  var msg=t('bookErrMoney');
  if(refused){
    var r;
    if(/solo puedes reservar|only book ahead/i.test(why))r=t('errResOnly');
    else if(/price changed/i.test(why))r=t('errPrice');
    else if(/address/i.test(why))r=t('errAddress');
    else if(/sign in|signed-in/i.test(why))r=t('errSignIn');
    else if(st===402)r=t('errVerify');
    else r=t('errGeneric');
    msg=r+(st===402?'':' '+t('errReleased'));
  }
  var h='<div class="b2-scroll">'+head(t('bookErrTitle'),true)+
    '<div class="b2-empty b2-empty--err"><span class="b2-empty__ic">!</span><b>'+esc(t('bookErrTitle'))+'</b><p>'+esc(msg)+'</p>'+
    (err.pi?'<div class="b2-ref"><small>'+esc(t('refCode'))+'</small><code>'+esc(err.pi)+'</code></div>':'')+'</div></div>'+
    '<div class="b2-foot"><a class="b2-btn" href="https://wa.me/18019091813" target="_blank" rel="noopener">'+esc(t('contactSupport'))+'</a><button type="button" class="b2-link" data-b2-back>'+esc(t('close'))+'</button></div>';
  B2._setView(h,{back:function(){S.quote=null;renderChoose();}});
}

/* ── paso 8: ¡Viaje reservado! ────────────────────────────────────── */
function renderDone(b){
  S.step=8;_render=null;
  var x=TIER[S.tier]||TIERS[0],pk=place2(S.pickup),dr=place2(S.dropoff),lat=S.pickup.lat,lng=S.pickup.lng;
  var arr=arriveMs();
  var h='<div class="b2-scroll b2-done">'+
    '<div class="b2-okc">'+IC.check+'</div>'+
    '<h1>'+esc(t('doneTitle'))+'</h1><div class="b2-sub">'+esc(t('doneSub'))+'</div>'+
    '<div class="b2-bigtime">'+esc(whenLabel(S.when))+'</div>'+(arr?'<div class="b2-sub">'+esc(t('arriveNote',{t:B2.fmtTime(arr,lat,lng)}))+'</div>':'')+
    '<div class="b2-card">'+rail(pk[0],pk[1],dr[0],dr[1])+'</div>'+
    '<div class="b2-card b2-donecar"><img src="'+tierImg(x.key)+'" alt="" width="640" height="240" decoding="async"><div><b>'+esc(tierName(x.key))+'</b><div class="b2-sub">'+esc(S.pay?S.pay.label:'')+'</div></div><b class="b2-donep">'+esc(b.amount_cents?money(b.amount_cents):t('free'))+'</b></div>'+
    '<div class="b2-searching"><span class="b2-dotb"></span><b>'+esc(t('searchingDriver'))+'</b></div>'+
  '</div><div class="b2-foot"><button type="button" class="b2-btn" data-a="ok">'+esc(t('done'))+'</button><a class="b2-link" href="'+esc(href('profile')+'#scheduled')+'">'+esc(t('myReservations'))+'</a></div>';
  var v=B2._setView(h,{back:null,half:true});
  $('[data-a="ok"]',v).addEventListener('click',function(){handoff(b);});
  showRoute({animate:false});
}

/* ── volver a empezar ─────────────────────────────────────────────── */
function resetFlow(){
  var g=S.gps;
  S.pickup=g?{lat:g.lat,lng:g.lng,address:g.address||'',sub:g.area||'',state:g.state||null,current:true}:null;
  S.dropoff=null;S.route=null;S.quote=null;S.quoteErr=false;S.when=null;S.whenWall=null;S.whenArrive=null;S.whenMode='depart';
  S.airport=null;S.port=null;S.seen={};S.tier='STANDARD';S.busy=false;S.riderNote='';
}
B2._home=function(){_resumed=false;resetFlow();closeConoce(true);B2.setFitPadding(null);renderHome();loadResv();};

/* el flujo sobrevive al viaje de ida y vuelta a auth (como vr_book_state) */
function saveFlow(){
  try{sessionStorage.setItem('b2_flow',JSON.stringify({ts:Date.now(),pickup:S.pickup,dropoff:S.dropoff,airport:S.airport,port:S.port||null,when:S.when,whenWall:S.whenWall,whenMode:S.whenMode,tier:S.tier,riderNote:S.riderNote||''}));}catch(_){}
}
function restoreFlow(){
  try{
    var o=JSON.parse(sessionStorage.getItem('b2_flow')||'null');sessionStorage.removeItem('b2_flow');
    if(!o||Date.now()-o.ts>6*3600e3||!o.pickup||!o.dropoff)return false;
    S.pickup=o.pickup;S.dropoff=o.dropoff;S.airport=o.airport||null;S.port=o.port||null;S.when=o.when&&o.when>Date.now()+LEAD*60000-60000?o.when:null;S.whenWall=S.when?(o.whenWall||null):null;S.whenMode=o.whenMode||'depart';S.tier=TIER[o.tier]?o.tier:'STANDARD';S.riderNote=cleanNote(o.riderNote);
    return true;
  }catch(_){return false;}
}

/* ── ubicación actual ─────────────────────────────────────────────── */
function locate(){
  if(!navigator.geolocation)return;
  S.locating=true;
  var best=Infinity,gotPrecise=false,geoAt=null,wid=null;
  function got(pos,precise){
    S.locating=false;
    var acc=pos.coords.accuracy>0?pos.coords.accuracy:9999;
    /* manda la lectura más precisa; una peor nunca reemplaza a una mejor */
    var firstPrecise=precise&&!gotPrecise&&acc<=60;
    if(!(acc<best*0.8||firstPrecise||best===Infinity))return;
    if(precise)gotPrecise=true;
    best=Math.min(best,acc);
    var g={lat:pos.coords.latitude,lng:pos.coords.longitude};
    if(S.gps&&geoAt&&km(geoAt,g)<0.02){g.address=S.gps.address;g.area=S.gps.area;g.state=S.gps.state;}
    S.gps=g;lsSet('b2_last_loc',JSON.stringify(g));
    var first=!S.pickup;
    if(first)S.pickup={lat:g.lat,lng:g.lng,address:g.address||'',sub:g.area||'',current:true};
    else if(S.pickup.current&&S.step===1&&!S.dropoff){S.pickup.lat=g.lat;S.pickup.lng=g.lng;}
    if(!g.address){
      geoAt={lat:g.lat,lng:g.lng};
      reverseGeocode(g.lat,g.lng).then(function(r){
        if(r){g.address=r.address;g.area=r.area;g.state=r.state;}
        if(S.pickup&&S.pickup.current&&S.pickup.lat===g.lat&&S.pickup.lng===g.lng){S.pickup.address=g.address||'';S.pickup.sub=g.area||'';S.pickup.state=g.state||null;}
        if(S.step===1)renderHome();
      });
    }
    if(S.step===1)renderHome();
    checkInstant();
    if(precise&&acc<=8)stop();
  }
  function stop(){if(wid!=null){try{navigator.geolocation.clearWatch(wid);}catch(_){ }wid=null;}}
  /* Primero la rápida (red, puede quedar a decenas de metros o ser de hace un
     rato) para no esperar. Luego se escucha al GPS medio minuto y se queda la
     lectura más precisa: la primera del GPS suele caer a una casa de
     distancia y se afina en los segundos siguientes (dueño 2026-12-25: "yo no
     estoy en esa ubicación, estoy en la primera casa"). */
  navigator.geolocation.getCurrentPosition(function(p){got(p,false);},function(){S.locating=false;if(S.step===1)renderHome();},{enableHighAccuracy:false,timeout:9000,maximumAge:60000});
  try{
    wid=navigator.geolocation.watchPosition(function(p){got(p,true);},function(){},{enableHighAccuracy:true,timeout:30000,maximumAge:0});
    setTimeout(stop,30000);
  }catch(_){
    navigator.geolocation.getCurrentPosition(function(p){got(p,true);},function(){},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  }
}

/* ── viaje activo al abrir la página (como book.html ~L6348-6510) ─── */
function bookingFromLocal(p,d){
  /* todo lo guardado pasa tal cual (trip.js guarda campos de más) */
  var b={};for(var k in p)b[k]=p[k];
  b.id=p.id;b.status=d&&d.status||null;b.server=d||null;b.scheduled_at=p.scheduled_at||null;
  b.vehicle_type=p.vehicle_type||p.vehicle||null;b.tier=p.tier||null;
  b.pickup={lat:p.pickup_lat,lng:p.pickup_lng,address:p.pickup||'',name:p.pickup_name||String(p.pickup||'').split(',')[0]};
  b.dropoff={lat:p.dropoff_lat,lng:p.dropoff_lng,address:p.dropoff||'',name:p.dropoff_name||String(p.dropoff||'').split(',')[0]};
  if(b.amount_cents==null)b.amount_cents=null;
  b.resumed=true;
  return b;
}
function readLocal(){try{var p=JSON.parse(lsGet('vr_active_booking')||'null');return p&&p.id?p:null;}catch(_){return null;}}
var _resumed=false;
function resume(p,d){if(_resumed)return;_resumed=true;handoff(bookingFromLocal(p,d));}
/* el viaje pasa a trip.js: este flujo se aparta (ninguna respuesta tardía
   — GPS, cotización — vuelve a pintar el panel encima del viaje) */
function handoff(b){
  S.step=9;_render=null;abortAc();clearTimeout(_qTimer);closeConoce(true);
  B2.setYou(null);setEta(false);B2.clearRoute('trip');
  B2.startTrip(b);
}
function adoptServer(trip){
  if(!trip||!trip.booking_id)return false;
  var st=String(trip.status||'').toLowerCase();
  if(st==='completed'||st==='cancelled'||st==='canceled')return false;
  try{var lc=JSON.parse(lsGet('vr_last_cancel')||'null');if(lc&&lc.id&&String(lc.id)===String(trip.booking_id)&&(Date.now()-(lc.ts||0))<10*60000)return false;}catch(_){}
  var rec={id:trip.booking_id,ts:Date.now(),scheduled_at:trip.scheduled_at||null,pickup:trip.pickup_address||'',dropoff:trip.dropoff_address||'',
    vehicle:trip.vehicle||trip.vehicle_name||'',tier:trip.tier||trip.vehicle_type||'',dist_mi:typeof trip.dist_mi==='number'?trip.dist_mi:null,dur_min:typeof trip.dur_min==='number'?trip.dur_min:null,
    pickup_lat:typeof trip.pickup_lat==='number'?trip.pickup_lat:null,pickup_lng:typeof trip.pickup_lng==='number'?trip.pickup_lng:null,
    dropoff_lat:typeof trip.dropoff_lat==='number'?trip.dropoff_lat:null,dropoff_lng:typeof trip.dropoff_lng==='number'?trip.dropoff_lng:null,
    /* abierto desde el servidor nunca es "¡Viaje reservado!" recién hecho */
    _fresh:false};
  if(trip.pickup_name)rec.pickup_name=trip.pickup_name;
  if(trip.dropoff_name)rec.dropoff_name=trip.dropoff_name;
  /* la aerolínea solo cuando el aeropuerto es el destino (trip.js la pone en el destino) */
  if(trip.airport_end==='dropoff'&&trip.airport_code){rec.airport_code=trip.airport_code;if(trip.airline)rec.airline=trip.airline;}
  lsSet('vr_active_booking',JSON.stringify(rec));
  resume(rec,trip);
  return true;
}
/* cuenta con sesión: el viaje activo puede venir de otro navegador
   (GET /auth/web/active-trip en Railway, como book.html) */
function serverActive(){
  if(!B2.token())return;
  var local=readLocal();
  B2.railway('/auth/web/active-trip').then(function(d){
    if(!d||d.active!==true||!d.trip||!d.trip.booking_id)return;
    if(S.step===9)return;   /* ya hay un viaje en pantalla */
    if(local&&String(local.id)===String(d.trip.booking_id)&&String(local.id)!==_skipLocal)return;
    adoptServer(d.trip);
  }).catch(function(){});
}

/* ── cabecera ─────────────────────────────────────────────────────── */
function paintHeader(){
  var a=$('#b2-acct');if(!a)return;
  var u=B2.user();
  if(B2.token()&&u){
    var ini=((u.first_name||'').charAt(0)+(u.last_name||'').charAt(0)).toUpperCase();
    a.innerHTML=(ini?'<span class="b2-ini">'+esc(ini)+'</span>':'')+esc(t('myAccount'));a.href=href('profile');
  }else{a.textContent=t('signIn');a.href=href('auth')+'?return='+encodeURIComponent(location.pathname);}
}
/* sesión iniciada/cerrada en otra pestaña: se repinta (evento, no sondeo) */
addEventListener('storage',function(e){if(e.key==='vr_at'||e.key==='vr_au'){paintHeader();S.quote=null;RV.list=null;RV.sig='';rerender();loadResv();}});
/* al volver a la pestaña se revisa que la hora elegida siga siendo válida */
document.addEventListener('visibilitychange',function(){if(!document.hidden&&S.step===6&&S.when&&S.when<earliestMs())rerender();});
/* y la lista de reservas, que pudo cambiar mientras tanto (soporte, el conductor) */
document.addEventListener('visibilitychange',function(){if(!document.hidden&&S.step!==9)loadResv();});

/* ── arranque ─────────────────────────────────────────────────────── */
/* Primero trip.js decide si reabre el viaje guardado (B2Trip.resume respeta
   la marca vr_last_cancel); solo si no, se muestra el paso 1 (o el flujo que
   volvió de auth). Después, con sesión, se pregunta por un viaje del servidor. */
/* Con sesión, la reserva guardada que falta más de una hora no se reabre
   sola (dueño 2026-12-26): se queda en "Tus reservas" del inicio. La que se
   acaba de reservar (2 min) sí. Un invitado no tiene esa tarjeta: sigue como
   siempre. */
var _skipLocal='';
function farReservation(p){
  if(!p||!p.scheduled_at)return false;
  var at=Date.parse(p.scheduled_at);if(!isFinite(at))return false;
  var ts=Number(p.ts)||0;
  if(ts&&Date.now()-ts<120000)return false;
  if(ts&&at-ts<3*60000)return false;   /* un viaje "para ahora" */
  return at-Date.now()>60*60000;
}
function boot(){
  if(_booted)return;_booted=true;
  var resumed=false,local=readLocal();
  if(isMember()&&farReservation(local))_skipLocal=String(local.id);
  else try{resumed=!!(window.B2Trip&&typeof B2Trip.resume==='function'&&B2Trip.resume());}catch(e){console.warn('[B2] B2Trip.resume',e);}
  if(resumed){S.step=9;_render=null;_resumed=true;}
  else if(prefillFromUrl()){}
  else if(restoreFlow())toCars();
  else renderHome();
  locate();
  if(!resumed){serverActive();loadResv();}
}
var _booted=false;
/* La portada cotiza y abre /book?pickup=…&pickupLat=…&dropoff=…&dropoffLat=…
   (home.js goToBooking): se llega directo a elegir carro con esas direcciones,
   como en la página vieja. Gana sobre un flujo guardado (es lo que el pasajero
   acaba de pedir) y se limpia de la barra para que recargar no lo repita. */
function prefillFromUrl(){
  try{
    var q=new URLSearchParams(location.search);
    if(!q.get('pickupLat')||!q.get('dropoffLat'))return false;
    var pl=+q.get('pickupLat'),pg=+q.get('pickupLng'),dl=+q.get('dropoffLat'),dg=+q.get('dropoffLng');
    if(![pl,pg,dl,dg].every(isFinite))return false;
    var mk=function(label,lat,lng){label=String(label||'');var parts=label.split(',');
      return {lat:lat,lng:lng,address:label,name:parts[0].trim(),sub:parts.slice(1).join(',').trim(),state:stateOfText(label)};};
    var p=mk(q.get('pickup'),pl,pg),d=mk(q.get('dropoff'),dl,dg);
    history.replaceState(null,'',location.pathname+location.hash);
    if(p.state&&!stateOk(p.state)){renderBlocked(p.state);return true;}
    var a=airportNear(p.lat,p.lng,4);p.airport=a?a.code:null;
    S.pickup=p;S.route=null;S.quote=null;rezoneWhen();addRecent(p);
    pickPlace('dropoff',d);
    return true;
  }catch(e){console.warn('[B2] prefill',e);return false;}
}
paintHeader();
if(window.B2Trip)boot();
else{
  addEventListener('b2trip:ready',boot,{once:true});
  /* si trip.js no llega, la reserva sigue funcionando */
  setTimeout(boot,2500);
}
/* para trip.js: la misma instancia de Stripe y las fotos de cada carro */
B2.stripe=function(){return loadStripe();};
B2.tierImage=function(k){
  var key=String(k||'').toUpperCase();
  var alias={VIP:'BLACK',BLACK:'BLACK',SUBURBAN:'BLACK',PREMIUM:'PREMIUM',SUV_XL:'PREMIUM',COMPACT:'COMPACT',COMFORT:'COMPACT',CAMRY:'COMPACT',STANDARD:'STANDARD',FUSION:'STANDARD'};
  if(key==='ELECTRIC_PRO')return CFG.stat+'/tiers/electric_pro.png';
  return tierImg(alias[key]||'STANDARD');
};
/* ── tocar un comercio del mapa = marcarlo como destino (dueño 2026-12-24) ──
   El toque no cambia nada por sí solo (un dedo que solo iba a mover el mapa
   no debe cambiar el viaje): abre una tarjetita con el nombre y "Ir aquí".
   Solo mientras se arma el viaje (inicio, ruta, elegir carro); nunca con el
   pin de "elegir en el mapa" activo, ni al pagar, ni con un viaje en curso. */
B2.mapReady.then(function(m){
  var pop=null;
  function busy(){
    try{if(window.B2Trip&&B2Trip.active&&B2Trip.active())return true;}catch(_){}
    var pin=document.getElementById('b2-centerpin');
    if(pin&&!pin.hidden)return true;
    return !(S.step===1||S.step===3||S.step===4);
  }
  function close(){if(pop){try{pop.remove();}catch(_){}pop=null;}}
  m.on('mouseenter','poi-label',function(){if(!busy())m.getCanvas().style.cursor='pointer';});
  m.on('mouseleave','poi-label',function(){m.getCanvas().style.cursor='';});
  m.on('click','poi-label',function(e){
    if(busy())return;
    var f=e.features&&e.features[0];if(!f||!f.properties||!f.properties.name)return;
    var c=f.geometry&&f.geometry.type==='Point'?f.geometry.coordinates:[e.lngLat.lng,e.lngLat.lat];
    var name=String(f.properties.name),cls=String(f.properties['class']||'');
    close();
    var box=document.createElement('div');box.className='b2-poi';
    var b=document.createElement('b');b.textContent=name;
    var go=document.createElement('button');go.type='button';go.className='b2-poi__go';go.textContent=t('poiGo');
    box.appendChild(b);box.appendChild(go);
    pop=new mapboxgl.Popup({className:'b2-poi-pop',closeButton:false,offset:16,maxWidth:'260px'}).setLngLat(c).setDOMContent(box).addTo(m);
    go.addEventListener('click',function(){
      if(go.disabled)return;
      go.disabled=true;go.textContent=t('poiFinding');
      reverseGeocode(c[1],c[0]).then(function(r){
        close();
        if(busy())return;
        var street=r&&r.address?r.address:'';
        pickPlace('dropoff',{lat:c[1],lng:c[0],name:name,
          address:street?(name+', '+street):name,
          sub:street||(r&&r.area)||'',state:r?r.state:null,kind:'poi',category:cls});
      });
    });
  });
  /* la tarjetita no sobrevive a un cambio de pantalla */
  m.on('movestart',function(e){if(e&&e.originalEvent)return;close();});
});
window.B2Flow={state:S,home:B2._home,toCars:toCars};
})();

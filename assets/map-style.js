/* Estilo del mapa "de noche" de Cruise, para la página de inicio.
   Es el MISMO código que usa la página de reservar (assets/book2/core.js:
   night + detail); si se cambia uno, cambiar el otro. Dueño 2026-12-24:
   "este mapa también actualízalo con lo que le hicimos al de book". */
(function(){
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

window.CruiseMapStyle={night:night,detail:detail};
})();

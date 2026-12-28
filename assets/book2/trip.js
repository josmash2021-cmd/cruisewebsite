/* Cruise · página de reservar nueva · el viaje después de reservar (B2Trip).
   Dibujos aprobados por el dueño 2026-12-16 (flow.html s=8…13 y la animación
   del carro): reserva esperando conductor, conductor asignado, en camino,
   llegó, en viaje y llegaste (calificar + propina), más cancelado / sin
   conductor.

   Fuente de verdad de los datos: lo que ya usa book.html (__vrTripShow,
   __vrSchedShow, _pollForDriver): GET /bookings/web/{id}/status (1,5 s en
   vivo, 5 s con la reserva esperando, 2 s buscando), GET|POST …/chat,
   POST …/cancel, …/stops, …/destination, …/rate, …/tip, …/rider-confirmed.
   El status no trae rumbo ni hora de la lectura del GPS: no se inventan. La
   placa sale del color de su estado con vehicle_plate_state (servidor
   2026-12-16). El código de recogida y la nota del pasajero solo llegan con
   prueba de que es SU viaje (POST …/status con user_token o con la llave de
   la reserva, access_key, que /bookings/web/create devuelve una vez y se
   guarda en vr_active_booking): se pide así hasta tenerlo, luego el sondeo
   vuelve al GET de siempre. Sin código queda "Ya estoy con mi conductor".

   Movimiento: puerto del motor del panel (live-motion-Cruise2026.js, regla
   #135): cada lectura se pega a la línea del conductor (Mapbox
   driving-traffic de él a la recogida / al destino), el carro avanza POR la
   línea con esquinas redondeadas de 12 m, como mucho 3 s más allá de la
   lectura esperada, nunca hacia atrás. El carro es un div movido con
   transform en el MISMO cuadro en que Mapbox pinta (evento render), así
   nunca se separa del mapa; la línea se recorta detrás de él con
   line-trim-offset (sin setData por cuadro). Un solo bucle: el del mapa,
   que solo pide cuadros mientras algo se mueve y se para con la pestaña
   oculta. */
(function(){
'use strict';
if(window.B2Trip)return;

var SUPPORT_WA='18019091813';
var STRIPE_PK='pk_live_51T8W4JIO4JMEXI8bqM5p5Q16jeIRiaiOmp1zgAiISQFx0v67Sl2HvGAOdNRC00JfCqwgF6T2VD9J6bjXjucmA3SG00Rwg6MHdk';
var TIP_MIN=100,TIP_MAX=10000;
var LS_KEY='vr_active_booking';

/* ══════════════ textos (es + en) ══════════════ */
var STR={
es:{
 resTitle:'Tu reserva',booked:'¡Viaje reservado!',bookedSub:'Te avisamos cuando un conductor lo tome.',
 left:'Faltan {t}',arriveApprox:'Llegada aprox. {t}',done:'Listo',
 searching:'Buscando conductor',searchingSub:'Te avisamos en cuanto un conductor acepte tu viaje.',
 yourDriver:'Tu conductor',assignedNote:'Tu conductor está confirmado. Te avisamos cuando vaya en camino.',
 freeCancel:'Cancela gratis hasta las {t}',freeCancelNow:'Puedes cancelar gratis antes de que empiece tu viaje',
 cancelRes:'Cancelar reserva',cancelRide:'Cancelar viaje',policy:'Ver política',
 cancelAskRes:'¿Cancelar esta reserva? Se libera la retención de tu tarjeta.',
 cancelAskRide:'¿Cancelar este viaje? Se libera la retención de tu tarjeta.',
 cancelAskFee:'¿Cancelar? Cancelar ahora cuesta {f}. Lo demás de la retención de tu tarjeta se libera.',
 cancelAskDist:'¿Cancelar este viaje? Cuesta {f}: tu conductor ya manejó {mi} mi hacia ti. Lo demás de la retención de tu tarjeta se libera.',
 cancelAskVip:'¿Cancelar este viaje? Cuesta {f}: tu conductor ya te espera, y en VIP se cobra el 60 % del viaje.',
 cancelMayCost:'Cancelar ahora puede tener un cargo',
 keep:'No, mantener',yesCancel:'Sí, cancelar',
 resCancelled:'Reserva cancelada. Retención liberada.',rideCancelled:'Viaje cancelado. Retención liberada.',
 cancelFail:'No se pudo cancelar. Intenta de nuevo.',cancelStarted:'Tu viaje ya empezó: ya no se puede cancelar.',
 enroute:'EN CAMINO',enrouteTitle:'{n} va en camino',arrivesIn:'Llega en {m}',pickupAt:'recogida {t}',
 chipEta:'Tu conductor llega en {m}',chipAt:'Llega a las {t}',
 arrived:'LLEGÓ',arrivedTitle:'Tu conductor llegó',waitsAt:'Te espera en {p}',
 freeWait:'Espera gratis',freeWaitSub:'{m} min sin costo para ti',driverWaiting:'Tu conductor te está esperando',
 waitDone:'Sal cuanto antes, tu conductor sigue esperando',
 early:'LLEGÓ TEMPRANO',earlyTitle:'Tu recogida es a las {t}',earlyNote:'Sal a esa hora. No se cobra nada por esperarte antes.',
 meet:'Ya estoy con mi conductor',meetSent:'Le avisamos a tu conductor.',meetFail:'No se pudo avisar al conductor. Llámalo.',
 intrip:'EN VIAJE',goingTo:'Vas a {p}',arriveAt:'Llegas a las {t} · {m}',chipTrip:'Llegas en {m}',chipTripAt:'A las {t}',
 pickedAt:'Recogido a las {t}',addStop:'+ Agregar parada',changeDest:'Cambiar destino',
 msg:'Mensaje',call:'Llamar',share:'Compartir',support:'Soporte',
 doneTitle:'Llegaste a {p}',thanks:'Gracias por viajar con Cruise',total:'Total',howWas:'¿Cómo te fue con {n}?',
 tip:'Propina',tipOther:'Otra',tipSub:'El 100% es para tu conductor',tipPh:'Monto en dólares',
 send:'Enviar',sendTip:'Enviar y dar {a}',notNow:'Ahora no',
 rateOk:'¡Gracias por calificar!',rateFail:'No se pudo enviar la calificación.',
 tipOk:'¡Gracias! {a} de propina para {n}.',tipFail:'No se pudo cobrar la propina.',tipMin:'La propina mínima es $1.',
 tipPayTitle:'Paga la propina',tipPay:'Pagar {a}',tipPaying:'Cobrando…',
 st1:'Malo',st2:'Regular',st3:'Bien',st4:'Muy bien',st5:'¡Excelente!',
 c_friendly:'Amable',c_clean:'Carro limpio',c_smooth:'Manejo suave',c_route:'Buena ruta',c_music:'Buena música',
 chatStart:'Escribe para empezar la conversación',chatCall:'Llamar',chatPh:'Escribe un mensaje…',chatEmpty:'Sin mensajes todavía. Escríbele a tu conductor.',chatLocked:'Para ver el chat, inicia sesión o ábrelo en el teléfono donde reservaste.',sendFail:'No se envió el mensaje. Intenta de nuevo.',online:'En línea',
 noPhone:'El conductor aún no compartió su teléfono.',
 shareTxt:'Voy en camino con CruiseInRide.',shareOk:'Datos del viaje copiados.',driverW:'Conductor',
 supTitle:'Seguridad y soporte',supContact:'Contactar soporte',supContactSub:'Te contestamos por WhatsApp',
 sup911:'Llamar al 911',sup911Sub:'Solo para emergencias',ask911:'¿Llamar al 911? Solo para emergencias reales.',yes911:'Llamar al 911',
 rcStopPh:'¿Dónde debe parar el conductor?',rcDestPh:'Nuevo destino…',rcStopFee:'Costo extra de la parada: {a}',
 rcDestUp:'El nuevo destino sube la tarifa {a}',rcDestDown:'El nuevo destino baja la tarifa {a}',rcConfirm:'Confirmar',
 rcStopOk:'Parada agregada. Tu conductor ya la ve.',rcDestOk:'Destino actualizado.',
 rcStopChat:'Parada enviada a tu conductor por el chat; el extra estimado es {a}.',
 rcDestChat:'Cambio de destino enviado a tu conductor por el chat; el ajuste estimado es {a}.',
 rcFail:'No se pudo aplicar el cambio. Llama a tu conductor.',rcNone:'Sin resultados. Prueba con otra dirección.',
 rcChatStop:'El pasajero agregó una parada: {p} (ajuste estimado {a})',rcChatDest:'El pasajero cambió el destino a: {p} (ajuste estimado {a})',
 meetChat:'El pasajero confirmó que ya está contigo.',
 bailed:'Tu conductor canceló. Buscando otro conductor…',
 cxTitle:'Tu viaje fue cancelado',cxBody:'Tu viaje fue cancelado. Te reembolsamos el total automáticamente. Para cualquier duda o pregunta, contacta a soporte.',
 ndTitle:'Sin conductor disponible',ndBody:'Lo sentimos, no encontramos conductor. Te reembolsamos el total. Intenta nuevamente.',
 retry:'Intentar de nuevo',close:'Cerrar',contact:'Contactar soporte',gone:'Esta reserva ya no existe.',
 ndResTitle:'Tu reserva ha sido cancelada',ndRideTitle:'Tu viaje ha sido cancelado',
 ndHold:'Liberamos la retención de tu tarjeta. Según tu banco, puede verse unos días como pendiente.',ndNoCharge:'No se hizo ningún cargo a tu tarjeta.',
 ndMailed:'Te enviamos los detalles a tu correo.',ndRebook:'Reservar de nuevo',
 ndRefund:'Te devolvimos el total a tu tarjeta. Según tu banco, puede tardar unos días en verse.',
 receipt:'Recibo',waybill:'Waybill',rcLoad:'Cargando…',rcFail:'No se pudo cargar. Toca para intentar de nuevo.',rcSign:'Inicia sesión con tu cuenta para ver tu recibo.',rcTotal:'Total',rcNotFinal:'El total puede cambiar hasta que termine el viaje.',rcPay:'Pago',rcDriver:'Conductor',rcTrip:'Viaje',
 rcP_held:'Retenido · se cobra al terminar',rcP_paid:'Cobrado',rcP_released:'Retención devuelta',rcP_refunded:'Reembolsado',rcP_partially_refunded:'Reembolso parcial',rcP_pending:'Procesando',rcP_failed:'Falló el cobro',rcP_not_paid:'Sin cobrar',
 rcS_live:'En curso',rcS_done:'Completado',rcS_res:'Reservado',rcS_cxl:'Cancelado',rcReq:'Pedido',rcPick:'Recogida',rcDrop:'Llegada',wbHint:'Es el documento del viaje. Muéstralo si un oficial lo pide.',
 back:'Atrás',plate:'PLACA',today:'Hoy',tomorrow:'Mañana',min:'min',h:'h',d:'d',pickup:'Recogida',dropoff:'Destino',supportHelp:'Hola, necesito ayuda con mi viaje',
 codeTitle:'Código de recogida',codeSub:'Díselo al conductor al subir.',
 note:'Nota para el conductor',noteEdit:'Editar',noteAdd:'Agregar',noteEmpty:'Agrega una nota para tu conductor',noteHint:'ej. Estoy en la entrada principal',
 noteSub:'Tu conductor la ve antes de recogerte.',noteSave:'Guardar',noteSaved:'Nota guardada. Tu conductor ya la ve.',
 noteFail:'No se pudo guardar la nota. Intenta de nuevo.',noteLate:'Tu viaje ya empezó: ya no se puede cambiar la nota.',
 otherRes:'Otra reserva'
},
en:{
 resTitle:'Your reservation',booked:'Ride reserved!',bookedSub:'We will let you know when a driver takes it.',
 left:'{t} to go',arriveApprox:'Approx. arrival {t}',done:'Done',
 searching:'Finding a driver',searchingSub:'We will let you know as soon as a driver accepts your ride.',
 yourDriver:'Your driver',assignedNote:'Your driver is confirmed. We will let you know when they are on the way.',
 freeCancel:'Cancel for free until {t}',freeCancelNow:'You can cancel for free before your ride starts',
 cancelRes:'Cancel reservation',cancelRide:'Cancel ride',policy:'View policy',
 cancelAskRes:'Cancel this reservation? The hold on your card will be released.',
 cancelAskRide:'Cancel this ride? The hold on your card will be released.',
 cancelAskFee:'Cancel? Cancelling now costs {f}. The rest of the hold on your card is released.',
 cancelAskDist:'Cancel this ride? It costs {f}: your driver has already driven {mi} mi toward you. The rest of the hold on your card is released.',
 cancelAskVip:'Cancel this ride? It costs {f}: your driver is already waiting, and on VIP 60% of the trip is charged.',
 cancelMayCost:'Cancelling now may have a charge',
 keep:'No, keep it',yesCancel:'Yes, cancel',
 resCancelled:'Reservation cancelled. Hold released.',rideCancelled:'Ride cancelled. Hold released.',
 cancelFail:'Could not cancel. Please try again.',cancelStarted:'Your ride has already started and can no longer be cancelled.',
 enroute:'ON THE WAY',enrouteTitle:'{n} is on the way',arrivesIn:'Arrives in {m}',pickupAt:'pickup {t}',
 chipEta:'Your driver arrives in {m}',chipAt:'Arrives at {t}',
 arrived:'ARRIVED',arrivedTitle:'Your driver has arrived',waitsAt:'Waiting for you at {p}',
 freeWait:'Free wait',freeWaitSub:'{m} min at no cost to you',driverWaiting:'Your driver is waiting for you',
 waitDone:'Head out now, your driver is still waiting',
 early:'ARRIVED EARLY',earlyTitle:'Your pickup is at {t}',earlyNote:'Head out at that time. Nothing is charged for waiting before then.',
 meet:"I'm with my driver",meetSent:'We let your driver know.',meetFail:'Could not reach your driver. Please call them.',
 intrip:'ON TRIP',goingTo:'Heading to {p}',arriveAt:'Arrive at {t} · {m}',chipTrip:'Arriving in {m}',chipTripAt:'At {t}',
 pickedAt:'Picked up at {t}',addStop:'+ Add stop',changeDest:'Change destination',
 msg:'Message',call:'Call',share:'Share',support:'Support',
 doneTitle:'You arrived at {p}',thanks:'Thanks for riding with Cruise',total:'Total',howWas:'How was your ride with {n}?',
 tip:'Tip',tipOther:'Other',tipSub:'100% goes to your driver',tipPh:'Amount in dollars',
 send:'Submit',sendTip:'Submit and tip {a}',notNow:'Not now',
 rateOk:'Thanks for rating!',rateFail:'Could not send the rating.',
 tipOk:'Thank you! {a} tip for {n}.',tipFail:'Could not charge the tip.',tipMin:'The minimum tip is $1.',
 tipPayTitle:'Pay the tip',tipPay:'Pay {a}',tipPaying:'Charging…',
 st1:'Poor',st2:'Below average',st3:'Average',st4:'Great',st5:'Excellent!',
 c_friendly:'Friendly',c_clean:'Clean car',c_smooth:'Smooth driving',c_route:'Great route',c_music:'Great music',
 chatStart:'Write to start the conversation',chatCall:'Call',chatPh:'Type a message…',chatEmpty:'No messages yet. Say hello to your driver.',chatLocked:'To see the chat, sign in or open it on the phone where you booked.',sendFail:'Message not sent. Please try again.',online:'Online',
 noPhone:'The driver has not shared a phone number yet.',
 shareTxt:'I am on my way with CruiseInRide.',shareOk:'Trip details copied.',driverW:'Driver',
 supTitle:'Safety & Support',supContact:'Contact support',supContactSub:'We answer on WhatsApp',
 sup911:'Call 911',sup911Sub:'Emergencies only',ask911:'Call 911? For real emergencies only.',yes911:'Call 911',
 rcStopPh:'Where should the driver stop?',rcDestPh:'New destination…',rcStopFee:'Extra charge for this stop: {a}',
 rcDestUp:'The new destination raises the fare by {a}',rcDestDown:'The new destination lowers the fare by {a}',rcConfirm:'Confirm',
 rcStopOk:'Stop added. Your driver can see it now.',rcDestOk:'Destination updated.',
 rcStopChat:'Stop sent to your driver via chat; the estimated extra is {a}.',
 rcDestChat:'Destination change sent to your driver via chat; the estimated adjustment is {a}.',
 rcFail:'Could not apply the change. Please call your driver.',rcNone:'No results. Try another address.',
 rcChatStop:'The rider added a stop: {p} (estimated adjustment {a})',rcChatDest:'The rider changed the destination to: {p} (estimated adjustment {a})',
 meetChat:'The rider confirmed they are with you now.',
 bailed:'Your driver cancelled. Finding you another driver…',
 cxTitle:'Your ride was cancelled',cxBody:'Your ride has been cancelled. Your payment has been refunded automatically. For any questions, please contact support.',
 ndTitle:'No driver available',ndBody:'Sorry, we couldn’t find a driver. Your payment was refunded. Please try again.',
 retry:'Try again',close:'Close',contact:'Contact support',gone:'This booking no longer exists.',
 ndResTitle:'Your reservation has been cancelled',ndRideTitle:'Your ride has been cancelled',
 ndHold:'We released the hold on your card. Depending on your bank, it may show as pending for a few days.',ndNoCharge:'Nothing was charged to your card.',
 ndMailed:'We sent the details to your email.',ndRebook:'Book again',
 ndRefund:'We refunded the full amount to your card. Depending on your bank, it may take a few days to show.',
 receipt:'Receipt',waybill:'Waybill',rcLoad:'Loading…',rcFail:'Could not load. Tap to try again.',rcSign:'Sign in to your account to see your receipt.',rcTotal:'Total',rcNotFinal:'The total can change until the ride ends.',rcPay:'Payment',rcDriver:'Driver',rcTrip:'Ride',
 rcP_held:'On hold · charged when the ride ends',rcP_paid:'Charged',rcP_released:'Hold released',rcP_refunded:'Refunded',rcP_partially_refunded:'Partly refunded',rcP_pending:'Processing',rcP_failed:'Charge failed',rcP_not_paid:'Not charged',
 rcS_live:'In progress',rcS_done:'Completed',rcS_res:'Reserved',rcS_cxl:'Cancelled',rcReq:'Requested',rcPick:'Pickup',rcDrop:'Drop-off',wbHint:'This is the ride\'s document. Show it if an officer asks.',
 back:'Back',plate:'PLATE',today:'Today',tomorrow:'Tomorrow',min:'min',h:'h',d:'d',pickup:'Pickup',dropoff:'Destination',supportHelp:'Hi, I need help with my ride',
 codeTitle:'Pickup code',codeSub:'Tell it to your driver when you get in.',
 note:'Note for driver',noteEdit:'Edit',noteAdd:'Add',noteEmpty:'Add a note for your driver',noteHint:"e.g. I'm at the front entrance",
 noteSub:'Your driver sees it before picking you up.',noteSave:'Save',noteSaved:'Note saved. Your driver can see it.',
 noteFail:'Could not save the note. Please try again.',noteLate:'Your ride has started: the note can no longer be changed.',
 otherRes:'Another reservation'
}};
var stringsAdded=false;
function addStrings(){
  if(stringsAdded||!window.B2||typeof B2.addStrings!=='function')return;
  var o={es:{},en:{}};
  ['es','en'].forEach(function(l){Object.keys(STR[l]).forEach(function(k){o[l]['trip.'+k]=STR[l][k];});});
  try{B2.addStrings(o);stringsAdded=true;}catch(e){warn('addStrings',e);}
}
function lang(){var l=(window.B2&&B2.lang)||document.documentElement.lang||'es';return String(l).toLowerCase().indexOf('en')===0?'en':'es';}
function T(k,v){
  var s=null;
  if(window.B2&&typeof B2.t==='function'){try{s=B2.t('trip.'+k,v);}catch(_){s=null;}}
  if(!s||s==='trip.'+k){
    s=STR[lang()][k];if(s==null)s=k;
    if(v)Object.keys(v).forEach(function(n){s=s.split('{'+n+'}').join(String(v[n]));});
  }
  return s;
}
function warn(){try{console.warn.apply(console,['[B2Trip]'].concat([].slice.call(arguments)));}catch(_){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

/* ══════════════ geometría (puerto exacto de live-motion-Cruise2026.js) ══════════════ */
var D2R=Math.PI/180,KY=110540;
var REACH_M=12,MIN_TURN_DEG=8,CURVE_STEPS=8,DEDUPE_M=0.5,MAX_LATERAL_M=35,TELEPORT_M=3000,PARKED_MPS=1,LEAD_PAST_S=3;
/* 2026-12-22, medido a 60 cuadros/s con un conductor a 9 m/s fijos, posición
   nueva cada 3 s y ±2,5 m de ruido: con el resorte en 4 y la aceleración en 3
   el carrito seguía cada lectura casi cruda y su velocidad iba de 4 a 13 m/s
   (se veía a pulsos). Más suave = confía menos en una sola lectura. */
var CATCH_UP=1.4,CATCH_UP_FLOOR=1.5,SPRING_W=2.2,SNAP_ALONG_M=150;
var POS_SIGMA=4,SPEED_SIGMA=0.6,DERIVED_SPEED_SIGMA=2.6,ACCEL_SIGMA=0.9,CORR_EASE_S=2.4,HEAD_EASE_S=0.15,OFFSET_EASE_S=0.45,GLIDE_W=2.2,PARKED_HOLD_M=15;
function okNum(v){return typeof v==='number'&&isFinite(v);}
function brgXY(dx,dy){return(Math.atan2(dx,dy)/D2R+360)%360;}
function angDiff(a,b){var d=Math.abs(((a-b)%360+360)%360);return d>180?360-d:d;}
function metersLL(a,b){var r=6371000,dLat=(b[1]-a[1])*D2R,dLng=(b[0]-a[0])*D2R;var h=Math.pow(Math.sin(dLat/2),2)+Math.cos(a[1]*D2R)*Math.cos(b[1]*D2R)*Math.pow(Math.sin(dLng/2),2);return 2*r*Math.asin(Math.min(1,Math.sqrt(h)));}
function cleanLL(c){var out=[];if(!Array.isArray(c))return out;for(var i=0;i<c.length;i++){var p=c[i];if(!Array.isArray(p)||p.length<2)continue;var lng=+p[0],lat=+p[1];if(isFinite(lng)&&isFinite(lat)&&Math.abs(lat)<=90&&Math.abs(lng)<=180)out.push([lng,lat]);}return out;}
function pathOf(coords,reachM,minTurnDeg){
  if(reachM==null)reachM=REACH_M;if(minTurnDeg==null)minTurnDeg=MIN_TURN_DEG;
  var c=cleanLL(coords);if(c.length<2)return null;
  var lng0=c[0][0],lat0=c[0][1],kx=111320*Math.cos(lat0*D2R),xs=[],ys=[],i,k;
  for(i=0;i<c.length;i++){var x=(c[i][0]-lng0)*kx,y=(c[i][1]-lat0)*KY,n=xs.length;if(n&&Math.hypot(x-xs[n-1],y-ys[n-1])<DEDUPE_M)continue;xs.push(x);ys.push(y);}
  if(xs.length<2)return null;
  var ox=xs,oy=ys;
  if(reachM>0&&xs.length>2){ox=[xs[0]];oy=[ys[0]];
    for(i=1;i+1<xs.length;i++){
      var ax=xs[i]-xs[i-1],ay=ys[i]-ys[i-1],bx=xs[i+1]-xs[i],by=ys[i+1]-ys[i];
      var la=Math.hypot(ax,ay),lb=Math.hypot(bx,by);
      var cos=Math.max(-1,Math.min(1,(ax*bx+ay*by)/(la*lb)));
      if(Math.acos(cos)/D2R<minTurnDeg){ox.push(xs[i]);oy.push(ys[i]);continue;}
      var d=Math.min(reachM,Math.min(la,lb)/2);
      var p0x=xs[i]-ax/la*d,p0y=ys[i]-ay/la*d,p2x=xs[i]+bx/lb*d,p2y=ys[i]+by/lb*d;
      for(k=0;k<=CURVE_STEPS;k++){var t=k/CURVE_STEPS,m=1-t;ox.push(m*m*p0x+2*m*t*xs[i]+t*t*p2x);oy.push(m*m*p0y+2*m*t*ys[i]+t*t*p2y);}
    }
    ox.push(xs[xs.length-1]);oy.push(ys[ys.length-1]);
  }
  var s=[0];for(i=1;i<ox.length;i++)s.push(s[i-1]+Math.hypot(ox[i]-ox[i-1],oy[i]-oy[i-1]));
  return {lng0:lng0,lat0:lat0,kx:kx,xs:ox,ys:oy,s:s,len:s[s.length-1]};
}
function toXY(P,lng,lat){return[(lng-P.lng0)*P.kx,(lat-P.lat0)*KY];}
function toLL(P,x,y){return[P.lng0+x/P.kx,P.lat0+y/KY];}
function coordsOf(P){var out=[];if(!P)return out;for(var i=0;i<P.xs.length;i++)out.push(toLL(P,P.xs[i],P.ys[i]));return out;}
function segAt(P,s){var S=P.s;if(s<=0)return 0;if(s>=P.len)return S.length-2;var lo=0,hi=S.length-1;while(lo<hi-1){var mid=(lo+hi)>>1;if(S[mid]<=s)lo=mid;else hi=mid;}return lo;}
function xyAt(P,s){var n=P.xs.length;if(s<=0)return[P.xs[0],P.ys[0]];if(s>=P.len)return[P.xs[n-1],P.ys[n-1]];var i=segAt(P,s),seg=P.s[i+1]-P.s[i],t=seg>0?(s-P.s[i])/seg:0;return[P.xs[i]+(P.xs[i+1]-P.xs[i])*t,P.ys[i]+(P.ys[i+1]-P.ys[i])*t];}
function pointAt(P,s){var q=xyAt(P,s);return toLL(P,q[0],q[1]);}
function headingAt(P,s){var a=xyAt(P,Math.max(0,s-3)),b=xyAt(P,Math.min(P.len,s+3));return brgXY(b[0]-a[0],b[1]-a[1]);}
function projectXY(P,x,y,from,to){
  var n=P.xs.length;from=Math.max(0,Math.min(n-2,(from|0)));to=(to==null||to===Infinity)?n-1:Math.max(from+1,Math.min(n-1,to|0));
  var best=Infinity,bs=0,bi=from;
  for(var i=from;i<to;i++){var ax=P.xs[i],ay=P.ys[i],dx=P.xs[i+1]-ax,dy=P.ys[i+1]-ay,l2=dx*dx+dy*dy,t=l2>0?((x-ax)*dx+(y-ay)*dy)/l2:0;t=t<0?0:t>1?1:t;var px=ax+dx*t-x,py=ay+dy*t-y,d=px*px+py*py;if(d<best){best=d;bi=i;bs=P.s[i]+(P.s[i+1]-P.s[i])*t;}}
  return {s:bs,d:Math.sqrt(best),i:bi};
}
function projectLL(P,lng,lat,hint){var q=toXY(P,lng,lat);if(hint!=null){var w=projectXY(P,q[0],q[1],hint-8,hint+120);if(w.d<=MAX_LATERAL_M)return w;}return projectXY(P,q[0],q[1]);}
function sliceFrom(P,s0){var out=[pointAt(P,s0)],n=P.xs.length;for(var i=segAt(P,s0)+1;i<n;i++){if(P.s[i]<=s0)continue;out.push(toLL(P,P.xs[i],P.ys[i]));}if(out.length<2)out.push(toLL(P,P.xs[n-1],P.ys[n-1]));return out;}
/* line-progress de Mapbox se mide en Mercator; los metros locales difieren
   ~0,7 % entre norte-sur y este-oeste, y en una ruta de 3 km eso son varios
   píxeles. El recorte se calcula con la misma medida que usa Mapbox. */
function mercCum(P){var n=P.xs.length,mc=new Float64Array(n),px=0,py=0;for(var i=0;i<n;i++){var ll=toLL(P,P.xs[i],P.ys[i]),x=(ll[0]+180)/360,y=0.5-Math.log(Math.tan(Math.PI/4+ll[1]*D2R/2))/(2*Math.PI);if(i)mc[i]=mc[i-1]+Math.hypot(x-px,y-py);px=x;py=y;}return mc;}
function progressAt(P,mc,s){var n=P.xs.length,tot=mc[n-1];if(!(tot>0)||s<=0)return 0;if(s>=P.len)return 1;var i=segAt(P,s),seg=P.s[i+1]-P.s[i],t=seg>0?(s-P.s[i])/seg:0;return (mc[i]+t*(mc[i+1]-mc[i]))/tot;}

/* El seguidor: puerto 1:1 de LineFollower (app RouteFollower, #63/#114) */
function LineFollower(){this.P=null;this.interval=3;this.offsets=[];this.clear();}
LineFollower.prototype.clear=function(){this.shown=null;this.u=0;this.filt=false;this.fs=0;this.fv=0;this.p00=0;this.p01=0;this.p11=0;this.fixAt=null;this.arrived=null;this.fixTs=null;this.corr=0;this.corrAt=null;this.hint=0;this.bearing=null;};
LineFollower.prototype.setPath=function(P){this.P=P;this.clear();};
LineFollower.prototype.active=function(){return !!this.P&&this.shown!=null&&this.filt;};
LineFollower.prototype.position=function(){return this.P&&this.shown!=null?pointAt(this.P,this.shown):null;};
LineFollower.prototype.start=function(s,u){if(!this.P)return;this.shown=Math.max(0,Math.min(this.P.len,s));this.u=Math.max(0,u||0);this.bearing=headingAt(this.P,this.shown);};
LineFollower.prototype._upd=function(innov,r,onPos){var hp0=onPos?this.p00:this.p01,hp1=onPos?this.p01:this.p11,sv=(onPos?this.p00:this.p11)+r,k0=hp0/sv,k1=hp1/sv;this.fs+=k0*innov;this.fv+=k1*innov;var p00=this.p00-k0*hp0,p01=this.p01-k0*hp1,p11=this.p11-k1*hp1;this.p00=p00;this.p01=p01;this.p11=p11;};
LineFollower.prototype.onFix=function(lng,lat,o){
  if(!this.P)return Infinity;o=o||{};var nowMs=o.nowMs,speed=o.speed,derived=!!o.derived,fresh=!!o.fresh,drawnS=o.drawnS;
  var pr=projectLL(this.P,lng,lat,this.hint);if(pr.d>MAX_LATERAL_M)return pr.d;this.hint=pr.i;
  var s=pr.s,cap=nowMs;
  var rep=okNum(speed)&&speed>=0?speed:null;
  var before=this.filt&&this.fixAt!=null&&!fresh?this.aim(nowMs):null;
  if(!this.filt||fresh){this.fs=s;this.fv=rep!=null?rep:0;this.p00=POS_SIGMA*POS_SIGMA;this.p01=0;this.p11=rep!=null?SPEED_SIGMA*SPEED_SIGMA:25;this.filt=true;}
  else{
    var dt=Math.max(0,Math.min(10,(cap-(this.fixAt!=null?this.fixAt:cap))/1000)),q=ACCEL_SIGMA*ACCEL_SIGMA;
    this.fs+=this.fv*dt;this.p00+=dt*(2*this.p01+dt*this.p11)+q*Math.pow(dt,4)/4;this.p01+=dt*this.p11+q*Math.pow(dt,3)/2;this.p11+=q*dt*dt;
    if(rep!=null&&rep<PARKED_MPS&&Math.abs(s-this.fs)<=PARKED_HOLD_M){this.fs-=this.fv*dt;this.fv=0;this.p01=0;this.p11=SPEED_SIGMA*SPEED_SIGMA;}
    else{this._upd(s-this.fs,POS_SIGMA*POS_SIGMA,true);if(rep!=null)this._upd(rep-this.fv,Math.pow(derived?DERIVED_SPEED_SIGMA:SPEED_SIGMA,2),false);}
  }
  if(this.fv<0)this.fv=0;if(rep!=null&&rep<PARKED_MPS)this.fv=0;
  this.fixAt=cap;this.arrived=nowMs;
  this.corr=0;var after=this.aim(nowMs);
  this.corr=(before==null||Math.abs(before-after)>SNAP_ALONG_M/3)?0:before-after;this.corrAt=nowMs;
  if(this.shown==null){var st=after;if(drawnS!=null&&Math.abs(after-drawnS)<=SNAP_ALONG_M)st=drawnS;this.start(st,this.fv);}
  return pr.d;
};
LineFollower.prototype.lead=function(nowMs){if(this.fixAt==null)return 0;var age=Math.max(0,(nowMs-this.fixAt)/1000),I=Math.max(0.5,this.interval);return age<=I?age:I+LEAD_PAST_S*(1-Math.exp(-(age-I)/LEAD_PAST_S));};
LineFollower.prototype.aimSpeed=function(nowMs){if(this.fixAt==null)return 0;var age=Math.max(0,(nowMs-this.fixAt)/1000),I=Math.max(0.5,this.interval);return this.fv*(age<=I?1:Math.exp(-(age-I)/LEAD_PAST_S));};
LineFollower.prototype.aim=function(nowMs){if(!this.filt||this.fixAt==null)return this.shown!=null?this.shown:0;var a=this.fs+this.fv*this.lead(nowMs);if(this.corrAt!=null&&this.corr!==0)a+=this.corr*Math.exp(-Math.max(0,(nowMs-this.corrAt)/1000)/CORR_EASE_S);return Math.max(0,Math.min(this.P.len,a));};
LineFollower.prototype.tick=function(dt,nowMs){
  var sh=this.shown;if(!this.active()||!(dt>0))return false;
  var aim=this.aim(nowMs),gap=aim-sh,av=this.aimSpeed(nowMs),next;
  if(Math.abs(gap)>SNAP_ALONG_M&&gap>0){next=aim;this.u=av;}
  else{var s=sh,u=this.u,left=dt,cap=av*CATCH_UP+CATCH_UP_FLOOR;
    while(left>0){var h=Math.min(left,1/120),acc=SPRING_W*SPRING_W*(aim-s)+2*SPRING_W*(av-u);u=Math.max(0,Math.min(cap,u+acc*h));s+=u*h;left-=h;}
    this.u=u;next=Math.max(s,sh);}
  this.shown=Math.max(0,Math.min(this.P.len,next));
  if(this.u>0.2||this.bearing==null){var t=headingAt(this.P,this.shown);if(this.bearing==null)this.bearing=t;else{var d=((t-this.bearing)%360+540)%360-180;this.bearing=((this.bearing+d*(1-Math.exp(-dt/HEAD_EASE_S)))%360+360)%360;}}
  return this.u>0.02||Math.abs(aim-this.shown)>0.05||av>0.02;
};

/* ══════════════ el carro de UN conductor (Driver + onFix + step del panel) ══════════════
   Diferencia con el panel: el status web no trae hora de captura, velocidad
   ni rumbo, y el servidor repite la misma posición hasta que el teléfono
   del conductor sube otra. Por eso solo cuenta como lectura una posición
   NUEVA; la velocidad sale de la distancia entre dos posiciones nuevas
   sobre el hueco real entre ellas (promediado), y si la posición no cambia
   en más que el hueco esperado + 3 s, se le da una lectura "quieto". */
function Tracker(){this.reset();}
Tracker.prototype.reset=function(){
  this.f=new LineFollower();this.mode='none';this.line=null;this.base=null;this.off=[0,0];
  this.glide={vx:0,vy:0,aim:null,aimV:[0,0],at:0,v:0};this.fix=null;this.interval=3;this.lastRaw=null;this.lastChangeAt=null;
  this.stillFed=false;this.heading=null;this.lineD=Infinity;
};
Tracker.prototype.has=function(){return this.base!=null;};
Tracker.prototype.shown=function(){if(!this.base)return null;return[this.base[0]+this.off[0]/(111320*Math.cos(this.base[1]*D2R)),this.base[1]+this.off[1]/KY];};
Tracker.prototype.speedNow=function(){return this.mode==='free'?Math.hypot(this.glide.vx,this.glide.vy):(this.f.u||0);};
Tracker.prototype.rebase=function(ll){var s=this.shown();if(!s||metersLL(s,ll)>TELEPORT_M){this.base=ll;this.off=[0,0];return;}var kx=111320*Math.cos(ll[1]*D2R);this.off=[(s[0]-ll[0])*kx,(s[1]-ll[1])*KY];this.base=ll;};
Tracker.prototype.goFree=function(){
  if(this.mode==='line'){var u=this.f.u||0,b=this.f.bearing;this.glide.vx=b!=null?u*Math.sin(b*D2R):0;this.glide.vy=b!=null?u*Math.cos(b*D2R):0;}
  this.mode='free';this.f.setPath(null);
  var fx=this.fix;if(fx){var g=this.glide;g.aim=fx.ll;g.at=fx.at;g.v=fx.moving?fx.v:0;g.aimV=fx.moving&&fx.hd!=null?[fx.v*Math.sin(fx.hd*D2R),fx.v*Math.cos(fx.hd*D2R)]:[0,0];}
};
Tracker.prototype.setLine=function(P){
  this.line=P||null;
  if(!P){if(this.mode==='line')this.goFree();return;}
  if(!this.base)return;
  var drawn=this.shown(),u0=this.speedNow(),pd=projectLL(P,drawn[0],drawn[1]);
  var fx=this.fix?projectLL(P,this.fix.ll[0],this.fix.ll[1]):null;this.lineD=fx?fx.d:Infinity;
  if(pd.d<=MAX_LATERAL_M&&fx&&fx.d<=MAX_LATERAL_M){
    this.f.setPath(P);this.f.interval=this.interval;
    this.f.onFix(this.fix.ll[0],this.fix.ll[1],{speed:this.fix.v,derived:true,nowMs:this.fix.at,fresh:true});
    this.f.start(pd.s,u0);this.mode='line';this.rebase(this.f.position());
  }else if(this.mode!=='free')this.goFree();
};
/* una lectura del sondeo (lng,lat); t = reloj de la página (ms) */
Tracker.prototype.poll=function(ll,t){
  if(!this.base){
    this.base=ll;this.off=[0,0];this.mode='free';this.lastRaw=ll;this.lastChangeAt=t;
    this.fix={ll:ll,v:0,at:t,hd:null,moving:false};this.glide={vx:0,vy:0,aim:ll,aimV:[0,0],at:t,v:0};
    if(this.line)this.setLine(this.line);return true;
  }
  var m=metersLL(this.lastRaw,ll);
  if(m<0.5){
    if(!this.stillFed&&t-this.lastChangeAt>(this.interval+LEAD_PAST_S)*1000){this.stillFed=true;this.feed(ll,0,null,t);return true;}
    return false;
  }
  var gap=(t-this.lastChangeAt)/1000;
  if(!this.stillFed&&gap>0.3&&gap<20)this.interval=Math.max(0.8,Math.min(10,this.interval*0.6+gap*0.4));
  var dtEff=this.stillFed?Math.max(gap,this.interval):Math.max(0.5,0.5*gap+0.5*this.interval);
  var v=Math.min(70,m/dtEff);if(v<PARKED_MPS)v=0;
  var hd=null;if(m>2){var F=111320*Math.cos(this.lastRaw[1]*D2R);hd=brgXY((ll[0]-this.lastRaw[0])*F,(ll[1]-this.lastRaw[1])*KY);}
  this.lastRaw=ll;this.lastChangeAt=t;this.stillFed=false;
  this.feed(ll,v,hd,t);return true;
};
Tracker.prototype.feed=function(ll,v,hd,t){
  var moving=v>=PARKED_MPS;
  this.fix={ll:ll,v:v,at:t,hd:hd,moving:moving};
  if(metersLL(this.shown(),ll)>TELEPORT_M){this.base=ll;this.off=[0,0];this.f.setPath(null);this.mode='free';this.glide={vx:0,vy:0,aim:ll,aimV:[0,0],at:t,v:0};if(this.line)this.setLine(this.line);this.heading=hd!=null?hd:this.heading;return;}
  this.f.interval=this.interval;
  if(this.line){
    if(this.mode!=='line'||this.f.P!==this.line){
      var drawn=this.shown(),u0=this.speedNow(),pd=projectLL(this.line,drawn[0],drawn[1]),pf=projectLL(this.line,ll[0],ll[1]);this.lineD=pf.d;
      if(pf.d<=MAX_LATERAL_M){this.f.setPath(this.line);this.f.interval=this.interval;
        this.f.onFix(ll[0],ll[1],{speed:v,derived:true,nowMs:t,drawnS:pd.d<=MAX_LATERAL_M?pd.s:null,fresh:true});this.f.u=u0;this.mode='line';this.rebase(this.f.position());}
      else if(this.mode!=='free')this.goFree();
    }else{var r=this.f.onFix(ll[0],ll[1],{speed:v,derived:true,nowMs:t});this.lineD=r;if(r>MAX_LATERAL_M)this.goFree();}
    if(this.mode==='line')return;
  }
  if(this.mode!=='free')this.goFree();
  var g=this.glide;g.aim=ll;g.at=t;g.v=moving?v:0;g.aimV=moving&&hd!=null?[v*Math.sin(hd*D2R),v*Math.cos(hd*D2R)]:[0,0];
  if(hd!=null&&moving)this.heading=hd;
};
Tracker.prototype.stepFree=function(dt,t){
  var g=this.glide;if(!g.aim)return false;var s=this.shown(),kx=111320*Math.cos(s[1]*D2R);
  var age=Math.max(0,(t-g.at)/1000),I=Math.max(0.5,this.interval),lead=age<=I?age:I+LEAD_PAST_S*(1-Math.exp(-(age-I)/LEAD_PAST_S)),grow=age<=I?1:Math.exp(-(age-I)/LEAD_PAST_S);
  var ax=(g.aim[0]-this.base[0])*kx+g.aimV[0]*lead-this.off[0],ay=(g.aim[1]-this.base[1])*KY+g.aimV[1]*lead-this.off[1];
  var avx=g.aimV[0]*grow,avy=g.aimV[1]*grow,cap=g.v*CATCH_UP+3,x=0,y=0,vx=g.vx,vy=g.vy,left=dt;
  while(left>0){var h=Math.min(left,1/120);vx+=(GLIDE_W*GLIDE_W*(ax-x)+2*GLIDE_W*(avx-vx))*h;vy+=(GLIDE_W*GLIDE_W*(ay-y)+2*GLIDE_W*(avy-vy))*h;var sp=Math.hypot(vx,vy);if(sp>cap){vx*=cap/sp;vy*=cap/sp;}x+=vx*h;y+=vy*h;left-=h;}
  g.vx=vx;g.vy=vy;this.base=[s[0]+x/kx,s[1]+y/KY];this.off=[0,0];
  var sp2=Math.hypot(vx,vy);if(sp2>1&&!(this.fix&&this.fix.hd!=null&&this.fix.moving))this.heading=brgXY(vx,vy);
  return sp2>0.02||Math.hypot(ax-x,ay-y)>0.05;
};
Tracker.prototype.step=function(dt,t){
  if(!this.base)return false;var busy=false;
  if(this.mode==='line'){busy=this.f.tick(dt,t);var p=this.f.position();
    if(p){var jump=metersLL(this.base,p);if(jump>Math.max(10,(this.f.u+5)*dt*3)&&jump<=TELEPORT_M)this.rebase(p);else this.base=p;}
    if(this.f.bearing!=null&&(this.f.u>0.2||this.heading==null))this.heading=this.f.bearing;}
  else if(this.mode==='free')busy=this.stepFree(dt,t);
  if(this.off[0]||this.off[1]){var k=Math.exp(-dt/OFFSET_EASE_S);this.off=[this.off[0]*k,this.off[1]*k];if(Math.hypot(this.off[0],this.off[1])<0.05)this.off=[0,0];else busy=true;}
  return busy;
};
/* metros por la línea que le faltan al carro (null fuera de la línea) */
Tracker.prototype.remainingM=function(){return this.mode==='line'&&this.f.P&&this.f.shown!=null?Math.max(0,this.f.P.len-this.f.shown):null;};

/* ══════════════ estado ══════════════ */
var S=null;
function newState(b){
  return {b:b,id:b.id,gen:(S?S.gen+1:1),phase:null,sub:null,d:{},hadDriver:false,
    pollT:0,clockT:0,chatT:0,root:null,host:null,map:null,mapP:null,trk:new Tracker(),
    route:null,routeBusy:false,routeAt:0,routeLeg:null,tripRoute:null,tripLen:0,
    car:null,carRot:null,cx:null,cy:null,crot:null,chip:null,layers:false,trimOk:null,lastFrac:-1,gradFrac:-1,trimFallbackAt:0,
    last:0,cam:{at:0,tc:null,tz:null},userAt:0,framedPhase:null,onRender:null,
    chat:{list:[],sig:'',lastSeen:null,unread:0,sending:false},
    rate:{stars:0,chips:{},tip:0,custom:false,sent:false,busy:false},
    fresh:!!b._fresh,ended:false,userCancel:false,dbg:window.__B2T_DEBUG?{frames:[],routes:0}:null};
}
function nowMs(){return (typeof performance!=='undefined'&&performance.timeOrigin)?performance.timeOrigin+performance.now():Date.now();}
function isMob(){try{return !!(window.B2&&B2.isMobile&&B2.isMobile());}catch(_){return window.innerWidth<900;}}

/* ══════════════ API (B2.api → proxy + web key + token) ══════════════ */
function api(path,opts){
  var p;
  try{p=B2.api(path,opts||{});}catch(e){return Promise.reject(e);}
  return Promise.resolve(p).then(function(r){
    if(r&&typeof r.json==='function'&&typeof r.ok==='boolean'){
      if(!r.ok){var er=new Error('http '+r.status);er.status=r.status;return r.json().catch(function(){return null;}).then(function(j){er.body=j;throw er;});}
      return r.json().catch(function(){return {};});
    }
    return r;
  });
}
function errStatus(e){return e&&(e.status||e.statusCode||(e.response&&e.response.status))||0;}
function bid(){return encodeURIComponent(String(S.id));}

/* ══════════════ guardar / reanudar (formato de vr_active_booking del sitio) ══════════════ */
function pl(o){return o&&okNum(+o.lat)&&okNum(+o.lng)&&(+o.lat!==0||+o.lng!==0)?{lat:+o.lat,lng:+o.lng,address:o.address||'',name:o.name||''}:null;}
function normalize(b){
  b=b||{};var o={};
  for(var k in b)if(Object.prototype.hasOwnProperty.call(b,k))o[k]=b[k];
  o.id=b.id!=null?b.id:(b.booking_id!=null?b.booking_id:b.trip_id);
  var pu=b.pickup&&typeof b.pickup==='object'?b.pickup:{lat:b.pickup_lat,lng:b.pickup_lng,address:typeof b.pickup==='string'?b.pickup:(b.pickup_address||''),name:b.pickup_name||''};
  var dr=b.dropoff&&typeof b.dropoff==='object'?b.dropoff:{lat:b.dropoff_lat,lng:b.dropoff_lng,address:typeof b.dropoff==='string'?b.dropoff:(b.dropoff_address||''),name:b.dropoff_name||''};
  o.pickup=pl(pu)||{lat:null,lng:null,address:pu.address||'',name:pu.name||''};
  o.dropoff=pl(dr)||{lat:null,lng:null,address:dr.address||'',name:dr.name||''};
  o.vehicle_type=b.vehicle_type||b.tier||'';
  o.vehicle=b.vehicle||b.vehicle_name||'';
  o.ts=b.ts||Date.now();
  return o;
}
function save(){
  if(!S)return;var b=S.b;
  var o={id:b.id,ts:b.ts||Date.now(),scheduled_at:b.scheduled_at||null,
    pickup:b.pickup.address||b.pickup.name||'',dropoff:b.dropoff.address||b.dropoff.name||'',
    vehicle:b.vehicle||'',tier:b.vehicle_type||'',dist_mi:b.dist_mi!=null?b.dist_mi:null,dur_min:b.dur_min!=null?b.dur_min:null,
    pickup_lat:b.pickup.lat,pickup_lng:b.pickup.lng,dropoff_lat:b.dropoff.lat,dropoff_lng:b.dropoff.lng,
    pickup_name:b.pickup.name||'',dropoff_name:b.dropoff.name||'',amount_cents:b.amount_cents!=null?b.amount_cents:null,
    vehicle_type:b.vehicle_type||'',airline:b.airline||'',airport_code:b.airport_code||'',terminal:b.terminal||'',
    payment_label:b.payment_label||'',arrived_seen:b.arrived_seen||null,intrip_seen:b.intrip_seen||null,done_seen:b.done_seen||null,
    access_key:b.access_key||null};
  try{localStorage.setItem(LS_KEY,JSON.stringify(o));}catch(_){}
  try{window.__vrActiveBookingId=b.id;}catch(_){}
}
function forget(){
  try{localStorage.removeItem(LS_KEY);localStorage.removeItem('vr_scheduled_ride');}catch(_){}
  try{sessionStorage.removeItem('vr_trip_pane');}catch(_){}
  try{if(window.__vrClearBookState)window.__vrClearBookState();}catch(_){}
  try{window.__vrActiveBookingId=null;}catch(_){}
}
function tombstone(id){try{localStorage.setItem('vr_last_cancel',JSON.stringify({id:String(id),ts:Date.now()}));}catch(_){}}

/* ══════════════ formatos ══════════════ */
function toDate(x){if(!x)return null;var d=x instanceof Date?x:new Date(x);return isNaN(d.getTime())?null:d;}
function clock(d){
  d=toDate(d);if(!d)return '';
  var pu=S&&S.b.pickup;
  if(window.B2&&typeof B2.fmtTime==='function'){try{var r=B2.fmtTime(d,pu&&pu.lat,pu&&pu.lng);if(r)return r;}catch(_){}}
  var h=d.getHours(),m=d.getMinutes(),ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+(m<10?'0':'')+m+' '+ap;
}
function dayLabel(d){
  d=toDate(d);if(!d)return '';var n=new Date(),a=new Date(n.getFullYear(),n.getMonth(),n.getDate()),b=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  var diff=Math.round((b-a)/86400000);
  if(diff===0)return T('today');if(diff===1)return T('tomorrow');
  try{var s=d.toLocaleDateString(lang()==='es'?'es-US':'en-US',{weekday:'short',month:'short',day:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1);}catch(_){return d.toDateString();}
}
function whenLabel(d){return dayLabel(d)+' · '+clock(d);}
function money(c){return '$'+(Math.round(c)/100).toFixed(2);}
/* minutos para leer: pasada 1 hora se cuenta en horas (dueño 2026-12-22: nunca "162 min") */
function minsTxt(m){m=Math.max(0,Math.round(m));if(m<60)return m+' '+T('min');var h=Math.floor(m/60),mm=m%60;return h+' '+T('h')+(mm?' '+mm+' '+T('min'):'');}
function spanLeft(ms){
  if(ms<=0)return '0 '+T('min');
  var m=Math.ceil(ms/60000);if(m<60)return m+' '+T('min');
  var h=Math.floor(m/60),mm=m%60;if(h<24)return h+' '+T('h')+(mm?' '+mm+' '+T('min'):'');
  var dd=Math.floor(h/24),hh=h%24;return dd+' '+T('d')+(hh?' '+hh+' '+T('h'):'');
}
function shortName(n){n=String(n||'').trim();if(!n)return T('yourDriver');var p=n.split(/\s+/);return p.length>1?p[0]+' '+p[p.length-1].charAt(0).toUpperCase()+'.':p[0];}
function firstName(n){n=String(n||'').trim();return n?n.split(/\s+/)[0]:T('yourDriver');}
var COLORS_ES={black:'negro',white:'blanco',gray:'gris',grey:'gris',silver:'plateado',blue:'azul',red:'rojo',green:'verde',beige:'beige',brown:'café',gold:'dorado',yellow:'amarillo',orange:'naranja',purple:'morado',maroon:'vino',burgundy:'vino',tan:'beige',navy:'azul marino',charcoal:'gris oscuro'};
function carLine(d){
  var mk=[d.vehicle_make,d.vehicle_model].filter(Boolean).join(' ').trim();
  var c=String(d.vehicle_color||'').trim();
  if(!mk)mk=String(d.vehicle||'').trim();
  var line=mk;
  if(c){if(lang()==='es'){var lc=c.toLowerCase();line=mk+' '+(COLORS_ES[lc]||lc);}else line=c.charAt(0).toUpperCase()+c.slice(1).toLowerCase()+' '+mk;}
  line=line.trim();
  if(d.vehicle_year)line+=(line?' · ':'')+d.vehicle_year;
  return line;
}
function placeName(p){if(!p)return '';if(p.name)return p.name;var a=String(p.address||'');return a.split(',')[0]||a;}
function placeSub(p){if(!p)return '';var a=String(p.address||'');if(p.name&&a&&a.indexOf(p.name)!==0)return a;var i=a.indexOf(',');return i>0?a.slice(i+1).trim():'';}
function destName(){var b=S.b;if(b.airline&&(b.airport_code||b.dropoff.name))return (b.airport_code||b.dropoff.name)+' — '+b.airline;return placeName(b.dropoff);}
function destSub(){var b=S.b;if(b.terminal)return String(b.terminal).toLowerCase().indexOf('terminal')===0?b.terminal:'Terminal '+b.terminal;return placeSub(b.dropoff);}
function destShort(){var b=S.b;return b.airport_code||placeName(b.dropoff)||T('dropoff');}
function tierKey(){var t=String(S.b.vehicle_type||S.b.vehicle||'').toLowerCase();if(/vip|black|suburban|escalade/.test(t))return 'vip';if(/premium|suv|traverse/.test(t))return 'premium';if(/electric/.test(t))return 'electric';if(/compact|sedan|camry/.test(t))return 'compact';return 'standard';}
function isVip(){return tierKey()==='vip';}
function tierTitle(){var b=S.b;if(b.vehicle)return b.vehicle;var k=tierKey();return {vip:'VIP',premium:'Premium',electric:'Electric Pro',compact:'Compact',standard:'Standard'}[k];}
function tierImg(){
  if(window.B2&&typeof B2.tierImage==='function'){try{var u=B2.tierImage(S.b.vehicle_type||tierKey());if(u)return u;}catch(_){}}
  /* las mismas fotos de categoría de la app (regla #137), servidas por el backend */
  var k=tierKey();return 'https://cruiseapp2-production.up.railway.app/static/tiers/'+(k==='electric'?'electric_pro':k)+'.png';
}
function isReservation(){var b=S.b;if(!b.scheduled_at)return false;var at=toDate(b.scheduled_at);if(!at)return false;var made=b.ts||Date.now();return at.getTime()-made>=3*60000;}

/* ══════════════ íconos ══════════════ */
var IC={
 msg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>',
 call:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
 share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4M12 2v14"/></svg>',
 sup:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.6"/><path d="M5.6 5.6l3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/></svg>',
 back:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
 send:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
 check:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 warn:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
 pin:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.7-6-10a6 6 0 1 1 12 0c0 4.3-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
 wa:'<svg width="18" height="18" viewBox="0 0 24 24" fill="#5FD38A"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.4.2.5.3.1.2.1.6-.1 1.1z"/></svg>',
 sos:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff7a70" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg>',
 x:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff7a70" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
 plus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E8C547" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
 flag:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E8C547" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
 silhouette:'<svg width="30" height="30" viewBox="0 0 24 24" fill="#9aa3c7"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg>',
 cal:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3" fill="none" stroke="#E8C547" stroke-width="2.2"/><path d="M8 3v4M16 3v4M4 10h16" stroke="#E8C547" stroke-width="2.2" stroke-linecap="round"/></svg>',
 calx:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M10 13.5l4 4M14 13.5l-4 4"/></svg>',
 ok:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3DDC84" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 mail:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E8C547" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/></svg>'
};

/* ══════════════ piezas del panel ══════════════ */
function railHtml(aName,aSub,bName,bSub){
  /* la línea va del anillo de arriba al de abajo, centrada en los dos (dueño 2026-12-22: era un palito suelto y corrido) */
  return '<div class="b2t-rail"><div class="b2t-rc"><div class="b2t-ring"><i></i></div><div class="b2t-conn"></div></div><div class="b2t-pl b2t-pl1"><b>'+esc(aName)+'</b>'+(aSub?'<span data-k="puSub">'+esc(aSub)+'</span>':'<span data-k="puSub"></span>')+'</div>'
    +'<div class="b2t-rc"><div class="b2t-ring b2t-w"></div></div><div class="b2t-pl"><b data-k="drName">'+esc(bName)+'</b><span data-k="drSub">'+esc(bSub||'')+'</span></div></div>';
}
function tripRail(puSub){return railHtml(placeName(S.b.pickup)||T('pickup'),puSub!=null?puSub:placeSub(S.b.pickup),destName()||T('dropoff'),destSub());}
function plateHtml(d){
  var p=String(d.vehicle_plate||'').trim();if(!p)return '';
  var st=String(d.vehicle_plate_state||d.plate_state||d.vehicle_state||'').trim().toUpperCase();
  var cls='b2t-nn',lbl=esc(T('plate'));
  if(st==='FL'||st==='FLORIDA'){cls='b2t-fl';lbl='FLORIDA';}
  else if(st==='AL'||st==='ALABAMA'){cls='b2t-al';lbl='ALABAMA <svg width="8" height="8" viewBox="0 0 10 10"><path d="M5 0l1.5 3.3 3.5.4-2.6 2.4.7 3.5L5 7.9 1.9 9.6l.7-3.5L0 3.7l3.5-.4z" fill="#c8102e"/></svg>';}
  return '<div class="b2t-plate '+cls+(p.length>=7?' b2t-long':'')+'"><small>'+lbl+'</small><b>'+esc(p.toUpperCase())+'</b></div>';
}
/* La cara dentro del círculo: el servidor dice dónde está en la foto
   (driver_photo_face = centro cx, cy, alto s y proporción ar, lo mismo que
   usa el panel) y la foto se acerca para que la cara ocupe ~45 % del círculo.
   Sin ese dato la foto va centrada. */
function faceCss(f){
  if(!f||!(f.s>0)||!(f.ar>0)||!okNum(+f.cx)||!okNum(+f.cy))return '';
  var k=1/(f.s*2.2);k=Math.min(8,Math.max(k,1,1/f.ar));var H=k*f.ar;
  var left=Math.min(0,Math.max(1-k,0.5-f.cx*k)),top=Math.min(0,Math.max(1-H,0.46-f.cy*H));
  return ' class="b2t-face" style="width:'+(k*100).toFixed(2)+'%;left:'+(left*100).toFixed(2)+'%;top:'+(top*100).toFixed(2)+'%"';
}
function photoOk(u){return typeof u==='string'&&/^(https:\/\/|data:image\/)/.test(u);}
function drvHtml(d){
  var r=Number(d.driver_rating),meta=[];
  if(isFinite(r)&&r>0)meta.push('★ '+r.toFixed(1));
  var cl=carLine(d);if(cl)meta.push(cl);
  var ph=photoOk(d.driver_photo_url)?'<span class="b2t-avi"><img src="'+esc(d.driver_photo_url)+'" alt=""'+faceCss(d.driver_photo_face)+'></span>':IC.silhouette;
  return '<div class="b2t-drv" data-k="drv"><div class="b2t-ava">'+ph+'<span class="b2t-okb">✓</span></div>'
    +'<div style="min-width:0"><b>'+esc(shortName(d.driver_name))+'</b><div class="b2t-dmeta">'+esc(meta.join(' · '))+'</div></div>'+plateHtml(d)+'</div>';
}
function carRowHtml(){
  var b=S.b,amt=b.amount_cents!=null?Number(b.amount_cents):(S.d.fare>0?Math.round(S.d.fare*100):null);
  return '<div class="b2t-card b2t-carrow b2t-mt10"><img src="'+esc(tierImg())+'" alt=""><div><b>'+esc(tierTitle())+'</b>'
    +(b.payment_label?'<div class="b2t-sub" style="margin:0">'+esc(b.payment_label)+'</div>':'')+'</div>'
    +(amt!=null&&isFinite(amt)?'<span class="b2t-price">'+money(amt)+'</span>':'<span></span>')+'</div>';
}
function cxHtml(){return '<div class="b2t-cx"><div class="b2t-sub" data-k="cxTxt"></div><div class="b2t-bar"><i data-k="cxBar"></i></div></div>';}
function actsHtml(list){
  return '<div class="b2t-acts">'+list.map(function(a){return '<button type="button" class="b2t-act" data-a="'+a+'">'+IC[a==='call'?'call':a==='share'?'share':a==='sup'?'sup':'msg']+'<span>'+esc(T(a==='sup'?'support':a))+'</span>'+(a==='msg'?'<em data-k="unread" hidden></em>':'')+'</button>';}).join('')+'</div>';
}

/* ══════════════ fases ══════════════ */
function phaseFrom(d){
  var raw=String(d.raw_status||d.status||'').toLowerCase(),web=String(d.status||'').toLowerCase();
  var hasDrv=!!(d.driver_name||d.driver_phone||d.driver_id);
  if(raw==='completed'||raw==='ended'||web==='completed')return 'done';
  if(raw==='cancelled'||raw==='canceled'||raw==='no_driver'||raw==='rejected'||web==='cancelled'||web==='canceled')return 'cxl';
  if(!hasDrv)return isReservation()?'res':'search';
  if(raw.indexOf('scheduled')===0)return 'assigned';
  if(raw.indexOf('arrived')>=0)return 'arrived';
  if(raw==='in_trip'||raw==='on_trip'||raw==='in_progress'||raw==='trip_started'||raw==='rider_onboard'||web==='in_progress')return 'trip';
  return 'enroute';
}
var LIVE={enroute:1,arrived:1,trip:1};
function cadence(){var p=S.phase;if(LIVE[p])return 1500;if(p==='search')return 2000;if(p==='res'||p==='assigned')return 5000;return 0;}

function apply(d){
  if(!S||S.ended||!d)return;
  var prev=S.d||{};S.d=d;
  /* coordenadas del viaje: el status las manda; tras recargar es lo primero que hay */
  var b=S.b,ch=false;
  if(!pl(b.pickup)&&okNum(Number(d.pickup_lat))&&d.pickup_lat!=null){b.pickup={lat:+d.pickup_lat,lng:+d.pickup_lng,address:b.pickup.address||d.pickup_address||'',name:b.pickup.name||''};ch=true;}
  if(!pl(b.dropoff)&&okNum(Number(d.dropoff_lat))&&d.dropoff_lat!=null){b.dropoff={lat:+d.dropoff_lat,lng:+d.dropoff_lng,address:b.dropoff.address||d.dropoff_address||'',name:b.dropoff.name||''};ch=true;}
  if(!b.pickup.address&&d.pickup_address){b.pickup.address=d.pickup_address;ch=true;}
  if(d.dropoff_address&&d.dropoff_address!==b.dropoff.address&&prev.dropoff_address&&prev.dropoff_address!==d.dropoff_address){
    /* el destino cambió (desde la app o el panel): se toma el del servidor */
    b.dropoff={lat:okNum(+d.dropoff_lat)?+d.dropoff_lat:b.dropoff.lat,lng:okNum(+d.dropoff_lng)?+d.dropoff_lng:b.dropoff.lng,address:d.dropoff_address,name:''};b.airline='';b.terminal='';b.airport_code='';S.tripRoute=null;ch=true;
  }
  var hasDrv=!!(d.driver_name||d.driver_phone||d.driver_id);
  var p=phaseFrom(d),was=S.phase,mine=false;
  /* solo con prueba de que es SU viaje (POST …/status): se guardan aparte,
     el GET de cada sondeo no los trae */
  if(typeof d.pickup_pin==='string'&&d.pickup_pin&&d.pickup_pin!==S.pin){S.pin=d.pickup_pin;mine=true;}
  if(typeof d.rider_note==='string'&&d.rider_note!==S.note){S.note=d.rider_note;mine=true;}
  if(p==='cxl'){
    if(S.userCancel)return;
    if(d.no_driver_cancel)S.nd=d.no_driver_cancel;
    var why=(S.hadDriver||hasDrv)?'cancelled':'nodriver';
    end();forget();showMessage(why);return;
  }
  if((p==='res'||p==='search')&&S.hadDriver){S.hadDriver=false;S.trk.reset();toast(T('bailed'));}
  if(hasDrv)S.hadDriver=true;
  if(p==='arrived'&&!b.arrived_seen){b.arrived_seen=Date.now();ch=true;}
  /* la espera cuenta desde el reloj del servidor (wait_elapsed_seconds):
     recargar la página ya no la reinicia y un reloj mal puesto no la mueve
     (dueño 2026-12-25) */
  if(p==='arrived'&&typeof d.wait_elapsed_seconds==='number'){
    var ws=Date.now()-d.wait_elapsed_seconds*1000;
    if(S.waitStart==null||Math.abs(S.waitStart-ws)>3000)S.waitStart=ws;
  }else if(p!=='arrived'){S.waitStart=null;}
  if(p==='trip'&&!b.intrip_seen){b.intrip_seen=Date.now();ch=true;}
  if(p==='done'&&!b.done_seen){b.done_seen=Date.now();ch=true;}
  if(ch)save();
  if(p==='done'&&!S.hadDriver&&!hasDrv){end();forget();goHome();return;}
  setPhase(p);
  if(mine&&p===was&&!S.sub)render();
  if(LIVE[p]){
    var la=Number(d.driver_lat),ln=Number(d.driver_lng);
    if(d.driver_lat!=null&&isFinite(la)&&isFinite(ln)&&(la!==0||ln!==0)){
      if(S.trk.poll([ln,la],nowMs())){maybeRoute();wake();}
      else maybeRoute();
    }
  }
  updDriver();updLive();
}
function setPhase(p){
  if(p===S.phase)return;
  var was=S.phase;S.phase=p;
  if(S.route&&S.route.leg!==p){S.route=null;S.trk.setLine(null);clearDriverLine();}
  if(!LIVE[p]){S.trk.reset();removeCar();}
  if(S.sub&&(p==='done'||p==='cxl'))S.sub=null;
  if(!S.sub)render();
  enterMap();
  startClock();
}

/* ══════════════ pintar el panel ══════════════ */
function headHtml(title,back){return '<div class="b2t-head">'+(back?'<button type="button" class="b2t-back" data-a="back" aria-label="'+esc(T('back'))+'">'+IC.back+'</button>':'')+'<span>'+esc(title)+'</span></div>';}
function backFn(){
  var p=S.phase;
  if(p==='res'||p==='assigned'||p==='search')return function(){pause();goHome();};
  return null;
}
function render(){
  var p=S.phase,d=S.d||{},b=S.b,h='',f='';
  var mob=isMob();
  if(p==='res'&&S.fresh){
    h='<div class="b2t-okc">'+IC.check+'</div><h1>'+esc(T('booked'))+'</h1><div class="b2t-sub">'+esc(T('bookedSub'))+'</div>'
      +'<div class="b2t-big b2t-xl">'+esc(whenLabel(b.scheduled_at))+'</div><div class="b2t-sub" data-k="approx"></div>'+'<div class="b2t-otherslot" data-k="other"></div>'
      +'<div class="b2t-card b2t-mt16">'+tripRail()+'</div>'+carRowHtml()
      +'<div class="b2t-searching"><span class="b2t-dot"></span><b>'+esc(T('searching'))+'</b></div>';
    f='<button type="button" class="b2t-btn" data-a="okfresh">'+esc(T('done'))+'</button>';
  }else if(p==='res'||p==='assigned'){
    h=headHtml(T('resTitle'),true)
      +'<div class="b2t-big">'+esc(whenLabel(b.scheduled_at))+'</div><div class="b2t-left" data-k="left"></div>'+'<div class="b2t-otherslot" data-k="other"></div>';
    if(p==='assigned')h+='<div class="b2t-sec">'+esc(T('yourDriver'))+'</div>'+drvHtml(d)+'<div class="b2t-sub b2t-mt10">'+esc(T('assignedNote'))+'</div>';
    h+='<div class="b2t-card b2t-mt16">'+tripRail()+'</div>'+carRowHtml()+docsHtml()+noteRowHtml();
    if(p==='res')h+='<div class="b2t-searching"><span class="b2t-dot"></span><b>'+esc(T('searching'))+'</b></div>';
    h+=cxHtml();
    f='<button type="button" class="b2t-red" data-a="cancel">'+esc(T('cancelRes'))+'</button><a class="b2t-link" href="terms.html" target="_blank" rel="noopener">'+esc(T('policy'))+'</a>';
  }else if(p==='search'){
    h='<div class="b2t-searching" style="margin-top:4px"><span class="b2t-dot"></span><b style="font-size:22px">'+esc(T('searching'))+'</b></div>'
      +'<div class="b2t-sub">'+esc(T('searchingSub'))+'</div>'+'<div class="b2t-otherslot" data-k="other"></div>'
      +'<div class="b2t-card b2t-mt16">'+tripRail()+'</div>'+carRowHtml()
      +'<div class="b2t-sub b2t-mt14">'+esc(T('freeCancelNow'))+'</div>';
    f='<button type="button" class="b2t-red" data-a="cancel">'+esc(T('cancelRide'))+'</button><a class="b2t-link" href="terms.html" target="_blank" rel="noopener">'+esc(T('policy'))+'</a>';
  }else if(p==='enroute'){
    h='<span class="b2t-pill b2t-gold"><span class="b2t-dot"></span>'+esc(T('enroute'))+'</span>'
      +'<h1 class="b2t-mt10">'+esc(T('enrouteTitle',{n:firstName(d.driver_name)}))+'</h1>'+'<div class="b2t-otherslot" data-k="other"></div>'+'<div class="b2t-sub" data-k="etaSub"></div>'
      +'<div class="b2t-mt16">'+drvHtml(d)+'</div>'+codeHtml()
      +'<div class="b2t-card b2t-mt16">'+tripRail()+'</div>';
    f=actsHtml(['msg','call','share','sup']);
  }else if(p==='arrived'){
    h='<span class="b2t-pill b2t-green"><span class="b2t-dot"></span>'+esc(T('arrived'))+'</span>'
      +'<h1 class="b2t-mt10">'+esc(T('arrivedTitle'))+'</h1>'+'<div class="b2t-otherslot" data-k="other"></div>'+'<div class="b2t-sub">'+esc(T('waitsAt',{p:placeName(b.pickup)||T('pickup')}))+'</div>'
      +'<div class="b2t-card b2t-mt16 b2t-wait"><svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="none" stroke="#1c1c24" stroke-width="6"/><circle class="b2t-wfg" data-k="wring" cx="32" cy="32" r="27" fill="none" stroke="#E8C547" stroke-width="6" stroke-dasharray="169.65" stroke-dashoffset="0" transform="rotate(-90 32 32)" stroke-linecap="round"/><text data-k="wtxt" x="32" y="37" text-anchor="middle" fill="#fff" font-size="15" font-weight="700" font-family="Inter,system-ui,sans-serif"></text><text data-k="wtxt2" x="32" y="45" text-anchor="middle" fill="#fff" fill-opacity=".8" font-size="10.5" font-weight="700" font-family="Inter,system-ui,sans-serif"></text></svg>'
      +'<div><b data-k="wtitle"></b><div class="b2t-sub" style="margin:2px 0 0" data-k="wsub"></div></div></div>'
      +'<div class="b2t-mt16">'+drvHtml(d)+'</div>'
      +(S.pin?codeHtml():'<button type="button" class="b2t-ghost b2t-mt16" data-a="meet">'+esc(T('meet'))+'</button>');
    f=actsHtml(['msg','call','share','sup']);
  }else if(p==='trip'){
    h='<span class="b2t-pill b2t-gold">'+esc(T('intrip'))+'</span>'
      +'<h1 class="b2t-mt10">'+esc(T('goingTo',{p:destShort()}))+'</h1>'+'<div class="b2t-otherslot" data-k="other"></div>'+'<div class="b2t-sub" data-k="etaSub"></div>'
      +'<div class="b2t-mt14"><div class="b2t-bar"><i data-k="prog"></i></div></div>'
      +'<div class="b2t-mt18">'+drvHtml(d)+'</div>'
      +'<div class="b2t-card b2t-mt16">'+tripRail(b.intrip_seen?T('pickedAt',{t:clock(b.intrip_seen)}):placeSub(b.pickup))+'</div>'
      +'<div class="b2t-chips b2t-mt14"><button type="button" class="b2t-chip" data-a="stop">'+esc(T('addStop'))+'</button><button type="button" class="b2t-chip" data-a="dest">'+esc(T('changeDest'))+'</button></div>'+docsHtml();
    f=actsHtml(['msg','share','call','sup']);
  }else if(p==='done'){
    return renderDone();
  }else return;
  mount(h,f,backFn());
}
/* back: lo que hace la flecha propia del panel (data-a="back"); a
   B2.setPanel no se le pasa para que no salgan dos flechas */
function mount(h,f,back,cls){
  var node=document.createElement('div');
  node.className='b2t'+(isMob()?' b2t--m':'')+(cls?' '+cls:'');
  node.innerHTML='<div class="b2t-scroll b2t-in">'+h+'</div>'+(f?'<div class="b2t-foot">'+f+'</div>':'');
  node.addEventListener('click',onClick);
  S.root=node;
  var host=null;
  S.back=back||null;
  /* el chat abre a pantalla completa en el teléfono, como en la app (dueño 2026-12-22) */
  try{host=B2.setPanel(node,{full:cls==='b2t-sub-chat'&&isMob(),back:null});}catch(e){warn('setPanel',e);}
  S.host=host&&host.nodeType===1?host:node;
  sheetWire();sheetApply();
  updLive();updUnread();updOther();
}
/* ══════════════ la hoja del teléfono: cerrada o abierta (dueño 2026-12-22) ══════════════
   "El sheet no debe tener scroll, solo si se abre o se cierra": dos
   posiciones. Cerrada (así abre): lo principal y la ruta completa arriba en
   el mapa; lo que no cabe se desvanece, nada se desliza por dentro. Abierta:
   todo el contenido. Se cambia deslizando la hoja o tocando la barrita, y
   cada cambio vuelve a encuadrar la ruta en la franja de mapa que queda.
   Las páginas de adentro (mensajes, propina, cambiar destino) y el final
   del viaje van siempre abiertas. */
function sheetOpen(){if(!S)return true;if(S.sub||S.phase==='done'||S.phase==='cxl')return true;return !!S.sheet;}
function sheetApply(){
  if(!S||!S.host||!S.host.classList)return;var h=S.host;
  if(!isMob()){sheetOff(h);return;}
  h.classList.add('b2t-sheet');
  h.classList.toggle('b2t-s-peek',!sheetOpen());
  /* abierta por el pasajero: deja una franja de mapa arriba y ahí va la ruta
     completa, con los pines chicos y sin letreros */
  /* (dueño 2026-12-22: "cuando se abra el sheet debe verse la ruta completa
     igual"): también en recibo, Waybill, soporte y al terminar. Las páginas
     donde se escribe o se elige en el mapa usan toda la pantalla. */
  var wide=S.sub==='chat'||S.sub==='note'||S.sub==='rc'||S.sub==='tip';
  var band=sheetOpen()&&!wide&&S.phase!=='cxl';
  h.classList.toggle('b2t-s-open',band);
  try{document.documentElement.classList.toggle('b2t-tight',band);}catch(_){}
  h.setAttribute('data-ph',S.phase||'');
  clearTimeout(S.sheetT);
  S.sheetT=setTimeout(function(){if(!S||S.ended)return;if(LIVE[S.phase])wake();else if(!wide&&S.phase!=='cxl'&&!(S.introUntil&&Date.now()<S.introUntil))fitStatic();},380);
}
function sheetSet(open){
  if(!S||!isMob()||S.sub||S.phase==='done'||S.phase==='cxl')return;
  open=!!open;if(!!S.sheet===open)return;S.sheet=open?1:0;sheetApply();
}
function sheetOff(h){try{document.documentElement.classList.remove('b2t-tight');if(h&&h.classList){h.classList.remove('b2t-sheet','b2t-s-peek','b2t-s-open');h.removeAttribute('data-ph');}}catch(_){}}
function sheetWire(){
  var h=S&&S.host;if(!h||h.__b2tSheet||!h.addEventListener)return;h.__b2tSheet=true;
  var y0=null,sc0=0;
  h.addEventListener('touchstart',function(e){
    y0=null;if(!S||S.host!==h||!isMob())return;
    var t=e.touches&&e.touches[0];if(!t)return;
    var off=t.clientY-h.getBoundingClientRect().top;
    var sc=h.querySelector('.b2t-scroll');sc0=sc?sc.scrollTop:0;
    /* cerrada: toda la hoja la mueve; abierta: su parte de arriba, o el contenido si está en su tope */
    if(!sheetOpen()||off<=72||sc0<=0)y0=t.clientY;
  },{passive:true});
  h.addEventListener('touchend',function(e){
    if(y0==null||!S||S.host!==h)return;
    var t=e.changedTouches&&e.changedTouches[0];if(!t){y0=null;return;}
    var dy=t.clientY-y0;y0=null;
    var sc=h.querySelector('.b2t-scroll');
    if(sc&&Math.abs(sc.scrollTop-sc0)>4)return;
    if(dy<=-24)sheetSet(true);else if(dy>=24)sheetSet(false);
  },{passive:true});
  /* tocar la barrita (el borde de arriba de la hoja) abre o cierra */
  h.addEventListener('click',function(e){
    if(e.target!==h||!S||S.host!==h||!isMob())return;
    sheetSet(!sheetOpen());
  });
}
function q(k){return S&&S.root?S.root.querySelector('[data-k="'+k+'"]'):null;}
function setText(k,v){var e=q(k);if(e&&e.textContent!==v)e.textContent=v;}

/* lo que cambia sin volver a pintar el panel (cada segundo y en cada sondeo) */
function updDriver(){
  if(!S.root||S.sub)return;var el=q('drv');if(!el)return;
  paintCar();
  var html=drvHtml(S.d);var sig=html.length+'|'+(S.d.driver_name||'')+(S.d.vehicle_plate||'')+(S.d.driver_photo_url||'')+(S.d.driver_rating||'');
  if(el.__sig===undefined)el.__sig=sig;
  if(el.__sig!==sig){var t=document.createElement('div');t.innerHTML=html;var n=t.firstChild;n.__sig=sig;el.parentNode.replaceChild(n,el);}
}
function etaSecs(){
  var r=S.route,rem=S.trk.remainingM();
  if(r&&r.leg===S.phase&&rem!=null&&r.P.len>0)return Math.max(0,r.duration*rem/r.P.len);
  var m=Number(S.d.eta_minutes);return isFinite(m)&&m>=0?m*60:null;
}
function updLive(){
  if(!S||!S.root||S.sub)return;
  var p=S.phase,b=S.b,now=Date.now();
  if(p==='res'||p==='assigned'){
    var at=toDate(b.scheduled_at);
    if(at){
      setText('left',T('left',{t:spanLeft(at.getTime()-now)}));
      /* Free until the pickup with no driver; with one, until an hour before it. */
      var freeTill=p==='assigned'?new Date(at.getTime()-3600000):at;
      setText('cxTxt',freeTill.getTime()>now?T('freeCancel',{t:clock(freeTill)}):T('cancelMayCost'));
      var bar=q('cxBar');if(bar){var made=Number(b.ts)||now,tot=Math.max(1,at.getTime()-made),f=Math.max(0,Math.min(1,(at.getTime()-now)/tot));bar.style.width=(f*100).toFixed(2)+'%';}
    }
  }
  if(p==='res'&&S.fresh){var ap=approxArrival();setText('approx',ap?T('arriveApprox',{t:clock(ap)}):'');}
  if(p==='enroute'||p==='trip'){
    var sec=etaSecs();
    var m=sec==null?null:Math.max(1,Math.ceil(sec/60));
    if(p==='enroute'){
      var sub=m==null?'':T('arrivesIn',{m:minsTxt(m)});
      if(isReservation()&&b.scheduled_at)sub+=(sub?' · ':'')+T('pickupAt',{t:clock(b.scheduled_at)});
      setText('etaSub',sub);
      chipSet(m==null?'':T('chipEta',{m:minsTxt(m)}),m==null?'':T('chipAt',{t:clock(now+sec*1000)}));
    }else{
      setText('etaSub',m==null?'':T('arriveAt',{t:clock(now+sec*1000),m:minsTxt(m)}));
      chipSet(m==null?'':T('chipTrip',{m:minsTxt(m)}),m==null?'':T('chipTripAt',{t:clock(now+sec*1000)}));
      var pr=q('prog');if(pr){var rem=S.trk.remainingM(),tot=S.tripLen;var f2=(rem!=null&&tot>0)?Math.max(0.02,Math.min(1,1-rem/tot)):null;if(f2!=null)pr.style.width=(f2*100).toFixed(1)+'%';}
    }
  }
  if(p==='arrived'){
    var sched=toDate(b.scheduled_at),seen=Number(b.arrived_seen)||now;
    var ring=q('wring'),C=169.65;
    if(isReservation()&&sched&&sched.getTime()>now){
      /* llegó antes de la hora: la espera cuenta desde la hora de recogida (#57) */
      var left=sched.getTime()-now,span=Math.max(60000,sched.getTime()-seen);
      setText('wtitle',T('earlyTitle',{t:clock(sched)}));setText('wsub',T('earlyNote'));
      /* pasada 1 hora se cuenta en horas: "2 h" y debajo "42 min", nunca "162 min" (dueño 2026-12-22) */
      var ml=Math.ceil(left/60000),wt=q('wtxt');
      if(ml>=60){setText('wtxt',Math.floor(ml/60)+' '+T('h'));setText('wtxt2',(ml%60)+' '+T('min'));if(wt)wt.setAttribute('y','31');}
      else{setText('wtxt',ml+' '+T('min'));setText('wtxt2','');if(wt)wt.setAttribute('y','37');}
      if(ring)ring.style.strokeDashoffset=(C*(1-Math.max(0,Math.min(1,left/span)))).toFixed(2);
    }else{
      var start=S.waitStart!=null?S.waitStart:Math.max(seen,sched?sched.getTime():0),free=(isVip()?10:5)*60000,rest=Math.max(0,Math.min(free,start+free-now));
      if(rest>0){setText('wtitle',T('freeWait'));setText('wsub',T('freeWaitSub',{m:isVip()?10:5}));}
      else{setText('wtitle',T('driverWaiting'));setText('wsub',T('waitDone'));}
      var mm=Math.floor(rest/60000),ss=Math.floor(rest/1000)%60;setText('wtxt',mm+':'+(ss<10?'0':'')+ss);
      setText('wtxt2','');var wt2=q('wtxt');if(wt2)wt2.setAttribute('y','37');
      if(ring)ring.style.strokeDashoffset=(C*(1-rest/free)).toFixed(2);
    }
    chipSet(T('arrivedTitle'),[carLine(S.d).split(' · ')[0],S.d.vehicle_plate].filter(Boolean).join(' · '));
  }
  if(!LIVE[p])chipSet('','');
}
function approxArrival(){var at=toDate(S.b.scheduled_at);if(!at)return null;var mins=S.tripRoute?S.tripRoute.duration/60:(S.b.dur_min||null);return mins?new Date(at.getTime()+mins*60000):null;}
/* reloj de UN segundo para cuentas regresivas: un setTimeout encadenado,
   solo mientras hay algo que cuente */
function startClock(){
  if(!S)return;clearTimeout(S.clockT);
  var p=S.phase;if(!(p==='res'||p==='assigned'||LIVE[p]))return;
  var tick=function(){if(!S||S.ended)return;updLive();S.clockT=setTimeout(tick,1000-(Date.now()%1000)+5);};
  S.clockT=setTimeout(tick,1000-(Date.now()%1000)+5);
}

/* ══════════════ mapa ══════════════ */
function withMap(fn){
  if(!window.B2)return;
  if(S.map){try{fn(S.map);}catch(e){warn('map',e);}return;}
  var g=S.gen;
  Promise.resolve(B2.mapReady||B2.map).then(function(m){
    if(!S||S.gen!==g||!m)return;
    if(!S.map)initMap(m);
    try{fn(S.map);}catch(e){warn('map',e);}
  }).catch(function(e){warn('mapReady',e);});
}
function initMap(m){
  S.map=m;
  /* Mapbox acaba de pintar (también en sus propias animaciones y en la
     inercia de un arrastre): el carro se recoloca con la cámara que se ve */
  S.onRender=function(){try{if(S&&S.car&&LIVE[S.phase])placeCar();}catch(e){warn('render',e);}};
  m.on('render',S.onRender);
  /* el pasajero movió el mapa: 15 s sin encuadrar solo */
  S.onUser=function(e){if(e&&e.originalEvent)S.userAt=Date.now();};
  /* el botón de recentrar del mapa: en vivo vuelve a seguir al carro, si no encuadra la ruta */
  S.onRecenter=function(){if(!S||!S.map)return false;S.userAt=0;if(LIVE[S.phase]){S.cam.tc=null;wake();}else fitStatic();return true;};
  try{B2.onRecenter=S.onRecenter;}catch(_){}
  ['dragstart','zoomstart','rotatestart','pitchstart'].forEach(function(ev){m.on(ev,S.onUser);});
  S.onStyle=function(){S.layers=false;S.trimOk=null;S.lastFrac=-1;S.gradFrac=-1;if(S.route)drawDriverLine();enterMap(true);};
  m.on('style.load',S.onStyle);
  /* la ruta del conductor pudo llegar ANTES que el mapa (al abrir o recargar la
     página con el viaje en vivo): sin esto la línea no salía hasta que la ruta
     se renovaba, 60 s después (dueño 2026-12-22: "y la línea de ruta?") */
  if(S.route&&LIVE[S.phase])drawDriverLine();
}
function tok(){try{return (window.mapboxgl&&mapboxgl.accessToken)||'';}catch(_){return '';}}
function directions(profile,pts,bearing){
  var path=pts.map(function(p){return p[0].toFixed(6)+','+p[1].toFixed(6);}).join(';');
  var u='https://api.mapbox.com/directions/v5/mapbox/'+profile+'/'+path+'?geometries=geojson&overview=full&alternatives=false&access_token='+encodeURIComponent(tok());
  if(bearing!=null&&isFinite(bearing))u+='&bearings='+Math.round((bearing+360)%360)+',45'+';'.repeat(pts.length-1);
  return fetch(u).then(function(r){return r.json();}).then(function(j){
    var rt=j&&j.routes&&j.routes[0];if(!rt||!rt.geometry||!rt.geometry.coordinates)throw new Error('no route');
    return {coords:rt.geometry.coordinates,duration:rt.duration||0,distance:rt.distance||0};
  });
}
function puLL(){var p=S.b.pickup;return pl(p)?[p.lng,p.lat]:null;}
function drLL(){var p=S.b.dropoff;return pl(p)?[p.lng,p.lat]:null;}
/* ruta recogida → destino (una vez por viaje) */
function ensureTripRoute(){
  if(S.tripRoute||S.tripBusy)return;var a=puLL(),c=drLL();if(!a||!c)return;
  if(Array.isArray(S.b.route_coords)&&S.b.route_coords.length>1){var P0=pathOf(S.b.route_coords,0);S.tripRoute={coords:S.b.route_coords,duration:(S.b.dur_min||0)*60,len:P0?P0.len:0};S.tripLen=S.tripRoute.len;enterMap(true);return;}
  S.tripBusy=true;var g=S.gen;
  directions('driving',[a,c]).then(function(r){if(!S||S.gen!==g)return;S.tripBusy=false;var P=pathOf(r.coords,0);S.tripRoute={coords:r.coords,duration:r.duration,len:P?P.len:r.distance};S.tripLen=S.tripRoute.len;enterMap(true);updLive();})
    .catch(function(e){if(!S||S.gen!==g)return;S.tripBusy=false;warn('trip route',e&&e.message);S.framedPhase=null;enterMap();});
}
function pins(pu,dr){
  try{B2.setPins({pickup:pu?S.b.pickup:null,dropoff:dr?S.b.dropoff:null,pickupLabel:pu?(placeName(S.b.pickup)||T('pickup')):'',dropoffLabel:dr?(S.b.airport_code?S.b.airport_code+(S.b.terminal?' · '+destSub():''):placeName(S.b.dropoff)):''});}catch(e){warn('setPins',e);}
}
function drawTrip(style){
  if(!S.tripRoute){try{B2.clearRoute('b2t-trip');}catch(_){}return;}
  try{B2.drawRoute('b2t-trip',S.tripRoute.coords,{style:style,width:style==='faint'?4:4.5});}catch(e){warn('drawRoute',e);}
  if(S.layers&&S.map){try{['b2t-glow','b2t-case','b2t-line'].forEach(function(id){if(S.map.getLayer(id))S.map.moveLayer(id);});}catch(_){}}
}
/* qué se ve en el mapa en cada fase */
function enterMap(force){
  withMap(function(m){
    var p=S.phase;if(!p)return;
    ensureTripRoute();
    if(p==='res'||p==='assigned'||p==='search'){
      clearDriverLine();removeCar();chipSet('','');
      if(!S.tripRoute&&S.tripBusy)return;   /* la ruta viene en camino: pines, cámara y línea salen juntos al llegar */
      if(S.tripRoute&&!S.introDone&&!noMotion()){S.introDone=true;S.framedPhase=p;introStatic();}
      else{
        if(!S.introBusy)drawTrip('gold');pins(true,true);
        if(force===true||S.framedPhase!==p){S.framedPhase=p;if(!S.introBusy)fitStatic();}
      }
    }else if(p==='enroute'){
      drawTrip('faint');pins(true,false);ensureCar();
    }else if(p==='arrived'){
      drawTrip('faint');pins(true,false);clearDriverLine();ensureCar();
    }else if(p==='trip'){
      try{B2.clearRoute('b2t-trip');}catch(_){}
      pins(false,true);ensureCar();
    }else if(p==='done'){
      drawTrip('faint');pins(true,true);clearDriverLine();removeCar();chipSet('','');
      if(force===true||S.framedPhase!==p){S.framedPhase=p;fitStatic();}
    }
    if(LIVE[p]){S.framedPhase=p;wake();}
  });
}
function noMotion(){try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(_){return false;}}
/* la entrada de la página, como al reservar (flow.js showRoute) y como la
   app: caen los pines, la cámara encuadra la ruta inclinada, la línea se
   dibuja y la vista se endereza. Una vez por viaje abierto. Antes los pines
   salían solos y la línea aparecía después, cuando llegaba la ruta. */
function introStatic(){
  /* en el teléfono la hoja tarda un momento en tomar su alto: el encuadre se
     mide después, si no la recogida quedaba debajo de la hoja */
  var g=S.gen,wait=isMob()?440:0;S.introBusy=true;S.introUntil=Date.now()+wait+3500;
  try{B2.clearRoute('b2t-trip');}catch(_){}
  setTimeout(function(){if(!S||S.gen!==g)return;pins(true,true);fitStatic(2200,32);},wait);
  setTimeout(function(){if(!S||S.gen!==g)return;S.introBusy=false;if(!LIVE[S.phase]&&S.phase!=='done')drawTrip('gold');},wait+550);
  setTimeout(function(){
    if(!S||S.gen!==g||!S.map||LIVE[S.phase])return;
    if(S.userAt&&Date.now()-S.userAt<4000)return;
    fitStatic(900,0);   /* se endereza y queda el encuadre exacto, con la ruta completa */
  },wait+2450);
}
function fitStatic(dur,pitch){
  var m=S.map;if(!m)return;var pts=[];
  if(S.tripRoute)pts=S.tripRoute.coords.slice();else{var a=puLL(),c=drLL();if(a)pts.push(a);if(c)pts.push(c);}
  if(!pts.length||(!S.tripRoute&&S.tripBusy))return;   /* la ruta viene en camino: encuadra al llegar */
  var bd=new mapboxgl.LngLatBounds(pts[0],pts[0]);pts.forEach(function(c){bd.extend(c);});
  try{m.fitBounds(bd,{padding:camPad(),maxZoom:15.5,bearing:0,pitch:pitch||0,duration:dur||900,essential:true});}catch(e){warn('fit',e);}
}
/* margen del encuadre: lo que tapan el panel/hoja y la guía de arriba */
function camPad(){
  var m=S.map,mob=isMob(),pad=mob?{top:70,bottom:30,left:40,right:40}:{top:110,bottom:70,left:90,right:90};
  /* en vivo el carro (56 px) y la guía de arriba no deben quedar al borde */
  if(LIVE[S.phase]){pad.top=mob?118:130;if(mob){pad.left=52;pad.right=52;pad.bottom=40;}}
  try{
    var r=m.getContainer().getBoundingClientRect(),h=S.host;
    var pb=(h&&h.getBoundingClientRect)?h.getBoundingClientRect():null;
    if(pb&&pb.width>0&&pb.height>0){
      var ix=Math.min(r.right,pb.right)-Math.max(r.left,pb.left),iy=Math.min(r.bottom,pb.bottom)-Math.max(r.top,pb.top);
      if(ix>0&&iy>0){
        if(mob){
          /* teléfono: la hoja siempre tapa de su borde de arriba hacia abajo. Con la
             hoja abierta queda una franja corta de mapa: la ruta COMPLETA se encuadra
             ahí, con márgenes chicos (dueño 2026-12-22) */
          var band=pb.top-r.top,under=Math.max(0,r.bottom-pb.top);
          /* debajo del punto van la mitad del pin y sus chevrones (52 px; 32 con
             los pines chicos de la hoja abierta): nunca bajo la hoja */
          if(!LIVE[S.phase])pad.bottom=64;
          pad.bottom+=under;
          if(band<300){pad.top=Math.max(40,Math.min(pad.top,band*0.3));pad.bottom=under+38;pad.left=pad.right=70;}
        }
        else if(pb.top>r.top+r.height*0.25)pad.bottom+=Math.min(r.height*0.7,r.bottom-pb.top);
        else if(pb.left<=r.left+4&&pb.right<r.left+r.width*0.6)pad.left+=Math.min(r.width*0.6,pb.right-r.left);
        else if(pb.right>=r.right-4&&pb.left>r.left+r.width*0.4)pad.right+=Math.min(r.width*0.6,r.right-pb.left);
      }
    }
    var maxV=r.height-60,maxH=r.width-60;
    if(pad.top+pad.bottom>maxV){var k=maxV/(pad.top+pad.bottom);pad.top*=k;pad.bottom*=k;}
    if(pad.left+pad.right>maxH){var k2=maxH/(pad.left+pad.right);pad.left*=k2;pad.right*=k2;}
  }catch(_){}
  return pad;
}

/* la línea dorada del conductor: fuente con lineMetrics, recortada detrás del carro */
var LYR=['b2t-glow','b2t-case','b2t-line'];
function grad(f){
  f=Math.max(0,Math.min(0.999,f));
  return f<=0.0005?['interpolate',['linear'],['line-progress'],0,'#E8C547',1,'#ffffff']:['interpolate',['linear'],['line-progress'],0,'#E8C547',f,'#E8C547',1,'#ffffff'];
}
function drawDriverLine(){
  var m=S.map,r=S.route;if(!m||!r)return;
  var data={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coordsOf(r.P)}};
  var w=isMob()?4:5;
  try{
    var src=m.getSource('b2t-drv');
    if(src)src.setData(data);
    else{
      m.addSource('b2t-drv',{type:'geojson',data:data,lineMetrics:true});
      m.addLayer({id:'b2t-glow',type:'line',source:'b2t-drv',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#E8C547','line-opacity':.25,'line-width':w+9,'line-blur':4}});
      m.addLayer({id:'b2t-case',type:'line',source:'b2t-drv',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#06070a','line-opacity':.8,'line-width':w+3}});
      m.addLayer({id:'b2t-line',type:'line',source:'b2t-drv',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':w,'line-gradient':grad(0)}});
    }
    S.layers=true;S.lastFrac=-1;S.gradFrac=-1;
    if(S.trimOk==null){
      try{m.setPaintProperty('b2t-line','line-trim-offset',[0,0]);var v=m.getPaintProperty('b2t-line','line-trim-offset');S.trimOk=Array.isArray(v);}catch(_){S.trimOk=false;}
    }
  }catch(e){
    warn('driver line',e);
    /* el estilo aún no terminaba de cargar: se intenta otra vez enseguida */
    var g=S.gen,r0=r;clearTimeout(S.lineT);S.lineT=setTimeout(function(){if(S&&S.gen===g&&S.route===r0&&!S.layers)drawDriverLine();},700);
  }
  trim(true);
}
function clearDriverLine(){
  var m=S&&S.map;if(!m)return;
  try{LYR.forEach(function(id){if(m.getLayer(id))m.removeLayer(id);});if(m.getSource('b2t-drv'))m.removeSource('b2t-drv');}catch(_){}
  S.layers=false;S.lastFrac=-1;S.gradFrac=-1;
}
function trim(force){
  var m=S.map,r=S.route;if(!m||!r||!S.layers)return;
  var t=S.trk,f=null;
  if(t.mode==='line'&&t.f.P===r.P&&t.f.shown!=null)f=progressAt(r.P,r.mc,t.f.shown);
  if(f==null)return;
  if(!force){
    /* el recorte queda bajo el disco del carro (16 px): basta moverlo cada
       medio píxel, y así el mapa no repinta en cada cuadro */
    var mpp=78271.517*Math.cos(r.P.lat0*D2R)/Math.pow(2,m.getZoom());
    if(S.lastS!=null&&S.lastSeq===r&&Math.abs(t.f.shown-S.lastS)/mpp<0.5)return;
  }
  S.lastS=t.f.shown;S.lastSeq=r;S.lastFrac=f;
  if(S.trimOk){
    var v=[0,Math.max(0,Math.min(1,f))];
    try{LYR.forEach(function(id){m.setPaintProperty(id,'line-trim-offset',v);});}catch(e){S.trimOk=false;}
    if(force||Math.abs(f-S.gradFrac)>0.01){S.gradFrac=f;try{m.setPaintProperty('b2t-line','line-gradient',grad(f));}catch(_){}}
  }else{
    /* sin line-trim-offset: se reescribe lo que falta, como mucho 4 veces por segundo */
    var n=nowMs();if(!force&&n-S.trimFallbackAt<250)return;S.trimFallbackAt=n;
    try{m.getSource('b2t-drv').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:sliceFrom(r.P,t.f.shown)}});}catch(_){}
  }
}
/* pide la línea del conductor: al empezar el tramo, si se sale > 40 m
   (como mucho cada 8 s) y para refrescar el tráfico cada 60 s */
function maybeRoute(){
  var p=S.phase,tgt=p==='enroute'?puLL():p==='trip'?drLL():null;
  if(!tgt||!S.trk.has()||S.routeBusy)return;
  var now=Date.now(),r=S.route,need=false;
  if(!r||r.leg!==p)need=true;
  else if(S.trk.lineD>40&&now-S.routeAt>8000)need=true;
  else if(now-S.routeAt>60000)need=true;
  if(!need)return;
  var t=S.trk,origin,brg=null;
  if(r&&r.leg===p&&t.mode==='line'&&t.lineD<=40){origin=t.shown();brg=t.heading;}
  else{origin=t.fix?t.fix.ll:t.shown();brg=t.fix&&t.fix.moving?t.fix.hd:null;}
  if(metersLL(origin,tgt)<25){return;}
  S.routeBusy=true;S.routeAt=now;var g=S.gen,leg=p;
  directions('driving-traffic',[origin,tgt],brg).then(function(res){
    if(!S||S.gen!==g)return;S.routeBusy=false;
    if(S.phase!==leg)return;
    var P=pathOf(res.coords);if(!P)return;
    S.routeSeq=(S.routeSeq||0)+1;S.route={leg:leg,P:P,mc:mercCum(P),duration:res.duration,distance:res.distance,seq:S.routeSeq};
    if(S.dbg)S.dbg.routes++;
    S.trk.setLine(P);drawDriverLine();updLive();wake();
  }).catch(function(e){if(!S||S.gen!==g)return;S.routeBusy=false;warn('directions',e&&e.message);});
}

/* el carro: un div sobre el mapa movido con transform (sin redondear a
   píxel entero como hace mapboxgl.Marker, que daba saltitos de 1 px) */
/* el carro del conductor tal cual (dueño 2026-12-27): SUV si su carro es SUV
   (o la categoría es Premium/VIP), sedán si no, pintado del color de SU carro.
   Misma regla que la app (lib/map/driver_car_sprite.dart). Color desconocido:
   la imagen de siempre por categoría. */
var CAR_SUV_RX=/ (suburban|tahoe|yukon|escalade|traverse|equinox|blazer|trax|trailblazer|acadia|terrain|enclave|encore|envision|explorer|expedition|escape|edge|bronco|ecosport|navigator|aviator|nautilus|corsair|cherokee|wrangler|compass|renegade|wagoneer|durango|highlander|rav4|4runner|sequoia|venza|land cruiser|pilot|passport|cr-v|crv|hr-v|hrv|rogue|pathfinder|murano|armada|kicks|qx60|qx80|qx50|telluride|sorento|sportage|seltos|soul|palisade|santa fe|tucson|kona|venue|atlas|tiguan|taos|id\.4|outback|forester|ascent|crosstrek|cx-5|cx-9|cx-50|cx-90|cx-30|x3|x5|x7|q5|q7|q8|gle|gls|glc|gla|glb|rx|gx|lx|nx|model y|model x|stelvio|macan|cayenne|xc60|xc90|xc40|range rover|defender|discovery|mdx|rdx)[ -]/;
var CAR_COLORS=[[['black','negro','negra'],[20,20,22]],[['white','blanco','blanca','pearl','perla'],[242,243,245]],[['silver','plateado','plateada','plata'],[195,199,204]],[['gray','grey','gris','graphite','grafito','charcoal'],[110,115,122]],[['dark blue','navy','azul oscuro','azul marino'],[27,42,85]],[['blue','azul'],[31,91,214]],[['red','rojo','roja'],[179,20,27]],[['maroon','burgundy','vino','guinda'],[109,26,36]],[['green','verde'],[30,122,60]],[['gold','dorado','dorada','champagne'],[201,169,89]],[['beige','tan','crema'],[205,184,148]],[['brown','café','cafe','marrón','marron'],[107,68,35]],[['yellow','amarillo','amarilla'],[242,194,27]],[['orange','naranja','anaranjado'],[232,112,26]],[['purple','morado','morada','violeta'],[91,42,134]]];
function carSpec(){
  var d=S.d||{},k=tierKey(),txt=(' '+[d.vehicle_color,d.vehicle_make,d.vehicle_model].filter(Boolean).join(' ')+' ').toLowerCase();
  var suv=k==='vip'||k==='premium'||CAR_SUV_RX.test(txt),col=null;
  for(var i=0;i<CAR_COLORS.length&&!col;i++){for(var j=0;j<CAR_COLORS[i][0].length;j++){if(txt.indexOf(' '+CAR_COLORS[i][0][j]+' ')>=0){col=CAR_COLORS[i][1];break;}}}
  return {suv:suv,col:col,sig:(suv?'suv':'sedan')+'|'+(col?col.join(','):'')};
}
function carTopImg(){
  var k=tierKey(),t=String(S.b.vehicle_type||S.b.vehicle||'').toLowerCase(),sp=carSpec();
  var n=sp.col?(sp.suv?'suv':'sedan'):(sp.suv||/electric|suv|suburban|luxury/.test(t))?'suv':(k==='premium'||/sedan|premium/.test(t))?'sedan':'economy';
  var sc=document.querySelector('script[src*="book2/trip.js"]');
  return (sc?sc.src.replace(/trip\.js.*$/,''):'assets/book2/')+'cars/'+n+'.png?v=20261222a';
}
/* pinta la carrocería (gris claro, más clara que el vidrio) del color del
   carro; el vidrio, las luces y los detalles quedan igual */
function paintCar(){
  if(!S||!S.car)return;var sp=carSpec();if(!sp.col){S.carSig=sp.sig;return;}
  if(S.carSig===sp.sig)return;S.carSig=sp.sig;
  var img=S.car.querySelector('.b2t-carimg');if(!img)return;var src=carTopImg(),pic=new Image();
  pic.onload=function(){try{
    var c=document.createElement('canvas');c.width=pic.naturalWidth;c.height=pic.naturalHeight;var x=c.getContext('2d');x.drawImage(pic,0,0);
    var im=x.getImageData(0,0,c.width,c.height),p=im.data,suv=sp.suv,lo=suv?.20:.55,hi=suv?.62:1,gl=suv?.22:.42,cr=sp.col[0]/255,cg=sp.col[1]/255,cb=sp.col[2]/255;
    for(var i=0;i<p.length;i+=4){if(p[i+3]<8)continue;var r=p[i]/255,g=p[i+1]/255,b=p[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx<=0?0:(mx-mn)/mx,l=.299*r+.587*g+.114*b;
      if(sat>=.18||l<=gl||(suv&&l>.66))continue;var ln=Math.min(1,Math.max(0,(l-lo)/(hi-lo))),sh=.38+.62*ln,sp2=Math.min(1,Math.max(0,(ln-.88)/.12))*.55;
      p[i]=Math.round(((cr*sh)*(1-sp2)+sp2)*255);p[i+1]=Math.round(((cg*sh)*(1-sp2)+sp2)*255);p[i+2]=Math.round(((cb*sh)*(1-sp2)+sp2)*255);}
    x.putImageData(im,0,0);if(S&&S.car){var cur=S.car.querySelector('.b2t-carimg');if(cur)cur.src=c.toDataURL('image/png');}
  }catch(e){warn('car paint',e&&e.message);}};
  pic.src=src;
}
function ensureCar(){
  var m=S.map;if(!m||S.car)return;
  var el=document.createElement('div');el.className='b2t-car b2t-hide';
  /* el carrito de la app (visto de arriba, la nariz hacia arriba), según la
     categoría como tracking_map_car.dart; antes era la flecha del conductor
     (dueño 2026-12-22: "no iba a ser un carrito en vez de una flecha") */
  el.innerHTML='<div class="b2t-carr"><img class="b2t-carimg" src="'+esc(carTopImg())+'" alt="" draggable="false"></div>';
  (m.getCanvasContainer()||m.getContainer()).appendChild(el);
  S.car=el;S.carRot=el.firstChild;S.cx=null;S.cy=null;S.crot=null;S.carSig=null;paintCar();
}
function removeCar(){if(S&&S.car){try{S.car.parentNode.removeChild(S.car);}catch(_){}S.car=null;S.carRot=null;}}
function placeCar(){
  var m=S.map,el=S.car;if(!m||!el)return;
  var ll=S.trk.shown();if(!ll){if(!el.classList.contains('b2t-hide'))el.classList.add('b2t-hide');return;}
  var p=m.project(ll),x=p.x-28,y=p.y-28;
  if(S.cx==null||Math.abs(x-S.cx)>0.005||Math.abs(y-S.cy)>0.005){S.cx=x;S.cy=y;el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';}
  if(el.classList.contains('b2t-hide'))el.classList.remove('b2t-hide');
  var hd=S.trk.heading;if(hd!=null){var rot=hd-m.getBearing();if(S.crot==null||angDiff(rot,S.crot)>0.2){S.crot=rot;S.carRot.style.transform='rotate('+rot.toFixed(1)+'deg)';}}
}
/* la guía de arriba del mapa ("Tu conductor llega en 7 min") */
function chipSet(a,b){
  if(!S)return;
  if(!a){if(S.chip){S.chip.classList.remove('b2t-show');}return;}
  var m=S.map;if(!m)return;
  if(!S.chip){var c=document.createElement('div');c.className='b2t-mchip'+(isMob()?' b2t-m':'');c.innerHTML='<b></b><span></span>';m.getContainer().appendChild(c);S.chip=c;void c.offsetWidth;}
  var bb=S.chip.firstChild,ss=S.chip.lastChild;if(bb.textContent!==a)bb.textContent=a;if(ss.textContent!==(b||''))ss.textContent=b||'';ss.style.display=b?'':'none';
  S.chip.classList.add('b2t-show');
}
function removeChip(){if(S&&S.chip){try{S.chip.parentNode.removeChild(S.chip);}catch(_){}S.chip=null;}}

/* cámara en vivo: encuadra carro + lo que le falta + el punto final; se
   desliza ~6 % por cuadro hacia un objetivo que se renueva cada 350 ms
   (nunca salta), y deja de encuadrar 15 s cuando el pasajero mueve el mapa */
function camTarget(){
  var m=S.map,p=S.phase,t=S.trk,pts=[];var car=t.shown();if(car)pts.push(car);
  var end=p==='trip'?drLL():puLL();if(end)pts.push(end);
  if((p==='enroute'||p==='trip')&&S.route&&t.mode==='line'&&t.f.P===S.route.P){var rest=sliceFrom(S.route.P,t.f.shown),step=Math.max(1,Math.floor(rest.length/60));for(var i=0;i<rest.length;i+=step)pts.push(rest[i]);}
  if(pts.length<1)return null;
  var bd=new mapboxgl.LngLatBounds(pts[0],pts[0]);pts.forEach(function(c){bd.extend(c);});
  var cam=null;try{cam=m.cameraForBounds(bd,{padding:camPad(),maxZoom:p==='arrived'?17.2:16.5});}catch(_){cam=null;}
  if(!cam||!cam.center)return null;
  var c=cam.center;return {c:Array.isArray(c)?c:[c.lng,c.lat],z:cam.zoom};
}
function stepCamera(dt,t){
  if(!LIVE[S.phase]||!S.trk.has())return false;
  if(Date.now()-S.userAt<15000)return false;
  if(S.userAt){S.userAt=0;try{B2.recentered();}catch(_){}}   /* volvió a seguir solo: el botón se va */
  var m=S.map;
  if(!S.cam.tc||t-S.cam.at>350){var tg=camTarget();S.cam.at=t;if(tg){S.cam.tc=tg.c;S.cam.tz=tg.z;}}
  if(!S.cam.tc)return false;
  var c=m.getCenter(),z=m.getZoom(),k=1-Math.pow(0.94,Math.max(0.25,dt*60));
  var a=m.project(c),b=m.project(S.cam.tc),dz=S.cam.tz-z;
  if(Math.hypot(b.x-a.x,b.y-a.y)<0.15&&Math.abs(dz)<0.001)return false;
  try{m.jumpTo({center:[c.lng+(S.cam.tc[0]-c.lng)*k,c.lat+(S.cam.tc[1]-c.lat)*k],zoom:z+dz*k});}catch(_){return false;}
  return true;
}
/* UN solo requestAnimationFrame, vivo solo mientras algo se mueve y nunca
   con la pestaña oculta. El carro es DOM: moverlo no obliga a Mapbox a
   repintar el mapa entero; el mapa solo repinta cuando cambia el recorte
   de la línea (≥ 0,5 px) o la cámara. */
function loop(){
  if(!S)return;S.raf=0;if(S.ended||!S.map)return;
  var busy=false;
  try{busy=tick();}catch(e){warn('frame',e);}
  if(busy&&document.visibilityState==='visible')S.raf=requestAnimationFrame(loop);else S.last=0;
}
function tick(){
  var t=nowMs(),dt=S.last?Math.min(0.1,(t-S.last)/1000):1/60;S.last=t;
  var busy=false,c0=S.dbg?performance.now():0;
  if(LIVE[S.phase]&&S.trk.has()){busy=S.trk.step(dt,t);placeCar();trim(false);}
  var rec=S.dbg&&S.car&&S.trk.has()?record(t):null;
  var cam=stepCamera(dt,t);
  if(rec)rec.cost=performance.now()-c0-(rec.mcost||0);
  return busy||cam;
}
function wake(){if(S&&S.map&&!S.raf&&!S.ended&&LIVE[S.phase]&&document.visibilityState==='visible')S.raf=requestAnimationFrame(loop);}
/* medidas para el banco de pruebas (solo con window.__B2T_DEBUG) */
function record(t){
  var r0=performance.now(),m=S.map,ll=S.trk.shown(),p={x:S.cx+28,y:S.cy+28},rec={t:t,x:p.x,y:p.y,mode:S.trk.mode,s:S.trk.mode==='line'?S.trk.f.shown:null,key:S.route?S.route.seq:null,off:Math.hypot(S.trk.off[0],S.trk.off[1])};
  if(S.route&&S.trk.mode==='line'&&S.trk.f.P===S.route.P){
    var P=S.route.P,i0=Math.max(0,segAt(P,S.trk.f.shown-60)),i1=Math.min(P.xs.length-1,segAt(P,S.trk.f.shown+60)+1),best=Infinity;
    var prev=m.project(toLL(P,P.xs[i0],P.ys[i0]));
    for(var i=i0+1;i<=i1;i++){var cur=m.project(toLL(P,P.xs[i],P.ys[i])),dx=cur.x-prev.x,dy=cur.y-prev.y,l2=dx*dx+dy*dy,u=l2>0?((p.x-prev.x)*dx+(p.y-prev.y)*dy)/l2:0;u=u<0?0:u>1?1:u;var ex=prev.x+dx*u-p.x,ey=prev.y+dy*u-p.y;best=Math.min(best,Math.hypot(ex,ey));prev=cur;}
    rec.linePx=best;
    /* dónde corta el recorte (progreso Mercator) contra el centro del carro */
    var cut=pointAt(P,S.trk.f.shown),cp=m.project(cut);rec.cutPx=Math.hypot(cp.x-p.x,cp.y-p.y);
  }
  rec.zoom=m.getZoom();rec.mcost=performance.now()-r0;
  var fr=S.dbg.frames;fr.push(rec);if(fr.length>20000)fr.shift();
  return rec;
}

/* ══════════════ sondeo de datos ══════════════ */
function schedulePoll(ms){
  if(!S||S.ended)return;clearTimeout(S.pollT);if(!ms)return;
  if(document.visibilityState==='hidden')ms=Math.max(ms,15000);
  S.pollT=setTimeout(poll,ms);
}
function poll(){
  if(!S||S.ended)return;
  if(String(S.id).indexOf('TEMP-')===0){return;}
  var g=S.gen,path='/bookings/web/'+bid()+'/status';
  /* con prueba (token del pasajero o la llave de la reserva) mientras falte el
     código y siga antes de la recogida; si el servidor no lo da, se vuelve a
     intentar cada 30 s, nunca en cada sondeo */
  var asRider=hasProof()&&BEFORE_PICKUP[S.phase]&&!S.pin&&Date.now()-(S.pfAt||0)>=30000;
  /* si el POST falla (un servidor sin esta ruta contesta 405) el mismo sondeo
     sigue con el GET de siempre: el viaje nunca se queda sin actualizar */
  var req=asRider?api(path,{method:'POST',body:proof()}).catch(function(e){
    S.pfAt=Date.now();if(errStatus(e)===404)throw e;return api(path);
  }):api(path);
  req.then(function(d){
    if(!S||S.gen!==g||S.ended)return;
    if(asRider)S.pfAt=Date.now();
    S.fails=0;if(d)apply(d);
    schedulePoll(cadence());
  }).catch(function(e){
    if(!S||S.gen!==g||S.ended)return;
    if(errStatus(e)===404){end();forget();showMessage('gone');return;}
    S.fails=(S.fails||0)+1;schedulePoll(Math.min(15000,cadence()*(1+S.fails)));
  });
  if(LIVE[S.phase]&&S.sub!=='chat'&&Date.now()-(S.chatAt||0)>6000){S.chatAt=Date.now();fetchChat(false);}
}
function onVis(){
  if(!S||S.ended)return;
  if(document.visibilityState==='visible'){S.last=0;clearTimeout(S.pollT);poll();wake();startClock();loadOther();}
  else if(S.raf){cancelAnimationFrame(S.raf);S.raf=0;}
}

/* ══════════════ acciones ══════════════ */
function toast(m){try{if(window.B2&&B2.toast)B2.toast(m);else if(window.__vrToast)window.__vrToast(m);}catch(_){}}
function goHome(){try{sheetOff(S&&S.host);sheetOff(document.getElementById('b2-panel'));}catch(_){}try{if(window.B2&&B2.goHome)B2.goHome();}catch(e){warn('goHome',e);}}
function onClick(e){
  var a=e.target.closest?e.target.closest('[data-a]'):null;if(!a||!S)return;
  var act=a.getAttribute('data-a');
  if(act==='back'){if(S.back)S.back();return;}
  if(act==='okfresh'){S.fresh=false;render();return;}
  if(act==='cancel')return doCancel();
  if(act==='msg')return openChat();
  if(act==='call')return doCall();
  if(act==='share')return doShare();
  if(act==='sup')return openSupport();
  if(act==='meet')return meetDriver(a);
  if(act==='note')return openNote();
  if(act==='receipt')return openReceipt();
  if(act==='waybill')return openWaybill();
  if(act==='stop'||act==='dest')return openChange(act);
  if(act==='other'){location.href='profile#scheduled';return;}
}
function confirmBox(text,yes,no,danger){
  return new Promise(function(res){
    var w=document.createElement('div');w.className='b2t-modal';
    w.innerHTML='<div role="dialog" aria-modal="true"><p></p><div class="b2t-mb"><button type="button" class="'+(danger?'b2t-red':'b2t-btn')+'" data-y></button><button type="button" class="b2t-ghost" data-n style="background:none;color:#fff"></button></div></div>';
    w.querySelector('p').textContent=text;w.querySelector('[data-y]').textContent=yes;w.querySelector('[data-n]').textContent=no;
    w.querySelectorAll('button').forEach(function(bt){bt.style.cssText+=';height:48px;border-radius:14px;font-weight:700;width:100%';});
    var done=function(v){w.classList.remove('b2t-show');setTimeout(function(){try{w.parentNode.removeChild(w);}catch(_){}},220);res(v);};
    w.addEventListener('click',function(ev){if(ev.target===w)done(false);});
    w.querySelector('[data-y]').addEventListener('click',function(){done(true);});
    w.querySelector('[data-n]').addEventListener('click',function(){done(false);});
    document.body.appendChild(w);requestAnimationFrame(function(){w.classList.add('b2t-show');});
  });
}
/* What cancelling costs right now (owner 2026-12-25): the server prices the
   road the driver already drove (60 % of the trip on a VIP whose driver
   waits) and signs the amount; the same token goes back with the cancel, so
   what this box says is what is charged. Only for the account the trip
   belongs to (its session goes in the body): a guest, or no quote, keeps
   the older cancel that charges nothing. */
function cancelAskText(qt,res){
  var fee=qt?Number(qt.fee)||0:0;
  if(!qt||fee<=0)return T(res?'cancelAskRes':'cancelAskRide');
  var f=money(fee*100);
  if(qt.rule==='vip_at_pickup')return T('cancelAskVip',{f:f});
  if(qt.rule==='distance'&&Number(qt.miles)>=0.1)return T('cancelAskDist',{f:f,mi:Number(qt.miles).toFixed(1)});
  return T('cancelAskFee',{f:f});
}
function doCancel(){
  var res=S.phase==='res'||S.phase==='assigned';
  var id0=S.id,g0=S.gen;
  var quote=String(id0).indexOf('TEMP-')===0?Promise.resolve(null)
    :(userToken()?api('/bookings/web/'+encodeURIComponent(String(id0))+'/cancel-quote',{method:'POST',body:{user_token:userToken()}}).catch(function(){return null;}):Promise.resolve(null));
  quote.then(function(qt){
    if(!S||S.gen!==g0)return null;
    if(!qt||typeof qt.token!=='string')qt=null;
    return confirmBox(cancelAskText(qt,res),T('yesCancel'),T('keep'),true).then(function(ok){return {ok:ok,qt:qt};});
  }).then(function(r){
    var ok=r&&r.ok,qt=r&&r.qt;
    if(!ok||!S)return;
    var id=S.id,g=S.gen;S.userCancel=true;
    var btn=S.root&&S.root.querySelector('[data-a="cancel"]');if(btn)btn.disabled=true;
    var finish=function(){tombstone(id);forget();teardown();toast(T(res?'resCancelled':'rideCancelled'));goHome();};
    if(String(id).indexOf('TEMP-')===0){finish();return;}
    api('/bookings/web/'+encodeURIComponent(String(id))+'/cancel',{method:'POST',body:qt?{quote_token:qt.token,user_token:userToken()}:{}}).then(function(){if(S&&S.gen===g)finish();})
      .catch(function(e){
        if(!S||S.gen!==g)return;
        S.userCancel=false;if(btn)btn.disabled=false;
        toast(errStatus(e)===409?T('cancelStarted'):T('cancelFail'));
        poll();
      });
  });
}
function doCall(){
  var ph=String(S.d.driver_phone||'').replace(/[^\d+]/g,'');
  if(!ph){toast(T('noPhone'));return;}
  location.href='tel:'+ph;
}
function doShare(){
  var d=S.d,lines=[T('shareTxt')];
  if(d.driver_name)lines.push(T('driverW')+': '+shortName(d.driver_name)+(carLine(d)?' — '+carLine(d):'')+(d.vehicle_plate?' ('+d.vehicle_plate+')':''));
  var a=placeName(S.b.pickup),c=destName();if(a&&c)lines.push(a+' → '+c);
  var sec=etaSecs();if(sec!=null&&S.phase==='trip')lines.push(T('chipTrip',{m:Math.max(1,Math.ceil(sec/60))}));
  lines.push(location.origin+location.pathname);
  var txt=lines.join('\n');
  if(navigator.share){navigator.share({title:'Cruise',text:txt}).catch(function(){});return;}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast(T('shareOk'));}).catch(function(){toast(txt);});return;}
  toast(txt);
}
function waSupport(){
  var msg=T('supportHelp')+(S&&S.id?' #'+S.id:'');
  window.open('https://wa.me/'+SUPPORT_WA+'?text='+encodeURIComponent(msg),'_blank','noopener');
}
function meetDriver(btn){
  if(btn){btn.disabled=true;btn.textContent=T('meetSent');}
  api('/bookings/web/'+bid()+'/rider-confirmed',{method:'POST',body:{}}).then(function(){toast(T('meetSent'));})
    .catch(function(){
      sendMsg(T('meetChat')).then(function(ok){toast(ok?T('meetSent'):T('meetFail'));if(!ok&&btn){btn.disabled=false;btn.textContent=T('meet');}});
    });
}

/* ── prueba de que es SU viaje: el token de la cuenta o la llave de la reserva ── */
var BEFORE_PICKUP={res:1,assigned:1,search:1,enroute:1,arrived:1};
function proof(){var o={},tk=userToken(),k=S&&S.b?S.b.access_key:null;if(tk)o.user_token=tk;if(k)o.access_key=String(k);return o;}
function hasProof(){var o=proof();return !!(o.user_token||o.access_key);}

/* ── código de recogida (dibujo aprobado: 4 casillas doradas) ── */
function codeHtml(){
  if(!S.pin)return '';
  var cells=String(S.pin).split('').map(function(c){return '<i>'+esc(c)+'</i>';}).join('');
  return '<div class="b2t-sec">'+esc(T('codeTitle'))+'</div><div class="b2t-code" role="text" aria-label="'+esc(T('codeTitle')+': '+String(S.pin).split('').join(' '))+'">'+cells+'</div>'
    +'<div class="b2t-sub b2t-mt10">'+esc(T('codeSub'))+'</div>';
}

/* ── nota para el conductor: fila "Nota para el conductor · Editar" ── */
function noteRowHtml(){
  if(S.note===undefined)return '';   /* hasta que el servidor confirmó que es su viaje */
  var n=S.note;
  return '<button type="button" class="b2t-card b2t-note b2t-mt10" data-a="note"><span class="b2t-note__t"><small>'+esc(T('note'))+'</small>'
    +'<b'+(n?'':' class="b2t-muted"')+'>'+esc(n||T('noteEmpty'))+'</b></span><span class="b2t-note__e">'+esc(n?T('noteEdit'):T('noteAdd'))+'</span></button>';
}
function openNote(){
  S.sub='note';var st={busy:false};
  var h=headHtml(T('note'),true)+'<div class="b2t-sub b2t-mt10">'+esc(T('noteSub'))+'</div>'
    +'<textarea class="b2t-input b2t-ta b2t-mt14" data-k="nin" maxlength="60" rows="2" autocomplete="off" placeholder="'+esc(T('noteHint'))+'"></textarea>'
    +'<div class="b2t-cnt" data-k="ncnt"></div>';
  var f='<button type="button" class="b2t-btn" data-k="nok">'+esc(T('noteSave'))+'</button>';
  mount(h,f,closeSub,'b2t-sub-note');
  var inp=q('nin'),ok=q('nok');
  inp.value=S.note||'';
  var cnt=function(){setText('ncnt',inp.value.length+'/60');};
  inp.addEventListener('input',cnt);cnt();
  if(!isMob())setTimeout(function(){try{inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);}catch(_){}},150);
  ok.addEventListener('click',function(){
    if(st.busy||!S)return;
    var v=inp.value.replace(/\s+/g,' ').trim().slice(0,60),g=S.gen,body=proof();
    body.note=v;st.busy=true;ok.disabled=true;
    api('/bookings/web/'+bid()+'/rider-note',{method:'POST',body:body}).then(function(r){
      if(!S||S.gen!==g)return;
      S.note=r&&typeof r.note==='string'?r.note:v;toast(T('noteSaved'));closeSub();
    }).catch(function(e){
      if(!S||S.gen!==g)return;
      st.busy=false;ok.disabled=false;toast(errStatus(e)===409?T('noteLate'):T('noteFail'));
    });
  });
}

/* ── soporte: hoja propia dentro del panel ── */
function closeSub(){if(!S)return;S.sub=null;clearTimeout(S.chatT);render();}
/* ══════════════ recibo y Waybill del viaje (dueño 2026-12-22) ══════════════
   Como en la app: el pasajero ve el recibo (las líneas suman el total, las
   horas en el reloj de la recogida, con qué pagó) y el Waybill de SU viaje,
   reservado, en curso o terminado. Sale del servidor con la sesión de la
   cuenta (GET /auth/web/trips/{id}/receipt y /waybill): un invitado sin
   cuenta no los tiene y no ve los botones. El Waybill va en inglés a
   propósito (es lo que lee un oficial) y nunca trae la licencia. */
var IC_DOC={
 receipt:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
 waybill:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>'
};
function docsHtml(){
  if(!userToken())return '';
  return '<div class="b2t-docs b2t-mt10"><button type="button" class="b2t-doc" data-a="receipt">'+IC_DOC.receipt+'<span>'+esc(T('receipt'))+'</span></button>'
    +'<button type="button" class="b2t-doc" data-a="waybill">'+IC_DOC.waybill+'<span>'+esc(T('waybill'))+'</span></button></div>';
}
/* "2026-12-22T10:15:00" (reloj del lugar de recogida, sin zona) → "10:15 AM" / "22 dic 2026" */
function wallParts(sx){var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(sx||''));return m?{y:+m[1],mo:+m[2],d:+m[3],h:+m[4],mi:+m[5]}:null;}
function wallClock(sx){var p=wallParts(sx);if(!p)return '';var h=p.h%12||12;return h+':'+(p.mi<10?'0':'')+p.mi+' '+(p.h<12?'AM':'PM');}
function wallDay(sx){var p=wallParts(sx);if(!p)return '';var M=lang()==='en'?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];return lang()==='en'?M[p.mo-1]+' '+p.d+', '+p.y:p.d+' '+M[p.mo-1]+' '+p.y;}
function docFetch(kind,draw){
  var gen=S.gen,box=q('doc');
  function fail(e){
    if(!S||S.gen!==gen||S.sub!==kind)return;var b2=q('doc');if(!b2)return;
    var st=errStatus(e);
    b2.innerHTML='<button type="button" class="b2t-docmsg" data-k="docretry">'+esc(st===401||st===403?T('rcSign'):T('rcFail'))+'</button>';
    var bt=q('docretry');if(bt&&st!==401&&st!==403)bt.addEventListener('click',function(){b2.innerHTML='<div class="b2t-docmsg">'+esc(T('rcLoad'))+'</div>';docFetch(kind,draw);});
  }
  if(box)box.innerHTML='<div class="b2t-docmsg">'+esc(T('rcLoad'))+'</div>';
  var pr;try{pr=B2.railway('/auth/web/trips/'+bid()+'/'+kind);}catch(e){return fail(e);}
  Promise.resolve(pr).then(function(j){
    if(!S||S.gen!==gen||S.sub!==kind)return;var b2=q('doc');if(!b2||!j)return fail({});
    b2.innerHTML=draw(j);
  }).catch(fail);
}
function rcMoney(c){c=Math.round(Number(c)||0);return (c<0?'−':'')+'$'+(Math.abs(c)/100).toFixed(2);}
function receiptHtml(r){
  var st=String(r.trip_status||'').toLowerCase();
  var word=st==='completed'?T('rcS_done'):(st==='cancelled'||st==='canceled')?T('rcS_cxl'):st.indexOf('scheduled')===0?T('rcS_res'):T('rcS_live');
  var cls=st==='completed'?'b2t-green':(st==='cancelled'||st==='canceled')?'':'b2t-gold';
  var lt=r.local_times||{},day=wallDay(lt.dropoff||lt.pickup||lt.requested);
  var h='<div class="b2t-rchead"><span class="b2t-pill '+cls+'">'+esc(word)+'</span><span class="b2t-rcno">'+esc(r.receipt_number||'')+(day?' · '+esc(day):'')+'</span></div>';
  h+='<div class="b2t-rctot"><span>'+esc(T('rcTotal'))+'</span><b>'+rcMoney(r.total_cents)+'</b></div>';
  if(!r.is_final&&st!=='cancelled'&&st!=='canceled')h+='<div class="b2t-sub" style="margin:2px 0 0">'+esc(T('rcNotFinal'))+'</div>';
  var items=Array.isArray(r.items)?r.items:[];
  h+='<div class="b2t-card b2t-mt16 b2t-rcl">'+items.map(function(it){
    var lbl=lang()==='en'?(it.label_en||it.label_es):(it.label_es||it.label_en),c=Number(it.amount_cents)||0;
    return '<div class="b2t-rcrow"><div><b>'+esc(lbl||'')+'</b>'+(it.detail?'<span>'+esc(it.detail)+'</span>':'')+'</div><em'+(c<0?' class="b2t-neg"':'')+'>'+rcMoney(c)+'</em></div>';
  }).join('')+'<div class="b2t-rcrow b2t-rcsum"><div><b>'+esc(T('rcTotal'))+'</b></div><em>'+rcMoney(r.total_cents)+'</em></div></div>';
  var pw=r.paid_with,payLbl=(pw&&pw.label)||r.payment_method||(S.b&&S.b.payment_label)||'';
  if(payLbl||pw)h+='<div class="b2t-sec">'+esc(T('rcPay'))+'</div><div class="b2t-card b2t-rcpay"><b>'+esc(payLbl||'—')+'</b>'+(pw&&pw.state&&STR[lang()]['rcP_'+pw.state]?'<span>'+esc(T('rcP_'+pw.state))+'</span>':'')+'</div>';
  h+='<div class="b2t-sec">'+esc(T('rcTrip'))+'</div><div class="b2t-card">'+railHtml(String(r.pickup_address||'').split(',')[0],[lt.pickup?T('rcPick')+' '+wallClock(lt.pickup):(lt.requested?T('rcReq')+' '+wallClock(lt.requested):''),String(r.pickup_address||'').split(',').slice(1,3).join(',').trim()].filter(Boolean).join(' · '),String(r.dropoff_address||'').split(',')[0],[lt.dropoff?T('rcDrop')+' '+wallClock(lt.dropoff):'',String(r.dropoff_address||'').split(',').slice(1,3).join(',').trim()].filter(Boolean).join(' · '))+'</div>';
  var dv=r.driver;
  if(dv&&dv.name)h+='<div class="b2t-sec">'+esc(T('rcDriver'))+'</div><div class="b2t-card b2t-rcpay"><b>'+esc(dv.name)+'</b><span>'+esc([[dv.vehicle_make,dv.vehicle_model].filter(Boolean).join(' '),dv.plate].filter(Boolean).join(' · '))+'</span></div>';
  h+='<button type="button" class="b2t-ghost b2t-mt16" data-a="waybill"><span class="b2t-gi">'+IC_DOC.waybill+esc(T('waybill'))+'</span></button>';
  return h;
}
function openReceipt(){
  if(!S)return;S.sub='receipt';
  mount(headHtml(T('receipt'),true)+'<div data-k="doc"></div>','',closeSub,'b2t-sub-doc');
  docFetch('receipt',receiptHtml);
}
function waybillHtml(w){
  var t=w.trip||{};
  function row(k,v){return '<div class="b2t-wbrow"><span>'+esc(k)+'</span><b>'+esc(v||'—')+'</b></div>';}
  var stw={completed:'Completed',cancelled:'Cancelled',in_progress:'In progress',scheduled:'Scheduled'}[String(t.status||'')]||String(t.status||'').replace(/_/g,' ').replace(/^./,function(c){return c.toUpperCase();});
  return '<div class="b2t-wb"><div class="b2t-wbhead"><b>Waybill</b><span data-k="wbclock"></span></div>'
    +row('TCP #',w.tcp||'TCP0052387')+row('Driver’s Name',w.driver_name)+row('Plate #',w.plate)+row('Vehicle',w.vehicle)+row('Requested Via',w.requested_via)
    +row('Passenger Name',t.passenger_name)+row('From',t.from)+row('To',t.to)+row('Requested At',t.requested_at)
    +(t.completed_at?row('Completed At',t.completed_at):'')+row('Status',stw)
    +'</div><div class="b2t-sub b2t-mt10" style="text-align:center">'+esc(T('wbHint'))+'</div>';
}
function openWaybill(){
  if(!S)return;S.sub='waybill';
  mount(headHtml(T('waybill'),true)+'<div data-k="doc"></div>','',closeSub,'b2t-sub-doc');
  docFetch('waybill',waybillHtml);
  /* el reloj en vivo con segundos, como el de la app: prueba que no es una foto */
  var gen=S.gen;clearInterval(S.wbT);
  S.wbT=setInterval(function(){
    if(!S||S.gen!==gen||S.sub!=='waybill'){clearInterval(S&&S.wbT);return;}
    var e=q('wbclock');if(e)e.textContent=new Date().toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'});
  },500);
}
function openSupport(){
  S.sub='support';
  var canCancel=S.phase!=='trip';
  var h=headHtml(T('supTitle'),true)+'<div class="b2t-mt14">'
    +'<button type="button" class="b2t-row" data-s="wa"><i>'+IC.wa+'</i><div><b>'+esc(T('supContact'))+'</b><span>'+esc(T('supContactSub'))+'</span></div><span></span></button>'
    +(S.phase==='trip'?'<button type="button" class="b2t-row" data-s="stop"><i>'+IC.plus+'</i><div><b>'+esc(T('addStop').replace(/^\+\s*/,''))+'</b></div><span></span></button><button type="button" class="b2t-row" data-s="dest"><i>'+IC.flag+'</i><div><b>'+esc(T('changeDest'))+'</b></div><span></span></button>':'')
    +(userToken()?'<button type="button" class="b2t-row" data-s="receipt"><i>'+IC_DOC.receipt+'</i><div><b>'+esc(T('receipt'))+'</b></div><span></span></button><button type="button" class="b2t-row" data-s="waybill"><i>'+IC_DOC.waybill+'</i><div><b>'+esc(T('waybill'))+'</b></div><span></span></button>':'')
    +'<button type="button" class="b2t-row b2t-danger" data-s="911"><i>'+IC.sos+'</i><div><b>'+esc(T('sup911'))+'</b><span>'+esc(T('sup911Sub'))+'</span></div><span></span></button>'
    +(canCancel?'<button type="button" class="b2t-row b2t-danger" data-s="cancel"><i>'+IC.x+'</i><div><b>'+esc(T('cancelRide'))+'</b></div><span></span></button>':'')
    +'</div>';
  mount(h,'',closeSub,'b2t-sub-sup');
  S.root.addEventListener('click',function(e){
    var r=e.target.closest&&e.target.closest('[data-s]');if(!r)return;var k=r.getAttribute('data-s');
    if(k==='wa')waSupport();
    else if(k==='911')confirmBox(T('ask911'),T('yes911'),T('keep'),true).then(function(ok){if(ok)location.href='tel:911';});
    else if(k==='cancel'){closeSub();doCancel();}
    else if(k==='stop'||k==='dest')openChange(k);
    else if(k==='receipt')openReceipt();
    else if(k==='waybill')openWaybill();
  });
}

/* ── chat con el conductor (mismo canal que book.html) ── */
function isDriverMsg(m){
  var role=String(m.sender_role||m.sender_type||m.from||m.from_role||m.role||'').toLowerCase();
  if(role)return role==='driver'||role==='conductor'||role==='dr';
  if(m.from_driver===true||m.is_driver===true)return true;
  if(m.from_rider===true||m.is_rider===true)return false;
  var sid=m.sender_id||m.user_id||m.from_id||null;
  if(S.d.driver_id&&sid)return String(sid)===String(S.d.driver_id);
  return !!sid;
}
function msgKey(m){return String(m.id||'')+'~'+String(m.created_at||'')+'~'+String(m.message||m.text||m.body||'');}
function fetchChat(open){
  if(!S||String(S.id).indexOf('TEMP-')===0)return Promise.resolve();
  /* el chat tiene llave (dueño 2026-12-26): solo con la cuenta o la llave de la reserva */
  if(!hasProof()){lockChat();return Promise.resolve();}
  var g=S.gen;
  return api('/bookings/web/'+bid()+'/chat/list',{method:'POST',body:proof()}).then(function(d){
    if(!S||S.gen!==g)return;
    var list=(d&&(d.messages||d.data||d.items))||(Array.isArray(d)?d:[]);if(!Array.isArray(list))list=[];
    var c=S.chat,dk=list.filter(isDriverMsg).map(msgKey);
    if(open||S.sub==='chat'){c.lastSeen=dk.length;c.unread=0;renderChat(list);markSeen(dk.length);}
    else{if(c.lastSeen==null)c.lastSeen=dk.length;c.unread=Math.max(0,dk.length-c.lastSeen);}
    c.list=list;updUnread();
  }).catch(function(e){if(errStatus(e)===403)lockChat();});
}
function lockChat(){
  if(!S)return;S.chat.locked=true;
  if(S.sub!=='chat'||!S.root)return;
  var body=S.root.querySelector('[data-k="msgs"]'),f=S.root.querySelector('[data-k="cform"]');
  if(f)f.style.display='none';
  if(body&&!body.querySelector('.b2t-empty--lock')){body.innerHTML='<div class="b2t-empty b2t-empty--chat b2t-empty--lock"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>'+esc(T('chatLocked'))+'</span></div>';S.chat.sig='';}
}
/* el conductor ve ✓✓ cuando el pasajero de la web leyó (dueño 2026-12-26):
   una vez por cada mensaje nuevo del conductor, solo con prueba de que es su viaje */
function markSeen(n){
  var c=S.chat;if(!n||n<=(c.seenSent||0)||!hasProof())return;
  c.seenSent=n;
  api('/bookings/web/'+bid()+'/chat/seen',{method:'POST',body:proof()}).catch(function(){if(S)S.chat.seenSent=0;});
}
/* ✓ → ✓✓ en mis mensajes sin volver a dibujar el chat */
function patchTicks(list){
  var body=S.root&&S.root.querySelector('[data-k="msgs"]');if(!body)return;
  list.forEach(function(m){
    if(isDriverMsg(m)||m.id==null||!(m.is_read===true||m.read===true))return;
    var ck=body.querySelector('[data-mid="'+String(m.id).replace(/"/g,'')+'"] .b2t-ck');
    if(ck&&ck.textContent!=='✓✓'){ck.textContent='✓✓';ck.className='b2t-ck b2t-read';}
  });
}
function updUnread(){
  if(!S||!S.root)return;var u=S.root.querySelector('[data-k="unread"]');if(!u)return;
  var n=S.chat.unread;if(n>0){u.textContent=n>9?'9+':String(n);u.hidden=false;}else u.hidden=true;
}
function bubble(m,mine){
  var b=document.createElement('div'),dr=mine===true?false:isDriverMsg(m);
  b.className='b2t-bub '+(dr?'b2t-dr':'b2t-me');
  if(!dr&&m.id!=null)b.setAttribute('data-mid',String(m.id));
  var tx=document.createElement('span');tx.textContent=m.message||m.text||m.body||'';b.appendChild(tx);
  var ts=m.created_at?new Date(m.created_at):null,meta=document.createElement('small');
  if(ts&&!isNaN(ts.getTime()))meta.appendChild(document.createTextNode(ts.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})));
  /* mis mensajes: ✓ enviado, ✓✓ azul cuando el conductor lo leyó (como la app) */
  if(!dr){var rd=m.is_read===true||m.read===true,ck=document.createElement('i');ck.className='b2t-ck'+(rd?' b2t-read':'');ck.textContent=rd?'✓✓':'✓';meta.appendChild(ck);}
  if(meta.childNodes.length)b.appendChild(meta);
  if(!dr)return b;
  var row=document.createElement('div');row.className='b2t-brow';
  var av=document.createElement('div');av.className='b2t-bav';av.textContent=(firstName(S&&S.d?S.d.driver_name:'')||'C').charAt(0).toUpperCase();
  row.appendChild(av);row.appendChild(b);return row;
}
function renderChat(list){
  var body=S.root&&S.root.querySelector('[data-k="msgs"]');if(!body)return;
  if(!list.length){if(!body.querySelector('.b2t-empty--chat')){body.innerHTML='<div class="b2t-empty b2t-empty--chat"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span>'+esc(T('chatStart'))+'</span></div>';S.chat.sig='';}return;}
  var sig=list.map(msgKey).join('§');if(sig===S.chat.sig){patchTicks(list);return;}
  var e0=body.querySelector('.b2t-empty');if(e0)e0.remove();
  var add=list;
  if(S.chat.sig&&sig.indexOf(S.chat.sig+'§')===0)add=list.slice(S.chat.sig.split('§').length);else body.innerHTML='';
  add.forEach(function(m){
    var txt=String(m.message||m.text||m.body||'');var tmp=body.querySelectorAll('[data-tmp]');
    for(var i=0;i<tmp.length;i++){if(tmp[i].getAttribute('data-tmp')===txt){tmp[i].remove();break;}}
    body.appendChild(bubble(m));
  });
  S.chat.sig=sig;patchTicks(list);var sc=S.root.querySelector('.b2t-scroll');if(sc)sc.scrollTop=sc.scrollHeight;
}
function sendMsg(text){
  if(!text||!S)return Promise.resolve(false);
  var body=S.root&&S.root.querySelector('[data-k="msgs"]');
  if(body&&S.sub==='chat'){var e0=body.querySelector('.b2t-empty');if(e0)e0.remove();var ob=bubble({message:text},true);ob.setAttribute('data-tmp',text);body.appendChild(ob);var sc=S.root.querySelector('.b2t-scroll');if(sc)sc.scrollTop=sc.scrollHeight;}
  if(!hasProof()){lockChat();return Promise.resolve(false);}
  var pb=proof();pb.message=text;
  return api('/bookings/web/'+bid()+'/chat',{method:'POST',body:pb}).then(function(){return fetchChat(S.sub==='chat').then(function(){return true;});})
    .catch(function(){toast(T('sendFail'));return false;});
}
function openChat(){
  S.sub='chat';S.chat.sig='';S.chat.unread=0;
  /* como el chat con el conductor de la app (chat_screen.dart, dueño 2026-12-22):
     foto con su ✓, nombre, punto verde "En línea", botón de llamar; los mensajes
     suben desde abajo, los míos dorados y los suyos con su inicial al lado */
  var d0=S.d||{},ph=photoOk(d0.driver_photo_url)?'<span class="b2t-avi"><img src="'+esc(d0.driver_photo_url)+'" alt=""'+faceCss(d0.driver_photo_face)+'></span>':IC.silhouette;
  var h='<div class="b2t-chd"><button type="button" class="b2t-back" data-a="back" aria-label="'+esc(T('back'))+'">'+IC.back+'</button>'
    +'<div class="b2t-ava b2t-ava--sm">'+ph+'<span class="b2t-okb">✓</span></div>'
    +'<div class="b2t-chn"><b>'+esc(shortName(d0.driver_name))+'</b><span><i class="b2t-ondot"></i>'+esc(T('online'))+'</span></div>'
    +(d0.driver_phone?'<button type="button" class="b2t-chcall" data-a="call" aria-label="'+esc(T('chatCall'))+'">'+IC.call+'</button>':'')
    +'</div><div class="b2t-msgs" data-k="msgs"><div class="b2t-empty">…</div></div>';
  var f='<form class="b2t-inrow" data-k="cform"><input class="b2t-input" data-k="cin" maxlength="500" autocomplete="off" placeholder="'+esc(T('chatPh'))+'"><button type="submit" class="b2t-send" aria-label="'+esc(T('send'))+'">'+IC.send+'</button></form>';
  mount(h,f,closeSub,'b2t-sub-chat');
  var form=q('cform'),inp=q('cin');
  form.addEventListener('submit',function(e){e.preventDefault();var v=(inp.value||'').trim();if(!v||S.chat.sending)return;inp.value='';S.chat.sending=true;sendMsg(v).then(function(){S.chat.sending=false;});});
  if(!isMob())setTimeout(function(){try{inp.focus();}catch(_){}},200);
  var g=S.gen;
  var loop=function(){if(!S||S.gen!==g||S.sub!=='chat')return;fetchChat(true).then(function(){if(!S||S.gen!==g||S.sub!=='chat')return;S.chatT=setTimeout(loop,document.visibilityState==='hidden'?15000:1500);});};
  loop();
}

/* ── agregar parada / cambiar destino (mismas llamadas y cuentas que book.html) ── */
function tierRates(){var k=tierKey();if(k==='vip')return[2.75,0.50];if(k==='premium')return[1.75,0.30];if(k==='compact')return[1.15,0.22];return[1.00,0.20];}
function geocode(qy){
  var p=S.b.pickup,u='https://api.mapbox.com/geocoding/v5/mapbox.places/'+encodeURIComponent(qy)+'.json?limit=4&country=us&language='+lang()+'&access_token='+encodeURIComponent(tok());
  if(pl(p))u+='&proximity='+p.lng+','+p.lat;
  return fetch(u).then(function(r){return r.json();}).then(function(d){return((d&&d.features)||[]).map(function(f){return{label:f.place_name,lat:f.center[1],lng:f.center[0]};});});
}
function openChange(mode){
  S.sub='rc';var st={mode:mode,pick:null,cents:null,busy:false,seq:0,t:0};
  var h=headHtml(mode==='stop'?T('addStop').replace(/^\+\s*/,''):T('changeDest'),true)
    +'<input class="b2t-input b2t-mt14" data-k="rcin" autocomplete="off" placeholder="'+esc(T(mode==='stop'?'rcStopPh':'rcDestPh'))+'" style="width:100%">'
    +'<div class="b2t-mt10" data-k="rclist"></div><div class="b2t-card b2t-quote" data-k="rcq" hidden><b data-k="rcaddr" style="display:block;font-size:14.5px"></b><div class="b2t-sub" data-k="rcprice"></div></div>';
  var f='<button type="button" class="b2t-btn" data-k="rcok" disabled>'+esc(T('rcConfirm'))+'</button>';
  mount(h,f,closeSub,'b2t-sub-rc');
  var inp=q('rcin'),list=q('rclist'),ok=q('rcok');
  if(!isMob())setTimeout(function(){try{inp.focus();}catch(_){}},150);
  inp.addEventListener('input',function(){
    clearTimeout(st.t);st.pick=null;ok.disabled=true;q('rcq').hidden=true;var v=inp.value.trim();
    if(v.length<3){list.innerHTML='';return;}
    st.t=setTimeout(function(){var seq=++st.seq;geocode(v).then(function(rs){if(seq!==st.seq||!S||S.sub!=='rc')return;
      list.innerHTML='';if(!rs.length){list.innerHTML='<div class="b2t-empty" style="padding:14px">'+esc(T('rcNone'))+'</div>';return;}
      rs.forEach(function(sg){var bt=document.createElement('button');bt.type='button';bt.className='b2t-row';bt.innerHTML='<i>'+IC.pin+'</i><div><b></b></div><span></span>';bt.querySelector('b').textContent=sg.label;bt.addEventListener('click',function(){quote(sg);});list.appendChild(bt);});
    }).catch(function(){});},420);
  });
  function quote(sg){
    list.innerHTML='';inp.value=sg.label;
    var a=puLL(),c=drLL();if(!a||!c){toast(T('rcFail'));return;}
    var base=directions('driving',[a,c]),alt=mode==='stop'?directions('driving',[a,[sg.lng,sg.lat],c]):directions('driving',[a,[sg.lng,sg.lat]]);
    Promise.all([base,alt]).then(function(rr){
      if(!S||S.sub!=='rc')return;
      var r=tierRates(),pm=r[0],pmin=r[1],dmi=(rr[1].distance-rr[0].distance)/1609.344,dmin=Math.ceil(rr[1].duration/60)-Math.ceil(rr[0].duration/60),cents;
      if(mode==='stop'){var road=Math.min(Math.max(dmi,0),200)*pm+Math.min(Math.max(dmin,0),600)*pmin;cents=Math.round((road+2.50)*100);if(cents<250)cents=250;}
      else{var road2=Math.min(Math.max(dmi,-200),200)*pm+Math.min(Math.max(dmin,-600),600)*pmin;cents=Math.round(road2*100);}
      st.pick=sg;st.cents=cents;
      setText('rcaddr',sg.label);setText('rcprice',(mode==='stop'?T('rcStopFee',{a:money(Math.abs(cents))}):(cents>=0?T('rcDestUp',{a:money(Math.abs(cents))}):T('rcDestDown',{a:money(Math.abs(cents))}))));
      q('rcq').hidden=false;ok.disabled=false;
    }).catch(function(){toast(T('rcFail'));});
  }
  ok.addEventListener('click',function(){
    if(!st.pick||st.busy)return;st.busy=true;ok.disabled=true;var pk=st.pick,cents=st.cents,g=S.gen;
    api('/bookings/web/'+bid()+'/'+(mode==='stop'?'stops':'destination'),{method:'POST',body:{lat:pk.lat,lng:pk.lng,label:pk.label,extra_cents:cents}})
      .then(function(){
        if(!S||S.gen!==g)return;
        if(mode==='dest'){S.b.dropoff={lat:pk.lat,lng:pk.lng,address:pk.label,name:''};S.b.airline='';S.b.terminal='';S.b.airport_code='';S.tripRoute=null;S.route=null;S.trk.setLine(null);clearDriverLine();save();}
        toast(T(mode==='stop'?'rcStopOk':'rcDestOk'));closeSub();enterMap(true);maybeRoute();
      })
      .catch(function(){
        if(!S||S.gen!==g)return;
        var line=T(mode==='stop'?'rcChatStop':'rcChatDest',{p:pk.label,a:money(Math.abs(cents))});
        sendMsg(line).then(function(sent){st.busy=false;ok.disabled=false;if(sent){toast(T(mode==='stop'?'rcStopChat':'rcDestChat',{a:money(Math.abs(cents))}));closeSub();}else toast(T('rcFail'));});
      });
  });
}

/* ══════════════ llegaste: calificar + propina ══════════════ */
var CHIPS=['friendly','clean','smooth','route','music'];
function renderDone(){
  var d=S.d,b=S.b,R=S.rate,n=firstName(d.driver_name);
  var fare=Number(d.fare),amt=isFinite(fare)&&fare>0?Math.round(fare*100):(b.amount_cents!=null?Number(b.amount_cents):null);
  var tipDone=Number(d.tip_amount)>0;
  var h='<div class="b2t-sub" style="margin:0;font-size:13px">'+esc(whenLabel(b.done_seen||Date.now()))+'</div>'
    +'<h1 style="margin-top:4px">'+esc(T('doneTitle',{p:destShort()}))+'</h1><div class="b2t-sub">'+esc(T('thanks'))+'</div>'
    +'<div class="b2t-card b2t-mt16 b2t-total"><div><b style="font-size:15px">'+esc(T('total'))+'</b>'+(b.payment_label?'<div class="b2t-sub" style="margin:0">'+esc(b.payment_label)+'</div>':'')+'</div>'+(amt!=null&&isFinite(amt)?'<span class="b2t-amt">'+money(amt)+'</span>':'')+'</div>'+docsHtml();
  if(S.hadDriver||d.driver_name){
    h+='<div class="b2t-sec" style="text-align:center">'+esc(T('howWas',{n:n}))+'</div><div class="b2t-stars" data-k="stars">'+[1,2,3,4,5].map(function(i){return '<button type="button" data-star="'+i+'" aria-label="'+i+'">★</button>';}).join('')+'</div><div class="b2t-starlbl" data-k="starlbl"></div>'
      +'<div class="b2t-chips b2t-cmp" data-k="cmp" hidden>'+CHIPS.map(function(c){return '<button type="button" data-c="'+c+'">'+esc(T('c_'+c))+'</button>';}).join('')+'</div>';
    if(!tipDone)h+='<div class="b2t-sec">'+esc(T('tip'))+'</div><div class="b2t-tips" data-k="tips"><button type="button" data-tip="200">$2</button><button type="button" data-tip="500">$5</button><button type="button" data-tip="1000">$10</button><button type="button" data-tip="other">'+esc(T('tipOther'))+'</button></div>'
      +'<div class="b2t-tipin" data-k="tipin" hidden><span>$</span><input inputmode="decimal" data-k="tipval" placeholder="'+esc(T('tipPh'))+'"></div><div class="b2t-sub b2t-mt10">'+esc(T('tipSub'))+'</div>';
  }
  var f='<button type="button" class="b2t-btn" data-k="rsend" disabled>'+esc(T('send'))+'</button><button type="button" class="b2t-link" data-k="rskip">'+esc(T('notNow'))+'</button>';
  mount(h,f,null,'b2t-done');
  var root=S.root;
  root.addEventListener('click',function(e){
    var t=e.target.closest?e.target:null;if(!t)return;
    var st=t.closest('[data-star]');if(st){R.stars=+st.getAttribute('data-star');syncRate();return;}
    var ch=t.closest('[data-c]');if(ch){var k=ch.getAttribute('data-c');R.chips[k]=!R.chips[k];syncRate();return;}
    var tp=t.closest('[data-tip]');if(tp){var v=tp.getAttribute('data-tip');if(v==='other'){R.custom=!R.custom;R.tip=0;var tv=q('tipval');if(tv)tv.value='';if(R.custom&&tv)setTimeout(function(){try{tv.focus();}catch(_){}},50);}else{var c=+v;R.custom=false;R.tip=R.tip===c?0:c;}syncRate();return;}
    if(t.closest('[data-k="rsend"]'))return sendRate();
    if(t.closest('[data-k="rskip"]'))return finishDone();
  });
  var tv=q('tipval');if(tv)tv.addEventListener('input',function(){var x=parseFloat(String(tv.value).replace(/[^\d.]/g,''));R.tip=isFinite(x)?Math.min(TIP_MAX,Math.round(x*100)):0;syncRate();});
  syncRate();
}
function syncRate(){
  var R=S.rate,root=S.root;if(!root)return;
  root.querySelectorAll('[data-star]').forEach(function(b){b.classList.toggle('b2t-on',+b.getAttribute('data-star')<=R.stars);});
  setText('starlbl',R.stars?T('st'+R.stars):'');
  var cmp=q('cmp');if(cmp){cmp.hidden=R.stars!==5;cmp.querySelectorAll('[data-c]').forEach(function(b){b.classList.toggle('b2t-on',!!R.chips[b.getAttribute('data-c')]);});}
  root.querySelectorAll('[data-tip]').forEach(function(b){var v=b.getAttribute('data-tip');b.classList.toggle('b2t-on',v==='other'?R.custom:(!R.custom&&+v===R.tip&&R.tip>0));});
  var ti=q('tipin');if(ti)ti.hidden=!R.custom;
  var sb=q('rsend');if(sb){sb.textContent=R.tip>=TIP_MIN?T('sendTip',{a:money(R.tip)}):T('send');sb.disabled=R.busy||(R.stars<1&&!(R.tip>=TIP_MIN));}
}
function finishDone(){forget();teardown();goHome();}
function userToken(){try{if(window.B2&&B2.token){var t=B2.token();if(t)return t;}}catch(_){}try{return localStorage.getItem('vr_at')||'';}catch(_){return '';}}
function sendRate(){
  var R=S.rate;if(R.busy)return;
  if(R.tip>0&&R.tip<TIP_MIN){toast(T('tipMin'));return;}
  R.busy=true;syncRate();var g=S.gen;
  var comment=R.stars===5?CHIPS.filter(function(c){return R.chips[c];}).map(function(c){return T('c_'+c);}).join(', '):'';
  var rateP=R.stars>0&&!R.sent?api('/bookings/web/'+bid()+'/rate',{method:'POST',body:{stars:R.stars,comment:comment}}).then(function(){R.sent=true;toast(T('rateOk'));}):Promise.resolve();
  rateP.then(function(){
    if(!S||S.gen!==g)return;
    if(R.tip>=TIP_MIN)return payTip(R.tip);
    finishDone();
  }).catch(function(){if(!S||S.gen!==g)return;R.busy=false;syncRate();toast(T('rateFail'));});
}
function tipPost(body){return api('/bookings/web/'+bid()+'/tip',{method:'POST',body:body});}
function payTip(amt){
  var n=firstName(S.d.driver_name),g=S.gen;
  return tipPost({amount_cents:amt,user_token:userToken()}).then(function(d){
    if(!S||S.gen!==g)return;
    if(d&&d.paid){toast(T('tipOk',{a:money(Number(d.tip_cents)||amt),n:n}));finishDone();return;}
    if(d&&d.status==='requires_payment'&&d.client_secret){openTipPay(d,amt);return;}
    throw new Error('tip');
  }).catch(function(){if(!S||S.gen!==g)return;toast(T('tipFail'));finishDone();});
}
function stripe(){
  try{if(window.B2&&B2.stripe){var s=typeof B2.stripe==='function'?B2.stripe():B2.stripe;if(s)return Promise.resolve(s);}}catch(_){}
  if(window.__b2Stripe)return Promise.resolve(window.__b2Stripe);
  if(window.__vrStripe)return Promise.resolve(window.__vrStripe);
  var mk=function(){window.__b2Stripe=window.Stripe(STRIPE_PK);return window.__b2Stripe;};
  if(window.Stripe)return Promise.resolve(mk());
  return new Promise(function(res,rej){var sc=document.createElement('script');sc.src='https://js.stripe.com/v3/';sc.onload=function(){try{res(mk());}catch(e){rej(e);}};sc.onerror=rej;document.head.appendChild(sc);});
}
function openTipPay(d,amt){
  S.sub='tip';var g=S.gen,n=firstName(S.d.driver_name),els=null,busy=false;
  var h='<div class="b2t-head">'+esc(T('tipPayTitle'))+'</div><div class="b2t-sub">'+esc(T('tipSub'))+'</div><div class="b2t-pay" data-k="pe"></div><div class="b2t-err" data-k="perr"></div>';
  var f='<button type="button" class="b2t-btn" data-k="pok" disabled>'+esc(T('tipPay',{a:money(amt)}))+'</button><button type="button" class="b2t-link" data-k="pskip">'+esc(T('notNow'))+'</button>';
  mount(h,f,null,'b2t-sub-tip');
  var ok=q('pok');
  q('pskip').addEventListener('click',finishDone);
  stripe().then(function(st){
    if(!S||S.gen!==g)return;
    els=st.elements({clientSecret:d.client_secret,appearance:{theme:'night',variables:{colorPrimary:'#E8C547',colorBackground:'#121217',colorText:'#eceef2',colorDanger:'#ff6b6b',borderRadius:'12px',fontFamily:'Inter, system-ui, sans-serif'}}});
    els.create('payment',{layout:'tabs'}).mount(q('pe'));ok.disabled=false;
    ok.addEventListener('click',function(){
      if(busy)return;busy=true;ok.disabled=true;ok.textContent=T('tipPaying');setText('perr','');
      st.confirmPayment({elements:els,confirmParams:{return_url:location.href},redirect:'if_required'}).then(function(res){
        if(res&&res.error){busy=false;ok.disabled=false;ok.textContent=T('tipPay',{a:money(amt)});setText('perr',res.error.message||T('tipFail'));return;}
        /* cobrado: el servidor lo verifica y se lo acredita al conductor; si
           esa llamada falla el dinero ya salió, se confirma igual (book.html) */
        return tipPost({amount_cents:amt,payment_intent_id:d.payment_intent_id||null}).catch(function(e){warn('tip credit',e);}).then(function(){toast(T('tipOk',{a:money(amt),n:n}));finishDone();});
      }).catch(function(){busy=false;ok.disabled=false;ok.textContent=T('tipPay',{a:money(amt)});setText('perr',T('tipFail'));});
    });
  }).catch(function(){toast(T('tipFail'));finishDone();});
}

/* ══════════════ cancelado / sin conductor / ya no existe ══════════════ */
/* Sin conductor (dueño 2026-12-28, viaje #896): qué pasó, qué reserva era,
   que no se cobró nada y si le llegó el correo — lo que dice el servidor
   (no_driver_cancel: hold_released, emailed), nunca adivinado — y
   "Reservar de nuevo" con las mismas direcciones. Queda una tarjeta en el
   inicio (vr_cxl) para cuando vuelva a la página. */
function rememberCxl(){
  try{
    var b=S.b,l=JSON.parse(localStorage.getItem('vr_cxl')||'[]');if(!Array.isArray(l))l=[];
    l=l.filter(function(x){return x&&String(x.id)!==String(b.id)&&Date.now()-(x.ts||0)<86400000;});
    var pl=function(p){return p?{lat:p.lat,lng:p.lng,address:p.address||'',name:placeName(p)}:null;};
    l.unshift({id:String(b.id),ts:Date.now(),at:b.scheduled_at||null,res:isReservation(),refunded:!!(S.nd&&S.nd.refunded),pu:pl(b.pickup),dr:pl(b.dropoff),drName:destName(),tier:tierTitle()});
    localStorage.setItem('vr_cxl',JSON.stringify(l.slice(0,3)));
  }catch(_){}
}
function showNoDriver(){
  var b=S.b,res=isReservation(),at=b.scheduled_at?toDate(b.scheduled_at):null,nd=S.nd||{};
  rememberCxl();
  var h='<div class="b2t-msg b2t-nd"><div class="b2t-ic">'+IC.calx+'</div><h1>'+esc(T(res?'ndResTitle':'ndRideTitle'))+'</h1>'
    +'<div class="b2t-ndcard">'+(at?'<div class="b2t-ndwhen">'+IC.cal+'<b>'+esc(whenLabel(at))+'</b><span>'+esc(tierTitle())+'</span></div>':'')+tripRail()+'</div>'
    +'<div class="b2t-ndrow">'+IC.ok+'<span>'+esc(T(nd.refunded?'ndRefund':nd.hold_released?'ndHold':'ndNoCharge'))+'</span></div>'
    +(nd.emailed?'<div class="b2t-ndrow">'+IC.mail+'<span>'+esc(T('ndMailed'))+'</span></div>':'')
    +'</div>';
  var f='<button type="button" class="b2t-btn" data-m="rebook">'+esc(T('ndRebook'))+'</button><button type="button" class="b2t-link" data-m="contact">'+esc(T('contact'))+'</button>';
  var rb={id:String(b.id),pu:b.pickup,dr:b.dropoff};
  S.phase='cxl';S.sub=null;
  withMap(function(){try{B2.clearRoute('b2t-trip');}catch(_){}try{B2.setPins({pickup:null,dropoff:null});}catch(_){}clearDriverLine();removeCar();removeChip();});
  mount(h,f,null,'b2t-cxl');
  S.root.addEventListener('click',function(e){var m=e.target.closest&&e.target.closest('[data-m]');if(!m)return;var k=m.getAttribute('data-m');
    if(k==='contact'){waSupport();teardown();goHome();return;}
    if(k==='rebook'){teardown();try{sheetOff(document.getElementById('b2-panel'));}catch(_){}if(window.B2&&typeof B2._rebook==='function')B2._rebook(rb);else goHome();}
  });
}
function showMessage(kind){
  /* solo con la palabra del servidor (no_driver_cancel): sin ella puede ser
     que el pasajero o soporte lo cancelaron, y queda el mensaje de antes */
  if(kind==='nodriver'&&S.nd){showNoDriver();return;}
  var ti=kind==='cancelled'?T('cxTitle'):kind==='gone'?T('gone'):T('ndTitle');
  var bo=kind==='cancelled'?T('cxBody'):kind==='gone'?'':T('ndBody');
  var h='<div class="b2t-msg"><div class="b2t-ic">'+IC.warn+'</div><h1>'+esc(ti)+'</h1>'+(bo?'<div class="b2t-sub">'+esc(bo)+'</div>':'')+'</div>';
  var f=kind==='cancelled'?'<button type="button" class="b2t-btn" data-m="contact">'+esc(T('contact'))+'</button><button type="button" class="b2t-link" data-m="close">'+esc(T('close'))+'</button>'
    :'<button type="button" class="b2t-btn" data-m="close">'+esc(kind==='gone'?T('close'):T('retry'))+'</button>';
  S.phase='cxl';S.sub=null;
  withMap(function(){try{B2.clearRoute('b2t-trip');}catch(_){}try{B2.setPins({pickup:null,dropoff:null});}catch(_){}clearDriverLine();removeCar();removeChip();});
  mount(h,f,null,'b2t-cxl');
  S.root.addEventListener('click',function(e){var m=e.target.closest&&e.target.closest('[data-m]');if(!m)return;if(m.getAttribute('data-m')==='contact')waSupport();teardown();goHome();});
}

/* ══════════════ otra reserva (dueño 2026-12-26) ══════════════
   Con sesión, si el pasajero tiene OTRA reserva próxima (soporte puede crear
   varias desde el panel), una línea dorada bajo el encabezado la nombra
   ("Otra reserva · Hoy 11:40 AM · Brickell → Port Everglades") y lleva a
   Viajes Programados. Se pide al abrir el viaje y al volver a la pestaña,
   nunca en un sondeo; la hora es la del lugar de recogida (regla #68, la
   manda el servidor en pickup_local). Invitado: nada. */
function gt(k){try{var s=B2.t(k);return s&&s!==k?s:'';}catch(_){return '';}}
function rvDay(x){
  var L=x&&x.pickup_local;if(!L)return x&&x.scheduled_at?dayLabel(x.scheduled_at)+' '+clock(x.scheduled_at):'';
  var off=Number(L.day_offset);
  try{if(L.zone&&L.date&&B2.parts){var n=B2.parts(Date.now(),L.zone),p=String(L.date).split('-');var o=Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(n.y,n.m-1,n.d))/864e5);if(isFinite(o))off=o;}}catch(_){}
  var day=off===0?T('today'):off===1?T('tomorrow'):(lang()==='en'?gt('wd_'+L.weekday)+' '+gt('mo_'+L.month)+' '+L.day:gt('wd_'+L.weekday)+' '+L.day+' '+gt('mo_'+L.month));
  return day+' '+(L.clock||'');
}
function otherHtml(){
  var x=S&&S.other;if(!x)return '';
  var route=[x.pickup_name||'',x.dropoff_name||''].filter(Boolean).join(' → ');
  return '<button type="button" class="b2t-other" data-a="other">'+IC.cal+'<b>'+esc(T('otherRes'))+'</b><span>'+esc(rvDay(x)+(route?' · '+route:''))+'</span></button>';
}
function updOther(){
  if(!S||!S.root||S.sub)return;var el=q('other');if(!el)return;
  var h=otherHtml();if(el.innerHTML!==h)el.innerHTML=h;
}
function loadOther(){
  if(!S||!window.B2||typeof B2.railway!=='function')return;
  var tk='';try{tk=B2.token?B2.token():'';}catch(_){}
  if(!tk)return;
  var g=S.gen,id=String(S.id);
  B2.railway('/auth/web/reservations').then(function(d){
    if(!S||S.gen!==g)return;
    var l=d&&Array.isArray(d.reservations)?d.reservations:[],o=null;
    for(var i=0;i<l.length;i++){if(String(l[i].id)!==id){o=l[i];break;}}
    S.other=o;updOther();
  }).catch(function(){});
}

/* ══════════════ arrancar / parar ══════════════ */
function end(){if(!S)return;S.ended=true;clearTimeout(S.pollT);clearTimeout(S.clockT);clearTimeout(S.chatT);if(S.raf){cancelAnimationFrame(S.raf);S.raf=0;}}
function detachMap(){
  if(!S||!S.map)return;var m=S.map;
  try{m.off('render',S.onRender);['dragstart','zoomstart','rotatestart','pitchstart'].forEach(function(ev){m.off(ev,S.onUser);});m.off('style.load',S.onStyle);}catch(_){}
  clearDriverLine();removeCar();removeChip();
  try{B2.clearRoute('b2t-trip');}catch(_){}
  try{B2.setPins({pickup:null,dropoff:null});}catch(_){}
}
/* pausa: deja la reserva guardada (el pasajero volvió al inicio) */
function pause(){if(!S)return;end();detachMap();document.removeEventListener('visibilitychange',onVis);clearTimeout(S.sheetT);sheetOff(S.host);try{if(B2.onRecenter===S.onRecenter)B2.onRecenter=null;B2.recentered();}catch(_){}S=null;}
function teardown(){pause();}
function start(booking,opts){
  addStrings();
  if(!window.B2){warn('B2 no está listo');return false;}
  var b=normalize(booking);
  if(b.id==null){warn('booking sin id');return false;}
  if(S)pause();
  /* "¡Viaje reservado!" solo recién hecha la reserva, nunca al recargar */
  if(b._fresh==null)b._fresh=!(opts&&opts.resumed)&&Date.now()-(Number(b.ts)||0)<120000;
  S=newState(b);
  save();
  document.addEventListener('visibilitychange',onVis);
  /* lo primero que se ve, sin esperar al servidor */
  var p0=isReservation()?'res':'search';
  var guess=b.status||b.raw_status?phaseFrom(b):p0;
  if(guess==='cxl'||guess==='done')guess=p0;
  setPhase(guess);
  poll();
  loadOther();
  return true;
}
function resume(){
  var raw=null;try{raw=localStorage.getItem(LS_KEY);}catch(_){}
  if(!raw)return false;var o=null;try{o=JSON.parse(raw);}catch(_){o=null;}
  if(!o||o.id==null)return false;
  try{var lc=JSON.parse(localStorage.getItem('vr_last_cancel')||'null');if(lc&&String(lc.id)===String(o.id)&&Date.now()-(lc.ts||0)<10*60000){forget();return false;}}catch(_){}
  if(o.scheduled_at){var at=toDate(o.scheduled_at);if(at&&Date.now()-at.getTime()>3*86400000){forget();return false;}}
  o._fresh=false;
  return start(o,{resumed:true});
}

window.B2Trip={
  start:function(b,o){try{return start(b,o);}catch(e){warn('start',e);return false;}},
  resume:function(){try{return resume();}catch(e){warn('resume',e);return false;}},
  stop:function(){pause();},
  active:function(){return !!S;},
  _s:function(){return window.__B2T_DEBUG?S:null;},
  _debug:function(){return S?{phase:S.phase,mode:S.trk.mode,route:S.route?{len:S.route.P.len,dur:S.route.duration}:null,dbg:S.dbg,trimOk:S.trimOk,interval:S.trk.interval}:null;},
  _geo:{pathOf:pathOf,coordsOf:coordsOf,progressAt:progressAt,mercCum:mercCum,pointAt:pointAt}
};
try{window.dispatchEvent(new Event('b2trip:ready'));}catch(_){try{var ev=document.createEvent('Event');ev.initEvent('b2trip:ready',true,true);window.dispatchEvent(ev);}catch(__){}}
})();

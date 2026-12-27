/* ═══════════════════════════════════════════════════════════════════════
   Cuenta del pasajero en la web — copia 1:1 de la app.
   Una sola pieza para profile / account / wallet (ES y EN): cada página trae
   <main id="ra-root" data-view="…"> y este archivo pinta la pantalla de
   Cuenta de la app y las que abre (Tus Viajes → Recibo → Waybill, Programar,
   Billetera, Promociones, Configuración → Editar Perfil / Privacidad /
   Acerca de). Los mismos endpoints de siempre (/auth/web/*), la misma sesión
   (vr_at / vr_au). Las llaves NO viven aquí: se leen de la página.
   Estilo del repo: ES5, var + function.
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var root=document.getElementById('ra-root');
if(!root) return;

var EN=(document.documentElement.lang||'es').toLowerCase().indexOf('en')===0;
var ROOT=EN?'../':'';                       /* recursos sin idioma (assets, connect/app) */
var IMG=ROOT+'assets/rider/img/';
var API=root.getAttribute('data-api-base')||'';
var KEY=root.getAttribute('data-web-key')||'';
var PK=root.getAttribute('data-stripe-pk')||'';   /* solo wallet.html la trae */
var DEF=root.getAttribute('data-view')||'home';

function tok(){try{return localStorage.getItem('vr_at')||'';}catch(_){return'';}}
if(!tok()){location.replace('auth');return;}
document.body.classList.add('ra-body');

/* ─────────────── textos: los de la app (lib/l10n) ─────────────── */
var T=EN?{
  newRider:'New rider',secRides:'Rides',secPay:'Payments & Rewards',secSup:'Support & Safety',secAcc:'Account',
  yourTrips:'Your Trips',scheduled:'Scheduled Rides',wallet:'Wallet',promoCodes:'Promo Codes',help:'Help & Safety',
  settings:'Settings',logOut:'Log out',signOutTitle:'Sign Out',signOutQ:'Are you sure you want to sign out?',
  cancel:'Cancel',signOutBtn:'Sign Out',editProfile:'Edit Profile',privacy:'Privacy',about:'About',
  noTrips:'No trips yet',noTripsSub:'Your ride history will appear here',completed:'Completed',cancelled:'Cancelled',
  retry:'Retry',back:'Back',loadErr:'Could not load. Check your connection.',
  hubTitle:'Schedule',hubHead:'Plan ahead. Ride relaxed.',hubSub:"Early flight. Late dinner. Can't-miss meeting... book ahead.",
  hubCta:'Schedule a Ride',yourRes:'Your reservations',today:'Today',tomorrow:'Tomorrow',finding:'Finding driver',
  assigned:'Driver assigned',yourReservation:'Your reservation',onWay:'On the way',arrived:'Arrived',inRide:'In ride',
  onWayT:function(n){return n+' is on the way';},hereT:function(n){return n+' is here';},inTripT:'On your ride',
  pickAt:function(c){return 'Pickup at '+c;},yourDriverIs:'Your driver',
  payMethods:'Payment Methods',noPm:'No payment methods configured',addPmSub:'Add at least one method to pay for rides',
  addPm:'Add Payment Method',def:'Default',expires:'Expires',pmGeneric:'Payment method',pmCard:'Card',
  pmLoadErr:'Could not load your payment methods.',
  mTitle:'Add payment method',mSub:'Card or bank account. Stored securely with Stripe and also available in the app.',
  save:'Save',loading:'Loading…',mNoStripe:'Could not load the payments module. Check your connection and try again.',
  mStartErr:'Could not start the form: ',mSaveErr:'Could not save the payment method.',
  mRegErr:'The card was created but could not be registered; please contact support.',mNotConf:'The payment method was not confirmed. Try again.',
  promos:'Promotions',promoAuto:'Your assigned promotions are applied automatically.',promoAvail:'Available Promos',
  promoNone:'No promos available',promoPast:'Past promos',used:'Used',expired:'Expired',revoked:'Revoked',free:'Free',
  promoApplies:'Applies automatically when you ride',promoReady:'Ready for your next ride',promoNoExp:'No expiration date',
  promoErr:'Could not load your promotions.',
  amountOff:function(a){return a+' off';},percentOff:function(p){return p+'% off';},
  usesLeft:function(r,t){return r+' of '+t+' uses left';},maxMiles:function(m){return 'Up to '+m+' mi';},
  fallbackPct:function(p){return 'Then '+p+'% off';},tiers:function(t){return 'Ride types: '+t;},valid:function(v){return 'Valid: '+v;},
  firstName:'First Name',lastName:'Last Name',email:'Email',phone:'Phone',forgotPw:'Forgot password?',
  nameLock:"Your name can't be changed — it's tied to your account verification.",
  saved:'Details updated.',saveErr:'Could not save your changes.',photoErr:'Could not save the photo on the server. Please try again.',
  imgErr:'We could not read that image. Try another photo.',changePhoto:'Change Photo',
  secLogin:'Logging in to CruiseInRide',password:'Password',pwSub:'Change it any time from the sign-in screen.',
  loginAct:'Login activity',loginNote:"You'll see here the devices you've logged in from within the last 30 days.",
  account:'Account',delAcc:'Delete Account',delAccSub:'Permanently remove your account and all associated data.',
  terms:'Terms of Service',privPolicy:'Privacy Policy',copyright:'@2026 Cruiseinride',
  drvSec:'Driver options',drvApp:'Download the app',drvAppSub:'Finish your registration as a Cruise Driver',
  drvStore:'Driver Store',drvRider:'Register as a Rider',drvRiderSub:'Signs out of this Driver session',
  cruiseDriver:'Cruise Driver',
  overview:'Overview',hi:function(n){return 'Hi, '+n;},ovSub:'Your account at a glance',nextRes:'Next reservation',recent:'Recent trips',seeAll:'View all',seeAllN:function(n){return 'See all '+n;},bookRide:'Book a ride',
  thDate:'Date',thRoute:'Route',thTier:'Ride type',thStatus:'Status',thTotal:'Total',
  rcTitle:'Receipt',rcPaid:'Paid',rcCancelled:'Cancelled',rcProgress:'In progress',rcPending:'Pending',rcNoCharge:'No charge',
  rcSaved:function(a){return 'You saved '+a+' with your promotion';},rcErr:'Could not load the receipt. Tap to try again.',
  rcYourDriver:'Your driver',rcYourRating:'Your rating',rcDist:'Distance',rcDur:'Duration',rcPick:'Pickup',rcArr:'Arrival',
  rcOpts:'OPTIONS',rcWaybill:'Trip waybill',rcWaybillSub:'For airports and ports',rcHelp:'Help with this trip',
  rcHelpSub:'Charges, lost items, safety',rcFoot:function(n){return 'Cruiseinride, Inc. · Receipt '+n;},
  rcPaidWith:function(m){return 'Paid with '+m;},rcTotal:'Total',plate:'PLATE',
  wbErr:'Could not load the waybill. Tap to try again.',wbHint:'Show this page if an officer asks for the trip waybill.',
  wd:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
  mo:['January','February','March','April','May','June','July','August','September','October','November','December'],
  wds:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],mos:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  dev:{}
}:{
  newRider:'Nuevo pasajero',secRides:'Viajes',secPay:'Pagos y recompensas',secSup:'Soporte y seguridad',secAcc:'Cuenta',
  yourTrips:'Tus Viajes',scheduled:'Viajes Programados',wallet:'Billetera',promoCodes:'Códigos Promocionales',help:'Ayuda y Seguridad',
  settings:'Configuración',logOut:'Cerrar sesión',signOutTitle:'Cerrar sesión',signOutQ:'¿Estás seguro de que deseas cerrar sesión?',
  cancel:'Cancelar',signOutBtn:'Cerrar sesión',editProfile:'Editar Perfil',privacy:'Privacidad',about:'Acerca de',
  noTrips:'Sin viajes aún',noTripsSub:'Tu historial de viajes aparecerá aquí',completed:'Completado',cancelled:'Cancelado',
  retry:'Reintentar',back:'Volver',loadErr:'No se pudo cargar. Revisa tu conexión.',
  hubTitle:'Programar',hubHead:'Planifica. Viaja relajado.',hubSub:'Vuelo temprano. Cena tarde. Esa reunión inaplazable... reserva con tiempo.',
  hubCta:'Programar un Viaje',yourRes:'Tus reservas',today:'Hoy',tomorrow:'Mañana',finding:'Buscando conductor',
  assigned:'Conductor asignado',yourReservation:'Tu reserva',onWay:'En camino',arrived:'Llegó',inRide:'En viaje',
  onWayT:function(n){return n+' va en camino';},hereT:function(n){return n+' llegó';},inTripT:'En viaje',
  pickAt:function(c){return 'Recogida a las '+c;},yourDriverIs:'Tu conductor',
  payMethods:'Métodos de Pago',noPm:'No hay métodos de pago configurados',addPmSub:'Agrega al menos un método para pagar viajes',
  addPm:'Añadir Método de Pago',def:'Predeterminada',expires:'Vence',pmGeneric:'Método de pago',pmCard:'Tarjeta',
  pmLoadErr:'No se pudieron cargar tus métodos de pago.',
  mTitle:'Añadir método de pago',mSub:'Tarjeta o cuenta bancaria. Se guarda de forma segura en Stripe y queda disponible también en la app.',
  save:'Guardar',loading:'Cargando…',mNoStripe:'No se pudo cargar el módulo de pagos. Revisa tu conexión e inténtalo de nuevo.',
  mStartErr:'No se pudo iniciar el formulario: ',mSaveErr:'No se pudo guardar el método de pago.',
  mRegErr:'La tarjeta se creó pero no se pudo registrar; contacta soporte.',mNotConf:'No se confirmó el método de pago. Inténtalo de nuevo.',
  promos:'Promociones',promoAuto:'Tus promociones asignadas se aplican automáticamente.',promoAvail:'Promos disponibles',
  promoNone:'No hay promos disponibles',promoPast:'Usadas',used:'Usado',expired:'Vencido',revoked:'Revocada',free:'Gratis',
  promoApplies:'Se aplica solo cuando pides',promoReady:'Lista para tu próximo viaje',promoNoExp:'Sin fecha de vencimiento',
  promoErr:'No se pudieron cargar tus promociones.',
  amountOff:function(a){return a+' de descuento';},percentOff:function(p){return p+'% de descuento';},
  usesLeft:function(r,t){return r+' de '+t+' usos restantes';},maxMiles:function(m){return 'Hasta '+m+' mi';},
  fallbackPct:function(p){return 'Luego '+p+'% de descuento';},tiers:function(t){return 'Categorías: '+t;},valid:function(v){return 'Vigencia: '+v;},
  firstName:'Nombre',lastName:'Apellido',email:'Correo electrónico',phone:'Teléfono',forgotPw:'¿Olvidaste tu contraseña?',
  nameLock:'Tu nombre no se puede cambiar — está ligado a la verificación de tu cuenta.',
  saved:'Datos actualizados.',saveErr:'No se pudieron guardar los cambios.',photoErr:'No se pudo guardar la foto en el servidor. Inténtalo de nuevo.',
  imgErr:'No se pudo leer esa imagen. Prueba con otra foto.',changePhoto:'Cambiar Foto',
  secLogin:'Iniciando sesión en CruiseInRide',password:'Contraseña',pwSub:'Cámbiala cuando quieras desde el inicio de sesión.',
  loginAct:'Actividad de inicio de sesión',loginNote:'Aquí verás los dispositivos desde los que has entrado en los últimos 30 días.',
  account:'Cuenta',delAcc:'Eliminar Cuenta',delAccSub:'Eliminar permanentemente tu cuenta y todos los datos asociados.',
  terms:'Términos de Servicio',privPolicy:'Política de Privacidad',copyright:'@2026 Cruiseinride',
  drvSec:'Opciones Driver',drvApp:'Descargar la app',drvAppSub:'Completa tu registro como Cruise Driver',
  drvStore:'Tienda Driver',drvRider:'Registrar como pasajero',drvRiderSub:'Cierra esta sesión Driver',
  cruiseDriver:'Cruise Driver',
  overview:'Resumen',hi:function(n){return 'Hola, '+n;},ovSub:'Tu cuenta de un vistazo',nextRes:'Próxima reserva',recent:'Viajes recientes',seeAll:'Ver todos',seeAllN:function(n){return 'Ver las '+n;},bookRide:'Reservar un viaje',
  thDate:'Fecha',thRoute:'Ruta',thTier:'Categoría',thStatus:'Estado',thTotal:'Total',
  rcTitle:'Recibo',rcPaid:'Pagado',rcCancelled:'Cancelado',rcProgress:'En curso',rcPending:'Pendiente',rcNoCharge:'Sin cargo',
  rcSaved:function(a){return 'Ahorraste '+a+' con tu promoción';},rcErr:'No se pudo cargar el recibo. Toca para intentar otra vez.',
  rcYourDriver:'Tu conductor',rcYourRating:'Tu calificación',rcDist:'Distancia',rcDur:'Duración',rcPick:'Recogida',rcArr:'Llegada',
  rcOpts:'OPCIONES',rcWaybill:'Waybill del viaje',rcWaybillSub:'Para aeropuertos y puertos',rcHelp:'Ayuda con este viaje',
  rcHelpSub:'Cobros, objetos perdidos, seguridad',rcFoot:function(n){return 'Cruiseinride, Inc. · Recibo '+n;},
  rcPaidWith:function(m){return 'Pagado con '+m;},rcTotal:'Total',plate:'PLACA',
  wbErr:'No se pudo cargar el Waybill. Toca para intentar otra vez.',wbHint:'Muestra esta página si un oficial te pide el Waybill del viaje.',
  wd:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],
  mo:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],
  wds:['lun','mar','mié','jue','vie','sáb','dom'],mos:['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],
  dev:{'Windows PC':'PC con Windows','Android phone':'Teléfono Android','Linux PC':'PC con Linux','Device':'Dispositivo'}
};

/* ─────────────── íconos: los glifos de la app (Material Icons de Flutter) ─────────────── */
var ICONS={"dashboard_rounded":"M3.98 12.98H9.98C10.55 12.98 11.02 12.56 11.02 12V3.98C11.02 3.47 10.55 3 9.98 3H3.98C3.47 3 3 3.47 3 3.98V12C3 12.56 3.47 12.98 3.98 12.98ZM3.98 21H9.98C10.55 21 11.02 20.53 11.02 20.02V15.98C11.02 15.47 10.55 15 9.98 15H3.98C3.47 15 3 15.47 3 15.98V20.02C3 20.53 3.47 21 3.98 21ZM14.02 21H20.02C20.53 21 21 20.53 21 20.02V12C21 11.44 20.53 11.02 20.02 11.02H14.02C13.45 11.02 12.98 11.44 12.98 12V20.02C12.98 20.53 13.45 21 14.02 21ZM12.98 3.98V8.02C12.98 8.53 13.45 9 14.02 9H20.02C20.53 9 21 8.53 21 8.02V3.98C21 3.47 20.53 3 20.02 3H14.02C13.45 3 12.98 3.47 12.98 3.98Z","account_balance_rounded":"M3.98 11.48V15.52C3.98 16.31 4.69 17.02 5.48 17.02C6.33 17.02 6.98 16.31 6.98 15.52V11.48C6.98 10.69 6.33 9.98 5.48 9.98C4.69 9.98 3.98 10.69 3.98 11.48ZM9.98 11.48V15.52C9.98 16.31 10.69 17.02 11.48 17.02C12.33 17.02 12.98 16.31 12.98 15.52V11.48C12.98 10.69 12.33 9.98 11.48 9.98C10.69 9.98 9.98 10.69 9.98 11.48ZM3.52 21.98H19.5C20.34 21.98 21 21.33 21 20.48C21 19.69 20.34 18.98 19.5 18.98H3.52C2.67 18.98 2.02 19.69 2.02 20.48C2.02 21.33 2.67 21.98 3.52 21.98ZM15.98 11.48V15.52C15.98 16.31 16.69 17.02 17.48 17.02C18.33 17.02 18.98 16.31 18.98 15.52V11.48C18.98 10.69 18.33 9.98 17.48 9.98C16.69 9.98 15.98 10.69 15.98 11.48ZM10.55 1.5 2.67 5.67C2.25 5.86 2.02 6.28 2.02 6.75C2.02 7.45 2.58 8.02 3.23 8.02H19.78C20.44 8.02 21 7.45 21 6.75C21 6.28 20.72 5.86 20.34 5.67L12.42 1.5C11.86 1.17 11.16 1.17 10.55 1.5Z","account_balance_wallet_rounded":"M9.98 15.98V8.02C9.98 6.89 10.88 6 12 6H21V5.02C21 3.89 20.11 3 18.98 3H5.02C3.89 3 3 3.89 3 5.02V18.98C3 20.11 3.89 21 5.02 21H18.98C20.11 21 21 20.11 21 18.98V18H12C10.88 18 9.98 17.11 9.98 15.98ZM12.98 8.02C12.47 8.02 12 8.44 12 9V15C12 15.56 12.47 15.98 12.98 15.98H21.98V8.02H12.98ZM15.98 13.5C15.19 13.5 14.48 12.84 14.48 12C14.48 11.16 15.19 10.5 15.98 10.5C16.83 10.5 17.48 11.16 17.48 12C17.48 12.84 16.83 13.5 15.98 13.5Z","add_rounded":"M18 12.98H12.98V18C12.98 18.56 12.56 18.98 12 18.98C11.44 18.98 11.02 18.56 11.02 18V12.98H6C5.44 12.98 5.02 12.56 5.02 12C5.02 11.44 5.44 11.02 6 11.02H11.02V6C11.02 5.44 11.44 5.02 12 5.02C12.56 5.02 12.98 5.44 12.98 6V11.02H18C18.56 11.02 18.98 11.44 18.98 12C18.98 12.56 18.56 12.98 18 12.98Z","arrow_back_ios_new_rounded":"M16.88 2.86C16.41 2.39 15.61 2.39 15.09 2.86L6.7 11.3C6.33 11.67 6.33 12.33 6.7 12.7L15.09 21.09C15.61 21.61 16.41 21.61 16.88 21.09C17.39 20.62 17.39 19.83 16.88 19.36L9.56 12L16.88 4.64C17.39 4.17 17.39 3.38 16.88 2.86Z","arrow_back_rounded":"M18.98 11.02H7.83L12.7 6.14C13.08 5.72 13.08 5.11 12.7 4.69C12.33 4.31 11.67 4.31 11.3 4.69L4.69 11.3C4.31 11.67 4.31 12.33 4.69 12.7L11.3 19.31C11.67 19.69 12.33 19.69 12.7 19.31C13.08 18.89 13.08 18.28 12.7 17.86L7.83 12.98H18.98C19.55 12.98 20.02 12.56 20.02 12C20.02 11.44 19.55 11.02 18.98 11.02Z","arrow_forward_ios_rounded":"M7.36 21C7.88 21.52 8.67 21.52 9.14 21L17.44 12.7C17.86 12.33 17.86 11.67 17.44 11.3L9.14 3C8.67 2.48 7.88 2.48 7.36 3C6.89 3.47 6.89 4.27 7.36 4.73L14.62 12L7.36 19.27C6.89 19.73 6.89 20.53 7.36 21Z","block_rounded":"M12 2.02C6.47 2.02 2.02 6.47 2.02 12C2.02 17.53 6.47 21.98 12 21.98C17.53 21.98 21.98 17.53 21.98 12C21.98 6.47 17.53 2.02 12 2.02ZM3.98 12C3.98 7.59 7.59 3.98 12 3.98C13.83 3.98 15.56 4.64 16.92 5.67L5.67 16.92C4.64 15.56 3.98 13.83 3.98 12ZM12 20.02C10.17 20.02 8.44 19.36 7.08 18.33L18.33 7.08C19.36 8.44 20.02 10.17 20.02 12C20.02 16.41 16.41 20.02 12 20.02Z","camera_alt_rounded":"M9 12C9 10.36 10.36 9 12 9C13.64 9 15 10.36 15 12C15 13.64 13.64 15 12 15C10.36 15 9 13.64 9 12ZM20.02 3.98H16.83L15.61 2.67C15.23 2.25 14.67 2.02 14.11 2.02H9.89C9.33 2.02 8.77 2.25 8.39 2.67L7.17 3.98H3.98C2.91 3.98 2.02 4.92 2.02 6V18C2.02 19.08 2.91 20.02 3.98 20.02H20.02C21.09 20.02 21.98 19.08 21.98 18V6C21.98 4.92 21.09 3.98 20.02 3.98ZM12 17.02C9.23 17.02 6.98 14.77 6.98 12C6.98 9.23 9.23 6.98 12 6.98C14.77 6.98 17.02 9.23 17.02 12C17.02 14.77 14.77 17.02 12 17.02Z","cancel_rounded":"M12 2.02C6.47 2.02 2.02 6.47 2.02 12C2.02 17.53 6.47 21.98 12 21.98C17.53 21.98 21.98 17.53 21.98 12C21.98 6.47 17.53 2.02 12 2.02ZM16.31 16.31C15.89 16.69 15.28 16.69 14.91 16.31L12 13.41L9.09 16.31C8.72 16.69 8.11 16.69 7.69 16.31C7.31 15.89 7.31 15.28 7.69 14.91L10.59 12L7.69 9.09C7.31 8.72 7.31 8.11 7.69 7.69C8.11 7.31 8.72 7.31 9.09 7.69L12 10.59L14.91 7.69C15.28 7.31 15.89 7.31 16.31 7.69C16.69 8.11 16.69 8.72 16.31 9.09L13.41 12L16.31 14.91C16.69 15.28 16.69 15.89 16.31 16.31Z","check_circle_rounded":"M12 2.02C6.47 2.02 2.02 6.47 2.02 12C2.02 17.53 6.47 21.98 12 21.98C17.53 21.98 21.98 17.53 21.98 12C21.98 6.47 17.53 2.02 12 2.02ZM9.28 16.31 5.72 12.7C5.3 12.33 5.3 11.67 5.72 11.3C6.09 10.92 6.7 10.92 7.12 11.3L9.98 14.16L16.88 7.31C17.25 6.89 17.91 6.89 18.28 7.31C18.7 7.69 18.7 8.3 18.28 8.72L10.69 16.31C10.31 16.69 9.7 16.69 9.28 16.31Z","check_rounded":"M9 16.17 5.53 12.7C5.16 12.33 4.5 12.33 4.12 12.7C3.75 13.08 3.75 13.73 4.12 14.11L8.3 18.28C8.67 18.7 9.33 18.7 9.7 18.28L20.3 7.69C20.67 7.31 20.67 6.7 20.3 6.28C19.92 5.91 19.27 5.91 18.89 6.28L9 16.17Z","chevron_left_rounded":"M14.72 6.7C14.3 6.33 13.69 6.33 13.31 6.7L8.72 11.3C8.3 11.67 8.3 12.33 8.72 12.7L13.31 17.3C13.69 17.67 14.3 17.67 14.72 17.3C15.09 16.92 15.09 16.27 14.72 15.89L10.83 12L14.72 8.11C15.09 7.73 15.09 7.08 14.72 6.7Z","chevron_right_rounded":"M9.28 6.7C8.91 7.08 8.91 7.73 9.28 8.11L13.17 12L9.28 15.89C8.91 16.27 8.91 16.92 9.28 17.3C9.7 17.67 10.31 17.67 10.69 17.3L15.28 12.7C15.7 12.33 15.7 11.67 15.28 11.3L10.69 6.7C10.31 6.33 9.7 6.33 9.28 6.7Z","close_rounded":"M18.28 5.72C17.91 5.3 17.3 5.3 16.88 5.72L12 10.59L7.12 5.72C6.7 5.3 6.09 5.3 5.72 5.72C5.3 6.09 5.3 6.7 5.72 7.12L10.59 12L5.72 16.88C5.3 17.3 5.3 17.91 5.72 18.28C6.09 18.7 6.7 18.7 7.12 18.28L12 13.41L16.88 18.28C17.3 18.7 17.91 18.7 18.28 18.28C18.7 17.91 18.7 17.3 18.28 16.88L13.41 12L18.28 7.12C18.7 6.75 18.7 6.09 18.28 5.72Z","computer_rounded":"M20.02 18C21.09 18 21.98 17.11 21.98 15.98V6C21.98 4.92 21.09 3.98 20.02 3.98H3.98C2.91 3.98 2.02 4.92 2.02 6V15.98C2.02 17.11 2.91 18 3.98 18H0.98C0.47 18 0 18.47 0 18.98C0 19.55 0.47 20.02 0.98 20.02H23.02C23.53 20.02 24 19.55 24 18.98C24 18.47 23.53 18 23.02 18H20.02ZM5.02 6H18.98C19.55 6 20.02 6.47 20.02 6.98V15C20.02 15.56 19.55 15.98 18.98 15.98H5.02C4.45 15.98 3.98 15.56 3.98 15V6.98C3.98 6.47 4.45 6 5.02 6Z","credit_card_off_rounded":"M21.19 21.19 2.81 2.81C2.44 2.44 1.78 2.44 1.41 2.81C0.98 3.19 0.98 3.84 1.41 4.22L2.25 5.06C2.11 5.34 2.02 5.67 2.02 6V18C2.02 19.12 2.91 20.02 3.98 20.02H17.16L19.78 22.59C20.16 23.02 20.81 23.02 21.19 22.59C21.56 22.22 21.56 21.56 21.19 21.19ZM3.98 12V8.02H5.16L9.19 12H3.98ZM6.84 3.98H20.02C21.09 3.98 21.98 4.88 21.98 6V18C21.98 18.33 21.94 18.66 21.75 18.94L14.81 12H20.02V8.02H10.83L6.84 3.98Z","credit_card_rounded":"M20.02 3.98H3.98C2.91 3.98 2.02 4.88 2.02 6V18C2.02 19.12 2.91 20.02 3.98 20.02H20.02C21.09 20.02 21.98 19.12 21.98 18V6C21.98 4.88 21.09 3.98 20.02 3.98ZM18.98 18H5.02C4.45 18 3.98 17.53 3.98 17.02V12H20.02V17.02C20.02 17.53 19.55 18 18.98 18ZM20.02 8.02H3.98V6H20.02V8.02Z","delete_forever_rounded":"M6 18.98C6 20.11 6.89 21 8.02 21H15.98C17.11 21 18 20.11 18 18.98V6.98H6V18.98ZM9.19 12.61C8.77 12.19 8.77 11.58 9.19 11.2C9.56 10.78 10.17 10.78 10.59 11.2L12 12.61L13.41 11.2C13.78 10.78 14.44 10.78 14.81 11.2C15.19 11.58 15.19 12.19 14.81 12.61L13.41 14.02L14.81 15.42C15.19 15.8 15.19 16.45 14.81 16.83C14.44 17.2 13.78 17.2 13.41 16.83L12 15.42L10.59 16.83C10.22 17.2 9.56 17.2 9.19 16.83C8.81 16.45 8.81 15.8 9.19 15.42L10.59 14.02L9.19 12.61ZM18 3.98H15.52L14.81 3.28C14.62 3.09 14.34 3 14.11 3H9.89C9.66 3 9.38 3.09 9.19 3.28L8.48 3.98H6C5.44 3.98 5.02 4.45 5.02 5.02C5.02 5.53 5.44 6 6 6H18C18.56 6 18.98 5.53 18.98 5.02C18.98 4.45 18.56 3.98 18 3.98Z","description_outlined":"M8.02 15.98H15.98V18H8.02V15.98ZM8.02 12H15.98V14.02H8.02V12ZM14.02 2.02H6C4.92 2.02 3.98 2.91 3.98 3.98V20.02C3.98 21.09 4.88 21.98 6 21.98H18C19.08 21.98 20.02 21.09 20.02 20.02V8.02L14.02 2.02ZM18 20.02H6V3.98H12.98V9H18V20.02Z","directions_car_rounded":"M18.94 6C18.7 5.44 18.14 5.02 17.48 5.02H6.52C5.86 5.02 5.3 5.44 5.06 6L3.09 11.67C3.05 11.91 3 12.09 3 12.33V19.5C3 20.34 3.66 21 4.5 21C5.34 21 6 20.34 6 19.5V18.98H18V19.5C18 20.3 18.66 21 19.5 21C20.3 21 21 20.34 21 19.5V12.33C21 12.14 20.95 11.91 20.91 11.67L18.94 6ZM6.52 15.98C5.67 15.98 5.02 15.33 5.02 14.48C5.02 13.69 5.67 12.98 6.52 12.98C7.31 12.98 8.02 13.69 8.02 14.48C8.02 15.33 7.31 15.98 6.52 15.98ZM17.48 15.98C16.69 15.98 15.98 15.33 15.98 14.48C15.98 13.69 16.69 12.98 17.48 12.98C18.33 12.98 18.98 13.69 18.98 14.48C18.98 15.33 18.33 15.98 17.48 15.98ZM5.02 11.02 6.28 7.17C6.42 6.8 6.8 6.52 7.22 6.52H16.78C17.2 6.52 17.58 6.8 17.72 7.17L18.98 11.02H5.02Z","download_rounded":"M16.59 9H15V3.98C15 3.47 14.53 3 14.02 3H9.98C9.47 3 9 3.47 9 3.98V9H7.41C6.52 9 6.05 10.08 6.7 10.69L11.3 15.28C11.67 15.7 12.33 15.7 12.7 15.28L17.3 10.69C17.91 10.08 17.48 9 16.59 9ZM5.02 18.98C5.02 19.55 5.44 20.02 6 20.02H18C18.56 20.02 18.98 19.55 18.98 18.98C18.98 18.47 18.56 18 18 18H6C5.44 18 5.02 18.47 5.02 18.98Z","email_outlined":"M21.98 6C21.98 4.92 21.09 3.98 20.02 3.98H3.98C2.91 3.98 2.02 4.92 2.02 6V18C2.02 19.08 2.91 20.02 3.98 20.02H20.02C21.09 20.02 21.98 19.08 21.98 18V6ZM20.02 6 12 11.02 3.98 6H20.02ZM20.02 18H3.98V8.02L12 12.98L20.02 8.02V18Z","error_outline_rounded":"M12 6.98C12.56 6.98 12.98 7.45 12.98 8.02V12C12.98 12.56 12.56 12.98 12 12.98C11.44 12.98 11.02 12.56 11.02 12V8.02C11.02 7.45 11.44 6.98 12 6.98ZM12 2.02C6.47 2.02 2.02 6.47 2.02 12C2.02 17.53 6.47 21.98 12 21.98C17.53 21.98 21.98 17.53 21.98 12C21.98 6.47 17.53 2.02 12 2.02ZM12 20.02C7.59 20.02 3.98 16.41 3.98 12C3.98 7.59 7.59 3.98 12 3.98C16.41 3.98 20.02 7.59 20.02 12C20.02 16.41 16.41 20.02 12 20.02ZM12.98 17.02H11.02V15H12.98V17.02Z","event_available_rounded":"M15.98 10.55C15.7 10.22 15.23 10.22 14.95 10.55L10.59 14.86L9 13.31C8.72 12.98 8.25 12.98 7.92 13.31C7.64 13.59 7.64 14.06 7.92 14.34L9.89 16.31C10.27 16.69 10.92 16.69 11.3 16.31L15.98 11.58C16.31 11.3 16.31 10.83 15.98 10.55ZM18.98 3H18V2.02C18 1.45 17.53 0.98 17.02 0.98C16.45 0.98 15.98 1.45 15.98 2.02V3H8.02V2.02C8.02 1.45 7.55 0.98 6.98 0.98C6.47 0.98 6 1.45 6 2.02V3H5.02C3.89 3 3 3.89 3 5.02V18.98C3 20.11 3.89 21 5.02 21H18.98C20.11 21 21 20.11 21 18.98V5.02C21 3.89 20.11 3 18.98 3ZM18 18.98H6C5.44 18.98 5.02 18.56 5.02 18V8.02H18.98V18C18.98 18.56 18.56 18.98 18 18.98Z","help_outline_rounded":"M12 2.02C6.47 2.02 2.02 6.47 2.02 12C2.02 17.53 6.47 21.98 12 21.98C17.53 21.98 21.98 17.53 21.98 12C21.98 6.47 17.53 2.02 12 2.02ZM12 20.02C7.59 20.02 3.98 16.41 3.98 12C3.98 7.59 7.59 3.98 12 3.98C16.41 3.98 20.02 7.59 20.02 12C20.02 16.41 16.41 20.02 12 20.02ZM11.02 15.98H12.98V18H11.02V15.98ZM12.61 6.05C10.55 5.72 8.72 7.03 8.2 8.81C8.02 9.42 8.44 9.98 9.05 9.98H9.23C9.66 9.98 9.98 9.7 10.12 9.33C10.45 8.44 11.39 7.83 12.42 8.06C13.36 8.25 14.06 9.19 14.02 10.17C13.92 11.48 12.38 11.77 11.53 13.03C11.53 13.08 11.53 13.08 11.53 13.08C11.44 13.27 11.34 13.41 11.25 13.59C11.25 13.64 11.25 13.64 11.2 13.69V13.73C11.06 14.11 11.02 14.48 11.02 15H12.98C12.98 14.58 13.12 14.25 13.27 13.92C13.31 13.92 13.31 13.88 13.31 13.83C13.41 13.69 13.5 13.55 13.59 13.45C13.64 13.45 13.64 13.41 13.64 13.41C13.73 13.31 13.83 13.17 13.97 13.08C14.95 12.14 16.22 11.44 15.94 9.52C15.7 7.78 14.34 6.28 12.61 6.05Z","info_outline_rounded":"M11.02 6.98H12.98V9H11.02V6.98ZM12 17.02C12.56 17.02 12.98 16.55 12.98 15.98V12C12.98 11.44 12.56 11.02 12 11.02C11.44 11.02 11.02 11.44 11.02 12V15.98C11.02 16.55 11.44 17.02 12 17.02ZM12 2.02C6.47 2.02 2.02 6.47 2.02 12C2.02 17.53 6.47 21.98 12 21.98C17.53 21.98 21.98 17.53 21.98 12C21.98 6.47 17.53 2.02 12 2.02ZM12 20.02C7.59 20.02 3.98 16.41 3.98 12C3.98 7.59 7.59 3.98 12 3.98C16.41 3.98 20.02 7.59 20.02 12C20.02 16.41 16.41 20.02 12 20.02Z","local_offer_rounded":"M21.42 11.58 12.42 2.58C12.05 2.2 11.53 2.02 11.02 2.02H3.98C2.91 2.02 2.02 2.91 2.02 3.98V11.02C2.02 11.53 2.2 12.05 2.58 12.42L11.58 21.42C11.95 21.8 12.47 21.98 12.98 21.98C13.55 21.98 14.06 21.8 14.39 21.42L21.42 14.39C21.8 14.06 21.98 13.55 21.98 12.98C21.98 12.47 21.75 11.95 21.42 11.58ZM5.48 6.98C4.69 6.98 3.98 6.33 3.98 5.48C3.98 4.69 4.69 3.98 5.48 3.98C6.33 3.98 6.98 4.69 6.98 5.48C6.98 6.33 6.33 6.98 5.48 6.98Z","lock_outline_rounded":"M18 8.02H17.02V6C17.02 3.23 14.77 0.98 12 0.98C9.23 0.98 6.98 3.23 6.98 6V8.02H6C4.92 8.02 3.98 8.91 3.98 9.98V20.02C3.98 21.09 4.92 21.98 6 21.98H18C19.08 21.98 20.02 21.09 20.02 20.02V9.98C20.02 8.91 19.08 8.02 18 8.02ZM9 6C9 4.36 10.36 3 12 3C13.64 3 15 4.36 15 6V8.02H9V6ZM17.02 20.02H6.98C6.47 20.02 6 19.55 6 18.98V11.02C6 10.45 6.47 9.98 6.98 9.98H17.02C17.53 9.98 18 10.45 18 11.02V18.98C18 19.55 17.53 20.02 17.02 20.02ZM12 17.02C13.08 17.02 14.02 16.08 14.02 15C14.02 13.92 13.08 12.98 12 12.98C10.92 12.98 9.98 13.92 9.98 15C9.98 16.08 10.92 17.02 12 17.02Z","logout_rounded":"M5.02 5.02H11.02C11.53 5.02 12 4.55 12 3.98C12 3.47 11.53 3 11.02 3H5.02C3.89 3 3 3.89 3 5.02V18.98C3 20.11 3.89 21 5.02 21H11.02C11.53 21 12 20.53 12 20.02C12 19.45 11.53 18.98 11.02 18.98H5.02V5.02ZM20.67 11.67 17.86 8.86C17.53 8.53 17.02 8.77 17.02 9.19V11.02H9.98C9.47 11.02 9 11.44 9 12C9 12.56 9.47 12.98 9.98 12.98H17.02V14.81C17.02 15.23 17.53 15.47 17.86 15.14L20.62 12.33C20.86 12.14 20.86 11.86 20.67 11.67Z","percent_rounded":"M7.5 3.98C5.58 3.98 3.98 5.58 3.98 7.5C3.98 9.42 5.58 11.02 7.5 11.02C9.42 11.02 11.02 9.42 11.02 7.5C11.02 5.58 9.42 3.98 7.5 3.98ZM7.5 9C6.66 9 6 8.34 6 7.5C6 6.66 6.66 6 7.5 6C8.34 6 9 6.66 9 7.5C9 8.34 8.34 9 7.5 9ZM16.5 12.98C14.58 12.98 12.98 14.58 12.98 16.5C12.98 18.42 14.58 20.02 16.5 20.02C18.42 20.02 20.02 18.42 20.02 16.5C20.02 14.58 18.42 12.98 16.5 12.98ZM16.5 18C15.66 18 15 17.34 15 16.5C15 15.66 15.66 15 16.5 15C17.34 15 18 15.66 18 16.5C18 17.34 17.34 18 16.5 18ZM19.31 4.69C19.69 5.11 19.69 5.72 19.31 6.14L6.14 19.31C5.72 19.69 5.11 19.69 4.69 19.31C4.31 18.89 4.31 18.28 4.69 17.86L17.86 4.69C18.28 4.31 18.89 4.31 19.31 4.69Z","person":"M12 12C14.2 12 15.98 10.22 15.98 8.02C15.98 5.81 14.2 3.98 12 3.98C9.8 3.98 8.02 5.81 8.02 8.02C8.02 10.22 9.8 12 12 12ZM12 14.02C9.33 14.02 3.98 15.33 3.98 18V20.02H20.02V18C20.02 15.33 14.67 14.02 12 14.02Z","person_outline_rounded":"M12 5.91C13.17 5.91 14.11 6.84 14.11 8.02C14.11 9.14 13.17 10.08 12 10.08C10.83 10.08 9.89 9.14 9.89 8.02C9.89 6.84 10.83 5.91 12 5.91ZM12 14.91C14.95 14.91 18.09 16.36 18.09 17.02V18.09H5.91V17.02C5.91 16.36 9.05 14.91 12 14.91ZM12 3.98C9.8 3.98 8.02 5.81 8.02 8.02C8.02 10.22 9.8 12 12 12C14.2 12 15.98 10.22 15.98 8.02C15.98 5.81 14.2 3.98 12 3.98ZM12 12.98C9.33 12.98 3.98 14.34 3.98 17.02V18.98C3.98 19.55 4.45 20.02 5.02 20.02H18.98C19.55 20.02 20.02 19.55 20.02 18.98V17.02C20.02 14.34 14.67 12.98 12 12.98Z","person_rounded":"M12 12C14.2 12 15.98 10.22 15.98 8.02C15.98 5.81 14.2 3.98 12 3.98C9.8 3.98 8.02 5.81 8.02 8.02C8.02 10.22 9.8 12 12 12ZM12 14.02C9.33 14.02 3.98 15.33 3.98 18V18.98C3.98 19.55 4.45 20.02 5.02 20.02H18.98C19.55 20.02 20.02 19.55 20.02 18.98V18C20.02 15.33 14.67 14.02 12 14.02Z","phone_iphone_rounded":"M15.52 0.98H7.5C6.14 0.98 5.02 2.11 5.02 3.52V20.48C5.02 21.89 6.14 23.02 7.5 23.02H15.52C16.88 23.02 18 21.89 18 20.48V3.52C18 2.11 16.88 0.98 15.52 0.98ZM11.48 21.98C10.69 21.98 9.98 21.33 9.98 20.48C9.98 19.69 10.69 18.98 11.48 18.98C12.33 18.98 12.98 19.69 12.98 20.48C12.98 21.33 12.33 21.98 11.48 21.98ZM15.98 18H6.98V3.98H15.98V18Z","phone_outlined":"M6.56 5.02C6.61 5.91 6.75 6.75 6.98 7.59L5.81 8.81C5.39 7.59 5.11 6.33 5.02 5.02H6.56ZM16.41 17.02C17.25 17.25 18.14 17.39 18.98 17.48V18.94C17.67 18.89 16.41 18.61 15.19 18.19L16.41 17.02ZM7.5 3H3.98C3.47 3 3 3.47 3 3.98C3 13.41 10.59 21 20.02 21C20.53 21 21 20.53 21 20.02V16.5C21 15.94 20.53 15.52 20.02 15.52C18.75 15.52 17.53 15.33 16.45 14.95C16.31 14.91 16.22 14.91 16.12 14.91C15.84 14.91 15.61 15 15.42 15.19L13.22 17.39C10.36 15.94 8.06 13.64 6.61 10.78L8.81 8.58C9.09 8.3 9.19 7.92 9.05 7.55C8.72 6.47 8.48 5.25 8.48 3.98C8.48 3.47 8.06 3 7.5 3Z","privacy_tip_outlined":"M12 3.19 18.98 6.28V11.02C18.98 15.52 16.03 19.69 12 20.95C7.97 19.69 5.02 15.52 5.02 11.02V6.28L12 3.19ZM12 0.98 3 5.02V11.02C3 16.55 6.84 21.75 12 23.02C17.16 21.75 21 16.55 21 11.02V5.02L12 0.98ZM11.02 6.98H12.98V9H11.02V6.98ZM11.02 11.02H12.98V17.02H11.02V11.02Z","refresh_rounded":"M17.67 6.33C16.03 4.73 13.69 3.8 11.16 4.03C7.5 4.41 4.5 7.41 4.08 11.06C3.52 15.89 7.27 20.02 12 20.02C15.19 20.02 17.95 18.14 19.22 15.42C19.55 14.77 19.03 14.02 18.33 14.02C17.95 14.02 17.58 14.2 17.44 14.53C16.31 16.97 13.59 18.52 10.64 17.86C8.39 17.34 6.61 15.56 6.14 13.31C5.3 9.42 8.25 6 12 6C13.64 6 15.14 6.7 16.22 7.78L14.72 9.28C14.06 9.94 14.53 11.02 15.42 11.02H18.98C19.55 11.02 20.02 10.55 20.02 9.98V6.42C20.02 5.53 18.94 5.06 18.28 5.72L17.67 6.33Z","route_rounded":"M18.98 15.19V6.98C18.98 4.78 17.2 3 15 3C12.8 3 11.02 4.78 11.02 6.98V17.02C11.02 18.09 10.08 18.98 9 18.98C7.92 18.98 6.98 18.09 6.98 17.02V8.81C8.16 8.39 9 7.31 9 6C9 4.36 7.64 3 6 3C4.36 3 3 4.36 3 6C3 7.31 3.84 8.39 5.02 8.81V17.02C5.02 19.22 6.8 21 9 21C11.2 21 12.98 19.22 12.98 17.02V6.98C12.98 5.91 13.92 5.02 15 5.02C16.08 5.02 17.02 5.91 17.02 6.98V15.19C15.84 15.61 15 16.69 15 18C15 19.64 16.36 21 18 21C19.64 21 21 19.64 21 18C21 16.69 20.16 15.61 18.98 15.19Z","schedule_rounded":"M12 2.02C6.47 2.02 2.02 6.47 2.02 12C2.02 17.53 6.47 21.98 12 21.98C17.53 21.98 21.98 17.53 21.98 12C21.98 6.47 17.53 2.02 12 2.02ZM12 20.02C7.59 20.02 3.98 16.41 3.98 12C3.98 7.59 7.59 3.98 12 3.98C16.41 3.98 20.02 7.59 20.02 12C20.02 16.41 16.41 20.02 12 20.02ZM11.77 6.98H11.72C11.3 6.98 11.02 7.31 11.02 7.73V12.42C11.02 12.8 11.2 13.12 11.48 13.31L15.66 15.8C15.98 15.98 16.41 15.89 16.64 15.56C16.83 15.19 16.73 14.77 16.36 14.58L12.52 12.28V7.73C12.52 7.31 12.19 6.98 11.77 6.98Z","settings_rounded":"M19.5 12C19.5 11.77 19.5 11.53 19.45 11.3L21.33 9.89C21.75 9.61 21.84 9.05 21.61 8.62L19.73 5.39C19.45 4.92 18.94 4.78 18.47 4.97L16.31 5.86C15.94 5.62 15.56 5.39 15.14 5.2L14.86 2.86C14.81 2.39 14.39 2.02 13.88 2.02H10.12C9.61 2.02 9.19 2.39 9.14 2.86L8.86 5.2C8.44 5.39 8.06 5.62 7.69 5.86L5.53 4.97C5.06 4.78 4.55 4.92 4.27 5.39L2.39 8.62C2.16 9.05 2.25 9.61 2.67 9.94L4.55 11.34C4.5 11.53 4.5 11.77 4.5 12C4.5 12.23 4.5 12.47 4.55 12.7L2.67 14.11C2.25 14.39 2.16 14.95 2.39 15.38L4.27 18.61C4.55 19.08 5.06 19.22 5.53 19.03L7.69 18.14C8.06 18.38 8.44 18.61 8.86 18.8L9.14 21.14C9.19 21.61 9.61 21.98 10.12 21.98H13.88C14.34 21.98 14.81 21.61 14.86 21.14L15.14 18.8C15.56 18.61 15.94 18.38 16.31 18.14L18.47 19.03C18.94 19.22 19.45 19.08 19.69 18.61L21.56 15.38C21.84 14.95 21.7 14.39 21.33 14.11L19.45 12.7C19.5 12.47 19.5 12.23 19.5 12ZM12.05 15.52C10.12 15.52 8.53 13.92 8.53 12C8.53 10.08 10.12 8.48 12.05 8.48C13.97 8.48 15.56 10.08 15.56 12C15.56 13.92 13.97 15.52 12.05 15.52Z","star_outline_rounded":"M19.64 9.05 14.81 8.62 12.94 4.17C12.56 3.38 11.44 3.38 11.06 4.17L9.19 8.62L4.36 9.05C3.47 9.09 3.14 10.22 3.8 10.78L7.45 13.97L6.38 18.7C6.14 19.55 7.08 20.25 7.83 19.78L12 17.25L16.17 19.78C16.92 20.25 17.86 19.55 17.62 18.7L16.55 13.97L20.2 10.78C20.86 10.22 20.53 9.09 19.64 9.05ZM12 15.42 8.25 17.67 9.23 13.41 5.91 10.5 10.31 10.12 12 6.09 13.69 10.12 18.09 10.5 14.77 13.41 15.75 17.67 12 15.42Z","star_rounded":"M12 17.25 16.17 19.78C16.92 20.25 17.86 19.55 17.62 18.7L16.55 13.97L20.2 10.78C20.86 10.22 20.53 9.14 19.64 9.05L14.81 8.62L12.94 4.17C12.56 3.38 11.44 3.38 11.06 4.17L9.19 8.62L4.36 9.05C3.47 9.09 3.14 10.22 3.8 10.78L7.45 13.97L6.38 18.7C6.14 19.55 7.08 20.25 7.83 19.78L12 17.25Z","storefront_rounded":"M21.89 7.88 20.86 4.5C20.62 3.61 19.83 3 18.94 3H5.06C4.17 3 3.38 3.61 3.14 4.5L2.11 7.88C1.64 9.84 2.95 11.02 3 11.06V18.98C3 20.11 3.89 21 5.02 21H18.98C20.11 21 21 20.11 21 18.98V11.06C22.12 9.94 22.08 8.67 21.89 7.88ZM12.98 5.02H14.95L15.52 8.53C15.61 9.23 15.09 9.98 14.2 9.98C13.55 9.98 12.98 9.42 12.98 8.67V5.02ZM6.42 8.86C6.38 9.52 5.86 9.98 5.25 9.98C4.31 9.98 3.89 9.05 4.03 8.34L5.06 5.02H7.03L6.42 8.86ZM11.02 8.67C11.02 9.42 10.45 9.98 9.7 9.98C8.95 9.98 8.39 9.28 8.48 8.53L9.05 5.02H11.02V8.67ZM18.75 9.98C18.14 9.98 17.62 9.52 17.58 8.86L16.97 5.02L18.89 4.97L19.97 8.34C20.11 9.05 19.69 9.98 18.75 9.98Z","straighten_rounded":"M21 6H3C1.92 6 0.98 6.89 0.98 8.02V15.98C0.98 17.11 1.92 18 3 18H21C22.08 18 23.02 17.11 23.02 15.98V8.02C23.02 6.89 22.08 6 21 6ZM20.02 15.98H3.98C3.47 15.98 3 15.56 3 15V9C3 8.44 3.47 8.02 3.98 8.02H5.02V11.02C5.02 11.53 5.44 12 6 12C6.56 12 6.98 11.53 6.98 11.02V8.02H9V11.02C9 11.53 9.47 12 9.98 12C10.55 12 11.02 11.53 11.02 11.02V8.02H12.98V11.02C12.98 11.53 13.45 12 14.02 12C14.53 12 15 11.53 15 11.02V8.02H17.02V11.02C17.02 11.53 17.44 12 18 12C18.56 12 18.98 11.53 18.98 11.02V8.02H20.02C20.53 8.02 21 8.44 21 9V15C21 15.56 20.53 15.98 20.02 15.98Z","support_agent_rounded":"M21 12.23C21 6.75 16.73 3 12 3C7.31 3 3 6.66 3 12.28C2.39 12.61 2.02 13.27 2.02 14.02V15.98C2.02 17.11 2.91 18 3.98 18C4.55 18 5.02 17.53 5.02 17.02V12.19C5.02 8.34 7.97 5.02 11.77 4.92C15.75 4.78 18.98 7.97 18.98 11.91V18.98H12C11.44 18.98 11.02 19.45 11.02 20.02C11.02 20.53 11.44 21 12 21H18.98C20.11 21 21 20.11 21 18.98V17.77C21.61 17.48 21.98 16.88 21.98 16.12V13.83C21.98 13.12 21.61 12.52 21 12.23ZM8.02 12.98C8.02 12.47 8.44 12 9 12C9.56 12 9.98 12.47 9.98 12.98C9.98 13.55 9.56 14.02 9 14.02C8.44 14.02 8.02 13.55 8.02 12.98ZM14.02 12.98C14.02 12.47 14.44 12 15 12C15.56 12 15.98 12.47 15.98 12.98C15.98 13.55 15.56 14.02 15 14.02C14.44 14.02 14.02 13.55 14.02 12.98ZM18 11.02C17.53 8.2 15.05 6 12.05 6C9 6 5.77 8.53 6 12.47C8.48 11.44 10.36 9.23 10.88 6.56C12.19 9.19 14.86 11.02 18 11.02Z","swap_horiz_rounded":"M6.14 11.86 3.38 14.67C3.19 14.86 3.19 15.14 3.38 15.38L6.14 18.14C6.47 18.47 6.98 18.23 6.98 17.81V15.98H12.98C13.55 15.98 14.02 15.56 14.02 15C14.02 14.44 13.55 14.02 12.98 14.02H6.98V12.19C6.98 11.77 6.47 11.53 6.14 11.86ZM20.67 8.67 17.86 5.86C17.58 5.53 17.02 5.77 17.02 6.19V8.02H11.02C10.45 8.02 9.98 8.44 9.98 9C9.98 9.56 10.45 9.98 11.02 9.98H17.02V11.81C17.02 12.23 17.53 12.47 17.86 12.14L20.62 9.33C20.86 9.14 20.86 8.86 20.67 8.67Z","tablet_mac_rounded":"M18.52 0H4.5C3.14 0 2.02 1.12 2.02 2.48V21.52C2.02 22.88 3.14 24 4.5 24H18.52C19.88 24 21 22.88 21 21.52V2.48C21 1.12 19.88 0 18.52 0ZM11.48 23.02C10.69 23.02 9.98 22.31 9.98 21.52C9.98 20.67 10.69 20.02 11.48 20.02C12.33 20.02 12.98 20.67 12.98 21.52C12.98 22.31 12.33 23.02 11.48 23.02ZM18.98 18.98H3.98V3H18.98V18.98Z"};
function ic(n,size,cls){
  return '<svg class="ra-ic'+(cls?' '+cls:'')+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(ICONS[n]||'')+'"/></svg>';
}

/* ─────────────── utilidades ─────────────── */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function $(s,c){return (c||root).querySelector(s);}
function api(path,opts){
  opts=opts||{};
  /* Sin X-Web-Key: no está en allow_headers del backend y su preflight CORS
     tumbaba toda petición. Mismas cabeceras que las páginas de antes. */
  var h={'Content-Type':'application/json','X-API-Key':KEY,'Authorization':'Bearer '+tok()};
  return fetch(API+path,{method:opts.method||'GET',headers:h,body:opts.body?JSON.stringify(opts.body):undefined}).then(function(r){
    return r.json().catch(function(){return null;}).then(function(d){
      if(!r.ok){var e=new Error((d&&d.detail&&(d.detail.message||d.detail))||('HTTP '+r.status));e.status=r.status;throw e;}
      return d;
    });
  });
}
function cachedUser(){try{var u=localStorage.getItem('vr_au');return u?JSON.parse(u):null;}catch(_){return null;}}
function localPhoto(){try{return localStorage.getItem('vr_photo_local')||'';}catch(_){return'';}}
/* Solo URLs https:// o data:image/; el resto se descarta y se usan iniciales. */
function safePhoto(p){p=String(p||'');return (/^https:\/\//i.test(p)||/^data:image\//i.test(p))?p:'';}
function photoOf(u){return safePhoto(localPhoto()||(u&&(u.photo_url||u.avatar_url||u.photo)));}
function fullName(u){if(!u)return'';return [u.first_name,u.last_name].filter(Boolean).join(' ').trim()||u.name||'';}
function initials(n){return String(n||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(function(p){return p.charAt(0).toUpperCase();}).join('');}
function faceHtml(photo,name){
  if(photo) return '<img src="'+esc(photo)+'" alt="">';
  var i=initials(name);
  return i?esc(i):ic('person',32);
}
function clock(d){var h=d.getHours()%12||12,m=d.getMinutes();return h+':'+(m<10?'0':'')+m+' '+(d.getHours()<12?'AM':'PM');}
function money(c){c=Math.round(Number(c)||0);var a=Math.abs(c);return (c<0?'−':'')+'$'+Math.floor(a/100)+'.'+(a%100<10?'0':'')+(a%100);}
/* pasada la hora se cuenta en horas: "2 h 42 min", nunca "162 min" */
function mins(m){m=Math.round(Number(m)||0);if(m<60)return m+' min';var h=Math.floor(m/60),r=m%60;return r?h+' h '+r+' min':h+' h';}
function tierKey(raw){
  var k=String(raw||'').trim().toLowerCase().replace(/[ \-]/g,'_');
  if(!k)return 'standard';
  if(['standard','compact','electric_pro','premium','vip'].indexOf(k)>=0)return k;
  if(k.indexOf('electric')>=0)return 'electric_pro';
  if(k.indexOf('suv')>=0)return 'premium';
  if(/vip|suburban|black|luxury|escalade/.test(k))return 'vip';
  if(/sedan|camry|compact|rav4/.test(k))return 'compact';
  return 'standard';
}
function tierLabel(raw){return tierKey(raw).replace(/_/g,' ').toUpperCase();}
function tierName(k){return {vip:'VIP',premium:'Premium',electric_pro:'Electric Pro',compact:'Compact'}[k]||'Standard';}
/* "lugar, calle, ciudad" → ["lugar","calle, ciudad"]; "X — Y" → [X,Y] (reservation_card.dart) */
function splitAddr(a){
  a=String(a||'').trim();
  var d=a.indexOf(' — ');if(d>0)return [a.slice(0,d).trim(),a.slice(d+3).trim()];
  var c=a.indexOf(',');
  if(c>0)return [a.slice(0,c).trim(),a.slice(c+1).trim().replace(/,\s*(USA|United States|Estados Unidos|EE\.?\s?UU\.?)\.?$/i,'')];
  return [a,''];
}
function rcAddr(a){
  var p=splitAddr(a),parts=p[1].split(',').map(function(x){return x.trim();}).filter(Boolean);
  if(parts.length>1&&/^[A-Z]{2}(\s+\d{5}(-\d{4})?)?$/.test(parts[parts.length-1]))parts.pop();
  return [p[0],parts.join(', ')];
}
var toastEl=null,toastT=null;
function toast(msg){
  if(!toastEl){toastEl=document.createElement('div');toastEl.className='ra-toast';document.body.appendChild(toastEl);}
  toastEl.textContent=msg;toastEl.classList.add('is-on');
  clearTimeout(toastT);toastT=setTimeout(function(){toastEl.classList.remove('is-on');},3200);
}

/* ─────────────── estado ─────────────── */
var S={me:cachedUser(),trips:null,tripsErr:false,pms:null,pmsErr:false,promos:null,promosErr:false,logins:null,verified:false,meLoaded:false};
var stack=[];           /* rutas abiertas, para que la flecha vuelva como en la app */
var PARENT={trips:'home',scheduled:'home',wallet:'home',promos:'home',settings:'home',edit:'settings',privacy:'settings',about:'settings',receipt:'trips'};
function parseHash(){
  var h=String(location.hash||'').replace(/^#\/?/,'');
  if(!h)return {v:DEF};
  var p=h.split('/'),v=p[0];
  if(v==='payments')v='wallet';
  if(v==='legal')v='about';
  if(v==='add')return {v:'wallet',add:true};
  if(v==='pinfo')v='edit';
  if(v==='sec')v='privacy';
  if(['home','trips','scheduled','wallet','promos','settings','edit','privacy','about','receipt','waybill'].indexOf(v)<0)return {v:DEF};
  return {v:v,id:p[1]?parseInt(p[1],10)||null:null};
}
function routeKey(r){return r.v+(r.id?'/'+r.id:'');}
function go(key){location.hash='#'+key;}
function goBack(){
  var cur=stack[stack.length-1]||DEF;
  if(stack.length>1){history.back();return;}
  var v=cur.split('/')[0],id=cur.split('/')[1];
  var par=v==='waybill'?('receipt/'+id):(PARENT[v]||'home');
  if(v==='home'){location.href='./';return;}
  stack=[];
  location.replace('#'+par);
}
function wide(){return window.matchMedia&&window.matchMedia('(min-width:1100px)').matches;}

/* ─────────────── datos ─────────────── */
function loadMe(){
  return api('/auth/web/me').then(function(d){
    var was=JSON.stringify([S.me&&S.me.first_name,S.me&&S.me.last_name,S.me&&S.me.photo_url,S.me&&S.me.average_rating,S.me&&S.me.ratings_count,S.me&&S.me.role,S.meLoaded]);
    S.me=d;S.meLoaded=true;
    try{localStorage.setItem('vr_au',JSON.stringify(d));}catch(_){}
    if(was!==JSON.stringify([d.first_name,d.last_name,d.photo_url,d.average_rating,d.ratings_count,d.role,true]))paintHome();
    return d;
  }).catch(function(e){
    if(e.status===401||e.status===403){try{localStorage.removeItem('vr_at');localStorage.removeItem('vr_au');localStorage.removeItem('vr_photo_local');}catch(_){}location.replace('auth');}
  });
}
function loadVerified(){
  api('/auth/web/verification').then(function(d){
    var v=!!(d&&d.is_verified);
    if(v!==S.verified){S.verified=v;paintHome();}
  }).catch(function(){});
}
function loadTrips(){
  return api('/auth/web/trips').then(function(resp){
    var trips=Array.isArray(resp)?resp:(resp&&resp.trips?resp.trips:[]);
    var same=S.trips&&JSON.stringify(S.trips)===JSON.stringify(trips);
    S.trips=trips;S.tripsErr=false;
    if(!same)repaint(['trips','scheduled']);
    return trips;
  }).catch(function(){
    if(!S.trips){S.tripsErr=true;repaint(['trips','scheduled']);}
  });
}
var UPCOMING=['scheduled','scheduled_accepted','scheduled_active','requested','accepted','driver_en_route','arrived','in_trip'];
var LIVE=['driver_en_route','arrived','driver_arrived','in_trip','in_progress'];
function pastTrips(){return (S.trips||[]).filter(function(t){return ['completed','cancelled','canceled'].indexOf(t.status)>=0;});}
function upcomingTrips(){
  return (S.trips||[]).filter(function(t){return UPCOMING.indexOf(t.status)>=0;}).sort(function(a,b){
    return new Date(a.scheduled_at||a.created_at||0)-new Date(b.scheduled_at||b.created_at||0);
  });
}
function tripById(id){var a=S.trips||[];for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null;}

/* ═══════════════ CUENTA (account_screen.dart) ═══════════════ */
function rowHtml(go,icon,label,sub,href){
  var inner='<span class="ra-well ra-dn">'+ic(icon,22)+'</span><span class="ra-row__t"><b>'+esc(label)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+ic('chevron_right_rounded',20,'ra-chev');
  return href?'<a class="ra-row" href="'+esc(href)+'">'+inner+'</a>':'<button type="button" class="ra-row" data-go="'+go+'">'+inner+'</button>';
}
function secHtml(title,rows){return '<div class="ra-sec">'+esc(title)+'</div><div class="ra-card ra-up">'+rows.join('')+'</div>';}
function homeHtml(){
  var u=S.me||{},name=fullName(u)||u.email||u.phone||'';
  var driver=String(u.role||'').toLowerCase()==='driver';
  var rate='';
  if(driver) rate=esc(T.cruiseDriver);
  else if(S.meLoaded){
    var r=u.average_rating,n=u.ratings_count||0;
    rate=(r==null||n<=0)?esc(T.newRider):ic('star_rounded',17)+'<b>'+esc(Number(r).toFixed(1))+'</b>';
  }
  var h='<button type="button" class="ra-back ra-dn" data-act="back" aria-label="'+esc(T.back)+'">'+ic('arrow_back_rounded',22)+'</button>'
    +'<div class="ra-id"><div class="ra-av"><span class="ra-av__ring"></span><span class="ra-av__face">'+faceHtml(photoOf(u),name)+'</span>'
    +(S.verified?'<span class="ra-av__ok">'+ic('check_rounded',13.4)+'</span>':'')+'</div>'
    +'<div class="ra-id__txt"><h1 class="ra-name'+(name.length>18?' is-long':'')+'">'+esc(name)+'</h1><div class="ra-rate">'+rate+'</div></div></div>'
    +'<div class="ra-menu">';
  if(driver){
    h+=secHtml(T.drvSec,[
      rowHtml('','download_rounded',T.drvApp,T.drvAppSub,ROOT+'connect/app/'),
      rowHtml('','storefront_rounded',T.drvStore,'','store'),
      '<button type="button" class="ra-row" data-act="switch-rider"><span class="ra-well ra-dn">'+ic('swap_horiz_rounded',22)+'</span><span class="ra-row__t"><b>'+esc(T.drvRider)+'</b><small>'+esc(T.drvRiderSub)+'</small></span>'+ic('chevron_right_rounded',20,'ra-chev')+'</button>'
    ]);
  }else{
    h+=secHtml(T.secRides,[rowHtml('trips','route_rounded',T.yourTrips),rowHtml('scheduled','event_available_rounded',T.scheduled)]);
    h+=secHtml(T.secPay,[rowHtml('wallet','account_balance_wallet_rounded',T.wallet),rowHtml('promos','percent_rounded',T.promoCodes)]);
  }
  h+=secHtml(T.secSup,[rowHtml('','support_agent_rounded',T.help,'','contact')]);
  h+=secHtml(T.secAcc,[rowHtml('settings','settings_rounded',T.settings)]);
  h+='</div>'+outHtml();
  return h;
}
function outHtml(){return '<button type="button" class="ra-out ra-up" data-act="signout">'+ic('logout_rounded',22)+esc(T.logOut)+'</button>';}
function paintHome(){
  if(wide()){
    paintSide();
    if(cur&&cur.v==='home'&&$('.ra-view'))paintView(false);       /* el saludo del Resumen */
    return;
  }
  var el=$('.ra-col--home');if(el)el.innerHTML=homeHtml();
}

/* ═══════════════ CONFIGURACIÓN ═══════════════ */
function backHtml(top,iosArrow){
  return '<button type="button" class="ra-back ra-dn" data-act="back"'+(top?' data-top="1"':'')+' aria-label="'+esc(T.back)+'">'+(iosArrow?ic('arrow_back_ios_new_rounded',18):ic('arrow_back_rounded',22))+'</button>';
}
function setHtml(go,icon,label,href){
  var inner='<span class="ra-well ra-dn">'+ic(icon,20)+'</span><b>'+esc(label)+'</b>'+ic('chevron_right_rounded',20,'ra-chev');
  return href?'<a class="ra-set ra-up" href="'+esc(href)+'">'+inner+'</a>':'<button type="button" class="ra-set ra-up" data-go="'+go+'">'+inner+'</button>';
}
function settingsHtml(){
  return backHtml(true,true)+'<h1 class="ra-title">'+esc(T.settings)+'</h1>'
    +setHtml('edit','person_outline_rounded',T.editProfile)
    +setHtml('privacy','lock_outline_rounded',T.privacy)
    +setHtml('about','info_outline_rounded',T.about)
    +'<div class="ra-push">'+outHtml()+'</div>';
}

/* ═══════════════ PRIVACIDAD: contraseña, dispositivos, eliminar cuenta ═══════════════ */
function act2Html(icon,label,sub,href,red){
  return '<a class="ra-set ra-set--2 ra-up'+(red?' ra-set--red':'')+'" href="'+esc(href)+'">'
    +(red?ic(icon,22):'<span class="ra-well ra-dn">'+ic(icon,20)+'</span>')
    +'<span class="ra-row__t"><b>'+esc(label)+'</b><small>'+esc(sub)+'</small></span>'+ic('chevron_right_rounded',20,'ra-chev')+'</a>';
}
function privacyHtml(){
  var h=backHtml(false,true)+'<h1 class="ra-title">'+esc(T.privacy)+'</h1>'
    +'<h2 class="ra-h2">'+esc(T.secLogin)+'</h2>'+act2Html('lock_outline_rounded',T.password,T.pwSub,'auth')
    +'<h2 class="ra-h2">'+esc(T.loginAct)+'</h2><p class="ra-note">'+esc(T.loginNote)+'</p><div data-k="logins">'+loginsHtml()+'</div>'
    +'<h2 class="ra-h2">'+esc(T.account)+'</h2>'+act2Html('delete_forever_rounded',T.delAcc,T.delAccSub,'delete-account',true)
    +'<div class="ra-gap32"></div>';
  return h;
}
function loginsHtml(){
  var items=S.logins||[];
  return items.map(function(it){
    var dt=String(it.device_type||'').toLowerCase();
    var icon=(dt==='iphone'||dt==='android')?'phone_iphone_rounded':(dt==='tablet'?'tablet_mac_rounded':'computer_rounded');
    var when='';
    try{var d=new Date(it.logged_in_at);if(!isNaN(d))when=(EN?T.mos[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear():d.getDate()+' '+T.mos[d.getMonth()]+' '+d.getFullYear())+' · '+clock(d);}catch(_){}
    var label=String(it.device_label||'Device');
    return '<div class="ra-set ra-set--2 ra-up"><span class="ra-well ra-dn">'+ic(icon,20)+'</span><span class="ra-row__t"><b>'+esc(T.dev[label]||label)+'</b><small>'+esc(when)+'</small></span></div>';
  }).join('');
}
function loadLogins(){
  if(S.logins)return;
  api('/auth/web/login-activity').then(function(d){
    S.logins=(d&&d.items)||[];
    var box=$('[data-k="logins"]');if(box)box.innerHTML=loginsHtml();
  }).catch(function(){/* sin datos: queda la nota */});
}

/* ═══════════════ ACERCA DE: términos y privacidad ═══════════════ */
function aboutHtml(){
  function row(icon,label,href){return '<a class="ra-arow ra-up" href="'+href+'"><span class="ra-well ra-dn">'+ic(icon,20)+'</span><b>'+esc(label)+'</b>'+ic('chevron_right_rounded',20,'ra-chev')+'</a>';}
  return '<div class="ra-ebar">'+backHtml(false,true)+'<h1 style="font-weight:800">'+esc(T.about)+'</h1></div>'
    +'<div class="ra-about"><img src="'+ROOT+'assets/media/logo-icon.png" alt=""><b>Cruise in Ride</b></div>'
    +'<div style="margin-top:26px">'+row('description_outlined',T.terms,'terms')+row('privacy_tip_outlined',T.privPolicy,'privacy')+'</div>'
    +'<p class="ra-copy">'+esc(T.copyright)+'</p>';
}

/* ═══════════════ EDITAR PERFIL (edit_profile_screen.dart) ═══════════════ */
var pendingPhoto='';
function fmtPhone(v){
  var d=String(v||'').replace(/\D/g,'');
  if(d.length===11&&d.charAt(0)==='1')d=d.slice(1);
  d=d.slice(0,10);if(!d)return '';
  var out='+1 ('+d.slice(0,3);
  if(d.length>=3)out+=')';
  if(d.length>3)out+=' '+d.slice(3,6);
  if(d.length>6)out+='-'+d.slice(6,10);
  return out;
}
function phoneE164(v){var d=String(v||'').replace(/\D/g,'');if(d.length===11&&d.charAt(0)==='1')d=d.slice(1);return d?'+1'+d:'';}
function fieldHtml(id,label,icon,val,type,ro,auto){
  return '<div class="ra-f ra-dn'+(ro?' is-ro':'')+'">'+ic(icon,20)+'<div class="ra-f__in"><label for="'+id+'">'+esc(label)+'</label>'
    +'<input id="'+id+'" type="'+type+'" value="'+esc(val||'')+'" autocomplete="'+auto+'"'+(ro?' readonly tabindex="-1"':'')+'></div>'
    +(ro?ic('lock_outline_rounded',16,'ra-f__lock'):'')+'</div>';
}
function editHtml(){
  var u=S.me||{},name=fullName(u);
  return '<div class="ra-ebar">'+backHtml(false)+'<h1>'+esc(T.editProfile)+'</h1><button type="button" class="ra-save" data-act="save" hidden>'+esc(T.save)+'</button></div>'
    +'<button type="button" class="ra-eav" data-act="photo" aria-label="'+esc(T.changePhoto)+'"><span class="ra-eav__ring"></span><span class="ra-eav__face" data-k="eface">'+faceHtml(pendingPhoto||photoOf(u),name)+'</span><span class="ra-eav__cam">'+ic('camera_alt_rounded',16)+'</span></button>'
    +'<input type="file" accept="image/*" data-k="file" hidden>'
    +'<div class="ra-fields">'
    +fieldHtml('raFn',T.firstName,'person_outline_rounded',u.first_name,'text',true,'given-name')
    +fieldHtml('raLn',T.lastName,'person_outline_rounded',u.last_name,'text',true,'family-name')
    +'<p class="ra-flock">'+esc(T.nameLock)+'</p>'
    +fieldHtml('raEm',T.email,'email_outlined',u.email,'email',false,'email')
    +fieldHtml('raPh',T.phone,'phone_outlined',fmtPhone(u.phone),'tel',false,'tel')
    +'<p class="ra-fmsg" data-k="fmsg"></p>'
    +'<a class="ra-fpw ra-up" href="auth"><span class="ra-well ra-dn">'+ic('lock_outline_rounded',19)+'</span><b>'+esc(T.forgotPw)+'</b>'+ic('chevron_right_rounded',22,'ra-chev')+'</a>'
    +'</div><div class="ra-gap32"></div>';
}
function editChanged(){
  var u=S.me||{},em=$('#raEm'),ph=$('#raPh'),sv=$('[data-act="save"]');
  if(!em||!ph||!sv)return;
  sv.hidden=!(pendingPhoto||em.value.trim()!==(u.email||'')||phoneE164(ph.value)!==phoneE164(u.phone));
}
function shrinkPhoto(file,cb){
  var rd=new FileReader();
  rd.onerror=function(){cb('');};
  rd.onload=function(){
    var img=new Image();
    img.onerror=function(){cb('');};
    img.onload=function(){
      var SZ=256,c=document.createElement('canvas');c.width=SZ;c.height=SZ;
      var m=Math.min(img.width,img.height);
      c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,SZ,SZ);
      try{cb(c.toDataURL('image/jpeg',0.75));}catch(_){cb('');}
    };
    img.src=String(rd.result);
  };
  rd.readAsDataURL(file);
}
function keepPhoto(src){
  src=safePhoto(src);if(!src)return;
  /* El backend guarda siempre en la misma URL: sin cache-buster el navegador
     seguiría enseñando la foto anterior. */
  if(src.indexOf('https')===0)src+=(src.indexOf('?')<0?'?':'&')+'t='+Date.now();
  pendingPhoto='';
  try{localStorage.setItem('vr_photo_local',src);}catch(_){}
  try{var u=JSON.parse(localStorage.getItem('vr_au')||'{}');u.photo_url=src;localStorage.setItem('vr_au',JSON.stringify(u));}catch(_){}
  /* avisa al menú del avatar (account.js) y, vía storage, a las otras pestañas */
  try{window.dispatchEvent(new CustomEvent('vr:photo-updated',{detail:{src:src}}));}catch(_){}
  paintHome();
}
function saveEdit(){
  var sv=$('[data-act="save"]'),msg=$('[data-k="fmsg"]'),em=$('#raEm'),ph=$('#raPh');
  if(!sv||sv.disabled)return;
  msg.textContent='';msg.classList.remove('is-ok');sv.disabled=true;
  /* 1) sube la foto pendiente (si hay) · 2) PATCH email/phone */
  var up=pendingPhoto?api('/auth/web/photo',{method:'POST',body:{photo:pendingPhoto}}).then(function(d){
    if(!(d&&d.photo_url))throw new Error(T.photoErr);
    keepPhoto(d.photo_url);
  }):Promise.resolve();
  up.then(function(){
    return api('/auth/web/profile',{method:'PATCH',body:{email:em.value.trim(),phone:phoneE164(ph.value)}});
  }).then(function(d){
    S.me=d;try{localStorage.setItem('vr_au',JSON.stringify(d));}catch(_){}
    paintHome();
    sv.disabled=false;sv.hidden=true;
    msg.textContent=T.saved;msg.classList.add('is-ok');
  }).catch(function(e){
    sv.disabled=false;msg.textContent=e.message||T.saveErr;
  });
}

/* ═══════════════ TUS VIAJES (ride_history_screen.dart) ═══════════════ */
function histAsset(raw){
  var n=String(raw||'').toLowerCase();
  if(n.indexOf('electric')>=0)return 'electric_pro';
  if(n.indexOf('suv')>=0)return 'premium';
  if(/vip|suburban|black/.test(n))return 'vip';
  if(/sedan|camry|premium/.test(n))return 'compact';
  return 'standard';
}
function tripDate(d){
  return (EN?T.mos[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear():d.getDate()+' '+T.mos[d.getMonth()]+' '+d.getFullYear())+' · '+clock(d);
}
function priceHtml(fare){
  var s=(Number(fare)||0).toFixed(2).split('.');
  return '<span class="ra-price"><i>$</i><b>'+s[0]+'</b><i>.'+s[1]+'</i></span>';
}
function tripCardHtml(t){
  var d=new Date(t.created_at||t.scheduled_at||Date.now());
  var x=String(t.status||'').toLowerCase().indexOf('cancel')===0;
  var mi=Number(t.distance_miles||t.distance||0),mn=Math.round(Number(t.duration_minutes||t.duration||0));
  return '<button type="button" class="ra-trip ra-up" data-go="receipt/'+t.id+'">'
    +'<span class="ra-trip__top"><span class="ra-trip__tier"><b>'+esc(tierLabel(t.vehicle_type))+'</b><img src="'+IMG+'tier_'+histAsset(t.vehicle_type)+'.png" alt="" onerror="this.style.visibility=\'hidden\'" loading="lazy"></span>'
    +'<span class="ra-trip__date">'+esc(tripDate(d))+'</span>'
    +'<span class="ra-trip__end"><span class="ra-st'+(x?' is-x':'')+'">'+esc(x?T.cancelled:T.completed)+'</span>'+priceHtml(t.fare)+'</span></span>'
    +'<span class="ra-hr" style="display:block"></span>'
    +'<span class="ra-route"><span class="ra-route__rail"><i></i><span></span><i></i></span><span class="ra-route__txt"><p>'+esc(t.pickup_address||'—')+'</p><p>'+esc(t.dropoff_address||'—')+'</p></span></span>'
    +'<span class="ra-trip__foot"><span class="ra-chip ra-dn">'+ic('straighten_rounded',12)+esc(mi>0?mi.toFixed(1)+' mi':'--')+'</span>'
    +'<span class="ra-chip ra-dn">'+ic('schedule_rounded',12)+esc(mn>0?mins(mn):'-- min')+'</span>'+ic('arrow_forward_ios_rounded',13,'ra-chev')+'</span></button>';
}
function listStateHtml(){
  if(S.tripsErr)return '<div class="ra-err"><span class="ra-err__well ra-dn">'+ic('error_outline_rounded',30)+'</span><p>'+esc(T.loadErr)+'</p><button type="button" class="ra-pill" data-act="reload-trips">'+esc(T.retry)+'</button></div>';
  return '<span class="ra-spin"></span>';
}
function tripsHtml(){
  var h=backHtml(true)+'<h1 class="ra-title">'+esc(T.yourTrips)+'</h1><div class="ra-list">';
  if(!S.trips)h+=listStateHtml();
  else{
    var past=pastTrips();
    h+=past.length?past.map(tripCardHtml).join(''):'<div class="ra-empty"><span class="ra-empty__well ra-dn">'+ic('directions_car_rounded',44)+'</span><b>'+esc(T.noTrips)+'</b><span>'+esc(T.noTripsSub)+'</span></div>';
  }
  return h+'</div>';
}

/* ═══════════════ PROGRAMAR (schedule_hub_screen.dart + reservation_card.dart) ═══════════════ */
function railHtml(pick,drop){
  var p=splitAddr(pick),d=splitAddr(drop);
  return '<span class="ra-rail"><span class="ra-rail__l"><i></i><span></span><i></i><em class="'+(d[1]?'':'is-0')+'"></em></span>'
    +'<span class="ra-rail__r"><div><b>'+esc(p[0]||'—')+'</b>'+(p[1]?'<small>'+esc(p[1])+'</small>':'')+'</div><div><b>'+esc(d[0]||'—')+'</b>'+(d[1]?'<small>'+esc(d[1])+'</small>':'')+'</div></span></span>';
}
function resDate(d){
  var wd=T.wds[(d.getDay()+6)%7];
  return EN?wd+', '+T.mos[d.getMonth()]+' '+d.getDate():wd+' '+d.getDate()+' '+T.mos[d.getMonth()];
}
function relDay(d){
  var n=new Date(),a=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()),b=Date.UTC(n.getFullYear(),n.getMonth(),n.getDate());
  var diff=Math.round((a-b)/86400000);
  return diff===0?T.today:diff===1?T.tomorrow:'';
}
function resCardHtml(t){
  var at=new Date(t.scheduled_at||t.created_at||Date.now());
  var st=String(t.status||'').toLowerCase();
  var live=LIVE.indexOf(st)>=0,inTrip=st==='in_trip'||st==='in_progress',here=st==='arrived'||st==='driver_arrived';
  var hasDriver=!!t.driver_id;
  var first=String(t.driver_name||'').trim().split(/\s+/)[0]||T.yourDriverIs;
  var rel=relDay(at),label,title,line='';
  if(live){
    label=T.yourReservation;
    title=inTrip?T.inTripT:here?T.hereT(first):T.onWayT(first);
    if(!inTrip)line=T.pickAt(clock(at));
  }else{
    label=rel?rel+' · '+resDate(at):resDate(at);
    title=clock(at);
  }
  var pill=live
    ?'<span class="ra-rpill is-on"><i></i>'+esc(inTrip?T.inRide:here?T.arrived:T.onWay)+'</span>'
    :hasDriver?'<span class="ra-rpill is-on">'+ic('check_rounded',13)+esc(T.assigned)+'</span>'
    :'<span class="ra-rpill"><i></i>'+esc(T.finding)+'</span>';
  var fare=Number(t.fare)||0,k=tierKey(t.vehicle_type);
  var who='<img src="'+IMG+'tier_'+k+'.png" alt="" onerror="this.style.visibility=\'hidden\'" loading="lazy"><span>'+esc(hasDriver&&t.driver_name?String(t.driver_name).trim().split(/\s+/)[0]+' · '+tierName(k):tierName(k))+'</span>';
  return '<button type="button" class="ra-res ra-up" data-go="receipt/'+t.id+'">'
    +'<span class="ra-res__top"><span class="ra-res__lbl">'+esc(label)+'</span>'+pill+'</span>'
    +'<span class="ra-res__h"><b>'+esc(title)+'</b>'+(fare>0&&!live?'<span>$'+fare.toFixed(2)+'</span>':'')+'</span>'
    +(line?'<span class="ra-res__line" style="display:block">'+esc(line)+'</span>':'')
    +'<span class="ra-res__rail ra-dn" style="display:block">'+railHtml(t.pickup_address,t.dropoff_address)+'</span>'
    +'<span class="ra-res__who">'+who+'</span></button>';
}
function scheduledHtml(){
  var h='<div class="ra-hub__bar"><button type="button" class="ra-x" data-act="back" aria-label="'+esc(T.back)+'">'+ic('close_rounded',20)+'</button><b>'+esc(T.hubTitle)+'</b></div>'
    +'<img class="ra-hero" src="'+IMG+'schedule_hero.jpg" alt="">'
    +'<h1 class="ra-hub__h">'+esc(T.hubHead)+'</h1><p class="ra-hub__p">'+esc(T.hubSub)+'</p>'
    +'<a class="ra-cta" href="book">'+esc(T.hubCta)+'</a>';
  if(!S.trips){h+=S.tripsErr?listStateHtml():'';}
  else{
    var up=upcomingTrips();
    if(up.length)h+='<div class="ra-hub__sub"><b>'+esc(T.yourRes)+'</b><span>'+up.length+'</span></div>'+up.map(resCardHtml).join('');
  }
  return h+'<div class="ra-gap32"></div>';
}

/* ═══════════════ BILLETERA (wallet_screen.dart) ═══════════════ */
function loadPms(){
  S.pmsErr=false;
  return api('/auth/web/payment-methods').then(function(arr){
    S.pms=Array.isArray(arr)?arr:[];repaint(['wallet']);
  }).catch(function(){S.pmsErr=true;repaint(['wallet']);});
}
function pmHtml(p){
  var brand=String(p.brand||'').toUpperCase();
  var label=brand?(brand+(p.last4?(' •••• '+p.last4):'')):(p.display_name||T.pmGeneric);
  var sub=p.exp_month?(T.expires+' '+p.exp_month+'/'+(p.exp_year||'')):T.pmCard;
  var bank=p.method_type==='bank_account';
  return '<div class="ra-pm ra-up'+(p.is_default?' is-def':'')+'"><span class="ra-well ra-dn"'+(bank?' style="color:#4CAF50"':'')+'>'+ic(bank?'account_balance_rounded':'credit_card_rounded',20)+'</span>'
    +'<span class="ra-pm__t"><b>'+esc(label)+'</b><small>'+esc(sub)+'</small></span>'
    +(p.is_default?'<span class="ra-pm__def ra-dn">'+esc(T.def)+'</span>':'')+'</div>';
}
function walletHtml(){
  var h='<div class="ra-wtop"><button type="button" class="ra-round ra-up ra-back--w" data-act="back" aria-label="'+esc(T.back)+'">'+ic('arrow_back_ios_new_rounded',18)+'</button>'
    +'<button type="button" class="ra-round ra-up" data-act="reload-pms" aria-label="'+esc(T.retry)+'">'+ic('refresh_rounded',18)+'</button></div>'
    +'<h1 class="ra-title">'+esc(T.wallet)+'</h1><div class="ra-wbody">';
  if(S.pmsErr&&!S.pms){
    h+='<div class="ra-err"><span class="ra-err__well ra-dn">'+ic('error_outline_rounded',30)+'</span><p>'+esc(T.pmLoadErr)+'</p><button type="button" class="ra-pill" data-act="reload-pms">'+esc(T.retry)+'</button></div>';
  }else if(!S.pms){
    h+='<span class="ra-spin"></span>';
  }else{
    h+='<div class="ra-whead"><b>'+esc(T.payMethods)+'</b></div>';
    if(!S.pms.length){
      h+='<div class="ra-pm0 ra-up"><span class="ra-pm0__well ra-dn">'+ic('credit_card_off_rounded',26)+'</span><b>'+esc(T.noPm)+'</b><span>'+esc(T.addPmSub)+'</span>'
        +'<button type="button" class="ra-pill" data-act="add-pm">'+ic('add_rounded',18)+esc(T.addPm)+'</button></div>';
    }else h+=S.pms.map(pmHtml).join('')+'<div class="ra-wadd"><button type="button" class="ra-pill" data-act="add-pm">'+ic('add_rounded',18)+esc(T.addPm)+'</button></div>';
  }
  return h+'</div><div class="ra-gap32"></div>';
}
/* ── Añadir tarjeta o banco: Stripe Payment Element sobre un SetupIntent del
      backend (/auth/web/payments/setup-intent). Al confirmarse se registra con
      /auth/web/payment-methods/sync para que la app la vea. La llave pública
      vive en wallet.html: desde otra página se va allí. ── */
var stripe=null,elements=null,modal=null;
function withStripe(cb){
  if(stripe)return cb();
  if(window.Stripe){stripe=window.Stripe(PK);return cb();}
  var s=document.createElement('script');s.src='https://js.stripe.com/v3/';
  s.onload=function(){if(window.Stripe){stripe=window.Stripe(PK);cb();}else alert(T.mNoStripe);};
  s.onerror=function(){alert(T.mNoStripe);};
  document.head.appendChild(s);
}
function syncPm(id){return api('/auth/web/payment-methods/sync',{method:'POST',body:{stripe_pm_id:id,set_default:true,display_name:'Card'}});}
function closeModal(){if(modal)modal.classList.remove('is-open');elements=null;var pe=modal&&modal.querySelector('[data-k="pe"]');if(pe)pe.innerHTML='';}
function openAdd(){
  if(!PK){location.href='wallet#add';return;}
  withStripe(function(){
    if(!modal){
      modal=document.createElement('div');modal.className='ra-modal';
      modal.innerHTML='<div class="ra-modal__box"><h3>'+esc(T.mTitle)+'</h3><p>'+esc(T.mSub)+'</p><div data-k="pe"></div><p class="ra-modal__msg" data-k="mmsg"></p>'
        +'<button type="button" class="ra-modal__save" data-k="msave" disabled>'+esc(T.save)+'</button><button type="button" class="ra-modal__close" data-k="mclose">'+esc(T.cancel)+'</button></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click',function(e){if(e.target===modal)closeModal();});
      modal.querySelector('[data-k="mclose"]').addEventListener('click',closeModal);
      modal.querySelector('[data-k="msave"]').addEventListener('click',function(){
        var sb=modal.querySelector('[data-k="msave"]'),msg=modal.querySelector('[data-k="mmsg"]');
        if(!stripe||!elements)return;
        sb.disabled=true;msg.textContent='';
        stripe.confirmSetup({elements:elements,confirmParams:{return_url:location.origin+location.pathname},redirect:'if_required'}).then(function(res){
          if(res.error){msg.textContent=res.error.message||T.mSaveErr;sb.disabled=false;return;}
          var si=res.setupIntent;
          if(si&&(si.status==='succeeded'||si.status==='processing')&&si.payment_method){
            syncPm(si.payment_method).then(function(){closeModal();loadPms();}).catch(function(){closeModal();alert(T.mRegErr);});
          }else{msg.textContent=T.mNotConf;sb.disabled=false;}
        });
      });
    }
    var pe=modal.querySelector('[data-k="pe"]'),msg=modal.querySelector('[data-k="mmsg"]'),sb=modal.querySelector('[data-k="msave"]');
    modal.classList.add('is-open');msg.textContent='';sb.disabled=true;
    pe.innerHTML='<div style="padding:16px 0;font-size:14px;color:rgba(255,255,255,.5)">'+esc(T.loading)+'</div>';
    api('/auth/web/payments/setup-intent',{method:'POST',body:{}}).then(function(d){
      if(!d||!d.client_secret)throw new Error('client_secret');
      elements=stripe.elements({clientSecret:d.client_secret,appearance:{theme:'night',variables:{colorPrimary:'#E8C547',colorBackground:'#101014',colorText:'#ffffff',colorDanger:'#ff6b6b',borderRadius:'12px',fontFamily:'Inter, system-ui, sans-serif'}}});
      pe.innerHTML='';
      var el=elements.create('payment');el.mount(pe);
      el.on('ready',function(){sb.disabled=false;});
    }).catch(function(e){pe.innerHTML='';msg.textContent=T.mStartErr+(e.message||'error');});
  });
}
/* Regreso de una verificación con redirección (p. ej. cuenta bancaria) */
function stripeReturn(){
  var q=new URLSearchParams(location.search),cs=q.get('setup_intent_client_secret');
  if(!cs||!PK)return;
  withStripe(function(){
    stripe.retrieveSetupIntent(cs).then(function(r){
      var si=r&&r.setupIntent;
      if(si&&(si.status==='succeeded'||si.status==='processing')&&si.payment_method)syncPm(si.payment_method).then(loadPms);
      try{history.replaceState(null,'',location.pathname+location.hash);}catch(_){}
    });
  });
}

/* ═══════════════ PROMOCIONES (promo_code_screen.dart) ═══════════════ */
function loadPromos(){
  S.promosErr=false;
  return api('/auth/web/promotions?lang='+(EN?'en':'es')).then(function(d){
    S.promos=(d&&Array.isArray(d.promotions))?d.promotions:[];repaint(['promos']);
  }).catch(function(e){
    /* 404 = el servidor todavía no tiene la lista de promociones: no es un
       error que el pasajero pueda arreglar, se ve como «sin promociones». */
    if(e&&e.status===404){S.promos=[];}else{S.promosErr=true;}
    repaint(['promos']);
  });
}
function pDate(iso){
  if(!iso)return '';var d=new Date(iso);if(isNaN(d))return '';
  var dd=(d.getDate()<10?'0':'')+d.getDate(),mm=(d.getMonth()<9?'0':'')+(d.getMonth()+1);
  return EN?mm+'/'+dd+'/'+d.getFullYear():dd+'/'+mm+'/'+d.getFullYear();
}
function promoHtml(p){
  var on=p.status==='active',amt=p.kind==='amount'&&(p.amount_cents||0)>0;
  var dollars=amt?('$'+((p.amount_cents%100)?(p.amount_cents/100).toFixed(2):String(p.amount_cents/100))):'';
  var title=p.kind==='free'?T.free:amt?T.amountOff(dollars):T.percentOff((p.percent||0)>0?p.percent:(p.fallback_percent||0));
  var status={used:T.used,expired:T.expired,revoked:T.revoked}[p.status]||p.status||'';
  var tiers=(Array.isArray(p.allowed_tiers)?p.allowed_tiers:[]).map(function(t){return String(t).replace(/_/g,' ').toUpperCase();}).join(' · ');
  var s=pDate(p.starts_at),e=pDate(p.expires_at);
  var validity=(!s&&!e)?T.promoNoExp:!s?T.valid(e):!e?T.valid(s+' —'):T.valid(s+' — '+e);
  var reason=String(p.reason||'');
  var d='';
  if(on)d+='<p>'+esc(T.promoApplies)+'</p>';
  if(on&&!(amt&&(p.uses_per_rider||0)<=1))d+='<p>'+esc(T.usesLeft(p.remaining_uses||0,p.uses_per_rider||0))+'</p>';
  if(p.max_miles!=null)d+='<p>'+esc(T.maxMiles(Number(p.max_miles)===Math.round(p.max_miles)?String(Math.round(p.max_miles)):Number(p.max_miles).toFixed(1)))+'</p>';
  if(p.kind==='free'&&(p.fallback_percent||0)>0)d+='<p>'+esc(T.fallbackPct(p.fallback_percent))+'</p>';
  if(tiers)d+='<p class="is-s">'+esc(T.tiers(tiers))+'</p>';
  d+='<p class="is-s">'+esc(validity)+'</p>';
  if(!amt&&reason)d+='<p class="is-r">'+esc(reason)+'</p>';
  return '<div class="ra-promo'+(on?'':' is-off')+'"><span class="ra-promo__ic">'+ic(on?'local_offer_rounded':'block_rounded',23)+'</span><div class="ra-promo__b">'
    +'<div class="ra-promo__h"><b>'+esc(title)+'</b>'+(on?'':'<em>'+esc(status)+'</em>')+'</div>'
    +(amt&&reason?'<p class="ra-promo__why">'+esc(reason)+'</p>':'')
    +'<div class="ra-promo__d">'+d+'</div>'+(on?'<span class="ra-promo__chip">'+esc(T.promoReady)+'</span>':'')+'</div></div>';
}
function promosHtml(){
  var h=backHtml(true,true)+'<h1 class="ra-title">'+esc(T.promos)+'</h1>';
  if(S.promosErr&&!S.promos){
    return h+'<div class="ra-err"><span class="ra-err__well ra-dn" style="color:rgba(255,255,255,.3)">'+ic('error_outline_rounded',30)+'</span><p>'+esc(T.promoErr)+'</p><button type="button" class="ra-pill" data-act="reload-promos">'+esc(T.retry)+'</button></div>';
  }
  if(!S.promos)return h+'<span class="ra-spin"></span>';
  var act=S.promos.filter(function(p){return p.status==='active';}),past=S.promos.filter(function(p){return p.status!=='active';});
  h+='<div class="ra-pnote">'+ic('local_offer_rounded',21)+'<span>'+esc(T.promoAuto)+'</span></div><h2 class="ra-ph">'+esc(T.promoAvail)+'</h2>';
  h+=act.length?act.map(promoHtml).join(''):'<div class="ra-pnone">'+esc(T.promoNone)+'</div>';
  if(past.length)h+='<h2 class="ra-ph is-dim">'+esc(T.promoPast)+'</h2>'+past.map(promoHtml).join('');
  return h+'<div class="ra-gap32"></div>';
}

/* ═══════════════ RECIBO (trip_receipt_screen.dart + receipt_parts.dart) ═══════════════ */
var docs={};   /* 'receipt/12' → respuesta | {err:true} */
function wall(v){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(v||''));
  return m?new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]):null;
}
function longDate(d){
  var wd=T.wd[(d.getDay()+6)%7];
  return EN?wd+', '+T.mo[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear():wd+' '+d.getDate()+' de '+T.mo[d.getMonth()]+', '+d.getFullYear();
}
function loadDoc(kind,id){
  var k=kind+'/'+id;
  docs[k]=null;
  var need=(kind==='receipt'&&!S.trips)?loadTrips():Promise.resolve();
  Promise.resolve(need).then(function(){return api('/auth/web/trips/'+id+'/'+kind);}).then(function(d){
    docs[k]=d||{err:true};repaint([kind]);
  }).catch(function(){docs[k]={err:true};repaint([kind]);});
}
/* El mapa del recibo, como en la app: UNA imagen de calles (Mapbox Static) y
   encima la ruta por las calles, dorado→blanco. Primero sale la imagen con
   los dos extremos; la línea llega con la ruta (si no hay ruta, recta). */
var MBX='pk.eyJ1Ijoiam9zbWFzaDMzIiwiYSI6ImNtcmt5YTZpazAxMjcyd3E1aDFoeTQ5dHgifQ.EsikYLhcdCRwxDNDwe9ALg',routeMemo={};
var RMP={W:354,H:178,IMG:640,side:34,bottom:30},RMD={W:560,H:380,IMG:1040,side:64,bottom:44},RMO={W:480,H:380,IMG:1040,side:60,bottom:44,par:'slice'},RM=RMP;   /* teléfono · escritorio */
function merc(lat){return Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));}
function unmerc(y){return (2*Math.atan(Math.exp(y))-Math.PI/2)*180/Math.PI;}
function mapFit(pts,top){
  var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  pts.forEach(function(p){var x=p[0]*Math.PI/180,y=merc(p[1]);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;});
  var W=RM.W,H=RM.H,side=RM.side,bottom=RM.bottom;
  var sc=Math.min((W-2*side)/Math.max(x1-x0,1e-9),(H-top-bottom)/Math.max(y1-y0,1e-9));
  sc=Math.min(sc,512*Math.pow(2,16.5)/(2*Math.PI));          /* nunca más cerca que una cuadra */
  var mx=(x0+x1)/2,my=(y0+y1)/2,cx=W/2,cy=top+(H-top-bottom)/2;
  return {z:Math.log(sc*2*Math.PI/512)/Math.LN2,
    lng:mx*180/Math.PI,lat:unmerc(my-(H/2-cy)/sc),
    xy:function(p){return [cx+(p[0]*Math.PI/180-mx)*sc,cy-(merc(p[1])-my)*sc];}};
}
function mapSvg(t,line,top){
  var a=[Number(t.pickup_lng),Number(t.pickup_lat)],b=[Number(t.dropoff_lng),Number(t.dropoff_lat)];
  var pts=line&&line.length>1?line:[a,b],fit=mapFit(pts.concat([a,b]),top);
  function f(n){return n.toFixed(1);}
  var A=fit.xy(pts[0]),B=fit.xy(pts[pts.length-1]);
  var d=pts.map(function(p,i){var q=fit.xy(p);return (i?'L':'M')+f(q[0])+' '+f(q[1]);}).join('');
  var img='https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/'+fit.lng.toFixed(5)+','+fit.lat.toFixed(5)+','+fit.z.toFixed(2)+',0/'+RM.IMG+'x'+RM.H+'@2x?logo=false&attribution=false&access_token='+MBX;
  return '<svg viewBox="0 0 '+RM.W+' '+RM.H+'" preserveAspectRatio="xMidYMid '+(RM.par||'meet')+'" aria-hidden="true"><defs><linearGradient id="raRt" gradientUnits="userSpaceOnUse" x1="'+f(A[0])+'" y1="'+f(A[1])+'" x2="'+f(B[0])+'" y2="'+f(B[1])+'"><stop offset="0" stop-color="#E8C547"/><stop offset=".45" stop-color="#E8C547"/><stop offset=".8" stop-color="#F7F1DC"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>'
    +'<image class="ra-rmap__st" href="'+img+'" x="'+f((RM.W-RM.IMG)/2)+'" y="0" width="'+RM.IMG+'" height="'+RM.H+'" preserveAspectRatio="xMidYMid slice" onerror="this.remove()"/>'
    +(line===null?'':'<path d="'+d+'" fill="none" stroke="rgba(10,17,40,.6)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
      +'<path class="ra-rmap__ln" pathLength="1" d="'+d+'" fill="none" stroke="url(#raRt)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>')
    +'<circle cx="'+f(A[0])+'" cy="'+f(A[1])+'" r="8.5" fill="#0A1128" stroke="#E8C547" stroke-width="3"/><circle cx="'+f(A[0])+'" cy="'+f(A[1])+'" r="3.6" fill="#E8C547"/>'
    +'<circle cx="'+f(B[0])+'" cy="'+f(B[1])+'" r="8.5" fill="#0A1128" stroke="#fff" stroke-width="3"/></svg>';
}
function mapKey(t){return [t.pickup_lng,t.pickup_lat,t.dropoff_lng,t.dropoff_lat].join(',');}
function mapHtml(t,chip,big){
  if(!t||t.pickup_lat==null||t.dropoff_lat==null)return '';
  var k=mapKey(t),top=big?(chip?72:44):(chip?52:26),memo=routeMemo[k];
  /* undefined = todavía no se pidió · null = sin línea aún · [] = sin ruta: recta */
  var line=memo===undefined||memo==='wait'?null:(memo.length?memo:[]);
  RM=big==='o'?RMO:big?RMD:RMP;
  var svg=mapSvg(t,line,top);
  RM=RMP;
  return '<div class="ra-rmap'+(big?' ra-rmap--big" data-rm="'+(big==='o'?'o':'d'):'')+'" data-mapk="'+esc(k)+'" data-top="'+top+'">'+(chip?'<span class="ra-rmap__chip">'+esc(chip)+'</span>':'')+svg+'</div>';
}
/* después de pintar: pide la ruta por las calles una vez por viaje */
function hydrateMaps(scope,t){
  var box=scope&&scope.querySelector('.ra-rmap[data-mapk]');
  if(!box||!t)return;
  var k=box.getAttribute('data-mapk');
  if(routeMemo[k]!==undefined)return;
  routeMemo[k]='wait';
  function done(line){
    routeMemo[k]=line;
    var now=document.querySelector('.ra-rmap[data-mapk="'+k+'"]');
    if(!now)return;
    var svg=now.querySelector('svg'),tmp=document.createElement('div');
    RM={d:RMD,o:RMO}[now.getAttribute('data-rm')]||RMP;
    tmp.innerHTML=mapSvg(t,line,Number(now.getAttribute('data-top'))||26);
    RM=RMP;
    if(svg)now.replaceChild(tmp.firstChild,svg);
  }
  fetch('https://api.mapbox.com/directions/v5/mapbox/driving/'+t.pickup_lng+','+t.pickup_lat+';'+t.dropoff_lng+','+t.dropoff_lat+'?geometries=geojson&overview=simplified&access_token='+MBX)
    .then(function(r){return r.ok?r.json():null;})
    .then(function(j){var c=j&&j.routes&&j.routes[0]&&j.routes[0].geometry&&j.routes[0].geometry.coordinates;done(c&&c.length>1?c:[]);})
    .catch(function(){done([]);});
}
function plateHtml(plate,state){
  var st=String(state||'').trim().toUpperCase(),cls=st==='FL'?' is-fl':st==='AL'?' is-al':'';
  var head=st==='FL'?'<i></i>FLORIDA':st==='AL'?ic('star_rounded',8)+'ALABAMA':esc(T.plate);
  var pl=String(plate).trim().toUpperCase();
  // A long plate gets a smaller font so it never spills past the plate (7 = A0CRTMR).
  if(pl.length>=8)cls+=' is-xl';else if(pl.length>=7)cls+=' is-long';
  return '<span class="ra-plate'+cls+'"><small>'+head+'</small><b>'+esc(pl)+'</b></span>';
}
function carLine(dv){
  var mm=[dv.vehicle_make,dv.vehicle_model].filter(Boolean).join(' ').trim(),col=String(dv.vehicle_color||'').trim();
  if(!mm)return '';
  if(!col)return mm;
  return EN?(col.charAt(0).toUpperCase()+col.slice(1)+' '+mm):(mm+' '+col.toLowerCase());
}
/* las piezas del recibo: el teléfono las apila, el escritorio las reparte en dos columnas */
function receiptParts(id,big){
  var r=docs['receipt/'+id];
  if(!r)return {st:'load'};
  if(r.err)return {st:'err'};
  var t=tripById(id)||{},lt=r.local_times||{};
  var pickAt=wall(lt.pickup),dropAt=wall(lt.dropoff),reqAt=wall(lt.requested);
  var dayOf=pickAt||reqAt||new Date(t.created_at||Date.now());
  var from=pickAt||reqAt,hours=from&&dropAt?clock(from)+' – '+clock(dropAt):from?clock(from):dropAt?clock(dropAt):'';
  var tier=String(r.tier||'')||tierKey(t.vehicle_type);
  var mi=Number(r.distance_miles)||0,mn=Math.round(Number(r.duration_minutes)||0);
  var chip=[mi>0?mi.toFixed(1)+' mi':'',mn>0?mins(mn):''].filter(Boolean).join(' · ');
  var pA=rcAddr(r.pickup_address||t.pickup_address),dA=rcAddr(r.dropoff_address||t.dropoff_address);
  var st=String(r.trip_status||'').toLowerCase(),pay=String(r.payment_status||'').toLowerCase();
  var cancelled=st.indexOf('cancel')===0,total=Math.round(Number(r.total_cents)||0);
  var pill=cancelled?[T.rcCancelled,'#FF6B6B','cancel_rounded']
    :!r.is_final?[T.rcProgress,'#E8C547','schedule_rounded']
    :['paid','refunded','partial','pending_refund'].indexOf(pay)>=0?[T.rcPaid,'#34C759','check_circle_rounded']
    :(total<=0||pay==='not_required')?[T.rcNoCharge,'#34C759','check_circle_rounded']
    :[T.rcPending,'#F5A623','schedule_rounded'];
  var items=Array.isArray(r.items)?r.items:[],saved=0;
  var lines=items.map(function(it){
    var c=it.amount_cents!=null?Math.round(Number(it.amount_cents)||0):Math.round((Number(it.amount)||0)*100);
    if((it.key==='promo'||it.key==='courtesy')&&c<0)saved-=c;
    var lbl=(EN?it.label_en:it.label_es)||it.key||'',det=String(it.detail||'').trim();
    return '<div class="ra-rline'+(c<0?' is-c':'')+'"><span>'+esc(lbl)+(det?'<i>  ·  '+esc(det)+'</i>':'')+'</span><b>'+money(c)+'</b></div>';
  }).join('');
  var pw=r.paid_with,method=String((pw&&pw.label)||r.payment_method||'').replace(/\*{4}/g,'••••').replace(/\*{3}/g,'•••');
  var paid=pill[1]==='#34C759'&&!cancelled;
  var P={st:'ok',date:longDate(dayOf),sub:[hours,tierName(tier)].filter(Boolean).join(' · '),driver:''};
  P.route='<div class="ra-rc">'+mapHtml(t,chip,big)
    +'<div class="ra-rstops"><div class="ra-rstops__l"><i></i><span></span><i></i></div><div class="ra-rstops__r">'
    +'<div class="ra-rstop"><div><b>'+esc(pA[0]||'—')+'</b>'+(pA[1]?'<small>'+esc(pA[1])+'</small>':'')+'</div>'+(pickAt?'<time>'+clock(pickAt)+'</time>':'')+'</div>'
    +'<div class="ra-rstop"><div><b>'+esc(dA[0]||'—')+'</b>'+(dA[1]?'<small>'+esc(dA[1])+'</small>':'')+'</div>'+(dropAt?'<time>'+clock(dropAt)+'</time>':'')+'</div>'
    +'</div></div></div>';
  P.total='<div class="ra-rc ra-rtot"><div class="ra-rtot__h"><span>'+esc(T.rcTotal)+'</span><span class="ra-spill" style="color:'+pill[1]+';background:'+pill[1]+'24">'+ic(pill[2],16)+esc(pill[0])+'</span></div>'
    +'<div class="ra-rtot__n">'+money(total)+'</div>'+(saved>0?'<p class="ra-rtot__s">'+esc(T.rcSaved(money(saved)))+'</p>':'')
    +'<div class="ra-rhr"></div>'+lines
    +(method&&paid?'<div class="ra-rhr" style="margin:8px 0"></div><div class="ra-rpay">'+ic('credit_card_rounded',18)+'<span>'+esc(T.rcPaidWith(method))+'</span></div>':'')
    +'</div>';
  var dv=r.driver;
  if(dv&&typeof dv==='object'){
    var nm=String(dv.name||'').trim(),ph=safePhoto(dv.photo_url),car=carLine(dv),rt=dv.rating!=null?Number(dv.rating):null;
    var h='<div class="ra-rc ra-rdrv"><div class="ra-rdrv__a"><span class="ra-rdrv__ph"><span>'+(ph?'<img src="'+esc(ph)+'" alt="">':(esc(initials(nm))||ic('person_rounded',26)))+'</span></span>'
      +'<span class="ra-rdrv__n"><b>'+esc(nm||'—')+'</b><span>'+(rt!=null&&!isNaN(rt)?ic('star_rounded',17)+rt.toFixed(1)+' ·&nbsp;':'')+'<em>'+esc(T.rcYourDriver)+'</em></span></span>'
      +(dv.plate?plateHtml(dv.plate,dv.plate_state):'')+'</div>'
      +'<div class="ra-rhr2"></div><div class="ra-rcar"><img src="'+IMG+'tier_'+tierKey(tier)+'.png" alt="" onerror="this.style.visibility=\'hidden\'"><div>'+(car?'<b>'+esc(car)+'</b>':'')+'<span>'+esc(tierName(tierKey(tier)))+'</span></div></div>';
    if(r.my_rating!=null){
      var stars='';for(var i=1;i<=5;i++)stars+=ic(i<=r.my_rating?'star_rounded':'star_outline_rounded',21,i<=r.my_rating?'':'is-0');
      h+='<div class="ra-rhr2"></div><div class="ra-rrate"><span>'+esc(T.rcYourRating)+'</span><div>'+stars+'</div></div>';
    }
    h+='</div>';
    P.driver=h;
  }
  P.facts='<div class="ra-rc ra-facts"><div><small>'+esc(T.rcDist)+'</small><b>'+(mi>0?mi.toFixed(1)+' mi':'—')+'</b></div><div><small>'+esc(T.rcDur)+'</small><b>'+(mn>0?mins(mn):'—')+'</b></div>'
    +'<div><small>'+esc(T.rcPick)+'</small><b>'+(pickAt?clock(pickAt):'—')+'</b></div><div><small>'+esc(T.rcArr)+'</small><b>'+(dropAt?clock(dropAt):'—')+'</b></div></div>';
  P.opts='<div class="ra-ropt">'+esc(T.rcOpts)+'</div><div class="ra-rc">'
    +'<button type="button" class="ra-or" data-go="waybill/'+id+'"><span class="ra-or__i is-g">'+ic('description_outlined',22)+'</span><span class="ra-or__t"><b>'+esc(T.rcWaybill)+'</b><small>'+esc(T.rcWaybillSub)+'</small></span>'+ic('chevron_right_rounded',24)+'</button>'
    +'<a class="ra-or" href="contact"><span class="ra-or__i">'+ic('help_outline_rounded',22)+'</span><span class="ra-or__t"><b>'+esc(T.rcHelp)+'</b><small>'+esc(T.rcHelpSub)+'</small></span>'+ic('chevron_right_rounded',24)+'</a>'
    +'</div>';
  P.foot='<p class="ra-rfoot">'+esc(T.rcFoot(r.receipt_number||('CR-'+('00000000'+id).slice(-8))))+'</p>';
  return P;
}
function receiptHtml(id){
  var top='<div class="ra-rtop"><button type="button" class="ra-rback" data-act="back" aria-label="'+esc(T.back)+'">'+ic('chevron_left_rounded',26)+'</button><b>'+esc(T.rcTitle)+'</b></div>';
  var P=receiptParts(id,false);
  if(P.st==='load')return '<div class="ra-rcpt">'+top+'<span class="ra-spin"></span></div>';
  if(P.st==='err')return '<div class="ra-rcpt">'+top+'<button type="button" class="ra-rmsg" data-act="reload-doc">'+esc(T.rcErr)+'</button></div>';
  return '<div class="ra-rcpt">'+top+'<div class="ra-rhead"><h1>'+esc(P.date)+'</h1><p>'+esc(P.sub)+'</p></div>'+P.route+P.total+P.driver+P.facts+P.opts+P.foot+'</div>';
}

/* ═══════════════ WAYBILL (en inglés a propósito: lo lee un oficial) ═══════════════ */
var wbTimer=null;
function waybillBody(id){
  var w=docs['waybill/'+id];
  if(!w)return '<span class="ra-spin"></span>';
  if(w.err)return '<button type="button" class="ra-rmsg" data-act="reload-doc">'+esc(T.wbErr)+'</button>';
  var t=w.trip||{};
  function row(k,v){return '<div class="ra-wb__r"><span>'+esc(k)+'</span><b>'+esc(v||'—')+'</b></div>';}
  var stw={completed:'Completed',cancelled:'Cancelled',in_progress:'In progress',scheduled:'Scheduled'}[String(t.status||'')]||String(t.status||'').replace(/_/g,' ').replace(/^./,function(c){return c.toUpperCase();});
  return '<div class="ra-wb"><div class="ra-wb__h"><b>Waybill</b><span data-k="wbclock"></span></div>'
    +row('TCP #',w.tcp||'TCP0052387')+row('Driver’s Name',w.driver_name)+row('Plate #',w.plate)+row('Vehicle',w.vehicle)+row('Requested Via',w.requested_via)
    +row('Passenger Name',t.passenger_name)+row('From',t.from)+row('To',t.to)+row('Requested At',t.requested_at)
    +(t.completed_at?row('Completed At',t.completed_at):'')+row('Status',stw)
    +'</div><p class="ra-wb__hint">'+esc(T.wbHint)+'</p>';
}
function waybillHtml(id){
  var top='<div class="ra-rtop"><button type="button" class="ra-rback" data-act="back" aria-label="'+esc(T.back)+'">'+ic('chevron_left_rounded',26)+'</button><b>Waybill</b></div>';
  return '<div class="ra-rcpt">'+top+waybillBody(id)+'</div>';
}
function wbClock(){
  clearInterval(wbTimer);
  function tick(){var e=$('[data-k="wbclock"]');if(!e){clearInterval(wbTimer);return;}
    e.textContent=new Date().toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'});}
  tick();wbTimer=setInterval(tick,500);
}

/* ═══════════════ ESCRITORIO (≥ 1100 px) ═══════════════
   La misma cuenta, los mismos datos y las mismas piezas (tarjetas, íconos,
   textos), acomodados para una pantalla ancha: barra lateral fija con la
   navegación, un Resumen como inicio, los viajes en filas y el recibo en dos
   columnas. En el teléfono (< 1100 px) nada de esto se usa. */
function isDriver(){return String((S.me||{}).role||'').toLowerCase()==='driver';}
function rateInner(){
  var u=S.me||{};
  if(isDriver())return esc(T.cruiseDriver);
  if(!S.meLoaded)return '';
  var r=u.average_rating,n=u.ratings_count||0;
  return (r==null||n<=0)?esc(T.newRider):ic('star_rounded',17)+'<b>'+esc(Number(r).toFixed(1))+'</b>';
}
function sideHtml(){
  var u=S.me||{},name=fullName(u)||u.email||u.phone||'';
  var on={receipt:'trips',waybill:'trips',edit:'settings',privacy:'settings',about:'settings'}[cur.v]||cur.v||'home';
  function item(key,icon,label,href){
    var inner=ic(icon,20)+'<span>'+esc(label)+'</span>';
    if(href)return '<a class="ra-nav" href="'+esc(href)+'">'+inner+'</a>';
    return '<button type="button" class="ra-nav'+(on===key?' is-on':'')+'" data-go="'+key+'"'+(on===key?' aria-current="page"':'')+'>'+inner+'</button>';
  }
  var nav=item('home','dashboard_rounded',T.overview);
  if(!isDriver())nav+=item('trips','route_rounded',T.yourTrips)+item('scheduled','event_available_rounded',T.scheduled)
    +item('wallet','account_balance_wallet_rounded',T.wallet)+item('promos','percent_rounded',T.promoCodes);
  nav+=item('','support_agent_rounded',T.help,'contact')+item('settings','settings_rounded',T.settings);
  return '<div class="ra-side__card ra-up">'
    +'<div class="ra-side__id"><div class="ra-av ra-av--s"><span class="ra-av__ring"></span><span class="ra-av__face">'+faceHtml(photoOf(u),name)+'</span>'
    +(S.verified?'<span class="ra-av__ok">'+ic('check_rounded',11)+'</span>':'')+'</div>'
    +'<div class="ra-side__who"><b>'+esc(name)+'</b><div class="ra-rate">'+rateInner()+'</div></div></div>'
    +'<nav class="ra-side__nav" aria-label="'+esc(T.account)+'">'+nav+'</nav>'
    +'<button type="button" class="ra-side__out" data-act="signout">'+ic('logout_rounded',20)+'<span>'+esc(T.logOut)+'</span></button></div>';
}
/* la barra se repinta solo si cambió, y el teclado no pierde su sitio */
var sideWas='';
function paintSide(){
  var sd=$('.ra-side');if(!sd)return;
  var html=sideHtml();
  if(html===sideWas&&sd.firstChild)return;
  var a=document.activeElement,key=a&&sd.contains(a)?(a.getAttribute('data-go')||a.getAttribute('data-act')):null;
  sd.innerHTML=html;sideWas=html;
  if(key){var n=sd.querySelector('[data-go="'+key+'"],[data-act="'+key+'"]');if(n)try{n.focus({preventScroll:true});}catch(_){n.focus();}}
}
/* cabecera de cada página: título, una línea debajo, "volver" en las de segundo nivel */
function dHead(title,sub,crumb,actions){
  return '<header class="ra-dh">'
    +(crumb?'<button type="button" class="ra-crumb" data-act="back">'+ic('chevron_left_rounded',20)+'<span>'+esc(crumb)+'</span></button>':'')
    +'<div class="ra-dh__row"><div class="ra-dh__tx"><h1 class="ra-dh__t">'+esc(title)+'</h1>'+(sub?'<p class="ra-dh__s">'+esc(sub)+'</p>':'')+'</div>'
    +(actions?'<div class="ra-dh__a">'+actions+'</div>':'')+'</div></header>';
}
function dStateHtml(msg,act){
  return '<div class="ra-err"><span class="ra-err__well ra-dn">'+ic('error_outline_rounded',30)+'</span><p>'+esc(msg)+'</p><button type="button" class="ra-pill" data-act="'+act+'">'+esc(T.retry)+'</button></div>';
}

/* ── Tus Viajes: filas ── */
function dayText(d){return EN?T.mos[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear():d.getDate()+' '+T.mos[d.getMonth()]+' '+d.getFullYear();}
function tripRowDesk(t){
  var d=new Date(t.created_at||t.scheduled_at||Date.now());
  var x=String(t.status||'').toLowerCase().indexOf('cancel')===0;
  var mi=Number(t.distance_miles||t.distance||0),mn=Math.round(Number(t.duration_minutes||t.duration||0));
  var meta=[mi>0?mi.toFixed(1)+' mi':'',mn>0?mins(mn):''].filter(Boolean).join(' · ');
  var pu=String(t.pickup_address||'—'),dr=String(t.dropoff_address||'—');
  return '<button type="button" class="ra-trow" data-go="receipt/'+t.id+'">'
    +'<span class="ra-tc ra-tc--date"><b>'+esc(dayText(d))+'</b><small>'+esc(clock(d))+'</small></span>'
    +'<span class="ra-tc ra-tc--route"><span class="ra-route"><span class="ra-route__rail"><i></i><span></span><i></i></span>'
    +'<span class="ra-route__txt"><p title="'+esc(pu)+'">'+esc(pu)+'</p><p title="'+esc(dr)+'">'+esc(dr)+'</p></span></span>'
    +(meta?'<small class="ra-tc__meta">'+esc(meta)+'</small>':'')+'</span>'
    +'<span class="ra-tc ra-tc--tier"><img src="'+IMG+'tier_'+histAsset(t.vehicle_type)+'.png" alt="" onerror="this.style.visibility=\'hidden\'" loading="lazy"><b>'+esc(tierLabel(t.vehicle_type))+'</b></span>'
    +'<span class="ra-tc ra-tc--st"><span class="ra-st'+(x?' is-x':'')+'">'+esc(x?T.cancelled:T.completed)+'</span></span>'
    +'<span class="ra-tc ra-tc--tot">'+priceHtml(t.fare)+'</span>'
    +'<span class="ra-tc ra-tc--go"><span class="ra-ghost"><span>'+esc(T.rcTitle)+'</span>'+ic('chevron_right_rounded',18)+'</span></span></button>';
}
function tripTableHtml(list){
  return '<div class="ra-dtable ra-up"><div class="ra-thead"><span>'+esc(T.thDate)+'</span><span>'+esc(T.thRoute)+'</span><span>'+esc(T.thTier)+'</span><span>'+esc(T.thStatus)+'</span><span class="is-r">'+esc(T.thTotal)+'</span><span></span></div>'
    +list.map(tripRowDesk).join('')+'</div>';
}
function tripsEmptyHtml(){
  return '<div class="ra-empty"><span class="ra-empty__well ra-dn">'+ic('directions_car_rounded',44)+'</span><b>'+esc(T.noTrips)+'</b><span>'+esc(T.noTripsSub)+'</span></div>';
}
function tripsDesk(){
  var h=dHead(T.yourTrips);
  if(!S.trips)return h+listStateHtml();
  var past=pastTrips();
  return h+(past.length?tripTableHtml(past):'<div class="ra-dbox ra-up">'+tripsEmptyHtml()+'</div>');
}

/* ── Resumen ── */
function bookBannerHtml(cta){
  return '<section class="ra-ban ra-up"><div class="ra-ban__t"><h2>'+esc(T.hubHead)+'</h2><p>'+esc(T.hubSub)+'</p>'
    +'<a class="ra-btn ra-btn--gold" href="book">'+esc(cta)+'</a></div><img src="'+IMG+'schedule_hero.jpg" alt=""></section>';
}
function nextResDesk(t,count){
  var at=new Date(t.scheduled_at||t.created_at||Date.now());
  var st=String(t.status||'').toLowerCase();
  var live=LIVE.indexOf(st)>=0,inTrip=st==='in_trip'||st==='in_progress',here=st==='arrived'||st==='driver_arrived';
  var hasDriver=!!t.driver_id;
  var first=String(t.driver_name||'').trim().split(/\s+/)[0]||T.yourDriverIs;
  var rel=relDay(at);
  var title=live?(inTrip?T.inTripT:here?T.hereT(first):T.onWayT(first)):((rel||resDate(at))+' · '+clock(at));
  var line=live&&!inTrip?T.pickAt(clock(at)):'';
  var pill=live
    ?'<span class="ra-rpill is-on"><i></i>'+esc(inTrip?T.inRide:here?T.arrived:T.onWay)+'</span>'
    :hasDriver?'<span class="ra-rpill is-on">'+ic('check_rounded',13)+esc(T.assigned)+'</span>'
    :'<span class="ra-rpill"><i></i>'+esc(T.finding)+'</span>';
  var fare=Number(t.fare)||0,k=tierKey(t.vehicle_type);
  var map=mapHtml(t,'','o');
  return '<section class="ra-nres ra-up'+(map?'':' is-nomap')+'"><div class="ra-nres__info">'
    +'<div class="ra-res__top"><span class="ra-res__lbl">'+esc(live?T.yourReservation:T.nextRes)+'</span>'+pill+'</div>'
    +'<h2 class="ra-nres__t">'+esc(title)+'</h2>'+(line?'<p class="ra-res__line">'+esc(line)+'</p>':'')
    +'<div class="ra-res__rail ra-dn">'+railHtml(t.pickup_address,t.dropoff_address)+'</div>'
    +'<div class="ra-nres__foot"><span class="ra-res__who"><img src="'+IMG+'tier_'+k+'.png" alt="" onerror="this.style.visibility=\'hidden\'"><span>'
    +esc(hasDriver&&t.driver_name?String(t.driver_name).trim().split(/\s+/)[0]+' · '+tierName(k):tierName(k))+'</span></span>'
    +(fare>0&&!live?'<b class="ra-nres__fare">$'+fare.toFixed(2)+'</b>':'')+'</div>'
    +'<div class="ra-nres__btns"><button type="button" class="ra-btn ra-btn--gold" data-go="receipt/'+t.id+'">'+esc(T.rcTitle)+'</button>'
    +(count>1?'<button type="button" class="ra-btn" data-go="scheduled">'+esc(T.seeAllN(count))+'</button>':'')+'</div>'
    +'</div>'+(map?'<div class="ra-nres__map">'+map+'</div>':'')+'</section>';
}
function ovCard(title,goKey,body){
  return '<section class="ra-oc ra-up"><header><h2>'+esc(title)+'</h2><button type="button" class="ra-link" data-go="'+goKey+'"><span>'+esc(T.seeAll)+'</span>'+ic('chevron_right_rounded',18)+'</button></header>'+body+'</section>';
}
function promoTitle(p){
  var amt=p.kind==='amount'&&(p.amount_cents||0)>0;
  var dollars=amt?('$'+((p.amount_cents%100)?(p.amount_cents/100).toFixed(2):String(p.amount_cents/100))):'';
  return p.kind==='free'?T.free:amt?T.amountOff(dollars):T.percentOff((p.percent||0)>0?p.percent:(p.fallback_percent||0));
}
function ovPayHtml(){
  var b;
  if(S.pmsErr&&!S.pms)b='<p class="ra-oc__msg">'+esc(T.pmLoadErr)+'</p><button type="button" class="ra-btn" data-act="reload-pms">'+esc(T.retry)+'</button>';
  else if(!S.pms)b='<span class="ra-spin ra-spin--s"></span>';
  else if(!S.pms.length)b='<p class="ra-oc__msg"><b>'+esc(T.noPm)+'</b>'+esc(T.addPmSub)+'</p><button type="button" class="ra-btn ra-btn--gold" data-act="add-pm">'+ic('add_rounded',18)+esc(T.addPm)+'</button>';
  else{
    var def=null;S.pms.forEach(function(p){if(!def&&p.is_default)def=p;});
    b=pmHtml(def||S.pms[0]);
  }
  return ovCard(T.payMethods,'wallet',b);
}
function ovPromoHtml(){
  var b;
  if(S.promosErr&&!S.promos)b='<p class="ra-oc__msg">'+esc(T.promoErr)+'</p><button type="button" class="ra-btn" data-act="reload-promos">'+esc(T.retry)+'</button>';
  else if(!S.promos)b='<span class="ra-spin ra-spin--s"></span>';
  else{
    var act=S.promos.filter(function(p){return p.status==='active';});
    b=act.length?act.slice(0,2).map(function(p){
      var reason=String(p.reason||'');
      return '<div class="ra-pline"><span class="ra-promo__ic">'+ic('local_offer_rounded',23)+'</span><span class="ra-pline__t"><b>'+esc(promoTitle(p))+'</b><small>'+esc(reason||T.promoApplies)+'</small></span>'
        +'<span class="ra-promo__chip">'+esc(T.promoReady)+'</span></div>';
    }).join(''):'<p class="ra-oc__msg">'+esc(T.promoNone)+'</p>';
  }
  return ovCard(T.promos,'promos',b);
}
function overviewDesk(){
  var u=S.me||{},first=String(u.first_name||'').trim();
  var h=dHead(first?T.hi(first):T.overview,T.ovSub);
  if(isDriver()){
    return h+'<div class="ra-sec">'+esc(T.drvSec)+'</div><div class="ra-card ra-up ra-dcard">'
      +rowHtml('','download_rounded',T.drvApp,T.drvAppSub,ROOT+'connect/app/')
      +rowHtml('','storefront_rounded',T.drvStore,'','store')
      +'<button type="button" class="ra-row" data-act="switch-rider"><span class="ra-well ra-dn">'+ic('swap_horiz_rounded',22)+'</span><span class="ra-row__t"><b>'+esc(T.drvRider)+'</b><small>'+esc(T.drvRiderSub)+'</small></span>'+ic('chevron_right_rounded',20,'ra-chev')+'</button></div>';
  }
  var past=S.trips?pastTrips():[],up=S.trips?upcomingTrips():[];
  if(!S.trips)h+=S.tripsErr?'<div class="ra-dbox ra-up">'+dStateHtml(T.loadErr,'reload-trips')+'</div>':'<div class="ra-dbox ra-up"><span class="ra-spin"></span></div>';
  else h+=up.length?nextResDesk(up[0],up.length):bookBannerHtml(T.bookRide);
  h+='<div class="ra-g2 ra-ov__2">'+ovPayHtml()+ovPromoHtml()+'</div>';
  if(S.trips){
    h+='<div class="ra-ov__h"><h2>'+esc(T.recent)+'</h2>'+(past.length?'<button type="button" class="ra-link" data-go="trips"><span>'+esc(T.seeAll)+'</span>'+ic('chevron_right_rounded',18)+'</button>':'')+'</div>'
      +(past.length?tripTableHtml(past.slice(0,4)):'<div class="ra-dbox ra-up ra-dbox--s">'+tripsEmptyHtml()+'</div>');
  }
  return h;
}

/* ── Programados / Billetera / Promociones ── */
function scheduledDesk(){
  var h=dHead(T.scheduled)+bookBannerHtml(T.hubCta);
  if(!S.trips)return h+(S.tripsErr?dStateHtml(T.loadErr,'reload-trips'):'<span class="ra-spin"></span>');
  var up=upcomingTrips();
  if(up.length)h+='<div class="ra-ov__h"><h2>'+esc(T.yourRes)+'</h2><span class="ra-ov__n">'+up.length+'</span></div><div class="ra-g2">'+up.map(resCardHtml).join('')+'</div>';
  return h;
}
function walletDesk(){
  var acts='<button type="button" class="ra-round ra-up" data-act="reload-pms" aria-label="'+esc(T.retry)+'" title="'+esc(T.retry)+'">'+ic('refresh_rounded',18)+'</button>'
    +'<button type="button" class="ra-btn ra-btn--gold" data-act="add-pm">'+ic('add_rounded',18)+esc(T.addPm)+'</button>';
  var h=dHead(T.wallet,'',null,acts);
  if(S.pmsErr&&!S.pms)return h+dStateHtml(T.pmLoadErr,'reload-pms');
  if(!S.pms)return h+'<span class="ra-spin"></span>';
  h+='<div class="ra-ov__h"><h2>'+esc(T.payMethods)+'</h2></div>';
  if(!S.pms.length)return h+'<div class="ra-pm0 ra-up ra-dnarrow"><span class="ra-pm0__well ra-dn">'+ic('credit_card_off_rounded',26)+'</span><b>'+esc(T.noPm)+'</b><span>'+esc(T.addPmSub)+'</span>'
    +'<button type="button" class="ra-pill" data-act="add-pm">'+ic('add_rounded',18)+esc(T.addPm)+'</button></div>';
  return h+'<div class="ra-g2">'+S.pms.map(pmHtml).join('')+'</div>';
}
function promosDesk(){
  var h=dHead(T.promos);
  if(S.promosErr&&!S.promos)return h+dStateHtml(T.promoErr,'reload-promos');
  if(!S.promos)return h+'<span class="ra-spin"></span>';
  var act=S.promos.filter(function(p){return p.status==='active';}),past=S.promos.filter(function(p){return p.status!=='active';});
  h+='<div class="ra-pnote ra-dnarrow">'+ic('local_offer_rounded',21)+'<span>'+esc(T.promoAuto)+'</span></div><div class="ra-ov__h"><h2>'+esc(T.promoAvail)+'</h2></div>';
  h+=act.length?'<div class="ra-g2">'+act.map(promoHtml).join('')+'</div>':'<div class="ra-dbox ra-up ra-dbox--s"><div class="ra-pnone">'+esc(T.promoNone)+'</div></div>';
  if(past.length)h+='<div class="ra-ov__h"><h2 class="is-dim">'+esc(T.promoPast)+'</h2></div><div class="ra-g2">'+past.map(promoHtml).join('')+'</div>';
  return h;
}

/* ── Configuración y sus páginas ── */
function settingsDesk(){
  return dHead(T.settings)+'<div class="ra-g3">'+setHtml('edit','person_outline_rounded',T.editProfile)+setHtml('privacy','lock_outline_rounded',T.privacy)+setHtml('about','info_outline_rounded',T.about)+'</div>';
}
function editDesk(){
  var u=S.me||{},name=fullName(u);
  return dHead(T.editProfile,'',T.settings,'<button type="button" class="ra-save" data-act="save" hidden>'+esc(T.save)+'</button>')
    +'<div class="ra-eform ra-up"><div class="ra-eform__av"><button type="button" class="ra-eav" data-act="photo" aria-label="'+esc(T.changePhoto)+'"><span class="ra-eav__ring"></span><span class="ra-eav__face" data-k="eface">'+faceHtml(pendingPhoto||photoOf(u),name)+'</span><span class="ra-eav__cam">'+ic('camera_alt_rounded',16)+'</span></button>'
    +'<input type="file" accept="image/*" data-k="file" hidden><button type="button" class="ra-link" data-act="photo"><span>'+esc(T.changePhoto)+'</span></button></div>'
    +'<div class="ra-eform__f">'
    +fieldHtml('raFn',T.firstName,'person_outline_rounded',u.first_name,'text',true,'given-name')
    +fieldHtml('raLn',T.lastName,'person_outline_rounded',u.last_name,'text',true,'family-name')
    +'<p class="ra-flock">'+esc(T.nameLock)+'</p>'
    +fieldHtml('raEm',T.email,'email_outlined',u.email,'email',false,'email')
    +fieldHtml('raPh',T.phone,'phone_outlined',fmtPhone(u.phone),'tel',false,'tel')
    +'<p class="ra-fmsg" data-k="fmsg"></p>'
    +'<a class="ra-fpw ra-up" href="auth"><span class="ra-well ra-dn">'+ic('lock_outline_rounded',19)+'</span><b>'+esc(T.forgotPw)+'</b>'+ic('chevron_right_rounded',22,'ra-chev')+'</a>'
    +'</div></div>';
}
function privacyDesk(){
  return dHead(T.privacy,'',T.settings)
    +'<div class="ra-ov__h"><h2>'+esc(T.secLogin)+'</h2></div><div class="ra-g2">'+act2Html('lock_outline_rounded',T.password,T.pwSub,'auth')+'</div>'
    +'<div class="ra-ov__h"><h2>'+esc(T.loginAct)+'</h2></div><p class="ra-note ra-note--d">'+esc(T.loginNote)+'</p><div class="ra-g2" data-k="logins">'+loginsHtml()+'</div>'
    +'<div class="ra-ov__h"><h2>'+esc(T.account)+'</h2></div><div class="ra-g2">'+act2Html('delete_forever_rounded',T.delAcc,T.delAccSub,'delete-account',true)+'</div>';
}
function aboutDesk(){
  function row(icon,label,href){return '<a class="ra-arow ra-up" href="'+href+'"><span class="ra-well ra-dn">'+ic(icon,20)+'</span><b>'+esc(label)+'</b>'+ic('chevron_right_rounded',20,'ra-chev')+'</a>';}
  return dHead(T.about,'',T.settings)
    +'<div class="ra-about ra-about--d"><img src="'+ROOT+'assets/media/logo-icon.png" alt=""><div><b>Cruise in Ride</b><p class="ra-copy">'+esc(T.copyright)+'</p></div></div>'
    +'<div class="ra-g2">'+row('description_outlined',T.terms,'terms')+row('privacy_tip_outlined',T.privPolicy,'privacy')+'</div>';
}

/* ── Recibo en dos columnas y Waybill ── */
function receiptDesk(id){
  var P=receiptParts(id,true);
  if(P.st==='load')return dHead(T.rcTitle,'',T.back)+'<span class="ra-spin"></span>';
  if(P.st==='err')return dHead(T.rcTitle,'',T.back)+'<button type="button" class="ra-rmsg" data-act="reload-doc">'+esc(T.rcErr)+'</button>';
  return dHead(P.date,P.sub,T.back)
    +'<div class="ra-rgrid"><div class="ra-rgrid__l">'+P.route+P.driver+'</div><div class="ra-rgrid__r">'+P.total+P.facts+P.opts+P.foot+'</div></div>';
}
function waybillDesk(id){
  return dHead('Waybill','',T.rcTitle)+'<div class="ra-wbd">'+waybillBody(id)+'</div>';
}
function deskHtml(r){
  switch(r.v){
    case 'home':return overviewDesk();
    case 'trips':return tripsDesk();
    case 'scheduled':return scheduledDesk();
    case 'wallet':return walletDesk();
    case 'promos':return promosDesk();
    case 'settings':return settingsDesk();
    case 'edit':return editDesk();
    case 'privacy':return privacyDesk();
    case 'about':return aboutDesk();
    case 'receipt':return receiptDesk(r.id);
    case 'waybill':return waybillDesk(r.id);
  }
  return '';
}

/* ═══════════════ pintar ═══════════════ */
var cur={v:null};
function viewHtml(r){
  switch(r.v){
    case 'trips':return tripsHtml();
    case 'scheduled':return scheduledHtml();
    case 'wallet':return walletHtml();
    case 'promos':return promosHtml();
    case 'settings':return settingsHtml();
    case 'edit':return editHtml();
    case 'privacy':return privacyHtml();
    case 'about':return aboutHtml();
    case 'receipt':return receiptHtml(r.id);
    case 'waybill':return waybillHtml(r.id);
  }
  return '';
}
function paintView(anim){
  var el=$('.ra-col--view');if(!el)return;
  var r=cur,desk=wide();
  if(r.v==='home'&&!desk){
    /* teléfono: la cuenta va en su propia columna; esta queda con la vista de la página */
    r={v:DEF==='home'?'trips':DEF};
  }
  /* no se borra lo que la persona está escribiendo */
  if(!anim&&r.v==='edit'&&$('#raEm'))return;
  el.innerHTML='<div class="ra-view"'+(anim?'':' style="animation:none"')+'>'+(desk?deskHtml(r):viewHtml(r))+'</div>';
  if(r.v==='waybill')wbClock();
  if(r.v==='edit')editChanged();
  if(r.v==='receipt'&&r.id)hydrateMaps(el,tripById(r.id));
  if(desk&&r.v==='home'&&S.trips){var up=upcomingTrips();if(up.length)hydrateMaps(el,up[0]);}
}
/* la vista que de verdad está en pantalla (el Resumen del escritorio usa viajes, tarjetas y promos) */
function effView(){return cur.v==='home'?(wide()?'overview':(DEF==='home'?'trips':DEF)):cur.v;}
function repaint(views){var v=effView();if(v==='overview'||views.indexOf(v)>=0)paintView(false);}
function ensure(r){
  if(r.v==='home'&&!wide())return;          /* en el teléfono la cuenta no pide nada más */
  if(r.v==='home'){
    if(isDriver())return;
    if(!S.trips)loadTrips();if(!S.pms)loadPms();if(!S.promos)loadPromos();
    return;
  }
  var v=r.v;
  if((v==='trips'||v==='scheduled')&&!S.trips)loadTrips();
  if(v==='wallet'&&!S.pms)loadPms();
  if(v==='promos'&&!S.promos)loadPromos();
  if(v==='privacy')loadLogins();
  if((v==='receipt'||v==='waybill')&&r.id&&!docs[v+'/'+r.id])loadDoc(v,r.id);
}
function render(){
  var r=parseHash();
  if((r.v==='receipt'||r.v==='waybill')&&!r.id)r={v:'trips'};
  var key=routeKey(r);
  /* la pila sigue al navegador: atrás saca, cualquier otra cosa mete */
  if(stack.length>1&&stack[stack.length-2]===key)stack.pop();
  else if(stack[stack.length-1]!==key)stack.push(key);
  cur=r;
  var shell=$('.ra-shell');
  if(shell)shell.setAttribute('data-on',r.v==='home'?'home':'view');
  document.body.classList.toggle('ra-rcbg',!wide()&&(r.v==='receipt'||r.v==='waybill'));
  ensure(r);
  if(wide())paintSide();
  paintView(true);
  window.scrollTo(0,0);
  if(r.add){try{history.replaceState(null,'',location.pathname+'#wallet');}catch(_){}stack[stack.length-1]='wallet';openAdd();}
}

/* ─────────────── cerrar sesión: el diálogo de la app ─────────────── */
function wipeSession(){
  try{[localStorage,sessionStorage].forEach(function(st){
    var ks=[];for(var i=0;i<st.length;i++){var k=st.key(i);if(k&&/^(vr_|ca_|cp_)/.test(k))ks.push(k);}
    ks.forEach(function(k){st.removeItem(k);});
  });}catch(_){}
}
function askSignOut(){
  var d=document.createElement('div');d.className='ra-dlg';
  d.innerHTML='<div class="ra-dlg__box" role="dialog" aria-modal="true"><div class="ra-dlg__ic">'+ic('logout_rounded',26)+'</div><h3>'+esc(T.signOutTitle)+'</h3><p>'+esc(T.signOutQ)+'</p>'
    +'<div class="ra-dlg__btns"><button type="button" class="ra-dlg__no">'+esc(T.cancel)+'</button><button type="button" class="ra-dlg__yes">'+esc(T.signOutBtn)+'</button></div></div>';
  document.body.appendChild(d);
  requestAnimationFrame(function(){d.classList.add('is-open');});
  function close(){d.classList.remove('is-open');setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},220);document.removeEventListener('keydown',onKey);}
  function onKey(e){if(e.key==='Escape')close();}
  document.addEventListener('keydown',onKey);
  d.addEventListener('click',function(e){if(e.target===d)close();});
  d.querySelector('.ra-dlg__no').addEventListener('click',close);
  d.querySelector('.ra-dlg__yes').addEventListener('click',function(){
    wipeSession();
    /* al cerrar sesión se sale a la portada */
    location.replace('./');
  });
}
function switchRider(){
  var u=S.me||{},ident=u.email||u.phone||'';
  function done(){
    try{sessionStorage.setItem('ca_switch_identifier',ident);localStorage.removeItem('vr_at');localStorage.removeItem('vr_au');localStorage.removeItem('vr_photo_local');}catch(_){}
    location.replace('auth?role=rider&register=rider');
  }
  api('/auth/web/logout',{method:'POST'}).catch(function(){}).then(done);
}

/* ─────────────── eventos ─────────────── */
root.addEventListener('click',function(ev){
  var t=ev.target;if(!t||!t.closest)return;
  var g=t.closest('[data-go]');
  if(g&&root.contains(g)){ev.preventDefault();go(g.getAttribute('data-go'));return;}
  var a=t.closest('[data-act]');
  if(!a||!root.contains(a))return;
  var act=a.getAttribute('data-act');
  if(act==='back'){
    /* la flecha de la cuenta sale a la portada; las demás vuelven una pantalla */
    if(a.closest('.ra-col--home')){location.href='./';return;}
    goBack();
  }
  else if(act==='signout')askSignOut();
  else if(act==='switch-rider')switchRider();
  else if(act==='reload-trips'){S.tripsErr=false;paintView(false);loadTrips();}
  else if(act==='reload-pms'){S.pms=null;S.pmsErr=false;paintView(false);loadPms();}
  else if(act==='reload-promos'){S.promos=null;S.promosErr=false;paintView(false);loadPromos();}
  else if(act==='reload-doc'){paintLoadingDoc();}
  else if(act==='add-pm')openAdd();
  else if(act==='photo'){var f=$('[data-k="file"]');if(f)f.click();}
  else if(act==='save')saveEdit();
});
function paintLoadingDoc(){
  if(cur.v!=='receipt'&&cur.v!=='waybill')return;
  docs[cur.v+'/'+cur.id]=null;paintView(false);loadDoc(cur.v,cur.id);
}
root.addEventListener('input',function(ev){
  var t=ev.target;
  if(t&&t.id==='raPh')t.value=fmtPhone(t.value);
  if(t&&(t.id==='raPh'||t.id==='raEm'))editChanged();
});
root.addEventListener('change',function(ev){
  var t=ev.target;
  if(!t||t.getAttribute('data-k')!=='file')return;
  var file=t.files&&t.files[0];if(!file)return;
  t.value='';
  shrinkPhoto(file,function(durl){
    if(!durl){alert(T.imgErr);return;}
    /* como en la app: se ve al instante y sube con Guardar */
    pendingPhoto=durl;
    var f=$('[data-k="eface"]');if(f)f.innerHTML='<img src="'+esc(durl)+'" alt="">';
    var msg=$('[data-k="fmsg"]');if(msg){msg.textContent='';msg.classList.remove('is-ok');}
    editChanged();
  });
});
window.addEventListener('hashchange',render);
/* la foto cambiada en otra pestaña */
window.addEventListener('storage',function(e){if(e.key==='vr_photo_local'||e.key==='vr_au'){S.me=cachedUser()||S.me;paintHome();}});
var mq=window.matchMedia?window.matchMedia('(min-width:1100px)'):null;
if(mq){var onMq=function(){buildShell();paintHome();render();};if(mq.addEventListener)mq.addEventListener('change',onMq);else if(mq.addListener)mq.addListener(onMq);}

/* ─────────────── arranque ─────────────── */
/* teléfono: la cuenta y la vista, una a la vez · escritorio: barra lateral + página */
function buildShell(){
  root.innerHTML=wide()
    ?'<div class="ra-desk"><aside class="ra-side"></aside><section class="ra-pane ra-col--view"></section></div>'
    :'<div class="ra-shell" data-on="view"><section class="ra-col ra-col--home"></section><section class="ra-col ra-col--view"></section></div>';
}
buildShell();
paintHome();
render();
stripeReturn();
loadMe().then(function(d){if(d&&String(d.role||'').toLowerCase()!=='driver')loadVerified();});
/* al día sin recargar: al volver a la pestaña y cada 30 s mientras se ve */
var lastRefresh=Date.now();
function refresh(){
  if(document.hidden||!tok()||Date.now()-lastRefresh<5000)return;
  lastRefresh=Date.now();
  loadMe();
  var v=effView();
  if(S.trips||v==='trips'||v==='scheduled'||v==='overview')loadTrips();
}
document.addEventListener('visibilitychange',refresh);
window.addEventListener('focus',refresh);
setInterval(refresh,30000);
})();

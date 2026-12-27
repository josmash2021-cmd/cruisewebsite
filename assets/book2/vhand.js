/* Cruise · verificación en el teléfono desde el QR de la computadora
   (dueño 2026-12-27). Esta página se abre al escanear el código: toma las
   fotos con la cámara del teléfono y cada una aparece en la computadora.
   El código llega en el #fragmento (es-XXXX): ningún servidor lo ve en la
   dirección, y aquí solo sirve para AGREGAR fotos a esa verificación.
   Íconos y la persona dibujada: copia de flow.js (IC, VFART.face). */
(function(){
'use strict';
var API='https://cruiseapp2-production.up.railway.app';
var STR=window.B2_STRINGS||{es:{},en:{}};
var RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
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
IC.sun=sv('<circle cx="12" cy="12" r="3.8"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5"/>',20);
IC.nohat=sv('<path d="M3.5 16h17M6.5 16c0-5 2.5-8.5 5.5-8.5s5.5 3.5 5.5 8.5"/><path d="M4 21L20 3.5"/>',20);
IC.facef=sv('<path d="M8 3.8H6A2.2 2.2 0 0 0 3.8 6v2M16 3.8h2A2.2 2.2 0 0 1 20.2 6v2M20.2 16v2a2.2 2.2 0 0 1-2.2 2.2h-2M8 20.2H6A2.2 2.2 0 0 1 3.8 18v-2"/><path d="M9.6 9.8v.6M14.4 9.8v.6M9.4 14.6c.7.9 1.6 1.4 2.6 1.4s1.9-.5 2.6-1.4"/>',20);
var FACE='<svg class="b2v-person" viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="b2vhalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3B5191"/><stop offset=".75" stop-color="#2C3D72"/><stop offset="1" stop-color="#2C3D72" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="86" r="74" fill="url(#b2vhalo)"/><path d="M81 130h38v30H81z" fill="#F9C29C"/><path d="M81 136c12 10 26 10 38 0v-6H81z" fill="#F2A47C"/><path d="M22 200c5-29 30-46 59-48 5 7 12 10 19 10s14-3 19-10c29 2 54 19 59 48z" fill="#A9A6EE"/><ellipse cx="56" cy="98" rx="8" ry="11.5" fill="#F9C29C"/><ellipse cx="58" cy="99" rx="4" ry="6.5" fill="#F2A47C"/><ellipse cx="144" cy="98" rx="8" ry="11.5" fill="#F9C29C"/><ellipse cx="142" cy="99" rx="4" ry="6.5" fill="#F2A47C"/><path d="M100 44c25 0 42 17 42 46 0 26-15 50-42 50S58 116 58 90c0-29 17-46 42-46z" fill="#F9C29C"/><path d="M59 90c-6-22-4-42 8-53 9-9 22-13 36-13 15 0 28 4 38 12 4 3 9 6 13 8-3 2-7 3-11 2 4 11 4 28-2 44-2-9-3-17-7-23-14-1-29-6-40-13-8 3-15 5-21 3-9 7-13 19-14 33z" fill="#17305A"/><path d="M72 79c5-5 13-6 19-3M109 76c6-3 14-2 19 3" fill="none" stroke="#17305A" stroke-width="3.8" stroke-linecap="round"/><g class="b2v-eyes"><circle cx="82" cy="92" r="4.8" fill="#17305A"/><circle cx="118" cy="92" r="4.8" fill="#17305A"/><circle cx="83.6" cy="90.4" r="1.3" fill="#fff" opacity=".85"/><circle cx="119.6" cy="90.4" r="1.3" fill="#fff" opacity=".85"/></g><path d="M95.5 106.5c2.5-2.4 6.5-2.4 9 0-1.2 3.4-7.8 3.4-9 0z" fill="#EE9A70"/><path d="M89 117c6 5 16 5 22 0" fill="none" stroke="#17305A" stroke-width="3.4" stroke-linecap="round"/></svg>';
var LANG='es',TOKEN='';
(function(){
  var h=(location.hash||'').replace(/^#/,''),m=/^(es|en)-([A-Za-z0-9_-]{16,64})$/.exec(h);
  if(m){LANG=m[1];TOKEN=m[2];try{sessionStorage.setItem('vp_t',h);}catch(_){}}
  else{try{var s=sessionStorage.getItem('vp_t')||'',k=/^(es|en)-([A-Za-z0-9_-]{16,64})$/.exec(s);if(k){LANG=k[1];TOKEN=k[2];}}catch(_){}}
  if(!m&&!TOKEN)LANG=String(navigator.language||'es').slice(0,2)==='en'?'en':'es';
  /* el código no se queda a la vista en la barra de direcciones */
  try{history.replaceState(null,'',location.pathname);}catch(_){}
  document.documentElement.lang=LANG;
})();
function t(k,v){var s=(STR[LANG]||{})[k];if(s==null)s=(STR.es||{})[k];if(s==null)return k;if(v)s=s.replace(/\{(\w+)\}/g,function(a,b){return v[b]!=null?String(v[b]):a;});return s;}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function $(s,r){return (r||document).querySelector(s);}
function post(path,body){
  return fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){
    return r.text().then(function(x){var d=null;try{d=x?JSON.parse(x):null;}catch(_){}
      if(!r.ok){var e=new Error((d&&d.detail)||('HTTP '+r.status));e.status=r.status;throw e;}return d;});
  });
}
var P={first:'',doc:'license',have:{},shots:{},i:0,poll:0};
function seq(doc){return doc==='license'?['license_front','license_back','selfie_photo']:['id_photo','selfie_photo'];}
function img(){var s=document.querySelector('script[src*="book2/vhand.js"]');return (s?s.src.replace(/vhand\.js.*$/,''):'../assets/book2/')+'verify/';}
var panel=null;
function mount(name,html,foot){
  var view=document.createElement('div');view.className='b2-view';
  view.innerHTML='<div class="b2-scroll b2v b2v--'+name+'">'+html+'</div>'+(foot?'<div class="b2-foot b2v-foot">'+foot+'</div>':'');
  [].forEach.call(panel.querySelectorAll('.b2-view:not(.is-leaving)'),function(old){
    if(RM){old.remove();return;}
    old.classList.add('is-leaving');var gone=false,rm=function(){if(!gone){gone=true;old.remove();}};
    old.addEventListener('animationend',rm,{once:true});setTimeout(rm,320);
  });
  if(!RM){view.classList.add('is-entering');view.addEventListener('animationend',function(){view.classList.remove('is-entering');},{once:true});}
  panel.appendChild(view);
  var b=$('[data-back]',view);
  return view;
}
function head(title,back){
  return '<div class="b2-head2">'+(back?'<button type="button" class="b2-bk" data-back aria-label="'+esc(t('back'))+'">'+back+'</button>':'<span class="b2-bk-sp"></span>')+'<b>'+esc(title)+'</b><span class="b2-bk-sp"></span></div>';
}
function ban(){return '<div class="b2vp-ban"><span class="b2vh-dot"></span><span><b>'+esc(t('vpConnected'))+'</b> '+esc(t('vpConnectedSub'))+'</span></div>';}
function dots(){var h='<div class="b2v-dots">',s=seq(P.doc);for(var k=0;k<s.length;k++)h+='<i'+(k<=P.i?' class="on"':'')+'></i>';return h+'</div>';}
function pick(face){
  return '<label class="b2-btn b2v-pick">'+IC.cam+'<span>'+esc(t(face?'vfTakeSelfie':'vfTakePhoto'))+'</span><input type="file" accept="image/*" capture="'+(face?'user':'environment')+'" data-pick></label>'+
    '<label class="b2v-ghost b2v-pick">'+IC.up+'<span>'+esc(t('vfUploadFile'))+'</span><input type="file" accept="image/*" data-pick></label>';
}
function segHtml(){
  var o=[['license','vfLicenseShort'],['id_card','vfStateId'],['passport','vfPassport']],k=0,h='';
  o.forEach(function(x,n){var on=P.doc===x[0];if(on)k=n;h+='<button type="button" role="radio" aria-checked="'+on+'" data-doc="'+x[0]+'"'+(on?' class="on"':'')+'>'+esc(t(x[1]))+'</button>';});
  return '<div class="b2v-rseg"><div class="b2v-seg" role="radiogroup" style="--i:'+k+'">'+h+'</div></div>';
}
/* una foto del teléfono pesa varios MB: se reduce a 1600 px antes de enviarla */
function read(file){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){try{var w=im.naturalWidth,h=im.naturalHeight,k=Math.min(1,1600/Math.max(w,h)),c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      var d=c.toDataURL('image/jpeg',.86);URL.revokeObjectURL(url);res({url:d,b64:d.slice(d.indexOf(',')+1)});}catch(e){URL.revokeObjectURL(url);rej(e);}};
    im.onerror=function(){URL.revokeObjectURL(url);rej(new Error('image'));};im.src=url;
  });
}
function wirePick(v,field){
  [].forEach.call(v.querySelectorAll('[data-pick]'),function(inp){inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0];if(!f)return;
    read(f).then(function(p){preview(field,p);}).catch(function(){inp.value='';note(v,t('vfErrRead'));});
  });});
}
function note(v,txt){var n=$('.b2vp-note',v);if(!n){n=document.createElement('p');n.className='b2vp-note';var sc=$('.b2-scroll',v);sc.insertBefore(n,sc.children[1]||null);}n.textContent=txt;n.classList.remove('is-in');void n.offsetWidth;n.classList.add('is-in');}
function step(msg){
  var s=seq(P.doc),field=s[P.i];
  if(!field){done();return;}
  if(field==='selfie_photo')selfie(msg);else rules(field,msg);
}
function rules(field,msg){
  var kind=P.doc==='license'?'License':P.doc==='passport'?'Passport':'GovId';
  var title=P.doc==='license'?t(field==='license_back'?'vfLicenseBack':'vfLicenseFront'):t(P.doc==='passport'?'vfPassport':'vfGovId');
  var pic=P.doc==='license'?'<img class="b2v-photo" src="'+esc(img()+(field==='license_back'?'license_back':'license_fl')+'.jpg?v=20261222a')+'" alt="">':'<div class="b2vp-docart">'+IC.idc+'</div>';
  var body=ban()+head(title,P.i>0?IC.back:'')+pic+(P.i===0?segHtml():'')+
    '<h2 class="b2v-rh">'+esc(t('vfRules'+kind))+'</h2><ul class="b2v-rules"><li>'+esc(t('vfRule'+kind+'Valid'))+'</li><li>'+esc(t('vfRule'+kind+'Physical'))+'</li><li>'+esc(t('vfRule'+kind+'Corners'))+'</li></ul>'+dots();
  var v=mount('shot',body,pick(false));
  if(msg)note(v,msg);
  var bk=$('[data-back]',v);if(bk)bk.addEventListener('click',function(){P.i=Math.max(0,P.i-1);step();});
  [].forEach.call(v.querySelectorAll('[data-doc]'),function(b){b.addEventListener('click',function(){
    var d=b.getAttribute('data-doc');if(d===P.doc)return;P.doc=d;P.i=0;rules(seq(d)[0]);
  });});
  wirePick(v,field);
}
function selfie(msg){
  var body=ban()+head(t('vfSelfieHead'),IC.back)+
    '<div class="b2v-frame b2v-frame--face"><span class="b2v-fbox" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="b2v-fscan"></b></span>'+FACE+'<p class="b2v-fh">'+esc(t('vfHintFace'))+'</p></div>'+
    '<ul class="b2v-tips"><li>'+IC.sun+'<span>'+esc(t('vfTipLight'))+'</span></li><li>'+IC.nohat+'<span>'+esc(t('vfTipNoHat'))+'</span></li><li>'+IC.facef+'<span>'+esc(t('vfTipStraight'))+'</span></li></ul>'+dots();
  var v=mount('shot',body,pick(true));
  if(msg)note(v,msg);
  $('[data-back]',v).addEventListener('click',function(){P.i=Math.max(0,P.i-1);step();});
  wirePick(v,'selfie_photo');
}
function preview(field,p){
  var s=seq(P.doc);
  var body=head('',IC.x)+'<div class="b2v-pv'+(field==='selfie_photo'?' b2v-pv--face':'')+'"><img src="'+p.url+'" alt=""></div>';
  var foot='<button type="button" class="b2-btn" data-a="use"><span>'+esc(t('vfUsePhoto'))+'</span></button>'+
    '<button type="button" class="b2v-ghost" data-a="redo">'+esc(t('vfRetakeApp'))+'</button>'+
    '<span class="b2v-pvn">'+esc(t('vfPhotoOf').replace('{a}',P.i+1).replace('{b}',s.length))+'</span>';
  var v=mount('preview',body,foot);
  $('[data-back]',v).addEventListener('click',function(){step();});
  $('[data-a="redo"]',v).addEventListener('click',function(){step();});
  var use=$('[data-a="use"]',v);
  use.addEventListener('click',function(){
    if(use.disabled)return;use.disabled=true;use.classList.add('is-busy');use.innerHTML='<i class="b2vh-spin"></i><span>'+esc(t('vpSending'))+'</span>';
    post('/auth/web/verification/handoff/upload',{token:TOKEN,field:field,doc:P.doc,image:p.b64}).then(function(st){
      P.have[field]=true;P.shots[field]=p.url;
      if(st&&st.doc)P.doc=st.doc;
      P.i=nextIndex();step();
    }).catch(function(e){
      if(e&&e.status===410){expired();return;}
      use.disabled=false;use.classList.remove('is-busy');use.innerHTML='<span>'+esc(t('vfUsePhoto'))+'</span>';note(v,t('vpSendErr'));
    });
  });
}
function nextIndex(){var s=seq(P.doc);for(var k=0;k<s.length;k++)if(!P.have[s[k]])return k;return s.length;}
function done(){
  clearTimeout(P.poll);
  var s=seq(P.doc);
  var th='<div class="b2vp-mini">'+s.map(function(f){return '<div class="'+(f==='selfie_photo'?'is-face':'')+'">'+(P.shots[f]?'<img src="'+P.shots[f]+'" alt="">':'')+'<i>'+IC.check+'</i></div>';}).join('')+'</div>';
  var body='<div class="b2vp-done"><div class="b2vp-ok">'+IC.check+'</div><h2>'+esc(t('vpDoneTitle'))+'</h2><p>'+esc(t('vpDoneSub'))+'</p><p>'+esc(t('vpDoneBack'))+'</p>'+th+'<small>'+esc(t('vpDoneClose'))+'</small></div>';
  mount('done',body,'');
  /* si la computadora pide una foto otra vez, este teléfono la pide aquí */
  (function tick(){P.poll=setTimeout(function(){
    post('/auth/web/verification/handoff/open',{token:TOKEN}).then(function(st){
      var need=st.needed&&st.needed.length?st.needed:seq(P.doc),got=st.fields||[];
      if(st.doc)P.doc=st.doc;
      var miss=need.filter(function(f){return got.indexOf(f)<0;});
      if(miss.length){miss.forEach(function(f){delete P.have[f];});P.i=nextIndex();step(t('vpRetakeAsked'));return;}
      tick();
    }).catch(function(e){if(e&&e.status===410)return;tick();});
  },3000);})();
}
function expired(){
  clearTimeout(P.poll);
  mount('expired','<div class="b2vp-done is-err"><div class="b2vp-ok">'+IC.x+'</div><h2>'+esc(t('vpExpTitle'))+'</h2><p>'+esc(t('vpExpSub'))+'</p></div>','');
}
function start(){
  panel=$('#b2-panel');
  mount('busy','<div class="b2v-state b2v-state--busy"><span class="b2v-spin" aria-hidden="true"></span></div>','');
  if(!TOKEN){expired();return;}
  post('/auth/web/verification/handoff/open',{token:TOKEN}).then(function(st){
    P.first=st.first_name||'';if(st.doc)P.doc=st.doc;
    (st.fields||[]).forEach(function(f){P.have[f]=true;});
    P.i=nextIndex();
    if(P.i>=seq(P.doc).length){done();return;}
    step(P.first?t('vpHello',{name:P.first}):'');
  }).catch(function(e){expired();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

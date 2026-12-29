/* Phone Inicio: the Cruise dispatch panel's own phone home (full map, greeting,
   numbers strip, a sheet that only opens or closes, five tabs) for an agency. */
(()=>{
const mq=matchMedia('(max-width:760px)'),ph=()=>mq.matches&&S.role!=='owner'&&!$('#app').classList.contains('hide');
const D={sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',car:'M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11M4 11h16v6H4zM7 17v2M17 17v2',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',chat:'M4 5h16v11H9l-5 4z',dots:'M6 12h.01M12 12h.01M18 12h.01',
 search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',x:'M6 6l12 12M18 6L6 18',bell:'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',plus:'M12 5v14M5 12h14',map:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',bill:'M5 3h14v18H5zM8.5 8h7M8.5 12h7M8.5 16h4',out:'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'};
const ic=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k==='dots'?3:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${D[k]}"/></svg>`;
const LV=['search','assigned','enroute','arrived','intrip'],live=()=>S.trips.filter(t=>LV.includes(t.status)),resv=()=>S.trips.filter(t=>t.status==='sched').sort((a,b)=>/^Hoy/.test(b.when)-/^Hoy/.test(a.when));
const short=s=>s.split(' — ')[0].replace(' · Terminal D (North)',' · Terminal D');
const mins=t=>t.status==='enroute'||t.status==='intrip'?minsLeft(t):null;
const badge=t=>({search:'Buscando',assigned:'Asignado',enroute:`A recoger · ${mins(t)} min`,arrived:'Esperando',intrip:`En viaje · ${mins(t)} min`})[t.status];
const cls=t=>t.status==='intrip'?'ot':t.status==='search'?'se':'';
const pct=t=>t.status==='arrived'?100:Math.max(4,Math.round((t.prog||0)*100));
const hello=()=>{const h=new Date().getHours();return h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches'};
let open=false,focus=null,find=false,q='',moved=false;

function attention(){return S.trips.filter(t=>t.status==='search').map(t=>({red:1,i:'search',b:`Viaje #${t.id} busca conductor`,s:`${t.pax} · ${short(t.from)}`,id:t.id}))
 .concat(S.trips.filter(t=>t.status==='sched'&&t.flight&&t.flight.status==='late').map(t=>({i:'bell',b:`Vuelo retrasado ${t.flight.delay} min · #${t.id}`,s:`${t.pax} · recogida ${t.when.split(' · ')[1]||t.when}`,id:t.id})));}
const attRow=a=>`<button class="at ${a.red?'red':''}" data-o="${a.id}"><i>${ic(a.i)}</i><div><b>${a.b}</b><small>${a.s}</small></div></button>`;
const resRow=t=>`<button class="at" data-o="${t.id}"><i>${ic('cal')}</i><div><b>${t.pax} · #${t.id}</b><small>${short(t.from)} → ${short(t.to)}</small></div><time>${t.when.replace(' · ',' ')}</time></button>`;
const card=t=>`<button class="lc" data-f="${t.id}"><div><b>${t.drv?t.drv.n:'Sin conductor todavía'}</b><span class="bd ${cls(t)}" data-bd="${t.id}">${badge(t)}</span></div><small>${short(t.from)} → ${short(t.to)} · ${t.pax}</small><div class="pg ${cls(t)}"><i data-pg="${t.id}" style="width:${pct(t)}%"></i></div></button>`;
function detail(t){const m=mins(t);return `<div class="pd"><div class="t"><span class="bd ${cls(t)}" data-bd="${t.id}">${badge(t)}</span>Viaje #${t.id}<button data-x aria-label="Ver todo">✕</button></div>
 <div class="p"><div class="av">${t.drv?t.drv.n.split(' ').map(w=>w[0]).join(''):'—'}</div><div><b>${t.drv?t.drv.n:'Buscando conductor'}</b><small>${t.drv?t.drv.car+' · '+t.drv.plate:t.tier}</small></div></div>
 ${m?`<div class="l">${t.status==='enroute'?'Llega a la recogida en':'Llega en'}</div><div class="v"><span data-mn="${t.id}">${m}</span> min</div>`:''}<div class="pg ${cls(t)}"><i data-pg="${t.id}" style="width:${pct(t)}%"></i></div>
 <div class="r"><i></i><span><b>Recogida</b> · ${short(t.from)}</span></div><div class="r"><i class="d"></i><span><b>Destino</b> · ${short(t.to)}</span></div>
 <div class="a"><button class="g" data-o="${t.id}">Ver viaje</button>${t.drv?`<button data-w="${t.id}">Escribir</button>`:''}<button data-s="${t.id}">Enlace</button></div></div>`;}
function sheet(){const L=live(),R=resv(),A=attention(),ft=focus&&L.find(t=>t.id===focus);
 if(ft)return detail(ft);
 const H=(t,n,b)=>`<div class="sh1"><h2>${t}</h2>${n==null?'':`<em>${n}</em>`}${b||''}</div>`,nw='<button class="go" data-n>+ Nuevo viaje</button>';
 let h=H('En vivo',L.length,nw);h+=L.length?`<div class="lcs">${(L.length>14?[...L].sort((a,b)=>HW[a.status]-HW[b.status]||minsLeft(a)-minsLeft(b)).slice(0,12):L).map(card).join('')}${L.length>14?`<button class="lc all" data-k="trips">Ver los ${L.length} viajes →</button>`:''}</div>`:'<div class="ats" style="padding-top:0"><div class="at"><i>'+ic('car')+'</i><div><b>No hay viajes en curso</b><small>Aparecen aquí con su avance.</small></div></div></div>';
 if(!open){const one=A[0]?attRow(A[0]):R[0]?resRow(R[0]):'';return h+(one?`<div class="ats">${one}</div>`:'');}
 if(A.length)h+=`<div style="height:10px"></div>${H('Necesita atención',A.length)}<div class="ats" style="padding-top:0">${A.map(attRow).join('')}</div>`;
 h+=`<div style="height:10px"></div>${H('Próximas reservas',R.length,'<button data-r>Ver todas →</button>')}<div class="ats" style="padding-top:0">${R.slice(0,4).map(resRow).join('')||'<small class="muted">Sin reservas próximas.</small>'}</div>`;
 const dn=S.trips.filter(t=>t.status==='done');return h+`<div class="hoy"><h3>Este mes</h3><b>${fmt(dn.reduce((a,t)=>a+t.price,0)+S.base)}</b><small>Cuenta de la agencia · ${dn.length} ${dn.length===1?'viaje terminado':'viajes terminados'} hoy</small></div>`;}
const hits=()=>{const s=q.trim().toLowerCase();if(!s)return'';const r=S.trips.filter(t=>`#${t.id} ${t.pax} ${t.from} ${t.to} ${t.drv?t.drv.n:''}`.toLowerCase().includes(s)).slice(0,5);return r.map(t=>`<button data-o="${t.id}">${t.pax} · #${t.id}<small>${short(t.from)} → ${short(t.to)}</small></button>`).join('')||'<p>Nada con ese nombre o número.</p>'};

function home(){const L=live(),R=resv(),A=attention(),ft=focus&&L.find(t=>t.id===focus),se=L.filter(t=>t.status==='search').length,td=S.trips.filter(t=>t.when.startsWith('Hoy')),dn=S.trips.filter(t=>t.status==='done');if(focus&&!ft)focus=null;
 const keep=document.querySelector('.pk'),sx=keep?keep.scrollLeft:0,kc=document.querySelector('.lcs'),cx=kc?kc.scrollLeft:0,om=document.querySelector('.ph svg.many');
 const K=[['lead','En curso',L.length,L.length?`${L.filter(t=>t.status==='intrip').length} con pasajero`:'Ninguno ahora','trips']].concat(se?[['red','Buscando',se,'Sin conductor todavía','trips']]:[],[['','Reservas',R.length,'Próximas 24 h','resv'],['','Hoy',td.length,`${dn.length} ${dn.length===1?'terminado':'terminados'}`,'done'],['','Este mes',fmt(dn.reduce((a,t)=>a+t.price,0)+S.base),'Cuenta de la agencia','bill']]);
 $('#main').innerHTML=`<div class="ph"><div class="map">${mapSvg((ft?[ft]:L).filter(t=>t.status!=='search'||ft||L.length>4),36,{many:!ft&&L.length>4})}</div>
 <div class="pt"><h1><img src="img/vega_mark.png" alt="Smooth Transfers">${hello()}</h1><div class="w"><span class="dot"></span>En vivo · <span id="phc">${now()}</span></div>
 <div class="pb"><button class="rb glass" data-q aria-label="Buscar">${ic(find?'x':'search')}</button><button class="rb glass" data-b aria-label="Necesita atención">${ic('bell')}${A.length?`<b>${A.length}</b>`:''}</button></div>
 ${find?`<div class="pq glass"><input placeholder="Pasajero, número o lugar" value="${q.replace(/"/g,'&quot;')}"><div id="phr">${hits()}</div></div>`:''}</div>
 <div class="ps glass"><button class="grip" aria-label="${open?'Cerrar':'Abrir'}"><i></i></button>${ft?'':`<div class="pk">${K.map(k=>`<button class="${k[0]}" data-k="${k[4]}"><span>${k[1]}</span><b class="${String(k[2]).length>4?'m':''}">${k[2]}</b><small>${k[3]}</small></button>`).join('')}</div>`}${sheet()}</div></div>`;
 const pk=document.querySelector('.pk');if(pk)pk.scrollLeft=sx;const lc=document.querySelector('.lcs'),nm=document.querySelector('.ph svg.many');if(lc)lc.scrollLeft=cx;if(om&&nm){om.querySelector('.cars').innerHTML=nm.querySelector('.cars').innerHTML;nm.replaceWith(om);} /* the map picture is kept: only the arrows change */ frameMap();
 if(find){const i=document.querySelector('.pq input');i.oninput=()=>{q=i.value;$('#phr').innerHTML=hits()};}
 const g=document.querySelector('.ps .grip');let y=null;g.onpointerdown=e=>{y=e.clientY;try{g.setPointerCapture(e.pointerId)}catch(_){}};
 g.onpointerup=e=>{const d=y==null?0:e.clientY-y;y=null;set(d<-24?true:d>24?false:!open)};}
/* the route sits between the greeting and the CLOSED sheet; an open sheet never moves the map */
let padb=300;
function frameMap(){const sv=document.querySelector('.ph svg.mv'),ps=document.querySelector('.ps'),pt=document.querySelector('.pt'),tb=$('#tabs')?$('#tabs').offsetHeight:74;if(!sv)return;if(!open)padb=ps.offsetHeight+tb+34;
 sv.dataset.padt=Math.round(pt.getBoundingClientRect().bottom+34);sv.dataset.padb=padb;sv.dataset.ms='.82';sv.dataset.tall='1';const c=document.querySelector('.ph .mcr');if(c)c.style.bottom=(ps.offsetHeight+tb+10)+'px';}
function set(v){if(v===open&&!focus)return;if(!v)focus=null;open=v;render();document.querySelector('.ps').classList.add('anim');}
function more(){$('#main').innerHTML=`<div class="mo"><img class="vl" src="img/vega_logo.png" alt="Smooth Transfers">
 ${[['new','plus','Nuevo viaje','Reserva para un cliente'],['map','map','Mapa en vivo','Los conductores de tus viajes'],['bill','bill','Facturación','Recibos y facturas de la agencia'],['msgs','chat','Mensajes','Cruise y tus conductores']].map(([k,i,b,s])=>`<button class="at" data-g="${k}"><i>${ic(i)}</i><div><b>${b}</b><small>${s}</small></div></button>`).join('')}
 <div class="at"><i>${ic('user')}</i><div><b>Laura V.</b><small>Dispatcher · Vega Smooth Transfers</small></div></div><button class="at" data-tema role="switch" aria-checked="${LT}"><i>${ic('sun')}</i><div><b>Tema claro</b><small>Cambia entre claro y oscuro</small></div>${temaSw()}</button><button class="at" data-out><i>${ic('out')}</i><div><b>Salir</b><small>Cerrar la sesión en este teléfono</small></div></button><span class="by">Dispatcher by Cruiseinride</span>${CRED}</div>`;}
function tabs(){let b=$('#tabs');if(!b){b=document.createElement('nav');b.id='tabs';$('#app').appendChild(b);}
 const p=S.page,on=p==='home'?'home':p==='trips'?(S.tab==='sched'?'resv':'trips'):p==='detail'?'trips':p==='msgs'?'msgs':'more',se=S.trips.filter(t=>t.status==='search').length;
 b.innerHTML=[['home','Inicio','home'],['trips','Viajes','car'],['resv','Reservas','cal'],['msgs','Soporte','chat'],['more','Más','dots']].map(([k,l,i])=>`<button class="${on===k?'on':''}" data-t5="${k}"><span>${ic(i)}${k==='trips'&&se?`<b>${se}</b>`:''}</span>${l}</button>`).join('');}
function to(k){find=false;q='';focus=null;open=false;if(k==='resv'){S.tab='sched';go('trips');}else if(k==='trips'){S.tab='live';go('trips');}else if(k==='done'){S.tab='done';go('trips');}else if(k==='msgs'){S.chat='cruise';go('msgs');}else go(k);}
/* the table of Viajes becomes the same rows as the home */
function rows(){const c=document.querySelector('#main .card');if(!c||!c.querySelector('table'))return;const ids=[...c.querySelectorAll('tr[data-id]')].map(r=>+r.dataset.id);if(ids.length){c.innerHTML=ids.map(i=>tripRow(S.trips.find(t=>t.id===i))).join('');bindRows();}}

document.addEventListener('click',e=>{
 if(!ph())return;const h=s=>e.target.closest(s);let x;
 if(x=h('[data-t5]'))to(x.dataset.t5);else if(x=h('button[data-k]'))to(x.dataset.k);else if(h('[data-n]'))to('new');else if(h('[data-r]'))to('resv');else if(x=h('[data-g]'))to(x.dataset.g);
 else if(h('[data-out]')){S.page='home';setRole('login');}
 else if(h('[data-q]')){find=!find;q='';render();if(find)document.querySelector('.pq input').focus();}else if(h('[data-b]')){focus=null;set(true);}
 else if(x=h('.ph [data-o]')){focus=null;open=false;find=false;go('detail',+x.dataset.o);}
 else if(x=h('.ph svg.many [data-id]')){focus=+x.dataset.id;open=false;render();}else if(x=h('.ps [data-f]')){focus=+x.dataset.f;open=false;render();}else if(h('.ps [data-x]')){focus=null;render();}
 else if(x=h('.ps [data-w]')){S.chat='drv-'+x.dataset.w;go('msgs');}else if(x=h('.ps [data-s]'))shareLink(S.trips.find(t=>t.id==x.dataset.s));
},true);
const base=render,bk=bumpK,ts=toast;
toast=function(a,...r){if(mq.matches&&/^Bienvenid/.test(a))return;return ts(a,...r);};
render=function(){const p=ph();document.body.classList.toggle('phome',p&&S.page==='home');
 if(S.page==='more'&&!p)S.page='home';
 if(p&&S.page==='home'){home();fitMaps();}else if(p&&S.page==='more')more();else{base();if(p&&S.page==='trips')rows();}
 if(p)tabs();};
bumpK=function(){if(ph()&&S.page==='home')render();else bk();if(ph())tabs();};
mq.addEventListener('change',()=>{if(!$('#app').classList.contains('hide'))render();});
setInterval(()=>{if(!ph())return;const c=$('#phc');if(c)c.textContent=now();S.trips.forEach(t=>{const L=(a,f)=>document.querySelectorAll(`[data-${a}="${t.id}"]`).forEach(f);if(!LV.includes(t.status))return;L('bd',e=>e.textContent=badge(t));L('pg',e=>e.style.width=pct(t)+'%');L('mn',e=>e.textContent=mins(t)||'');});},1000);
})();

/* Cruise · QR en la propia página (verificación desde la computadora,
   dueño 2026-12-27). Sin servicios de afuera: el código del QR es de un solo
   uso y no debe salir de esta página. Modo byte, corrección H (aguanta el
   logo del carrito en el centro), versiones 1–10, máscara por penalización.
   Basado en el algoritmo estándar (ISO/IEC 18004), como qrcodegen de Nayuki. */
(function(){
'use strict';
var ECC_PER_BLOCK=[ // [L,M,Q,H][version]
  [-1,7,10,15,20,26,18,20,24,30,18],
  [-1,10,16,26,18,24,16,18,22,22,26],
  [-1,13,22,18,26,18,24,18,22,20,24],
  [-1,17,28,22,16,22,28,26,26,24,28]];
var NUM_BLOCKS=[
  [-1,1,1,1,1,1,2,2,2,2,4],
  [-1,1,1,1,2,2,4,4,4,5,5],
  [-1,1,1,2,2,4,4,6,6,8,8],
  [-1,1,1,2,4,4,4,5,6,8,8]];
var FORMAT_BITS=[1,0,3,2]; // L,M,Q,H
function rawModules(v){var r=(16*v+128)*v+64;if(v>=2){var n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36;}return r;}
function dataCodewords(v,e){return Math.floor(rawModules(v)/8)-ECC_PER_BLOCK[e][v]*NUM_BLOCKS[e][v];}
function gfMul(x,y){var z=0;for(var i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x;}return z&255;}
function rsDivisor(deg){var r=[];for(var i=0;i<deg-1;i++)r.push(0);r.push(1);var root=1;
  for(i=0;i<deg;i++){for(var j=0;j<r.length;j++){r[j]=gfMul(r[j],root);if(j+1<r.length)r[j]^=r[j+1];}root=gfMul(root,2);}return r;}
function rsRemainder(data,div){var r=div.map(function(){return 0;});
  data.forEach(function(b){var f=b^r.shift();r.push(0);div.forEach(function(c,i){r[i]^=gfMul(c,f);});});return r;}
function alignPos(v,size){if(v===1)return [];var n=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(n*2-2))*2,r=[6];
  for(var p=size-7;r.length<n;p-=step)r.splice(1,0,p);return r;}

function encode(text,ecl,forceMask){
  var e=ecl==null?3:ecl;
  var bytes=unescape(encodeURIComponent(text)).split('').map(function(c){return c.charCodeAt(0);});
  var v,cap;
  for(v=1;v<=10;v++){cap=dataCodewords(v,e)*8;var need=4+(v<10?8:16)+bytes.length*8;if(need<=cap)break;}
  if(v>10)throw new Error('QR: too long');
  var bits=[];function put(val,len){for(var i=len-1;i>=0;i--)bits.push((val>>>i)&1);}
  put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(function(b){put(b,8);});
  put(0,Math.min(4,cap-bits.length));put(0,(8-bits.length%8)%8);
  for(var pad=0xEC;bits.length<cap;pad^=0xEC^0x11)put(pad,8);
  var data=[];for(var i=0;i<bits.length;i+=8){var b=0;for(var j=0;j<8;j++)b=(b<<1)|bits[i+j];data.push(b);}
  // bloques + corrección
  var nb=NUM_BLOCKS[e][v],eccLen=ECC_PER_BLOCK[e][v],raw=Math.floor(rawModules(v)/8),nShort=nb-raw%nb,shortLen=Math.floor(raw/nb);
  var blocks=[],div=rsDivisor(eccLen);
  for(i=0,j=0;i<nb;i++){var dat=data.slice(j,j+shortLen-eccLen+(i<nShort?0:1));j+=dat.length;var ecc=rsRemainder(dat,div);if(i<nShort)dat.push(0);blocks.push(dat.concat(ecc));}
  var all=[];
  for(i=0;i<blocks[0].length;i++)blocks.forEach(function(bl,k){if(i!==shortLen-eccLen||k>=nShort)all.push(bl[i]);});
  // matriz
  var size=v*4+17,mod=[],fn=[];
  for(i=0;i<size;i++){mod.push(new Array(size).fill(false));fn.push(new Array(size).fill(false));}
  function setF(x,y,d){mod[y][x]=d;fn[y][x]=true;}
  for(i=0;i<size;i++){setF(6,i,i%2===0);setF(i,6,i%2===0);}
  function finder(cx,cy){for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){var d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<size&&y>=0&&y<size)setF(x,y,d!==2&&d!==4);}}
  finder(3,3);finder(size-4,3);finder(3,size-4);
  var ap=alignPos(v,size),na=ap.length;
  for(i=0;i<na;i++)for(j=0;j<na;j++){if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))continue;
    for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)setF(ap[i]+dx,ap[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
  function formatBits(mask){var d=FORMAT_BITS[e]<<3|mask,r=d;for(var k=0;k<10;k++)r=(r<<1)^((r>>>9)*0x537);var b=(d<<10|r)^0x5412;
    function g(k){return ((b>>>k)&1)!==0;}
    for(k=0;k<=5;k++)setF(8,k,g(k));setF(8,7,g(6));setF(8,8,g(7));setF(7,8,g(8));for(k=9;k<15;k++)setF(14-k,8,g(k));
    for(k=0;k<8;k++)setF(size-1-k,8,g(k));for(k=8;k<15;k++)setF(8,size-15+k,g(k));setF(8,size-8,true);}
  formatBits(0);
  if(v>=7){var r=v;for(i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);var vb=v<<12|r;
    for(i=0;i<18;i++){var bit=((vb>>>i)&1)!==0,a=size-11+i%3,c=Math.floor(i/3);setF(a,c,bit);setF(c,a,bit);}}
  // datos en zigzag
  var bi=0;
  for(var right=size-1;right>=1;right-=2){if(right===6)right=5;
    for(var vert=0;vert<size;vert++)for(j=0;j<2;j++){var x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;
      if(!fn[y][x]&&bi<all.length*8){mod[y][x]=((all[bi>>>3]>>>(7-(bi&7)))&1)!==0;bi++;}}}
  function maskFn(m,x,y){switch(m){case 0:return (x+y)%2===0;case 1:return y%2===0;case 2:return x%3===0;case 3:return (x+y)%3===0;
    case 4:return (Math.floor(x/3)+Math.floor(y/2))%2===0;case 5:return x*y%2+x*y%3===0;case 6:return (x*y%2+x*y%3)%2===0;default:return ((x+y)%2+x*y%3)%2===0;}}
  function applyMask(m){for(var y=0;y<size;y++)for(var x=0;x<size;x++)if(!fn[y][x]&&maskFn(m,x,y))mod[y][x]=!mod[y][x];}
  function penalty(){var p=0,x,y,run,col;
    for(y=0;y<size;y++){run=1;for(x=1;x<size;x++){if(mod[y][x]===mod[y][x-1]){run++;if(run===5)p+=3;else if(run>5)p++;}else run=1;}}
    for(x=0;x<size;x++){run=1;for(y=1;y<size;y++){if(mod[y][x]===mod[y-1][x]){run++;if(run===5)p+=3;else if(run>5)p++;}else run=1;}}
    for(y=0;y<size-1;y++)for(x=0;x<size-1;x++){col=mod[y][x];if(col===mod[y][x+1]&&col===mod[y+1][x]&&col===mod[y+1][x+1])p+=3;}
    var dark=0;for(y=0;y<size;y++)for(x=0;x<size;x++)if(mod[y][x])dark++;
    var tot=size*size,k=Math.ceil(Math.abs(dark*20-tot*10)/tot)-1;p+=Math.max(0,k)*10;return p;}
  var best=0,bestP=Infinity;
  for(var m=0;m<8;m++){applyMask(m);formatBits(m);var pp=penalty();if(pp<bestP){bestP=pp;best=m;}applyMask(m);}
  if(forceMask!=null)best=forceMask;
  applyMask(best);formatBits(best);
  return {size:size,get:function(x,y){return mod[y][x];}};
}
/* SVG del QR (módulos oscuros como un solo path) con su margen. */
function svg(text,o){
  o=o||{};var q=encode(text,3,o.mask),b=o.border==null?2:o.border,n=q.size+b*2,d='';
  for(var y=0;y<q.size;y++)for(var x=0;x<q.size;x++)if(q.get(x,y))d+='M'+(x+b)+' '+(y+b)+'h1v1h-1z';
  return '<svg class="'+(o.cls||'')+'" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges" aria-hidden="true"><rect width="'+n+'" height="'+n+'" fill="'+(o.bg||'#fff')+'"/><path d="'+d+'" fill="'+(o.fg||'#0E1430')+'"/></svg>';
}
window.CruiseQR={encode:encode,svg:svg};
})();

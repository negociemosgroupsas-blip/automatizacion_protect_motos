/* PROTECT MOTOS — Ventas de «Recuperación de clientes» que cuentan para las comisiones.
   Una gestión «Recuperado» con producto y asesor vendedor es una venta. Comisión: RC + AP juntos $20.000 · solo RC $10.000 · solo AP $10.000.
   (Si en la hoja quedó guardada la comisión de esa venta, se respeta ese valor aunque la tarifa cambie después.)
   Lo usan el módulo Recuperación de clientes, Comisiones y la gráfica de comisiones del Inicio. */
(function(w){
  var TAR={'RC + AP juntos':20000,'Solo RC':10000,'Solo AP':10000};
  function base(a){var x=String(a==null?'':a).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim().toUpperCase();return (w.PM_ALIAS&&w.PM_ALIAS[x])||x}
  /* costo del producto: RC $152.857 y asistencias $47.000 (la ganancia = lo consignado − ese costo) */
  var COSTO={RC:152857,AP:47000};
  function costo(pr){pr=String(pr||'');return (/RC/.test(pr)?COSTO.RC:0)+(/AP/.test(pr)?COSTO.AP:0)}
  function ventas(gest){
    var seen={},out=[];
    (gest||[]).forEach(function(g){
      if(g.tipo!=='gestion'||g.resultado!=='Recuperado'||!g.vendedor||!/^\d{4}-\d{2}/.test(String(g.fecha||'')))return;
      var pay=Number(g.comision)>0?Number(g.comision):(TAR[g.producto]||0);if(!pay)return;
      var y=+g.fecha.slice(0,4),m=+g.fecha.slice(5,7),k=g.clave+'|'+g.producto+'|'+y+'-'+m;
      if(seen[k])return;seen[k]=1;
      var as=base(g.vendedor);if(/KELLI/.test(as))as='KELLI';
      out.push({y:y,m:m,as:as,pay:pay,val:Number(g.valor)||0,cost:costo(g.producto),prod:g.producto,cli:g.cliente||'',fecha:g.fecha.slice(0,10),clave:g.clave,t:'REC'})});
    return out}
  /* Ganancia de las promociones = lo que consignó el cliente − la comisión del asesor. Serie mes a mes de un año (hasta una fecha de corte opcional). */
  function serieGanancia(V,y,corte){var M=[];for(var i=0;i<12;i++)M.push({n:0,v:0,c:0,k:0,g:0,acc:0});
    (V||[]).forEach(function(r){if(r.y!==y||(corte&&String(r.fecha||'')>corte))return;var o=M[r.m-1];o.n++;o.v+=r.val||0;o.c+=r.pay||0;o.k+=r.cost||0});
    var a=0;M.forEach(function(o){o.g=o.v-o.k;a+=o.g;o.acc=a});return M}
  var MC=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  /* Línea de la ganancia que va sumando en el año (SVG). hasta = último mes con dato a dibujar (1-12) */
  function lineaSvg(M,hasta,ancho,alto){ancho=ancho||860;alto=alto||220;hasta=hasta||12;
    var P=function(n){return '$'+Math.round(n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')},mx=Math.max.apply(null,M.map(function(o){return o.acc}).concat([1])),
      x0=40,paso=(ancho-100)/11,base=alto-40,h=alto-85,xy=M.slice(0,hasta).map(function(o,i){return [x0+i*paso,base-o.acc/mx*h]}),pt=xy.map(function(a){return a[0].toFixed(1)+','+a[1].toFixed(1)}).join(' ');
    var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+ancho+' '+alto+'" width="100%" style="max-width:'+ancho+'px;display:block;font-family:Lato,Arial,sans-serif"><line x1="30" y1="'+base+'" x2="'+(ancho-10)+'" y2="'+base+'" stroke="#e1e7f2"/>';
    if(xy.length>1)s+='<polygon points="'+x0+','+base+' '+pt+' '+xy[xy.length-1][0].toFixed(1)+','+base+'" fill="#2f6f57" opacity="0.15"/><polyline points="'+pt+'" fill="none" stroke="#2f6f57" stroke-width="3"/>';
    xy.forEach(function(a,i){var o=M[i],ult=i===xy.length-1;s+='<circle cx="'+a[0].toFixed(1)+'" cy="'+a[1].toFixed(1)+'" r="4" fill="#2f6f57"/>';
      if(o.g>0||ult)s+='<text x="'+a[0].toFixed(1)+'" y="'+(a[1]-9).toFixed(1)+'" font-size="11" font-weight="700" text-anchor="middle" fill="#13223f">'+P(o.acc)+'</text>'});
    for(var i=0;i<12;i++)s+='<text x="'+(x0+i*paso).toFixed(1)+'" y="'+(alto-16)+'" font-size="11" text-anchor="middle" fill="'+(i<hasta?'#13223f':'#aab4cc')+'">'+MC[i]+'</text>';
    return s+'</svg>'}
  w.PM_RECUP={tarifas:TAR,ventas:ventas,serieGanancia:serieGanancia,lineaSvg:lineaSvg};
})(window);

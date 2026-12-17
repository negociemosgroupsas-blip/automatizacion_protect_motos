/* PROTECT MOTOS — Ventas de «Recuperación de clientes» que cuentan para las comisiones.
   Una gestión «Recuperado» con producto y asesor vendedor es una venta. Comisión: RC + AP juntos $20.000 · solo RC $10.000 · solo AP $10.000.
   (Si en la hoja quedó guardada la comisión de esa venta, se respeta ese valor aunque la tarifa cambie después.)
   Lo usan el módulo Recuperación de clientes, Comisiones y la gráfica de comisiones del Inicio. */
(function(w){
  var TAR={'RC + AP juntos':20000,'Solo RC':10000,'Solo AP':10000};
  function base(a){var x=String(a==null?'':a).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim().toUpperCase();return (w.PM_ALIAS&&w.PM_ALIAS[x])||x}
  function ventas(gest){
    var seen={},out=[];
    (gest||[]).forEach(function(g){
      if(g.tipo!=='gestion'||g.resultado!=='Recuperado'||!g.vendedor||!/^\d{4}-\d{2}/.test(String(g.fecha||'')))return;
      var pay=Number(g.comision)>0?Number(g.comision):(TAR[g.producto]||0);if(!pay)return;
      var y=+g.fecha.slice(0,4),m=+g.fecha.slice(5,7),k=g.clave+'|'+g.producto+'|'+y+'-'+m;
      if(seen[k])return;seen[k]=1;
      var as=base(g.vendedor);if(/KELLI/.test(as))as='KELLI';
      out.push({y:y,m:m,as:as,pay:pay,val:Number(g.valor)||0,prod:g.producto,cli:g.cliente||'',fecha:g.fecha.slice(0,10),clave:g.clave,t:'REC'})});
    return out}
  w.PM_RECUP={tarifas:TAR,ventas:ventas};
})(window);

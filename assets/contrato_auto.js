/* PROTECT MOTOS — N° de contrato automático.
   Pide a la hoja Protect el número que sigue en consecutivo, lo escribe en la casilla y, si la persona lo cambia,
   avisa si ese número ya está en la hoja o si no es el que sigue. Solo LEE la hoja (no escribe nada). */
(function(w){
  function lsg(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
  function pedir(c,cb){
    var url=lsg('pm_gsurl')||lsg('pm_crm_url');if(!url){cb(null);return}
    var n='pmCA'+Date.now()+Math.floor(Math.random()*1e4),s=document.createElement('script'),t;
    function fin(){clearTimeout(t);delete w[n];s.remove()}
    w[n]=function(r){fin();cb(r&&r.ok?r:null)};t=setTimeout(function(){if(w[n]){fin();cb(null)}},30000);
    s.onerror=function(){if(w[n]){fin();cb(null)}};
    s.src=url+(url.indexOf('?')<0?'?':'&')+'action=contrato_siguiente&token=PM-9K3ZQ-2026&c='+encodeURIComponent(c||'')+'&callback='+n+'&_='+Date.now();
    document.head.appendChild(s)}
  /* input: la casilla del N° de contrato. opciones.estado(texto): para mostrar mensajes si se quiere. */
  function conectar(input,op){
    op=op||{};var sig='',auto=false;
    function nota(t,mal){if(op.estado)op.estado(t,mal)}
    function poner(){pedir('',function(r){if(!r){nota('No se pudo pedir el número a la hoja Protect; escríbalo a mano.',true);return}
      sig=r.siguiente;if(!input.value){input.value=sig;auto=true;input.dispatchEvent(new Event('input',{bubbles:true}))}
      nota('Número automático: '+sig+' (el siguiente de la hoja Protect; el último es '+r.ultimo+').',false)})}
    input.addEventListener('input',function(e){if(e.isTrusted)auto=false});
    input.addEventListener('change',function(){
      var v=input.value.trim();if(!v||auto)return;
      pedir(v,function(r){if(!r)return;sig=r.siguiente;
        if(r.existe){w.alert('El contrato «'+r.existe.contrato+'» YA ESTÁ en la hoja de Protect (fila '+r.existe.fila+(r.existe.cliente?', cliente '+r.existe.cliente:'')+').\n\nSe puso el número que sigue en consecutivo: '+sig+'.');input.value=sig;auto=true;input.dispatchEvent(new Event('input',{bubbles:true}));return}
        if(v!==sig){if(!w.confirm('El número «'+v+'» no está en la hoja, pero NO es el que sigue en consecutivo.\nEl que sigue es: '+sig+'.\n\n¿Usar «'+v+'» de todos modos?\n(Aceptar = usar el mío · Cancelar = poner '+sig+')')){input.value=sig;auto=true;input.dispatchEvent(new Event('input',{bubbles:true}))}}
        else nota('Número correcto: es el que sigue en consecutivo.',false)})});
    poner();
    return {recargar:function(){auto=true;input.value='';poner()},siguiente:function(){return sig}};
  }
  w.PM_CONTRATO={conectar:conectar,pedir:pedir};
})(window);

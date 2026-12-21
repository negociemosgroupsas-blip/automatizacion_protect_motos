/* Enlaces directos a las carpetas de Drive de un cliente, en la ficha de SOAT y OMS.
   Cada producto guarda en SU ruta: SOAT y OMS en su carpeta de póliza; Protect Motos en «Carpeta de clientes».
   Aquí se muestran las dos (solo busca; no crea ni mueve nada).
   Uso: PMCarpetas.pintar(elemento, {cedula, nombre, propiaUrl, propiaEtiqueta}) */
(function(){
  if(window.PMCarpetas)return;
  var TOKEN='PM-9K3ZQ-2026',cache={};
  function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function jsonp(url,params){
    return new Promise(function(ok,fail){
      var cb='pm_carp_'+Date.now()+'_'+Math.floor(Math.random()*1e6),s=document.createElement('script'),fin=false;
      var t=setTimeout(function(){if(fin)return;fin=true;lim();fail(new Error('sin respuesta'))},20000);
      function lim(){clearTimeout(t);delete window[cb];if(s.parentNode)s.parentNode.removeChild(s)}
      window[cb]=function(r){if(fin)return;fin=true;lim();ok(r)};
      s.onerror=function(){if(fin)return;fin=true;lim();fail(new Error('sin conexión'))};
      var q='token='+encodeURIComponent(TOKEN)+'&callback='+cb;
      Object.keys(params).forEach(function(k){q+='&'+k+'='+encodeURIComponent(params[k])});
      s.src=url+(url.indexOf('?')>-1?'&':'?')+q;document.head.appendChild(s);
    });
  }
  function buscarProtect(ced,nom){
    var url=''; try{url=localStorage.getItem('pm_cobros_url_conector')||localStorage.getItem('pm_gsurl')||''}catch(e){}
    if(!url)return Promise.resolve({sinUrl:true});
    var k=ced;if(cache[k])return Promise.resolve(cache[k]);
    return jsonp(url,{action:'carpeta_buscar',cedula:ced,nombre:nom}).then(function(r){var o=r&&r.ok&&r.encontrada?{url:r.url,ruta:r.ruta}:{no:true};if(r&&r.ok)cache[k]=o;return o.url||o.no?o:{error:true}}).catch(function(){return {error:true}});
  }
  window.PMCarpetas={pintar:function(el,o){
    if(!el)return;o=o||{};var ced=String(o.cedula||'').replace(/\D/g,'').replace(/^0+/,'');
    var etq=o.propiaEtiqueta||'Carpeta de la póliza';
    var propia=o.propiaUrl?'<a class="btn btn-gris btn-sm" href="'+esc(o.propiaUrl)+'" target="_blank" rel="noopener" style="text-decoration:none">Abrir '+esc(etq)+'</a>':'<span class="pmcc-n">'+esc(etq)+': aún no existe (se crea sola al subir el primer documento).</span>';
    el.innerHTML='<div class="pmcc"><b>Carpetas de Drive de este cliente</b><div class="pmcc-f">'+propia+'<span id="pmccP" class="pmcc-n">Buscando su carpeta de Protect Motos…</span></div>'+
      '<small>Cada producto guarda en su propia ruta: SOAT y OMS en su carpeta de póliza, y Protect Motos en «Carpeta de clientes».</small></div>';
    var sp=el.querySelector('#pmccP');
    if(!ced){sp.textContent='Sin cédula: no se puede buscar la carpeta de Protect Motos.';return}
    buscarProtect(ced,o.nombre||'').then(function(r){
      if(r.url)sp.outerHTML='<a class="btn btn-gris btn-sm" href="'+esc(r.url)+'" target="_blank" rel="noopener" style="text-decoration:none" title="'+esc(r.ruta||'')+'">Abrir carpeta Protect Motos</a>';
      else if(r.no)sp.textContent='Protect Motos: este cliente no tiene carpeta de contrato.';
      else if(r.sinUrl)sp.textContent='Para ver su carpeta de Protect Motos, guarde la URL del conector en «Cobro a clientes».';
      else sp.textContent='No se pudo buscar la carpeta de Protect Motos ahora.';
    });
  }};
  var st=document.createElement('style');
  st.textContent='.pmcc{margin:4px 0 12px;padding:10px 12px;border:1px solid #e1e7f2;border-radius:10px;background:#fff;color:#13223f}.pmcc b{font-size:.9rem}.pmcc-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.pmcc-n{font-size:.85rem;color:#5a6785}.pmcc small{color:#5a6785;font-size:.78rem}';
  document.head.appendChild(st);
})();

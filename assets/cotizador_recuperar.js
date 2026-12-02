/* PROTECT MOTOS — Cotizador: «Recuperar contrato» para RENOVAR a un cliente.
   Busca el contrato anterior (por cédula, nombre o placa) con el mismo conector de Contratos, llena el cotizador con los datos del
   cliente y de la moto, y deja crear el contrato nuevo (en el módulo Contratos) con los valores NUEVOS que salgan del cotizador. */
(function(w){
  'use strict';
  var d = document, TOKEN = 'PM-9K3ZQ-2026', URL0 = 'https://script.google.com/macros/s/AKfycbzTtIFxDqYxVj7b9umSt4o0PB4fSokj-9__ei0Nn248QjGndnmxUBgqpGASEg-OrfuL/exec';
  var LS = function(k){ try{ return localStorage.getItem(k)||''; }catch(e){ return ''; } };
  function $(id){ return d.getElementById(id); }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function cop(n){ return '$'+Math.round(Number(n)||0).toLocaleString('es-CO'); }
  function dig(v){ return typeof v==='number' ? String(Math.round(v)) : String(v==null?'':v).replace(/[^\d]/g,''); }
  function fechaTxt(iso){ return /^\d{4}-\d{2}-\d{2}/.test(iso||'') ? iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4) : (iso||'—'); }
  var cnt = 0, actual = null;
  function llamar(params){
    return new Promise(function(ok, mal){
      var url = LS('pm_gsurl') || LS('pm_crm_url') || URL0, cb = 'pm_rc_'+Date.now()+'_'+(++cnt), s = d.createElement('script'), fin = false;
      var t = setTimeout(function(){ if(fin) return; fin = true; limpiar(); mal(new Error('Tardó demasiado; revisa tu internet.')); }, 30000);
      function limpiar(){ clearTimeout(t); try{ delete w[cb]; }catch(e){ w[cb] = undefined; } if(s.parentNode) s.parentNode.removeChild(s); }
      w[cb] = function(r){ if(fin) return; fin = true; limpiar(); ok(r); };
      s.onerror = function(){ if(fin) return; fin = true; limpiar(); mal(new Error('No se pudo conectar (revisa la URL o el internet).')); };
      var q = 'token='+encodeURIComponent(TOKEN)+'&callback='+cb;
      Object.keys(params).forEach(function(k){ q += '&'+k+'='+encodeURIComponent(params[k]); });
      s.src = url + (url.indexOf('?')<0?'?':'&') + q; d.body.appendChild(s);
    }).then(function(r){ if(!r || r.ok===false) throw new Error((r&&r.error)||'Respuesta inválida del conector.'); return r; });
  }
  function msg(t, k){ var m = $('rcMsg'); if(m){ m.textContent = t||''; m.className = 'cn-st '+(k||''); } }
  function poner(id, v){ var e = $(id); if(!e || v==null) return; e.value = String(v).trim(); e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); }

  function buscar(){
    var q = $('rcQ').value.trim();
    if(q.length < 3){ msg('Escribe al menos 3 letras o números.','mal'); return; }
    msg('Buscando en la hoja Protect…'); $('rcRes').innerHTML = '';
    llamar({action:'contrato_buscar', q:q}).then(function(r){
      var L = r.resultados || [];
      if(!L.length){ msg('No encontré contratos con «'+q+'». Prueba con la cédula sin puntos, la placa o el apellido.','mal'); return; }
      msg(L.length+' contrato(s) encontrado(s). Elige el que va a renovar:','bien');
      $('rcRes').innerHTML = '<div style="overflow-x:auto"><table class="rc-t"><thead><tr><th>Contrato</th><th>Cliente</th><th>Cédula</th><th>Placa</th><th>Fecha</th><th>Tipo</th><th>Estado</th><th></th></tr></thead><tbody>'+
        L.map(function(x){ return '<tr><td>'+esc(x.contrato||'—')+'</td><td><b>'+esc(x.titular)+'</b></td><td>'+esc(x.cedula)+'</td><td>'+esc(x.placa)+'</td><td>'+esc(fechaTxt(x.fecha))+'</td><td>'+esc(x.forma)+(x.rc==='SI'?' · RC':'')+(x.ap==='SI'?' · AP':'')+'</td><td>'+esc(x.estado)+'</td><td><button type="button" class="cn-b" data-fila="'+esc(x.fila)+'">Elegir este contrato</button></td></tr>'; }).join('')+'</tbody></table></div>';
    }).catch(function(e){ msg(e.message,'mal'); });
  }
  var recR = null, recC = null;
  /* Paso 1: se elige el contrato y se muestra un resumen. Los datos NO se pasan al cotizador hasta pulsar el botón. */
  function usar(fila, btn){
    btn.disabled = true; msg('Leyendo el contrato de las hojas…');
    llamar({action:'contrato_traer', fila:fila}).then(function(r){
      btn.disabled = false; var R = r.row; recR = R; recC = r.rc; actual = { fila:r.fila, contrato:R[13] };
      var forma = String(R[19]||'').toUpperCase().indexOf('FINANC')===0 ? 'financiado' : 'de contado';
      var ban = $('rcBan'); ban.style.display = '';
      ban.innerHTML = '<b>Contrato anterior N° '+esc(R[13]||'—')+'</b> · '+esc(R[7])+' · placa '+esc(R[12]||'—')+' · firmado '+esc(fechaTxt(String(R[10]||'').slice(0,10)))+' · '+forma+(String(R[20]).toUpperCase()==='SI'?' · RC':'')+(String(R[22]).toUpperCase()==='SI'?' · AP':'')+' · valor Protect de entonces '+cop(dig(R[14]))+
        '<div class="cn-bar"><button type="button" class="cn-b" id="rcLlenar">⬇ Llenar el cotizador con los datos del cliente</button></div>';
      $('rcLlenar').onclick = llenarCot;
      $('rcPago').value = forma==='financiado' ? 'FINANCIADO' : 'CONTADO';
      msg('Contrato elegido. Pulse «Llenar el cotizador con los datos del cliente» para pasar sus datos.','bien');
    }).catch(function(e){ btn.disabled = false; msg(e.message,'mal'); });
  }
  /* Paso 2: pasa al cotizador los datos del cliente y de la moto del contrato elegido */
  function llenarCot(){
    var R = recR, C = recC; if(!R) return;
    poner('cn_nom', R[7]); poner('cn_cel', R[30] || (C && C[11]) || ''); poner('cn_ced', R[4]); poner('cn_pla', R[12]);
    var pr = String(R[28]||'').split('-'), mo = (pr.length>=3 && pr[0]==='Moto') ? pr.slice(1).join(' ') : [R[27], R[28]].filter(Boolean).join(' ');
    poner('cn_moto', mo.trim());
    var est = String(R[29]||'').toUpperCase().indexOf('USAD')>=0 ? 'USADA' : 'NUEVA'; poner('cn_estado', est);
    var vm = dig(R[26]); if(vm){ poner('cn_valor', vm); poner('cn_fac', vm); }   /* sirve para los dos cotizadores; en el de renovación falta escribir el valor de Fasecolda */
    msg('Listo: el cotizador quedó con los datos del cliente. Revise el valor de la moto, el plazo y la referencia: los precios que salgan son los nuevos.','bien');
    var f = $('cnForm'); if(f && f.scrollIntoView) f.scrollIntoView({behavior:'smooth', block:'start'});
  }
  function crear(){
    var q = w.PMCotNueva && w.PMCotNueva.leer ? w.PMCotNueva.leer() : null;
    if(!q || !q.listo){ msg('Primero complete el cotizador (valor de la moto) para que haya valores nuevos.','mal'); return; }
    if(q.propia === false){ msg('Este contrato se crea solo con el cotizador de Protect Motos (no con valores de otra aseguradora).','mal'); return; }
    if(!q.nombre){ msg('Escriba el nombre del cliente en el cotizador de abajo.','mal'); return; }
    var op = $('rcOp').value === '2', pago = $('rcPago').value;
    if(!w.confirm('¿Crear el contrato nuevo de '+q.nombre+'?'+(actual?'':'\n(con los datos que escribió a mano; no se recuperó ningún contrato)')+'\n\n'+(op?'Opción 2 (con RC y asistencias)':'Opción 1 (solo hurto o pérdida total)')+(q.metodo==='fas'?' · calculado con factura y Fasecolda (valor a garantizar '+cop(q.valor)+')':'')+' · '+(pago==='CONTADO'?'de contado':'financiado a '+q.plazo+' meses')+'\n\nSe abrirá el módulo Contratos con los datos del cliente y los valores nuevos. Allí falta escribir el N° de contrato nuevo.')) return;
    try{ localStorage.setItem('pm_renovar', JSON.stringify({ fila:actual?actual.fila:'', anterior:actual?actual.contrato:'', nombre:q.nombre, cedula:q.cedula, celular:q.celular, placa:q.placa, moto:q.moto, forma:pago, plazo:q.plazo, rc:op, ap:op, valorMoto:q.valor, metodo:q.metodo, ref:q.ref ? q.ref.nombre : '', estadoMoto:q.usada?'USADA':'NUEVA', ts:Date.now() })); }catch(e){ msg('El navegador no dejó guardar el traspaso de datos.','mal'); return; }
    try{ w.parent.postMessage({pmAbrir:'contratos', accion:'renovar'}, '*'); msg('Abriendo Contratos…','bien'); }catch(e){ msg('Abra el botón «Contratos» del menú: allí queda el contrato listo.','bien'); }
  }
  function iniciar(cont){
    var st = d.createElement('style');
    st.textContent = '.rc-t{width:100%;border-collapse:collapse;font-size:.88rem;margin-top:8px}.rc-t th,.rc-t td{text-align:left;padding:7px 8px;border-bottom:1px solid #e3e8f2}.rc-t th{font-size:.75rem;text-transform:uppercase;color:#52617f}'+
      '#rcBan{background:#f4f7fc;border:1px solid #dbe3f1;border-radius:10px;padding:11px 14px;margin-top:12px;font-size:.92rem;line-height:1.5}#rcBan,#rcBan b{color:#13223f}#rcBan select{max-width:100%}';
    d.head.appendChild(st);
    cont.innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap"><input id="rcQ" autocomplete="off" placeholder="Cédula, nombre o placa del cliente que va a renovar" style="flex:1 1 280px;border:1px solid #cfd6e4;border-radius:8px;padding:9px 11px;font:inherit;background:#fff;color:#1f2430"><button type="button" class="cn-b" id="rcBuscar">🔎 Recuperar contrato</button></div><div class="cn-st" id="rcMsg"></div><div id="rcRes"></div><div id="rcBan" style="display:none"></div><div id="rcCtl" class="rc-ctl"></div>';
    $('rcCtl').innerHTML = '<p class="cn-nota" style="margin:10px 0 0"><b>¿No va a recuperar un contrato?</b> También puede llenar a mano los datos del cliente en el cotizador de abajo y crear el contrato con ellos.</p>'+
'<div class="cn-g" style="margin-top:8px"><label>Opción para el contrato nuevo<select id="rcOp"><option value="2">Opción 2 · hurto/pérdida total + RC + asistencias</option><option value="1">Opción 1 · solo hurto o pérdida total</option></select></label>'+
        '<label>Forma de pago<select id="rcPago"><option value="FINANCIADO">Financiado (usa el plazo del cotizador)</option><option value="CONTADO">De contado</option></select></label></div>'+
        '<div class="cn-bar"><button type="button" class="cn-b v" id="rcCrear">📝 Crear contrato nuevo con estos valores</button></div>';
    $('rcCrear').onclick = crear;
    $('rcBuscar').onclick = buscar; $('rcQ').addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); buscar(); } });
    $('rcRes').addEventListener('click', function(e){ var b = e.target.closest('[data-fila]'); if(b) usar(b.getAttribute('data-fila'), b); });
  }
  w.PMCotRecuperar = { iniciar:iniciar };
})(window);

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
      msg(L.length+' contrato(s) encontrado(s). «Llenar cotización» pasa sus datos al cotizador; «Usar para renovar» prepara el contrato nuevo. Cada botón es independiente.','bien');
      $('rcRes').innerHTML = '<div style="overflow-x:auto"><table class="rc-t"><thead><tr><th>Contrato</th><th>Cliente</th><th>Cédula</th><th>Placa</th><th>Fecha</th><th>Tipo</th><th>Estado</th><th></th></tr></thead><tbody>'+
        L.map(function(x){ return '<tr><td>'+esc(x.contrato||'—')+'</td><td><b>'+esc(x.titular)+'</b></td><td>'+esc(x.cedula)+'</td><td>'+esc(x.placa)+'</td><td>'+esc(fechaTxt(x.fecha))+'</td><td>'+esc(x.forma)+(x.rc==='SI'?' · RC':'')+(x.ap==='SI'?' · AP':'')+'</td><td>'+esc(x.estado)+'</td><td style="white-space:nowrap"><button type="button" class="cn-b o" data-fila="'+esc(x.fila)+'" data-acc="cot">⬇ Llenar cotización</button> <button type="button" class="cn-b o" data-fila="'+esc(x.fila)+'" data-acc="cots" data-ced="'+esc(x.cedula)+'" data-nom="'+esc(x.titular)+'">📋 Traer cotización guardada</button> <button type="button" class="cn-b" data-fila="'+esc(x.fila)+'" data-acc="ren">Usar para renovar</button></td></tr>'; }).join('')+'</tbody></table></div>';
    }).catch(function(e){ msg(e.message,'mal'); });
  }
  /* Cada botón es independiente: «Llenar cotización» solo llena el cotizador; «Usar para renovar» solo prepara el contrato nuevo. */
  function traer(fila, btn, fn){
    btn.disabled = true; msg('Leyendo el contrato de las hojas…');
    llamar({action:'contrato_traer', fila:fila}).then(function(r){ btn.disabled = false; fn(r); }).catch(function(e){ btn.disabled = false; msg(e.message,'mal'); });
  }
  function llenarCot(r){
    var R = r.row, C = r.rc;
    poner('cn_nom', R[7]); poner('cn_cel', R[30] || (C && C[11]) || ''); poner('cn_ced', R[4]); poner('cn_pla', R[12]);
    var pr = String(R[28]||'').split('-'), mo = (pr.length>=3 && pr[0]==='Moto') ? pr.slice(1).join(' ') : [R[27], R[28]].filter(Boolean).join(' ');
    poner('cn_moto', mo.trim());
    var est = String(R[29]||'').toUpperCase().indexOf('USAD')>=0 ? 'USADA' : 'NUEVA'; poner('cn_estado', est);
    var vm = dig(R[26]); if(vm){ poner('cn_valor', vm); poner('cn_fac', vm); }   /* sirve para los dos cotizadores; en el de renovación falta escribir el valor de Fasecolda */
    var falta = []; if(!String(R[12]||'').trim()) falta.push('la placa'); falta.push('el plazo'); if($('cn_met') && $('cn_met').value==='fas') falta.push('el valor de Fasecolda');
    msg('Listo: el cotizador quedó con los datos de '+R[7]+'. Falta que usted escriba: '+falta.join(', ')+'. Los precios que salgan son los nuevos.','bien');
    var f = $('cnForm'); if(f && f.scrollIntoView) f.scrollIntoView({behavior:'smooth', block:'start'});
  }
  function prepararContrato(r){
    var R = r.row; actual = { fila:r.fila, contrato:R[13], nombre:R[7] };
    var forma = String(R[19]||'').toUpperCase().indexOf('FINANC')===0 ? 'financiado' : 'de contado';
    var ban = $('rcBan'); ban.style.display = '';
    ban.innerHTML = '<b>Contrato anterior N° '+esc(R[13]||'—')+'</b> · '+esc(R[7])+' · placa '+esc(R[12]||'—')+' · firmado '+esc(fechaTxt(String(R[10]||'').slice(0,10)))+' · '+forma+(String(R[20]).toUpperCase()==='SI'?' · RC':'')+(String(R[22]).toUpperCase()==='SI'?' · AP':'')+' · valor Protect de entonces '+cop(dig(R[14]))+
      '<div class="cn-nota" style="margin:6px 0 0">Elija las condiciones del contrato nuevo. Si ya calculó en el cotizador de abajo (con cualquiera de los dos), se usan esos valores; si no, se calcula con el valor de la moto de aquí.</div>'+
      '<div class="cn-g" style="margin-top:8px"><label>Valor factura<input id="rcFac" inputmode="numeric" value="'+esc(dig(R[26]))+'"></label><label>Valor Fasecolda<input id="rcFas" inputmode="numeric" value=""></label><label>Plazo (si es financiado)<select id="rcPlz"><option value="12">12 meses</option><option value="6">6 meses</option><option value="3">3 meses</option></select></label>'+
      '<label>Opción para el contrato nuevo<select id="rcOp"><option value="2">Opción 2 · hurto/pérdida total + RC + asistencias</option><option value="1">Opción 1 · solo hurto o pérdida total</option></select></label>'+
      '<label>Forma de pago<select id="rcPago"><option value="FINANCIADO">Financiado</option><option value="CONTADO">De contado</option></select></label></div>'+
      '<div class="cn-bar"><button type="button" class="cn-b v" id="rcCrear">📝 Crear contrato nuevo</button></div>';
    $('rcPago').value = forma==='financiado' ? 'FINANCIADO' : 'CONTADO';
    $('rcCrear').onclick = crear; msg('Contrato elegido. Buscando su última cotización guardada…','bien');
    traerCotizacion(R);
    ban.scrollIntoView({behavior:'smooth', block:'nearest'});
  }
  /* Trae la última cotización guardada de este cliente (historial) y llena el valor de la moto, el plazo y la forma de pago. */
  function nrm(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,''); }
  /* Cotizaciones guardadas del cliente: hoja de renovaciones (factura + Fasecolda) y hoja de clientes nuevos (valor de la moto) */
  function cotizacionesDe(ced, nombre){
    ced = dig(ced); var nom = nrm(nombre);
    function filtra(r, hoja){ return (r.cotizaciones||[]).filter(function(x){ return (ced && dig(x.cedula)===ced) || (nom && nrm(x.nombre)===nom); }).map(function(x){ x.hoja = hoja; return x; }); }
    return Promise.all([ llamar({action:'cotRen_listar'}).then(function(r){ return filtra(r,'ren'); }).catch(function(){ return []; }),
                         llamar({action:'cotRen_listar', tipo:'nueva'}).then(function(r){ return filtra(r,'nueva'); }).catch(function(){ return []; }) ])
      .then(function(a){ return a[0].concat(a[1]).filter(function(x){ return x.estado !== 'No aceptó renovación'; }).sort(function(p,q){ return fKey(p) < fKey(q) ? -1 : 1; }); });
  }
  function fKey(x){ var m = String(x.fecha||'').match(/(\d{2})\/(\d{2})\/(\d{4})/); return (m ? m[3]+m[2]+m[1] : '00000000') + String(x.id||''); }
  var COTS = [];
  function lineaCot(x){ return esc(x.fecha||'—')+' · '+esc(x.id)+' · '+(x.hoja==='ren'?'factura '+cop(x.factura)+(x.fasecolda>0?' · Fasecolda '+cop(x.fasecolda):''):'valor de la moto '+cop(x.factura))+(x.plazo?' · '+x.plazo+' meses':'')+' · '+esc(x.estado||''); }
  function cargarEnCotizador(x){
    if(x.hoja==='nueva' && w.PMCotNueva && w.PMCotNueva.cargar){ w.PMCotNueva.cargar(x); msg('Se trajo la cotización '+x.id+' al cotizador de abajo.','bien'); return; }
    poner('cn_met', x.fasecolda>0 ? 'fas' : 'val'); poner('cn_nom', x.nombre); poner('cn_ced', x.cedula); poner('cn_pla', x.placa); poner('cn_moto', x.moto);
    if(x.fasecolda>0){ poner('cn_fac', Math.round(x.factura)); poner('cn_fas', Math.round(x.fasecolda)); } else { poner('cn_valor', Math.round(x.factura)); }
    if(x.plazo) poner('cn_plz', x.plazo);
    msg('Se trajo la cotización '+x.id+' al cotizador de abajo.','bien');
    var f = $('cnForm'); if(f && f.scrollIntoView) f.scrollIntoView({behavior:'smooth', block:'start'});
  }
  function mostrarCotizaciones(ced, nombre, btn){
    btn.disabled = true; msg('Buscando las cotizaciones guardadas de este cliente…');
    cotizacionesDe(ced, nombre).then(function(L){
      btn.disabled = false; COTS = L.slice().reverse();
      var cont = $('rcCots'); if(!cont) return;
      if(!COTS.length){ cont.innerHTML = ''; msg('Este cliente no tiene cotizaciones guardadas todavía.','mal'); return; }
      msg(COTS.length+' cotización(es) guardada(s) de este cliente. Elija cuál traer al cotizador.','bien');
      cont.innerHTML = '<table class="rc-t"><thead><tr><th>Cotización guardada</th><th></th></tr></thead><tbody>'+COTS.map(function(x,i){ return '<tr><td>'+lineaCot(x)+'</td><td><button type="button" class="cn-b" data-cot="'+i+'">Traer al cotizador</button></td></tr>'; }).join('')+'</tbody></table>';
    }).catch(function(e){ btn.disabled = false; msg(e.message,'mal'); });
  }
  function aplicarCot(x){
    $('rcFac').value = String(Math.round(x.factura)); $('rcFas').value = x.fasecolda>0 ? String(Math.round(x.fasecolda)) : '';
    if(x.plazo) $('rcPlz').value = String(x.plazo);
    $('rcPago').value = (x.forma==='Contado' || (!x.forma && !(x.financiado>0))) ? 'CONTADO' : 'FINANCIADO';
    if(x.estado==='Aceptó renovación') $('rcOp').value = (x.rc==='Sí'||x.ap==='Sí') ? '2' : '1';
  }
  function traerCotizacion(R){
    var mio = actual;
    cotizacionesDe(R[4], R[7]).then(function(L){
      if(actual !== mio || !$('rcFac')) return;
      L = L.filter(function(x){ return x.factura > 0; });
      var n = $('rcBan').querySelector('.cn-nota');
      if(!L.length){ msg('Contrato elegido. No hay una cotización guardada de este cliente: escriba la factura y el valor Fasecolda y pulse «Crear contrato nuevo».','bien'); return; }
      COTS = L.slice().reverse(); aplicarCot(COTS[0]);
      if(n) n.innerHTML = '✔ Se trajo la cotización guardada más reciente. Si quiere otra, elíjala aquí: <select id="rcCotSel" style="max-width:100%">'+COTS.map(function(x,i){ return '<option value="'+i+'">'+lineaCot(x).replace(/<[^>]*>/g,'')+'</option>'; }).join('')+'</select> <button type="button" class="cn-b o" id="rcCotBtn">Traer esta cotización</button><br>Revise y, si todo está bien, pulse «Crear contrato nuevo».';
      var bt = $('rcCotBtn'); if(bt) bt.onclick = function(){ aplicarCot(COTS[Number($('rcCotSel').value)]); msg('Listo: se trajeron los valores de la cotización elegida.','bien'); };
      msg('Listo: se trajeron los valores de su última cotización guardada.','bien');
    }).catch(function(){ if(actual===mio) msg('Contrato elegido. No pude leer el historial de cotizaciones: escriba la factura y el valor Fasecolda.','bien'); });
  }
  function crear(){
    var q = w.PMCotNueva && w.PMCotNueva.leer ? w.PMCotNueva.leer() : null, usaCot = !!(q && q.listo && q.propia !== false && q.valor);
    var fac = Number(dig($('rcFac').value)), fas = Number(dig($('rcFas').value)), valor = usaCot ? q.valor : (w.PMCot ? w.PMCot.valorAGarantizar(fac, fas) : (fac||fas)), plazo = usaCot ? q.plazo : Number($('rcPlz').value);
    if(!valor){ msg('Escriba el valor de la factura y el de Fasecolda para poder calcular.','mal'); return; }
    var op = $('rcOp').value === '2', pago = $('rcPago').value;
    if(!w.confirm('¿Crear el contrato nuevo de '+(actual.nombre||'este cliente')+'?\n\n'+(op?'Opción 2 (con RC y asistencias)':'Opción 1 (solo hurto o pérdida total)')+(usaCot&&q.metodo==='fas'?' · calculado con factura y Fasecolda (valor a garantizar '+cop(valor)+')':' · valor a garantizar '+cop(valor)+(!usaCot&&fac&&fas?' (factura '+cop(fac)+' y Fasecolda '+cop(fas)+')':''))+' · '+(pago==='CONTADO'?'de contado':'financiado a '+plazo+' meses')+'\n\nSe abrirá el módulo Contratos con los datos del cliente y los valores nuevos. Allí falta escribir el N° de contrato nuevo.')) return;
    try{ localStorage.setItem('pm_renovar', JSON.stringify({ fila:actual.fila, anterior:actual.contrato, forma:pago, plazo:plazo, rc:op, ap:op, valorMoto:valor, metodo:usaCot?q.metodo:(fac&&fas?'fas':'val'), ref:usaCot&&q.ref ? q.ref.nombre : '', estadoMoto:usaCot&&q.usada?'USADA':'NUEVA', ts:Date.now() })); }catch(e){ msg('El navegador no dejó guardar el traspaso de datos.','mal'); return; }
    try{ w.parent.postMessage({pmAbrir:'contratos', accion:'renovar'}, '*'); msg('Abriendo Contratos…','bien'); }catch(e){ msg('Abra el botón «Contratos» del menú: allí queda el contrato listo.','bien'); }
  }
  function iniciar(cont){
    var st = d.createElement('style');
    st.textContent = '.rc-t{width:100%;border-collapse:collapse;font-size:.88rem;margin-top:8px}.rc-t th,.rc-t td{text-align:left;padding:7px 8px;border-bottom:1px solid #e3e8f2}.rc-t th{font-size:.75rem;text-transform:uppercase;color:#52617f}'+
      '#rcBan{background:#f4f7fc;border:1px solid #dbe3f1;border-radius:10px;padding:11px 14px;margin-top:12px;font-size:.92rem;line-height:1.5}#rcBan,#rcBan b{color:#13223f}#rcBan select{max-width:100%}';
    d.head.appendChild(st);
    cont.innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap"><input id="rcQ" autocomplete="off" placeholder="Cédula, nombre o placa del cliente que va a renovar" style="flex:1 1 280px;border:1px solid #cfd6e4;border-radius:8px;padding:9px 11px;font:inherit;background:#fff;color:#1f2430"><button type="button" class="cn-b" id="rcBuscar">🔎 Recuperar contrato</button></div><div class="cn-st" id="rcMsg"></div><div id="rcRes"></div><div id="rcCots"></div><div id="rcBan" style="display:none"></div>';
    $('rcBuscar').onclick = buscar; $('rcQ').addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); buscar(); } });
    $('rcCots').addEventListener('click', function(e){ var b = e.target.closest('[data-cot]'); if(b) cargarEnCotizador(COTS[Number(b.getAttribute('data-cot'))]); });
    $('rcRes').addEventListener('click', function(e){ var b = e.target.closest('[data-fila]'); if(!b) return; var acc = b.getAttribute('data-acc'); if(acc==='cots'){ mostrarCotizaciones(b.getAttribute('data-ced'), b.getAttribute('data-nom'), b); return; } traer(b.getAttribute('data-fila'), b, acc==='cot' ? llenarCot : prepararContrato); });
  }
  w.PMCotRecuperar = { iniciar:iniciar };
})(window);

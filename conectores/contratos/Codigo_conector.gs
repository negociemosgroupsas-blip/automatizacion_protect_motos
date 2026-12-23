/**
 * PROTECT MOTOS · Conector (v9 — anti-duplicados + Fasecolda + número del precobro)
 * ------------------------------------------------------------------
 * Archivo: "Seguimiento Protec Motos 2026 ACTUAL"
 * Pestaña principal de clientes: "Protect"  (títulos fila 2, datos desde fila 3)
 *
 * v7:  no duplica contratos (busca por N° de contrato) + LockService.
 * v8:  base de datos propia de códigos Fasecolda, en la pestaña "Codigos Fasecolda".
 *      - action=fase_list  -> devuelve todos los códigos guardados.
 *      - action=fase_save  -> guarda / actualiza un código (marca, línea, cilindraje, modelo, tipo).
 *      (Lo demás queda EXACTAMENTE igual; no se tocan los guardados de contratos, RC ni AP.)
 *
 * v9:  action=poner_numero -> pone el número del PRECOBRO (que solo usted sabe) al frente de cada cliente en la hoja de
 *      Accidentes Personales (columna A) o de Responsabilidad Civil (columna B), buscando por cédula. No borra nada ni
 *      crea filas: solo escribe en celdas vacías (o reemplaza si usted lo confirma).
 *
 * Corre  diagnostico()  una vez para verificar.
 */

var TOKEN     = 'PM-9K3ZQ-2026';
var SHEET_ID  = '1WMR0VhNg6apQa5BPg4bFoRbMqJNdQQ9f3UdlA2fKb04';   // "Seguimiento Protec Motos 2026 ACTUAL"
var NOMBRE_PESTANA = 'Protect';
var GID       = null;
var SHEET2_ID = '1x8yZENs-5gGhT64CPStTuBa_YHQtCM89W5o7t0hSNB8';  // Responsabilidad Civil
var SHEET3_ID = '1RopIZryAegrNvSdLQK5KdLjDA_sqvme4SMG11g8b4ck';  // Accidentes Personales
var HOJA_FASECOLDA = 'Codigos Fasecolda';                        // base de datos propia de Fasecolda

function doGet(e) {
  var cb = (e && e.parameter) ? e.parameter.callback : null;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);                                  // seguro anti-encimado
    var accion = (e && e.parameter) ? (e.parameter.action || '') : '';

    // ===== BASE DE FASECOLDA =====
    if (accion === 'fase_list') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, { ok:true, rows: faseList_() });
    }
    if (accion === 'fase_save') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, faseSave_(e.parameter));
    }

    // ===== REVISIÓN: Protect contra las hojas de AP y RC (solo lee) =====
    if (accion === 'revisar_hojas') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, revisarHojas_());
    }

    // ===== AGREGAR A LA HOJA DE AP / RC los clientes que faltan (solo agrega filas nuevas) =====
    if (accion === 'agregar_hojas') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, agregarHojas_(e.parameter));
    }

    // ===== NÚMERO DEL PRECOBRO EN LAS HOJAS DE AP / RC =====
    if (accion === 'poner_numero') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, ponerNumero_(e.parameter));
    }

    // ===== GUARDAR CONTRATO (igual que v7) =====
    if (accion === 'save') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });

      var sh  = getSheet_();
      var row = JSON.parse(e.parameter.row);
      var contrato = String(row[13] || '').trim();         // col N (#CONTRATO) = índice 13
      // Un contrato nuevo siempre entra con el estado del cliente ACTIVO (col AR = índice 43), salvo que ya venga otro estado
      while (row.length < 44) row.push('');
      if (!String(row[43] || '').trim()) row[43] = 'ACTIVO';

      // --- ANTI-DUPLICADO: si el contrato ya está, no lo vuelve a pegar ---
      var yaFila = contrato ? buscarContrato_(sh, contrato) : 0;
      if (yaFila > 0) {
        // Si ya estaba (p. ej. el primer intento tardó y la pantalla no alcanzó a confirmar), devolvemos también la carpeta
        // del cliente para que la pantalla pueda subir el PDF que faltó. Solo BUSCA o crea la carpeta; nunca borra nada.
        var rd = { ok:true, fila:yaFila, duplicado:true };
        try {
          var rcF = e.parameter.rcRow ? JSON.parse(e.parameter.rcRow) : [];
          var cedD = String(row[4] || rcF[6] || '');
          var anioD = (String(recISO_(row[10])).match(/^(\d{4})-/) || [])[1] || String(new Date().getFullYear());
          var conRcD = e.parameter.rc === 'SI';
          var crd = carpetaRcCliente_(cedD, anioD, conRcD, String(row[7] || ''));
          if (crd.ok) { rd.carpetaRc = crd.url; rd.carpetaRcNueva = false; rd.carpetaRuta = crd.ruta; rd.carpetaId = crd.id; rd.carpetaAnio = anioD; }
        } catch (ed) {}
        return out_(cb, rd);
      }

      // 1) Protect (siempre)
      var fila = lastRowByCol_(sh, 14) + 1;
      sh.getRange(fila, 1, 1, row.length).setValues([row]);
      var res = { ok:true, fila:fila };
      if (e.parameter.ben) { try { var bj = JSON.parse(e.parameter.ben); beneficiarioGuardar_({ contrato:contrato, cedula:row[4], cliente:row[7], nombre:bj.nombre, tipo:bj.tipo, id:bj.id, por:'contrato' }); } catch (eb) { res.benError = String(eb); } }

      // 2) Responsabilidad Civil (solo CON RC)
      if (e.parameter.rc === 'SI' && e.parameter.rcRow) {
        try {
          var rc  = JSON.parse(e.parameter.rcRow);
          var sh2 = SpreadsheetApp.openById(SHEET2_ID).getSheets()[0];
          var f2  = lastRowByCol_(sh2, 5) + 1;             // col E = Nombre completo
          sh2.getRange(f2, 1, 1, rc.length).setValues([rc]);
          res.fila2 = f2;
        } catch (e2) { res.rcError = String(e2); }
      }

      // 2b) Carpeta del cliente en Drive (solo CREA; si ya existe la usa; nunca borra ni renombra):
      //     con RC → «Clientes RC» / año / cédula ; sin RC → «CLIENTES-protect-motos» / año / cédula
      try {
        var rcFila = e.parameter.rcRow ? JSON.parse(e.parameter.rcRow) : [];
        var cedRc = String(row[4] || rcFila[6] || '');
        var anioRc = (String(recISO_(row[10])).match(/^(\d{4})-/) || [])[1] || String(new Date().getFullYear());
        var conRc = e.parameter.rc === 'SI';
        var cr = carpetaRcCliente_(cedRc, anioRc, conRc, String(row[7] || ''));
        if (cr.ok) { res.carpetaRc = cr.url; res.carpetaRcNueva = cr.nueva; res.carpetaRuta = cr.ruta; res.carpetaId = cr.id; res.carpetaAnio = anioRc; res.carpetaTipo = conRc ? 'Clientes RC' : 'CLIENTES-protect-motos'; } else res.carpetaRcError = cr.error;
      } catch (e4) { res.carpetaRcError = String(e4); }

      // 3) Accidentes Personales (solo si lleva AP)
      if (e.parameter.ap === 'SI' && e.parameter.apRow) {
        try {
          var ap  = JSON.parse(e.parameter.apRow);
          var sh3 = SpreadsheetApp.openById(SHEET3_ID).getSheets()[0];
          var f3  = lastRowByCol_(sh3, 10) + 1;            // col J = N° Documento
          sh3.getRange(f3, 1, 1, ap.length).setValues([ap]);
          res.fila3 = f3;
        } catch (e3) { res.apError = String(e3); }
      }

      SpreadsheetApp.flush();
      return out_(cb, res);
    }

    // ===== RECUPERAR UN CONTRATO YA BORRADO: buscar por cédula o nombre y traer su información de las hojas =====
    if (accion === 'contrato_buscar') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, contratoBuscar_(e.parameter));
    }
    // ===== N° de contrato automático: el siguiente en consecutivo y si un número ya está en la hoja Protect (solo lee) =====
    // ===== Documentos del cliente en su carpeta de Drive: qué hay y qué falta (solo lee) =====
    if (accion === 'beneficiario_leer' || accion === 'beneficiario_guardar') {   // beneficiario del contrato: hoja «Beneficiarios» (solo se agregan filas)
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, accion === 'beneficiario_leer' ? beneficiarioLeer_(e.parameter) : beneficiarioGuardar_(e.parameter));
    }
    if (accion === 'doc_marcar') {   // la dueña da por bueno (o quita) un documento aunque no tenga archivo; solo AGREGA una fila en «Docs_Marcados»
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, docMarcar_(e.parameter));
    }
    if (accion === 'docs_cliente_estado') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, docsClienteEstado_(e.parameter));
    }
    // ===== Crear la subcarpeta «Pagos» en TODAS las carpetas de clientes que ya existen (solo crea; no borra ni mueve nada) =====
    if (accion === 'pagos_crear_todas') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, pagosCrearTodas_());
    }
    // ===== Abrir la carpeta de Drive de un cliente (solo busca; no crea nada) =====
    if (accion === 'carpeta_buscar') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      var cedB = String(e.parameter.cedula || '').replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, '');
      var fB = carpetaBuscarCliente_(cedB, String(e.parameter.nombre || ''), true);
      return out_(cb, fB.ok ? { ok:true, encontrada:true, id:fB.id, url:fB.url, ruta:fB.ruta } : { ok:true, encontrada:false });
    }
    if (accion === 'contrato_siguiente') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, contratoSiguiente_(e.parameter));
    }
    if (accion === 'contrato_traer') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, contratoTraer_(e.parameter));
    }

    // ===== OTRO SÍ: buscar al cliente por N° de contrato y marcar RC / AP en la hoja Protect =====
    if (accion === 'otrosi_buscar') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, otroSiBuscar_(e.parameter));
    }
    if (accion === 'otrosi_aplicar') {
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, otroSiAplicar_(e.parameter));
    }
    if (accion === 'otrosi_dia_aplicar') {      // Otro Sí de cambio del día de pago de la cuota
      if (e.parameter.token !== TOKEN) return out_(cb, { ok:false, error:'CLAVE_INCORRECTA' });
      return out_(cb, otroSiDiaAplicar_(e.parameter));
    }

    return ContentService.createTextOutput('Conector Protect Motos activo ✔');
  } catch (err) {
    return out_(cb, { ok:false, error:String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/* ============ NÚMERO DEL PRECOBRO ============ */
// AP (Accidentes Personales): cédula en la columna J, número en la columna A.
// RC (Responsabilidad Civil): cédula en la columna G, número en la columna B.
// Si una cédula está en varias filas, se usa la ÚLTIMA (la más reciente).
function ponerNumero_(p) {
  var tipo = String(p.tipo || '').toUpperCase();
  if (tipo !== 'AP' && tipo !== 'RC') return { ok:false, error:'Tipo no válido: debe ser AP o RC.' };
  var numero = String(p.numero || '').trim();
  if (!numero) return { ok:false, error:'Falta el número.' };
  var nombres = {}; try { nombres = JSON.parse(p.nombres || '{}') || {}; } catch (xn) {}
  var ceds; try { ceds = JSON.parse(p.ceds || '[]'); } catch (x) { return { ok:false, error:'La lista de cédulas no es válida.' }; }
  var escribir = p.modo === 'escribir', reemplazar = p.reemplazar === '1', aut = {};
  try { (JSON.parse(p.autorizar || '[]')).forEach(function (c) { aut[String(c).replace(/\D/g, '').replace(/^0+/, '')] = true; }); } catch (xa) {}
  var cfg = tipo === 'AP' ? { id: SHEET3_ID, colCed: 10, colNum: 1, nombre: 'Accidentes Personales', colNom: 4, nNom: 3 } : { id: SHEET2_ID, colCed: 7, colNum: 2, nombre: 'Responsabilidad Civil', colNom: 5, nNom: 1 };
  var ssN = SpreadsheetApp.openById(cfg.id), sh = ssN.getSheets()[0], last = sh.getLastRow(), ancho = sh.getLastColumn();
  var norm = function (v) { return String(v == null ? '' : v).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, ''); };
  var out = { ok:true, version:'precobro-v12', tipo:tipo, hoja:cfg.nombre, columna: tipo === 'AP' ? 'A' : 'B', escribir:escribir, encontrados:0, escritos:0, yaTenian:0, conflictos:[], noEncontrados:[], porNombre:[], diag:{ pestana: sh.getName(), filasLeidas: Math.max(last - 1, 0), muestra:[], otrasColumnas:[], enOtraPestana:{} } };
  if (last < 2) { out.noEncontrados = ceds.slice(); return out; }
  // Columna de cédula principal (fija) + cualquier otra columna cuyo título diga cédula/identificación/documento
  var enc = sh.getRange(1, 1, 1, ancho).getDisplayValues()[0], cols = [cfg.colCed];
  for (var cc = 0; cc < enc.length; cc++) {
    var tt = String(enc[cc]).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (cc + 1 !== cfg.colCed && !/^tipo/.test(tt.trim()) && /cedula|identificaci|documento|^cc$|^nit$/.test(tt.trim())) { cols.push(cc + 1); out.diag.otrasColumnas.push(String(enc[cc]).trim()); }
  }
  var N = sh.getRange(1, cfg.colNum, last, 1).getValues(), NM = sh.getRange(1, cfg.colNom, last, cfg.nNom).getValues(), idx = {}, r, ci;
  out.diag.tituloColumna = String(enc[cfg.colCed - 1] || '').trim();
  for (ci = 0; ci < cols.length; ci++) {
    var CV = sh.getRange(1, cols[ci], last, 1).getValues();
    for (r = 1; r < last; r++) {
      var k = norm(CV[r][0]); if (!k) continue;
      if (ci === 0) idx[k] = r + 1; else if (!idx[k]) idx[k] = r + 1;
      if (ci === 0 && out.diag.muestra.length < 3) out.diag.muestra.push(String(CV[r][0]));
    }
  }
  // Búsqueda por nombre (apellidos y nombres en cualquier orden) cuando la cédula no aparece
  var tokN = function (t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(function (w) { return w; }); };
  var filasNom = [];
  for (r = 1; r < last; r++) { var tk = tokN(NM[r].join(' ')); if (tk.length) filasNom.push({ fila: r + 1, t: tk }); }
  var porNombre = function (nom) {
    var a = tokN(nom); if (a.length < 2) return 0;
    var cand = filasNom.filter(function (f) { return a.length === f.t.length && f.t.every(function (w) { return a.indexOf(w) >= 0; }) && a.every(function (w) { return f.t.indexOf(w) >= 0; }); });
    return cand.length === 1 ? cand[0].fila : 0;
  };
  // Otras pestañas del mismo archivo (solo para avisar, nunca se escribe en ellas)
  var otras = {};
  ssN.getSheets().forEach(function (hh, hi) {
    if (hi === 0 || hh.getLastRow() < 2) return;
    var vv = hh.getRange(1, 1, hh.getLastRow(), hh.getLastColumn()).getDisplayValues();
    vv.forEach(function (fila) { fila.forEach(function (celda) { var q = norm(celda); if (q.length >= 5 && q.length <= 12 && !otras[q]) otras[q] = hh.getName(); }); });
  });
  var valor = /^\d{1,15}$/.test(numero) ? Number(numero) : numero, vistos = {}, anotar = [];
  var hojaTxt = cfg.nombre + ' (' + tipo + ')';
  ceds.forEach(function (c) {
    var k = norm(c); if (!k || vistos[k]) return; vistos[k] = true;
    var fila = idx[k];
    if (!fila && nombres[c]) { var fn = porNombre(nombres[c]); if (fn) { fila = fn; out.porNombre.push({ ced:k, nombre:nombres[c], fila:fn, cedHoja:String(sh.getRange(fn, cfg.colCed).getValue()) }); } }
    if (!fila) { out.noEncontrados.push(k); if (otras[k]) out.diag.enOtraPestana[k] = otras[k]; return; }
    out.encontrados++;
    var actual = String(N[fila - 1][0] == null ? '' : N[fila - 1][0]).trim();
    if (actual === '') { if (escribir) { sh.getRange(fila, cfg.colNum).setValue(valor); out.escritos++; anotar.push([new Date(), hojaTxt + ' (fila ' + fila + ')', NM[fila - 1].join(' ').replace(/\s+/g, ' ').trim(), 'Número del precobro', '', numero, 'Precobro']); } else out.escritos++; }
    else if (actual === numero) out.yaTenian++;
    else {
      out.conflictos.push({ ced:k, fila:fila, actual:actual, nombre: NM[fila - 1].join(' ').replace(/\s+/g, ' ').trim() });
      if (escribir && (reemplazar || aut[k])) { sh.getRange(fila, cfg.colNum).setValue(valor); out.escritos++; out.reemplazados = (out.reemplazados || 0) + 1; anotar.push([new Date(), hojaTxt + ' (fila ' + fila + ')', NM[fila - 1].join(' ').replace(/\s+/g, ' ').trim(), 'Número del precobro', actual, numero, 'Precobro (reemplazo autorizado)']); }
    }
  });
  if (escribir) {
    SpreadsheetApp.flush();
    // Registro: cada número escrito queda anotado (nunca se borra nada de las hojas desde aquí)
    if (anotar.length) {
      try {
        var lg = ssN.getSheetByName('Cambios_Clientes');
        if (!lg) { lg = ssN.insertSheet('Cambios_Clientes'); lg.appendRow(['Fecha', 'Hoja', 'Cliente', 'Dato', 'Antes', 'Después', 'Hecho por']); lg.setFrozenRows(1); }
        lg.getRange(lg.getLastRow() + 1, 1, anotar.length, 7).setValues(anotar);
      } catch (el) { out.avisoRegistro = String(el); }
    }
  }
  return out;
}

/* ============ REVISIÓN DE HOJAS (solo lee, no escribe nada) ============ */
// Compara los contratos de la hoja Protect (columnas U = lleva RC, W = lleva AP) con las hojas de RC y AP.
function revisarHojas_() {
  var norm = function (v) { return String(v == null ? '' : v).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, ''); };
  var nomKey = function (t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(function (w) { return w; }).sort().join(' '); };
  var out = { ok:true, version:'revision-v1', generado:new Date().toISOString(), protect:{}, ap:{}, rc:{}, apFaltan:[], rcFaltan:[], apOtraCedula:[], rcOtraCedula:[], apSinMarca:[], rcSinMarca:[], repetidos:[] };
  var sh = getSheet_(), last = sh.getLastRow();
  if (last < 2) return { ok:false, error:'La hoja Protect no tiene datos.' };
  var ncol = Math.max(46, sh.getLastColumn()), datos = sh.getRange(2, 1, last - 1, ncol).getValues();
  function leer(id, colCed, colNom, nNom) {
    var h = SpreadsheetApp.openById(id).getSheets()[0], u = h.getLastRow(), ced = {}, nom = {}, n = 0;
    if (u >= 2) {
      var C = h.getRange(2, colCed, u - 1, 1).getValues(), N = h.getRange(2, colNom, u - 1, nNom).getValues();
      for (var i = 0; i < C.length; i++) { var k = norm(C[i][0]); if (k) { ced[k] = i + 2; n++; } var nk = nomKey(N[i].join(' ')); if (nk && nk.split(' ').length >= 2) nom[nk] = { fila: i + 2, ced: String(C[i][0]) }; }
    }
    return { ced: ced, nom: nom, filas: n, pestana: h.getName() };
  }
  var AP = leer(SHEET3_ID, 10, 4, 3), RC = leer(SHEET2_ID, 7, 5, 1);
  out.ap = { filas: AP.filas, pestana: AP.pestana }; out.rc = { filas: RC.filas, pestana: RC.pestana };
  var vistosContrato = {}, tot = 0, conAP = 0, conRC = 0, sinMarcaAP = 0, sinMarcaRC = 0;
  var si = function (v) { return /^s[ií]$/i.test(String(v == null ? '' : v).trim()); };
  var vacio = function (v) { return String(v == null ? '' : v).trim() === ''; };
  datos.forEach(function (f, i) {
    var contrato = String(f[13] == null ? '' : f[13]).trim(), ced = norm(f[4]), titular = String(f[7] == null ? '' : f[7]).trim();
    if (!contrato && !titular) return;
    tot++;
    var base = { fila: i + 2, contrato: contrato, cedula: ced, titular: titular, asesor: String(f[1] == null ? '' : f[1]).trim(), firma: recISO_(f[10]), estado: String(f[43] == null ? '' : f[43]).trim() };
    if (contrato) { if (vistosContrato[contrato]) out.repetidos.push({ fila: i + 2, contrato: contrato, titular: titular, otraFila: vistosContrato[contrato] }); else vistosContrato[contrato] = i + 2; }
    var nk = nomKey(titular);
    [['ap', f[22], AP, 'apFaltan', 'apOtraCedula', 'apSinMarca'], ['rc', f[20], RC, 'rcFaltan', 'rcOtraCedula', 'rcSinMarca']].forEach(function (t) {
      var marca = t[1], H = t[2], enHoja = ced && H.ced[ced];
      if (si(marca)) {
        if (t[0] === 'ap') conAP++; else conRC++;
        if (!enHoja) {
          var pn = nk && H.nom[nk];
          if (pn) { var o = JSON.parse(JSON.stringify(base)); o.cedulaHoja = pn.ced; o.filaHoja = pn.fila; out[t[4]].push(o); }
          else out[t[3]].push(base);
        }
      } else if (vacio(marca)) {
        if (t[0] === 'ap') sinMarcaAP++; else sinMarcaRC++;
        if (enHoja) { var o2 = JSON.parse(JSON.stringify(base)); o2.filaHoja = enHoja; out[t[5]].push(o2); }
      }
    });
  });
  out.protect = { contratos: tot, conAP: conAP, conRC: conRC, sinMarcaAP: sinMarcaAP, sinMarcaRC: sinMarcaRC };
  ['apFaltan', 'rcFaltan', 'apOtraCedula', 'rcOtraCedula', 'apSinMarca', 'rcSinMarca', 'repetidos'].forEach(function (k) { if (out[k].length > 3000) { out[k + 'Total'] = out[k].length; out[k] = out[k].slice(0, 3000); } });
  return out;
}

/* ============ AGREGAR CLIENTES QUE FALTAN A LA HOJA DE AP / RC ============ */
// Solo AGREGA filas nuevas al final (nunca modifica ni borra filas existentes). modo=vista no escribe nada.
// Toma los datos del cliente desde la hoja Protect, con el mismo orden de columnas que usa el módulo de Contratos.
function agregarHojas_(p) {
  var tipo = String(p.tipo || '').toUpperCase();
  if (tipo !== 'AP' && tipo !== 'RC') return { ok:false, error:'Tipo no válido: debe ser AP o RC.' };
  var items; try { items = JSON.parse(p.items || '[]'); } catch (x) { return { ok:false, error:'La lista no es válida.' }; }
  if (!items.length) return { ok:false, error:'No hay clientes elegidos.' };
  if (items.length > 40) return { ok:false, error:'Elija máximo 40 clientes por vez.' };
  var escribir = p.modo === 'escribir';
  var norm = function (v) { return String(v == null ? '' : v).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, ''); };
  var nomKey = function (t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(function (w) { return w; }).sort().join(' '); };
  var cfg = tipo === 'AP' ? { id: SHEET3_ID, colCed: 10, colNom: 4, nNom: 3, nombre: 'Accidentes Personales', ancho: 29 } : { id: SHEET2_ID, colCed: 7, colNom: 5, nNom: 1, nombre: 'Responsabilidad Civil', ancho: 27 };
  var ssD = SpreadsheetApp.openById(cfg.id), dest = ssD.getSheets()[0], u = dest.getLastRow();
  var ced = {}, nom = {};
  if (u >= 2) {
    var C = dest.getRange(2, cfg.colCed, u - 1, 1).getValues(), N = dest.getRange(2, cfg.colNom, u - 1, cfg.nNom).getValues();
    for (var i = 0; i < C.length; i++) { var k = norm(C[i][0]); if (k) ced[k] = 1; var nk = nomKey(N[i].join(' ')); if (nk) nom[nk] = 1; }
  }
  var prot = getSheet_(), ncol = Math.max(46, prot.getLastColumn()), plast = prot.getLastRow();
  var splitName = function (full) {
    var w = String(full || '').trim().split(/\s+/).filter(function (x) { return x; });
    if (!w.length) return { nombres: '', ap1: '', ap2: '' };
    if (w.length === 1) return { nombres: w[0], ap1: '', ap2: '' };
    if (w.length === 2) return { nombres: w[0], ap1: w[1], ap2: '' };
    return { nombres: w.slice(0, w.length - 2).join(' '), ap1: w[w.length - 2], ap2: w[w.length - 1] };
  };
  var vacio = function (v) { return v == null || String(v).trim() === ''; };
  var out = { ok:true, version:'agregar-v1', tipo:tipo, hoja:cfg.nombre, escribir:escribir, items:[], agregados:0, filaInicial:0 };
  var nuevas = [], anotar = [];
  items.forEach(function (it) {
    var fila = Number(it.fila), res = { fila: fila, contrato: String(it.contrato || ''), cedula: norm(it.cedula) };
    if (!(fila >= 2 && fila <= plast)) { res.estado = 'ERROR'; res.motivo = 'La fila ya no existe en Protect.'; out.items.push(res); return; }
    var f = prot.getRange(fila, 1, 1, ncol).getValues()[0];
    if (norm(f[4]) !== res.cedula || String(f[13] == null ? '' : f[13]).trim() !== res.contrato) { res.estado = 'ERROR'; res.motivo = 'La fila ' + fila + ' de Protect ya no es de este cliente. Vuelva a pulsar «Revisar ahora».'; out.items.push(res); return; }
    var titular = String(f[7] == null ? '' : f[7]).trim();
    res.titular = titular;
    if (ced[res.cedula] || (nomKey(titular).split(' ').length >= 2 && nom[nomKey(titular)])) { res.estado = 'YA_ESTA'; res.motivo = 'Ya está en la hoja de ' + cfg.nombre + '.'; out.items.push(res); return; }
    var faltan = [];
    if (vacio(f[4])) faltan.push('cédula'); if (!titular) faltan.push('nombre');
    if (vacio(f[10])) faltan.push('fecha de inicio'); if (vacio(f[11])) faltan.push('fecha de fin');
    res.criticos = faltan.slice();
    if (vacio(f[5])) faltan.push('fecha de nacimiento');
    var fila2;
    if (tipo === 'AP') {
      var n = splitName(titular);
      fila2 = ['', '', '', n.ap1, n.ap2, n.nombres, f[5], '', f[3], f[4], f[10], f[11], '', '', '', '', '', '', '', 'PLAN_1_OP_2 MUERTE ACCIDENTAL-PLAN 47000', f[12], '', f[1], f[8], f[9], '', '', '', ''];
    } else {
      if (vacio(f[32])) faltan.push('dirección'); if (vacio(f[30])) faltan.push('celular');
      fila2 = ['', '', f[9], String(f[8] == null ? '' : f[8]).toUpperCase(), titular, f[3], f[4], f[5], f[10], f[11], f[32], f[30], '', '', '', f[12], '', '', '', '', '', '', '', f[29], 'SI', (String(f[22]).trim().toUpperCase() === 'SI' ? 'SI' : 'NO'), ''];
    }
    res.faltan = faltan;
    res.vista = fila2.map(function (v) { return Object.prototype.toString.call(v) === '[object Date]' ? recISO_(v) : (v == null ? '' : String(v)); });
    if (res.criticos.length) { res.estado = 'INCOMPLETO'; res.motivo = 'Falta en Protect: ' + res.criticos.join(', ') + '. No se agrega.'; out.items.push(res); return; }
    res.estado = escribir ? 'AGREGADO' : 'SE_AGREGARIA';
    ced[res.cedula] = 1; nom[nomKey(titular)] = 1;      // evita repetir dentro de la misma tanda
    nuevas.push(fila2);
    anotar.push([new Date(), cfg.nombre + ' (' + tipo + ')', titular, 'Fila agregada desde Protect (contrato ' + res.contrato + ')', '', res.cedula, 'Revisión de hojas']);
    out.items.push(res);
  });
  if (escribir && nuevas.length) {
    var colRef = cfg.colCed, vals = dest.getRange(1, colRef, dest.getMaxRows(), 1).getValues(), ultima = 1;
    for (var r = vals.length - 1; r >= 1; r--) { if (String(vals[r][0]).trim() !== '') { ultima = r + 1; break; } }
    var primera = ultima + 1;
    if (primera + nuevas.length - 1 > dest.getMaxRows()) dest.insertRowsAfter(dest.getMaxRows(), primera + nuevas.length - 1 - dest.getMaxRows());
    dest.getRange(primera, 1, nuevas.length, cfg.ancho).setValues(nuevas);
    SpreadsheetApp.flush();
    out.agregados = nuevas.length; out.filaInicial = primera;
    try {
      var lg = ssD.getSheetByName('Cambios_Clientes');
      if (!lg) { lg = ssD.insertSheet('Cambios_Clientes'); lg.appendRow(['Fecha', 'Hoja', 'Cliente', 'Dato', 'Antes', 'Después', 'Hecho por']); lg.setFrozenRows(1); }
      lg.getRange(lg.getLastRow() + 1, 1, anotar.length, 7).setValues(anotar);
    } catch (el) { out.avisoRegistro = String(el); }
  }
  return out;
}

function out_(cb, obj) {
  var j = JSON.stringify(obj);
  if (cb) return ContentService.createTextOutput(cb + '(' + j + ')')
                                .setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(j).setMimeType(ContentService.MimeType.JSON);
}

/* ============ BASE DE FASECOLDA ============ */
/* Pestaña "Codigos Fasecolda": fila 1 = encabezados; datos desde fila 2.
   Columnas: A Fasecolda · B Marca · C Línea · D Cilindraje · E Modelo · F Tipo */
function hojaFase_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(HOJA_FASECOLDA);
  if (!sh) {
    sh = ss.insertSheet(HOJA_FASECOLDA);
    sh.appendRow(['Fasecolda', 'Marca', 'Línea', 'Cilindraje', 'Modelo', 'Tipo']);
    sh.getRange(1, 1, 1, 6).setFontWeight('bold');
  }
  return sh;
}

function faseList_() {
  var sh = hojaFase_(); var last = sh.getLastRow(); if (last < 2) return [];
  var v = sh.getRange(2, 1, last - 1, 6).getValues(); var out = [];
  for (var r = 0; r < v.length; r++) {
    var f = String(v[r][0] || '').replace(/[^0-9]/g, '');
    if (!f) continue;
    out.push({
      fase: f,
      marca: String(v[r][1] || ''),
      linea: String(v[r][2] || ''),
      cil:   String(v[r][3] || ''),
      modelo:String(v[r][4] || ''),
      tipo:  String(v[r][5] || '')
    });
  }
  return out;
}

function faseBuscar_(sh, fase) {
  var last = sh.getLastRow(); if (last < 2) return 0;
  var v = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var r = 0; r < v.length; r++) {
    if (String(v[r][0] || '').replace(/[^0-9]/g, '') === fase) return r + 2;
  }
  return 0;
}

function faseSave_(p) {
  var fase = String(p.fase || '').replace(/[^0-9]/g, '');
  if (!fase) return { ok:false, error:'SIN_FASECOLDA' };
  var sh = hojaFase_();
  var row = [fase, p.marca || '', p.linea || '', p.cil || '', p.modelo || '', p.tipo || ''];
  var f = faseBuscar_(sh, fase);
  if (f > 0) { sh.getRange(f, 1, 1, 6).setValues([row]); SpreadsheetApp.flush(); return { ok:true, fila:f, actualizado:true }; }
  sh.appendRow(row); SpreadsheetApp.flush();
  return { ok:true, fila:sh.getLastRow(), nuevo:true };
}

/* ============ CONTRATOS (igual que v7) ============ */
/* Busca un N° de contrato en la columna N. Devuelve la fila si existe, o 0. */
function buscarContrato_(sh, contrato) {
  var last = sh.getLastRow(); if (last < 1) return 0;
  var vals = sh.getRange(1, 14, last, 1).getValues();      // col N = #CONTRATO
  for (var r = vals.length - 1; r >= 1; r--) if (String(vals[r][0]).trim() === contrato) return r + 1;
  return 0;
}

function getSheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var byName = ss.getSheetByName(NOMBRE_PESTANA);
  if (byName) return byName;
  var sheets = ss.getSheets();
  if (GID) for (var i = 0; i < sheets.length; i++) if (sheets[i].getSheetId() === GID) return sheets[i];
  for (var j = 0; j < sheets.length; j++) {
    var n = sheets[j].getName().toLowerCase();
    if (n.indexOf('protect') >= 0 || n.indexOf('seguim') >= 0) return sheets[j];
  }
  return sheets[0];
}

function lastRowByCol_(sh, col) {
  var vals = sh.getRange(1, col, sh.getMaxRows(), 1).getValues();
  for (var r = vals.length - 1; r >= 1; r--) if (String(vals[r][0]).trim() !== '') return r + 1;
  return 1;
}

function diagnostico() {
  var log = [];
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    log.push('Archivo: "' + ss.getName() + '"');
    ss.getSheets().forEach(function(s){ log.push('   - "' + s.getName() + '"  GID=' + s.getSheetId() + '  última fila: ' + s.getLastRow()); });
    var sh = getSheet_();
    log.push('>> Escribirá en: "' + sh.getName() + '"  |  próxima fila (col N): ' + (lastRowByCol_(sh, 14) + 1));
  } catch (e) { log.push('ERROR principal: ' + e); }
  try { SpreadsheetApp.openById(SHEET2_ID).getSheets()[0]; log.push('RC: OK'); } catch (e) { log.push('RC ERROR: ' + e); }
  try { SpreadsheetApp.openById(SHEET3_ID).getSheets()[0]; log.push('AP: OK'); } catch (e) { log.push('AP ERROR: ' + e); }
  try { var shf = hojaFase_(); log.push('Fasecolda: OK ("' + shf.getName() + '", ' + Math.max(0, shf.getLastRow()-1) + ' códigos)'); } catch (e) { log.push('Fasecolda ERROR: ' + e); }
  Logger.log(log.join('\n'));
}


/* ============ OTRO SÍ ============ */
// El cliente ya tiene su contrato en la hoja Protect: no se llena nada de nuevo. Solo se busca por el N° de contrato
// (columna N) y, al aplicar, se escribe SI en la columna U (lleva RC) y/o en la columna W (lleva AP).
function otroSiFecha_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy');
  return String(v == null ? '' : v).trim();
}
function otroSiBuscar_(p) {
  var contrato = String(p.contrato || '').trim();
  if (!contrato) return { ok:false, error:'Escribe el número de contrato.' };
  var sh = getSheet_(), fila = buscarContrato_(sh, contrato);
  if (!fila) return { ok:true, encontrado:false, contrato:contrato };
  var r = sh.getRange(fila, 1, 1, Math.max(sh.getLastColumn(), 44)).getValues()[0];
  var t = function (i) { return String(r[i] == null ? '' : r[i]).trim(); };
  return { ok:true, encontrado:true, fila:fila, datos:{
    contrato:contrato, asesor:t(1), tipoDoc:t(3), cedula:t(4), titular:t(7), fechaInicio:otroSiFecha_(r[10]), fechaFin:otroSiFecha_(r[11]),
    placa:t(12), rc:t(20).toUpperCase(), ap:t(22).toUpperCase(), estado:t(43).toUpperCase(), forma:t(19).toUpperCase(),
    dia: otroSiDiaInfo_(sh, fila)
  } };
}

// ===== OTRO SÍ: CAMBIO DEL DÍA DE PAGO DE LA CUOTA =====
// La columna se busca por su TÍTULO («Día de cobro», «Fecha de pago cuota»…), no por su posición, para no escribir en una columna equivocada.
// Solo cambia ESA celda de ESA fila, comprueba que siga diciendo lo que la pantalla mostró, y deja el registro en «Cambios_Clientes».
function otroSiColDia_(sh) {
  var ancho = sh.getLastColumn(), filas = Math.min(3, sh.getLastRow());
  if (!filas || !ancho) return { error: 'La hoja está vacía.' };
  var enc = sh.getRange(1, 1, filas, ancho).getDisplayValues(), cand = [], vistos = {};
  for (var f = 0; f < enc.length; f++) for (var c = 0; c < ancho; c++) {
    var t = String(enc[f][c] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    if (/(^| )(dia|fecha)( de)? (cobro|pago)/.test(t) && !vistos[c]) { vistos[c] = 1; cand.push({ col: c + 1, titulo: String(enc[f][c]).trim(), cobro: /cobro/.test(t) }); }
  }
  if (!cand.length) return { error: 'No encontré en la hoja Protect una columna llamada «Día de cobro» o «Fecha de pago». Dígame el título exacto.' };
  var cobro = cand.filter(function (x) { return x.cobro; });
  if (cobro.length === 1) return cobro[0];
  if (cand.length === 1) return cand[0];
  return { error: 'Hay varias columnas que podrían ser el día de cobro (' + cand.map(function (x) { return '«' + x.titulo + '»'; }).join(', ') + '). Dígame cuál es.' };
}
function otroSiDiaInfo_(sh, fila) {
  try {
    var c = otroSiColDia_(sh);
    if (c.error) return { error: c.error };
    return { col: c.col, titulo: c.titulo, valor: String(sh.getRange(fila, c.col).getDisplayValue() || '').trim() };
  } catch (x) { return { error: String(x) }; }
}
function otroSiDiaAplicar_(p) {
  var contrato = String(p.contrato || '').trim(), dia = Number(p.dia);
  if (!contrato) return { ok:false, error:'Falta el número de contrato.' };
  if (!(dia >= 1 && dia <= 31) || Math.floor(dia) !== dia) return { ok:false, error:'El día debe ser un número entero de 1 a 31.' };
  var sh = getSheet_(), fila = buscarContrato_(sh, contrato);
  if (!fila) return { ok:false, error:'No encontré el contrato ' + contrato + ' en la hoja Protect.' };
  var col = otroSiColDia_(sh);
  if (col.error) return { ok:false, error:col.error };
  var celda = sh.getRange(fila, col.col);
  if (celda.getFormula()) return { ok:false, error:'La celda «' + col.titulo + '» tiene una fórmula; no se cambia desde aquí.' };
  var antes = String(celda.getDisplayValue() || '').trim(), esperado = String(p.antes == null ? '' : p.antes).trim();
  if (antes !== esperado) return { ok:false, error:'El dato «' + col.titulo + '» ya cambió en la hoja (ahora dice «' + antes + '»). Busque de nuevo al cliente y vuelva a intentarlo.' };
  var dd = ('0' + dia).slice(-2), nuevo;
  if (/^\s*\d{1,2}\s*$/.test(antes)) nuevo = dia;                           // la celda solo trae el número
  else nuevo = dd + ' de cada mes';                                           // formato «04 de cada mes»
  if (String(nuevo) === antes) return { ok:true, sinCambios:true, fila:fila, titulo:col.titulo, antes:antes, nuevo:String(nuevo) };
  celda.setValue(nuevo);
  var ss = sh.getParent(), log = ss.getSheetByName('Cambios_Clientes');
  if (!log) { log = ss.insertSheet('Cambios_Clientes'); log.appendRow(['Fecha', 'Hoja', 'Cliente', 'Dato', 'Antes', 'Después', 'Hecho por']); log.setFrozenRows(1); }
  log.appendRow([new Date(), 'Protect (fila ' + fila + ') · Otro Sí', String(p.cliente || '').slice(0, 120), col.titulo, antes, String(nuevo), String(p.por || 'Otro Sí').slice(0, 60)]);
  SpreadsheetApp.flush();
  return { ok:true, fila:fila, titulo:col.titulo, antes:antes, nuevo:String(nuevo) };
}
function otroSiAplicar_(p) {
  var contrato = String(p.contrato || '').trim();
  if (!contrato) return { ok:false, error:'Falta el número de contrato.' };
  var rc = p.rc === '1', ap = p.ap === '1';
  if (!rc && !ap) return { ok:false, error:'Elige RC, AP o ambas.' };
  var sh = getSheet_(), fila = buscarContrato_(sh, contrato);
  if (!fila) return { ok:false, error:'No encontré el contrato ' + contrato + ' en la hoja Protect.' };
  var antes = { rc:String(sh.getRange(fila, 21).getValue() || '').trim(), ap:String(sh.getRange(fila, 23).getValue() || '').trim() };
  if (rc) sh.getRange(fila, 21).setValue('SI');     // columna U = Lleva RC
  if (ap) sh.getRange(fila, 23).setValue('SI');     // columna W = Lleva AP
  SpreadsheetApp.flush();
  return { ok:true, fila:fila, antes:antes, rc:rc, ap:ap };
}


/* ============ RECUPERAR CONTRATO ============ */
// El contrato ya no está en pantalla, pero sí en las hojas: Protect (siempre), Responsabilidad Civil y Accidentes Personales.
// Se busca por cédula, nombre, placa o N° de contrato; al elegir uno se devuelve su fila completa para volver a llenar el formulario.
function recNorm_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function recDig_(t) { return String(t == null ? '' : t).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, ''); }
function recISO_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var t = String(v == null ? '' : v).trim(), m = t.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if (m) { var d = +m[1], mo = +m[2]; if (mo > 12 && d <= 12) { var x = d; d = mo; mo = x; } return m[3] + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2); }
  return t;
}
function recFila_(arr) { return arr.map(function (v) { return (Object.prototype.toString.call(v) === '[object Date]') ? recISO_(v) : (v == null ? '' : v); }); }

function contratoBuscar_(p) {
  var q = String(p.q || '').trim();
  if (q.length < 3) return { ok:false, error:'Escribe al menos 3 letras o números.' };
  var sh = getSheet_(), last = sh.getLastRow();
  if (last < 2) return { ok:true, resultados:[] };
  var ncol = Math.max(46, sh.getLastColumn()), datos = sh.getRange(2, 1, last - 1, ncol).getValues();
  var qd = recDig_(q), soloNum = /^[\d\.\s]+$/.test(q), qn = recNorm_(q), palabras = qn.split(' ').filter(Boolean), res = [];
  for (var i = datos.length - 1; i >= 0; i--) {        // las más recientes primero
    var f = datos[i], titular = String(f[7] || '').trim(), contrato = String(f[13] || '').trim();
    if (!titular && !contrato) continue;
    var ok = false;
    if (soloNum && qd.length >= 5) ok = recDig_(f[4]).indexOf(qd) >= 0 || recDig_(f[13]) === qd;
    else {
      var nn = recNorm_(titular), todas = palabras.length > 0;
      palabras.forEach(function (w) { if (nn.indexOf(w) < 0) todas = false; });
      ok = todas || recNorm_(f[12]).replace(/ /g, '') === qn.replace(/ /g, '') || recNorm_(contrato) === qn;
    }
    if (!ok) continue;
    res.push({ fila: i + 2, contrato: contrato, titular: titular, tipoDoc: String(f[3] || ''), cedula: String(f[4] || '').trim(), placa: String(f[12] || '').trim(),
      fecha: recISO_(f[10]), forma: String(f[19] || '').trim(), rc: String(f[20] || '').trim().toUpperCase(), ap: String(f[22] || '').trim().toUpperCase(), estado: String(f[43] || '').trim().toUpperCase() });
    if (res.length >= 25) break;
  }
  return { ok:true, resultados:res };
}

function contratoSiguiente_(p) {
  var sh = getSheet_(), last = sh.getLastRow(), mx = 0, filaMx = 0, existe = null;
  var q = String(p.c || '').trim().toLowerCase();
  if (last >= 2) {
    var vals = sh.getRange(2, 14, last - 1, 1).getValues(), tit = sh.getRange(2, 8, last - 1, 1).getValues();
    for (var i = 0; i < vals.length; i++) {
      var t = String(vals[i][0] || '').trim(); if (!t) continue;
      var m = /^(\d+)/.exec(t); if (m && +m[1] > mx && +m[1] < 100000) { mx = +m[1]; filaMx = i + 2; }
      if (q && t.toLowerCase() === q) existe = { fila: i + 2, contrato: t, cliente: String(tit[i][0] || '').trim() };
    }
  }
  return { ok: true, siguiente: String(mx + 1), ultimo: String(mx), filaUltimo: filaMx, existe: existe };
}

function contratoTraer_(p) {
  var fila = Number(p.fila);
  if (!(fila >= 2)) return { ok:false, error:'Falta la fila del contrato.' };
  var sh = getSheet_(), ncol = Math.max(46, sh.getLastColumn());
  if (fila > sh.getLastRow()) return { ok:false, error:'Esa fila ya no existe en la hoja.' };
  var row = recFila_(sh.getRange(fila, 1, 1, ncol).getValues()[0]), ced = recDig_(row[4]), out = { ok:true, fila:fila, row:row, rc:null, ap:null, avisos:[] };
  function ultimaPorCedula(id, colCed, ancho) {
    var h = SpreadsheetApp.openById(id).getSheets()[0], n = h.getLastRow(); if (n < 2 || !ced) return null;
    var cs = h.getRange(1, colCed, n, 1).getValues();
    for (var r = n - 1; r >= 1; r--) if (recDig_(cs[r][0]) === ced) return recFila_(h.getRange(r + 1, 1, 1, ancho).getValues()[0]);
    return null;
  }
  try { if (String(row[20]).toUpperCase() === 'SI') out.rc = ultimaPorCedula(SHEET2_ID, 7, 27); } catch (e1) { out.avisos.push('No se pudo leer la hoja de RC: ' + e1); }
  try { if (String(row[22]).toUpperCase() === 'SI') out.ap = ultimaPorCedula(SHEET3_ID, 10, 29); } catch (e2) { out.avisos.push('No se pudo leer la hoja de AP: ' + e2); }
  return out;
}


/* ============ CARPETA DEL CLIENTE CON RC EN DRIVE ============ */
// Al guardar un contrato que lleva RC se crea (si no existe) la carpeta «Clientes RC» / <año> / <cédula>.
// Solo CREA carpetas: si ya hay una con esa cédula la usa; nunca borra, mueve ni renombra nada.
var CARPETA_RC_NOMBRE = 'Clientes RC';
var CARPETA_PROTECT_NOMBRE = 'CLIENTES-protect-motos';   // clientes SIN RC
var CARPETA_PROTECT_ID = '';   // opcional: ID de esa carpeta
var CARPETA_RC_ID = '';   // opcional: ID de la carpeta «Clientes RC» (lo que va en la URL después de /folders/). Vacío = se busca sola.
function carpetaRcBase_(conRc, soloBuscar) {
  var idC = conRc ? CARPETA_RC_ID : CARPETA_PROTECT_ID, nomC = conRc ? CARPETA_RC_NOMBRE : CARPETA_PROTECT_NOMBRE;
  if (idC) return DriveApp.getFolderById(idC);
  var it = DriveApp.getFoldersByName(nomC), mejor = null, primera = null;
  while (it.hasNext()) {
    var f = it.next(); if (!primera) primera = f;
    try { var pd = f.getParents(); if (pd.hasNext() && /protect/i.test(pd.next().getName())) { mejor = f; break; } } catch (x) {}
  }
  if (mejor || primera) return mejor || primera;
  if (soloBuscar) return null;
  var padres = null; try { padres = DriveApp.getFileById(conRc ? SHEET2_ID : SHEET_ID).getParents(); } catch (x2) {}
  var base = (padres && padres.hasNext()) ? padres.next() : DriveApp.getRootFolder();
  return base.createFolder(nomC);
}
// Palabras de un nombre sin tildes, sin números ni «(ANULADO)»: sirve para reconocer «175 Paola Andrea Agudelo Quiroz» como la misma persona que «Paola Andrea Agudelo Quiroz».
function carpetaPalabras_(t) {
  return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(anulad[oa]\)/g, ' ').replace(/[^a-zñ ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; });
}
function carpetaMismoNombre_(a, b) {
  if (a.length < 2 || b.length < 2) return false;
  var sa = a.slice().sort().join(' '), sb = b.slice().sort().join(' ');
  if (sa === sb) return true;
  var menor = a.length <= b.length ? a : b, mayor = a.length <= b.length ? b : a;   // uno contiene al otro (ej. falta el segundo apellido), mínimo 3 palabras
  return menor.length >= 3 && menor.every(function (w) { return mayor.indexOf(w) >= 0; });
}
// Antes de crear, BUSCA si el cliente ya tiene carpeta en cualquiera de las dos rutas («Clientes RC» o «CLIENTES-protect-motos») y en cualquier año
// (por cédula en el nombre de la carpeta o por el nombre del cliente). Si la encuentra, la usa; solo si no existe en ninguna la crea.
function carpetaBuscarCliente_(ced, nombre, conRc) {
  var bases = [carpetaRcBase_(conRc)], otra = null;
  try { otra = carpetaRcBase_(!conRc, true); } catch (x) {}
  if (otra) bases.push(otra);
  // 1) Memoria: la última carpeta usada para esta cédula (instantáneo). Se comprueba que siga existiendo y no esté en la papelera.
  var cache = null, kc = 'cf_' + (ced || '');
  try { cache = CacheService.getScriptCache(); } catch (x0) {}
  if (cache && ced) {
    try {
      var idc = cache.get(kc);
      if (idc) {
        var fc = DriveApp.getFolderById(idc);
        if (!fc.isTrashed()) { var rc = carpetaRutaDe_(fc, bases); if (rc) return { ok:true, id:idc, url:fc.getUrl(), nueva:false, ruta:rc.ruta, bases:bases, base:rc.base }; }
      }
    } catch (x1) {}
  }
  // 2) Búsqueda directa de Drive (una sola consulta; antes se recorrían todas las carpetas de todos los años)
  var c = carpetaCandidatas_(ced, nombre, bases, true);
  if (c.length) {
    if (cache && ced) { try { cache.put(kc, c[0].id, 21600); } catch (x2) {} }
    return { ok:true, id:c[0].id, url:c[0].url, nueva:false, ruta:c[0].ruta, bases:bases, base:c[0].base };
  }
  return { ok:false, bases:bases };
}
// Ruta «Base / Año / Carpeta» de una carpeta de cliente si está dentro de alguna de las bases; null si no.
function carpetaRutaDe_(f, bases) {
  try {
    var py = f.getParents(); if (!py.hasNext()) return null;
    var anio = py.next(); if (!/^\d{4}$/.test(anio.getName().trim())) return null;
    var pb = anio.getParents(); if (!pb.hasNext()) return null;
    var b = pb.next();
    for (var i = 0; i < bases.length; i++) if (bases[i].getId() === b.getId()) return { ruta:b.getName() + ' / ' + anio.getName() + ' / ' + f.getName(), base:bases[i], anio:anio.getName(), bi:i };
  } catch (x) {}
  return null;
}
// Carpetas de cliente que coinciden por cédula (en el nombre) o por nombre. Usa la búsqueda de Drive y luego aplica la misma regla de siempre.
// soloUna=true corta en cuanto hay una buena (la de la base preferida y el año más reciente).
function carpetaCandidatas_(ced, nombre, bases, soloUna) {
  var pal = carpetaPalabras_(nombre), q = [], vistos = {};
  function lim(w) { return String(w).replace(/[\\']/g, ''); }
  if (ced) q.push("title contains '" + lim(ced) + "'");
  String(nombre || '').split(/\s+/).filter(function (w) { return w.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '').length >= 5; })
    .sort(function (a, b) { return b.length - a.length; }).slice(0, 2).forEach(function (w) {
      var w1 = lim(w.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '')), w2 = w1.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      q.push("title contains '" + w1 + "'"); if (w2 !== w1) q.push("title contains '" + w2 + "'");
    });
  if (!q.length) return [];
  var out = [], it = DriveApp.searchFolders('trashed = false and mimeType = "application/vnd.google-apps.folder" and (' + q.join(' or ') + ')');
  var n = 0;
  while (it.hasNext() && n < 400) {
    n++;
    var sf = it.next(), id = sf.getId(); if (vistos[id]) continue; vistos[id] = 1;
    var nom = sf.getName();
    var partes = nom.split(/[^0-9A-Za-z]+/).map(function (x) { return x.replace(/^0+/, ''); });
    if (!((ced && partes.indexOf(ced) >= 0) || (pal.length && carpetaMismoNombre_(pal, carpetaPalabras_(nom))))) continue;
    var r = carpetaRutaDe_(sf, bases); if (!r) continue;
    out.push({ id:id, url:sf.getUrl(), ruta:r.ruta, base:r.base, bi:r.bi, anio:r.anio });
  }
  out.sort(function (a, b) { return (a.bi - b.bi) || (b.anio > a.anio ? 1 : (b.anio < a.anio ? -1 : 0)); });
  return out;
}
// Cada carpeta de cliente lleva su subcarpeta «Pagos» (ahí van los comprobantes de pago). Solo la CREA si falta.
function carpetaAsegurarPagos_(idCarpeta) {
  try { var c = DriveApp.getFolderById(idCarpeta), it = c.getFoldersByName('Pagos'); if (!it.hasNext()) c.createFolder('Pagos'); } catch (x) {}
}
// Recorre «Clientes RC» y «CLIENTES-protect-motos» (todos los años) y crea «Pagos» donde falte. Si se acaba el tiempo, se vuelve a ejecutar y sigue donde quedó.
function pagosCrearTodas_() {
  var ini = new Date().getTime(), revisadas = 0, creadas = 0, completo = true;
  [true, false].forEach(function (conRc) {
    var base = null; try { base = carpetaRcBase_(conRc, true); } catch (x) {}
    if (!base || !completo) return;
    var ia = base.getFolders();
    while (ia.hasNext() && completo) {
      var fa = ia.next(); if (!/^\d{4}$/.test(fa.getName().trim())) continue;
      var ic = fa.getFolders();
      while (ic.hasNext()) {
        if (new Date().getTime() - ini > 270000) { completo = false; break; }
        var cf = ic.next(); revisadas++;
        if (!cf.getFoldersByName('Pagos').hasNext()) { cf.createFolder('Pagos'); creadas++; }
      }
    }
  });
  return { ok:true, revisadas:revisadas, creadas:creadas, completo:completo };
}
// Para ejecutar a mano desde el editor de Apps Script (elija esta función y pulse Ejecutar).
function CREAR_PAGOS_EN_TODAS() { var r = pagosCrearTodas_(); Logger.log(JSON.stringify(r)); return r; }
function carpetaRcCliente_(cedula, anio, conRc, nombre) {
  var ced = String(cedula == null ? '' : cedula).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, '');
  if (!ced) return { ok:false, error:'El contrato no trae cédula; no se creó la carpeta.' };
  var f = carpetaBuscarCliente_(ced, nombre, conRc);
  if (f.ok) { carpetaAsegurarPagos_(f.id); return { ok:true, id:f.id, url:f.url, nueva:false, ruta:f.ruta }; }
  var bases = f.bases;
  var base = bases[0], ya = base.getFoldersByName(String(anio)), carpAnio = ya.hasNext() ? ya.next() : base.createFolder(String(anio));
  var nueva = carpAnio.createFolder(ced);
  carpetaAsegurarPagos_(nueva.getId());
  try { CacheService.getScriptCache().put('cf_' + ced, nueva.getId(), 21600); } catch (xc) {}
  return { ok:true, id: nueva.getId(), url: nueva.getUrl(), nueva:true, ruta: base.getName() + ' / ' + anio + ' / ' + ced };
}


/* ============ PDF DEL CONTRATO EN LA CARPETA DEL CLIENTE ============ */
// Cliente nuevo: el PDF queda dentro de su carpeta. Cliente que renueva (ya tenía carpeta): queda en la subcarpeta «Renovación <año>».
// Solo CREA (subcarpeta y archivo): si ya hay un archivo con ese nombre no lo reemplaza ni lo borra.
function doPost(e) {
  var salida;
  try {
    var b = (e && e.postData && e.postData.contents) ? JSON.parse(e.postData.contents) : {};
    if (b.token !== TOKEN) salida = { ok:false, error:'CLAVE_INCORRECTA' };
    else if (b.action === 'contrato_pdf') salida = contratoPdf_(b);
    else if (b.action === 'carpeta_revisar') salida = carpetaRevisar_(b);
    else if (b.action === 'doc_cliente_subir') salida = docClienteSubir_(b);
    else if (b.action === 'doc_cliente_subir_varios') salida = docClienteSubirVarios_(b);
    else if (b.action === 'doc_cliente_borrar') salida = docClienteBorrar_(b);
    else salida = { ok:false, error:'Acción desconocida: ' + b.action };
  } catch (err) { salida = { ok:false, error:'Error en el servidor: ' + err.message }; }
  return ContentService.createTextOutput(JSON.stringify(salida)).setMimeType(ContentService.MimeType.JSON);
}
// Solo LEE: antes de elegir «renovación» u «otra moto», muestra si la carpeta encontrada es del mismo cliente (cédula/nombre), si ya tiene su cédula y qué subcarpetas tiene.
function carpetaRevisar_(b) {
  if (!b.carpetaId) return { ok:false, error:'Falta la carpeta del cliente.' };
  var ced = recDig_(b.cedula), carp = DriveApp.getFolderById(String(b.carpetaId)), nom = carp.getName();
  var partes = nom.split(/[^0-9A-Za-z]+/).map(function (x) { return x.replace(/^0+/, ''); });
  var pal = carpetaPalabras_(b.nombre || '');
  var coincideCedula = !!ced && partes.indexOf(ced) >= 0;
  var coincideNombre = !!pal.length && carpetaMismoNombre_(pal, carpetaPalabras_(nom));
  var cedDocs = [], numOk = null, fs = carp.getFiles();
  while (fs.hasNext()) { var f = fs.next(); if (f.isTrashed()) continue; if (docTipoNombre_(f.getName()) === 'cedula') { cedDocs.push(f.getName()); var dig = recDig_(f.getName().replace(/\(\d+\)/g, '').replace(/\.[A-Za-z0-9]+$/, '')); if (dig) numOk = (numOk !== false) && dig === ced; } }
  var subs = [], it = carp.getFolders(); while (it.hasNext()) { var sf = it.next(); if (!/^pagos$/i.test(sf.getName())) subs.push(sf.getName()); }
  return { ok:true, nombreCarpeta:nom, coincideCedula:coincideCedula, coincideNombre:coincideNombre, cedulaDocs:cedDocs, cedulaNumeroOk:numOk, subcarpetas:subs };
}
function contratoPdf_(b) {
  if (!b.carpetaId) return { ok:false, error:'Falta la carpeta del cliente.' };
  if (!b.datosBase64) return { ok:false, error:'No se recibió el PDF.' };
  var carp = DriveApp.getFolderById(String(b.carpetaId)), destino = carp, sub = '';
  if (b.duplicado) {   // reintento de un contrato ya guardado: si su PDF ya está en la carpeta (o en una «Renovación»), no se crea nada nuevo
    var nom0 = String(b.nombreArchivo || 'Contrato.pdf').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!/\.pdf$/i.test(nom0)) nom0 += '.pdf';
    var cands = [carp], fi = carp.getFolders();
    while (fi.hasNext()) { var sf = fi.next(); if (/^renovaci|^moto\b/i.test(sf.getName())) cands.push(sf); }
    for (var q = 0; q < cands.length; q++) { var hit = cands[q].getFilesByName(nom0); if (hit.hasNext()) { var h0 = hit.next(); return { ok:true, yaExistia:true, url:h0.getUrl(), carpetaUrl:cands[q].getUrl(), subcarpeta: q ? cands[q].getName() : '' }; } }
  }
  if (b.subcarpeta) {   // cliente que compró OTRA moto: subcarpeta propia de esa moto («Moto 2026 - Contrato 16208»)
    sub = String(b.subcarpeta).replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    var it0 = carp.getFoldersByName(sub);
    destino = it0.hasNext() ? it0.next() : carp.createFolder(sub);
  } else if (b.renovacion) {
    sub = 'Renovación ' + String(b.anio || new Date().getFullYear());
    var it = carp.getFoldersByName(sub);
    destino = it.hasNext() ? it.next() : carp.createFolder(sub);
  }
  var nombre = String(b.nombreArchivo || 'Contrato.pdf').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/\.pdf$/i.test(nombre)) nombre += '.pdf';
  var ya = destino.getFilesByName(nombre);
  if (ya.hasNext()) { var f0 = ya.next(); return { ok:true, yaExistia:true, url: f0.getUrl(), carpetaUrl: destino.getUrl(), subcarpeta: sub }; }
  var blob = Utilities.newBlob(Utilities.base64Decode(b.datosBase64), 'application/pdf', nombre);
  var f = destino.createFile(blob);
  return { ok:true, yaExistia:false, url: f.getUrl(), carpetaUrl: destino.getUrl(), subcarpeta: sub };
}


/* ============ DOCUMENTOS DEL CLIENTE (cédula, matrícula, factura, SOAT, pedido y, si la moto es usada, matrículas anterior y nueva) ============ */
var DOCS_CLIENTE = [
  { k:'cedula',   n:'Cédula' },
  { k:'matricula',n:'Matrícula' },
  { k:'factura',  n:'Factura' },
  { k:'soat',     n:'SOAT' },
  { k:'pedido',   n:'Pedido' },
  { k:'mat_ant',  n:'Matrícula del propietario anterior', usada:true },
  { k:'mat_nueva',n:'Matrícula nueva', usada:true },
  { k:'foto_frente',n:'Foto frente' },         // moto usada o renovación
  { k:'foto_atras',n:'Foto atras' },
  { k:'foto_der',n:'Foto lado derecho' },
  { k:'foto_izq',n:'Foto lado izquierdo' },
  { k:'foto_tacometro',n:'Foto tacometro' },
  { k:'video',n:'Video moto' },                // solo renovación
  { k:'poliza_rc',n:'Póliza RC' },   // solo si el contrato lleva RC
  { k:'poliza_ap',n:'Póliza AP' },   // solo si el contrato lleva AP
  { k:'contrato', n:'Contrato', extra:true }   // se puede subir otro contrato a la carpeta (no se exige)
];
function docTipoNombre_(nombre) {
  var t = String(nombre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\bvideo\b/.test(t)) return 'video';
  if (/foto/.test(t)) {
    if (/frente|adelante/.test(t)) return 'foto_frente';
    if (/atras/.test(t)) return 'foto_atras';
    if (/derech/.test(t)) return 'foto_der';
    if (/izquierd/.test(t)) return 'foto_izq';
    if (/tacometro|kilometraje/.test(t)) return 'foto_tacometro';
  }
  if (/poliza/.test(t) && /\brc\b|responsabilidad civil/.test(t)) return 'poliza_rc';
  if (/poliza/.test(t) && /\bap\b|accidentes personales/.test(t)) return 'poliza_ap';
  if (/matri|licencia de transito|tarjeta de propiedad/.test(t)) {
    if (/anterior|propietario|previo|vendedor/.test(t)) return 'mat_ant';
    if (/nueva|nuevo/.test(t)) return 'mat_nueva';
    return 'matricula';
  }
  if (/factura/.test(t)) return 'factura';
  if (/pedido/.test(t)) return 'pedido';
  if (/soat/.test(t)) return 'soat';
  if (/cedula|\bcc\b/.test(t)) return 'cedula';
  return '';
}
// ¿La moto es usada? Se lee de la hoja Protect (columna «estado de la moto») por cédula. Solo lee.
function motoUsada_(ced) {
  var cch = null, kk = 'mu_' + ced;
  try { cch = CacheService.getScriptCache(); var cv = ced ? cch.get(kk) : null; if (cv !== null && cv !== undefined) return cv === '1'; } catch (xq) {}
  var r = motoUsadaLeer_(ced);
  try { if (cch && ced) cch.put(kk, r ? '1' : '0', 300); } catch (xw) {}
  return r;
}
function motoUsadaLeer_(ced) {
  try {
    var sh = getSheet_(), last = sh.getLastRow(); if (last < 2 || !ced) return false;
    var v = sh.getRange(2, 1, last - 1, 30).getValues(), usada = false;
    for (var i = 0; i < v.length; i++) if (recDig_(v[i][4]) === ced) usada = /usad/i.test(String(v[i][29] || ''));
    return usada;   // si tiene varios contratos, vale el más reciente
  } catch (x) { return false; }
}
// Subcarpeta de una moto («Moto <año> - Contrato <n.º>») dentro de la carpeta del cliente; null si no existe. Solo busca.
function subMotoPorContrato_(carp, contrato) {
  var c = String(contrato || '').trim(); if (!c) return null;
  var re = new RegExp('^moto\\b.*contrato\\s*' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i'), it = carp.getFolders();
  while (it.hasNext()) { var f = it.next(); if (re.test(f.getName())) return f; }
  return null;
}
// Beneficiario de cada contrato. Hoja «Beneficiarios» (Fecha, Contrato, Cédula, Cliente, Beneficiario, Tipo doc., Identificación, Por): solo se agregan filas; la última de cada contrato manda.
function beneficiarioGuardar_(p) {
  var nombre = String(p.nombre || '').trim();
  if (!p.contrato || !nombre) return { ok:false, error:'Falta el contrato o el nombre del beneficiario.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok:false, error:'El sistema está ocupado, intenta de nuevo.' };
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), h = ss.getSheetByName('Beneficiarios');
    if (!h) { h = ss.insertSheet('Beneficiarios'); h.appendRow(['Fecha', 'Contrato', 'Cédula', 'Cliente', 'Beneficiario', 'Tipo doc.', 'Identificación', 'Por']); h.setFrozenRows(1); }
    h.appendRow([new Date(), "'" + String(p.contrato).trim(), "'" + recDig_(p.cedula), String(p.cliente || ''), nombre, String(p.tipo || 'Cc'), "'" + String(p.id || '').trim(), String(p.por || '')]);
    return { ok:true };
  } finally { lock.releaseLock(); }
}
function beneficiarioLeer_(p) {
  var c = String(p.contrato || '').trim(), out = { ok:true, encontrado:false };
  try {
    var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Beneficiarios'); if (!h || h.getLastRow() < 2) return out;
    var v = h.getRange(2, 1, h.getLastRow() - 1, 7).getValues();
    for (var i = v.length - 1; i >= 0; i--) if (String(v[i][1]).trim() === c) return { ok:true, encontrado:true, nombre:String(v[i][4]), tipo:String(v[i][5]), id:String(v[i][6]) };
  } catch (err) {}
  return out;
}
// Marcas «ya está» de documentos. Hoja «Docs_Marcados» (solo se agregan filas; la última de cada cédula+contrato+documento manda).
function docMarcar_(p) {
  var ced = recDig_(p.cedula), doc = String(p.doc || ''), ok = false;
  for (var i = 0; i < DOCS_CLIENTE.length; i++) if (DOCS_CLIENTE[i].k === doc) ok = true;
  if (!ced || !ok) return { ok:false, error:'Datos no válidos.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok:false, error:'El sistema está ocupado, intenta de nuevo.' };
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), h = ss.getSheetByName('Docs_Marcados');
    if (!h) { h = ss.insertSheet('Docs_Marcados'); h.appendRow(['Fecha', 'Cédula', 'Contrato', 'Documento', 'Marcado', 'Por']); h.setFrozenRows(1); }
    h.appendRow([new Date(), "'" + ced, "'" + String(p.contrato || ''), doc, p.valor === 'SI' ? 'SI' : 'NO', String(p.por || '')]);
    return { ok:true };
  } finally { lock.releaseLock(); }
}
function marcasDocs_(ced, contrato) {
  var out = {};
  try {
    var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Docs_Marcados'); if (!h || h.getLastRow() < 2) return out;
    h.getRange(2, 1, h.getLastRow() - 1, 5).getValues().forEach(function (r) {
      if (recDig_(r[1]) === ced && String(r[2]).trim() === String(contrato || '').trim()) out[String(r[3])] = (String(r[4]) === 'SI');
    });
  } catch (err) {}
  var res = {}; for (var k in out) if (out[k]) res[k] = true;
  return res;
}
// Todas las carpetas que parecen ser de este cliente (por cédula o por nombre), para avisar si hay más de una. Solo lectura.
function carpetasDelCliente_(ced, nombre) {
  var bases = [];
  [true, false].forEach(function (rc) { try { var b = carpetaRcBase_(rc, true); if (b) bases.push(b); } catch (x) {} });
  return carpetaCandidatas_(ced, nombre, bases, false).slice(0, 8).map(function (c) { return { id:c.id, url:c.url, ruta:c.ruta }; });
}
function docsClienteEstado_(p) {
  var ced = recDig_(p.cedula), nombre = String(p.nombre || '');
  if (!ced) return { ok:false, error:'Falta la cédula.' };
  var f = carpetaBuscarCliente_(ced, nombre, true), usada = motoUsada_(ced), docs = {};
  if (!f.ok) return { ok:true, marcados:marcasDocs_(ced, p.contrato), encontrada:false, usada:usada, docs:docs };
  var principal = DriveApp.getFolderById(f.id), sm = subMotoPorContrato_(principal, p.contrato);
  var folders = [principal], it = principal.getFolders();
  if (sm) folders = [principal, sm];   // contrato de «otra moto»: sus documentos están en su subcarpeta; de la principal solo vale la cédula (no se pide dos veces)
  else while (it.hasNext()) { var sub = it.next(); if (/^renovaci/i.test(sub.getName())) folders.push(sub); }   // también se miran las subcarpetas «Renovación»
  var todos = [], renov = false, reContrato = p.contrato ? new RegExp('^contrato\\s+' + String(p.contrato).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$)', 'i') : null;
  folders.forEach(function (fo, ix) {
    var fs = fo.getFiles(), subn = ix === 0 ? '' : fo.getName();
    while (fs.hasNext()) {
      var file = fs.next(); if (file.isTrashed()) continue;
      var t = docTipoNombre_(file.getName());
      if (!sm && ix > 0 && reContrato && reContrato.test(file.getName())) renov = true;   // su contrato está dentro de «Renovación <año>»
      if (sm && ix === 0 && t !== 'cedula') continue;
      var ms = file.getLastUpdated().getTime();
      var info = { id:file.getId(), nombre:file.getName(), url:file.getUrl(), t:ms, sub:subn, carpeta:fo.getName(), fecha:Utilities.formatDate(file.getLastUpdated(), Session.getScriptTimeZone(), 'dd/MM/yyyy') };
      todos.push(info);
      if (t && (!docs[t] || ms > docs[t].t)) docs[t] = info;
    }
  });
  // «otros»: todo lo que no es el documento vigente de cada tipo (contratos, versiones anteriores, otros archivos)
  var vigentes = {}; for (var k in docs) vigentes[docs[k].id] = 1;
  var otros = todos.filter(function (x) { return !vigentes[x.id]; }).sort(function (a, b) { return b.t - a.t; });
  return { ok:true, carpetas:(p.todas === '1' ? carpetasDelCliente_(ced, nombre) : []), carpetaPrincipal:f.ruta, marcados:marcasDocs_(ced, p.contrato), encontrada:true, url:(sm ? sm.getUrl() : f.url), ruta:f.ruta + (sm ? ' / ' + sm.getName() : ''), usada:usada, docs:docs, otros:otros, subcarpeta:(sm ? sm.getName() : ''), renov:renov };
}
// Sube un documento a la carpeta del cliente (si no tiene carpeta, la crea). Nunca borra ni reemplaza: si ya hay uno igual, el nuevo queda como «(2)».
function docClienteSubir_(b) {
  var ced = recDig_(b.cedula), nombre = String(b.nombre || ''), def = null;
  for (var i = 0; i < DOCS_CLIENTE.length; i++) if (DOCS_CLIENTE[i].k === b.doc) def = DOCS_CLIENTE[i];
  if (!ced) return { ok:false, error:'Falta la cédula.' };
  if (!def) return { ok:false, error:'Documento no válido.' };
  if (!b.datosBase64) return { ok:false, error:'No se recibió el archivo.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok:false, error:'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var f = carpetaBuscarCliente_(ced, nombre, true), carp, creada = false;
    if (f.ok) carp = DriveApp.getFolderById(f.id);
    else {
      var cr = carpetaRcCliente_(ced, String(new Date().getFullYear()), !!b.conRc, nombre);
      if (!cr.ok) return { ok:false, error:cr.error };
      carp = DriveApp.getFolderById(cr.id); creada = !!cr.nueva;
    }
    if (b.contrato && def.k !== 'cedula') { var smu = subMotoPorContrato_(carp, b.contrato); if (smu) carp = smu; }   // «otra moto»: los documentos de esa moto van a su subcarpeta (la cédula queda en la principal)
    var ext = (String(b.nombreArchivo || '').match(/\.[a-zA-Z0-9]+$/) || [''])[0] || '.jpg';
    var base = def.n + ' ' + ced, nom = base + ext, n = 1;
    while (carp.getFilesByName(nom).hasNext()) { n++; nom = base + ' (' + n + ')' + ext; }
    var blob = Utilities.newBlob(Utilities.base64Decode(b.datosBase64), String(b.tipoMime || 'image/jpeg'), nom);
    var archivo = carp.createFile(blob);
    try { // Registro: una fila por documento subido (pestaña nueva; no toca las demás)
      var ss = SpreadsheetApp.openById(SHEET_ID), lg = ss.getSheetByName('Documentos_Clientes');
      if (!lg) { lg = ss.insertSheet('Documentos_Clientes'); lg.appendRow(['Fecha', 'Cédula', 'Cliente', 'Documento', 'Archivo', 'Enlace', 'Carpeta', 'Subido por']); lg.setFrozenRows(1); }
      lg.appendRow([new Date(), ced, nombre, def.n, nom, archivo.getUrl(), carp.getUrl(), String(b.subidoPor || '')]);
    } catch (x) {}
    return { ok:true, url:archivo.getUrl(), nombre:nom, carpetaUrl:carp.getUrl(), carpetaCreada:creada, repetido:n > 1 };
  } catch (err) { return { ok:false, error:'No se pudo subir: ' + err.message };
  } finally { lock.releaseLock(); }
}


// Sube VARIOS documentos de una sola vez (un solo viaje: una sola búsqueda de carpeta, un solo registro en la hoja). Igual que docClienteSubir_: nunca borra ni reemplaza.
function docClienteSubirVarios_(b) {
  var t0 = new Date().getTime(), ced = recDig_(b.cedula), nombre = String(b.nombre || ''), items = b.items || [];
  if (!ced) return { ok:false, error:'Falta la cédula.' };
  if (!items.length) return { ok:false, error:'No se recibió ningún archivo.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { ok:false, error:'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var f = carpetaBuscarCliente_(ced, nombre, true), carp, creada = false;
    if (f.ok) carp = DriveApp.getFolderById(f.id);
    else {
      var cr = carpetaRcCliente_(ced, String(new Date().getFullYear()), !!b.conRc, nombre);
      if (!cr.ok) return { ok:false, error:cr.error };
      carp = DriveApp.getFolderById(cr.id); creada = !!cr.nueva;
    }
    var smu = null; if (b.contrato) smu = subMotoPorContrato_(carp, b.contrato);
    var res = [], filas = [];
    items.forEach(function (it) {
      try {
        var def = null; for (var i = 0; i < DOCS_CLIENTE.length; i++) if (DOCS_CLIENTE[i].k === it.doc) def = DOCS_CLIENTE[i];
        if (!def) { res.push({ doc:it.doc, ok:false, error:'Documento no válido.' }); return; }
        if (!it.datosBase64) { res.push({ doc:it.doc, ok:false, error:'No se recibió el archivo.' }); return; }
        var dest = (smu && def.k !== 'cedula') ? smu : carp;
        var ext = (String(it.nombreArchivo || '').match(/\.[a-zA-Z0-9]+$/) || [''])[0] || '.jpg';
        var base = def.n + ' ' + ced, nom = base + ext, n = 1;
        while (dest.getFilesByName(nom).hasNext()) { n++; nom = base + ' (' + n + ')' + ext; }
        var archivo = dest.createFile(Utilities.newBlob(Utilities.base64Decode(it.datosBase64), String(it.tipoMime || 'image/jpeg'), nom));
        res.push({ doc:it.doc, ok:true, url:archivo.getUrl(), nombre:nom, repetido:n > 1 });
        filas.push([new Date(), ced, nombre, def.n, nom, archivo.getUrl(), dest.getUrl(), String(b.subidoPor || '')]);
      } catch (e1) { res.push({ doc:it.doc, ok:false, error:String(e1.message || e1) }); }
    });
    if (filas.length) {
      try {
        var ss = SpreadsheetApp.openById(SHEET_ID), lg = ss.getSheetByName('Documentos_Clientes');
        if (!lg) { lg = ss.insertSheet('Documentos_Clientes'); lg.appendRow(['Fecha', 'Cédula', 'Cliente', 'Documento', 'Archivo', 'Enlace', 'Carpeta', 'Subido por']); lg.setFrozenRows(1); }
        lg.getRange(lg.getLastRow() + 1, 1, filas.length, 8).setValues(filas);
      } catch (x) {}
    }
    return { ok:true, resultados:res, carpetaUrl:carp.getUrl(), carpetaCreada:creada, ms:new Date().getTime() - t0 };
  } catch (err) { return { ok:false, error:'No se pudo subir: ' + err.message };
  } finally { lock.releaseLock(); }
}

// Borrar un archivo de la carpeta del cliente (lo pidió la dueña). NO es definitivo: el archivo va a la PAPELERA de Drive y se puede recuperar.
// Solo borra archivos que estén dentro de la carpeta de ESE cliente (o de su subcarpeta «Renovación»). Nunca borra carpetas. Queda anotado en «Documentos_Clientes».
function docClienteBorrar_(b) {
  var ced = recDig_(b.cedula), nombre = String(b.nombre || '');
  if (!ced) return { ok:false, error:'Falta la cédula.' };
  if (!b.archivoId) return { ok:false, error:'Falta el archivo.' };
  var f = carpetaBuscarCliente_(ced, nombre, true);
  if (!f.ok) return { ok:false, error:'No se encontró la carpeta de este cliente.' };
  var raiz = DriveApp.getFolderById(f.id), file;
  try { file = DriveApp.getFileById(String(b.archivoId)); } catch (x) { return { ok:false, error:'No se encontró el archivo.' }; }
  var dentro = false, ps = file.getParents();
  while (ps.hasNext()) {
    var pa = ps.next();
    if (pa.getId() === raiz.getId()) dentro = true;
    else { var pp = pa.getParents(); while (pp.hasNext()) if (pp.next().getId() === raiz.getId() && /^renovaci/i.test(pa.getName())) dentro = true; }
  }
  if (!dentro) return { ok:false, error:'Ese archivo no está en la carpeta de este cliente; no se borra.' };
  var nom = file.getName();
  file.setTrashed(true);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), lg = ss.getSheetByName('Documentos_Clientes');
    if (!lg) { lg = ss.insertSheet('Documentos_Clientes'); lg.appendRow(['Fecha', 'Cédula', 'Cliente', 'Documento', 'Archivo', 'Enlace', 'Carpeta', 'Subido por']); lg.setFrozenRows(1); }
    lg.appendRow([new Date(), ced, nombre, 'BORRADO (a la papelera)', nom, file.getUrl(), raiz.getUrl(), String(b.subidoPor || '')]);
  } catch (x2) {}
  return { ok:true, nombre:nom };
}

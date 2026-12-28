/**
 * PROTECT MOTOS — CONECTOR ÚNICO (un solo Apps Script para todo el sistema)  ·  versión unico-1
 *
 * Reúne, sin cambiarlos, los conectores de Cobros, CRM, Clientes OMS, SOAT, Contratos y Conciliación.
 * Cada uno conserva su clave (token), sus acciones y sus respuestas: el sistema web sigue llamando igual,
 * solo que ahora TODOS los módulos usan la MISMA URL. El enrutador mira la clave y entrega la petición al conector correcto.
 *
 * ARCHIVO GENERADO por conectores/unico/construir.py — no lo edite a mano; si algún conector cambia, vuelva a generarlo.
 * Publicar como Aplicación web:  Ejecutar como: Yo  ·  Quién tiene acceso: Cualquier usuario.
 * Primera vez: ejecute la función AUTORIZAR_TODO una vez para dar los permisos (hojas y Drive).
 */
var UNICO_VERSION = 'unico-1';

// ========================================================================
// MÓDULO: PM_Cobros  (origen: conectores/cobros/Codigo_cobros.gs)
// ========================================================================
var PM_Cobros = (function () {
/**
 * PROTECT MOTOS — Conector de Cobros
 * Publicar como Aplicación web (Implementar > Nueva implementación > Aplicación web).
 * Acceso: "Cualquier usuario" (para que el HTML por file:// pueda llamarlo por JSONP).
 * Ejecutar como: "Yo" (el dueño de la hoja).
 */

// ==================== CONFIGURACIÓN ====================
var TOKEN = 'PM-COBROS-2026';
var SHEET_ID = '1WMR0VhNg6apQa5BPg4bFoRbMqJNdQQ9f3UdlA2fKb04';
var HOJA_SEGUIMIENTO = 'Protect';
var HOJA_PAGOS = 'Pagos';
var HOJA_GESTIONES = 'Gestiones';

var COL = {
  ASESOR: 2,
  CEDULA: 5,
  CLIENTE: 8,
  FECHA: 11,        // Fecha de firma
  FIN: 12,           // Fecha de vencimiento de la póliza
  PLACA: 13,
  CONTRATO: 14,      // N° de contrato (clave única)
  VALOR_PROTECT: 15, // Valor total financiado
  VALOR_CUOTA: 17,
  PLAZO: 18,
  FORMA: 20,         // CONTADO | FINANCIADO
  CELULAR: 31,
  CORREO: 32,
  DIRECCION: 33,
  ESTADO_CLIENTE: 44 // ACTIVO | CANCELADO | FINALIZADO (columna AR)
};

var FILA_INICIO_DATOS = 2; // fila 1 = encabezados

// Hojas de Google de las pólizas: Responsabilidad Civil (RC) y Accidentes Personales (AP)
var SHEET_RC_ID = '1x8yZENs-5gGhT64CPStTuBa_YHQtCM89W5o7t0hSNB8';
var SHEET_AP_ID = '1RopIZryAegrNvSdLQK5KdLjDA_sqvme4SMG11g8b4ck';
// RC: cédula G (7), número B (2), nombre E (5), fecha fin J (10) «Fecha_Fin»
// AP: cédula J (10), número A (1), nombre D (4), fecha fin L (12) «Fecha Fin Vigencia»
var VIG_CFG = {
  RC: { id: SHEET_RC_ID, colCed: 7, colNum: 2, colNom: 5, nNom: 1, colFin: 10, nombre: 'Responsabilidad Civil' },
  AP: { id: SHEET_AP_ID, colCed: 10, colNum: 1, colNom: 4, nNom: 3, colFin: 12, nombre: 'Accidentes Personales' }
};

// Columnas que se agregan solas al final de la hoja Protect la primera vez que se cancela un cliente
var ENC_FECHA_CANCELACION = 'Fecha de cancelación';
var ENC_MOTIVO_CANCELACION = 'Motivo de cancelación';   // Solicitud del cliente | Dejó de pagar | Venció sin renovar

// Devuelve el número de columna (1, 2, 3…) que tiene ese título en la fila 1; si no existe y crear=true, la crea al final.
function columnaPorEncabezado(hoja, titulo, crear) {
  var ult = Math.max(hoja.getLastColumn(), 1);
  var enc = hoja.getRange(1, 1, 1, ult).getValues()[0];
  var buscado = String(titulo).trim().toLowerCase();
  for (var i = 0; i < enc.length; i++) {
    if (String(enc[i] || '').trim().toLowerCase() === buscado) return i + 1;
  }
  if (!crear) return 0;
  var col = ult + 1;
  hoja.getRange(1, col).setValue(titulo);
  return col;
}

// Encabezados exactos de la hoja "Pagos" (columnas A-H)
var ENCABEZADOS_PAGOS = [
  'Fecha de pago', 'N° contrato', 'Cédula', 'Cliente',
  'N° de cuota', 'Valor pagado', 'Comprobante / nota', 'Registrado por'
];

// Encabezados exactos de la hoja "Gestiones" (columnas A-F)
var ENCABEZADOS_GESTIONES = [
  'Fecha de gestión', 'N° contrato', 'Cédula', 'Cliente', 'Acción', 'Registrado por'
];

// Carpeta de Drive donde se guardan las capturas de los comprobantes de
// pago. Se crea sola la primera vez que se sube un comprobante.
var CARPETA_COMPROBANTES = 'Comprobantes de pago';

// ==================== PUNTO DE ENTRADA (GET) ====================
function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var callback = params.callback;
  var salida;

  try {
    if (params.token !== TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      var accion = params.action || 'datos';
      if (accion === 'datos') {
        salida = accionDatos();
      } else if (accion === 'registrarPago') {
        salida = accionRegistrarPago(params);
      } else if (accion === 'corregirCuota') {
        salida = accionCorregirCuota(params);
      } else if (accion === 'estado') {
        salida = accionCambiarEstado(params);
      } else if (accion === 'registrarGestion') {
        salida = accionRegistrarGestion(params);
      } else if (accion === 'vigencias') {
        salida = accionVigencias();
      } else if (accion === 'maestro_leer') {
        salida = accionMaestroLeer(params);
      } else if (accion === 'maestro_guardar') {
        salida = accionMaestroGuardar(params);
      } else {
        salida = { ok: false, error: 'Acción desconocida: ' + accion };
      }
    }
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }

  return responder(salida, callback);
}

// ==================== PUNTO DE ENTRADA (POST) ====================
// Solo se usa para subir la imagen del comprobante de pago: por su tamaño
// no cabe en una URL de GET/JSONP como las demás acciones.
function doPost(e) {
  var salida;
  try {
    var body = (e && e.postData && e.postData.contents) ? JSON.parse(e.postData.contents) : {};
    if (body.token !== TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else if (body.action === 'subirComprobante') {
      salida = accionSubirComprobante(body);
    } else if (body.action === 'pagoSoatRegistrar') {
      salida = accionPagoSoatRegistrar(body);
    } else {
      salida = { ok: false, error: 'Acción desconocida: ' + body.action };
    }
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }
  return responder(salida, null);
}

function responder(objeto, callback) {
  var json = JSON.stringify(objeto);
  if (callback) {
    return ContentService
      .createTextOutput(callback + '(' + json + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

// ==================== ACCIÓN: DATOS ====================
function accionDatos() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var hojaSeg = hojaSeguimiento(ss);
  var hojaPagos = ss.getSheetByName(HOJA_PAGOS);
  var hojaGestiones = ss.getSheetByName(HOJA_GESTIONES);

  var contratos = leerContratos(hojaSeg);
  var pagos = leerPagos(hojaPagos);
  var gestiones = leerGestiones(hojaGestiones);

  return { ok: true, contratos: contratos, pagos: pagos, gestiones: gestiones };
}

function leerContratos(hoja) {
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < FILA_INICIO_DATOS) return [];

  var ultimaCol = hoja.getLastColumn();
  var datos = hoja.getRange(FILA_INICIO_DATOS, 1, ultimaFila - FILA_INICIO_DATOS + 1, ultimaCol).getValues();
  var colFC = columnaPorEncabezado(hoja, ENC_FECHA_CANCELACION, false);
  var colMC = columnaPorEncabezado(hoja, ENC_MOTIVO_CANCELACION, false);

  var resultado = [];
  for (var i = 0; i < datos.length; i++) {
    var fila = datos[i];
    var contrato = String(fila[COL.CONTRATO - 1] || '').trim();
    var cliente = String(fila[COL.CLIENTE - 1] || '').trim();
    if (!contrato && !cliente) continue; // fila vacía

    resultado.push({
      asesor: String(fila[COL.ASESOR - 1] || ''),
      cedula: String(fila[COL.CEDULA - 1] || ''),
      cliente: cliente,
      fechaFirma: formatoFecha(fila[COL.FECHA - 1]),
      fechaFirmaISO: formatoISO(fila[COL.FECHA - 1]),
      fin: formatoFecha(fila[COL.FIN - 1]),
      finISO: formatoISO(fila[COL.FIN - 1]),
      placa: String(fila[COL.PLACA - 1] || ''),
      contrato: contrato,
      valorProtect: Number(fila[COL.VALOR_PROTECT - 1] || 0),
      valorCuota: Number(fila[COL.VALOR_CUOTA - 1] || 0),
      plazo: Number(fila[COL.PLAZO - 1] || 0),
      promocion: /^\s*promoci/i.test(String(fila[COL.PLAZO - 1] || '')),   // venta de Recuperación (solo RC/AP): la comisión sale de Recuperación
      forma: String(fila[COL.FORMA - 1] || '').trim().toUpperCase(),
      celular: String(fila[COL.CELULAR - 1] || ''),
      correo: String(fila[COL.CORREO - 1] || ''),
      direccion: String(fila[COL.DIRECCION - 1] || ''),
      estado: String(fila[COL.ESTADO_CLIENTE - 1] || '').trim().toUpperCase(),
      fechaCancelacion: colFC ? formatoFecha(fila[colFC - 1]) : '',
      valorCaja: valorCajaP_(fila[15]),   // columna P: valor pagado a Dugo Motos
      fechaCancelacionISO: colFC ? formatoISO(fila[colFC - 1]) : '',
      motivoCancelacion: colMC ? String(fila[colMC - 1] || '').trim() : ''
    });
  }
  return resultado;
}

// «Comprobante» (G), «nota» (H) y «Registrado por» (I): las filas de siempre dejaron el nombre de quien registró («kelli») bajo «nota» y nada en «Registrado por».
// Aquí se acomodan al leer: el nombre corto va como «registrado por» y el texto largo como nota/comprobante. No se cambia nada en la hoja.
function notaYRegistro_(fila, cCom, cNota, cReg) {
  var g = String(fila[cCom] || '').trim(), h = cNota >= 0 ? String(fila[cNota] || '').trim() : '', r = String(fila[cReg] || '').trim();
  if (!r && h && g && h.length <= 30 && !/http|·|:/.test(h) && !/\d{4,}/.test(h)) { r = h; h = ''; }
  var nota = g; if (h && g.indexOf(h) < 0) nota = g ? g + ' · ' + h : h;
  return { nota: nota, registradoPor: r };
}

function leerPagos(hoja) {
  if (!hoja) return [];
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < 2) return [];

  var anc = Math.min(Math.max(hoja.getLastColumn(), 8), 12);
  var datos = hoja.getRange(2, 1, ultimaFila - 1, anc).getValues();
  var encP = hoja.getRange(1, 1, 1, anc).getValues()[0].map(function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); });
  var cCom = -1, cNota = -1, cReg = -1, cBan = -1;
  for (var h = 0; h < encP.length; h++) { if (cCom < 0 && /^comprobante/.test(encP[h])) cCom = h; if (cNota < 0 && /^nota/.test(encP[h])) cNota = h; if (cReg < 0 && /^registr/.test(encP[h])) cReg = h; if (cBan < 0 && encP[h] === 'crucebanco') cBan = h; }
  if (cCom < 0) cCom = 6; if (cNota < 0 || cNota === cCom) cNota = -1; if (cReg < 0) cReg = 7;
  var resultado = [];
  for (var i = 0; i < datos.length; i++) {
    var fila = datos[i];
    var contrato = String(fila[1] || '').trim();
    if (!contrato) continue;
    var nr = notaYRegistro_(fila, cCom, cNota, cReg);
    resultado.push({
      cruceBanco: cBan >= 0 ? String(fila[cBan] || '').trim() : '',
      fila: i + 2,
      fechaPago: formatoFecha(fila[0]),
      fechaPagoISO: formatoISO(fila[0]),
      contrato: contrato,
      cedula: String(fila[2] || ''),
      cliente: String(fila[3] || ''),
      cuota: String(fila[4] || ''),
      valorPagado: Number(fila[5] || 0),
      nota: nr.nota,
      registradoPor: nr.registradoPor
    });
  }
  return resultado;
}

function leerGestiones(hoja) {
  if (!hoja) return [];
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < 2) return [];

  var datos = hoja.getRange(2, 1, ultimaFila - 1, 6).getValues();
  var resultado = [];
  for (var i = 0; i < datos.length; i++) {
    var fila = datos[i];
    var contrato = String(fila[1] || '').trim();
    if (!contrato) continue;
    resultado.push({
      fechaGestion: formatoFecha(fila[0]),
      fechaGestionISO: formatoISO(fila[0]),
      contrato: contrato,
      cedula: String(fila[2] || ''),
      cliente: String(fila[3] || ''),
      accion: String(fila[4] || ''),
      registradoPor: String(fila[5] || '')
    });
  }
  return resultado;
}

// ==================== ACCIÓN: REGISTRAR GESTIÓN DE COBRO ====================
// Marca que hoy ya se contactó al cliente ("YA COBRÉ HOY"). No cambia el
// estado del cliente ni registra ningún pago — solo queda el registro de
// que se hizo la gestión, para que no vuelva a salir en la lista de hoy.
function accionRegistrarGestion(params) {
  var contrato = String(params.contrato || '').trim();
  var cedula = String(params.cedula || '').trim();
  var cliente = String(params.cliente || '').trim();
  var registradoPor = String(params.registradoPor || '').trim();
  var accion = String(params.accion || '').trim() || 'Cobro realizado';

  if (!contrato) return { ok: false, error: 'Falta el número de contrato.' };

  var lock = LockService.getScriptLock();
  var exito = lock.tryLock(15000);
  if (!exito) {
    return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  }

  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var hojaGestiones = ss.getSheetByName(HOJA_GESTIONES);
    if (!hojaGestiones) {
      hojaGestiones = ss.insertSheet(HOJA_GESTIONES);
      hojaGestiones.appendRow(ENCABEZADOS_GESTIONES);
    }

    hojaGestiones.appendRow([new Date(), contrato, cedula, cliente, accion, registradoPor]);

    return { ok: true, mensaje: 'Gestión registrada correctamente.' };
  } catch (err) {
    return { ok: false, error: 'No se pudo registrar la gestión: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

// ==================== ACCIÓN: REGISTRAR PAGO ====================

// Lee un valor escrito a la colombiana: «92.500» = 92500 (el punto es de miles), «92,5» = 92.5
function valorCOP_(v) {
  if (typeof v === 'number') return v;
  var t = String(v == null ? '' : v).replace(/[^0-9.,]/g, '');
  if (!t) return 0;
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, '');
  else if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else t = t.replace(/,/g, '');
  return Number(t) || 0;
}
function accionRegistrarPago(params) {
  var contrato = String(params.contrato || '').trim();
  var cedula = String(params.cedula || '').trim();
  var cliente = String(params.cliente || '').trim();
  var cuota = String(params.cuota || '').trim();
  var valor = valorCOP_(params.valor);
  var nota = String(params.nota || '').trim();
  var registradoPor = String(params.registradoPor || '').trim();
  var fechaTexto = String(params.fecha || '').trim(); // esperado d/m/aaaa o yyyy-mm-dd

  if (!contrato) return { ok: false, error: 'Falta el número de contrato.' };
  if (!cuota) return { ok: false, error: 'Falta el número de cuota.' };
  if (!valor || valor <= 0) return { ok: false, error: 'El valor pagado debe ser mayor a 0.' };

  var fechaPago = parsearFecha(fechaTexto) || new Date();

  var lock = LockService.getScriptLock();
  var exito = lock.tryLock(15000);
  if (!exito) {
    return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  }

  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var hojaPagos = ss.getSheetByName(HOJA_PAGOS);
    if (!hojaPagos) {
      hojaPagos = ss.insertSheet(HOJA_PAGOS);
      hojaPagos.appendRow(ENCABEZADOS_PAGOS);
    }

    // Cada dato va bajo el título de su columna (la hoja tiene «Comprobante», «nota» y «Registrado por»); si no hay títulos, el orden de siempre.
    var ancP = Math.max(hojaPagos.getLastColumn(), 8), encW = hojaPagos.getRange(1, 1, 1, ancP).getValues()[0].map(function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); });
    var ixW = function (re, def) { for (var j = 0; j < encW.length; j++) { if (re.test(encW[j])) return j; } return def; };
    var filaW = []; for (var qw = 0; qw < ancP; qw++) filaW.push('');
    filaW[0] = fechaPago; filaW[1] = contrato; filaW[2] = cedula; filaW[3] = cliente; filaW[4] = cuota; filaW[5] = valor;
    filaW[ixW(/^comprobante/, 6)] = nota; filaW[ixW(/^registr/, 7)] = registradoPor;
    hojaPagos.appendRow(filaW);

    // Si con este pago el cliente financiado completó todas las cuotas, marcar FINALIZADO.
    var finalizado = false;
    var hojaSeg = hojaSeguimiento(ss);
    var infoContrato = buscarFilaContrato(hojaSeg, contrato);
    if (infoContrato) {
      var forma = String(infoContrato.fila[COL.FORMA - 1] || '').trim().toUpperCase();
      var plazo = Number(infoContrato.fila[COL.PLAZO - 1] || 0);
      var estadoActual = String(infoContrato.fila[COL.ESTADO_CLIENTE - 1] || '').trim().toUpperCase();

      if (forma === 'FINANCIADO' && estadoActual === 'ACTIVO' && plazo > 0) {
        // La cuota 1 se paga al firmar y nunca queda registrada en "Pagos",
        // así que se suma como ya pagada al comparar contra el plazo.
        var cuotasPagadas = contarCuotasPagadas(hojaPagos, contrato, plazo) + 1;
        if (cuotasPagadas >= plazo) {
          hojaSeg.getRange(infoContrato.numeroFila, COL.ESTADO_CLIENTE).setValue('FINALIZADO');
          finalizado = true;
        }
      }
    }

    return { ok: true, mensaje: 'Pago registrado correctamente.', finalizado: finalizado };
  } catch (err) {
    return { ok: false, error: 'No se pudo registrar el pago: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

// ==================== PAGO DE SOAT EN LA HOJA «PAGOS» ====================
// Cuando una consignación de SOAT fue por CUENTA BANCARIA se anota también en «Pagos» (solo agrega una fila; no toca nada más).
// Contrato = «SOAT-<placa>», cuota = «SOAT». Si ya hay una fila igual (mismo contrato, fecha, valor y comprobante) no la repite.
function accionPagoSoatRegistrar(b) {
  var placa = String(b.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var valor = valorCOP_(b.valor);
  if (!placa) return { ok: false, error: 'Falta la placa del SOAT.' };
  if (!valor || valor <= 0) return { ok: false, error: 'El valor debe ser mayor a 0.' };
  var fechaPago = parsearFecha(String(b.fecha || '').trim()) || new Date();
  var comp = String(b.comprobante || '').trim();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), hoja = ss.getSheetByName(HOJA_PAGOS);
    if (!hoja) { hoja = ss.insertSheet(HOJA_PAGOS); hoja.appendRow(ENCABEZADOS_PAGOS); }
    var contrato = 'SOAT-' + placa, ancho = Math.max(hoja.getLastColumn(), 8), last = hoja.getLastRow();
    var tz = Session.getScriptTimeZone(), fTxt = Utilities.formatDate(fechaPago, tz, 'yyyy-MM-dd');
    if (last >= 2) {
      var v = hoja.getRange(2, 1, last - 1, ancho).getValues();
      for (var i = 0; i < v.length; i++) {
        var f0 = v[i][0], ft = (f0 instanceof Date) ? Utilities.formatDate(f0, tz, 'yyyy-MM-dd') : String(f0);
        if (String(v[i][1]) === contrato && ft === fTxt && Number(v[i][5]) === valor && (!comp || String(v[i].slice(6, 8).join(' ')).indexOf(comp) >= 0)) return { ok: true, yaExistia: true };
      }
    }
    var enc = hoja.getRange(1, 1, 1, ancho).getValues()[0].map(function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); });
    var ix = function (re, def) { for (var j = 0; j < enc.length; j++) { if (re.test(enc[j])) return j; } return def; };
    var fila = []; for (var q = 0; q < ancho; q++) fila.push('');
    fila[0] = fechaPago; fila[1] = contrato; fila[2] = String(b.cedula || ''); fila[3] = String(b.cliente || ''); fila[4] = 'SOAT'; fila[5] = valor;
    fila[ix(/^comprobante/, 6)] = 'SOAT · cuenta bancaria' + (comp ? ' · ' + comp : ''); fila[ix(/^registr/, 7)] = String(b.registradoPor || '');
    hoja.appendRow(fila);
    return { ok: true, yaExistia: false };
  } catch (err) {
    return { ok: false, error: 'No se pudo registrar en Pagos: ' + err.message };
  } finally { lock.releaseLock(); }
}

// Corrige SOLO el número de cuota de un pago ya registrado (no toca fecha, valor ni comprobante).
// Comprueba que la fila siga siendo de ese contrato y de esa cuota antes de cambiarla.
function accionCorregirCuota(params) {
  var contrato = String(params.contrato || '').trim();
  var fila = Number(params.fila || 0);
  var cuotaActual = String(params.cuotaActual || '').trim();
  var cuotaNueva = String(params.cuotaNueva || '').trim();
  var quien = String(params.registradoPor || '').trim();
  if (!contrato || !(fila > 1)) return { ok: false, error: 'Falta el contrato o la fila del pago.' };
  if (!cuotaNueva || extraerNumerosCuota(cuotaNueva).length === 0) return { ok: false, error: 'La cuota nueva no es válida.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var hoja = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_PAGOS);
    if (!hoja || fila > hoja.getLastRow()) return { ok: false, error: 'No encontré ese pago en la hoja.' };
    var f = hoja.getRange(fila, 1, 1, 8).getValues()[0];
    if (String(f[1] || '').trim() !== contrato) return { ok: false, error: 'La fila cambió (ya no es de este contrato). Recarga y vuelve a intentar.' };
    if (String(f[4] || '').trim() !== cuotaActual) return { ok: false, error: 'La cuota de ese pago ya fue cambiada por otra persona. Recarga y vuelve a intentar.' };
    hoja.getRange(fila, 5).setValue(cuotaNueva);
    var nota = String(f[6] || '');
    var aviso = 'Cuota corregida de ' + cuotaActual + ' a ' + cuotaNueva + (quien ? ' por ' + quien : '') + ' el ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
    hoja.getRange(fila, 7).setValue(nota ? nota + '\n' + aviso : aviso);
    return { ok: true, mensaje: 'Cuota corregida.' };
  } catch (err) {
    return { ok: false, error: 'No se pudo corregir: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function contarCuotasPagadas(hojaPagos, contrato, plazo) {
  var ultimaFila = hojaPagos.getLastRow();
  if (ultimaFila < 2) return 0;
  var datos = hojaPagos.getRange(2, 1, ultimaFila - 1, 8).getValues();
  var pagadas = {};
  for (var i = 0; i < datos.length; i++) {
    if (String(datos[i][1] || '').trim() !== contrato) continue;
    var numeros = extraerNumerosCuota(String(datos[i][4] || ''));
    for (var j = 0; j < numeros.length; j++) {
      if (numeros[j] >= 1 && numeros[j] <= plazo) pagadas[numeros[j]] = true;
    }
  }
  return Object.keys(pagadas).length;
}

function extraerNumerosCuota(texto) {
  var numeros = [];
  texto = texto.replace(/,/g, ' ');
  var partes = texto.split(/\s+/).filter(function (p) { return p !== ''; });
  for (var i = 0; i < partes.length; i++) {
    var parte = partes[i];
    var rango = parte.match(/^(\d+)-(\d+)$/);
    if (rango) {
      var a = parseInt(rango[1], 10), b = parseInt(rango[2], 10);
      for (var n = a; n <= b; n++) numeros.push(n);
    } else {
      // Cualquier otro separador que haya quedado (punto, guiones
      // encadenados, punto y coma...) — ej. si Sheets convirtió "3,4" en
      // el número 3.4 — se toma cada número que aparezca como una cuota
      // individual, sin importar qué caracter quedó entre ellos.
      var sueltos = parte.match(/\d+/g);
      if (sueltos) sueltos.forEach(function (s) { numeros.push(parseInt(s, 10)); });
    }
  }
  // soporte para "4 a 6"
  var rangoTexto = texto.match(/^(\d+)\s*a\s*(\d+)$/i);
  if (rangoTexto) {
    var x = parseInt(rangoTexto[1], 10), y = parseInt(rangoTexto[2], 10);
    numeros = [];
    for (var k = x; k <= y; k++) numeros.push(k);
  }
  return numeros;
}

// ==================== ACCIÓN: SUBIR COMPROBANTE ====================
// Recibe la imagen en base64, la guarda en Drive (carpeta "Comprobantes de
// pago", se crea sola la primera vez) y devuelve el enlace. No toca la hoja
// "Pagos" — el enlace se agrega después, al registrar el pago.
function accionSubirComprobante(body) {
  var contrato = String(body.contrato || '').trim();
  var cedula = String(body.cedula || '').trim();
  var cliente = String(body.cliente || '').trim();
  var cuota = String(body.cuota || '').trim();
  var fecha = String(body.fecha || '').trim(); // d/m/aaaa o yyyy-mm-dd, como la escribió el usuario
  var nombreArchivo = String(body.nombreArchivo || '').trim() || 'comprobante';
  var tipoMime = String(body.tipoMime || '').trim() || 'image/jpeg';
  var datosBase64 = body.datosBase64;

  if (!contrato) return { ok: false, error: 'Falta el número de contrato.' };
  if (!datosBase64) return { ok: false, error: 'No se recibió ninguna imagen.' };

  var lock = LockService.getScriptLock();
  var exito = lock.tryLock(15000);
  if (!exito) {
    return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  }

  try {
    var bytes = Utilities.base64Decode(datosBase64);
    // Dentro de la carpeta del cliente ya no hace falta repetir la cédula
    // en cada archivo: con la cuota y la fecha basta.
    var extension = (nombreArchivo.match(/\.[a-zA-Z0-9]+$/) || [''])[0];
    var partesNombre = [];
    if (cuota) partesNombre.push('Cuota ' + cuota);
    var fechaFormateada = formatoFechaParaNombre(fecha);
    if (fechaFormateada) partesNombre.push(fechaFormateada);
    if (partesNombre.length === 0) partesNombre.push('comprobante');
    var nombreFinal = partesNombre.join(' - ') + extension;
    var blob = Utilities.newBlob(bytes, tipoMime, nombreFinal);

    // Destino: la carpeta del cliente en la ruta ordenada (Clientes RC / año / cédula, o CLIENTES-protect-motos / año / cédula),
    // dentro de la subcarpeta «Pagos». Si por algo no se puede, se usa la carpeta de siempre para no perder el comprobante.
    var carpetaCliente, rutaDrive = '';
    try {
      var cf = carpetaClienteOrdenada_(cedula, cliente, !!body.conRc);
      var itSub = cf.getFoldersByName('Pagos'), subC = itSub.hasNext() ? itSub.next() : cf.createFolder('Pagos');
      var baseNom = nombreFinal.replace(/\.[a-zA-Z0-9]+$/, ''), n = 1;
      while (subC.getFilesByName(nombreFinal).hasNext()) { n++; nombreFinal = baseNom + ' (' + n + ')' + extension; }
      blob.setName(nombreFinal);
      carpetaCliente = subC; rutaDrive = cf.getName();
    } catch (eRuta) { carpetaCliente = obtenerCarpetaCliente(cedula || contrato, cliente); }
    var archivo = carpetaCliente.createFile(blob);
    archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    return { ok: true, url: 'https://drive.google.com/file/d/' + archivo.getId() + '/view', carpeta: rutaDrive };
  } catch (err) {
    return { ok: false, error: 'No se pudo subir el comprobante: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

// ---------- Carpeta ordenada del cliente (la misma ruta que usa Contratos) ----------
// Busca primero en «Clientes RC» y «CLIENTES-protect-motos», en cualquier año, por cédula o por nombre. Si no existe, la crea como «<base> / <año> / <cédula>».
// Solo CREA carpetas: nunca borra, mueve ni renombra.
var CLI_RC_NOMBRE = 'Clientes RC', CLI_PROTECT_NOMBRE = 'CLIENTES-protect-motos';
function cliBase_(conRc) {
  var nom = conRc ? CLI_RC_NOMBRE : CLI_PROTECT_NOMBRE, it = DriveApp.getFoldersByName(nom), mejor = null, primera = null;
  while (it.hasNext()) {
    var f = it.next(); if (!primera) primera = f;
    try { var pd = f.getParents(); if (pd.hasNext() && /protect/i.test(pd.next().getName())) { mejor = f; break; } } catch (x) {}
  }
  return mejor || primera;
}
function cliPalabras_(t) {
  return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(anulad[oa]\)/g, ' ').replace(/[^a-zñ ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; });
}
function cliMismoNombre_(a, b) {
  if (a.length < 2 || b.length < 2) return false;
  if (a.slice().sort().join(' ') === b.slice().sort().join(' ')) return true;
  var menor = a.length <= b.length ? a : b, mayor = a.length <= b.length ? b : a;
  return menor.length >= 3 && menor.every(function (w) { return mayor.indexOf(w) >= 0; });
}
function carpetaClienteOrdenada_(cedula, nombre, conRc) {
  var ced = String(cedula == null ? '' : cedula).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, '');
  if (!ced) throw new Error('sin cédula');
  var pal = cliPalabras_(nombre), bases = [cliBase_(conRc), cliBase_(!conRc)].filter(function (b) { return b; });
  if (!bases.length) throw new Error('no están las carpetas base');
  for (var b = 0; b < bases.length; b++) {
    var anios = [], ia = bases[b].getFolders();
    while (ia.hasNext()) { var fa = ia.next(); if (/^\d{4}$/.test(fa.getName().trim())) anios.push(fa); }
    anios.sort(function (x, y) { return (y.getName() > x.getName()) ? 1 : -1; });
    for (var i = 0; i < anios.length; i++) {
      var subs = anios[i].getFolders();
      while (subs.hasNext()) {
        var sf = subs.next(), nom = sf.getName();
        var partes = nom.split(/[^0-9A-Za-z]+/).map(function (x) { return x.replace(/^0+/, ''); });
        if (partes.indexOf(ced) >= 0 || (pal.length && cliMismoNombre_(pal, cliPalabras_(nom)))) return sf;
      }
    }
  }
  var base = cliBase_(conRc);
  if (!base) throw new Error('falta la carpeta base');
  var anio = String(new Date().getFullYear()), ya = base.getFoldersByName(anio), carpAnio = ya.hasNext() ? ya.next() : base.createFolder(anio);
  return carpAnio.createFolder(ced);
}

function obtenerCarpetaComprobantes() {
  var carpetas = DriveApp.getFoldersByName(CARPETA_COMPROBANTES);
  if (carpetas.hasNext()) return carpetas.next();
  return DriveApp.createFolder(CARPETA_COMPROBANTES);
}

// Subcarpeta de un cliente dentro de "Comprobantes de pago", identificada
// por su cédula (o el contrato si no hay cédula). Se busca por el prefijo
// "clave - " para que, aunque el nombre del cliente cambie o esté escrito
// distinto, siga cayendo en la misma carpeta ya creada.
function obtenerCarpetaCliente(clave, cliente) {
  var carpetaRaiz = obtenerCarpetaComprobantes();
  var prefijo = clave + ' - ';
  var subcarpetas = carpetaRaiz.getFolders();
  while (subcarpetas.hasNext()) {
    var sub = subcarpetas.next();
    if (sub.getName().indexOf(prefijo) === 0) return sub;
  }
  var nombreCarpeta = clave + ' - ' + (cliente || 'Cliente');
  return carpetaRaiz.createFolder(nombreCarpeta);
}

// Función de prueba: selecciónala en el desplegable de funciones del editor
// y dale "Ejecutar" para forzar que Google pida el permiso de Drive la
// primera vez (crea un archivo de prueba en la carpeta "Comprobantes de
// pago", que puedes borrar después). No la usa el panel ni se ejecuta sola.
function pruebaDrive() {
  var resultado = accionSubirComprobante({
    contrato: 'PRUEBA',
    nombreArchivo: 'prueba.txt',
    tipoMime: 'text/plain',
    datosBase64: Utilities.base64Encode('contenido de prueba')
  });
  Logger.log(resultado);
}

// ==================== ACCIÓN: CAMBIAR ESTADO ====================
function accionCambiarEstado(params) {
  var contrato = String(params.contrato || '').trim();
  var nuevoEstado = String(params.nuevoEstado || '').trim().toUpperCase();

  if (!contrato) return { ok: false, error: 'Falta el número de contrato.' };
  var estadosValidos = ['ACTIVO', 'CANCELADO', 'FINALIZADO'];
  if (estadosValidos.indexOf(nuevoEstado) === -1) {
    return { ok: false, error: 'Estado inválido: ' + nuevoEstado };
  }

  var lock = LockService.getScriptLock();
  var exito = lock.tryLock(15000);
  if (!exito) {
    return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  }

  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var hojaSeg = hojaSeguimiento(ss);
    var info = buscarFilaContrato(hojaSeg, contrato);
    if (!info) {
      return { ok: false, error: 'No se encontró el contrato ' + contrato };
    }
    hojaSeg.getRange(info.numeroFila, COL.ESTADO_CLIENTE).setValue(nuevoEstado);
    // Fecha y motivo de la cancelación (columnas nuevas al final de la hoja Protect)
    if (nuevoEstado === 'CANCELADO') {
      var fISO = String(params.fechaCancelacion || '').trim();
      var fecha = /^\d{4}-\d{2}-\d{2}$/.test(fISO)
        ? new Date(Number(fISO.slice(0, 4)), Number(fISO.slice(5, 7)) - 1, Number(fISO.slice(8, 10)))
        : new Date();
      var cF = columnaPorEncabezado(hojaSeg, ENC_FECHA_CANCELACION, true);
      var cM = columnaPorEncabezado(hojaSeg, ENC_MOTIVO_CANCELACION, true);
      hojaSeg.getRange(info.numeroFila, cF).setValue(fecha).setNumberFormat('dd/mm/yyyy');
      hojaSeg.getRange(info.numeroFila, cM).setValue(String(params.motivo || '').trim());
    } else {
      var cF0 = columnaPorEncabezado(hojaSeg, ENC_FECHA_CANCELACION, false);
      var cM0 = columnaPorEncabezado(hojaSeg, ENC_MOTIVO_CANCELACION, false);
      if (cF0) hojaSeg.getRange(info.numeroFila, cF0).clearContent();
      if (cM0) hojaSeg.getRange(info.numeroFila, cM0).clearContent();
    }
    return { ok: true, mensaje: 'Estado actualizado a ' + nuevoEstado + '.' };
  } catch (err) {
    return { ok: false, error: 'No se pudo cambiar el estado: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

// ==================== ACCIÓN: VIGENCIAS DE RC Y AP ====================
// Lee la fecha de fin de vigencia de las hojas de RC (columna J «Fecha_Fin») y de AP (columna L «Fecha Fin Vigencia»).
// Solo lee: no escribe nada. Si una cédula aparece varias veces (renovaciones) se queda con la vigencia más reciente.
function accionVigencias() {
  var salida = [], avisos = [], enc = {};
  ['RC', 'AP'].forEach(function (tipo) {
    var cfg = VIG_CFG[tipo];
    try {
      var sh = SpreadsheetApp.openById(cfg.id).getSheets()[0], ult = sh.getLastRow();
      enc[tipo] = String(sh.getRange(1, cfg.colFin).getValue() || '').trim();
      if (ult < 2) return;
      var ancho = Math.max(cfg.colCed, cfg.colNum, cfg.colNom + cfg.nNom - 1, cfg.colFin);
      var datos = sh.getRange(2, 1, ult - 1, ancho).getValues(), mejor = {};
      for (var i = 0; i < datos.length; i++) {
        var f = datos[i];
        var ced = String(f[cfg.colCed - 1] == null ? '' : f[cfg.colCed - 1]).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, '');
        if (!ced) continue;
        var v = f[cfg.colFin - 1], fecha = null;
        if (v instanceof Date) fecha = v; else if (v) fecha = parsearFecha(String(v).trim());
        if (!fecha || isNaN(fecha.getTime())) continue;
        var iso = formatoISO(fecha);
        if (mejor[ced] && mejor[ced].finISO >= iso) continue;
        var nom = []; for (var k = 0; k < cfg.nNom; k++) nom.push(String(f[cfg.colNom - 1 + k] || '').trim());
        mejor[ced] = { tipo: tipo, cedula: ced, numero: String(f[cfg.colNum - 1] == null ? '' : f[cfg.colNum - 1]).trim(), nombre: nom.join(' ').replace(/\s+/g, ' ').trim(), finISO: iso, fin: formatoFecha(fecha), fila: i + 2 };
      }
      Object.keys(mejor).forEach(function (c) { salida.push(mejor[c]); });
    } catch (e) {
      avisos.push('No pude leer la hoja de ' + cfg.nombre + ': ' + e.message);
    }
  });
  return { ok: true, vigencias: salida, avisos: avisos, encabezados: enc };
}

// ==================== UTILIDADES ====================
function hojaSeguimiento(ss) {
  var hoja = ss.getSheetByName(HOJA_SEGUIMIENTO);
  if (!hoja) {
    throw new Error('No se encontró la pestaña "' + HOJA_SEGUIMIENTO + '". Revisa que se llame exactamente así.');
  }
  return hoja;
}

function buscarFilaContrato(hoja, contrato) {
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < FILA_INICIO_DATOS) return null;
  var valores = hoja.getRange(FILA_INICIO_DATOS, COL.CONTRATO, ultimaFila - FILA_INICIO_DATOS + 1, 1).getValues();
  for (var i = 0; i < valores.length; i++) {
    if (String(valores[i][0] || '').trim() === contrato) {
      var numeroFila = FILA_INICIO_DATOS + i;
      var filaCompleta = hoja.getRange(numeroFila, 1, 1, hoja.getLastColumn()).getValues()[0];
      return { numeroFila: numeroFila, fila: filaCompleta };
    }
  }
  return null;
}

function formatoFecha(valor) {
  if (!valor) return '';
  var fecha = (valor instanceof Date) ? valor : new Date(valor);
  if (isNaN(fecha.getTime())) return '';
  return ('0' + fecha.getDate()).slice(-2) + '/' + ('0' + (fecha.getMonth() + 1)).slice(-2) + '/' + fecha.getFullYear();
}

function formatoISO(valor) {
  if (!valor) return '';
  var fecha = (valor instanceof Date) ? valor : new Date(valor);
  if (isNaN(fecha.getTime())) return '';
  var mes = ('0' + (fecha.getMonth() + 1)).slice(-2);
  var dia = ('0' + fecha.getDate()).slice(-2);
  return fecha.getFullYear() + '-' + mes + '-' + dia;
}

function parsearFecha(texto) {
  if (!texto) return null;
  // yyyy-mm-dd
  var isoMatch = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }
  // d/m/aaaa
  var esMatch = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (esMatch) {
    return new Date(Number(esMatch[3]), Number(esMatch[2]) - 1, Number(esMatch[1]));
  }
  var fecha = new Date(texto);
  return isNaN(fecha.getTime()) ? null : fecha;
}

// dd-mm-aaaa, para usar en nombres de archivo (sin "/" que no es válido ahí).
function formatoFechaParaNombre(texto) {
  var fecha = parsearFecha(texto);
  if (!fecha) return '';
  var dia = ('0' + fecha.getDate()).slice(-2);
  var mes = ('0' + (fecha.getMonth() + 1)).slice(-2);
  return dia + '-' + mes + '-' + fecha.getFullYear();
}


// Columna P (valor pagado a Dugo Motos): acepta números o textos como "$ 1.234.567".
function valorCajaP_(v) {
  if (typeof v === 'number') return isNaN(v) ? null : v;
  var t = String(v === null || v === undefined ? '' : v).replace(/[$\s]/g, '');
  if (!t) return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  else t = t.replace(',', '.');
  var n = Number(t);
  return isNaN(n) ? null : n;
}

// ==================== MAESTRO DE CLIENTES: ver y corregir los datos de un cliente en esta hoja ====================
// maestro_leer  : busca por cédula todas las filas del cliente y devuelve cada columna (con su título) y si se puede editar.
// maestro_guardar: corrige datos de UNA fila (verifica cédula y valor anterior), y anota el cambio en la pestaña «Cambios_Clientes».
// Solo se pueden editar columnas de datos personales (nombre, cédula, celular, correo, dirección, placa…). Nunca fechas, valores, estados ni fórmulas.
var MC_HOJA_CAMBIOS = 'Cambios_Clientes';
function mcNorm_(t) { return String(t === null || t === undefined ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function mcDig_(v) { return String(v === null || v === undefined ? '' : v).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, ''); }
function mcEditable_(titulo) {
  var t = mcNorm_(titulo);
  if (!t || /fecha|valor|numero|poliza|vigencia|estado|total|cuota|plazo|ganancia|consecutivo|^n$|^no$/.test(t)) return false;
  return /nombre|apellido|cliente|cedula|documento|identificacion|celular|telefono|whatsapp|correo|email|direccion|placa|vehiculo|ciudad|residencia/.test(t);
}
function mcLeerCelda_(v) { return String(v === null || v === undefined ? '' : v).trim(); }

function accionMaestroLeer(p) {
  var ctx = mcContexto_(p), ced = mcDig_(p.cedula);
  if (!ced) return { ok: false, error: 'Falta la cédula.' };
  var hoja = ctx.hoja, ult = hoja.getLastRow(), ancho = hoja.getLastColumn(), fe = ctx.filaEnc;
  if (ult <= fe) return { ok: true, hoja: ctx.nombre, filas: [] };
  var enc = hoja.getRange(fe, 1, 1, ancho).getDisplayValues()[0];
  var cedulas = hoja.getRange(fe + 1, ctx.colCed, ult - fe, 1).getDisplayValues(), filas = [];
  for (var i = cedulas.length - 1; i >= 0 && filas.length < 8; i--) {
    if (mcDig_(cedulas[i][0]) !== ced) continue;
    var fila = fe + 1 + i, vals = hoja.getRange(fila, 1, 1, ancho).getDisplayValues()[0], fors = hoja.getRange(fila, 1, 1, ancho).getFormulas()[0], campos = [];
    for (var c = 0; c < ancho; c++) {
      if (!String(enc[c] || '').trim() && !String(vals[c] || '').trim()) continue;
      campos.push({ col: c + 1, titulo: String(enc[c] || ('Columna ' + (c + 1))).trim(), valor: mcLeerCelda_(vals[c]), editable: mcEditable_(enc[c]) && !fors[c] });
    }
    filas.push({ fila: fila, campos: campos });
  }
  return { ok: true, hoja: ctx.nombre, filas: filas };
}

function accionMaestroGuardar(p) {
  var fila = Number(p.fila), nuevos, antes;
  if (!(fila >= 2)) return { ok: false, error: 'Falta la fila.' };
  try { nuevos = JSON.parse(p.cambios || '{}'); antes = JSON.parse(p.antes || '{}'); } catch (e) { return { ok: false, error: 'Datos no válidos.' }; }
  var cols = Object.keys(nuevos);
  if (!cols.length) return { ok: false, error: 'No hay nada que cambiar.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ctx = mcContexto_(p), hoja = ctx.hoja, ancho = hoja.getLastColumn();
    if (fila <= ctx.filaEnc || fila > hoja.getLastRow()) return { ok: false, error: 'Esa fila ya no existe en la hoja «' + ctx.nombre + '».' };
    if (mcDig_(hoja.getRange(fila, ctx.colCed).getDisplayValue()) !== mcDig_(p.cedula)) return { ok: false, error: 'La fila ' + fila + ' ya no es de este cliente (alguien movió la hoja). Actualice la pantalla.' };
    var enc = hoja.getRange(ctx.filaEnc, 1, 1, ancho).getDisplayValues()[0], hechos = [];
    for (var i = 0; i < cols.length; i++) {
      var col = Number(cols[i]);
      if (!(col >= 1 && col <= ancho)) return { ok: false, error: 'Columna no válida.' };
      var celda = hoja.getRange(fila, col), titulo = String(enc[col - 1] || '').trim();
      if (!mcEditable_(titulo) || celda.getFormula()) return { ok: false, error: 'El dato «' + titulo + '» no se puede editar desde aquí.' };
      var actual = mcLeerCelda_(celda.getDisplayValue()), esperado = mcLeerCelda_(antes[cols[i]]), nuevo = mcLeerCelda_(nuevos[cols[i]]);
      if (actual !== esperado) return { ok: false, error: 'El dato «' + titulo + '» ya cambió en la hoja (ahora dice «' + actual + '»). Actualice la pantalla y vuelva a intentarlo.' };
      if (nuevo.length > 200) return { ok: false, error: 'El dato «' + titulo + '» es demasiado largo.' };
      if (/cedula|documento|identificacion/.test(mcNorm_(titulo)) && !mcDig_(nuevo)) return { ok: false, error: 'La cédula no puede quedar vacía.' };
      if (nuevo !== actual) hechos.push({ celda: celda, titulo: titulo, antes: actual, nuevo: nuevo });
    }
    if (!hechos.length) return { ok: true, sinCambios: true, cambios: 0 };
    var ss = ctx.hoja.getParent(), log = ss.getSheetByName(MC_HOJA_CAMBIOS);
    if (!log) { log = ss.insertSheet(MC_HOJA_CAMBIOS); log.appendRow(['Fecha', 'Hoja', 'Cliente', 'Dato', 'Antes', 'Después', 'Hecho por']); log.setFrozenRows(1); }
    var por = String(p.por || '').slice(0, 60), ahora = new Date(), cliente = String(p.cliente || '').slice(0, 120);
    hechos.forEach(function (h) { h.celda.setValue(h.nuevo); log.appendRow([ahora, ctx.nombre + ' (fila ' + fila + ')', cliente, h.titulo, h.antes, h.nuevo, por]); });
    SpreadsheetApp.flush();
    return { ok: true, cambios: hechos.length, fila: fila };
  } finally { lock.releaseLock(); }
}

function mcContexto_(p) {
  var tipo = String(p.hoja || '').toUpperCase(), cfg = VIG_CFG[tipo];
  if (!cfg) throw new Error('Hoja no válida (use RC o AP).');
  var hoja = SpreadsheetApp.openById(cfg.id).getSheets()[0];
  return { hoja: hoja, filaEnc: 1, colCed: cfg.colCed, nombre: cfg.nombre + ' (' + tipo + ')' };
}

  return { doGet:doGet, doPost:doPost, pruebaDrive:pruebaDrive };
})();

// ========================================================================
// MÓDULO: PM_CRM  (origen: conectores/crm/Codigo_crm.gs)
// ========================================================================
var PM_CRM = (function () {
/**
 * PROTECT MOTOS — Conector del CRM (lectura + comisiones)
 *
 * Proyecto de Apps Script NUEVO e independiente: no modifica ni reemplaza el conector de Cobros,
 * ni el de Conciliación, ni el de Contratos. Lee la hoja y entrega los datos al Inicio del CRM
 * (gráficas, alertas, buscador y comisiones). Lo ÚNICO que escribe son las pestañas nuevas «Comisiones_Config» y «Comisiones_Historico»
 * (decisiones, observaciones e informes de comisiones guardados). Nunca modifica Protect ni Pagos.
 *
 * Publicar como Aplicación web:  Ejecutar como: Yo  ·  Quién tiene acceso: Cualquier usuario.
 */

// ==================== CONFIGURACIÓN ====================
var TOKEN = 'PM-CRM-2026';   // si lo cambias, cámbialo igual en la pestaña «Conexiones» del CRM (se pega junto a la URL)
var SHEET_ID = '1WMR0VhNg6apQa5BPg4bFoRbMqJNdQQ9f3UdlA2fKb04';
var HOJA_SEGUIMIENTO = 'Protect';
var HOJA_PAGOS = 'Pagos';
var FILA_INICIO_DATOS = 2; // fila 1 = encabezados

var COL = {
  ASESOR: 2,
  CEDULA: 5,
  CLIENTE: 8,
  FECHA: 11,        // Fecha de firma
  FIN: 12,           // Fecha de vencimiento de la póliza
  PLACA: 13,
  CONTRATO: 14,      // N° de contrato (clave única)
  VALOR_PROTECT: 15, // Valor total financiado
  VALOR_CUOTA: 17,
  PLAZO: 18,
  COMISION: 19,      // Valor de la comisión (columna S)
  FORMA: 20,         // CONTADO | FINANCIADO
  FECHA_NAC: 6,      // Fecha de nacimiento del cliente (columna F)
  EDAD: 7,           // Edad del cliente al firmar (columna G)
  MES: 9,            // Mes del contrato (columna I)
  ANIO: 10,          // Año del contrato (columna J)
  RC: 21,            // Responsabilidad Civil: SI | NO (columna U)
  AP: 23,            // Asistencias: SI | NO (columna W)
  CELULAR: 31,
  CORREO: 32,
  DIRECCION: 33,
  ESTADO_CLIENTE: 44 // ACTIVO | CANCELADO | FINALIZADO (columna AR)
};

// ==================== PUNTO DE ENTRADA ====================
function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var salida;
  try {
    if (params.token !== TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      var accion = params.action || 'datos';
      if (accion === 'datos') {
        salida = accionDatos();
      } else if (accion === 'guardarClave') {
        salida = accionGuardarClave(params);
      } else if (accion === 'listarReportes') {
        salida = accionListarReportes();
      } else if (accion === 'verReporte') {
        salida = accionVerReporte(params);
      } else if (accion === 'banco_leer') {
        salida = accionBancoLeer(params);
      } else if (accion === 'mundial_guardar') {
        salida = accionMundialGuardar(params);
      } else if (accion === 'mundial_leer') {
        salida = accionMundialLeer(params);
      } else if (accion === 'banco_anotar') {
        salida = accionBancoAnotar(params);
      } else if (accion === 'pagos_estado_banco') {
        salida = accionPagosEstadoBanco(params);
      } else if (accion === 'banco_estado_cruce') {
        salida = accionBancoEstadoCruce(params);
      } else if (accion === 'pago_borrar_repetido') {
        salida = accionPagoBorrarRepetido(params);
      } else if (accion === 'banco_pago_manual') {
        salida = accionBancoPagoManual(params);
      } else if (accion === 'erp_protect') {
        salida = accionErpProtect();
      } else if (accion === 'erp_ajustes_leer') {
        salida = accionErpAjustesLeer();
      } else if (accion === 'erp_ajuste') {
        salida = accionErpAjuste(params);
      } else if (accion === 'renov_gestiones') {
        salida = accionRenovGestiones();
      } else if (accion === 'cotRen_moto') {
        salida = accionCotRenMoto(params);
      } else if (accion === 'cotRen_listar') {
        salida = accionCotRenListar(params);
      } else if (accion === 'cotRen_guardar') {
        salida = accionCotRenGuardar(params);
      } else if (accion === 'cotRen_estado') {
        salida = accionCotRenEstado(params);
      } else if (accion === 'reclamacion_listar') {
        salida = accionReclamacionListar(params);
      } else if (accion === 'reclamacion_traer') {
        salida = accionReclamacionTraer(params);
      } else if (accion === 'reclamacion_estado') {
        salida = accionReclamacionEstado(params);
      } else if (accion === 'recup_leer') {
        salida = accionRecupLeer();
      } else if (accion === 'recup_guardar') {
        salida = accionRecupGuardar(params);
      } else if (accion === 'mora_leer') {
        salida = accionMoraLeer();
      } else if (accion === 'mora_guardar') {
        salida = accionMoraGuardar(params);
      } else if (accion === 'cliente_actualizar') {
        salida = accionClienteActualizar(params);
      } else if (accion === 'cliente_cambios') {
        salida = accionClienteCambios(params);
      } else if (accion === 'ping') {
        salida = { ok: true, mensaje: 'Conector del CRM activo', version: 'crm-23' };
      } else {
        salida = { ok: false, error: 'Acción no disponible: ' + accion };
      }
    }
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }
  return responder(salida, params.callback);
}

// Solo para guardar informes de comisiones en el histórico (el contenido es grande y no cabe en una URL).
function doPost(e) {
  var salida;
  try {
    var body = (e && e.postData && e.postData.contents) ? JSON.parse(e.postData.contents) : {};
    if (body.token !== TOKEN) salida = { ok: false, error: 'Token inválido.' };
    else if (body.action === 'guardarReporte') salida = accionGuardarReporte(body);
    else if (body.action === 'reclamacion_guardar') salida = accionReclamacionGuardar(body);
    else salida = { ok: false, error: 'Acción desconocida: ' + body.action };
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }
  return responder(salida, null);
}

function responder(objeto, callback) {
  var json = JSON.stringify(objeto);
  if (callback) {
    return ContentService
      .createTextOutput(callback + '(' + json + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

// ==================== ACCIÓN: DATOS ====================
function accionDatos() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var hojaSeg = hojaSeguimiento(ss);
  var hojaPagos = ss.getSheetByName(HOJA_PAGOS);
  return { ok: true, contratos: leerContratos(hojaSeg), pagos: leerPagos(hojaPagos), gestiones: [], comisionesCfg: leerConfigComisiones(ss) };
}

// Número de columna con ese título en la fila 1 (0 si no existe). Las columnas de cancelación las crea el conector de Cobros.
function columnaPorEncabezado(hoja, titulo) {
  var ult = Math.max(hoja.getLastColumn(), 1);
  var enc = hoja.getRange(1, 1, 1, ult).getValues()[0], b = String(titulo).trim().toLowerCase();
  for (var i = 0; i < enc.length; i++) { if (String(enc[i] || '').trim().toLowerCase() === b) return i + 1; }
  return 0;
}

function leerContratos(hoja) {
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < FILA_INICIO_DATOS) return [];

  var ultimaCol = hoja.getLastColumn();
  var datos = hoja.getRange(FILA_INICIO_DATOS, 1, ultimaFila - FILA_INICIO_DATOS + 1, ultimaCol).getValues();
  var colFC = columnaPorEncabezado(hoja, 'Fecha de cancelación'), colMC = columnaPorEncabezado(hoja, 'Motivo de cancelación');

  var resultado = [];
  for (var i = 0; i < datos.length; i++) {
    var fila = datos[i];
    var contrato = String(fila[COL.CONTRATO - 1] || '').trim();
    var cliente = String(fila[COL.CLIENTE - 1] || '').trim();
    if (!contrato && !cliente) continue; // fila vacía

    resultado.push({
      asesor: String(fila[COL.ASESOR - 1] || ''),
      cedula: String(fila[COL.CEDULA - 1] || ''),
      cliente: cliente,
      fechaFirma: formatoFecha(fila[COL.FECHA - 1]),
      fechaFirmaISO: formatoISO(fila[COL.FECHA - 1]),
      fin: formatoFecha(fila[COL.FIN - 1]),
      finISO: formatoISO(fila[COL.FIN - 1]),
      placa: String(fila[COL.PLACA - 1] || ''),
      contrato: contrato,
      valorProtect: Number(fila[COL.VALOR_PROTECT - 1] || 0),
      valorCuota: Number(fila[COL.VALOR_CUOTA - 1] || 0),
      plazo: Number(fila[COL.PLAZO - 1] || 0),
      promocion: /^\s*promoci/i.test(String(fila[COL.PLAZO - 1] || '')),   // venta de Recuperación (solo RC/AP): la comisión sale de Recuperación
      forma: String(fila[COL.FORMA - 1] || '').trim().toUpperCase(),
      celular: String(fila[COL.CELULAR - 1] || ''),
      correo: String(fila[COL.CORREO - 1] || ''),
      direccion: String(fila[COL.DIRECCION - 1] || ''),
      edad: Number(fila[COL.EDAD - 1]) || 0,
      fechaNacISO: formatoISO(fila[COL.FECHA_NAC - 1]),
      mes: valorMesAnio(fila[COL.MES - 1], 'mes'),
      anio: valorMesAnio(fila[COL.ANIO - 1], 'anio'),
      comision: Number(fila[COL.COMISION - 1]) || 0,
      rc: String(fila[COL.RC - 1] || '').trim().toUpperCase(),
      ap: String(fila[COL.AP - 1] || '').trim().toUpperCase(),
      estado: String(fila[COL.ESTADO_CLIENTE - 1] || '').trim().toUpperCase(),
      valorCaja: numeroErp_(fila[15]),   // columna P: valor pagado a Dugo Motos (lo que se cobró en caja)
      valorRC: numeroErp_(fila[21]),     // columna V: valor de la RC (se le paga a Seguros Mundial); null si está vacío
      valorAP: numeroErp_(fila[25]),     // columna Z: valor de las asistencias (AP); null si está vacío
      fechaCancelacionISO: colFC ? formatoISO(fila[colFC - 1]) : '',
      motivoCancelacion: colMC ? String(fila[colMC - 1] || '').trim() : ''
    });
  }
  return resultado;
}

// «Comprobante» (G), «nota» (H) y «Registrado por» (I): las filas de siempre dejaron el nombre de quien registró («kelli») bajo «nota» y nada en «Registrado por».
// Aquí se acomodan al leer: el nombre corto va como «registrado por» y el texto largo como nota/comprobante. No se cambia nada en la hoja.
function notaYRegistro_(fila, cCom, cNota, cReg) {
  var g = String(fila[cCom] || '').trim(), h = cNota >= 0 ? String(fila[cNota] || '').trim() : '', r = String(fila[cReg] || '').trim();
  if (!r && h && g && h.length <= 30 && !/http|·|:/.test(h) && !/\d{4,}/.test(h)) { r = h; h = ''; }
  var nota = g; if (h && g.indexOf(h) < 0) nota = g ? g + ' · ' + h : h;
  return { nota: nota, registradoPor: r };
}

function leerPagos(hoja) {
  if (!hoja) return [];
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < 2) return [];

  var anc = Math.min(Math.max(hoja.getLastColumn(), 8), 12);
  var datos = hoja.getRange(2, 1, ultimaFila - 1, anc).getValues();
  var encP = hoja.getRange(1, 1, 1, anc).getValues()[0].map(function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); });
  var cCom = -1, cNota = -1, cReg = -1, cBan = -1;
  for (var h = 0; h < encP.length; h++) { if (cCom < 0 && /^comprobante/.test(encP[h])) cCom = h; if (cNota < 0 && /^nota/.test(encP[h])) cNota = h; if (cReg < 0 && /^registr/.test(encP[h])) cReg = h; if (cBan < 0 && encP[h] === 'crucebanco') cBan = h; }
  if (cCom < 0) cCom = 6; if (cNota < 0 || cNota === cCom) cNota = -1; if (cReg < 0) cReg = 7;
  var resultado = [];
  for (var i = 0; i < datos.length; i++) {
    var fila = datos[i];
    var contrato = String(fila[1] || '').trim();
    if (!contrato) continue;
    var nr = notaYRegistro_(fila, cCom, cNota, cReg);
    resultado.push({
      fechaPago: formatoFecha(fila[0]),
      fechaPagoISO: formatoISO(fila[0]),
      contrato: contrato,
      cedula: String(fila[2] || ''),
      cliente: String(fila[3] || ''),
      cuota: String(fila[4] || ''),
      valorPagado: Number(fila[5] || 0),
      nota: nr.nota,
      registradoPor: nr.registradoPor,
      fila: i + 2,
      cruceBanco: cBan >= 0 ? String(fila[cBan] || '').trim() : ''
    });
  }
  return resultado;
}

function hojaSeguimiento(ss) {
  var hoja = ss.getSheetByName(HOJA_SEGUIMIENTO);
  if (!hoja) {
    throw new Error('No se encontró la pestaña "' + HOJA_SEGUIMIENTO + '". Revisa que se llame exactamente así.');
  }
  return hoja;
}

function formatoFecha(valor) {
  if (!valor) return '';
  var fecha = (valor instanceof Date) ? valor : new Date(valor);
  if (isNaN(fecha.getTime())) return '';
  return ('0' + fecha.getDate()).slice(-2) + '/' + ('0' + (fecha.getMonth() + 1)).slice(-2) + '/' + fecha.getFullYear();
}

// Mes/año tal como están en la hoja; si la celda es una fecha, se devuelve su mes (1-12) o su año.

function valorMesAnio(valor, tipo) {
  if (valor instanceof Date) return String(tipo === 'mes' ? valor.getMonth() + 1 : valor.getFullYear());
  return String(valor === null || valor === undefined ? '' : valor).trim();
}

function formatoISO(valor) {
  if (!valor) return '';
  var fecha = (valor instanceof Date) ? valor : new Date(valor);
  if (isNaN(fecha.getTime())) return '';
  var mes = ('0' + (fecha.getMonth() + 1)).slice(-2);
  var dia = ('0' + fecha.getDate()).slice(-2);
  return fecha.getFullYear() + '-' + mes + '-' + dia;
}


// ==================== COMISIONES: decisiones y observaciones ====================
// Pestaña «Comisiones_Config» (se crea sola): Clave | Valor (JSON) | Actualizado | Registrado por
//   caso:<contrato>            → decisión sobre un caso especial (se paga o no, valor, nota)
//   obs:<AAAA-MM>:<asesor>      → observación escrita en el informe de ese asesor y mes
//   cfg:<nombre>               → ajustes del informe de Kelli (valor por SOAT, etc.)
var HOJA_CONFIG = 'Comisiones_Config';

function hojaConfig(ss) {
  var h = ss.getSheetByName(HOJA_CONFIG);
  if (!h) {
    h = ss.insertSheet(HOJA_CONFIG);
    h.getRange(1, 1, 1, 4).setValues([['Clave', 'Valor', 'Actualizado', 'Registrado por']]).setFontWeight('bold');
    h.setFrozenRows(1);
  }
  return h;
}

function leerConfigComisiones(ss) {
  var h = ss.getSheetByName(HOJA_CONFIG);
  var out = {};
  if (!h || h.getLastRow() < 2) return out;
  var datos = h.getRange(2, 1, h.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < datos.length; i++) {
    var k = String(datos[i][0] || '').trim();
    if (k) out[k] = String(datos[i][1] || '');
  }
  return out;
}

function accionGuardarClave(params) {
  var clave = String(params.clave || '').trim();
  if (!/^(caso|obs|cfg|ajuste):/.test(clave)) return { ok: false, error: 'Clave no válida.' };
  var valor = String(params.valor === undefined ? '' : params.valor);
  if (valor.length > 2000) return { ok: false, error: 'El texto es demasiado largo.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var h = hojaConfig(ss);
    var ultima = h.getLastRow(), fila = 0;
    if (ultima >= 2) {
      var claves = h.getRange(2, 1, ultima - 1, 1).getValues();
      for (var i = 0; i < claves.length; i++) { if (String(claves[i][0]).trim() === clave) { fila = i + 2; break; } }
    }
    if (!fila) fila = ultima + 1;
    h.getRange(fila, 1, 1, 4).setValues([[clave, valor, new Date(), String(params.por || '')]]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}



// ==================== MAESTRO DE CLIENTES (editar datos de un cliente desde el CRM) ====================
// ÚNICA parte que escribe en la hoja Protect. Solo cambia estos datos del cliente, en la fila de su N° de contrato.
// Cada cambio queda anotado en la pestaña «Cambios_Clientes» (antes y después) para poder revisarlo o devolverlo.
var HOJA_CAMBIOS = 'Cambios_Clientes';
var CAMPOS_EDITABLES = {
  cliente:   { col: 8,  nombre: 'Nombre del cliente' },
  cedula:    { col: 5,  nombre: 'Cédula' },
  fechaNac:  { col: 6,  nombre: 'Fecha de nacimiento', fecha: true },
  celular:   { col: 31, nombre: 'Celular' },
  correo:    { col: 32, nombre: 'Correo' },
  direccion: { col: 33, nombre: 'Dirección' },
  placa:     { col: 13, nombre: 'Placa' },
  asesor:    { col: 2,  nombre: 'Asesor' }
};
function hojaCambios(ss) {
  var h = ss.getSheetByName(HOJA_CAMBIOS);
  if (!h) {
    h = ss.insertSheet(HOJA_CAMBIOS);
    h.getRange(1, 1, 1, 7).setValues([['Fecha', 'Contrato', 'Cliente', 'Dato', 'Antes', 'Después', 'Hecho por']]).setFontWeight('bold');
    h.setFrozenRows(1);
  }
  return h;
}
function textoCelda_(v, esFecha) {
  if (esFecha) return (v instanceof Date) ? formatoISO(v) : String(v || '').trim();
  return String(v === null || v === undefined ? '' : v).trim();
}
function accionClienteActualizar(p) {
  var contrato = String(p.contrato || '').trim();
  if (!contrato) return { ok: false, error: 'Falta el N° de contrato.' };
  var nuevos, antes;
  try { nuevos = JSON.parse(p.cambios || '{}'); antes = JSON.parse(p.antes || '{}'); } catch (e) { return { ok: false, error: 'Datos no válidos.' }; }
  var claves = Object.keys(nuevos);
  if (!claves.length) return { ok: false, error: 'No hay nada que cambiar.' };
  for (var i = 0; i < claves.length; i++) { if (!CAMPOS_EDITABLES[claves[i]]) return { ok: false, error: 'Ese dato no se puede editar aquí: ' + claves[i] }; }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var hoja = hojaSeguimiento(ss);
    var ult = hoja.getLastRow();
    if (ult < FILA_INICIO_DATOS) return { ok: false, error: 'La hoja Protect está vacía.' };
    var cont = hoja.getRange(FILA_INICIO_DATOS, COL.CONTRATO, ult - FILA_INICIO_DATOS + 1, 1).getValues();
    var fila = 0, repetidos = 0;
    for (var r = 0; r < cont.length; r++) { if (String(cont[r][0]).trim() === contrato) { if (!fila) fila = r + FILA_INICIO_DATOS; repetidos++; } }
    if (!fila) return { ok: false, error: 'No encontré el contrato ' + contrato + ' en la hoja Protect.' };
    if (repetidos > 1) return { ok: false, error: 'El contrato ' + contrato + ' está repetido en la hoja (' + repetidos + ' filas): corríjalo primero en la hoja.' };
    // Verifica que nadie haya cambiado el dato mientras tanto
    var cambiosHechos = [];
    for (var j = 0; j < claves.length; j++) {
      var k = claves[j], cf = CAMPOS_EDITABLES[k];
      var actual = textoCelda_(hoja.getRange(fila, cf.col).getValue(), cf.fecha);
      var esperado = String(antes[k] === undefined ? '' : antes[k]).trim();
      if (actual !== esperado) return { ok: false, error: 'El dato «' + cf.nombre + '» ya cambió en la hoja (ahora dice «' + actual + '»). Actualice la pantalla y vuelva a intentarlo.' };
      var nuevo = String(nuevos[k] === undefined ? '' : nuevos[k]).trim();
      if (nuevo.length > 200) return { ok: false, error: 'El dato «' + cf.nombre + '» es demasiado largo.' };
      if (cf.fecha && nuevo && !/^\d{4}-\d{2}-\d{2}$/.test(nuevo)) return { ok: false, error: 'La fecha de nacimiento debe ser año-mes-día.' };
      if (nuevo !== actual) cambiosHechos.push({ k: k, cf: cf, antes: actual, nuevo: nuevo });
    }
    if (!cambiosHechos.length) return { ok: true, sinCambios: true };
    var cliente = String(hoja.getRange(fila, COL.CLIENTE).getValue() || '').trim();
    var log = hojaCambios(ss), por = String(p.por || '').slice(0, 60), ahora = new Date();
    cambiosHechos.forEach(function (c) {
      var celda = hoja.getRange(fila, c.cf.col);
      if (c.cf.fecha) { var m = c.nuevo.split('-'); celda.setValue(c.nuevo ? new Date(Number(m[0]), Number(m[1]) - 1, Number(m[2])) : ''); }
      else celda.setValue(c.nuevo);
      log.appendRow([ahora, contrato, cliente, c.cf.nombre, c.antes, c.nuevo, por]);
    });
    SpreadsheetApp.flush();
    return { ok: true, cambios: cambiosHechos.length, fila: fila };
  } finally {
    lock.releaseLock();
  }
}
function accionClienteCambios(p) {
  var ss = SpreadsheetApp.openById(SHEET_ID), h = ss.getSheetByName(HOJA_CAMBIOS);
  if (!h || h.getLastRow() < 2) return { ok: true, cambios: [] };
  var n = Math.min(Number(p.max) || 60, 200), ult = h.getLastRow(), desde = Math.max(2, ult - n + 1);
  var f = h.getRange(desde, 1, ult - desde + 1, 7).getValues(), out = [];
  for (var i = f.length - 1; i >= 0; i--) {
    out.push({ fecha: (f[i][0] instanceof Date) ? Utilities.formatDate(f[i][0], Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm") : String(f[i][0]), contrato: String(f[i][1]), cliente: String(f[i][2]), dato: String(f[i][3]), antes: String(f[i][4]), despues: String(f[i][5]), por: String(f[i][6]) });
  }
  return { ok: true, cambios: out };
}

// ==================== HISTÓRICO DE INFORMES DE COMISIONES ====================
// Pestaña «Comisiones_Historico» (se crea sola). Cada guardado agrega una fila nueva (versión 1, 2, 3…): nada se borra.
var HOJA_HIST = 'Comisiones_Historico';
function hojaHistorico(ss) {
  var h = ss.getSheetByName(HOJA_HIST);
  if (!h) {
    h = ss.insertSheet(HOJA_HIST);
    h.getRange(1, 1, 1, 9).setValues([['Clave', 'Mes', 'Año', 'Informe', 'Total a pagar', 'Versión', 'Guardado el', 'Guardado por', 'Datos (no editar)']]).setFontWeight('bold');
    h.setFrozenRows(1);
  }
  return h;
}

function accionGuardarReporte(b) {
  var tipo = String(b.tipo || ''), mes = Number(b.mes), anio = Number(b.anio), total = Number(b.total) || 0;
  if (tipo !== 'general' && tipo !== 'kelli') return { ok: false, error: 'Tipo de informe no válido.' };
  if (!(mes >= 1 && mes <= 12) || !(anio >= 2000 && anio <= 2100)) return { ok: false, error: 'Mes o año no válido.' };
  var datos = String(b.datos || '');
  if (!datos || datos.length > 45000) return { ok: false, error: 'El informe está vacío o es demasiado grande.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var h = hojaHistorico(SpreadsheetApp.openById(SHEET_ID));
    var clave = anio + '-' + ('0' + mes).slice(-2) + '|' + tipo, version = 1, n = h.getLastRow();
    if (n >= 2) {
      var cl = h.getRange(2, 1, n - 1, 1).getValues();
      for (var i = 0; i < cl.length; i++) if (String(cl[i][0]) === clave) version++;
    }
    h.appendRow([clave, mes, anio, tipo, total, version, new Date(), String(b.por || ''), datos]);
    return { ok: true, version: version };
  } finally { lock.releaseLock(); }
}

function accionListarReportes() {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_HIST), out = [];
  if (!h || h.getLastRow() < 2) return { ok: true, reportes: out };
  var d = h.getRange(2, 1, h.getLastRow() - 1, 8).getValues();
  for (var i = 0; i < d.length; i++) {
    if (!d[i][0]) continue;
    out.push({ fila: i + 2, mes: Number(d[i][1]), anio: Number(d[i][2]), tipo: String(d[i][3]), total: Number(d[i][4]) || 0, version: Number(d[i][5]) || 1,
      guardado: (d[i][6] instanceof Date) ? Utilities.formatDate(d[i][6], Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') : String(d[i][6]), por: String(d[i][7]) });
  }
  return { ok: true, reportes: out };
}

function accionVerReporte(p) {
  var fila = Number(p.fila), h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_HIST);
  if (!h || !(fila >= 2) || fila > h.getLastRow()) return { ok: false, error: 'No se encontró el informe guardado.' };
  return { ok: true, datos: String(h.getRange(fila, 9).getValue()) };
}


// ==================== COTIZACIONES DE RENOVACIÓN (nuevo, solo agrega) ====================
// Pestaña «Cotizaciones Renovación» (se crea sola). Cada cotización es UNA fila con ID único;
// un mismo cliente puede tener varias. Nunca modifica Protect, Pagos ni ninguna otra pestaña.
var HOJA_COT = 'Cotizaciones Renovación';
var COT_ENC = ['ID cotización','Fecha cotización','Nombre cliente','Cédula','Placa','Marca / Referencia',
  'Valor factura anterior','Valor Fasecolda actual','Valor cotizado contado','Valor cotizado financiado','Plazo (meses)',
  'Estado','Fecha aceptación','Aseguradora','Forma de pago','RC (Sí/No)','AP (Sí/No)','Valor final contratado','Observaciones','Contrato'];
var COT_ESTADOS = ['Pendiente','Aceptó renovación','No aceptó renovación'];

// Hoja de cotizaciones para CLIENTES NUEVOS (no renovaciones): misma estructura, otro nombre y otros títulos en G, H y T.
var HOJA_COT_NUEVA = 'Cotizaciones Clientes Nuevos';
function nombreHojaCot(p) { return (p && String(p.tipo || '') === 'nueva') ? HOJA_COT_NUEVA : HOJA_COT; }
function encabezadosCot(p) {
  var e = COT_ENC.slice();
  if (p && String(p.tipo || '') === 'nueva') { e[6] = 'Valor de la moto'; e[7] = 'Estado de la moto'; e[19] = 'Celular'; }
  return e;
}

function hojaCot(ss, p) {
  var h = ss.getSheetByName(nombreHojaCot(p));
  if (h) return h;
  h = ss.insertSheet(nombreHojaCot(p));
  var ENC = encabezadosCot(p), nueva = !!(p && String(p.tipo || '') === 'nueva');
  var n = ENC.length;
  var enc = h.getRange(1, 1, 1, n);
  enc.setValues([ENC]).setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0B1F4B')
     .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
  h.setRowHeight(1, 42);
  h.setFrozenRows(1);
  h.getRange('B2:B').setNumberFormat('dd/MM/yyyy HH:mm');
  h.getRange('M2:M').setNumberFormat('dd/MM/yyyy HH:mm');
  h.getRange('G2:J').setNumberFormat('"$"#,##0');
  if (nueva) h.getRange('H2:H').setNumberFormat('@');
  h.getRange('R2:R').setNumberFormat('"$"#,##0');
  h.getRange('D2:D').setNumberFormat('@');
  var anchos = [150,120,200,110,90,200,125,125,125,135,80,150,120,120,100,75,75,130,260,110];
  for (var i = 0; i < anchos.length; i++) h.setColumnWidth(i + 1, anchos[i]);
  // Listas desplegables
  h.getRange('L2:L').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(COT_ESTADOS, true).setAllowInvalid(false).build());
  h.getRange('N2:N').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Protect Motos','OMS','Sura'], true).setAllowInvalid(true).build());
  h.getRange('O2:O').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Contado','Financiado'], true).setAllowInvalid(false).build());
  h.getRange('P2:Q').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Sí','No'], true).setAllowInvalid(false).build());
  // Colores por estado
  var rg = [h.getRange('L2:L')];
  h.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Pendiente').setBackground('#FFF3C4').setFontColor('#7A5B00').setRanges(rg).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Aceptó renovación').setBackground('#D7F5DF').setFontColor('#0B6B2B').setRanges(rg).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('No aceptó renovación').setBackground('#FAD4D4').setFontColor('#9B1C1C').setRanges(rg).build()
  ]);
  // Filtro y protección de encabezados (solo advierte: no bloquea a quien edita)
  h.getRange(1, 1, 1, n).createFilter();
  h.getRange(1, 1, 1, n).protect().setDescription('Encabezados de ' + nombreHojaCot(p)).setWarningOnly(true);
  return h;
}

function fechaCotTxt(v) {
  return (v instanceof Date) ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') : String(v || '');
}

function accionCotRenMoto(p) {
  // Datos de la moto del cliente, tomados de Protect (valor factura = columna AA, marca AB, referencia AC)
  var contrato = String(p.contrato || '').trim();
  if (!contrato) return { ok: false, error: 'Falta el contrato.' };
  var hoja = hojaSeguimiento(SpreadsheetApp.openById(SHEET_ID));
  var ult = hoja.getLastRow();
  if (ult < FILA_INICIO_DATOS) return { ok: true, encontrado: false };
  var datos = hoja.getRange(FILA_INICIO_DATOS, 1, ult - FILA_INICIO_DATOS + 1, 33).getValues();
  for (var i = 0; i < datos.length; i++) {
    var f = datos[i];
    if (String(f[COL.CONTRATO - 1] || '').trim() === contrato) {
      return { ok: true, encontrado: true,
        cliente: String(f[COL.CLIENTE - 1] || ''), cedula: String(f[COL.CEDULA - 1] || ''),
        placa: String(f[COL.PLACA - 1] || ''), celular: String(f[COL.CELULAR - 1] || ''),
        valorMoto: Number(String(f[26] || '').replace(/[^0-9.-]/g, '')) || 0,
        marca: String(f[27] || ''), referencia: String(f[28] || '') };
    }
  }
  return { ok: true, encontrado: false };
}

function accionCotRenListar(p) {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(nombreHojaCot(p)), out = [];
  if (!h || h.getLastRow() < 2) return { ok: true, cotizaciones: out };
  var d = h.getRange(2, 1, h.getLastRow() - 1, COT_ENC.length).getValues();
  for (var i = 0; i < d.length; i++) {
    if (!d[i][0]) continue;
    out.push({ id: String(d[i][0]), fecha: fechaCotTxt(d[i][1]), nombre: String(d[i][2]), cedula: String(d[i][3]), placa: String(d[i][4]),
      moto: String(d[i][5]), factura: Number(d[i][6]) || 0, fasecolda: Number(d[i][7]) || 0, contado: Number(d[i][8]) || 0,
      financiado: Number(d[i][9]) || 0, plazo: Number(d[i][10]) || 0, estado: String(d[i][11]), fechaAcep: fechaCotTxt(d[i][12]),
      aseguradora: String(d[i][13]), forma: String(d[i][14]), rc: String(d[i][15]), ap: String(d[i][16]),
      valorFinal: Number(d[i][17]) || 0, obs: String(d[i][18]), contrato: String(d[i][19]) });
  }
  return { ok: true, cotizaciones: out };
}

function accionCotRenGuardar(p) {
  var nombre = String(p.nombre || '').trim();
  if (!nombre) return { ok: false, error: 'Falta el nombre del cliente.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var h = hojaCot(SpreadsheetApp.openById(SHEET_ID), p), nueva = String(p.tipo || '') === 'nueva';
    var ahora = new Date(), tz = Session.getScriptTimeZone();
    var pref = (nueva ? 'CTZ-' : 'COT-') + Utilities.formatDate(ahora, tz, 'yyyyMMdd') + '-';
    var n = h.getLastRow(), seq = 1;
    if (n >= 2) {
      var ids = h.getRange(2, 1, n - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        var id = String(ids[i][0]);
        if (id.indexOf(pref) === 0) { var k = parseInt(id.slice(pref.length), 10) || 0; if (k >= seq) seq = k + 1; }
      }
    }
    var id2 = pref + ('00' + seq).slice(-3);
    var num = function (v) { return Number(String(v || '').replace(/[^0-9.-]/g, '')) || 0; };
    var fila = n + 1;
    h.getRange(fila, 1, 1, COT_ENC.length).setValues([[id2, ahora, nombre, "'" + String(p.cedula || ''), String(p.placa || ''),
      String(p.moto || ''), num(p.factura), (nueva ? String(p.estadoMoto || '') : num(p.fasecolda)), num(p.contado), num(p.financiado), num(p.plazo),
      'Pendiente', '', '', '', '', '', '', String(p.obs || '').slice(0, 900), String(p.contrato || '')]]);
    h.getRange(fila, 4).setNumberFormat('@').setValue(String(p.cedula || ''));
    return { ok: true, id: id2 };
  } finally { lock.releaseLock(); }
}

function accionCotRenEstado(p) {
  var id = String(p.id || '').trim(), estado = String(p.estado || '').trim();
  if (COT_ESTADOS.indexOf(estado) < 0) return { ok: false, error: 'Estado no válido.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(nombreHojaCot(p));
    if (!h || h.getLastRow() < 2) return { ok: false, error: 'No hay cotizaciones guardadas.' };
    var ids = h.getRange(2, 1, h.getLastRow() - 1, 1).getValues(), fila = 0;
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) { fila = i + 2; break; }
    if (!fila) return { ok: false, error: 'No se encontró la cotización ' + id + '.' };
    var num = function (v) { return Number(String(v || '').replace(/[^0-9.-]/g, '')) || 0; };
    h.getRange(fila, 12).setValue(estado);
    if (estado === 'Aceptó renovación') {
      h.getRange(fila, 13, 1, 7).setValues([[new Date(), String(p.aseguradora || ''), String(p.forma || ''),
        String(p.rc || ''), String(p.ap || ''), num(p.valorFinal), String(p.obs || '')]]);
      if (num(p.plazo) > 0) h.getRange(fila, 11).setValue(num(p.plazo));
    } else if (estado === 'No aceptó renovación') {
      h.getRange(fila, 13).setValue(new Date());
      h.getRange(fila, 19).setValue(String(p.obs || ''));
    } else {
      h.getRange(fila, 13).clearContent();
    }
    return { ok: true, id: id, estado: estado };
  } finally { lock.releaseLock(); }
}


// ==================== RENOVACIONES: gestiones para el Inicio (nuevo, solo lee) ====================
// Devuelve de la hoja «Gestiones» únicamente las filas de renovación (mensaje enviado, aceptada, no aceptada, vencida, seguimientos).
function accionRenovGestiones() {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName('Gestiones'), out = [];
  if (!h || h.getLastRow() < 2) return { ok: true, gestiones: out };
  var d = h.getRange(2, 1, h.getLastRow() - 1, 6).getValues();
  for (var i = 0; i < d.length; i++) {
    var acc = String(d[i][4] || '');
    if (!/renovaci/i.test(acc)) continue;
    var contrato = String(d[i][1] || '').trim();
    if (!contrato) continue;
    out.push({ fechaISO: formatoISO(d[i][0]), contrato: contrato, cliente: String(d[i][3] || ''), accion: acc });
  }
  return { ok: true, gestiones: out };
}


// ==================== CRUCE SEMANAL ERP: lectura de Protect para el cruce semanal (nuevo, SOLO LEE) ====================
// Devuelve, por cada fila de la hoja Protect: fila, asesor, cédula, cliente, placa, contrato, valor de la columna P y estado.
// No escribe nada y no modifica ninguna hoja.
function numeroErp_(v) {
  if (typeof v === 'number') return isNaN(v) ? null : v;
  var t = String(v === null || v === undefined ? '' : v).replace(/[$\s]/g, '');
  if (!t) return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  else t = t.replace(',', '.');
  var n = Number(t);
  return isNaN(n) ? null : n;
}

function accionErpProtect() {
  var hoja = hojaSeguimiento(SpreadsheetApp.openById(SHEET_ID));
  var ult = hoja.getLastRow(), out = [];
  var ancho = Math.min(Math.max(hoja.getLastColumn(), 26), 44);
  var encP = '';
  try {
    var t = hoja.getRange(1, 16, 2, 1).getDisplayValues();
    encP = String(t[1][0] || t[0][0] || '');
  } catch (e) {}
  if (ult < 2) return { ok: true, filas: out, encabezadoP: encP };
  var datos = hoja.getRange(2, 1, ult - 1, ancho).getValues();
  for (var i = 0; i < datos.length; i++) {
    var f = datos[i];
    var ced = String(f[4] === null || f[4] === undefined ? '' : f[4]).trim();
    var cli = String(f[7] || '').trim();
    var ctr = String(f[13] || '').trim();
    if (!/\d/.test(ced) && !cli && !ctr) continue;
    if (!/\d/.test(ced)) continue;          // fila de títulos o sin cédula
    out.push({ fila: i + 2, asesor: String(f[1] || '').trim(), cedula: ced, cliente: cli, placa: String(f[12] || '').trim(),
      contrato: ctr, valorP: numeroErp_(f[15]), estado: ancho >= 44 ? String(f[43] || '').trim().toUpperCase() : '',
      // para el cruce de los archivos «Plata de terceros»: lo que es de Protect, de RC y de AP en cada contrato
      valorProtect: numeroErp_(f[14]), rc: String(f[20] || '').trim().toUpperCase(), ap: String(f[22] || '').trim().toUpperCase(),
      valorRC: numeroErp_(f[21]), valorAP: numeroErp_(f[25]), forma: String(f[19] || '').trim().toUpperCase(), fechaFirmaISO: formatoISO(f[10]) });
  }
  return { ok: true, filas: out, encabezadoP: encP };
}


// ==================== VERIFICACIÓN BANCARIA: lee la hoja de movimientos del banco (nuevo, SOLO LEE) ====================
// Abre el Google Sheet del banco por su ID (la cuenta que publicó el script debe tener acceso) y devuelve sus filas tal cual
// (las fechas como texto aaaa-mm-dd). El sistema detecta solo las columnas de fecha, valor y descripción. No escribe nada.
// Hoja de Google con los movimientos del banco («Consolidado todas las consignaciones»). Si algún día cambia de hoja,
// cambie este ID (lo que está entre /d/ y /edit en el enlace de la hoja) y publique una Nueva versión.
var BANCO_SHEET_ID = '1RX0Af2Q8dB99JxrvpxDf1Ru23rA0ktbsQA2RLlaNbSg';
var BANCO_HOJA = '';    // nombre de la pestaña; vacío = la primera

function accionBancoLeer(p) {
  var id = String(p.sheetId || BANCO_SHEET_ID || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id)) return { ok: false, error: 'Falta el ID de la hoja del banco en el código (BANCO_SHEET_ID) o no es válido.' };
  var ss;
  try { ss = SpreadsheetApp.openById(id); } catch (e) { return { ok: false, error: 'No pude abrir la hoja del banco. Revise el enlace y que esté en la misma cuenta de Google donde publicó el script. Si junto al nombre del archivo en Google dice «.XLSX», es un Excel y no una hoja de Google: ábralo y use Archivo → Guardar como hoja de cálculo de Google, y pegue el enlace de la copia nueva.' }; }
  var nombreHoja = String(p.hoja || BANCO_HOJA || '').trim();
  var hoja = nombreHoja ? ss.getSheetByName(nombreHoja) : ss.getSheets()[0];
  var pestanas = ss.getSheets().map(function (x) { return x.getName(); });
  if (!hoja) return { ok: false, error: 'No encontré la pestaña «' + nombreHoja + '». Las pestañas de esa hoja son: ' + pestanas.join(', ') + '.' };
  var ult = hoja.getLastRow(), anc = Math.min(Math.max(hoja.getLastColumn(), 1), 20);
  var max = Math.min(Math.max(Number(p.max) || 8000, 100), 20000), tz = Session.getScriptTimeZone();
  var conv = function (fila) { return fila.map(function (v) { return (v instanceof Date) ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v; }); };
  var filas = [], recortado = false;
  if (ult < 1) return { ok: true, nombre: ss.getName(), hoja: hoja.getName(), pestanas: pestanas, filas: [], recortado: false, totalFilas: 0 };
  if (ult <= max) {
    filas = hoja.getRange(1, 1, ult, anc).getValues().map(conv);
  } else {   // hoja muy larga: las primeras 40 filas (títulos) y las últimas
    recortado = true;
    filas = hoja.getRange(1, 1, 40, anc).getValues().map(conv).concat(hoja.getRange(ult - (max - 40) + 1, 1, max - 40, anc).getValues().map(conv));
  }
  return { ok: true, nombre: ss.getName(), hoja: hoja.getName(), pestanas: pestanas, filas: filas, recortado: recortado, totalFilas: ult, desdeCola: recortado ? (ult - (max - 40) + 1) : 0 };
}

/* Escribe el nombre del cliente al frente de cada consignación en la hoja del banco.
   Solo escribe en celdas VACÍAS (nunca pisa lo que usted ya anotó) y solo en la columna indicada. */
// Registra a mano en la hoja «Pagos» una consignación del banco (cliente con otro nombre, SOAT u otro pago).
// SOLO AGREGA una fila al final: nunca modifica ni borra filas existentes. Si ya hay un pago igual (misma fecha, valor y contrato), no lo repite.

// Lee un valor escrito a la colombiana: «92.500» = 92500 (el punto es de miles), «92,5» = 92.5
function valorCOP_(v) {
  if (typeof v === 'number') return v;
  var t = String(v == null ? '' : v).replace(/[^0-9.,]/g, '');
  if (!t) return 0;
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, '');
  else if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else t = t.replace(/,/g, '');
  return Number(t) || 0;
}
// BORRAR UN PAGO REPETIDO de la hoja Pagos (autorizado por la dueña el 28/12/2026; es la ÚNICA excepción de borrado en hojas).
// Protecciones: 1) la fila debe seguir siendo exactamente la que la dueña vio (fecha, contrato, cliente, cuota y valor);
// 2) debe existir OTRA fila igual (nunca se borra el único registro de un pago); 3) antes de borrar se copia la fila completa a la pestaña «Pagos_Borrados».
function accionPagoBorrarRepetido(p) {
  var fila = parseInt(p.fila, 10), iso = String(p.fecha || '').trim(), valor = Math.round(valorCOP_(p.valor));
  var contrato = String(p.contrato || '').trim(), cuota = String(p.cuota || '').trim(), cliente = String(p.cliente || '').trim();
  if (!(fila >= 2)) return { ok: false, error: 'Fila inválida.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), hoja = ss.getSheetByName(HOJA_PAGOS);
    if (!hoja) return { ok: false, error: 'No se encontró la pestaña Pagos.' };
    var ult = hoja.getLastRow(), anc = hoja.getLastColumn();
    if (fila > ult) return { ok: false, error: 'La fila ' + fila + ' ya no existe: vuelva a leer la hoja Pagos.' };
    var nrm = function (t) { return String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    var datos = hoja.getRange(2, 1, ult - 1, anc).getValues();
    var igual = function (r) {
      return formatoISO(r[0]) === iso && String(r[1] || '').trim() === contrato && String(r[4] || '').trim() === cuota &&
             Math.round(Number(r[5] || 0)) === valor && nrm(r[3]) === nrm(cliente);
    };
    var objetivo = datos[fila - 2];
    if (!igual(objetivo)) return { ok: false, error: 'La fila ' + fila + ' cambió desde que la leyó (ya no es ese pago). No se borró nada: vuelva a leer la hoja Pagos.' };
    var otras = 0;
    for (var i = 0; i < datos.length; i++) { if (i !== fila - 2 && igual(datos[i])) otras++; }
    if (!otras) return { ok: false, error: 'No hay otra fila igual a esta: es el único registro de ese pago, por eso no se borra.' };
    var reg = ss.getSheetByName('Pagos_Borrados');
    if (!reg) { reg = ss.insertSheet('Pagos_Borrados'); reg.appendRow(['Borrado el', 'Fila que tenía', 'Borrado por'].concat(hoja.getRange(1, 1, 1, anc).getValues()[0])); reg.setFrozenRows(1); }
    reg.appendRow([new Date(), fila, String(p.por || '')].concat(objetivo));
    hoja.deleteRow(fila);
    return { ok: true, borrada: fila, quedan: otras };
  } catch (err) { return { ok: false, error: 'No se pudo borrar: ' + err.message };
  } finally { lock.releaseLock(); }
}

function accionBancoPagoManual(p) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(p.fecha || '').trim());
  var valor = Math.round(valorCOP_(p.valor));
  var contrato = String(p.contrato || '').trim();
  var cliente = String(p.cliente || '').trim();
  var cuota = String(p.cuota || '').trim();
  var cedula = String(p.cedula || '').trim();
  var nota = String(p.nota || '').trim();
  if (!m) return { ok: false, error: 'Fecha inválida.' };
  if (!(valor > 0)) return { ok: false, error: 'El valor debe ser mayor a 0.' };
  if (!contrato) return { ok: false, error: 'Falta el contrato (o la palabra SOAT / OTRO).' };
  if (!cliente) return { ok: false, error: 'Falta el nombre o detalle.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var hoja = ss.getSheetByName(HOJA_PAGOS);
    if (!hoja) {
      hoja = ss.insertSheet(HOJA_PAGOS);
      hoja.appendRow(['Fecha de pago', 'N° contrato', 'Cédula', 'Cliente', 'N° de cuota', 'Valor pagado', 'Comprobante / nota', 'Registrado por']);
    }
    var iso = m[1] + '-' + m[2] + '-' + m[3];
    var ult = hoja.getLastRow();
    if (ult >= 2) {
      var datos = hoja.getRange(2, 1, ult - 1, 6).getValues();
      for (var i = 0; i < datos.length; i++) {
        if (formatoISO(datos[i][0]) === iso && Math.round(Number(datos[i][5] || 0)) === valor && String(datos[i][1] || '').trim() === contrato) {
          return { ok: true, repetido: true, escritas: 0, mensaje: 'Ya había un pago igual en la hoja Pagos (fila ' + (i + 2) + '); no se repitió.' };
        }
      }
    }
    // Ubica cada dato por el TÍTULO de su columna (la hoja tiene «Comprobante» antes de «nota»); si no encuentra títulos usa el orden antiguo.
    var anc = Math.max(hoja.getLastColumn(), 8), enc = hoja.getRange(1, 1, 1, anc).getValues()[0].map(function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); });
    var ix = function (re, defecto) { for (var j = 0; j < enc.length; j++) { if (re.test(enc[j])) return j; } return defecto; };
    var fila = []; for (var q = 0; q < anc; q++) fila.push('');
    var fechaCel = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    fila[ix(/^fecha/, 0)] = fechaCel; fila[ix(/contrato/, 1)] = contrato; fila[ix(/^c[eé]?dula|^cedula/, 2)] = cedula; fila[ix(/^cliente/, 3)] = cliente;
    fila[ix(/cuota/, 4)] = cuota; fila[ix(/^valor/, 5)] = valor; fila[ix(/^nota/, 6)] = nota; fila[ix(/^registr/, 7)] = 'Verificación bancaria (manual)';
    hoja.appendRow(fila);
    var nf = hoja.getLastRow(); hoja.getRange(nf, ix(/^fecha/, 0) + 1).setNumberFormat('dd/MM/yyyy');
    SpreadsheetApp.flush();
    return { ok: true, escritas: 1, fila: nf };
  } catch (err) {
    return { ok: false, error: 'No se pudo registrar el pago: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

/* Escribe «Cruzado» / «Sin cruce» al frente de cada consignación, en UNA sola columna que administra el CRM.
   Formato compacto (para que la dirección sea corta): f0 = primera fila; s = un carácter por fila (C = Cruzado, S = Sin cruce, - = no tocar);
   sum = suma de los valores de las filas marcadas (el CRM la manda para comprobar que la hoja no se movió).
   Nunca toca las columnas del banco ni la del nombre. Solo cambia celdas vacías o que ya dicen «Cruzado» / «Sin cruce». */
function accionBancoEstadoCruce(p) {
  var id = String(p.sheetId || BANCO_SHEET_ID || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id)) return { ok: false, error: 'Falta el ID de la hoja del banco.' };
  var col = Math.max(2, Math.min(Number(p.col) || 8, 40)), vc = Math.max(1, Math.min(Number(p.vc) || 0, 40));
  if (!vc || vc === col) return { ok: false, error: 'Falta la columna del valor.' };
  var f0 = Number(p.f0) || 0, cad = String(p.s || '').replace(/[^CS\-]/g, '');
  if (!(f0 >= 2) || !cad) return { ok: true, escritas: 0, desfasadas: 0, ocupadas: 0 };
  if (cad.length > 2000) return { ok: false, error: 'Demasiadas filas de una vez (máximo 2000).' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss;
    try { ss = SpreadsheetApp.openById(id); } catch (e) { return { ok: false, error: 'No pude abrir la hoja del banco.' }; }
    var nombreHoja = String(p.hoja || BANCO_HOJA || '').trim();
    var hoja = nombreHoja ? ss.getSheetByName(nombreHoja) : ss.getSheets()[0];
    if (!hoja) return { ok: false, error: 'No encontré la pestaña del banco.' };
    var hdrFila = Number(p.hdrFila) || 0, hdr = String(p.hdr || 'Cruce banco');
    if (hdrFila > 0) {
      var ch = hoja.getRange(hdrFila, col), vh = String(ch.getValue() || '').trim();
      if (vh === '') { ch.setValue(hdr); try { hoja.getRange(hdrFila, col - 1).copyTo(ch, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); if (hoja.getColumnWidth(col) < 110) hoja.setColumnWidth(col, 110); } catch (e0) {} }
      else if (vh !== hdr) return { ok: false, error: 'La columna ' + col + ' ya tiene el título «' + vh + '»: el CRM no la usa.' };
    }
    var n = Math.min(cad.length, hoja.getLastRow() - f0 + 1);
    if (n < 1) return { ok: true, escritas: 0, desfasadas: cad.length, ocupadas: 0 };
    var vals = hoja.getRange(f0, vc, n, 1).getValues(), act = hoja.getRange(f0, col, n, 1).getValues();
    var sum = 0, marc = 0, i;
    for (i = 0; i < n; i++) { if (cad.charAt(i) !== '-') { sum += Math.round(Number(vals[i][0]) || 0); marc++; } }
    if (sum !== Math.round(Number(p.sum))) return { ok: true, escritas: 0, desfasadas: marc, ocupadas: 0 };
    var esc = 0, ocup = 0, cambio = false;
    for (i = 0; i < n; i++) {
      var c = cad.charAt(i); if (c === '-') continue;
      var e = c === 'C' ? 'Cruzado' : 'Sin cruce', a = String(act[i][0] || '').trim();
      if (a === e) continue;
      if (a !== '' && a !== 'Cruzado' && a !== 'Sin cruce') { ocup++; continue; }
      act[i][0] = e; esc++; cambio = true;
    }
    if (cambio) { hoja.getRange(f0, col, n, 1).setValues(act); SpreadsheetApp.flush(); }
    return { ok: true, escritas: esc, desfasadas: 0, ocupadas: ocup };
  } catch (err) {
    return { ok: false, error: 'No se pudo escribir el estado: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

/* En la hoja «Pagos»: columna «Cruce banco» (normalmente la J) con la frase «ya registrado» cuando el pago ya quedó anotado en la hoja del banco.
   Formato compacto: f0 = primera fila; s = un carácter por fila (R = escribir «ya registrado»; F = escribir «falta registrar»; . = dejar vacía; - = no tocar);
   sum = suma de «Valor pagado» de las filas R y «.» (comprueba que la hoja no se movió).
   Solo toca esa columna: escribe si está vacía o tenía una frase del CRM; limpia solo frases del CRM; respeta lo que usted escriba. */
function accionPagosEstadoBanco(p) {
  var f0 = Number(p.f0) || 0, cad = String(p.s || '').replace(/[^RF.\-]/g, '');
  if (!(f0 >= 2) || !cad) return { ok: true, escritas: 0, desfasadas: 0, ocupadas: 0 };
  if (cad.length > 2000) return { ok: false, error: 'Demasiadas filas de una vez (máximo 2000).' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var hoja = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_PAGOS);
    if (!hoja) return { ok: false, error: 'No encontré la pestaña Pagos.' };
    var anc = Math.max(hoja.getLastColumn(), 8), enc = hoja.getRange(1, 1, 1, anc).getValues()[0].map(function (x) { return String(x || '').trim(); });
    var col = 0, vc = 0, ult = 0, j;
    for (j = 0; j < enc.length; j++) {
      var h = enc[j].toLowerCase();
      if (h !== '') ult = j + 1;
      if (!col && h === 'cruce banco') col = j + 1;
      if (!vc && /^valor/.test(h)) vc = j + 1;
    }
    if (!vc) vc = 6;
    if (!col) { col = ult + 1; var ch = hoja.getRange(1, col); ch.setValue('Cruce banco'); try { hoja.getRange(1, ult).copyTo(ch, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); if (hoja.getColumnWidth(col) < 110) hoja.setColumnWidth(col, 110); } catch (e0) {} }
    var n = Math.min(cad.length, hoja.getLastRow() - f0 + 1);
    if (n < 1) return { ok: true, escritas: 0, desfasadas: cad.length, ocupadas: 0 };
    var vals = hoja.getRange(f0, vc, n, 1).getValues(), act = hoja.getRange(f0, col, n, 1).getValues();
    var sum = 0, marc = 0, i;
    for (i = 0; i < n; i++) { if (cad.charAt(i) !== '-') { sum += Math.round(Number(vals[i][0]) || 0); marc++; } }
    if (sum !== Math.round(Number(p.sum))) return { ok: true, escritas: 0, desfasadas: marc, ocupadas: 0 };
    var esc = 0, ocup = 0, cambio = false;
    for (i = 0; i < n; i++) {
      var c = cad.charAt(i); if (c === '-') continue;
      var e = c === 'R' ? 'ya registrado' : (c === 'F' ? 'falta registrar' : ''), a = String(act[i][0] || '').trim();
      if (a === e) continue;
      var propio = (a === '' || a === 'ya registrado' || a === 'falta registrar' || a === 'En banco' || a === 'No aparece' || a === 'Pendiente');
      if (!propio) { ocup++; continue; }
      act[i][0] = e; esc++; cambio = true;
    }
    if (cambio) { hoja.getRange(f0, col, n, 1).setValues(act); SpreadsheetApp.flush(); }
    return { ok: true, escritas: esc, desfasadas: 0, ocupadas: ocup };
  } catch (err) {
    return { ok: false, error: 'No se pudo escribir el estado en Pagos: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function accionBancoAnotar(p) {
  var id = String(p.sheetId || BANCO_SHEET_ID || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id)) return { ok: false, error: 'Falta el ID de la hoja del banco.' };
  var items;
  try { items = JSON.parse(p.items || '[]'); } catch (e) { return { ok: false, error: 'Lista de nombres inválida.' }; }
  if (!items.length) return { ok: true, escritas: 0, omitidas: 0 };
  if (items.length > 600) return { ok: false, error: 'Demasiados movimientos de una vez (máximo 600).' };
  var col = Math.max(1, Math.min(Number(p.col) || 7, 40));
  var ss;
  try { ss = SpreadsheetApp.openById(id); } catch (e) { return { ok: false, error: 'No pude abrir la hoja del banco.' }; }
  var nombreHoja = String(p.hoja || BANCO_HOJA || '').trim();
  var hoja = nombreHoja ? ss.getSheetByName(nombreHoja) : ss.getSheets()[0];
  if (!hoja) return { ok: false, error: 'No encontré la pestaña del banco.' };
  var esc = 0, omit = 0;
  var sobre = String(p.sobre || '').split('|').filter(function (x) { return x; });
  var hdrFila = Number(p.hdrFila) || 0;
  if (hdrFila > 0 && p.hdr && String(hoja.getRange(hdrFila, col).getValue() || '').trim() === '') hoja.getRange(hdrFila, col).setValue(String(p.hdr));
  items.forEach(function (it) {
    var f = Number(it.fila), nom = String(it.cliente || '').trim();
    if (!(f > 0) || !nom) { omit++; return; }
    var cel = hoja.getRange(f, col);
    var act = String(cel.getValue() || '').trim();
    if (act === nom) { omit++; return; }
    if (act !== '' && sobre.indexOf(act) < 0) { omit++; return; }   // solo se pisa lo que el propio CRM escribió (p. ej. «Sin cruce» → «Cruzado»)
    cel.setValue(nom); esc++;
  });
  SpreadsheetApp.flush();
  return { ok: true, escritas: esc, omitidas: omit };
}


/* ===== Cuentas con Seguros Mundial: lee la hoja «Estado de Facturas» (solo lectura) =====
   Se lee todo lo que haya (hasta 20 columnas); el sistema ubica cada dato por el título de su columna. */
var MUNDIAL_SHEET_ID = '1G1pHHVPcRVaJ_qqm1bYZBk2Yl1QpIfnVSWmHIUV1te4';   // ID de la hoja «Estado de Facturas» (lo que va entre /d/ y /edit en su enlace); también se puede pegar en el módulo
var MUNDIAL_HOJA = '';       // nombre de la pestaña; vacío = la primera
function accionMundialLeer(p) {
  var id = String(p.sheetId || MUNDIAL_SHEET_ID || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id)) return { ok: false, error: 'Falta el ID de la hoja «Estado de Facturas». Péguelo en el módulo «Facturación Mundial» o en MUNDIAL_SHEET_ID dentro del código.' };
  var ss;
  try { ss = SpreadsheetApp.openById(id); } catch (e) { return { ok: false, error: 'No pude abrir la hoja de facturas. Revise el enlace y que esté en la misma cuenta de Google donde publicó el script.' }; }
  var nombreHoja = String(p.hoja || MUNDIAL_HOJA || '').trim();
  var hoja = nombreHoja ? ss.getSheetByName(nombreHoja) : ss.getSheets()[0];
  var pestanas = ss.getSheets().map(function (x) { return x.getName(); });
  if (!hoja) return { ok: false, error: 'No encontré la pestaña «' + nombreHoja + '». Las pestañas son: ' + pestanas.join(', ') + '.' };
  var ult = hoja.getLastRow(), anc = Math.min(Math.max(hoja.getLastColumn(), 1), 20), tz = Session.getScriptTimeZone();
  if (ult < 1) return { ok: true, nombre: ss.getName(), hoja: hoja.getName(), pestanas: pestanas, filas: [] };
  var max = Math.min(ult, 20000);
  var filas = hoja.getRange(1, 1, max, anc).getValues().map(function (f) {
    return f.map(function (v) { return (v instanceof Date) ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v; });
  });
  return { ok: true, nombre: ss.getName(), hoja: hoja.getName(), pestanas: pestanas, filas: filas, totalFilas: ult };
}


/* ===== Facturación Mundial: registrar y corregir cobros en «Estado de Facturas» =====
   Cada dato se escribe en la columna que tenga ese TÍTULO en la fila 1 (así sigue funcionando si se insertan columnas, como «# factura Retorno»).
   Solo toca la fila que se guarda; nunca borra filas. Las únicas pólizas válidas son estas tres; el producto sale de la póliza. */
var MUNDIAL_POLIZAS = { '2000725842': 'AP', '2000722986': 'RC', '2000743946': 'VG' };
function mundialColumnas_(hoja) {
  var ult = Math.max(hoja.getLastColumn(), 1), enc = hoja.getRange(1, 1, 1, ult).getValues()[0];
  var n = function (t) { return String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); };
  var c = {};
  enc.forEach(function (t, j) {
    var h = n(t); if (!h) return;
    if (/carpeta/.test(h)) c.carpeta = j;
    else if (/factura/.test(h) && /retorno/.test(h)) c.facRet = j;
    else if (/factura/.test(h) && c.fac == null) c.fac = j;
    else if (/periodo.*desde/.test(h)) c.desde = j;
    else if (/periodo.*hasta/.test(h)) c.hasta = j;
    else if ((/radicad/.test(h) && /home/.test(h)) || /certificad/.test(h)) c.radHome = j;   // «Radicado Home» (antes) o «No. CERTIFICADO» (ahora)
    else if (/radicad/.test(h) && /(correo|rc)/.test(h)) c.radCorreo = j;
    else if (/^#?\s*cobro/.test(h)) c.cobro = j;
    else if (/^#?\s*poliza/.test(h)) c.poliza = j;
    else if (/^producto/.test(h)) c.producto = j;
    else if (/^valor cobrado/.test(h)) c.valor = j;
    else if (/prima base/.test(h)) c.prima = j;
    else if (/retorno/.test(h) && !/^%/.test(h)) c.retorno = j;
    else if (/^%/.test(h)) c.pct = j;
    else if (/^estado/.test(h)) c.estado = j;
    else if (/fecha limite/.test(h)) c.limite = j;
    else if (/observ/.test(h)) c.obs = j;
  });
  return { c: c, ancho: ult };
}
function accionMundialGuardar(p) {
  var id = String(p.sheetId || MUNDIAL_SHEET_ID || '').trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id)) return { ok: false, error: 'Falta el ID de la hoja «Estado de Facturas».' };
  var d;
  try { d = JSON.parse(p.datos || '{}'); } catch (e) { return { ok: false, error: 'Datos inválidos.' }; }
  var pol = String(d.poliza || '').replace(/\D/g, '');
  if (!MUNDIAL_POLIZAS[pol]) return { ok: false, error: 'La póliza debe ser una de estas: 2000725842 (AP), 2000722986 (RC) o 2000743946 (VG).' };
  var fac = String(d.factura || '').trim();
  if (!fac) return { ok: false, error: 'Falta el número de factura.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intente de nuevo en unos segundos.' };
  try {
    var ss; try { ss = SpreadsheetApp.openById(id); } catch (e) { return { ok: false, error: 'No pude abrir la hoja de facturas.' }; }
    var nombreHoja = String(p.hoja || MUNDIAL_HOJA || '').trim();
    var hoja = nombreHoja ? ss.getSheetByName(nombreHoja) : ss.getSheets()[0];
    if (!hoja) return { ok: false, error: 'No encontré la pestaña de facturas.' };
    var mp = mundialColumnas_(hoja), C = mp.c, falta = [];
    ['fac', 'poliza', 'producto', 'valor', 'retorno', 'estado'].forEach(function (k) { if (C[k] == null) falta.push(k); });
    if (falta.length) return { ok: false, error: 'No encuentro en la fila 1 de la hoja las columnas: ' + falta.join(', ') + '. No escribo para no dañar la hoja.' };
    var fecha = function (t) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || '')); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : ''; };
    var nro = function (t) { if (t === '' || t == null) return ''; var n = Number(String(t).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? '' : n; };
    // Regla de retorno NG sobre la prima base: RC 3,75 % · AP 10 % · VG sin retorno.
    var REGLA = { '2000722986': 3.75, '2000725842': 10 }, prima0 = nro(d.prima), ret0 = nro(d.retorno), pct0 = nro(d.pct);
    if (pol === '2000743946') { ret0 = ''; pct0 = ''; }
    else if (REGLA[pol]) { if (pct0 === '') pct0 = REGLA[pol]; if (ret0 === '' && prima0 !== '') ret0 = Math.round(prima0 * pct0 / 100); }
    else if (pct0 === '' && prima0 && ret0 !== '') pct0 = Math.round(ret0 / prima0 * 10000) / 100;
    var valores = { fac: fac, desde: fecha(d.desde), hasta: fecha(d.hasta), radHome: String(d.radHome || '').trim(), radCorreo: String(d.radCorreo || '').trim(), cobro: nro(d.cobro),
      poliza: Number(pol), producto: MUNDIAL_POLIZAS[pol], valor: nro(d.valor), prima: prima0, facRet: String(d.facRet || '').trim(), carpeta: String(d.carpeta || '').trim(), retorno: ret0, pct: pct0,
      estado: String(d.estado || '').trim(), limite: fecha(d.limite), obs: String(d.obs || '').trim() };
    var ult = hoja.getLastRow(), colFac = ult > 1 ? hoja.getRange(1, C.fac + 1, ult, 1).getValues() : [[]], colPol = ult > 1 ? hoja.getRange(1, C.poliza + 1, ult, 1).getValues() : [[]];
    var colCob = (C.cobro != null && ult > 1) ? hoja.getRange(1, C.cobro + 1, ult, 1).getValues() : null;
    var objetivo, nueva = (String(p.modo) !== 'editar');
    if (nueva) {
      for (var i = 1; i < colFac.length; i++) {
        if (String(colFac[i][0]).trim() === fac && String(colPol[i][0]).replace(/\D/g, '') === pol) {
          if (colCob && String(colCob[i][0]) === String(valores.cobro) && !String(p.forzar || '')) return { ok: false, duplicado: true, error: 'Ya existe esta factura con esta póliza y este # de cobro (fila ' + (i + 1) + '). Si es otro cobro, cambie el # de cobro.' };
        }
      }
      var ultima = 1; for (var j = 1; j < colFac.length; j++) { if (String(colFac[j][0]).trim() !== '' || String(colPol[j][0]).trim() !== '') ultima = j + 1; }
      objetivo = ultima + 1;
    } else {
      objetivo = Number(p.fila);
      if (!(objetivo > 1) || objetivo > ult) return { ok: false, error: 'La fila a corregir no es válida.' };
      var esp = String(p.esperada || '');
      var actual = String(colFac[objetivo - 1][0]).trim() + '|' + String(colPol[objetivo - 1][0]).replace(/\D/g, '');
      if (esp && actual !== esp) return { ok: false, error: 'La hoja cambió: la fila ' + objetivo + ' ya no es la misma (ahora dice ' + actual + '). Vuelva a leer la hoja y repita la corrección.' };
    }
    // se parte de lo que ya hay en la fila (para no borrar columnas que este formulario no maneja) y se escriben solo las columnas conocidas
    var fila = nueva ? new Array(mp.ancho).fill('') : hoja.getRange(objetivo, 1, 1, mp.ancho).getValues()[0];
    Object.keys(valores).forEach(function (k) { if (C[k] != null) fila[C[k]] = valores[k]; });
    hoja.getRange(objetivo, 1, 1, mp.ancho).setValues([fila]);
    ['desde', 'hasta', 'limite'].forEach(function (k) { if (C[k] != null) hoja.getRange(objetivo, C[k] + 1).setNumberFormat('d/m/yyyy'); });
    ['valor', 'prima', 'retorno'].forEach(function (k) { if (C[k] != null) hoja.getRange(objetivo, C[k] + 1).setNumberFormat('$ #,##0'); });
    // si la columna del % está con formato de porcentaje (3,75 % se guarda como 0,0375), se escribe como fracción
    if (C.pct != null && valores.pct !== '') { var cp = hoja.getRange(objetivo, C.pct + 1); if (/%/.test(String(cp.getNumberFormat() || ''))) cp.setValue(Number(valores.pct) / 100); }
    SpreadsheetApp.flush();
    return { ok: true, fila: objetivo, nueva: nueva };
  } finally { lock.releaseLock(); }
}


/* ===== Gestión de reclamaciones (hurto o pérdida total): casos guardados en la pestaña «Reclamaciones» de la hoja Protect =====
   Lo que se escribe: un renglón por caso (la columna W guarda el formulario completo para poder reabrirlo). Nunca borra renglones. */
var HOJA_RECLAMACIONES = 'Reclamaciones';
var REC_ENC = ['Fecha de registro', 'N.º de garantía', 'Placa', 'Cédula', 'Titular', 'Correo', 'Siniestro', 'Fecha del siniestro', 'Fecha de notificación', 'Veredicto', '% de daño',
  'Valor base', 'Bono', 'Trámites', 'Abono al crédito', 'Bono al titular', 'Causales', 'Documentos pendientes', 'Seguimiento', 'Nota', 'Registrado por', 'Asunto del correo', 'Datos del caso (no tocar)'];
var REC_VEREDICTO = { si: 'Procede', no: 'No procede', pend: 'Faltan documentos' };
function hojaReclamaciones_(ss) {
  var h = ss.getSheetByName(HOJA_RECLAMACIONES);
  if (h) return h;
  h = ss.insertSheet(HOJA_RECLAMACIONES);
  h.getRange(1, 1, 1, REC_ENC.length).setValues([REC_ENC]).setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0B1F4B').setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
  h.setRowHeight(1, 42); h.setFrozenRows(1);
  h.getRange('A2:A').setNumberFormat('dd/MM/yyyy HH:mm');
  h.getRange('L2:P').setNumberFormat('"$"#,##0');
  var anchos = [130, 100, 80, 110, 220, 190, 80, 110, 110, 130, 70, 110, 110, 110, 110, 120, 320, 320, 130, 220, 130, 260, 120];
  for (var i = 0; i < anchos.length; i++) h.setColumnWidth(i + 1, anchos[i]);
  h.getRange('S2:S').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Recibida', 'En revisión', 'Respuesta enviada', 'Bono entregado', 'Cerrada'], true).setAllowInvalid(true).build());
  h.getRange(1, 1, 1, REC_ENC.length).createFilter();
  return h;
}
function recTxt_(v) { return (v instanceof Date) ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') : String(v == null ? '' : v); }
function recNum_(v) { var n = Number(v); return isNaN(n) ? '' : n; }
function recFechaISO_(t) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t || '')); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : ''; }

function accionReclamacionGuardar(b) {
  var pl = b.payload || {}, d = pl.datos || {}, r = pl.resultado || {}, co = pl.correo || {};
  if (!d.gar && !d.placa && !d.cc) return { ok: false, error: 'Falta el número de garantía, la placa o la cédula.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intente de nuevo en unos segundos.' };
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), h = hojaReclamaciones_(ss), fila = Number(b.fila) || 0, nueva = !(fila >= 2 && fila <= h.getLastRow());
    var causales = (r.causales || []).join(' | '), pend = (r.pendientes || []).join(' | '), tram = (r.tramites || []).map(function (t) { return t.c + ': ' + t.v; }).join(' | ');
    var seg = nueva ? '' : String(h.getRange(fila, 19, 1, 2).getValues()[0][0] || ''), nota = nueva ? '' : String(h.getRange(fila, 20).getValue() || '');
    var linea = [nueva ? new Date() : h.getRange(fila, 1).getValue(), String(d.gar || ''), String(d.placa || '').toUpperCase(), String(d.cc || '').replace(/\D/g, ''), String(d.nombre || ''), String(d.email || ''),
      d.tipoS === 'hurto' ? 'Hurto' : 'Daño por accidente', recFechaISO_(d.fS), recFechaISO_(d.fN), REC_VEREDICTO[r.estado] || String(r.estado || ''), recNum_(r.porcentajeDano),
      recNum_(r.valorBase), recNum_(r.bono), tram, recNum_(r.abonoCredito), recNum_(r.bonoTitular), causales, pend, seg || (nueva ? 'Recibida' : ''), nota, String(b.registradoPor || ''), String(co.asunto || ''), JSON.stringify(d)];
    // «Trámites» va como texto (concepto: valor); el total se ve en el bono al titular
    if (nueva) { fila = Math.max(h.getLastRow(), 1) + 1; }
    h.getRange(fila, 1, 1, linea.length).setValues([linea]);
    h.getRange(fila, 8, 1, 2).setNumberFormat('dd/MM/yyyy');
    h.getRange(fila, 12, 1, 1).setNumberFormat('"$"#,##0'); h.getRange(fila, 13, 1, 1).setNumberFormat('"$"#,##0'); h.getRange(fila, 15, 1, 2).setNumberFormat('"$"#,##0');
    SpreadsheetApp.flush();
    return { ok: true, fila: fila, nueva: nueva };
  } finally { lock.releaseLock(); }
}

function accionReclamacionListar(p) {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_RECLAMACIONES);
  if (!h || h.getLastRow() < 2) return { ok: true, casos: [] };
  var n = h.getLastRow() - 1, d = h.getRange(2, 1, n, 21).getValues(), out = [], inv = { 'Procede': 'si', 'No procede': 'no', 'Faltan documentos': 'pend' };
  for (var i = d.length - 1; i >= 0; i--) {
    var f = d[i]; if (!String(f[4] || '').trim() && !String(f[2] || '').trim()) continue;
    out.push({ fila: i + 2, fecha: recTxt_(f[0]).slice(0, 10), garantia: String(f[1] || ''), placa: String(f[2] || ''), cedula: String(f[3] || ''), nombre: String(f[4] || ''), tipo: String(f[6] || ''),
      veredicto: inv[String(f[9] || '')] || String(f[9] || ''), bonoTitular: Number(f[15]) || 0, seguimiento: String(f[18] || ''), nota: String(f[19] || ''), registradoPor: String(f[20] || '') });
    if (out.length >= 400) break;
  }
  return { ok: true, casos: out };
}

function accionReclamacionTraer(p) {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_RECLAMACIONES), fila = Number(p.fila);
  if (!h || !(fila >= 2) || fila > h.getLastRow()) return { ok: false, error: 'Ese caso ya no está en la hoja.' };
  var j = String(h.getRange(fila, 23).getValue() || ''), datos = null;
  try { datos = JSON.parse(j); } catch (e) { return { ok: false, error: 'El caso no trae el formulario completo (¿se editó la columna W a mano?).' }; }
  return { ok: true, fila: fila, datos: datos };
}

function accionReclamacionEstado(p) {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_RECLAMACIONES), fila = Number(p.fila);
  if (!h || !(fila >= 2) || fila > h.getLastRow()) return { ok: false, error: 'Ese caso ya no está en la hoja.' };
  var ok = ['Recibida', 'En revisión', 'Respuesta enviada', 'Bono entregado', 'Cerrada', ''], seg = String(p.seguimiento || '');
  if (ok.indexOf(seg) < 0) return { ok: false, error: 'Estado de seguimiento no válido.' };
  h.getRange(fila, 19).setValue(seg);
  SpreadsheetApp.flush();
  return { ok: true };
}


// ==================== RECUPERACIÓN DE CLIENTES (nuevo): gestiones sobre clientes cancelados o vencidos ====================
// Solo escribe la pestaña nueva «Recuperacion_Gestiones» (una fila por cada gestión o clasificación; nada se borra ni se edita).
// No modifica Protect ni ninguna otra hoja.
var HOJA_RECUP = 'Recuperacion_Gestiones';
var RECUP_ENC = ['Fecha y hora', 'Clave del cliente', 'Cliente', 'Cédula', 'Celular', 'Tipo', 'Resultado', 'Motivo de cancelación', 'Próximo contacto', 'Valor póliza nueva', 'Nota', 'Registrado por', 'Placa', 'Producto', 'Asesor que vendió', 'Comisión asesor'];

function accionRecupLeer() {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_RECUP), out = [];
  if (!h || h.getLastRow() < 2) return { ok: true, gestiones: out };
  var d = h.getRange(2, 1, h.getLastRow() - 1, RECUP_ENC.length).getDisplayValues();
  for (var i = 0; i < d.length; i++) {
    if (!String(d[i][1] || '').trim()) continue;
    out.push({ fecha: String(d[i][0]), clave: String(d[i][1]), cliente: String(d[i][2]), cedula: String(d[i][3]), celular: String(d[i][4]),
      tipo: String(d[i][5]), resultado: String(d[i][6]), motivo: String(d[i][7]), proximo: String(d[i][8]), valor: Number(String(d[i][9]).replace(/[^0-9.-]/g, '')) || 0,
      nota: String(d[i][10]), por: String(d[i][11]), placa: String(d[i][12]), producto: String(d[i][13] || ''), vendedor: String(d[i][14] || ''), comision: Number(String(d[i][15] || '').replace(/[^0-9.-]/g, '')) || 0 });
  }
  return { ok: true, gestiones: out };
}

function accionRecupGuardar(p) {
  var clave = String(p.clave || '').trim();
  if (!clave) return { ok: false, error: 'Falta la clave del cliente.' };
  var tipo = String(p.tipo || 'gestion');
  if (tipo !== 'gestion' && tipo !== 'motivo' && tipo !== 'telefono') return { ok: false, error: 'Tipo no válido.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), h = ss.getSheetByName(HOJA_RECUP);
    if (!h) {
      h = ss.insertSheet(HOJA_RECUP);
      h.getRange(1, 1, 1, RECUP_ENC.length).setValues([RECUP_ENC]).setFontWeight('bold').setBackground('#13223f').setFontColor('#ffffff');
      h.setFrozenRows(1);
      h.getRange(1, 1, 2000, RECUP_ENC.length).setNumberFormat('@');   // todo como texto: fechas y cédulas no se transforman
    }
    for (var c = 14; c <= RECUP_ENC.length; c++) {   // hoja creada con una versión anterior: agrega los encabezados nuevos
      if (!String(h.getRange(1, c).getValue() || '').trim()) {
        h.getRange(1, c).setValue(RECUP_ENC[c - 1]).setFontWeight('bold').setBackground('#13223f').setFontColor('#ffffff');
      }
    }
    var ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    var fila = h.getLastRow() + 1;
    h.getRange(fila, 1, 1, RECUP_ENC.length).setNumberFormat('@').setValues([[ahora, clave, String(p.cliente || ''), String(p.cedula || ''), String(p.celular || ''),
      tipo, String(p.resultado || ''), String(p.motivo || ''), String(p.proximo || ''), String(p.valor || ''), String(p.nota || '').slice(0, 900), String(p.por || ''), String(p.placa || ''), String(p.producto || ''), String(p.vendedor || ''), String(p.comision || '')]]);
    return { ok: true, fila: fila };
  } finally {
    lock.releaseLock();
  }
}


// ==================== CARTERA EN MORA: foto de cada cierre de mes (nuevo) ====================
// Guarda en la pestaña nueva «Mora_Historico» cuánto se debía al cierre de un mes, por asesor, para poder comparar mes a mes.
// Si ya había una foto de ese mes, la reemplaza (queda la última). No modifica Protect ni Pagos.
var HOJA_MORA = 'Mora_Historico';
var MORA_ENC = ['Mes', 'Año', 'Asesor', 'Clientes en mora', '1 a 30 días', '31 a 60 días', 'Más de 60 días', 'Total en mora', 'Guardado', 'Guardado por'];

function accionMoraLeer() {
  var h = SpreadsheetApp.openById(SHEET_ID).getSheetByName(HOJA_MORA), out = [];
  if (!h || h.getLastRow() < 2) return { ok: true, filas: out };
  var d = h.getRange(2, 1, h.getLastRow() - 1, MORA_ENC.length).getDisplayValues();
  for (var i = 0; i < d.length; i++) {
    if (!d[i][0]) continue;
    var n = function (v) { return Number(String(v).replace(/[^0-9.-]/g, '')) || 0; };
    out.push({ mes: n(d[i][0]), anio: n(d[i][1]), asesor: String(d[i][2]), clientes: n(d[i][3]), b1: n(d[i][4]), b2: n(d[i][5]), b3: n(d[i][6]), total: n(d[i][7]), guardado: String(d[i][8]), por: String(d[i][9]) });
  }
  return { ok: true, filas: out };
}

function accionMoraGuardar(p) {
  var mes = Number(p.mes), anio = Number(p.anio), filas;
  if (!(mes >= 1 && mes <= 12) || !(anio >= 2000)) return { ok: false, error: 'Mes o año no válido.' };
  try { filas = JSON.parse(String(p.filas || '[]')); } catch (e) { return { ok: false, error: 'Las filas no son válidas.' }; }
  if (!filas.length) return { ok: false, error: 'No hay filas de mora para guardar.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID), h = ss.getSheetByName(HOJA_MORA);
    if (!h) {
      h = ss.insertSheet(HOJA_MORA);
      h.getRange(1, 1, 1, MORA_ENC.length).setValues([MORA_ENC]).setFontWeight('bold').setBackground('#13223f').setFontColor('#ffffff');
      h.setFrozenRows(1);
    }
    var n = h.getLastRow();
    for (var i = n; i >= 2; i--) {   // quita la foto anterior de ese mismo mes
      if (Number(h.getRange(i, 1).getValue()) === mes && Number(h.getRange(i, 2).getValue()) === anio) h.deleteRow(i);
    }
    var ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'), out = [];
    for (var k = 0; k < filas.length; k++) {
      var f = filas[k];
      out.push([mes, anio, String(f.a || ''), Number(f.n) || 0, Number(f.b1) || 0, Number(f.b2) || 0, Number(f.b3) || 0, Number(f.t) || 0, ahora, String(p.por || '')]);
    }
    h.getRange(h.getLastRow() + 1, 1, out.length, MORA_ENC.length).setValues(out);
    return { ok: true, filas: out.length };
  } finally {
    lock.releaseLock();
  }
}


// ==================== CRUCE SEMANAL ERP: arreglos guardados (nuevo) ====================
// Hoja «Cruce_ERP_Ajustes»: cada vez que se marca un cliente como arreglado/aceptado queda aquí, para que al volver a subir el informe
// de la semana siguiente ese cliente salga con su arreglo definido. No toca ninguna otra hoja.
var ERP_AJ_ENC = ['Tipo', 'Clave', 'Cliente', 'Cédula', 'Negocio', 'Decisión', 'Nota', 'Valor Protect', 'Valor ERP', 'Resultado antes', 'Registrado por', 'Fecha', 'Estado'];

function erpAjHoja_(crear) {
  var ss = SpreadsheetApp.openById(SHEET_ID), h = ss.getSheetByName('Cruce_ERP_Ajustes');
  if (!h && crear) {
    h = ss.insertSheet('Cruce_ERP_Ajustes');
    h.getRange(1, 1, 1, ERP_AJ_ENC.length).setValues([ERP_AJ_ENC]).setFontWeight('bold').setBackground('#13223f').setFontColor('#ffffff');
    h.setFrozenRows(1);
  }
  return h;
}

function accionErpAjustesLeer() {
  var h = erpAjHoja_(false), out = [];
  if (!h || h.getLastRow() < 2) return { ok: true, ajustes: out };
  var d = h.getRange(2, 1, h.getLastRow() - 1, ERP_AJ_ENC.length).getValues();
  for (var i = 0; i < d.length; i++) {
    if (String(d[i][12]) !== 'ACTIVO') continue;
    out.push({ tipo: String(d[i][0]), clave: String(d[i][1]), cliente: String(d[i][2]), cedula: String(d[i][3]), negocio: String(d[i][4]),
      decision: String(d[i][5]), nota: String(d[i][6]), valorProtect: d[i][7] === '' ? null : Number(d[i][7]), valorErp: d[i][8] === '' ? null : Number(d[i][8]),
      antes: String(d[i][9]), por: String(d[i][10]), fecha: d[i][11] instanceof Date ? formatoISO(d[i][11]) : String(d[i][11]) });
  }
  return { ok: true, ajustes: out };
}

function accionErpAjuste(p) {
  var tipo = String(p.tipo || '').trim(), clave = String(p.clave || '').trim(), modo = String(p.modo || 'guardar');
  if (!tipo || !clave) return { ok: false, error: 'Falta el cliente o el tipo de archivo.' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var h = erpAjHoja_(true), ult = h.getLastRow(), fila = 0;
    if (ult >= 2) {
      var k = h.getRange(2, 1, ult - 1, 2).getValues();
      for (var i = 0; i < k.length; i++) { if (String(k[i][0]) === tipo && String(k[i][1]) === clave) { fila = i + 2; } }
    }
    if (modo === 'quitar') {
      if (fila) h.getRange(fila, 13).setValue('QUITADO');
      return { ok: true, quitado: true };
    }
    var num = function (v) { var n = Number(v); return (v === '' || v === undefined || v === null || isNaN(n)) ? '' : n; };
    var reg = [tipo, clave, String(p.cliente || ''), "'" + String(p.cedula || ''), String(p.negocio || ''), String(p.decision || 'ARREGLADO'), String(p.nota || ''),
      num(p.valorProtect), num(p.valorErp), String(p.antes || ''), String(p.por || ''), new Date(), 'ACTIVO'];
    if (!fila) fila = h.getLastRow() + 1;
    h.getRange(fila, 1, 1, reg.length).setValues([reg]);
    return { ok: true, fila: fila };
  } finally { lock.releaseLock(); }
}

  return { doGet:doGet, doPost:doPost };
})();

// ========================================================================
// MÓDULO: PM_OMS  (origen: conectores/oms/Codigo_oms.gs)
// ========================================================================
var PM_OMS = (function () {
/**
 * PROTECT MOTOS — Conector de Clientes OMS (igual que el de Cobros, pero para el Google Sheet «Historico polizas»)
 *
 * CÓMO CREARLO (una sola vez):
 *   1) Abre el Google Sheet de clientes OMS ("Historico polizas").
 *   2) Menú Extensiones > Apps Script. Borra lo que haya y pega TODO este archivo. Guarda.
 *      (Si el Sheet se llama distinto a «Historico polizas», cambia SHEET_NOMBRE o pega su ID en SHEET_ID.)
 *   3) Implementar > Nueva implementación > Aplicación web.  Ejecutar como: Yo.  Quién tiene acceso: Cualquier usuario.
 *   4) Copia la URL que termina en /exec y pégala en el botón «Clientes OMS» del CRM.
 *
 * Pagos y comprobantes: se guardan en la pestaña «Pagos_OMS» (se crea sola) y las imágenes en la carpeta de cada cliente, dentro de la carpeta donde está la hoja de OMS (11.Polizas OMS sura / SURA).
 *
 * Lee la hoja de clientes (columnas: Nombre completo, Cedula, Vehiculo, Valor a pagar, Celular, Compra, Fecha inicio,
 * Fecha fin, Estado). NO cobra: sirve para avisar la renovación al año. Guarda los avisos (mensaje enviado, renovó,
 * no renovará) en la pestaña «Gestiones_OMS» (se crea sola). No toca ninguna otra hoja.
 */

// ==================== CONFIGURACIÓN ====================
var TOKEN = 'PM-OMS-2026';
var SHEET_ID = '';                 // ID del Google Sheet (lo que está en su URL entre /d/ y /edit). Si lo dejas vacío, se busca por nombre (SHEET_NOMBRE).
var SHEET_NOMBRE = 'Historico polizas'; // nombre exacto del Google Sheet de clientes OMS
var HOJA_CLIENTES = 'Clientes OMS'; // nombre de la pestaña de clientes; si no existe se usa la que tenga las columnas Cedula y Fecha fin (o la primera)
var HOJA_GESTIONES = 'Gestiones_OMS';
var FILA_ENCABEZADOS = 1;          // fila donde están los títulos
var PLAZO_POR_DEFECTO = 12;        // cuotas de un cliente FINANCIADO si la hoja no trae plazo (se calcula con Fecha inicio y Fecha fin)

// Columnas: se buscan por el NOMBRE del título (sin importar mayúsculas ni tildes). pos = columna por defecto (A=1).
var COLS = [
  { clave: 'cliente',  pos: 1, nombres: ['nombre completo', 'nombre', 'cliente'] },
  { clave: 'cedula',   pos: 2, nombres: ['cedula', 'documento', 'cc'] },
  { clave: 'vehiculo', pos: 3, nombres: ['vehiculo', 'moto', 'placa'] },
  { clave: 'valor',    pos: 4, nombres: ['valor a pagar', 'valor cuota', 'valor'] },
  { clave: 'celular',  pos: 5, nombres: ['celular', 'telefono', 'whatsapp'] },
  { clave: 'forma',    pos: 6, nombres: ['compra', 'forma de pago', 'forma'] },
  { clave: 'inicio',   pos: 7, nombres: ['fecha inicio', 'fecha inicial', 'inicio'] },
  { clave: 'fin',      pos: 8, nombres: ['fecha fin', 'fecha final', 'fecha vencimiento', 'vencimiento', 'fin'] },
  { clave: 'estado',   pos: 9, nombres: ['estado', 'estado del cliente'] }
];
// Columnas opcionales (si algún día las agregas, se leen solas): no hay posición por defecto.
var COLS_OPC = [
  { clave: 'contrato', nombres: ['contrato', 'n contrato', 'numero de contrato'] },
  { clave: 'plazo',    nombres: ['plazo', 'cuotas', 'numero de cuotas'] },
  { clave: 'correo',   nombres: ['correo', 'email', 'correo electronico'] },
  { clave: 'asesor',   nombres: ['asesor'] },
  { clave: 'marca',    nombres: ['marca', 'marca de la moto'] },
  { clave: 'aseguradora', nombres: ['aseguradora', 'compania de seguros', 'compania aseguradora', 'seguro'] },
  { clave: 'direccion',nombres: ['direccion'] }
];

var ENCABEZADOS_GESTIONES = ['Fecha de gestión', 'Referencia', 'Cédula', 'Cliente', 'Acción', 'Registrado por'];
var HOJA_PAGOS = 'Pagos_OMS';
var ENCABEZADOS_PAGOS = ['Fecha de pago', 'Referencia', 'Cédula', 'Cliente', 'Concepto', 'Valor pagado', 'Nota', 'Registrado por', 'Comprobante', 'Carpeta'];
// Los comprobantes se guardan en la MISMA carpeta donde está la hoja «Historico polizas» (por ejemplo ...\11.Polizas OMS sura\SURA),
// dentro de una subcarpeta con la cédula del cliente (se usa la que ya exista; si no, se crea).
// Si quiere otra carpeta, pegue aquí su ID (lo que va después de /folders/ en la URL de la carpeta). Déjelo vacío para usar la de la hoja.
var CARPETA_DESTINO_ID = '';

// ==================== PUNTO DE ENTRADA ====================
function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var salida;
  try {
    if (params.token !== TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      var accion = params.action || 'datos';
      if (accion === 'datos') salida = accionDatos();
      else if (accion === 'maestro_leer') salida = accionMaestroLeer(params);
      else if (accion === 'maestro_guardar') salida = accionMaestroGuardar(params);
      else if (accion === 'estado') salida = accionCambiarEstado(params);
      else if (accion === 'registrarGestion') salida = accionRegistrarGestion(params);
      else if (accion === 'agregar') salida = accionAgregar(params);
      else if (accion === 'registrarPago') salida = accionRegistrarPago(params);
      else if (accion === 'docs_estado') salida = accionDocsEstado(params);
      else if (accion === 'ping') salida = { ok: true, mensaje: 'Conector de Clientes OMS activo', version: 'oms-8' };
      else salida = { ok: false, error: 'Acción desconocida: ' + accion };
    }
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }
  return responder(salida, params.callback);
}

// Solo para subir la imagen del comprobante (no cabe en una URL de GET).
function doPost(e) {
  var salida;
  try {
    var body = (e && e.postData && e.postData.contents) ? JSON.parse(e.postData.contents) : {};
    if (body.token !== TOKEN) salida = { ok: false, error: 'Token inválido.' };
    else if (body.action === 'subirComprobante') salida = accionSubirComprobante(body);
    else salida = { ok: false, error: 'Acción desconocida: ' + body.action };
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }
  return responder(salida, null);
}

function responder(objeto, callback) {
  var json = JSON.stringify(objeto);
  if (callback) return ContentService.createTextOutput(callback + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

// ==================== DATOS ====================
// Abre el Google Sheet de clientes OMS. Una aplicación web NO puede usar "la hoja activa", así que se busca de este orden:
//   1) por el ID de SHEET_ID (lo más seguro);  2) por el nombre SHEET_NOMBRE en tu Drive (el más reciente).
function abrirSS() {
  if (SHEET_ID) return SpreadsheetApp.openById(SHEET_ID);
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (ss) return ss;
  var archivos = DriveApp.getFilesByName(SHEET_NOMBRE), mejor = null;
  while (archivos.hasNext()) {
    var f = archivos.next();
    if (f.getMimeType() !== MimeType.GOOGLE_SHEETS) continue;
    if (!mejor || f.getLastUpdated() > mejor.getLastUpdated()) mejor = f;
  }
  if (!mejor) throw new Error('No encontré el Google Sheet "' + SHEET_NOMBRE + '". Pega su ID en SHEET_ID (está en la URL del Sheet, entre /d/ y /edit).');
  return SpreadsheetApp.openById(mejor.getId());
}

function accionDatos() {
  var ss = abrirSS();
  var hoja = hojaClientes(ss);
  return { ok: true, contratos: leerClientes(hoja).lista, pagos: leerPagos(ss.getSheetByName(HOJA_PAGOS)), gestiones: leerGestiones(ss.getSheetByName(HOJA_GESTIONES)) };
}

// Devuelve cada cliente con el mismo formato que usa el módulo de Cobros.
function leerClientes(hoja) {
  var ultimaFila = hoja.getLastRow(), ultimaCol = hoja.getLastColumn();
  if (ultimaFila <= FILA_ENCABEZADOS || ultimaCol < 1) return { lista: [], mapa: {} };
  var enc = hoja.getRange(FILA_ENCABEZADOS, 1, 1, ultimaCol).getDisplayValues()[0];
  var idx = indicesColumnas(enc);
  var datos = hoja.getRange(FILA_ENCABEZADOS + 1, 1, ultimaFila - FILA_ENCABEZADOS, ultimaCol).getValues();
  var lista = [], mapa = {}, usados = {};
  for (var i = 0; i < datos.length; i++) {
    var f = datos[i];
    var g = function (k) { return idx[k] >= 0 ? f[idx[k]] : ''; };
    var cliente = texto(g('cliente')), cedula = texto(g('cedula'));
    if (!cliente && !cedula) continue;
    var inicio = aFecha(g('inicio')), fin = aFecha(g('fin'));
    var forma = normalizarForma(g('forma'));
    var valor = moneda(g('valor'));
    var plazo = Number(numero(g('plazo'))) || 0;
    if (forma === 'FINANCIADO' && !plazo) plazo = plazoPorFechas(inicio, fin);
    // Referencia única del cliente (equivale al "N° de contrato" de Cobros): la columna Contrato si existe; si no, cédula + fecha de inicio
    var ref = texto(g('contrato'));
    if (!ref) ref = (cedula || 'SIN-CEDULA') + '-' + (inicio ? iso(inicio).replace(/-/g, '') : 'F' + (FILA_ENCABEZADOS + 1 + i));
    if (usados[ref]) { usados[ref]++; ref = ref + '-' + usados[ref]; } else { usados[ref] = 1; }
    var reg = {
      asesor: texto(g('asesor')), marca: texto(g('marca')), aseguradora: texto(g('aseguradora')),
      cedula: cedula, cliente: cliente,
      fechaFirma: fmt(inicio), fechaFirmaISO: iso(inicio),
      fin: fmt(fin), finISO: iso(fin),
      placa: texto(g('vehiculo')),
      contrato: ref,
      valorProtect: forma === 'FINANCIADO' ? valor * (plazo || 1) : valor,
      valorCuota: forma === 'FINANCIADO' ? valor : 0,
      plazo: forma === 'FINANCIADO' ? plazo : 0,
      forma: forma,
      celular: texto(g('celular')), correo: texto(g('correo')), direccion: texto(g('direccion')),
      estado: texto(g('estado')).toUpperCase(),
      fila: FILA_ENCABEZADOS + 1 + i
    };
    lista.push(reg); mapa[ref] = reg;
  }
  return { lista: lista, mapa: mapa, idx: idx };
}

function leerGestiones(hoja) {
  if (!hoja) return [];
  var n = hoja.getLastRow();
  if (n < 2) return [];
  var d = hoja.getRange(2, 1, n - 1, 6).getValues(), out = [];
  for (var i = 0; i < d.length; i++) {
    var ref = texto(d[i][1]);
    if (!ref) continue;
    out.push({ fechaGestion: fmt(aFecha(d[i][0])), fechaGestionISO: iso(aFecha(d[i][0])), contrato: ref, cedula: texto(d[i][2]), cliente: texto(d[i][3]),
      accion: texto(d[i][4]), registradoPor: texto(d[i][5]) });
  }
  return out;
}

// ==================== GESTIÓN DE COBRO ====================
function accionRegistrarGestion(p) {
  var ref = texto(p.contrato);
  if (!ref) return { ok: false, error: 'Falta la referencia del cliente.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss = abrirSS();
    var hoja = ss.getSheetByName(HOJA_GESTIONES);
    if (!hoja) { hoja = ss.insertSheet(HOJA_GESTIONES); hoja.appendRow(ENCABEZADOS_GESTIONES); hoja.getRange(1, 1, 1, ENCABEZADOS_GESTIONES.length).setFontWeight('bold'); }
    hoja.appendRow([new Date(), ref, texto(p.cedula), texto(p.cliente), texto(p.accion) || 'Cobro realizado', texto(p.registradoPor)]);
    return { ok: true, mensaje: 'Gestión registrada correctamente.' };
  } catch (err) {
    return { ok: false, error: 'No se pudo registrar la gestión: ' + err.message };
  } finally { lock.releaseLock(); }
}


// ==================== AGREGAR UNA FILA NUEVA DESDE EL CRM ====================
// Escribe al final de la hoja, copia el formato de la última fila y, si una columna tiene fórmula en la fila anterior
// (por ejemplo el consecutivo o un total), copia esa fórmula en la fila nueva.
function ultimaFilaConDatos(hoja, col0) {
  var n = hoja.getLastRow();
  if (n <= FILA_ENCABEZADOS) return FILA_ENCABEZADOS;
  var v = hoja.getRange(FILA_ENCABEZADOS + 1, col0 + 1, n - FILA_ENCABEZADOS, 1).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (texto(v[i][0]) !== '') return FILA_ENCABEZADOS + 1 + i;
  return FILA_ENCABEZADOS;
}
function mismaFecha(a, b) { return a && b && iso(a) === iso(b); }
function sumarAnio(d) { return new Date(d.getFullYear() + 1, d.getMonth(), d.getDate()); }
function aNumeroSiPuede(v) { var t = texto(v).replace(/[^0-9]/g, ''); return t && t.length <= 15 ? Number(t) : texto(v); }

function accionAgregar(p) {
  var d;
  try { d = JSON.parse(p.fila || '{}'); } catch (e) { return { ok: false, error: 'No se pudieron leer los datos del formulario.' }; }
  var cliente = texto(d.cliente), ced = texto(d.cedula), veh = texto(d.vehiculo), ini = aFecha(d.inicio), valor = numero(d.valor);
  if (!cliente) return { ok: false, error: 'Falta el nombre del cliente.' };
  if (!ced) return { ok: false, error: 'Falta la cédula.' };
  if (!veh) return { ok: false, error: 'Falta el vehículo.' };
  if (!ini) return { ok: false, error: 'Falta la fecha de inicio.' };
  if (!valor) return { ok: false, error: 'Falta el valor a pagar.' };
  var fin = aFecha(d.fin) || sumarAnio(ini), compra = /financ/i.test(texto(d.compra)) ? 'FINANCIADO' : 'Contado', estadoTxt = texto(d.estado) || 'Activo';
  estadoTxt = estadoTxt.charAt(0).toUpperCase() + estadoTxt.slice(1).toLowerCase();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var hoja = hojaClientes(abrirSS());
    var ncol = hoja.getLastColumn(), enc = hoja.getRange(FILA_ENCABEZADOS, 1, 1, ncol).getDisplayValues()[0], idx = indicesColumnas(enc);
    var ult = ultimaFilaConDatos(hoja, idx.cliente);
    if (!d.forzar && ult > FILA_ENCABEZADOS) {
      var datos = hoja.getRange(FILA_ENCABEZADOS + 1, 1, ult - FILA_ENCABEZADOS, ncol).getValues(), kc = String(ced).replace(/\D/g, ''), kv = normalizar(veh);
      for (var i = 0; i < datos.length; i++) {
        if (String(datos[i][idx.cedula]).replace(/\D/g, '') === kc && normalizar(datos[i][idx.vehiculo]) === kv && mismaFecha(aFecha(datos[i][idx.inicio]), ini))
          return { ok: false, duplicado: true, error: 'Ya hay un cliente con esa cédula, ese vehículo y esa fecha de inicio (fila ' + (FILA_ENCABEZADOS + 1 + i) + ').' };
      }
    }
    var nueva = ult + 1;
    if (ult > FILA_ENCABEZADOS) hoja.getRange(ult, 1, 1, ncol).copyTo(hoja.getRange(nueva, 1, 1, ncol), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    var val = { cliente: cliente, cedula: aNumeroSiPuede(ced), vehiculo: veh, valor: valor, celular: aNumeroSiPuede(d.celular), forma: compra, inicio: ini, fin: fin, estado: estadoTxt, asesor: texto(d.asesor), aseguradora: texto(d.aseguradora) };
    var asignada = {}, omitidos = [];
    ['cliente', 'cedula', 'vehiculo', 'valor', 'celular', 'forma', 'inicio', 'fin', 'estado', 'asesor', 'aseguradora'].forEach(function (k) {
      var col = idx[k]; if (col === undefined || col < 0) return;
      var v = val[k]; if (v === undefined || v === '' || v === null) return;
      if (!coincideNombre(enc, [k])) { omitidos.push(k); return; }   // no se escribe en una columna que no se reconoce por su título
      hoja.getRange(nueva, col + 1).setValue(v); asignada[col] = true;
    });
    if (ult > FILA_ENCABEZADOS) for (var j = 0; j < ncol; j++) {
      if (asignada[j]) continue;
      var f = hoja.getRange(ult, j + 1).getFormulaR1C1();
      if (f) hoja.getRange(nueva, j + 1).setFormulaR1C1(f);
    }
    SpreadsheetApp.flush();
    // Carpeta del cliente en Drive (una por cédula, junto a la hoja de OMS). Si ya existe se usa; si no, se crea. Nunca borra ni mueve nada. Si falla, el cliente queda guardado igual.
    var carpeta = null;
    try {
      var cedC = String(ced).replace(/\D/g, '').replace(/^0+/, '');
      if (cedC) { var cf = carpetaCliente(cedC, cliente); carpeta = { ok: true, nueva: (Date.now() - cf.getDateCreated().getTime()) < 120000, nombre: cf.getName(), url: cf.getUrl() }; }
      else carpeta = { ok: false, error: 'Sin cédula: no se creó la carpeta del cliente.' };
    } catch (ec) { carpeta = { ok: false, error: 'No se pudo crear la carpeta en Drive: ' + ec.message }; }
    return { ok: true, mensaje: 'Cliente guardado en la hoja (fila ' + nueva + ').', fila: nueva, omitidos: omitidos, carpeta: carpeta };
  } catch (err) {
    return { ok: false, error: 'No se pudo guardar: ' + err.message };
  } finally { lock.releaseLock(); }
}

// ==================== ESTADO ====================
function accionCambiarEstado(p) {
  var ref = texto(p.contrato), nuevo = texto(p.nuevoEstado).toUpperCase();
  if (!ref) return { ok: false, error: 'Falta la referencia del cliente.' };
  if (['ACTIVO', 'CANCELADO', 'FINALIZADO'].indexOf(nuevo) === -1) return { ok: false, error: 'Estado inválido: ' + nuevo };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var hoja = hojaClientes(abrirSS()), info = leerClientes(hoja), c = info.mapa[ref];
    if (!c) return { ok: false, error: 'No se encontró el cliente ' + ref };
    escribirEstado(hoja, info.idx, c.fila, nuevo);
    return { ok: true, mensaje: 'Estado actualizado a ' + nuevo + '.' };
  } catch (err) {
    return { ok: false, error: 'No se pudo cambiar el estado: ' + err.message };
  } finally { lock.releaseLock(); }
}

function escribirEstado(hoja, idx, fila, estado) {
  var col = idx.estado >= 0 ? idx.estado + 1 : 9;
  hoja.getRange(fila, col).setValue(estado.charAt(0) + estado.slice(1).toLowerCase());   // Activo / Cancelado / Finalizado, como lo escribes en la hoja
}

// ==================== UTILIDADES ====================
function hojaClientes(ss) {
  var h = ss.getSheetByName(HOJA_CLIENTES);
  if (h) return h;
  var clave = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]/g, ''); }, hojas = ss.getSheets(), i;
  for (i = 0; i < hojas.length; i++) if (clave(hojas[i].getName()) === clave(HOJA_CLIENTES)) return hojas[i];
  for (i = 0; i < hojas.length; i++) {
    if (hojas[i].getName() === HOJA_GESTIONES || hojas[i].getLastColumn() < 3) continue;
    var enc = hojas[i].getRange(FILA_ENCABEZADOS, 1, 1, hojas[i].getLastColumn()).getDisplayValues()[0].map(normalizar);
    if (enc.indexOf('cedula') >= 0 && (enc.indexOf('fecha fin') >= 0 || enc.indexOf('fecha final') >= 0)) return hojas[i];
  }
  return hojas[0];
}

function normalizar(t) { return String(t === null || t === undefined ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }

function coincideNombre(enc, claves) {
  var norm = enc.map(normalizar), todos = COLS.concat(COLS_OPC).filter(function (c) { return claves.indexOf(c.clave) >= 0; })[0];
  if (!todos) return false;
  for (var n = 0; n < todos.nombres.length; n++) { var b = normalizar(todos.nombres[n]); for (var i = 0; i < norm.length; i++) if (norm[i] === b) return true; }
  return false;
}

function indicesColumnas(enc) {
  var norm = enc.map(normalizar), idx = {};
  var buscar = function (c, porDefecto) {
    for (var n = 0; n < c.nombres.length; n++) { var b = normalizar(c.nombres[n]); for (var i = 0; i < norm.length; i++) if (norm[i] === b) return i; }
    for (var n2 = 0; n2 < c.nombres.length; n2++) { var b2 = normalizar(c.nombres[n2]); if (b2.length < 5) continue; for (var j = 0; j < norm.length; j++) if (norm[j].indexOf(b2) === 0) return j; }   // «Aseguradora SOAT», «Asesor comercial»…
    return porDefecto;
  };
  COLS.forEach(function (c) { idx[c.clave] = buscar(c, c.pos - 1); });
  COLS_OPC.forEach(function (c) { idx[c.clave] = buscar(c, -1); });
  return idx;
}

function normalizarForma(v) { var t = normalizar(v); return /financ|credito|cuota/.test(t) ? 'FINANCIADO' : (/contado/.test(t) ? 'CONTADO' : texto(v).toUpperCase()); }
function plazoPorFechas(ini, fin) { if (!ini || !fin) return PLAZO_POR_DEFECTO; var m = (fin.getFullYear() - ini.getFullYear()) * 12 + (fin.getMonth() - ini.getMonth()); return m >= 1 && m <= 60 ? m : PLAZO_POR_DEFECTO; }
// Un valor como 865.765 (con punto de miles que Sheets leyó como decimal) se corrige a 865765
function moneda(v) {
  var n = numero(v);
  if (typeof v === 'number' && n > 0 && n < 5000 && n !== Math.round(n) && Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6) return Math.round(n * 1000);
  return n;
}
function texto(v) { return String(v === null || v === undefined ? '' : v).trim(); }
function numero(v) {
  if (typeof v === 'number') return v;
  var t = texto(v).replace(/[^0-9,.-]/g, '');
  if (!t) return 0;
  if (t.indexOf(',') > -1 && t.indexOf('.') > -1) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t) || /^-?\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/[.,]/g, '');
  else t = t.replace(',', '.');
  var n = parseFloat(t); return isNaN(n) ? 0 : n;
}
function aFecha(v) {
  if (!v) return null;
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? null : v;
  var t = texto(v), m = t.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (m) { var a = +m[3]; if (a < 100) a += 2000; var dd = +m[1], mm = +m[2]; if (mm > 12 && dd <= 12) { var tmp = dd; dd = mm; mm = tmp; } var d = new Date(a, mm - 1, dd); return isNaN(d.getTime()) ? null : d; }
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function fmt(d) { return d ? ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear() : ''; }
function iso(d) { return d ? d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) : ''; }
function parsearFecha(t) { return aFecha(t) || (function () { var f = new Date(t); return isNaN(f.getTime()) ? null : f; })(); }
function fechaParaNombre(t) { var f = parsearFecha(t); return f ? ('0' + f.getDate()).slice(-2) + '-' + ('0' + (f.getMonth() + 1)).slice(-2) + '-' + f.getFullYear() : ''; }


// ==================== PAGOS Y COMPROBANTES ====================
function leerPagos(hoja) {
  if (!hoja || hoja.getLastRow() < 2) return [];
  var d = hoja.getRange(2, 1, hoja.getLastRow() - 1, 10).getValues(), out = [];
  for (var i = 0; i < d.length; i++) {
    var ref = texto(d[i][1]);
    if (!ref) continue;
    out.push({ fechaPago: fmt(aFecha(d[i][0])), fechaPagoISO: iso(aFecha(d[i][0])), contrato: ref, cedula: texto(d[i][2]), cliente: texto(d[i][3]),
      concepto: texto(d[i][4]), valorPagado: Number(d[i][5]) || 0, nota: texto(d[i][6]), registradoPor: texto(d[i][7]), comprobante: texto(d[i][8]), carpeta: texto(d[i][9]) });
  }
  return out;
}

function accionRegistrarPago(p) {
  var ref = texto(p.contrato), valor = numero(p.valor);
  if (!ref) return { ok: false, error: 'Falta la referencia del cliente.' };
  if (valor <= 0) return { ok: false, error: 'El valor pagado debe ser mayor a 0.' };
  var fecha = parsearFecha(texto(p.fecha)) || new Date();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss = abrirSS(), hoja = ss.getSheetByName(HOJA_PAGOS);
    if (!hoja) { hoja = ss.insertSheet(HOJA_PAGOS); hoja.getRange(1, 1, 1, ENCABEZADOS_PAGOS.length).setValues([ENCABEZADOS_PAGOS]).setFontWeight('bold'); hoja.setFrozenRows(1); }
    if (!texto(hoja.getRange(1, 10).getValue())) hoja.getRange(1, 10).setValue('Carpeta').setFontWeight('bold');
    hoja.appendRow([fecha, ref, texto(p.cedula), texto(p.cliente), texto(p.concepto), valor, texto(p.nota), texto(p.registradoPor), texto(p.comprobante), texto(p.carpeta)]);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'No se pudo guardar el pago: ' + err.message };
  } finally { lock.releaseLock(); }
}

function accionSubirComprobante(b) {
  var ref = texto(b.contrato), ced = texto(b.cedula), cliente = texto(b.cliente), concepto = texto(b.concepto);
  var nombreArchivo = texto(b.nombreArchivo) || 'comprobante', tipo = texto(b.tipoMime) || 'image/jpeg';
  if (!ref) return { ok: false, error: 'Falta la referencia del cliente.' };
  if (!b.datosBase64) return { ok: false, error: 'No se recibió ningún archivo.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ext = (nombreArchivo.match(/\.[a-zA-Z0-9]+$/) || [''])[0];
    var partes = []; if (concepto) partes.push(concepto); var f = fechaParaNombre(texto(b.fecha)); if (f) partes.push(f);
    var doc = texto(b.doc), etq = { cedula: 'Cédula', matricula: 'Matrícula', factura: 'Factura', poliza: 'Póliza' };
    var nombre = etq[doc] ? (etq[doc] + ' ' + (ced || ref) + (doc === 'poliza' || doc === 'factura' ? (f ? ' ' + f : '') : '') + ext)
      : (doc === 'consignacion' ? 'Consignación ' + (f ? f : '') : (partes.length ? partes.join(' - ') : 'comprobante')) + ext;
    var blob = Utilities.newBlob(Utilities.base64Decode(b.datosBase64), tipo, nombre);
    var carp = carpetaCliente(ced || ref, cliente), archivo = carp.createFile(blob), ruta = '';
    archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    try { var pad = carp.getParents(); ruta = (pad.hasNext() ? pad.next().getName() + ' / ' : '') + carp.getName() + ' / ' + archivo.getName(); } catch (e2) { ruta = carp.getName() + ' / ' + archivo.getName(); }
    return { ok: true, url: 'https://drive.google.com/file/d/' + archivo.getId() + '/view', carpetaUrl: carp.getUrl(), ruta: ruta };
  } catch (err) {
    return { ok: false, error: 'No se pudo subir el comprobante: ' + err.message };
  } finally { lock.releaseLock(); }
}

function carpetaBase() {
  if (CARPETA_DESTINO_ID) return DriveApp.getFolderById(CARPETA_DESTINO_ID);
  try {
    var padres = DriveApp.getFileById(abrirSS().getId()).getParents();
    if (padres.hasNext()) return padres.next();           // la carpeta donde está la hoja (SURA)
  } catch (e) {}
  // Nunca se inventa otra carpeta: si no se encuentra la de la hoja, se avisa para corregirlo.
  throw new Error('No encontré la carpeta de Drive donde está la hoja de Clientes OMS. Verifique que la hoja esté dentro de su carpeta (11.Polizas OMS sura / SURA).');
}

function carpetaCliente(clave, nombre) {
  var base = carpetaBase(), nom = String(clave).replace(/[\\\/:*?"<>|]/g, ' ').trim();
  var existentes = base.getFoldersByName(nom);
  if (existentes.hasNext()) return existentes.next();     // la carpeta de la cédula que ya tiene
  var ced = nom.replace(/\D/g, '').replace(/^0+/, '');   // también sirve una carpeta como «4175780-177281664» que contenga la cédula
  if (ced) {
    var subs = base.getFolders();
    while (subs.hasNext()) {
      var sf = subs.next(), partes = sf.getName().split(/[^0-9A-Za-z]+/).map(function (x) { return x.replace(/^0+/, ''); });
      if (partes.indexOf(ced) >= 0) return sf;
    }
  }
  return base.createFolder(nom);
}

// ==================== DOCUMENTOS DEL CLIENTE (cédula, matrícula, factura, póliza y consignación) ====================
// SOLO LEE. Mira la carpeta de cada cédula (dentro de la carpeta de la hoja, p. ej. «11.Polizas OMS sura / SURA») y dice cuáles documentos ya están,
// reconociéndolos por el NOMBRE del archivo (sirve también para los subidos a mano). Máximo 40 cédulas por llamada. No crea ni borra nada.
function docTipoPorNombre_(nombre) {
  var t = String(nombre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/consign|comprobante|transferencia|recibo de pago|\bpago\b/.test(t)) return 'consignacion';
  if (/cedula|identificaci|\bcc\b/.test(t)) return 'cedula';
  if (/matricula|tarjeta de propiedad|licencia de transito/.test(t)) return 'matricula';
  if (/factura/.test(t)) return 'factura';
  if (/poliza|sura|caratula/.test(t)) return 'poliza';
  return '';
}
function accionDocsEstado(p) {
  var lista = String(p.cedulas || '').split(',').map(function (x) { return String(x).replace(/\D/g, '').replace(/^0+/, ''); }).filter(Boolean).slice(0, 40);
  if (!lista.length) return { ok: false, error: 'Faltan las cédulas.' };
  var quiero = {}; lista.forEach(function (c) { quiero[c] = true; });
  var base = carpetaBase(), subs = base.getFolders(), carpetas = {};
  while (subs.hasNext()) {
    var sf = subs.next(), partes = sf.getName().split(/[^0-9A-Za-z]+/).map(function (x) { return x.replace(/^0+/, ''); });
    for (var i = 0; i < partes.length; i++) if (quiero[partes[i]] && !carpetas[partes[i]]) carpetas[partes[i]] = sf;
  }
  var docs = {};
  lista.forEach(function (c) {
    var r = { carpeta: '', cedula: null, matricula: null, factura: null, poliza: null, consignacion: null }; docs[c] = r;
    var f0 = carpetas[c]; if (!f0) return;
    r.carpeta = f0.getUrl();
    var fs = f0.getFiles();
    while (fs.hasNext()) {
      var f = fs.next(); if (f.isTrashed()) continue;
      var t = docTipoPorNombre_(f.getName()); if (!t) continue;
      var ms = f.getLastUpdated().getTime();
      if (!r[t] || ms > r[t].t) r[t] = { nombre: f.getName(), url: f.getUrl(), t: ms };
    }
  });
  return { ok: true, docs: docs };
}

// Ejecútela UNA vez desde el editor (▶) para aceptar los permisos de Drive y Sheets que necesitan los comprobantes.
function autorizarPermisos() {
  abrirSS();
  DriveApp.getRootFolder();
  LockService.getScriptLock();
  return 'Permisos listos';
}

// ==================== MAESTRO DE CLIENTES: ver y corregir los datos de un cliente en esta hoja ====================
// maestro_leer  : busca por cédula todas las filas del cliente y devuelve cada columna (con su título) y si se puede editar.
// maestro_guardar: corrige datos de UNA fila (verifica cédula y valor anterior), y anota el cambio en la pestaña «Cambios_Clientes».
// Solo se pueden editar columnas de datos personales (nombre, cédula, celular, correo, dirección, placa…). Nunca fechas, valores, estados ni fórmulas.
var MC_HOJA_CAMBIOS = 'Cambios_Clientes';
function mcNorm_(t) { return String(t === null || t === undefined ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function mcDig_(v) { return String(v === null || v === undefined ? '' : v).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, ''); }
function mcEditable_(titulo) {
  var t = mcNorm_(titulo);
  if (!t || /fecha|valor|numero|poliza|vigencia|estado|total|cuota|plazo|ganancia|consecutivo|^n$|^no$/.test(t)) return false;
  return /nombre|apellido|cliente|cedula|documento|identificacion|celular|telefono|whatsapp|correo|email|direccion|placa|vehiculo|ciudad|residencia/.test(t);
}
function mcLeerCelda_(v) { return String(v === null || v === undefined ? '' : v).trim(); }

function accionMaestroLeer(p) {
  var ctx = mcContexto_(p), ced = mcDig_(p.cedula);
  if (!ced) return { ok: false, error: 'Falta la cédula.' };
  var hoja = ctx.hoja, ult = hoja.getLastRow(), ancho = hoja.getLastColumn(), fe = ctx.filaEnc;
  if (ult <= fe) return { ok: true, hoja: ctx.nombre, filas: [] };
  var enc = hoja.getRange(fe, 1, 1, ancho).getDisplayValues()[0];
  var cedulas = hoja.getRange(fe + 1, ctx.colCed, ult - fe, 1).getDisplayValues(), filas = [];
  for (var i = cedulas.length - 1; i >= 0 && filas.length < 8; i--) {
    if (mcDig_(cedulas[i][0]) !== ced) continue;
    var fila = fe + 1 + i, vals = hoja.getRange(fila, 1, 1, ancho).getDisplayValues()[0], fors = hoja.getRange(fila, 1, 1, ancho).getFormulas()[0], campos = [];
    for (var c = 0; c < ancho; c++) {
      if (!String(enc[c] || '').trim() && !String(vals[c] || '').trim()) continue;
      campos.push({ col: c + 1, titulo: String(enc[c] || ('Columna ' + (c + 1))).trim(), valor: mcLeerCelda_(vals[c]), editable: mcEditable_(enc[c]) && !fors[c] });
    }
    filas.push({ fila: fila, campos: campos });
  }
  return { ok: true, hoja: ctx.nombre, filas: filas };
}

function accionMaestroGuardar(p) {
  var fila = Number(p.fila), nuevos, antes;
  if (!(fila >= 2)) return { ok: false, error: 'Falta la fila.' };
  try { nuevos = JSON.parse(p.cambios || '{}'); antes = JSON.parse(p.antes || '{}'); } catch (e) { return { ok: false, error: 'Datos no válidos.' }; }
  var cols = Object.keys(nuevos);
  if (!cols.length) return { ok: false, error: 'No hay nada que cambiar.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ctx = mcContexto_(p), hoja = ctx.hoja, ancho = hoja.getLastColumn();
    if (fila <= ctx.filaEnc || fila > hoja.getLastRow()) return { ok: false, error: 'Esa fila ya no existe en la hoja «' + ctx.nombre + '».' };
    if (mcDig_(hoja.getRange(fila, ctx.colCed).getDisplayValue()) !== mcDig_(p.cedula)) return { ok: false, error: 'La fila ' + fila + ' ya no es de este cliente (alguien movió la hoja). Actualice la pantalla.' };
    var enc = hoja.getRange(ctx.filaEnc, 1, 1, ancho).getDisplayValues()[0], hechos = [];
    for (var i = 0; i < cols.length; i++) {
      var col = Number(cols[i]);
      if (!(col >= 1 && col <= ancho)) return { ok: false, error: 'Columna no válida.' };
      var celda = hoja.getRange(fila, col), titulo = String(enc[col - 1] || '').trim();
      if (!mcEditable_(titulo) || celda.getFormula()) return { ok: false, error: 'El dato «' + titulo + '» no se puede editar desde aquí.' };
      var actual = mcLeerCelda_(celda.getDisplayValue()), esperado = mcLeerCelda_(antes[cols[i]]), nuevo = mcLeerCelda_(nuevos[cols[i]]);
      if (actual !== esperado) return { ok: false, error: 'El dato «' + titulo + '» ya cambió en la hoja (ahora dice «' + actual + '»). Actualice la pantalla y vuelva a intentarlo.' };
      if (nuevo.length > 200) return { ok: false, error: 'El dato «' + titulo + '» es demasiado largo.' };
      if (/cedula|documento|identificacion/.test(mcNorm_(titulo)) && !mcDig_(nuevo)) return { ok: false, error: 'La cédula no puede quedar vacía.' };
      if (nuevo !== actual) hechos.push({ celda: celda, titulo: titulo, antes: actual, nuevo: nuevo });
    }
    if (!hechos.length) return { ok: true, sinCambios: true, cambios: 0 };
    var ss = ctx.hoja.getParent(), log = ss.getSheetByName(MC_HOJA_CAMBIOS);
    if (!log) { log = ss.insertSheet(MC_HOJA_CAMBIOS); log.appendRow(['Fecha', 'Hoja', 'Cliente', 'Dato', 'Antes', 'Después', 'Hecho por']); log.setFrozenRows(1); }
    var por = String(p.por || '').slice(0, 60), ahora = new Date(), cliente = String(p.cliente || '').slice(0, 120);
    hechos.forEach(function (h) { h.celda.setValue(h.nuevo); log.appendRow([ahora, ctx.nombre + ' (fila ' + fila + ')', cliente, h.titulo, h.antes, h.nuevo, por]); });
    SpreadsheetApp.flush();
    return { ok: true, cambios: hechos.length, fila: fila };
  } finally { lock.releaseLock(); }
}

function mcContexto_(p) {
  var ss = abrirSS(), hoja = hojaClientes(ss);
  var enc = hoja.getRange(FILA_ENCABEZADOS, 1, 1, hoja.getLastColumn()).getDisplayValues()[0], idx = indicesColumnas(enc);
  if (idx.cedula < 0) throw new Error('No encontré la columna de cédula en la hoja de Clientes OMS.');
  return { hoja: hoja, filaEnc: FILA_ENCABEZADOS, colCed: idx.cedula + 1, nombre: 'OMS (' + hoja.getName() + ')' };
}

  return { doGet:doGet, doPost:doPost, autorizarPermisos:autorizarPermisos };
})();

// ========================================================================
// MÓDULO: PM_SOAT  (origen: conectores/soat/Codigo_soat.gs)
// ========================================================================
var PM_SOAT = (function () {
/**
 * PROTECT MOTOS — Conector de SOAT
 *
 * Proyecto de Apps Script NUEVO e independiente (no toca Cobros, Conciliación, Contratos ni el CRM).
 * Lee la hoja "Soat" del mismo Google Sheet y guarda las gestiones de renovación en una hoja propia
 * llamada "Gestiones_Soat" (la crea sola la primera vez). No modifica la hoja "Soat".
 *
 * Publicar como Aplicación web:  Ejecutar como: Yo  ·  Quién tiene acceso: Cualquier usuario.
 */

// ==================== CONFIGURACIÓN ====================
var TOKEN = 'PM-SOAT-2026';   // si lo cambias, cámbialo igual en el módulo SOAT del CRM
var SHEET_ID = '';                 // ID del Google Sheet «Historico Soat» (lo que está en su URL entre /d/ y /edit). Vacío = se busca por nombre en tu Drive.
var SHEET_NOMBRE = 'Historico Soat'; // nombre exacto del Google Sheet de SOAT
var HOJA_SOAT = 'Soat';
var HOJA_GESTIONES = 'Gestiones_Soat';
var FILA_ENCABEZADOS = 1;     // fila donde están los títulos de la hoja Soat

// Columnas por defecto (A..N) por si los títulos cambian. Se buscan primero por el nombre del título.
var COLS = [
  { clave: 'fecha',       pos: 1,  nombres: ['fecha', 'fecha venta', 'fecha de venta'] },
  { clave: 'num',         pos: 2,  nombres: ['#', 'n', 'no', 'numero'] },
  { clave: 'cliente',     pos: 3,  nombres: ['cliente', 'nombre', 'nombre del cliente'] },
  { clave: 'tipoDoc',     pos: 4,  nombres: ['tipo doc', 'tipo documento', 'tipo de documento'] },
  { clave: 'cedula',      pos: 5,  nombres: ['cedula', 'documento', 'cc'] },
  { clave: 'placa',       pos: 6,  nombres: ['placa'] },
  { clave: 'tipo',        pos: 7,  nombres: ['tipo vehiculo', 'tipo de vehiculo'] },
  { clave: 'cilindraje',  pos: 8,  nombres: ['cilindraje'] },
  { clave: 'inicio',      pos: 9,  nombres: ['fecha inicio', 'fecha inicial', 'inicio'] },
  { clave: 'vence',       pos: 10, nombres: ['fecha vencimiento', 'fecha venc', 'vencimiento', 'fecha vence', 'vence'] },
  { clave: 'valor',       pos: 11, nombres: ['valor soat', 'valor'] },
  { clave: 'ganancia',    pos: 12, nombres: ['ganancia'] },
  { clave: 'total',       pos: 13, nombres: ['total consignado', 'total a consignar', 'total'] },
  { clave: 'forma',       pos: 14, nombres: ['forma de pago', 'forma pago', 'pago'] },
  { clave: 'celular',     pos: 15, nombres: ['celular', 'telefono', 'cel', 'whatsapp'] },
  { clave: 'correo',      pos: 16, nombres: ['correo', 'email', 'e mail', 'correo electronico'] },
  { clave: 'direccion',   pos: 17, nombres: ['direccion'] },
  { clave: 'residencia',  pos: 18, nombres: ['lugar de residencia', 'residencia', 'ciudad'] }
];

// Consignaciones de los clientes (comprobantes). La captura se guarda en Drive dentro de «Carpeta de clientes», en la subcarpeta de la cédula.
var HOJA_COMPROBANTES = 'Comprobantes_Soat';
var ENCABEZADOS_COMPROBANTES = ['Fecha de pago', 'Clave SOAT', 'Cédula', 'Cliente', 'Placa', 'Valor consignado', 'Nota', 'Registrado por', 'Comprobante', 'Carpeta'];
var CARPETA_CLIENTES_NOMBRE = 'Carpeta de clientes';   // la que está dentro de «9.Soat-Comprobantes de pago»
var CARPETA_CLIENTES_ID = '';                          // opcional: el ID de esa carpeta (lo que va en su URL después de /folders/). Vacío = se busca sola.

var ENCABEZADOS_GESTIONES = ['Fecha de gestión', 'Clave SOAT', 'Cédula', 'Cliente', 'Placa', 'Acción', 'Registrado por'];

// ==================== PUNTO DE ENTRADA ====================
function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var salida;
  try {
    if (params.token !== TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      var accion = params.action || 'datos';
      if (accion === 'datos') salida = accionDatos();
      else if (accion === 'maestro_leer') salida = accionMaestroLeer(params);
      else if (accion === 'maestro_guardar') salida = accionMaestroGuardar(params);
      else if (accion === 'registrarGestion') salida = accionRegistrarGestion(params);
      else if (accion === 'agregar') salida = accionAgregar(params);
      else if (accion === 'registrarComprobante') salida = accionRegistrarComprobante(params);
      else if (accion === 'docs_estado') salida = accionDocsEstado(params);
      else if (accion === 'ping') salida = { ok: true, mensaje: 'Conector de SOAT activo', version: 'soat-4' };
      else salida = { ok: false, error: 'Acción no disponible: ' + accion };
    }
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }
  return responder(salida, params.callback);
}

// Para subir la imagen del comprobante (no cabe en una URL de GET).
function doPost(e) {
  var salida;
  try {
    var body = (e && e.postData && e.postData.contents) ? JSON.parse(e.postData.contents) : {};
    if (body.token !== TOKEN) salida = { ok: false, error: 'Token inválido.' };
    else if (body.action === 'subirComprobante') salida = accionSubirComprobante(body);
    else salida = { ok: false, error: 'Acción desconocida: ' + body.action };
  } catch (err) {
    salida = { ok: false, error: 'Error en el servidor: ' + err.message };
  }
  return responder(salida, null);
}

function responder(objeto, callback) {
  var json = JSON.stringify(objeto);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

// Abre el Google Sheet de SOAT: por su ID (SHEET_ID) o, si está vacío, buscándolo por nombre en tu Drive.
function abrirSS() {
  if (SHEET_ID) return SpreadsheetApp.openById(SHEET_ID);
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (ss) return ss;
  var archivos = DriveApp.getFilesByName(SHEET_NOMBRE), mejor = null;
  while (archivos.hasNext()) {
    var f = archivos.next();
    if (f.getMimeType() !== MimeType.GOOGLE_SHEETS) continue;
    if (!mejor || f.getLastUpdated() > mejor.getLastUpdated()) mejor = f;
  }
  if (!mejor) throw new Error('No encontré el Google Sheet "' + SHEET_NOMBRE + '". Pega su ID en SHEET_ID (está en la URL del Sheet, entre /d/ y /edit).');
  return SpreadsheetApp.openById(mejor.getId());
}

// ==================== DATOS ====================
function accionDatos() {
  var ss = abrirSS();
  var hoja = buscarHoja(ss, HOJA_SOAT);
  if (!hoja) throw new Error('No se encontró la pestaña "' + HOJA_SOAT + '". Revisa que se llame exactamente así.');
  return { ok: true, soat: leerSoat(hoja), gestiones: leerGestiones(ss.getSheetByName(HOJA_GESTIONES)), comprobantes: leerComprobantes(ss.getSheetByName(HOJA_COMPROBANTES)) };
}

function leerSoat(hoja) {
  var ultimaFila = hoja.getLastRow(), ultimaCol = hoja.getLastColumn();
  if (ultimaFila <= FILA_ENCABEZADOS || ultimaCol < 1) return [];
  var encabezados = hoja.getRange(FILA_ENCABEZADOS, 1, 1, ultimaCol).getDisplayValues()[0];
  var idx = {};
  COLS.forEach(function (c) { idx[c.clave] = posicionColumna(encabezados, c); });
  var datos = hoja.getRange(FILA_ENCABEZADOS + 1, 1, ultimaFila - FILA_ENCABEZADOS, ultimaCol).getValues();
  var out = [];
  for (var i = 0; i < datos.length; i++) {
    var f = datos[i];
    var get = function (k) { return idx[k] >= 0 ? f[idx[k]] : ''; };
    var placa = limpiarPlaca(get('placa')), cliente = texto(get('cliente'));
    if (!placa && !cliente) continue;
    var venta = aFecha(get('fecha'));
    var inicio = aFechaCerca(get('inicio'), venta);                       // si el texto es ambiguo (05-11 / 11-05) se elige el más cercano a la venta
    var vence = aFechaCerca(get('vence'), inicio ? sumarAnio(inicio) : venta);   // ...y el vencimiento, el más cercano a «inicio + 1 año»
    out.push({
      fila: FILA_ENCABEZADOS + 1 + i,
      fecha: fmt(venta), fechaISO: iso(venta),
      num: texto(get('num')),
      cliente: cliente, cedula: texto(get('cedula')), placa: placa,
      tipo: texto(get('tipo')).toUpperCase(), cilindraje: texto(get('cilindraje')),
      inicio: fmt(inicio), inicioISO: iso(inicio),
      vence: fmt(vence), venceISO: iso(vence),
      valor: numero(get('valor')), ganancia: numero(get('ganancia')), total: numero(get('total')),
      forma: texto(get('forma')), celular: texto(get('celular')),
      tipoDoc: texto(get('tipoDoc')).toUpperCase(), correo: texto(get('correo')), direccion: texto(get('direccion')), residencia: texto(get('residencia'))
    });
  }
  return out;
}

function leerGestiones(hoja) {
  if (!hoja) return [];
  var n = hoja.getLastRow();
  if (n < 2) return [];
  var d = hoja.getRange(2, 1, n - 1, 7).getValues(), out = [];
  for (var i = 0; i < d.length; i++) {
    var clave = texto(d[i][1]);
    if (!clave) continue;
    out.push({ fecha: fmt(aFecha(d[i][0])), fechaISO: iso(aFecha(d[i][0])), clave: clave, cedula: texto(d[i][2]),
      cliente: texto(d[i][3]), placa: texto(d[i][4]), accion: texto(d[i][5]), registradoPor: texto(d[i][6]) });
  }
  return out;
}

// ==================== CONSIGNACIONES (COMPROBANTES) ====================
function leerComprobantes(hoja) {
  if (!hoja) return [];
  var n = hoja.getLastRow();
  if (n < 2) return [];
  var d = hoja.getRange(2, 1, n - 1, 10).getValues(), out = [];
  for (var i = 0; i < d.length; i++) {
    if (!texto(d[i][1]) && !texto(d[i][2])) continue;
    out.push({ fecha: fmt(aFecha(d[i][0])), fechaISO: iso(aFecha(d[i][0])), clave: texto(d[i][1]), cedula: texto(d[i][2]), cliente: texto(d[i][3]),
      placa: texto(d[i][4]), valor: numero(d[i][5]), nota: texto(d[i][6]), registradoPor: texto(d[i][7]), comprobante: texto(d[i][8]), carpeta: texto(d[i][9]) });
  }
  return out;
}

// Registra la consignación en la pestaña «Comprobantes_Soat» (se crea sola).
function accionRegistrarComprobante(p) {
  var clave = texto(p.clave), valor = numero(p.valor);
  if (!clave) return { ok: false, error: 'Falta la clave del SOAT.' };
  var fecha = aFecha(p.fecha) || new Date();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss = abrirSS(), hoja = ss.getSheetByName(HOJA_COMPROBANTES);
    if (!hoja) { hoja = ss.insertSheet(HOJA_COMPROBANTES); hoja.getRange(1, 1, 1, ENCABEZADOS_COMPROBANTES.length).setValues([ENCABEZADOS_COMPROBANTES]).setFontWeight('bold'); hoja.setFrozenRows(1); }
    hoja.appendRow([fecha, clave, texto(p.cedula), texto(p.cliente), texto(p.placa), valor, texto(p.nota), texto(p.registradoPor), texto(p.comprobante), texto(p.carpeta)]);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'No se pudo guardar la consignación: ' + err.message };
  } finally { lock.releaseLock(); }
}

// Guarda la imagen/PDF en Drive: «Carpeta de clientes» / subcarpeta de la cédula (si ya existe, por ejemplo «4175780-177281664», se usa; si no, se crea).
function carpetaBaseClientes_() {
  if (CARPETA_CLIENTES_ID) return DriveApp.getFolderById(CARPETA_CLIENTES_ID);
  var it = DriveApp.getFoldersByName(CARPETA_CLIENTES_NOMBRE), mejor = null, primera = null;
  while (it.hasNext()) {
    var f = it.next(); if (!primera) primera = f;
    try { var pd = f.getParents(); if (pd.hasNext() && /soat/i.test(pd.next().getName())) { mejor = f; break; } } catch (e) {}
  }
  if (mejor || primera) return mejor || primera;
  var padres = null; try { padres = DriveApp.getFileById(abrirSS().getId()).getParents(); } catch (e2) {}
  var base = (padres && padres.hasNext()) ? padres.next() : DriveApp.getRootFolder();
  return base.createFolder(CARPETA_CLIENTES_NOMBRE);
}
function carpetaDelCliente_(cedula, cliente, info) {
  var base = carpetaBaseClientes_(), ced = String(cedula || '').replace(/\D/g, '').replace(/^0+/, '');
  if (!ced) ced = 'sin-cedula';
  var subs = base.getFolders();
  while (subs.hasNext()) {
    var sf = subs.next(), partes = sf.getName().split(/[^0-9A-Za-z]+/).map(function (x) { return x.replace(/^0+/, ''); });
    if (partes.indexOf(ced) >= 0) return sf;
  }
  if (info) info.nueva = true;
  return base.createFolder(ced);
}
// ==================== DOCUMENTOS DEL CLIENTE (cédula, matrícula, SOAT y consignación) ====================
// SOLO LEE. Mira la carpeta de cada cédula en «Carpeta de clientes» y dice cuáles de los 4 documentos ya están, reconociéndolos por el NOMBRE del archivo
// (sirve también para los que se subieron a mano). Pide máximo 40 cédulas por llamada.
function docTipoPorNombre_(nombre) {
  var t = String(nombre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/consign|comprobante|transferencia|recibo de pago|\bpago\b/.test(t)) return 'consignacion';
  if (/cedula|identificaci|\bcc\b/.test(t)) return 'cedula';
  if (/matricula|tarjeta de propiedad|licencia de transito/.test(t)) return 'matricula';
  if (/soat/.test(t)) return 'soat';
  return '';
}
function accionDocsEstado(p) {
  var lista = String(p.cedulas || '').split(',').map(function (x) { return String(x).replace(/\D/g, '').replace(/^0+/, ''); }).filter(Boolean).slice(0, 40);
  if (!lista.length) return { ok: false, error: 'Faltan las cédulas.' };
  var quiero = {}; lista.forEach(function (c) { quiero[c] = true; });
  var base = carpetaBaseClientes_(), subs = base.getFolders(), carpetas = {};
  while (subs.hasNext()) {
    var sf = subs.next(), partes = sf.getName().split(/[^0-9A-Za-z]+/).map(function (x) { return x.replace(/^0+/, ''); });
    for (var i = 0; i < partes.length; i++) if (quiero[partes[i]] && !carpetas[partes[i]]) carpetas[partes[i]] = sf;
  }
  var docs = {};
  lista.forEach(function (c) {
    var r = { carpeta: '', cedula: null, matricula: null, soat: null, consignacion: null }; docs[c] = r;
    var f0 = carpetas[c]; if (!f0) return;
    r.carpeta = f0.getUrl();
    var fs = f0.getFiles();
    while (fs.hasNext()) {
      var f = fs.next(); if (f.isTrashed()) continue;
      var t = docTipoPorNombre_(f.getName()); if (!t) continue;
      var ms = f.getLastUpdated().getTime();
      if (!r[t] || ms > r[t].t) r[t] = { nombre: f.getName(), url: f.getUrl(), t: ms };
    }
  });
  return { ok: true, docs: docs };
}

function accionSubirComprobante(b) {
  var ced = texto(b.cedula), cliente = texto(b.cliente), placa = texto(b.placa);
  var nombreArchivo = texto(b.nombreArchivo) || 'comprobante', tipo = texto(b.tipoMime) || 'image/jpeg';
  if (!ced && !placa) return { ok: false, error: 'Falta la cédula del cliente.' };
  if (!b.datosBase64) return { ok: false, error: 'No se recibió ningún archivo.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ext = (nombreArchivo.match(/\.[a-zA-Z0-9]+$/) || [''])[0];
    var f = aFecha(texto(b.fecha)) || new Date();
    var doc = texto(b.doc), etq = { cedula: 'Cédula', matricula: 'Matrícula', soat: 'SOAT' };
    var nombre = etq[doc]
      ? etq[doc] + ' ' + (doc === 'cedula' ? (ced || placa) : (placa || ced)) + (doc === 'soat' ? ' ' + iso(f) : '') + ext
      : 'Consignación SOAT ' + (placa ? placa + ' ' : '') + iso(f) + ext;
    var blob = Utilities.newBlob(Utilities.base64Decode(b.datosBase64), tipo, nombre);
    var carp = carpetaDelCliente_(ced, cliente), archivo = carp.createFile(blob), ruta = '';
    archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    try { var pad = carp.getParents(); ruta = (pad.hasNext() ? pad.next().getName() + ' / ' : '') + carp.getName() + ' / ' + archivo.getName(); } catch (e2) { ruta = carp.getName() + ' / ' + archivo.getName(); }
    return { ok: true, url: 'https://drive.google.com/file/d/' + archivo.getId() + '/view', carpetaUrl: carp.getUrl(), ruta: ruta };
  } catch (err) {
    return { ok: false, error: 'No se pudo subir el comprobante: ' + err.message };
  } finally { lock.releaseLock(); }
}

// ==================== REGISTRAR GESTIÓN ====================
// Guarda en "Gestiones_Soat" que se le escribió al cliente, que renovó o que no renovará.
function accionRegistrarGestion(p) {
  var clave = texto(p.clave);
  if (!clave) return { ok: false, error: 'Falta la clave del SOAT.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var ss = abrirSS();
    var hoja = ss.getSheetByName(HOJA_GESTIONES);
    if (!hoja) {
      hoja = ss.insertSheet(HOJA_GESTIONES);
      hoja.appendRow(ENCABEZADOS_GESTIONES);
      hoja.getRange(1, 1, 1, ENCABEZADOS_GESTIONES.length).setFontWeight('bold');
    }
    hoja.appendRow([new Date(), clave, texto(p.cedula), texto(p.cliente), texto(p.placa), texto(p.accion) || 'Mensaje de renovación enviado', texto(p.registradoPor)]);
    return { ok: true, mensaje: 'Gestión registrada.' };
  } catch (err) {
    return { ok: false, error: 'No se pudo registrar: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}


// ==================== AGREGAR UNA FILA NUEVA DESDE EL CRM ====================
// Escribe al final de la hoja, copia el formato de la última fila y, si una columna tiene fórmula en la fila anterior
// (por ejemplo el consecutivo o un total), copia esa fórmula en la fila nueva.
function ultimaFilaConDatos(hoja, col0) {
  var n = hoja.getLastRow();
  if (n <= FILA_ENCABEZADOS) return FILA_ENCABEZADOS;
  var v = hoja.getRange(FILA_ENCABEZADOS + 1, col0 + 1, n - FILA_ENCABEZADOS, 1).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (texto(v[i][0]) !== '') return FILA_ENCABEZADOS + 1 + i;
  return FILA_ENCABEZADOS;
}
function mismaFecha(a, b) { return a && b && iso(a) === iso(b); }
function sumarAnio(d) { return new Date(d.getFullYear() + 1, d.getMonth(), d.getDate()); }
function aNumeroSiPuede(v) { var t = texto(v).replace(/[^0-9]/g, ''); return t && t.length <= 15 ? Number(t) : texto(v); }

function accionAgregar(p) {
  var d;
  try { d = JSON.parse(p.fila || '{}'); } catch (e) { return { ok: false, error: 'No se pudieron leer los datos del formulario.' }; }
  var cliente = texto(d.cliente), placa = limpiarPlaca(d.placa), ini = aFecha(d.inicio), venta = aFecha(d.fecha) || new Date(), valor = numero(d.valor);
  if (!cliente) return { ok: false, error: 'Falta el nombre del cliente.' };
  if (!placa) return { ok: false, error: 'Falta la placa.' };
  if (!ini) return { ok: false, error: 'Falta la fecha de inicio.' };
  var ven = aFecha(d.vence) || sumarAnio(ini);
  if (!valor) return { ok: false, error: 'Falta el valor del SOAT.' };
  var ganancia = numero(d.ganancia), total = d.total !== undefined && d.total !== '' ? numero(d.total) : valor + ganancia;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'El sistema está ocupado, intenta de nuevo en unos segundos.' };
  try {
    var hoja = buscarHoja(abrirSS(), HOJA_SOAT);
    if (!hoja) throw new Error('No se encontró la pestaña "' + HOJA_SOAT + '".');
    var ncol = hoja.getLastColumn(), enc = hoja.getRange(FILA_ENCABEZADOS, 1, 1, ncol).getDisplayValues()[0], idx = {};
    COLS.forEach(function (c) { idx[c.clave] = posicionColumna(enc, c); });
    var ult = ultimaFilaConDatos(hoja, idx.placa >= 0 ? idx.placa : idx.cliente);
    if (!d.forzar && ult > FILA_ENCABEZADOS) {
      var datos = hoja.getRange(FILA_ENCABEZADOS + 1, 1, ult - FILA_ENCABEZADOS, ncol).getValues();
      for (var i = 0; i < datos.length; i++) {
        if (limpiarPlaca(datos[i][idx.placa]) === placa && mismaFecha(aFechaCerca(datos[i][idx.inicio], aFecha(datos[i][idx.fecha])), ini))
          return { ok: false, duplicado: true, error: 'Ya hay un SOAT de la placa ' + placa + ' con esa fecha de inicio (fila ' + (FILA_ENCABEZADOS + 1 + i) + ').' };
      }
    }
    var nueva = ult + 1;
    if (ult > FILA_ENCABEZADOS) hoja.getRange(ult, 1, 1, ncol).copyTo(hoja.getRange(nueva, 1, 1, ncol), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    var val = { fecha: venta, cliente: cliente, cedula: aNumeroSiPuede(d.cedula), placa: placa, tipo: texto(d.tipo).toUpperCase(), cilindraje: numero(d.cilindraje) || texto(d.cilindraje),
      inicio: ini, vence: ven, valor: valor, ganancia: ganancia, total: total, forma: texto(d.forma), celular: aNumeroSiPuede(d.celular),
      tipoDoc: texto(d.tipoDoc).toUpperCase(), correo: texto(d.correo), direccion: texto(d.direccion), residencia: texto(d.residencia) };
    var asignada = {}, omitidos = [];
    COLS.forEach(function (c) {
      var col = idx[c.clave]; if (col < 0 || c.clave === 'num') return;
      var v = val[c.clave]; if (v === undefined || v === '' || v === null) return;
      if (!coincideNombre(enc, c)) { omitidos.push(c.nombres[0]); return; }   // no se escribe en una columna que no se reconoce por su título
      hoja.getRange(nueva, col + 1).setValue(v); asignada[col] = true;
    });
    // consecutivo (#): si la fila anterior tiene fórmula se copia; si no, máximo + 1
    if (idx.num >= 0) {
      var fnum = ult > FILA_ENCABEZADOS ? hoja.getRange(ult, idx.num + 1).getFormulaR1C1() : '';
      if (fnum) hoja.getRange(nueva, idx.num + 1).setFormulaR1C1(fnum);
      else { var nums = ult > FILA_ENCABEZADOS ? hoja.getRange(FILA_ENCABEZADOS + 1, idx.num + 1, ult - FILA_ENCABEZADOS, 1).getValues() : [], mx = 0; nums.forEach(function (r) { var n = Number(r[0]); if (n > mx) mx = n; }); hoja.getRange(nueva, idx.num + 1).setValue(mx + 1); }
      asignada[idx.num] = true;
    }
    // el resto de columnas: si la fila anterior tenía una fórmula, se copia
    if (ult > FILA_ENCABEZADOS) for (var j = 0; j < ncol; j++) {
      if (asignada[j]) continue;
      var f = hoja.getRange(ult, j + 1).getFormulaR1C1();
      if (f) hoja.getRange(nueva, j + 1).setFormulaR1C1(f);
    }
    SpreadsheetApp.flush();
    // Carpeta del cliente en Drive («Carpeta de clientes», una por cédula). Si ya existe se usa; si no, se crea. Si falla, el SOAT queda guardado igual.
    var carpeta = null;
    try {
      var cedC = String(d.cedula == null ? '' : d.cedula).replace(/\D/g, '').replace(/^0+/, '');
      if (cedC) { var inf = { nueva: false }, cf = carpetaDelCliente_(cedC, cliente, inf); carpeta = { ok: true, nueva: inf.nueva, nombre: cf.getName(), url: cf.getUrl() }; }
      else carpeta = { ok: false, error: 'Sin cédula: no se creó la carpeta del cliente.' };
    } catch (ec) { carpeta = { ok: false, error: 'No se pudo crear la carpeta en Drive: ' + ec.message }; }
    return { ok: true, mensaje: 'SOAT guardado en la hoja (fila ' + nueva + ').', fila: nueva, omitidos: omitidos, carpeta: carpeta };
  } catch (err) {
    return { ok: false, error: 'No se pudo guardar: ' + err.message };
  } finally { lock.releaseLock(); }
}

// ==================== UTILIDADES ====================
function buscarHoja(ss, nombre) {
  var exacta = ss.getSheetByName(nombre);
  if (exacta) return exacta;
  var clave = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var hojas = ss.getSheets();
  for (var i = 0; i < hojas.length; i++) if (clave(hojas[i].getName()) === clave(nombre)) return hojas[i];
  return null;
}

function normalizar(t) {
  return String(t === null || t === undefined ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9#]+/g, ' ').trim();
}

// ¿El título de alguna columna coincide con el nombre esperado? (sin usar la posición por defecto)
function coincideNombre(encabezados, col) {
  var norm = encabezados.map(normalizar);
  for (var n = 0; n < col.nombres.length; n++) {
    var b = normalizar(col.nombres[n]);
    for (var i = 0; i < norm.length; i++) if (norm[i] === b || (b.length >= 4 && norm[i].indexOf(b) === 0)) return true;
  }
  return false;
}

function posicionColumna(encabezados, col) {
  var norm = encabezados.map(normalizar);
  for (var n = 0; n < col.nombres.length; n++) {
    var buscado = normalizar(col.nombres[n]);
    for (var i = 0; i < norm.length; i++) if (norm[i] === buscado) return i;
  }
  for (var n2 = 0; n2 < col.nombres.length; n2++) {
    var b = normalizar(col.nombres[n2]);
    if (b.length < 4) continue;
    for (var j = 0; j < norm.length; j++) if (norm[j].indexOf(b) === 0) return j;
  }
  return col.pos - 1;
}

function texto(v) { return String(v === null || v === undefined ? '' : v).trim(); }
function limpiarPlaca(v) { return texto(v).toUpperCase().replace(/[^A-Z0-9]/g, ''); }

function numero(v) {
  if (typeof v === 'number') return v;
  var t = texto(v).replace(/[^0-9,.-]/g, '');
  if (!t) return 0;
  if (t.indexOf(',') > -1 && t.indexOf('.') > -1) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  else t = t.replace(',', '.');
  var n = parseFloat(t);
  return isNaN(n) ? 0 : n;
}

// Acepta fechas de Google Sheets o textos dd/mm/aaaa (formato Colombia)
function aFecha(v) {
  if (!v) return null;
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? null : v;
  var t = texto(v), m = t.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (m) {
    var a = +m[3]; if (a < 100) a += 2000;
    var dd = +m[1], mm = +m[2];
    if (mm > 12 && dd <= 12) { var tmp = dd; dd = mm; mm = tmp; }   // texto tipo 9-18-2027 (mes-día-año)
    var d = new Date(a, mm - 1, dd);
    return isNaN(d.getTime()) ? null : d;
  }
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  return null;
}
// Igual que aFecha, pero si el texto puede leerse de dos maneras (día/mes o mes/día) elige la más cercana a la fecha de referencia.
function aFechaCerca(v, ref) {
  if (Object.prototype.toString.call(v) === '[object Date]' || !ref) return aFecha(v);
  var t = texto(v), m = t.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (!m) return aFecha(v);
  var a = +m[3]; if (a < 100) a += 2000;
  var x = +m[1], y = +m[2];
  if (x > 12 || y > 12 || x === y) return aFecha(v);
  var c1 = new Date(a, y - 1, x), c2 = new Date(a, x - 1, y);   // día/mes  y  mes/día
  return Math.abs(c1 - ref) <= Math.abs(c2 - ref) ? c1 : c2;
}
function fmt(d) { return d ? ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear() : ''; }
function iso(d) { return d ? d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) : ''; }

// ==================== MAESTRO DE CLIENTES: ver y corregir los datos de un cliente en esta hoja ====================
// maestro_leer  : busca por cédula todas las filas del cliente y devuelve cada columna (con su título) y si se puede editar.
// maestro_guardar: corrige datos de UNA fila (verifica cédula y valor anterior), y anota el cambio en la pestaña «Cambios_Clientes».
// Solo se pueden editar columnas de datos personales (nombre, cédula, celular, correo, dirección, placa…). Nunca fechas, valores, estados ni fórmulas.
var MC_HOJA_CAMBIOS = 'Cambios_Clientes';
function mcNorm_(t) { return String(t === null || t === undefined ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function mcDig_(v) { return String(v === null || v === undefined ? '' : v).replace(/\.0+$/, '').replace(/\D/g, '').replace(/^0+/, ''); }
function mcEditable_(titulo) {
  var t = mcNorm_(titulo);
  if (!t || /fecha|valor|numero|poliza|vigencia|estado|total|cuota|plazo|ganancia|consecutivo|^n$|^no$/.test(t)) return false;
  return /nombre|apellido|cliente|cedula|documento|identificacion|celular|telefono|whatsapp|correo|email|direccion|placa|vehiculo|ciudad|residencia/.test(t);
}
function mcLeerCelda_(v) { return String(v === null || v === undefined ? '' : v).trim(); }

function accionMaestroLeer(p) {
  var ctx = mcContexto_(p), ced = mcDig_(p.cedula);
  if (!ced) return { ok: false, error: 'Falta la cédula.' };
  var hoja = ctx.hoja, ult = hoja.getLastRow(), ancho = hoja.getLastColumn(), fe = ctx.filaEnc;
  if (ult <= fe) return { ok: true, hoja: ctx.nombre, filas: [] };
  var enc = hoja.getRange(fe, 1, 1, ancho).getDisplayValues()[0];
  var cedulas = hoja.getRange(fe + 1, ctx.colCed, ult - fe, 1).getDisplayValues(), filas = [];
  for (var i = cedulas.length - 1; i >= 0 && filas.length < 8; i--) {
    if (mcDig_(cedulas[i][0]) !== ced) continue;
    var fila = fe + 1 + i, vals = hoja.getRange(fila, 1, 1, ancho).getDisplayValues()[0], fors = hoja.getRange(fila, 1, 1, ancho).getFormulas()[0], campos = [];
    for (var c = 0; c < ancho; c++) {
      if (!String(enc[c] || '').trim() && !String(vals[c] || '').trim()) continue;
      campos.push({ col: c + 1, titulo: String(enc[c] || ('Columna ' + (c + 1))).trim(), valor: mcLeerCelda_(vals[c]), editable: mcEditable_(enc[c]) && !fors[c] });
    }
    filas.push({ fila: fila, campos: campos });
  }
  return { ok: true, hoja: ctx.nombre, filas: filas };
}

function accionMaestroGuardar(p) {
  var fila = Number(p.fila), nuevos, antes;
  if (!(fila >= 2)) return { ok: false, error: 'Falta la fila.' };
  try { nuevos = JSON.parse(p.cambios || '{}'); antes = JSON.parse(p.antes || '{}'); } catch (e) { return { ok: false, error: 'Datos no válidos.' }; }
  var cols = Object.keys(nuevos);
  if (!cols.length) return { ok: false, error: 'No hay nada que cambiar.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ctx = mcContexto_(p), hoja = ctx.hoja, ancho = hoja.getLastColumn();
    if (fila <= ctx.filaEnc || fila > hoja.getLastRow()) return { ok: false, error: 'Esa fila ya no existe en la hoja «' + ctx.nombre + '».' };
    if (mcDig_(hoja.getRange(fila, ctx.colCed).getDisplayValue()) !== mcDig_(p.cedula)) return { ok: false, error: 'La fila ' + fila + ' ya no es de este cliente (alguien movió la hoja). Actualice la pantalla.' };
    var enc = hoja.getRange(ctx.filaEnc, 1, 1, ancho).getDisplayValues()[0], hechos = [];
    for (var i = 0; i < cols.length; i++) {
      var col = Number(cols[i]);
      if (!(col >= 1 && col <= ancho)) return { ok: false, error: 'Columna no válida.' };
      var celda = hoja.getRange(fila, col), titulo = String(enc[col - 1] || '').trim();
      if (!mcEditable_(titulo) || celda.getFormula()) return { ok: false, error: 'El dato «' + titulo + '» no se puede editar desde aquí.' };
      var actual = mcLeerCelda_(celda.getDisplayValue()), esperado = mcLeerCelda_(antes[cols[i]]), nuevo = mcLeerCelda_(nuevos[cols[i]]);
      if (actual !== esperado) return { ok: false, error: 'El dato «' + titulo + '» ya cambió en la hoja (ahora dice «' + actual + '»). Actualice la pantalla y vuelva a intentarlo.' };
      if (nuevo.length > 200) return { ok: false, error: 'El dato «' + titulo + '» es demasiado largo.' };
      if (/cedula|documento|identificacion/.test(mcNorm_(titulo)) && !mcDig_(nuevo)) return { ok: false, error: 'La cédula no puede quedar vacía.' };
      if (nuevo !== actual) hechos.push({ celda: celda, titulo: titulo, antes: actual, nuevo: nuevo });
    }
    if (!hechos.length) return { ok: true, sinCambios: true, cambios: 0 };
    var ss = ctx.hoja.getParent(), log = ss.getSheetByName(MC_HOJA_CAMBIOS);
    if (!log) { log = ss.insertSheet(MC_HOJA_CAMBIOS); log.appendRow(['Fecha', 'Hoja', 'Cliente', 'Dato', 'Antes', 'Después', 'Hecho por']); log.setFrozenRows(1); }
    var por = String(p.por || '').slice(0, 60), ahora = new Date(), cliente = String(p.cliente || '').slice(0, 120);
    hechos.forEach(function (h) { h.celda.setValue(h.nuevo); log.appendRow([ahora, ctx.nombre + ' (fila ' + fila + ')', cliente, h.titulo, h.antes, h.nuevo, por]); });
    SpreadsheetApp.flush();
    return { ok: true, cambios: hechos.length, fila: fila };
  } finally { lock.releaseLock(); }
}

function mcContexto_(p) {
  var ss = abrirSS(), hoja = buscarHoja(ss, HOJA_SOAT);
  if (!hoja) throw new Error('No se encontró la pestaña "' + HOJA_SOAT + '".');
  var enc = hoja.getRange(FILA_ENCABEZADOS, 1, 1, hoja.getLastColumn()).getDisplayValues()[0], ic = -1;
  COLS.forEach(function (c) { if (c.clave === 'cedula') ic = posicionColumna(enc, c); });
  if (ic < 0) throw new Error('No encontré la columna de cédula en la hoja ' + HOJA_SOAT + '.');
  return { hoja: hoja, filaEnc: FILA_ENCABEZADOS, colCed: ic + 1, nombre: 'SOAT (' + hoja.getName() + ')' };
}

  return { doGet:doGet, doPost:doPost };
})();

// ========================================================================
// MÓDULO: PM_Contratos  (origen: conectores/contratos/Codigo_conector.gs)
// ========================================================================
var PM_Contratos = (function () {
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

  return { doGet:doGet, doPost:doPost, diagnostico:diagnostico, CREAR_PAGOS_EN_TODAS:CREAR_PAGOS_EN_TODAS };
})();

// ========================================================================
// MÓDULO: Conciliación (origen: conectores/conciliacion/PASO_1 + PASO_2; ya usa el prefijo CONC_)
// ========================================================================
/**
 * PROTECT MOTOS — Conciliación de pagos contra "Consolidados"
 *
 * Archivo INDEPENDIENTE: no modifica ni depende de Codigo_cobros.gs.
 * Todas las funciones y constantes llevan el prefijo CONC_ para no chocar con las existentes.
 * No crea triggers. Se ejecuta a mano: elegir CONC_conciliar y pulsar "Ejecutar".
 *
 * Solo LEE las hojas "Protect" y "Consolidado".
 * ÚNICA escritura en una hoja tuya: la columna F de "Consolidados" (estado de cada fila: "Consolidado",
 * "Pagó de menos", "Sin registro en Protect"...). Si la columna F ya tiene datos que no son de esta
 * automatización, NO la sobrescribe. Se desactiva con CONC_ESCRIBIR_ESTADO_CONS = false.
 * Además escribe en dos hojas propias (las crea si no existen):
 *   - "Conciliacion_Dugo": foto actual, se reescribe en cada corrida.
 *   - "Historial_Consolidacion": seguimiento permanente (desde cuándo está consolidado cada contrato, cuánto lleva pendiente).
 *
 * Regla: PROTECT es la base (un registro por contrato). Un contrato está CONSOLIDADO cuando la persona
 * (cédula) aparece en la hoja "Consolidados". No se mira ningún valor para decidirlo.
 * Para los consolidados, segunda pregunta: ¿pagó lo que era? Se compara Protect!P (valor pagado a Dugo Motos)
 * contra Consolidados C y D, cada una por separado (nunca se suman): "Pagó lo correcto", "Pagó de más" o "Pagó de menos".
 * Eso NO cambia el estado de consolidación; es una verificación aparte.
 */

// ==================== CONFIGURACIÓN ====================
var CONC_SHEET_ID = '1WMR0VhNg6apQa5BPg4bFoRbMqJNdQQ9f3UdlA2fKb04';
var CONC_HOJA_PROTECT = 'Protect';
var CONC_HOJA_CONSOLIDADOS = 'Consolidado';
var CONC_HOJA_RESULTADO = 'Conciliacion_Dugo';

var CONC_HOJA_HISTORIAL = 'Historial_Consolidacion';
var CONC_HOJA_ASIGNACIONES = 'Asignaciones_Pagos'; // a qué contrato pertenece cada pago, decidido a mano (varios contratos)
var CONC_HOJA_AJUSTES = 'Ajustes_Manuales'; // correcciones hechas a mano desde el HTML (se conservan entre corridas)
var CONC_DIAS_RECIENTE = 7; // ventana para "conciliados / nuevos / cambios de la semana"

// Estado de cada fila de Consolidados, escrito en esta columna (6 = F) con el título de la fila 2
var CONC_ESCRIBIR_ESTADO_CONS = true;
var CONC_COL_ESTADO_CONS = 6;
var CONC_TITULO_ESTADO_CONS = 'Estado de consolidación';
// Número de contrato de Protect (columna N) escrito al frente de cada pago, en esta columna (7 = G)
var CONC_ESCRIBIR_CONTRATO_CONS = true;
var CONC_COL_CONTRATO_CONS = 7;
var CONC_TITULO_CONTRATO_CONS = 'N° contrato (Protect)';
// Valor pagado a Dugo Motos (Protect columna P) del contrato al que se asignó cada pago, escrito en esta columna (8 = H)
var CONC_ESCRIBIR_VALOR_DUGO_CONS = true;
var CONC_COL_VALOR_DUGO_CONS = 8;
var CONC_TITULO_VALOR_DUGO_CONS = 'Valor pagado a Dugo Motos';
// Columna donde TÚ escribes el número de contrato de cada pago (9 = I). La automatización solo pone el título; nunca toca esas celdas.
var CONC_COL_CONTRATO_MANUAL = 9;
var CONC_TITULO_CONTRATO_MANUAL = 'Contrato manual (escribe aquí)';

// Estado de cada contrato escrito en la hoja Protect, al frente de cada fila (3 = columna C). Solo escribe si la columna está vacía o ya es de esta automatización.
var CONC_ESCRIBIR_ESTADO_PROTECT = true;
var CONC_COL_ESTADO_PROTECT = 3;
var CONC_TITULO_ESTADO_PROTECT = 'Estado de consolidación';

var CONC_TOLERANCIA = 1000; // diferencias de hasta $1.000 (redondeos) se ignoran: cuenta como "Pagó lo correcto"

// Protect: fila 1 = encabezados. Columnas (base 1): E, H, M, N, P
var CONC_PROTECT_FILA_INICIO = 2;   // por defecto; CONC_filaInicioProtect() lo corrige si los encabezados están más abajo (p. ej. fila 2 y datos desde la 3)
var CONC_P = { CEDULA: 5, CLIENTE: 8, PLACA: 13, CONTRATO: 14, PAGADO_DUGO: 16 };
// Columnas de Protect que solo se MUESTRAN como información del cliente (no intervienen en la conciliación)
var CONC_P_INFO = { ASESOR: 2, FECHA_FIRMA: 11, FIN: 12, CUOTA: 17, PLAZO: 18, FORMA: 20, CELULAR: 31, ESTADO_CLIENTE: 44 };

// Consolidados: fila 1 = fórmulas (se ignora), fila 2 = encabezados, datos desde la 3. A, B, C, D
var CONC_CONS_FILA_INICIO = 3;

var CONC_ESTADO = {
  CONCILIADO: 'Consolidado',
  POR_NOMBRE: 'Consolidado por nombre (revisar)',
  FALTA: 'Falta por consolidar',
  SIN_PROTECT: 'Sin registro en Protect',
  NO_APLICA: 'No aplica · Anulado',   // Protect columna AR = Anulado: el cliente no llevó la póliza, no hay que consolidar
  DIRECTO: 'Pagó directo a Protect'   // el cliente paga directo a la cuenta: no aparece en Consolidado, se marca a mano
};

// "Pagó de más" no es problema, pero si la diferencia es grande suele ser que Protect!P está mal: se avisa para revisarlo.
// Avisa cuando lo pagado supera lo de Protect en MÁS de este monto (pesos). Opcional: PORC > 0 exige además ese porcentaje (0.25 = 25 %).
var CONC_REVISAR_MAS_PORC = 0;
var CONC_REVISAR_MAS_MIN = 5000;

var CONC_VALOR = {
  ATIPICO: 'Protect!P atípico (revisar)',
  COINCIDE: 'Pagó lo correcto',
  MAS: 'Pagó de más',
  MAS_REVISAR: 'Pagó de más (revisar valor)',
  MENOS: 'Pagó de menos',
  SIN_DATO: 'Sin valor para comparar'
};

var CONC_COLORES = {
  'Consolidado': '#d9ead3',
  'Consolidado por nombre (revisar)': '#fff2cc',
  'Falta por consolidar': '#f4cccc',
  'Sin registro en Protect': '#e6e6e6'
};

var CONC_COLORES_VALOR = {
  'Pagó lo correcto': '#d9ead3',
  'Pagó de más': '#cfe2f3',
  'Pagó de menos': '#ea4335',
  'Sin valor para comparar': '#e6e6e6'
};

var CONC_ENCABEZADOS = [
  'Estado', 'Cédula', 'Cliente (Consolidados)', 'Cliente (Protect)', 'Placa', 'Contrato',
  'Protect!P (pagado a Dugo Motos)', 'Consolidados C', 'Consolidados D',
  '¿Pagó lo que era?', 'Diferencia (valor usado − P)', 'Diferencia C − P', 'Diferencia D − P',
  'Cruce', 'Fila Consolidados', 'Fila Protect', 'Observación'
];

// ==================== PUNTO DE ENTRADA ====================
function CONC_conciliar() {
  var ss = SpreadsheetApp.openById(CONC_SHEET_ID);
  var out = CONC_procesar(ss, CONC_TOLERANCIA);
  Logger.log('Columnas detectadas en Consolidados: ' + JSON.stringify(out.columnas));
  Logger.log('Conciliación lista: ' + JSON.stringify(out.res.resumen) + ' | seguimiento: ' + JSON.stringify(out.hist));
}

// Lee, concilia, actualiza el historial y escribe las hojas propias. Lo usan la ejecución manual y la pantalla web.
function CONC_procesar(ss, tol, rapido) {
  // rapido = true: solo LEE y calcula (sin escribir en ninguna hoja y sin bloquear). Es lo que usa la pantalla para mostrar
  // resultados en pocos segundos; la escritura de las hojas se hace aparte (rapido = false), en segundo plano.
  var lock = null;
  if (!rapido) {
    // Candado del USUARIO (distinto del candado del script que usan los guardados): así una actualización larga de las hojas no bloquea los guardados
    lock = LockService.getUserLock();
    if (!lock.tryLock(30000)) throw new Error('Hay otra actualización de la hoja en curso. Espera unos segundos y vuelve a intentar.');
  }
  try {
    var hojaProtect = CONC_buscarHoja(ss, CONC_HOJA_PROTECT);
    var hojaCons = CONC_buscarHoja(ss, CONC_HOJA_CONSOLIDADOS);
    var protect = CONC_leerProtect(hojaProtect);
    var lectura = CONC_leerConsolidados(hojaCons);
    var columnas = CONC_detectarColumnas(lectura.filas, protect, lectura.encabezados);
    var ajustes = CONC_leerAjustes(ss);
    var asignaciones = CONC_leerAsignaciones(ss);
    var res = CONC_calcular(protect, lectura.filas, tol, ajustes, asignaciones);
    var porFila = {}; lectura.filas.forEach(function (r) { porFila[r.fila] = r; });
    res.filas.forEach(function (f) { var u = String(f.filaCons || '').split(',')[0].trim(), r = u ? porFila[Number(u)] : null; f.mesCons = r ? r.mes : 0; f.anioCons = r ? r.anio : 0; });
    var resumenMeses = CONC_resumenMeses(lectura.filas, protect);
    var previos = CONC_leerHistorial(ss);
    var ah = CONC_aplicarHistorial(res.filas, previos, new Date());
    var estadoEnHoja = { escrito: false, rapido: true }, estadoProtect = { escrito: false };
    if (!rapido) {
      CONC_escribirResultado(ss, res);
      CONC_escribirHistorial(ss, ah.registros);
      estadoEnHoja = CONC_escribirEstadoEnConsolidados(hojaCons, lectura.filas);
      try { estadoProtect = CONC_escribirEstadoEnProtect(hojaProtect, res.filas); }
      catch (e) { estadoProtect = { escrito: false, error: String(e && e.message ? e.message : e) }; }
    }
    var estadosAR = {};
    protect.forEach(function (p) { var v = String((p.extra && p.extra.estadoCliente) || '').trim() || '(vacío)'; estadosAR[v] = (estadosAR[v] || 0) + 1; });
    return { capacidades: ['otraPersona', 'asignarLote'], estadoProtect: estadoProtect, estadosAR: estadosAR, diag: CONC_diagnostico(protect, lectura.filas, res.filas), estadoEnHoja: estadoEnHoja, res: res, hist: ah.resumen, atipicos: CONC_atipicos(res.filas), columnas: columnas, consMeses: resumenMeses, colMesAnio: { mes: lectura.colMes, anio: lectura.colAnio } };
  } finally {
    if (lock) lock.releaseLock();
  }
}

// Busca la pestaña por nombre exacto; si no, sin importar mayúsculas, tildes, espacios ni una "s" final.
// Si no la encuentra, el error lista las pestañas que sí existen.
function CONC_buscarHoja(ss, nombre) {
  var exacta = ss.getSheetByName(nombre);
  if (exacta) return exacta;
  var clave = function (t) {
    return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '');
  };
  var hojas = ss.getSheets();
  for (var i = 0; i < hojas.length; i++) {
    if (clave(hojas[i].getName()) === clave(nombre)) return hojas[i];
  }
  throw new Error('No se encontró la hoja "' + nombre + '". Pestañas que veo: ' +
    hojas.map(function (h) { return '"' + h.getName() + '"'; }).join(', '));
}

// ==================== LECTURA (solo lectura) ====================
// Fila donde empiezan los datos de Protect: la siguiente a la fila de encabezados, que se reconoce porque en la columna del contrato (N) dice "contrato"
function CONC_filaInicioProtect(hoja) {
  try {
    var tope = Math.min(8, hoja.getLastRow());
    if (tope >= 1) {
      var enc = hoja.getRange(1, CONC_P.CONTRATO, tope, 1).getValues();
      for (var i = 0; i < enc.length; i++) {
        var t = CONC_normNombre(enc[i][0]);
        if (t && /CONTRATO/.test(t)) return i + 2;
      }
    }
  } catch (e) {}
  return CONC_PROTECT_FILA_INICIO;
}

function CONC_leerProtect(hoja) {
  var iniP = CONC_filaInicioProtect(hoja);
  var ultima = hoja.getLastRow();
  if (ultima < iniP) return [];
  var n = ultima - iniP + 1;
  var anchoLectura = Math.min(Math.max(CONC_P_INFO.ESTADO_CLIENTE, CONC_P.PAGADO_DUGO), hoja.getLastColumn());
  var datos = hoja.getRange(iniP, 1, n, anchoLectura).getValues();
  var filas = [];
  for (var i = 0; i < datos.length; i++) {
    var f = datos[i];
    var cedula = f[CONC_P.CEDULA - 1];
    var cliente = f[CONC_P.CLIENTE - 1];
    var placa = f[CONC_P.PLACA - 1];
    var contrato = f[CONC_P.CONTRATO - 1];
    var pagado = f[CONC_P.PAGADO_DUGO - 1];
    if (CONC_vacio(cedula) && CONC_vacio(cliente) && CONC_vacio(contrato) && CONC_vacio(placa)) continue;
    filas.push({
      fila: iniP + i,
      cedula: cedula, cliente: cliente, placa: placa, contrato: contrato,
      pagado: CONC_corregirMiles(CONC_aNumero(pagado)), pagadoOriginal: CONC_aNumero(pagado),
      extra: {
        asesor: CONC_texto(f[CONC_P_INFO.ASESOR - 1]),
        fechaFirma: CONC_fechaTxt(f[CONC_P_INFO.FECHA_FIRMA - 1]),
        fin: CONC_fechaTxt(f[CONC_P_INFO.FIN - 1]),
        cuota: CONC_aNumero(f[CONC_P_INFO.CUOTA - 1]),
        plazo: CONC_aNumero(f[CONC_P_INFO.PLAZO - 1]),
        forma: CONC_texto(f[CONC_P_INFO.FORMA - 1]).toUpperCase(),
        celular: CONC_texto(f[CONC_P_INFO.CELULAR - 1]),
        // Anulado si lo dice la columna AR o si el nombre del cliente (columna H) dice "Anulado"/"Anulada"
        estadoCliente: /^\s*anulad[oa]\s*$/i.test(CONC_texto(cliente)) ? 'ANULADO' : CONC_texto(f[CONC_P_INFO.ESTADO_CLIENTE - 1]).toUpperCase()
      }
    });
  }
  return filas;
}

function CONC_leerConsolidados(hoja) {
  var ultima = hoja.getLastRow();
  if (ultima < CONC_CONS_FILA_INICIO) return { filas: [], encabezados: [] };
  var n = ultima - CONC_CONS_FILA_INICIO + 1;
  var ancho = Math.min(Math.max(4, hoja.getLastColumn()), 30);
  var datos = hoja.getRange(CONC_CONS_FILA_INICIO, 1, n, ancho).getValues();
  var encabezados = CONC_CONS_FILA_INICIO > 2 ? hoja.getRange(CONC_CONS_FILA_INICIO - 1, 1, 1, ancho).getValues()[0] : [];
  var colMes = -1, colAnio = -1, h, hn;
  for (h = 4; h < encabezados.length; h++) {   // Mes y Año: por el TÍTULO de la columna (a partir de la E), donde estén
    if (h === CONC_COL_ESTADO_CONS - 1 || h === CONC_COL_CONTRATO_CONS - 1 || h === CONC_COL_VALOR_DUGO_CONS - 1) continue;
    hn = CONC_normNombre(encabezados[h]);
    if (colMes < 0 && hn === 'MES') colMes = h;
    else if (colAnio < 0 && (hn === 'ANO' || hn === 'ANIO')) colAnio = h;
  }
  var filas = [];
  for (var i = 0; i < datos.length; i++) {
    var f = datos[i];
    if (CONC_vacio(f[0]) && CONC_vacio(f[1]) && CONC_vacio(f[2]) && CONC_vacio(f[3])) continue;
    filas.push({
      fila: CONC_CONS_FILA_INICIO + i,
      mes: colMes >= 0 ? CONC_mesNum(f[colMes]) : 0, anio: colAnio >= 0 ? CONC_anioNum(f[colAnio]) : 0,
      cedula: f[0], cliente: f[1],
      c: CONC_sinCero(CONC_corregirMiles(CONC_aNumero(f[2]))), d: CONC_sinCero(CONC_corregirMiles(CONC_aNumero(f[3]))),
      h: CONC_sinCero(CONC_corregirMiles(CONC_aNumero(f[CONC_COL_VALOR_DUGO_CONS - 1]))),   // columna H: «Valor pagado a Dugo Motos» (la escribe esta automatización)
      extra: f.slice(4)
    });
  }
  return { filas: filas, encabezados: encabezados, colMes: colMes, colAnio: colAnio };
}

// Mes (1-12) a partir de un número, un nombre («Octubre», «oct») o una fecha. 0 si no se entiende.
function CONC_mesNum(v) {
  if (CONC_vacio(v)) return 0;
  if (v instanceof Date) return v.getMonth() + 1;
  var t = String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  if (/^\d{1,2}$/.test(t)) { var n = Number(t); return n >= 1 && n <= 12 ? n : 0; }
  var N = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var k = t.slice(0, 3); if (k === 'set') k = 'sep';
  var i = N.indexOf(k);
  return i >= 0 ? i + 1 : 0;
}
// Año de 4 cifras a partir de un número, un texto («2026», «26») o una fecha. 0 si no se entiende.
function CONC_anioNum(v) {
  if (CONC_vacio(v)) return 0;
  if (v instanceof Date) return v.getFullYear();
  var n = parseInt(String(v).replace(/[^0-9]/g, '').slice(-4), 10);
  if (isNaN(n)) return 0;
  if (n < 100) n += 2000;
  return n >= 2000 && n <= 2100 ? n : 0;
}

// Resumen de lo consolidado por mes y año, con las columnas Mes y Año de la hoja Consolidado.
// ¿Qué valor se toma de cada pago? C y D son el mismo pago visto de dos formas: NUNCA se suman entre sí; se elige UNO.
//   1) Si solo una de las dos tiene valor, esa.
//   2) Si vienen las dos: se comparan con la columna H de la misma fila («Valor pagado a Dugo Motos») y se toma la que coincide
//      (si ninguna coincide exacto, la más cercana a H).
//   3) Si la fila aún no tiene H, se compara con lo que Protect dice que pagó esa cédula (columna P); y si tampoco hay pista, la mayor.
// Después, los valores elegidos de cada pago SÍ se suman por mes y por año.
function CONC_valorPago(r, pagadosPorCedula) {
  var c = CONC_sinCero(r.c), d = CONC_sinCero(r.d);
  if (c === null && d === null) return { v: 0, col: '' };
  if (c === null) return { v: d, col: 'D' };
  if (d === null) return { v: c, col: 'C' };
  if (c === d) return { v: c, col: 'C' };
  var h = CONC_sinCero(r.h === undefined ? null : r.h);
  if (h !== null) {
    if (CONC_iguales(c, h, CONC_TOLERANCIA)) return { v: c, col: 'C' };
    if (CONC_iguales(d, h, CONC_TOLERANCIA)) return { v: d, col: 'D' };
    return Math.abs(c - h) <= Math.abs(d - h) ? { v: c, col: 'C' } : { v: d, col: 'D' };
  }
  var ps = pagadosPorCedula[CONC_normCedula(r.cedula)] || [], okC = false, okD = false;
  ps.forEach(function (p) { if (CONC_iguales(c, p, CONC_TOLERANCIA)) okC = true; if (CONC_iguales(d, p, CONC_TOLERANCIA)) okD = true; });
  if (okC && !okD) return { v: c, col: 'C' };
  if (okD && !okC) return { v: d, col: 'D' };
  return c >= d ? { v: c, col: 'C' } : { v: d, col: 'D' };
}

function CONC_resumenMeses(filas, protect) {
  var m = {}, sin = { n: 0, c: 0, d: 0 }, ped = {};
  (protect || []).forEach(function (p) { if (p.pagado === null || p.pagado === undefined) return; var k = CONC_normCedula(p.cedula); (ped[k] = ped[k] || []).push(p.pagado); });
  filas.forEach(function (r) {
    var c = r.c || 0, d = r.d || 0;
    if (!r.mes || !r.anio) { sin.n++; sin.c += c; sin.d += d; return; }
    var k = r.anio * 100 + r.mes, o = m[k] = m[k] || { anio: r.anio, mes: r.mes, n: 0, c: 0, d: 0, auto: 0, nC: 0, nD: 0 };
    var vp = CONC_valorPago(r, ped);
    o.n++; o.c += c; o.d += d; o.auto += vp.v;
    if (vp.col === 'C') o.nC++; else if (vp.col === 'D') o.nD++;
  });
  return { meses: Object.keys(m).sort().map(function (k) { return m[k]; }), sinFecha: sin };
}

// Busca en Consolidados (columnas E en adelante) cuál trae la placa y cuál el número de contrato.
// 1) por el título de la columna ("placa", "contrato"); 2) si no hay título, por el contenido: la columna
// cuyos valores coinciden con placas / contratos de Protect. Les pone r.placa y r.contrato a las filas.
function CONC_detectarColumnas(cons, protect, encabezados) {
  var info = { placa: -1, contrato: -1, origenPlaca: '', origenContrato: '' };
  var ancho = 0;
  cons.forEach(function (r) { if (r.extra.length > ancho) ancho = r.extra.length; });
  if (!ancho) return info;
  var i;
  var propias = {};
  propias[CONC_COL_ESTADO_CONS - 1] = true; propias[CONC_COL_CONTRATO_CONS - 1] = true; propias[CONC_COL_VALOR_DUGO_CONS - 1] = true; // columnas que escribe esta automatización
  for (i = 4; i < 4 + ancho; i++) {
    if (propias[i]) continue;
    var h = CONC_normNombre(encabezados[i] || '');
    if (!h) continue;
    if (info.placa < 0 && /PLACA/.test(h)) { info.placa = i - 4; info.origenPlaca = 'título'; }
    else if (info.contrato < 0 && /CONTRATO/.test(h)) { info.contrato = i - 4; info.origenContrato = 'título'; }
  }
  var setC = {}, setP = {};
  protect.forEach(function (p) {
    var kc = CONC_normClave(p.contrato), kp = CONC_normClave(p.placa);
    if (kc) setC[kc] = true;
    if (kp) setP[kp] = true;
  });
  // Las placas tienen una forma muy reconocible (ERN58H, ABC123). Los contratos son números cortos que se confunden
  // fácil con cualquier otra columna, así que el contrato SOLO se toma si la columna se titula "contrato".
  var formaPlaca = /^[A-Z]{3}[0-9]{2}[A-Z0-9]$/;
  var mejor = function (set, excluir) {
    var idx = -1, top = 0;
    for (var j = 0; j < ancho; j++) {
      if (j === excluir || propias[j + 4]) continue;
      var no = 0, hit = 0, forma = 0;
      cons.forEach(function (r) {
        var k = CONC_normClave(r.extra[j]);
        if (!k) return;
        no++; if (formaPlaca.test(k)) forma++; if (set[k]) hit++;
      });
      if (hit >= 3 && no && hit / no >= 0.3 && forma / no >= 0.7 && hit > top) { top = hit; idx = j; }
    }
    return idx;
  };
  if (info.placa < 0) { var ip = mejor(setP, info.contrato); if (ip >= 0) { info.placa = ip; info.origenPlaca = 'contenido'; } }
  cons.forEach(function (r) {
    r.placa = info.placa >= 0 ? CONC_texto(r.extra[info.placa]) : '';
    r.contrato = info.contrato >= 0 ? CONC_texto(r.extra[info.contrato]) : '';
  });
  return info;
}

// ==================== LÓGICA (pura, sin acceso a hojas) ====================
// Protect es la base: un resultado por contrato. El contrato está CONSOLIDADO si la cédula aparece en Consolidados.
// Cada fila de Consolidados paga UN contrato. Si la cédula tiene varios contratos, se asignan así:
//   1) por valor exacto (la fila cuyo C o D es igual a Protect!P de ese contrato);
//   2) las filas que sobran, por orden, a los contratos que quedaron sin pago ("Asignado por orden (revisar)");
//   3) el contrato que se queda sin fila => "Falta por consolidar".
function CONC_calcular(protect, cons, tol, ajustes, asignaciones) {
  // 0) Filas de Consolidados que traen número de contrato o placa: van directo a su contrato
  var porContrato = {}, porPlaca = {};
  protect.forEach(function (p) {
    p.directRows = []; p.directMetodo = '';
    var kc = CONC_normClave(p.contrato), kp = CONC_normClave(p.placa);
    if (kc) (porContrato[kc] = porContrato[kc] || []).push(p);
    if (kp) (porPlaca[kp] = porPlaca[kp] || []).push(p);
  });
  var consPorCedula = {}, consPorNombre = {}, vecesPago = {};
  cons.forEach(function (r) {
    r.kCed = CONC_normCedula(r.cedula);
    r.kNom = CONC_normNombre(r.cliente);
    r.usada = false; r.directa = false;
    r.clavePago = CONC_clavePago(r, vecesPago);
    // Asignación MANUAL (hecha desde el HTML): manda sobre cualquier regla automática
    var am = asignaciones && asignaciones[r.clavePago];
    if (am) {
      if (am.contrato === 'NINGUNO') { r.usada = true; r.ignorada = true; r.estadoFila = 'No es un pago · ajuste manual'; return; }
      var dests = CONC_destinosManual(am.contrato, r.kCed, porContrato, protect);
      if (dests.length) {
        r.directa = true; r.usada = true; r.manual = true;
        if (am.otra) r.otraManual = { cedula: CONC_texto(r.cedula), nombre: CONC_texto(r.cliente) };   // tú indicaste que pagó otra persona
        if (dests.length > 1) r.compartida = dests;   // un solo pago que cubre varios contratos
        dests.forEach(function (dest) { dest.directRows.push(r); dest.directMetodo = 'manual'; });
        return;
      }
    }
    var kc = CONC_normClave(r.contrato), kp = CONC_normClave(r.placa), destino = null, metodo = '';
    if (kc && !porContrato[kc]) r.contratoInvalido = true; // escribiste un contrato que no existe en Protect
    if (kc && porContrato[kc] && porContrato[kc].length === 1) { destino = porContrato[kc][0]; metodo = 'contrato'; }
    else if (kp && porPlaca[kp] && porPlaca[kp].length === 1) { destino = porPlaca[kp][0]; metodo = 'placa'; }
    if (destino) {
      r.directa = true; r.usada = true;
      destino.directRows.push(r);
      if (destino.directMetodo !== 'manual' && (!destino.directMetodo || metodo === 'contrato')) destino.directMetodo = metodo;
      return;
    }
    if (r.kCed) (consPorCedula[r.kCed] = consPorCedula[r.kCed] || []).push(r);
    if (r.kNom) (consPorNombre[r.kNom] = consPorNombre[r.kNom] || []).push(r);
  });

  // Agrupar contratos de Protect por persona. 1) por cédula; 2) los que no cruzan por cédula, por nombre
  // (exacto o aproximado) entre las filas de Consolidado que todavía no tienen dueño.
  var grupos = {}, orden = [], sinGrupo = [], pendientesNombre = [];
  var anulados = [], directosAparte = [], activasPorCed = {}, noAnuladasPorCed = {};
  protect.forEach(function (p) {
    p.directoAuto = !!(p.extra && CONC_esAsesorDirecto(p.extra.asesor));
    if (!(p.extra && CONC_esAnulado(p.extra.estadoCliente))) noAnuladasPorCed[CONC_normCedula(p.cedula)] = true;
    // "activo" = contrato normal: ni anulado ni de un asesor que cobra directo
    if (!(p.extra && CONC_esAnulado(p.extra.estadoCliente)) && !p.directoAuto) activasPorCed[CONC_normCedula(p.cedula)] = true;
  });
  protect.forEach(function (p) {
    p.kCed = CONC_normCedula(p.cedula);
    p.kNom = CONC_normNombre(p.cliente);
    p.tokNom = CONC_tokensNombre(p.cliente);
    // Contratos Anulados o Cancelados (Protect columna AR): no se consolidan y no entran al reparto de pagos
    if (p.extra && CONC_esAnulado(p.extra.estadoCliente)) {
      // Si la persona NO tiene otros contratos activos y SÍ aparece en Consolidado con un pago, no se esconde: se consolida normal y se marca para revisar
      if (p.kCed && consPorCedula[p.kCed] && !noAnuladasPorCed[p.kCed]) { p.anuladoConPago = true; }
      else { p.noAplica = true; anulados.push(p); return; }
    }
    // Contrato de un asesor que cobra directo (Kelli): si la persona tiene otros contratos normales, el pago de Consolidado es de esos, no de este
    if (p.directoAuto && p.kCed && activasPorCed[p.kCed]) { directosAparte.push(p); return; }
    if (p.kCed && consPorCedula[p.kCed]) {
      var gk = 'C:' + p.kCed;
      if (!grupos[gk]) { grupos[gk] = { cruce: 'Cédula', filas: consPorCedula[p.kCed], contratos: [] }; orden.push(gk); }
      grupos[gk].contratos.push(p);
    } else {
      pendientesNombre.push(p);
    }
  });
  orden.forEach(function (gk) { grupos[gk].filas.forEach(function (r) { r.usada = true; }); });
  // Si la cédula solo tiene contratos anulados/cancelados pero aparece en Consolidado, se avisa en esa fila (no es "sin registro")
  anulados.forEach(function (p) {
    (consPorCedula[p.kCed] || []).forEach(function (r) {
      if (!r.usada) { r.usada = true; r.estadoFila = 'Contrato anulado en Protect (revisar)'; }
      p.tienePago = true;
    });
  });

  var libresPorToken = {};
  cons.forEach(function (r) {
    if (r.usada || r.directa) return;
    r.tokNom = CONC_tokensNombre(r.cliente);
    r.tokNom.forEach(function (t) { (libresPorToken[t] = libresPorToken[t] || []).push(r); });
  });
  var cacheNombre = {};
  pendientesNombre.forEach(function (p) {
    var gk = null, cruce = '', filas = null;
    if (p.tokNom.length >= 2) {
      var m = cacheNombre[p.kNom] !== undefined ? cacheNombre[p.kNom] : (cacheNombre[p.kNom] = CONC_buscarPorNombre(p.tokNom, libresPorToken));
      if (m) {
        gk = 'N:' + p.kNom; cruce = m.exacto ? 'Nombre (revisar)' : 'Nombre aproximado (revisar)'; filas = m.filas;
        filas.forEach(function (r) { r.usada = true; });
      }
    }
    if (!gk && p.directRows.length) { gk = 'D:' + p.fila; cruce = ''; filas = []; }
    if (!gk) { sinGrupo.push(p); return; }
    if (!grupos[gk]) { grupos[gk] = { cruce: cruce, filas: filas, contratos: [] }; orden.push(gk); }
    grupos[gk].contratos.push(p);
  });

  var umbralP = CONC_umbralAtipico(protect.map(function (p) { return p.pagado; }));
  var salida = [];
  var base = function (p, cruce) {
    return {
      estado: '', cedula: p.cedula, clienteCons: '', clienteProtect: p.cliente, placa: p.placa, contrato: p.contrato,
      pagado: p.pagado, c: null, d: null, concordo: '', valor: '', dif: null, difC: null, difD: null,
      cruce: cruce, filaCons: '', filaProtect: p.fila, obs: (p.pagadoOriginal !== undefined && p.pagadoOriginal !== null && p.pagadoOriginal !== p.pagado) ? 'Protect!P trae ' + p.pagadoOriginal + ' (con punto de miles): se leyó como $' + String(p.pagado).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '. Corrige la celda en Protect. ' : '', extra: p.extra || null, nCons: 0, varios: false, asignacion: '', porOrden: false
    };
  };

  directosAparte.forEach(function (p) {
    var f = base(p, '');
    CONC_aplicarAjusteManual(f, p, ajustes, []);   // aquí se marca "Pagó directo a Protect" (o lo que hayas decidido a mano)
    salida.push(f);
  });

  anulados.forEach(function (p) {
    var f = base(p, '');
    f.estado = CONC_ESTADO.NO_APLICA;
    f.obs = 'En Protect (columna AR) este contrato figura como "' + p.extra.estadoCliente + '": el cliente no llevó la póliza, no hay que consolidarlo.' +
      (p.tienePago ? ' OJO: la cédula aparece en Consolidado; revisa si ese pago corresponde a otro contrato.' : '');
    CONC_aplicarAjusteManual(f, p, ajustes, []);
    salida.push(f);
  });

  sinGrupo.forEach(function (p) {
    var f = base(p, '');
    f.estado = CONC_ESTADO.FALTA;
    f.obs = 'No aparece en la hoja Consolidado (ni por cédula ni por nombre).';
    CONC_aplicarAjusteManual(f, p, ajustes, []);
    salida.push(f);
  });

  orden.forEach(function (gk) {
    var g = grupos[gk], n = g.contratos.length;
    g.filas.forEach(function (r) { r.usada = true; });
    // Contratos que ya recibieron filas por contrato/placa no entran al reparto por valor/orden
    var libres = g.contratos.filter(function (p) { return !p.directRows.length; });
    var asigLibres = CONC_asignar(libres.length ? libres : g.contratos, g.filas, tol);
    var asig = g.contratos.map(function (p) {
      var extra = libres.length ? (libres.indexOf(p) >= 0 ? asigLibres[libres.indexOf(p)] : { filas: [], metodo: '' })
                                : asigLibres[g.contratos.indexOf(p)];
      var filasTot = p.directRows.concat(extra.filas);
      return { filas: filasTot, metodo: p.directRows.length ? p.directMetodo : extra.metodo };
    });
    g.contratos.forEach(function (p, i) {
      var f = base(p, g.cruce), a = asig[i];
      if (p.anuladoConPago) f.anuladoConPago = true;
      if (p.directRows.length) f.cruce = p.directMetodo === 'manual' ? 'Asignación manual' : (p.directMetodo === 'contrato' ? 'Número de contrato' : 'Placa');
      f.varios = n > 1;
      if (!a.filas.length) {
        f.estado = CONC_ESTADO.FALTA;
        f.obs = 'Esta cédula tiene ' + n + ' contratos en Protect pero solo ' + g.filas.length + (g.filas.length === 1 ? ' fila' : ' filas') +
          ' en Consolidados: a este contrato no se le asignó ningún pago.';
        CONC_aplicarAjusteManual(f, p, ajustes, []);
        salida.push(f);
        return;
      }
      // Un solo pago que cubre varios contratos: se compara contra la SUMA de lo que Dugo Motos cobra por esos contratos
      var pagadoEval = p.pagado, comp = null;
      if (a.filas.length === 1 && a.filas[0].compartida) {
        comp = a.filas[0].compartida; var totC = 0, hayC = false;
        comp.forEach(function (q) { if (q.pagado !== null) { totC += q.pagado; hayC = true; } });
        pagadoEval = hayC ? totC : null;
      }
      var mejor = CONC_mejorValor(a.filas, pagadoEval, tol);
      if (comp) { f.compartidoCon = comp.map(function (q) { return CONC_texto(q.contrato); }); f.pagadoCompartido = pagadoEval; }
      f.estado = (g.cruce === 'Cédula' || p.directRows.length) ? CONC_ESTADO.CONCILIADO : CONC_ESTADO.POR_NOMBRE;
      f.clienteCons = mejor.r.cliente; f.c = mejor.r.c; f.d = mejor.r.d; f.nCons = a.filas.length;
      f.concordo = mejor.concordo; f.valor = mejor.valor; f.dif = mejor.dif; f.difC = mejor.difC; f.difD = mejor.difD;
      if (mejor.suma) { f.sumaPagos = mejor.suma; f.c = mejor.suma.total; f.d = null; }
      if (p.pagado !== null && p.pagado > umbralP) {
        f.valor = CONC_VALOR.ATIPICO; f.dif = null; f.difC = null; f.difD = null; f.concordo = '';
      }
      if (f.valor === CONC_VALOR.MAS && pagadoEval && f.dif > Math.max(CONC_REVISAR_MAS_MIN, CONC_REVISAR_MAS_PORC * pagadoEval)) f.valor = CONC_VALOR.MAS_REVISAR;
      // Pago hecho por OTRA persona: solo cuando TÚ lo indicaste al asignar el pago (opción "¿Pagó otra persona por este contrato?")
      var otra = null;
      a.filas.forEach(function (r) { if (!otra && r.otraManual) otra = r.otraManual; });
      if (otra) f.otraPersona = otra;
      // Pagos de Consolidado asignados a este contrato (la pantalla los usa para marcar «pagó otra persona» con un botón)
      f.pagosAsignados = a.filas.filter(function (r) { return r.clavePago; }).map(function (r) { return { clavePago: r.clavePago, cedula: CONC_texto(r.cedula), cliente: CONC_texto(r.cliente), c: r.c, d: r.d, fila: r.fila, otra: !!r.otraManual }; });
      f.filaCons = a.filas.map(function (r) { return r.fila; }).join(', ');
      var notas = ['Aparece en Consolidados (' + a.filas.length + (a.filas.length === 1 ? ' fila' : ' filas') + ': ' + f.filaCons + ').'];
      if (otra) notas.push('El pago lo hizo otra persona: ' + (otra.nombre || 'sin nombre') + ' (cédula ' + otra.cedula + '). El contrato está a nombre de ' + (p.cliente || 'otra persona') + '.');
      if (comp) notas.push('Un solo pago de Consolidado cubre los contratos ' + f.compartidoCon.join(' + ') + ': se compara con la suma de Dugo Motos ($ ' + String(Math.round(pagadoEval || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ').');
      if (mejor.suma) notas.push('Este contrato tiene ' + mejor.suma.n + ' pagos: se sumaron ($ ' + String(Math.round(mejor.suma.total)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ') para compararlos con el valor de Dugo Motos.');
      if (g.cruce === 'Nombre (revisar)' && !p.directRows.length) notas.push('Se encontró solo por nombre; confirma que sea la misma persona.');
      if (p.directRows.length) {
        if (p.directMetodo === 'manual') {
          f.asignacion = 'Asignado manualmente';
          notas.push('Asignación manual: tú indicaste que este pago pertenece a este contrato.');
        } else {
          f.asignacion = p.directMetodo === 'contrato' ? 'Asignado por contrato' : 'Asignado por placa';
          notas.push('Consolidados trae ' + (p.directMetodo === 'contrato' ? 'el número de contrato' : 'la placa') + ' de este pago: asignación segura.');
        }
      } else if (n > 1) {
        if (a.metodo === 'orden') {
          f.asignacion = 'Asignado por orden (revisar)'; f.porOrden = true;
          notas.push('Esta cédula tiene ' + n + ' contratos: la fila se asignó por orden porque el valor no coincidió con ninguno. Revisa que corresponda a este contrato.');
        } else {
          f.asignacion = 'Asignado por valor';
          notas.push('Esta cédula tiene ' + n + ' contratos: la fila se asignó por coincidir el valor con Protect!P.');
        }
      }
      if (p.anuladoConPago) notas.push('OJO: en Protect (columna AR) este contrato figura como "' + p.extra.estadoCliente + '" pero la cédula aparece pagando en Consolidado. Revisa si de verdad no llevó la póliza.');
      f.obs = (f.obs ? f.obs : '') + notas.join(' ');
      CONC_aplicarAjusteManual(f, p, ajustes, a.filas);
      a.filas.forEach(function (r) { r.valorDugo = r.compartida ? pagadoEval : p.pagado; });
      a.filas.forEach(function (r) { r.contratoAsig = r.compartida ? r.compartida.map(function (q) { return CONC_texto(q.contrato); }).join(' + ') : CONC_texto(p.contrato); });
      salida.push(f);
      if (!(f.ajuste && f.ajuste.decision === 'Falta')) {
        var txtFila = CONC_textoFila(f);
        a.filas.forEach(function (r) { r.estadoFila = txtFila; });
      }
    });
  });

  // Personas que están en Consolidados pero no en Protect
  cons.forEach(function (r) {
    if (r.usada) { if (!r.estadoFila) r.estadoFila = CONC_ESTADO.CONCILIADO; return; }
    r.estadoFila = CONC_ESTADO.SIN_PROTECT;
    var claveS = 'S:' + String(r.clavePago || '').replace(/^R:/, '');
    var ajS = ajustes && ajustes[claveS];
    var obsS = 'Está en Consolidados pero no en Protect (ni por cédula ni por nombre).';
    if (ajS) {
      if (ajS.decision === 'Revisado') { r.estadoFila += ' · revisado'; obsS += ' Marcado como revisado.'; }
      if (ajS.nota) { r.estadoFila += ' · Nota: ' + String(ajS.nota).slice(0, 150); obsS += ' Nota: ' + ajS.nota; }
    }
    salida.push({
      claveAjuste: claveS, ajuste: ajS ? { decision: ajS.decision, nota: ajS.nota || '', fecha: ajS.fecha || '' } : null, revisado: !!(ajS && ajS.decision === 'Revisado'),
      estado: CONC_ESTADO.SIN_PROTECT, cedula: r.cedula, clienteCons: r.cliente, clienteProtect: '', placa: '', contrato: '',
      pagado: null, c: r.c, d: r.d, concordo: '', valor: '', dif: null, difC: null, difD: null, cruce: 'Sin cruce',
      filaCons: r.fila, filaProtect: '', obs: obsS, extra: null,
      nCons: 1, varios: false, asignacion: '', porOrden: false
    });
  });

  // Para las personas con varios contratos: lista de sus contratos y de sus pagos (para reasignar a mano desde el HTML)
  var porPersona = {}, duenoContrato = {};
  salida.forEach(function (f) {
    if (f.estado === CONC_ESTADO.SIN_PROTECT || !f.claveAjuste) return;
    var kp = CONC_normCedula(f.cedula);
    if (!kp) return;
    (porPersona[kp] = porPersona[kp] || { contratos: [], pagos: [], filas: [] }).contratos.push(f);
    var kc = CONC_normClave(f.contrato);
    if (kc) duenoContrato[kc] = kp;
  });
  var yaPago = {};
  cons.forEach(function (r) {
    var kp = r.kCed;
    if (r.contratoAsig && duenoContrato[CONC_normClave(r.contratoAsig)]) kp = duenoContrato[CONC_normClave(r.contratoAsig)];
    if (!kp || !porPersona[kp] || yaPago[r.clavePago]) return;
    yaPago[r.clavePago] = true;
    porPersona[kp].pagos.push({ clavePago: r.clavePago, fila: r.fila, c: r.c, d: r.d, contratoActual: r.ignorada ? 'NINGUNO' : (r.contratoAsig || ''), manual: !!(r.manual || r.ignorada) });
  });
  Object.keys(porPersona).forEach(function (kp) {
    var g = porPersona[kp];
    if (g.contratos.length < 2) return;
    var lista = g.contratos.map(function (f) { return { contrato: CONC_texto(f.contrato), placa: f.placa || '', pagado: f.pagado }; });
    g.contratos.forEach(function (f) { f.contratosGrupo = lista; f.pagosGrupo = g.pagos; });
  });

  // Orden del historial: como están en Protect; lo que no está en Protect va al final
  salida.forEach(function (x, i) { x._i = i; });
  salida.sort(function (a, b) {
    var fa = a.filaProtect === '' ? Infinity : a.filaProtect;
    var fb = b.filaProtect === '' ? Infinity : b.filaProtect;
    return fa === fb ? a._i - b._i : (fa < fb ? -1 : 1);
  });
  salida.forEach(function (x) { delete x._i; });

  cons.forEach(function (r) {
    if (r.contratoInvalido && r.estadoFila) r.estadoFila += ' · el contrato escrito no existe en Protect (revisar)';
  });

  var resumen = {};
  salida.forEach(function (s) { resumen[s.estado] = (resumen[s.estado] || 0) + 1; });
  return { filas: salida, resumen: resumen };
}

// ----- Búsqueda por nombre (cuando la cédula está mal escrita) -----
function CONC_tokensNombre(v) {
  if (CONC_vacio(v)) return [];
  var s = String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ');
  var stop = { DE: 1, DEL: 1, LA: 1, LAS: 1, LOS: 1, Y: 1 };
  var visto = {}, out = [];
  s.split(/\s+/).forEach(function (t) { if (t.length >= 2 && !stop[t] && !visto[t]) { visto[t] = 1; out.push(t); } });
  return out;
}

// Filas libres de Consolidado cuyo nombre coincide (aunque falten o sobren nombres o estén en otro orden).
// Si hay dos personas distintas con nombre parecido (cédulas distintas) no adivina.
function CONC_buscarPorNombre(tok, indice) {
  var ordenados = tok.slice().sort(function (a, b) { return (indice[a] ? indice[a].length : 0) - (indice[b] ? indice[b].length : 0); });
  var cand = [], visto = {};
  ordenados.slice(0, 2).forEach(function (t) {
    (indice[t] || []).forEach(function (r) { if (!visto[r.fila] && !r.usada) { visto[r.fila] = 1; cand.push(r); } });
  });
  var res = [], exacto = true, cedulas = {};
  cand.forEach(function (r) {
    var set = {}, inter = 0;
    r.tokNom.forEach(function (t) { set[t] = 1; });
    tok.forEach(function (t) { if (set[t]) inter++; });
    var mn = Math.min(tok.length, r.tokNom.length), mx = Math.max(tok.length, r.tokNom.length);
    if (inter >= 2 && inter / mn >= 0.75 && inter / mx >= 0.5) {
      res.push(r);
      if (!(tok.length === r.tokNom.length && inter === tok.length)) exacto = false;
      if (r.kCed) cedulas[r.kCed] = true;
    }
  });
  if (!res.length || Object.keys(cedulas).length > 1) return null;
  return { filas: res, exacto: exacto };
}

// ----- Asignación manual de pagos a contratos (hoja "Asignaciones_Pagos") -----
var CONC_ASIG_ENCABEZADOS = ['ClavePago', 'Contrato asignado', 'Cédula', 'Cliente', 'Valor C', 'Valor D', 'Fecha', 'Pagó otra persona'];

// Identidad de un pago aunque cambie de fila: cédula + C + D (+ n° de repetición si hay filas idénticas)
function CONC_clavePago(r, veces) {
  var base = 'R:' + CONC_normCedula(r.cedula) + '|' + (r.c === null || r.c === undefined ? '' : r.c) + '|' + (r.d === null || r.d === undefined ? '' : r.d);
  veces[base] = (veces[base] || 0) + 1;
  return base + '|#' + veces[base];
}

function CONC_leerAsignaciones(ss) {
  var hoja = ss.getSheetByName(CONC_HOJA_ASIGNACIONES);
  if (!hoja || hoja.getLastRow() < 1) return {};
  if (hoja.getRange(1, 1).getValue() !== CONC_ASIG_ENCABEZADOS[0]) {
    throw new Error('Ya existe una hoja "' + CONC_HOJA_ASIGNACIONES + '" con otro contenido. No se usa; renómbrala o cambia CONC_HOJA_ASIGNACIONES.');
  }
  if (hoja.getLastRow() < 2) return {};
  var datos = hoja.getRange(2, 1, hoja.getLastRow() - 1, CONC_ASIG_ENCABEZADOS.length).getValues(), out = {};
  datos.forEach(function (r) { if (!CONC_vacio(r[0]) && !CONC_vacio(r[1])) out[String(r[0])] = { contrato: String(r[1]), otra: String(r[7] || '') === 'Sí' }; });
  return out;
}

// d: { clavePago, contrato ('NINGUNO' = no es un pago, 'AUTO' = volver a la asignación automática), cedula, cliente, c, d }
function CONC_guardarAsignacion(ss, d) {
  var clave = String(d.clavePago || '');
  if (clave.indexOf('R:') !== 0) throw new Error('Falta la clave del pago.');
  var contrato = String(d.contrato === undefined || d.contrato === null ? '' : d.contrato).trim();
  if (!contrato) throw new Error('Falta el contrato.');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Hay otra operación en curso. Intenta de nuevo en un momento.');
  try {
    var hoja = ss.getSheetByName(CONC_HOJA_ASIGNACIONES);
    if (!hoja) hoja = ss.insertSheet(CONC_HOJA_ASIGNACIONES);
    if (hoja.getLastRow() < 1) {
      hoja.getRange(1, 1, 1, CONC_ASIG_ENCABEZADOS.length).setValues([CONC_ASIG_ENCABEZADOS])
        .setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
      hoja.setFrozenRows(1);
    } else if (hoja.getRange(1, 1).getValue() !== CONC_ASIG_ENCABEZADOS[0]) {
      throw new Error('Ya existe una hoja "' + CONC_HOJA_ASIGNACIONES + '" con otro contenido. No se sobrescribe.');
    }
    var ultima = hoja.getLastRow(), fila = -1;
    if (ultima >= 2) {
      var claves = hoja.getRange(2, 1, ultima - 1, 1).getValues();
      for (var i = 0; i < claves.length; i++) if (String(claves[i][0]) === clave) { fila = i + 2; break; }
    }
    if (contrato === 'AUTO') {
      if (fila > 0) hoja.deleteRow(fila);
      return { ok: true, accion: 'automatico' };
    }
    if (fila < 0) fila = ultima + 1;
    hoja.getRange(fila, 1, 1, 6).setNumberFormat('@');
    hoja.getRange(fila, 1, 1, CONC_ASIG_ENCABEZADOS.length).setValues([[clave, contrato, String(d.cedula || ''), String(d.cliente || ''),
      d.c === undefined || d.c === null ? '' : d.c, d.d === undefined || d.d === null ? '' : d.d, new Date(), d.otra ? 'Sí' : '']]);
    hoja.getRange(fila, 7).setNumberFormat('dd/mm/yyyy hh:mm');
    if (CONC_vacio(hoja.getRange(1, 8).getValue())) hoja.getRange(1, 8).setValue(CONC_ASIG_ENCABEZADOS[7]).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    return { ok: true, accion: 'guardado' };
  } finally {
    lock.releaseLock();
  }
}

// Guarda varias asignaciones de una vez. lista: [{ clavePago, contrato, cedula, cliente, c, d }, ...]
function CONC_guardarAsignaciones(ss, lista) {
  if (!lista || !lista.length) return { ok: true, guardados: 0 };
  if (lista.length > 40) throw new Error('Demasiadas asignaciones a la vez (máximo 40).');
  var n = 0;
  lista.forEach(function (d) { CONC_guardarAsignacion(ss, d); n++; });
  return { ok: true, guardados: n };
}

// ----- Ajustes manuales (se guardan en la hoja "Ajustes_Manuales") -----
function CONC_claveAjuste(p) {
  return 'P:' + (CONC_normClave(p.contrato) || ('F' + p.fila)) + '|' + CONC_normCedula(p.cedula);
}

// Regla automática DESACTIVADA: "Pagó directo a Protect" se marca solo a mano desde el HTML (botón «Dinero entró directo a Protect»).
// Para volver a activarla por asesor (columna B de Protect), cambia null por una expresión, por ejemplo /KELL[IY]/
var CONC_ASESORES_DIRECTO = null;
function CONC_esAsesorDirecto(asesor) {
  if (!CONC_ASESORES_DIRECTO) return false;
  var t = String(asesor === undefined || asesor === null ? '' : asesor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  return CONC_ASESORES_DIRECTO.test(t);
}

function CONC_aplicarAjusteManual(f, p, ajustes, filasAsignadas) {
  f.claveAjuste = CONC_claveAjuste(p);
  if (p.extra && CONC_esAsesorDirecto(p.extra.asesor) && f.estado !== CONC_ESTADO.NO_APLICA) {
    f.estado = CONC_ESTADO.DIRECTO; f.valor = ''; f.dif = null; f.difC = null; f.difD = null; f.concordo = '';
    f.asignacion = ''; f.porOrden = false; f.directoAuto = true;
    f.obs = 'Asesor "' + p.extra.asesor + '" (columna B de Protect): sus clientes pagan directo a Protect, no aparecen en Consolidado.' + (f.obs ? ' ' + f.obs : '');
  }
  var aj = ajustes && ajustes[f.claveAjuste];
  if (!aj) return;
  // Un contrato anulado no se consolida: un ajuste manual viejo ("Falta", "Directo"…) no debe taparlo
  if (f.estado === CONC_ESTADO.NO_APLICA && aj.decision !== 'Nota') return;
  f.ajuste = { decision: aj.decision, nota: aj.nota || '', fecha: aj.fecha || '' };
  var nota = aj.nota ? ' Nota: ' + aj.nota : '';
  if (aj.decision === 'Nota') {
    f.obs = (f.obs ? f.obs + ' ' : '') + 'Nota: ' + (aj.nota || '(vacía)');
  } else if (aj.decision === 'Falta' && !(filasAsignadas || []).some(function (r) { return r.manual; })) {
    f.estado = CONC_ESTADO.FALTA; f.valor = ''; f.dif = null; f.difC = null; f.difD = null; f.concordo = '';
    f.asignacion = ''; f.porOrden = false;
    f.obs = 'Ajuste manual: marcado como "Falta por consolidar" (lo que aparece en Consolidado no es un pago).' + nota;
    (filasAsignadas || []).forEach(function (r) { r.estadoFila = 'No es un pago · ajuste manual'; });
  } else if (aj.decision === 'Falta') {
    // Marcaste "Falta" pero después asignaste a mano un pago a este contrato: la asignación manda
    f.obs = 'Antes lo marcaste como "Falta por consolidar", pero asignaste un pago a este contrato: la asignación manda.' + nota + (f.obs ? ' ' + f.obs : '');
  } else if (aj.decision === 'Revisado') {
    f.revisado = true;
    f.obs = 'Revisado por ti: confirmaste que el consolidado está bien.' + nota + (f.obs ? ' ' + f.obs : '');
  } else if (aj.decision === 'Directo') {
    f.estado = CONC_ESTADO.DIRECTO; f.valor = ''; f.dif = null; f.difC = null; f.difD = null; f.concordo = '';
    f.asignacion = ''; f.porOrden = false;
    f.obs = 'Ajuste manual: el dinero entró directo a Protect (no aparece en Consolidado).' + nota;
  } else if (aj.decision === 'Consolidado') {
    f.estado = CONC_ESTADO.CONCILIADO;
    if (!f.valor) f.valor = CONC_VALOR.SIN_DATO;
    f.porOrden = false;
    f.obs = 'Ajuste manual: marcado como "Consolidado".' + nota + (f.obs ? ' ' + f.obs : '');
  }
}

function CONC_leerAjustes(ss) {
  var hoja = ss.getSheetByName(CONC_HOJA_AJUSTES);
  if (!hoja || hoja.getLastRow() < 1) return {};
  if (hoja.getRange(1, 1).getValue() !== CONC_AJ_ENCABEZADOS[0]) {
    throw new Error('Ya existe una hoja "' + CONC_HOJA_AJUSTES + '" con otro contenido. No se usa; renómbrala o cambia CONC_HOJA_AJUSTES.');
  }
  if (hoja.getLastRow() < 2) return {};
  var datos = hoja.getRange(2, 1, hoja.getLastRow() - 1, CONC_AJ_ENCABEZADOS.length).getValues();
  var out = {};
  datos.forEach(function (r) {
    if (CONC_vacio(r[0]) || (r[1] !== 'Consolidado' && r[1] !== 'Falta' && r[1] !== 'Nota' && r[1] !== 'Directo' && r[1] !== 'Revisado')) return;
    out[String(r[0])] = { decision: r[1], nota: CONC_texto(r[5]), fecha: CONC_fechaHoraTxt(CONC_aFecha(r[6])) };
  });
  return out;
}

// d: { clave, decision: 'Consolidado' | 'Falta' | 'Nota' (solo nota, no cambia el estado) | 'Quitar', cedula, cliente, contrato, nota }
function CONC_guardarAjuste(ss, d) {
  var decision = String(d.decision || '');
  if (['Consolidado', 'Falta', 'Directo', 'Revisado', 'Nota', 'Quitar'].indexOf(decision) < 0) throw new Error('Decisión no válida.');
  var clave = String(d.clave || '');
  if (!clave || (clave.indexOf('P:') !== 0 && clave.indexOf('S:') !== 0)) throw new Error('Falta la clave del contrato.');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Hay otra operación en curso. Intenta de nuevo en un momento.');
  try {
    var hoja = ss.getSheetByName(CONC_HOJA_AJUSTES);
    if (!hoja) hoja = ss.insertSheet(CONC_HOJA_AJUSTES);
    if (hoja.getLastRow() < 1) {
      hoja.getRange(1, 1, 1, CONC_AJ_ENCABEZADOS.length).setValues([CONC_AJ_ENCABEZADOS])
        .setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
      hoja.setFrozenRows(1);
    } else if (hoja.getRange(1, 1).getValue() !== CONC_AJ_ENCABEZADOS[0]) {
      throw new Error('Ya existe una hoja "' + CONC_HOJA_AJUSTES + '" con otro contenido. No se sobrescribe.');
    }
    var ultima = hoja.getLastRow(), fila = -1;
    if (ultima >= 2) {
      var claves = hoja.getRange(2, 1, ultima - 1, 1).getValues();
      for (var i = 0; i < claves.length; i++) if (String(claves[i][0]) === clave) { fila = i + 2; break; }
    }
    if (decision === 'Quitar') {
      if (fila > 0) hoja.deleteRow(fila);
      return { ok: true, accion: 'quitado' };
    }
    var registro = [[clave, decision, String(d.cedula || ''), String(d.cliente || ''), String(d.contrato || ''),
      String(d.nota || '').slice(0, 300), new Date()]];
    if (fila < 0) fila = ultima + 1;
    hoja.getRange(fila, 1, 1, 5).setNumberFormat('@');
    hoja.getRange(fila, 1, 1, CONC_AJ_ENCABEZADOS.length).setValues(registro);
    hoja.getRange(fila, 7).setNumberFormat('dd/mm/yyyy hh:mm');
    return { ok: true, accion: 'guardado' };
  } finally {
    lock.releaseLock();
  }
}

// Solo cuenta si la celda de Protect (columna AR) dice EXACTAMENTE Anulado (cualquier otro texto, incluido Cancelado, no cuenta)
function CONC_esAnulado(v) {
  var t = String(v === undefined || v === null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
  return t === 'ANULADO' || t === 'ANULADA';   // "Cancelado" es otra cosa: no se toma en cuenta
}

// Contratos a los que apunta una asignación manual: uno, varios ("130, 141" / "130 + 141") o 'TODOS' (todos los de la cédula)
function CONC_destinosManual(txt, kCed, porContrato, protect) {
  var t = String(txt === undefined || txt === null ? '' : txt).trim(), dests = [];
  if (/^todos$/i.test(t)) {
    protect.forEach(function (p) { if (CONC_normCedula(p.cedula) === kCed) dests.push(p); });
    return dests;
  }
  t.split(/[,;+]|\s+y\s+/i).forEach(function (x) {
    var k = CONC_normClave(x); if (!k) return;
    var cands = porContrato[k] || [];
    var d = cands.filter(function (c) { return CONC_normCedula(c.cedula) === kCed; })[0] || cands[0];
    if (d && dests.indexOf(d) < 0) dests.push(d);
  });
  return dests;
}

// Reparte las filas de Consolidados entre los contratos de una misma persona (un pago = un contrato).
// Devuelve, por contrato (mismo orden), { filas: [...], metodo: 'unico' | 'valor' | 'orden' | '' }.
function CONC_asignar(contratos, filas, tol) {
  filas.forEach(function (r) { r.c = CONC_sinCero(r.c); r.d = CONC_sinCero(r.d); });
  var res = contratos.map(function () { return { filas: [], metodo: '' }; });
  if (contratos.length === 1) { res[0].filas = filas.slice(); res[0].metodo = 'unico'; return res; }

  var usada = filas.map(function () { return false; });
  // 1) Por valor exacto
  contratos.forEach(function (p, i) {
    if (p.pagado === null) return;
    for (var j = 0; j < filas.length; j++) {
      if (usada[j]) continue;
      if (CONC_iguales(filas[j].c, p.pagado, tol) || CONC_iguales(filas[j].d, p.pagado, tol)) {
        res[i].filas.push(filas[j]); res[i].metodo = 'valor'; usada[j] = true; return;
      }
    }
  });
  // 2) Las filas que sobran, por orden, a los contratos que quedaron sin pago
  var libres = [], j2;
  for (j2 = 0; j2 < filas.length; j2++) if (!usada[j2]) libres.push(j2);
  var k = 0;
  contratos.forEach(function (p, i) {
    if (res[i].filas.length || k >= libres.length) return;
    res[i].filas.push(filas[libres[k]]); res[i].metodo = 'orden'; usada[libres[k]] = true; k++;
  });
  // Filas que todavía sobran (más pagos que contratos): van al contrato con el valor más cercano
  libres.forEach(function (j) {
    if (usada[j]) return;
    var mejor = 0, dmin = Infinity;
    contratos.forEach(function (p, i) {
      if (p.pagado === null) return;
      var dd = Math.min(filas[j].c === null ? Infinity : Math.abs(filas[j].c - p.pagado), filas[j].d === null ? Infinity : Math.abs(filas[j].d - p.pagado));
      if (dd < dmin) { dmin = dd; mejor = i; }
    });
    res[mejor].filas.push(filas[j]); if (!res[mejor].metodo) res[mejor].metodo = 'orden'; usada[j] = true;
  });
  return res;
}

// Texto del estado para la fila de Consolidados, según el contrato al que se asignó
function CONC_textoFila(f) {
  var t0 = CONC_textoFilaBase(f);
  if (f.otraPersona && /^(Consolidado|Pagó de menos)/.test(t0)) {
    if (/^Consolidado/.test(t0)) return t0.replace(/^Consolidado/, 'Consolidado a nombre de otra persona');
    return t0 + ' · a nombre de otra persona';
  }
  return t0;
}

function CONC_textoFilaBase(f) {
  if (f.revisado && (f.estado === CONC_ESTADO.CONCILIADO || f.estado === CONC_ESTADO.POR_NOMBRE)) {
    return 'Consolidado · revisado ✔' + (f.ajuste && f.ajuste.nota ? ' · Nota: ' + String(f.ajuste.nota).slice(0, 150) : '');
  }
  if (f.estado === CONC_ESTADO.POR_NOMBRE) return CONC_ESTADO.POR_NOMBRE;
  if (f.estado === CONC_ESTADO.DIRECTO) return CONC_ESTADO.DIRECTO;
  if (f.valor === CONC_VALOR.ATIPICO) return CONC_ESTADO.CONCILIADO + ' · Protect!P atípico (revisar)';
  var t = CONC_ESTADO.CONCILIADO; // pagar de más no importa: solo "Consolidado"
  if (f.valor === CONC_VALOR.MAS_REVISAR) t += ' · pagó de más $' + String(Math.round(f.dif || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' (revisar Protect!P)';
  if (f.valor === CONC_VALOR.MENOS) {
    var falta = Math.abs(Math.round(f.dif || 0));
    t = CONC_VALOR.MENOS + ' · faltan $' + String(falta).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  if (f.porOrden) t += ' · por orden (revisar)';
  if (f.anuladoConPago) t += ' · contrato anulado (revisar)';
  if (f.ajuste && f.ajuste.nota) t += ' · Nota: ' + String(f.ajuste.nota).slice(0, 150);
  if (f.ajuste && f.ajuste.decision === 'Consolidado') t += ' · ajuste manual';
  return t;
}

function CONC_colorFila(t) {
  t = String(t).split(' · Nota:')[0];
  if (/^Consolidado a nombre de otra persona/.test(t) && !/revisar/.test(t)) return '#e4dcf5';   // la nota escrita por ti no cambia el color
  if (/^No es un pago/.test(t)) return '#e6e6e6';
  if (/^Pagó directo/.test(t)) return '#cfe2f3';
  if (/^Contrato anulado/.test(t)) return '#e6e6e6';
  if (/^Pagó de menos/.test(t)) return '#ea4335';
  if (/revisar|nombre/i.test(t)) return '#fce5cd';
  if (/^Sin registro/.test(t)) return '#e6e6e6';
  if (/más/.test(t)) return '#cfe2f3';
  return '#d9ead3';
}

function CONC_esEstadoPropio(v) {
  return /^(Consolidado|Pagó de menos|Pagó directo|Contrato anulado|Sin registro en Protect|No es un pago)/.test(String(v));
}

// Escribe SOLO las columnas F (estado) y G (# contrato de Protect) de Consolidado. No sobrescribe datos ajenos.
function CONC_escribirEstadoEnConsolidados(hoja, filasCons) {
  if (!CONC_ESCRIBIR_ESTADO_CONS || !filasCons.length) return { escrito: false };
  var ini = CONC_CONS_FILA_INICIO, n = hoja.getLastRow() - ini + 1;
  var colF = CONC_COL_ESTADO_CONS, colG = CONC_COL_CONTRATO_CONS, escribirG = CONC_ESCRIBIR_CONTRATO_CONS;

  // ---- Guardas (antes de escribir nada) ----
  var actualF = hoja.getRange(ini, colF, n, 1).getValues();
  for (var i = 0; i < actualF.length; i++) {
    var v = actualF[i][0];
    if (!CONC_vacio(v) && !CONC_esEstadoPropio(v)) {
      throw new Error('La columna F de "' + hoja.getName() + '" ya tiene datos que no son de esta automatización (fila ' + (ini + i) +
        ': "' + v + '"). No se sobrescribe. Muévelos o cambia CONC_COL_ESTADO_CONS.');
    }
  }
  var tituloF = hoja.getRange(ini - 1, colF).getValue();
  if (!CONC_vacio(tituloF) && tituloF !== CONC_TITULO_ESTADO_CONS) {
    throw new Error('El título de la columna F de "' + hoja.getName() + '" (fila ' + (ini - 1) + ') es "' + tituloF + '". No se sobrescribe.');
  }
  if (escribirG) {
    var tituloG = hoja.getRange(ini - 1, colG).getValue();
    if (!CONC_vacio(tituloG) && tituloG !== CONC_TITULO_CONTRATO_CONS) {
      throw new Error('El título de la columna G de "' + hoja.getName() + '" (fila ' + (ini - 1) + ') es "' + tituloG + '". No se sobrescribe.');
    }
    if (CONC_vacio(tituloG)) {
      var actualG = hoja.getRange(ini, colG, n, 1).getValues();
      for (var k = 0; k < actualG.length; k++) {
        if (!CONC_vacio(actualG[k][0])) {
          throw new Error('La columna G de "' + hoja.getName() + '" ya tiene datos (fila ' + (ini + k) + ': "' + actualG[k][0] +
            '"). No se sobrescribe. Vacíala o cambia CONC_COL_CONTRATO_CONS.');
        }
      }
    }
  }

  // Columna H (valor Dugo) e I (contrato manual). Antes la columna H era la del contrato manual: si ya tenía contratos escritos, se pasan a I.
  var colV = CONC_COL_VALOR_DUGO_CONS, colM = CONC_COL_CONTRATO_MANUAL, escribirV = CONC_ESCRIBIR_VALOR_DUGO_CONS;
  var moverAManual = null;
  if (escribirV) {
    var tituloV = hoja.getRange(ini - 1, colV).getValue();
    var datosV = hoja.getRange(ini, colV, n, 1).getValues();
    var hayV = datosV.some(function (x) { return !CONC_vacio(x[0]); });
    if (tituloV === CONC_TITULO_CONTRATO_MANUAL) {
      if (hayV) {
        var tituloM = hoja.getRange(ini - 1, colM).getValue();
        var datosM = hoja.getRange(ini, colM, n, 1).getValues();
        if ((!CONC_vacio(tituloM) && tituloM !== CONC_TITULO_CONTRATO_MANUAL) || datosM.some(function (x) { return !CONC_vacio(x[0]); })) {
          throw new Error('La columna H de "' + hoja.getName() + '" tiene contratos escritos a mano y la columna I no está libre para pasarlos. Vacía la columna I o mueve esos contratos.');
        }
        moverAManual = datosV;
      }
    } else if (tituloV !== CONC_TITULO_VALOR_DUGO_CONS) {
      if (!CONC_vacio(tituloV)) throw new Error('El título de la columna H de "' + hoja.getName() + '" (fila ' + (ini - 1) + ') es "' + tituloV + '". No se sobrescribe.');
      if (hayV) throw new Error('La columna H de "' + hoja.getName() + '" ya tiene datos. No se sobrescribe. Vacíala o cambia CONC_COL_VALOR_DUGO_CONS.');
    }
  }

  // ---- Escritura ----
  var estadoPorFila = {}, contratoPorFila = {};
  filasCons.forEach(function (r) { estadoPorFila[r.fila] = r.estadoFila || ''; contratoPorFila[r.fila] = r.contratoAsig || ''; });
  var textos = [], colores = [], fuentes = [], contratos = [], valoresDugo = [], valorPorFila = {};
  filasCons.forEach(function (r) { valorPorFila[r.fila] = r.valorDugo; });
  for (var m = 0; m < n; m++) {
    var t = estadoPorFila[ini + m] || '';
    textos.push([t]);
    colores.push([t ? CONC_colorFila(t) : null]);
    fuentes.push([/^Pagó de menos/.test(t) ? '#ffffff' : '#000000']);
    contratos.push([contratoPorFila[ini + m] || '']);
    var vd = valorPorFila[ini + m];
    valoresDugo.push([vd === null || vd === undefined || vd === '' ? '' : vd]);
  }
  hoja.getRange(ini - 1, colF).setValue(CONC_TITULO_ESTADO_CONS).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
  hoja.getRange(ini, colF, n, 1).setValues(textos).setBackgrounds(colores).setFontColors(fuentes).setFontWeight('bold');
  if (escribirG) {
    hoja.getRange(ini - 1, colG).setValue(CONC_TITULO_CONTRATO_CONS).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    var rg = hoja.getRange(ini, colG, n, 1);
    rg.setNumberFormat('@'); // texto, para que "1342-R" o "0061" no cambien
    rg.setValues(contratos).setFontWeight('bold').setHorizontalAlignment('center');
  }
  if (moverAManual) {
    hoja.getRange(ini, colM, n, 1).setNumberFormat('@').setValues(moverAManual);
    hoja.getRange(ini - 1, colM).setValue(CONC_TITULO_CONTRATO_MANUAL).setFontWeight('bold').setBackground('#d6a417').setFontColor('#13223f');
    hoja.getRange(ini, colV, n, 1).clearContent();
  }
  if (escribirV) {
    hoja.getRange(ini - 1, colV).setValue(CONC_TITULO_VALOR_DUGO_CONS).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    var rv = hoja.getRange(ini, colV, n, 1);
    rv.setNumberFormat('$#,##0').setValues(valoresDugo).setFontWeight('bold').setFontColor('#13223f').setBackground(null).setHorizontalAlignment('right');
    try { hoja.showColumns(colV); hoja.setColumnWidth(colV, 190); } catch (e) {}
  }
  // Título de la columna donde tú escribes el contrato (solo si está vacío; las celdas de abajo nunca se tocan)
  var colH = CONC_COL_CONTRATO_MANUAL;
  if (colH && CONC_vacio(hoja.getRange(ini - 1, colH).getValue())) {
    hoja.getRange(ini - 1, colH).setValue(CONC_TITULO_CONTRATO_MANUAL).setFontWeight('bold').setBackground('#d6a417').setFontColor('#13223f');
  }
  var nValores = valoresDugo.filter(function (x) { return x[0] !== ''; }).length;
  var muestraH = '';
  if (escribirV) {
    try {
      SpreadsheetApp.flush();
      var primero = valoresDugo.findIndex ? valoresDugo.findIndex(function (x) { return x[0] !== ''; }) : -1;
      if (primero >= 0) muestraH = 'fila ' + (ini + primero) + ' = ' + hoja.getRange(ini + primero, colV).getDisplayValue() + ' (hoja "' + hoja.getName() + '")';
    } catch (e) { muestraH = 'no se pudo leer: ' + e.message; }
  }
  return { escrito: true, columna: colF, filas: Object.keys(estadoPorFila).length, contrato: escribirG, columnaManual: colH, valorDugo: escribirV, valoresDugo: nValores, muestraH: muestraH };
}

// Escribe SOLO la columna C (estado) de la hoja Protect, al frente de cada contrato. No toca ninguna otra columna ni fórmula.
function CONC_textoEstadoProtect(f) {
  if (f.estado === CONC_ESTADO.FALTA) return 'Falta por consolidar';
  if (f.estado === CONC_ESTADO.NO_APLICA) return 'No aplica · Anulado';
  if (f.estado === CONC_ESTADO.DIRECTO) return 'Pagó directo a Protect';
  var t = CONC_textoFila(f);
  if (f.ajuste && f.ajuste.nota) t = t.split(' · Nota:')[0];   // la nota no se repite aquí
  return t;
}

function CONC_colorEstadoProtect(t) {
  if (/^Falta/.test(t)) return '#f4cccc';
  if (/^No aplica/.test(t)) return '#e6e6e6';
  if (/^Pagó directo/.test(t)) return '#cfe2f3';
  return CONC_colorFila(t);
}

function CONC_escribirEstadoEnProtect(hoja, filasRes) {
  if (!CONC_ESCRIBIR_ESTADO_PROTECT) return { escrito: false };
  var col = CONC_COL_ESTADO_PROTECT, ini = CONC_filaInicioProtect(hoja), n = hoja.getLastRow() - ini + 1;
  if (n < 1) return { escrito: false };
  var titulo = hoja.getRange(ini - 1, col).getValue();
  var tituloNorm = CONC_normNombre(titulo), tituloPropio = (titulo === CONC_TITULO_ESTADO_PROTECT || tituloNorm === 'CONSOLIDADO');   // "Consolidado" es el título que ya tenías en Protect
  if (!CONC_vacio(titulo) && !tituloPropio) {
    throw new Error('El título de la columna C de "' + hoja.getName() + '" (fila ' + (ini - 1) + ') es "' + titulo + '". No se sobrescribe.');
  }
  var actual = hoja.getRange(ini, col, n, 1).getValues();
  // Un cero suelto (0, "0") o un espacio cuenta como celda vacía; cualquier otro dato que no sea de esta automatización se respeta
  var ajenas = [];
  for (var i = 0; i < actual.length; i++) {
    var v = actual[i][0];
    if (CONC_vacio(v) || String(v).trim() === '' || Number(v) === 0) continue;
    if (!CONC_vacio(titulo) && /^(Consolidado|Pagó de menos|Pagó directo|Falta por consolidar|No aplica|Sin registro)/.test(String(v))) continue;
    ajenas.push('fila ' + (ini + i) + ': "' + v + '"');
  }
  if (ajenas.length) {
    throw new Error('La columna C de "' + hoja.getName() + '" tiene ' + ajenas.length + ' celda(s) con datos que no son de esta automatización (' + ajenas.slice(0, 6).join(' · ') + (ajenas.length > 6 ? ' …' : '') + '). No se sobrescribe. Bórralas o vacía esas celdas.');
  }
  var porFila = {};
  filasRes.forEach(function (f) { if (f.filaProtect !== '' && f.filaProtect !== undefined && f.filaProtect !== null) porFila[f.filaProtect] = CONC_textoEstadoProtect(f); });
  var textos = [], colores = [], fuentes = [], cuenta = 0;
  for (var m = 0; m < n; m++) {
    var t = porFila[ini + m] || '';
    if (t) cuenta++;
    textos.push([t]);
    colores.push([t ? CONC_colorEstadoProtect(t) : null]);
    fuentes.push([/^Pagó de menos/.test(t) ? '#ffffff' : '#000000']);
  }
  if (CONC_vacio(titulo)) hoja.getRange(ini - 1, col).setValue(CONC_TITULO_ESTADO_PROTECT).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');   // si ya tienes título ("Consolidado") se respeta
  hoja.getRange(ini, col, n, 1).setValues(textos).setBackgrounds(colores).setFontColors(fuentes).setFontWeight('bold');
  try { hoja.setColumnWidth(col, 260); } catch (e) {}
  return { escrito: true, columna: col, filas: cuenta };
}

// Diagnóstico del cruce: ayuda a ver por qué las cédulas de las dos hojas coinciden o no
function CONC_diagnostico(protect, cons, filas) {
  var kp = {}, kc = {}, vacP = 0, vacC = 0;
  protect.forEach(function (p) { var k = CONC_normCedula(p.cedula); if (!k) vacP++; else kp[k] = true; });
  cons.forEach(function (r) { var k = CONC_normCedula(r.cedula); if (!k) vacC++; else kc[k] = true; });
  var coinc = 0, kcLista = Object.keys(kc);
  kcLista.forEach(function (k) { if (kp[k]) coinc++; });
  var muestraCons = [], muestraProt = [];
  filas.forEach(function (f) {
    if (f.estado === CONC_ESTADO.SIN_PROTECT && muestraCons.length < 12) {
      muestraCons.push({ fila: f.filaCons, original: String(f.cedula), normalizada: CONC_normCedula(f.cedula), cliente: f.clienteCons });
    }
    if (f.estado === CONC_ESTADO.FALTA && muestraProt.length < 12) {
      muestraProt.push({ fila: f.filaProtect, original: String(f.cedula), normalizada: CONC_normCedula(f.cedula), cliente: f.clienteProtect });
    }
  });
  return {
    protectFilas: protect.length, consFilas: cons.length,
    protectCedulas: Object.keys(kp).length, consCedulas: kcLista.length,
    protectSinCedula: vacP, consSinCedula: vacC, cedulasQueCoinciden: coinc,
    muestraConsSinCruce: muestraCons, muestraProtectSinCruce: muestraProt
  };
}

// Un Protect!P mucho mayor que el resto (unas 20 veces la mediana y más de $20 millones) es casi seguro un error
// de digitación o una fila de totales: no se compara contra el pago ni dispara la alarma de "pagó de menos".
function CONC_umbralAtipico(valores) {
  var v = valores.filter(function (x) { return x !== null && x > 0; }).sort(function (a, b) { return a - b; });
  if (v.length < 10) return Infinity;
  return Math.max(v[Math.floor(v.length / 2)] * 20, 20000000);
}

// ¿Pagó lo que era? Compara C y D de Consolidados contra Protect!P. No cambia el estado de consolidación.
function CONC_mejorValor(filas, pagado, tol) {
  filas.forEach(function (r) { r.c = CONC_sinCero(r.c); r.d = CONC_sinCero(r.d); });
  var vacio = function (r) { return r.c === null && r.d === null; };
  var conValor = filas.filter(function (r) { return !vacio(r); });
  var ultima = filas[filas.length - 1];
  if (pagado === null || !conValor.length) {
    var r0 = conValor.length ? conValor[conValor.length - 1] : ultima;
    return { r: r0, concordo: '', valor: CONC_VALOR.SIN_DATO, dif: null, difC: null, difD: null };
  }
  var mejor = null;
  conValor.forEach(function (r) {
    var difC = r.c === null ? null : r.c - pagado, difD = r.d === null ? null : r.d - pagado;
    var okC = difC !== null && Math.abs(difC) <= tol, okD = difD !== null && Math.abs(difD) <= tol;
    var usarC = difD === null || (difC !== null && Math.abs(difC) <= Math.abs(difD));
    var dif = (okC || okD) ? (okC ? difC : difD) : (usarC ? difC : difD);
    var cand = { r: r, difC: difC, difD: difD, dif: dif, ok: okC || okD, okC: okC, okD: okD, dist: Math.abs(dif) };
    if (!mejor || (cand.ok && !mejor.ok) || (cand.ok === mejor.ok && cand.dist < mejor.dist)) mejor = cand;
  });
  var valor = mejor.ok ? CONC_VALOR.COINCIDE : (mejor.dif > 0 ? CONC_VALOR.MAS : CONC_VALOR.MENOS);
  var concordo = mejor.ok ? (mejor.okC && mejor.okD ? 'C y D' : (mejor.okC ? 'C' : 'D')) : '';
  // Varios pagos del mismo contrato (cuotas): si ninguno alcanza por sí solo, se SUMAN los pagos de las filas
  // (en cada fila, C y D son el mismo pago visto dos veces: se toma el mayor, nunca se suman entre sí).
  if (!mejor.ok && conValor.length >= 2) {
    var total = 0;
    conValor.forEach(function (r) { total += Math.max(r.c === null ? 0 : r.c, r.d === null ? 0 : r.d); });
    var dif = total - pagado;
    return { r: mejor.r, concordo: '', valor: Math.abs(dif) <= tol ? CONC_VALOR.COINCIDE : (dif > 0 ? CONC_VALOR.MAS : CONC_VALOR.MENOS),
      dif: dif, difC: null, difD: null, suma: { n: conValor.length, total: total } };
  }
  return { r: mejor.r, concordo: concordo, valor: valor, dif: mejor.dif, difC: mejor.difC, difD: mejor.difD };
}

// ==================== HISTORIAL / SEGUIMIENTO ====================
var CONC_AJ_ENCABEZADOS = ['Clave', 'Decisión', 'Cédula', 'Cliente', 'Contrato', 'Nota', 'Fecha'];

var CONC_HIST_ENCABEZADOS = [
  'Clave', 'Cédula', 'Cliente', 'Contrato', 'Placa', 'Estado actual', 'Estado anterior',
  'Primera vez visto', 'Consolidado desde', 'Último cambio de estado', 'Última revisión', 'Corridas',
  'En última corrida', 'Desde línea base', 'Protect!P', 'C', 'D', 'Diferencia'
];

// Clave del seguimiento: un registro por contrato de Protect (así, si contabilidad manda después una fila
// con el valor correcto, es el MISMO contrato que pasa de pendiente a conciliado). Lo que no tiene contrato
// (filas solo de Consolidados o ambiguas) se sigue por cédula + valores.
function CONC_claveBase(f) {
  if (f.contrato) return 'P:' + f.contrato + '|' + CONC_normCedula(f.cedula);
  return 'X|' + CONC_normCedula(f.cedula) + '|' + (f.placa || '') + '|' + (f.c === null || f.c === undefined ? '' : f.c) + '|' + (f.d === null || f.d === undefined ? '' : f.d);
}

// De varias filas del mismo contrato, la que representa su estado: conciliada > menor diferencia > resto
function CONC_puntaje(f) {
  if (f.estado === CONC_ESTADO.CONCILIADO) return 0;
  return 1;
}

function CONC_aFecha(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? null : v;
  if (CONC_vacio(v)) return null;
  var d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function CONC_fechaHoraTxt(d) {
  if (!d) return '';
  var z = function (n) { return (n < 10 ? '0' : '') + n; };
  return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes());
}

function CONC_leerHistorial(ss) {
  var hoja = ss.getSheetByName(CONC_HOJA_HISTORIAL);
  if (!hoja || hoja.getLastRow() < 1) return [];
  if (hoja.getRange(1, 1).getValue() !== CONC_HIST_ENCABEZADOS[0]) {
    throw new Error('Ya existe una hoja "' + CONC_HOJA_HISTORIAL + '" con otro contenido. No se sobrescribe; renómbrala o cambia CONC_HOJA_HISTORIAL.');
  }
  if (hoja.getLastRow() < 2) return [];
  var datos = hoja.getRange(2, 1, hoja.getLastRow() - 1, CONC_HIST_ENCABEZADOS.length).getValues();
  return datos.filter(function (r) { return !CONC_vacio(r[0]); }).map(function (r) {
    return {
      clave: String(r[0]), cedula: r[1], cliente: r[2], contrato: r[3], placa: r[4],
      estado: r[5], estadoAnterior: r[6],
      primeraVez: CONC_aFecha(r[7]), fechaConc: CONC_aFecha(r[8]), fechaEstado: CONC_aFecha(r[9]), ultimaVista: CONC_aFecha(r[10]),
      corridas: Number(r[11]) || 1, enUltima: r[12], desdeBase: r[13] === 'Sí',
      pagado: CONC_aNumero(r[14]), c: CONC_aNumero(r[15]), d: CONC_aNumero(r[16]), dif: CONC_aNumero(r[17])
    };
  });
}

// Pura (sin hojas): cruza el resultado actual con el historial previo. Agrega f.hist a cada fila.
function CONC_aplicarHistorial(filas, previos, ahora) {
  var DIA = 86400000;
  var corte = new Date(ahora.getTime() - CONC_DIAS_RECIENTE * DIA);
  var primeraCorrida = previos.length === 0;
  var prevMap = {}, registros = [], grupos = {}, orden = [];
  previos.forEach(function (h) { prevMap[h.clave] = h; });
  var ultimaAnterior = null;
  previos.forEach(function (h) { if (h.ultimaVista && (!ultimaAnterior || h.ultimaVista > ultimaAnterior)) ultimaAnterior = h.ultimaVista; });

  var resumen = { diasReciente: CONC_DIAS_RECIENTE, primeraCorrida: primeraCorrida, ultimaCorridaAnterior: CONC_fechaHoraTxt(ultimaAnterior),
    nuevos: 0, concRecientes: 0, cambios: 0, noAparecen: 0, pendientes: 0 };

  filas.forEach(function (f) {
    var k = CONC_claveBase(f);
    if (!grupos[k]) { grupos[k] = []; orden.push(k); }
    grupos[k].push(f);
  });

  orden.forEach(function (clave) {
    var fs = grupos[clave];
    var rep = fs.reduce(function (m, f) { return CONC_puntaje(f) < CONC_puntaje(m) ? f : m; }, fs[0]);
    var h = prevMap[clave], r;
    if (!h) {
      r = { clave: clave, estadoAnterior: '', primeraVez: ahora, fechaEstado: ahora, corridas: 1, desdeBase: primeraCorrida,
        fechaConc: (rep.estado === CONC_ESTADO.CONCILIADO && !primeraCorrida) ? ahora : null };
    } else {
      r = h;
      if (h.estado !== rep.estado) { r.estadoAnterior = h.estado; r.fechaEstado = ahora; }
      r.fechaConc = rep.estado === CONC_ESTADO.CONCILIADO
        ? (h.fechaConc || (h.desdeBase && h.estado === CONC_ESTADO.CONCILIADO ? null : ahora))
        : null;
      r.corridas = (h.corridas || 1) + 1;
    }
    r.cedula = rep.cedula; r.cliente = rep.clienteProtect || rep.clienteCons; r.contrato = rep.contrato; r.placa = rep.placa;
    r.estado = rep.estado; r.ultimaVista = ahora; r.enUltima = 'Sí';
    r.pagado = rep.pagado; r.c = rep.c; r.d = rep.d; r.dif = rep.dif;
    registros.push(r);

    var conc = rep.estado === CONC_ESTADO.CONCILIADO;
    var nuevoReciente = !r.desdeBase && r.primeraVez >= corte;
    var concReciente = !!(r.fechaConc && r.fechaConc >= corte);
    var cambioReciente = !!(r.estadoAnterior && r.fechaEstado >= corte);
    if (nuevoReciente) resumen.nuevos++;
    if (concReciente) resumen.concRecientes++;
    if (cambioReciente) resumen.cambios++;
    if (!conc && rep.estado !== CONC_ESTADO.DIRECTO && rep.estado !== CONC_ESTADO.NO_APLICA) resumen.pendientes++;
    var hist = {
      clave: clave, estadoContrato: rep.estado,
      primeraVez: CONC_fechaHoraTxt(r.primeraVez), fechaConc: CONC_fechaHoraTxt(r.fechaConc), estadoAnterior: r.estadoAnterior || '',
      fechaEstado: CONC_fechaHoraTxt(r.fechaEstado), desdeBase: r.desdeBase, corridas: r.corridas,
      diasPendiente: conc ? null : Math.floor((ahora - r.primeraVez) / DIA),
      diasEnConciliar: (conc && r.fechaConc) ? Math.floor((r.fechaConc - r.primeraVez) / DIA) : null,
      antesDelSeguimiento: conc && !r.fechaConc,
      nuevoReciente: nuevoReciente, concReciente: concReciente, cambioReciente: cambioReciente
    };
    fs.forEach(function (f) { f.hist = hist; });
  });

  // Registros del historial que ya no aparecen en esta corrida: se conservan
  previos.forEach(function (h) {
    if (grupos[h.clave]) return;
    h.enUltima = 'No'; resumen.noAparecen++;
    registros.push(h);
  });
  return { registros: registros, resumen: resumen };
}

function CONC_escribirHistorial(ss, registros) {
  var hoja = ss.getSheetByName(CONC_HOJA_HISTORIAL);
  if (!hoja) hoja = ss.insertSheet(CONC_HOJA_HISTORIAL);
  CONC_quitarFiltro(hoja);
  hoja.clear();
  hoja.getRange(1, 1, 1, CONC_HIST_ENCABEZADOS.length).setValues([CONC_HIST_ENCABEZADOS])
    .setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff').setWrap(true);
  hoja.setFrozenRows(1);
  if (!registros.length) return;
  var filas = registros.map(function (r) {
    return [r.clave, r.cedula, r.cliente, r.contrato, r.placa, r.estado, r.estadoAnterior || '',
      r.primeraVez || '', r.fechaConc || '', r.fechaEstado || '', r.ultimaVista || '', r.corridas,
      r.enUltima, r.desdeBase ? 'Sí' : '', CONC_celda(r.pagado), CONC_celda(r.c), CONC_celda(r.d), CONC_celda(r.dif)];
  });
  var n = filas.length;
  hoja.getRange(2, 1, n, 5).setNumberFormat('@');
  hoja.getRange(2, 1, n, CONC_HIST_ENCABEZADOS.length).setValues(filas);
  hoja.getRange(2, 8, n, 4).setNumberFormat('dd/mm/yyyy hh:mm');
  hoja.getRange(2, 15, n, 4).setNumberFormat('#,##0;-#,##0;0');
  hoja.setColumnWidths(2, 17, 120);
  hoja.setColumnWidth(1, 160);
  hoja.getRange(1, 1, n + 1, CONC_HIST_ENCABEZADOS.length).createFilter();
}

// Pagos de Protect!P muy por encima de lo normal (típico: una fila de totales o un número mal escrito)
function CONC_atipicos(filas) {
  var vistos = {}, unicos = [];
  filas.forEach(function (f) { if (f.filaProtect === '' || vistos[f.filaProtect]) return; vistos[f.filaProtect] = true; unicos.push(f); });
  var umbral = CONC_umbralAtipico(unicos.map(function (f) { return f.pagado; }));
  var out = unicos.filter(function (f) { return f.pagado !== null && f.pagado > umbral; }).map(function (f) {
    return { filaProtect: f.filaProtect, cliente: f.clienteProtect || f.clienteCons, contrato: f.contrato, placa: f.placa, pagado: f.pagado };
  });
  out.sort(function (a, b) { return b.pagado - a.pagado; });
  return out.slice(0, 15);
}

// ==================== ESCRITURA (solo en la hoja "Conciliacion_Dugo") ====================
function CONC_escribirResultado(ss, res) {
  var hoja = ss.getSheetByName(CONC_HOJA_RESULTADO);
  if (!hoja) {
    hoja = ss.insertSheet(CONC_HOJA_RESULTADO);
  } else if (hoja.getLastRow() > 0 && hoja.getRange(1, 1).getValue() !== CONC_ENCABEZADOS[0]) {
    // Seguridad: no pisar una hoja con ese nombre que no fue creada por esta automatización
    throw new Error('Ya existe una hoja "' + CONC_HOJA_RESULTADO + '" con otro contenido. No se sobrescribe; renómbrala o cambia CONC_HOJA_RESULTADO.');
  }
  hoja.clear();
  CONC_quitarFiltro(hoja);

  var filas = res.filas.map(function (s) {
    return [s.estado, s.cedula, s.clienteCons, s.clienteProtect, s.placa, s.contrato,
      CONC_celda(s.pagado), CONC_celda(s.c), CONC_celda(s.d),
      s.valor || '', CONC_celda(s.dif), CONC_celda(s.difC), CONC_celda(s.difD),
      s.cruce, s.filaCons, s.filaProtect, s.obs];
  });

  hoja.getRange(1, 1, 1, CONC_ENCABEZADOS.length).setValues([CONC_ENCABEZADOS])
    .setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff').setWrap(true);
  hoja.setFrozenRows(1);

  if (filas.length) {
    var rango = hoja.getRange(2, 1, filas.length, CONC_ENCABEZADOS.length);
    // Cédula, placa y contrato como texto para no perder ceros ni formato
    hoja.getRange(2, 2, filas.length, 1).setNumberFormat('@');
    hoja.getRange(2, 5, filas.length, 2).setNumberFormat('@');
    rango.setValues(filas);
    hoja.getRange(2, 7, filas.length, 3).setNumberFormat('#,##0');
    hoja.getRange(2, 11, filas.length, 3).setNumberFormat('#,##0;-#,##0;0');
    var colores = filas.map(function (f) { return [CONC_COLORES[f[0]] || '#ffffff']; });
    hoja.getRange(2, 1, filas.length, 1).setBackgrounds(colores);
    // Alarma: "Pagó de menos" en rojo fuerte (columna 10 = ¿Pagó lo que era?, 11 = diferencia)
    var coloresV = filas.map(function (f) { return [CONC_COLORES_VALOR[f[9]] || '#ffffff']; });
    hoja.getRange(2, 10, filas.length, 1).setBackgrounds(coloresV);
    var fuentes = filas.map(function (f) { return [f[9] === 'Pagó de menos' ? '#ffffff' : '#000000']; });
    hoja.getRange(2, 10, filas.length, 1).setFontColors(fuentes).setFontWeight('bold');
    hoja.getRange(1, 1, filas.length + 1, CONC_ENCABEZADOS.length).createFilter();
  }

  // Resumen a la derecha
  var colResumen = CONC_ENCABEZADOS.length + 2;
  var resumen = [['Resumen', 'Cantidad']];
  Object.keys(CONC_ESTADO).forEach(function (k) {
    resumen.push([CONC_ESTADO[k], res.resumen[CONC_ESTADO[k]] || 0]);
  });
  resumen.push(['Generado', new Date()]);
  hoja.getRange(1, colResumen, resumen.length, 2).setValues(resumen);
  hoja.getRange(1, colResumen, 1, 2).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
  hoja.getRange(resumen.length, colResumen + 1).setNumberFormat('dd/mm/yyyy hh:mm');

  hoja.setColumnWidths(1, CONC_ENCABEZADOS.length, 120);
  hoja.setColumnWidth(3, 220); hoja.setColumnWidth(4, 220);
  hoja.setColumnWidth(CONC_ENCABEZADOS.length, 420);
}

// Una celda en 0 (vacía o con fórmula que da 0) no es un pago
function CONC_sinCero(n) { return n === 0 ? null : n; }

// Quita el filtro existente de una hoja propia (Google no deja crear un segundo filtro)
function CONC_quitarFiltro(hoja) {
  var f = hoja.getFilter();
  if (f) f.remove();
}

function CONC_texto(v) { return CONC_vacio(v) ? '' : String(v).trim(); }

// Fechas a texto dd/MM/yyyy (las fechas de Sheets no viajan bien a la pantalla)
function CONC_fechaTxt(v) {
  if (CONC_vacio(v)) return '';
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) {
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    return z(v.getDate()) + '/' + z(v.getMonth() + 1) + '/' + v.getFullYear();
  }
  return String(v).trim();
}

function CONC_celda(v) { return v === null || v === undefined ? '' : v; }

// ==================== UTILIDADES ====================
function CONC_vacio(v) { return v === '' || v === null || v === undefined; }

function CONC_iguales(a, b, tol) {
  return a !== null && b !== null && Math.abs(a - b) <= tol;
}

// Convierte números y textos tipo "$ 1.234.567", "1,234,567", "1234567,50" a número. Vacío/no numérico => null
function CONC_aNumero(v) {
  if (typeof v === 'number') return isNaN(v) ? null : v;
  if (CONC_vacio(v)) return null;
  var s = String(v).replace(/[^\d.,\-]/g, '');
  if (!s || s === '-' || !/\d/.test(s)) return null;
  var neg = s.charAt(0) === '-';
  s = s.replace(/-/g, '');
  var punto = s.lastIndexOf('.');
  var coma = s.lastIndexOf(',');
  if (punto !== -1 && coma !== -1) {
    // El último separador es el decimal
    if (coma > punto) { s = s.replace(/\./g, '').replace(',', '.'); }
    else { s = s.replace(/,/g, ''); }
  } else if (punto !== -1 || coma !== -1) {
    var sep = punto !== -1 ? '.' : ',';
    var partes = s.split(sep);
    var miles = partes.length > 2 || partes[partes.length - 1].length === 3;
    s = miles ? partes.join('') : partes.join('.');
  }
  var n = parseFloat(s);
  if (isNaN(n)) return null;
  return neg ? -n : n;
}

// Un valor como 292.565 (tres decimales) en la columna P casi seguro es 292.565 pesos con el punto de miles mal leído: se toma como 292565
function CONC_corregirMiles(n) {
  if (n === null || n === undefined || isNaN(n)) return n;
  if (n > 0 && n < 10000 && Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6 && Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) return Math.round(n * 1000);
  return n;
}

function CONC_normCedula(v) {
  if (CONC_vacio(v)) return '';
  var s = String(v).replace(/\.0+$/, '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  s = s.replace(/^(CC|CE|TI|NIT|NI|PA|PP|PEP|DNI)(?=\d)/, ''); // "CC 1033256529" => "1033256529"
  return s.replace(/^0+(?=\d)/, '');
}

// Placas y números de contrato: sin espacios, guiones ni puntos, en mayúsculas ("1342-R" = "1342 r" = "1342R")
function CONC_normClave(v) {
  if (CONC_vacio(v)) return '';
  return String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function CONC_normNombre(v) {
  if (CONC_vacio(v)) return '';
  var s = String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ');
  var t = s.split(/\s+/).filter(function (x) { return x; });
  return t.sort().join(' ');
}

/**
 * PROTECT MOTOS — Pantalla web de la conciliación (Conciliacion_Dugo.html)
 *
 * IMPORTANTE: este archivo define doGet(), que ya existe en Codigo_cobros.gs.
 * Por eso debe ir en un proyecto de Apps Script APARTE (junto con
 * Conciliacion_Consolidados.gs y Conciliacion_Dugo.html), nunca en el de cobros.
 * Así no se toca el conector de cobros ni el de contratos.
 *
 * Este archivo va en el segundo archivo del proyecto (el "Sin título"). NO se pega en el archivo .html.
 * Despliegue: Implementar > Nueva implementación > Aplicación web
 *   - Ejecutar como: Yo
 *   - Quién tiene acceso: Solo yo  (recomendado: la pantalla ve datos de pagos)
 */

// Clave para usar la conciliación desde el HTML local (Conciliacion_Dugo_Local.html)
var CONC_TOKEN = 'PM-CONC-3e97c3a8bb5298ef9d192391';

function CONC_doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  if (params.action === 'conciliar') return CONC_respuestaJsonp(params);
  if (params.action === 'ajustar') return CONC_respuestaAjuste(params);
  if (params.action === 'asignar') return CONC_respuestaAsignar(params);
  if (params.action === 'asignarlote') return CONC_respuestaAsignarLote(params);
  // Sin acción: solo confirma que el conector está activo (el HTML se abre desde el escritorio, no desde aquí)
  return ContentService.createTextOutput('Conector de Conciliación Dugo activo · versión v12')
    .setMimeType(ContentService.MimeType.TEXT);
}

/**
 * Llamada desde la pantalla. Calcula, escribe la hoja "Conciliacion_Dugo" y devuelve los resultados.
 * @param {number|string} tolerancia pesos de diferencia aceptados (por defecto CONC_TOLERANCIA)
 */
function CONC_apiConciliar(tolerancia, rapido) {
  var tol = Number(tolerancia);
  if (tolerancia === '' || tolerancia === null || tolerancia === undefined || isNaN(tol) || tol < 0) {
    tol = CONC_TOLERANCIA;
  }

  var ss = SpreadsheetApp.openById(CONC_SHEET_ID);
  var out = CONC_procesar(ss, tol, !!rapido);

  return {
    tolerancia: tol,
    hoja: CONC_HOJA_RESULTADO,
    hojaHistorial: CONC_HOJA_HISTORIAL,
    resumen: out.res.resumen,
    filas: out.res.filas,
    hist: out.hist,
    atipicos: out.atipicos,
    columnas: out.columnas,
    consMeses: out.consMeses,
    colMesAnio: out.colMesAnio,
    estadoEnHoja: out.estadoEnHoja,
    estadosAR: out.estadosAR,
    estadoProtect: out.estadoProtect,
    capacidades: out.capacidades,
    version: 'v12',
    rapido: !!rapido,
    acciones: ['conciliar', 'ajustar', 'asignar', 'asignarlote'], // la pantalla usa esto para avisar si el código publicado está desactualizado
    diag: out.diag,
    generado: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm')
  };
}

/** Respuesta JSONP para el HTML local. Exige el token. */
function CONC_respuestaJsonp(params) {
  var salida;
  try {
    if (params.token !== CONC_TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      salida = { ok: true, data: CONC_apiConciliar(params.tolerancia, params.rapido === '1') };
    }
  } catch (err) {
    salida = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  var cb = params.callback;
  if (cb && /^[A-Za-z_$][\w$.]*$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(salida) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(salida)).setMimeType(ContentService.MimeType.JSON);
}

/** Ajuste manual (Consolidado / Falta / Quitar) desde el HTML local. Exige el token. */
function CONC_respuestaAjuste(params) {
  var salida;
  try {
    if (params.token !== CONC_TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      var r = CONC_apiAjustar(params.clave, params.decision, params.nota, params.cedula, params.cliente, params.contrato);
      salida = { ok: true, data: { guardado: r, datos: params.rapido === '1' ? CONC_apiConciliar(params.tolerancia, true) : null } };
    }
  } catch (err) {
    salida = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  var cb = params.callback;
  if (cb && /^[A-Za-z_$][\w$.]*$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(salida) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(salida)).setMimeType(ContentService.MimeType.JSON);
}

/** Guarda la decisión en la hoja "Ajustes_Manuales". decision: 'Consolidado' | 'Falta' | 'Nota' | 'Quitar'. */
function CONC_apiAjustar(clave, decision, nota, cedula, cliente, contrato) {
  var ss = SpreadsheetApp.openById(CONC_SHEET_ID);
  return CONC_guardarAjuste(ss, { clave: clave, decision: decision, nota: nota, cedula: cedula, cliente: cliente, contrato: contrato });
}

/** Asignación manual de un pago a un contrato (personas con varios contratos). Exige el token. */
function CONC_respuestaAsignar(params) {
  var salida;
  try {
    if (params.token !== CONC_TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      var ra = CONC_apiAsignar(params.clavePago, params.contrato, params.cedula, params.cliente, params.c, params.d);
      salida = { ok: true, data: { guardado: ra, datos: params.rapido === '1' ? CONC_apiConciliar(params.tolerancia, true) : null } };
    }
  } catch (err) {
    salida = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  var cb = params.callback;
  if (cb && /^[A-Za-z_$][\w$.]*$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(salida) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(salida)).setMimeType(ContentService.MimeType.JSON);
}

/** contrato: número de contrato, 'NINGUNO' (no es un pago) o 'AUTO' (volver a la asignación automática). */
function CONC_apiAsignar(clavePago, contrato, cedula, cliente, c, d) {
  var ss = SpreadsheetApp.openById(CONC_SHEET_ID);
  return CONC_guardarAsignacion(ss, { clavePago: clavePago, contrato: contrato, cedula: cedula, cliente: cliente, c: c, d: d });
}

/** Varias asignaciones de pagos a contratos en una sola llamada (tarjeta de persona con varios contratos). Exige el token. */
function CONC_respuestaAsignarLote(params) {
  var salida;
  try {
    if (params.token !== CONC_TOKEN) {
      salida = { ok: false, error: 'Token inválido.' };
    } else {
      var lista = JSON.parse(params.lote || '[]');
      var rl = CONC_guardarAsignaciones(SpreadsheetApp.openById(CONC_SHEET_ID), lista);
      salida = { ok: true, data: { guardado: rl, datos: params.rapido === '1' ? CONC_apiConciliar(params.tolerancia, true) : null } };
    }
  } catch (err) {
    salida = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  var cb = params.callback;
  if (cb && /^[A-Za-z_$][\w$.]*$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(salida) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(salida)).setMimeType(ContentService.MimeType.JSON);
}


// ========================================================================
// ENRUTADOR
// ========================================================================
var UNICO_RUTAS = {
  'PM-COBROS-2026': 'PM_Cobros',
  'PM-CRM-2026': 'PM_CRM',
  'PM-OMS-2026': 'PM_OMS',
  'PM-SOAT-2026': 'PM_SOAT',
  'PM-9K3ZQ-2026': 'PM_Contratos',
  'PM-CONC-3e97c3a8bb5298ef9d192391': 'CONC'
};

var UNICO_MODS = { PM_Cobros: PM_Cobros, PM_CRM: PM_CRM, PM_OMS: PM_OMS, PM_SOAT: PM_SOAT, PM_Contratos: PM_Contratos };

function UNICO_modulo(token) { return UNICO_RUTAS[String(token || '')] || ''; }

function UNICO_texto(t) { return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.TEXT); }

function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var m = UNICO_modulo(p.token);
  if (m === 'CONC') return CONC_doGet(e);
  if (m) return UNICO_MODS[m].doGet(e);
  if (p.token) {   // clave que ninguno de los conectores conoce: mismo aviso que daban ellos
    var salida = JSON.stringify({ ok: false, error: 'Token inválido.' });
    return ContentService.createTextOutput(p.callback ? p.callback + '(' + salida + ')' : salida)
      .setMimeType(p.callback ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
  }
  // Sin clave: solo confirma que está activo (los textos de abajo los reconocen las pantallas)
  return UNICO_texto('Conector Protect Motos activo ✔ · Conector único ' + UNICO_VERSION +
    ' · Conciliación Dugo activa · versión v12 · módulos: Cobros, CRM, Clientes OMS, SOAT, Contratos, Conciliación');
}

function doPost(e) {
  var body = {};
  try { body = (e && e.postData && e.postData.contents) ? JSON.parse(e.postData.contents) : {}; } catch (x) {}
  var m = UNICO_modulo(body.token);
  if (m && m !== 'CONC' && UNICO_MODS[m] && UNICO_MODS[m].doPost) return UNICO_MODS[m].doPost(e);
  return ContentService.createTextOutput(JSON.stringify({ ok: false, error: m ? 'Este conector no recibe esa petición.' : 'Token inválido.' }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---- Funciones para ejecutar a mano desde el editor ----
function AUTORIZAR_TODO() {   // ejecútela UNA vez: pide los permisos de Hojas de cálculo y Drive
  SpreadsheetApp.openById('1WMR0VhNg6apQa5BPg4bFoRbMqJNdQQ9f3UdlA2fKb04').getName();
  DriveApp.getRootFolder().getName();
  LockService.getScriptLock();
  return 'Permisos listos. Ya puede publicar la aplicación web.';
}
function PRUEBA_ESCRIBIR_BANCO() {   // ejecútela a mano: prueba escribir en la columna H de la hoja del banco y muestra el motivo exacto si falla
  var r = [];
  try {
    var ss = SpreadsheetApp.openById('1RX0Af2Q8dB99JxrvpxDf1Ru23rA0ktbsQA2RLlaNbSg'), hoja = ss.getSheets()[0];
    r.push('Archivo: ' + ss.getName() + ' · Pestaña: ' + hoja.getName() + ' · Filas: ' + hoja.getLastRow() + ' · Columnas: ' + hoja.getLastColumn());
    var pr = hoja.getProtections(SpreadsheetApp.ProtectionType.RANGE).concat(hoja.getProtections(SpreadsheetApp.ProtectionType.SHEET));
    r.push('Protecciones en la pestaña: ' + pr.length + (pr.length ? ' (si dice que no puede editar, ese es el motivo)' : ''));
    var c = hoja.getRange(1, 8), antes = String(c.getValue() || '');
    r.push('H1 antes: «' + antes + '»');
    if (antes === '') { c.setValue('Cruce banco'); }
    r.push('Escribir en H1: BIEN');
    var f = hoja.getRange(2, 8), a2 = String(f.getValue() || '');
    if (a2 === '') { f.setValue('prueba'); f.setValue(''); }
    r.push('Escribir y limpiar H2: BIEN');
  } catch (e) { r.push('FALLA: ' + e.message); }
  Logger.log(r.join('\n'));
  return r.join(' | ');
}
function COBROS_pruebaDrive() { return PM_Cobros.pruebaDrive(); }
function CONTRATOS_CREAR_PAGOS_EN_TODAS() { return PM_Contratos.CREAR_PAGOS_EN_TODAS(); }
function OMS_autorizarPermisos() { return PM_OMS.autorizarPermisos(); }
function CONTRATOS_diagnostico() { return PM_Contratos.diagnostico(); }

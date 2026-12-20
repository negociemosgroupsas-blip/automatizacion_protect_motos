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

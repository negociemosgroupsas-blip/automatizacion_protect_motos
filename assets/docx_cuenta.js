/* PROTECT MOTOS — Cuenta de cobro en Word (.docx). Se arma aquí, sin internet y sin enviar datos a ninguna parte.
   PMCuenta.docx({...}) -> Blob   ·   PMCuenta.letras(185000) -> "CIENTO OCHENTA Y CINCO MIL PESOS M/CTE" */
(function () {
  'use strict';
  var U = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
  var D = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  var C = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  function menos1000(n) {
    if (n === 100) return 'CIEN';
    var c = Math.floor(n / 100), r = n % 100, s = C[c] || '';
    if (r < 30) return (s + ' ' + U[r]).trim();
    var d = Math.floor(r / 10), u = r % 10;
    return (s + ' ' + D[d] + (u ? ' Y ' + U[u] : '')).trim();
  }
  function numero(n) {
    n = Math.floor(Math.abs(n)); if (n === 0) return 'CERO';
    var mm = Math.floor(n / 1000000), mi = Math.floor((n % 1000000) / 1000), re = n % 1000, s = [];
    if (mm) s.push(mm === 1 ? 'UN MILLÓN' : numero(mm) + ' MILLONES');
    if (mi) s.push(mi === 1 ? 'MIL' : menos1000(mi).replace(/UN$/, 'UN') + ' MIL');
    if (re) s.push(menos1000(re));
    var t = s.join(' ');
    if (n % 1000000 === 0 && n >= 1000000) t += ' DE';
    return t;
  }
  function letras(n) { n = Math.round(n || 0); return numero(n) + (n === 1 ? ' PESO M/CTE' : ' PESOS M/CTE'); }
  function pesos(n) { n = Math.round(n || 0); return (n < 0 ? '-' : '') + '$' + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var AZUL = '13223F', ORO = 'D6A417', GRIS = '5B6985', LINEA = 'C9D2E3', FONDO = 'F4F7FB';
  function run(t, o) {
    o = o || {};
    return '<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') +
      '<w:color w:val="' + (o.c || '1F2430') + '"/><w:sz w:val="' + Math.round((o.s || 11) * 2) + '"/></w:rPr><w:t xml:space="preserve">' + esc(t) + '</w:t></w:r>';
  }
  function par(runs, o) {
    o = o || {};
    return '<w:p><w:pPr>' + (o.keep ? '<w:keepNext/>' : '') +
      (o.borde ? '<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="' + ORO + '"/></w:pBdr>' : '') +
      '<w:spacing w:before="' + (o.antes || 0) + '" w:after="' + (o.despues == null ? 80 : o.despues) + '" w:line="276" w:lineRule="auto"/>' +
      '<w:jc w:val="' + (o.al || 'left') + '"/></w:pPr>' + (Array.isArray(runs) ? runs.join('') : runs) + '</w:p>';
  }
  function celda(contenido, ancho, o) {
    o = o || {};
    return '<w:tc><w:tcPr><w:tcW w:w="' + ancho + '" w:type="dxa"/>' +
      '<w:tcBorders><w:top w:val="single" w:sz="4" w:color="' + LINEA + '"/><w:left w:val="single" w:sz="4" w:color="' + LINEA + '"/><w:bottom w:val="single" w:sz="4" w:color="' + LINEA + '"/><w:right w:val="single" w:sz="4" w:color="' + LINEA + '"/></w:tcBorders>' +
      (o.fondo ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fondo + '"/>' : '') +
      '<w:tcMar><w:top w:w="70" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tcMar></w:tcPr>' + contenido + '</w:tc>';
  }
  function tabla(anchos, filas) {
    return '<w:tbl><w:tblPr><w:tblW w:w="' + anchos.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' +
      anchos.map(function (a) { return '<w:gridCol w:w="' + a + '"/>'; }).join('') + '</w:tblGrid>' +
      filas.map(function (f) { return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + f + '</w:tr>'; }).join('') + '</w:tbl>';
  }
  function etiqueta(t) { return par(run(t, { b: true, c: GRIS, s: 9 }), { antes: 200, despues: 40, keep: true }); }

  /* d: {ciudad, fecha, numero, empresa, nit, nombre, cedula, celular, valor, concepto, filas:[[concepto,cant,unit,sub]], banco, nota} */
  function docx(d) {
    var cuerpo = [];
    cuerpo.push(par(run('CUENTA DE COBRO', { b: true, c: AZUL, s: 22 }), { al: 'center', despues: 60, borde: true }));
    if (d.numero) cuerpo.push(par(run('N.° ' + d.numero, { c: GRIS, s: 11 }), { al: 'center', despues: 60 }));
    cuerpo.push(par(run((d.ciudad || '') + ', ' + (d.fecha || ''), { c: GRIS }), { al: 'right', antes: 160, despues: 200 }));

    cuerpo.push(par(run(d.empresa || 'NEGOCIEMOS GROUP S.A.S.', { b: true, c: AZUL, s: 13 }), { despues: 20 }));
    cuerpo.push(par(run('NIT ' + (d.nit || '901.715.327-0'), { c: GRIS }), { despues: 120, al: 'left' }));

    cuerpo.push(etiqueta('DEBE A'));
    cuerpo.push(par(run(d.nombre || '', { b: true, s: 13 }), { despues: 20 }));
    cuerpo.push(par(run('C.C. ' + (d.cedula || '________________'), { c: GRIS }), { despues: 40 }));

    cuerpo.push(etiqueta('LA SUMA DE'));
    cuerpo.push(tabla([9000], [celda(
      par(run(pesos(d.valor), { b: true, c: AZUL, s: 20 }), { despues: 20 }) + par(run('(' + letras(d.valor) + ')', { c: GRIS, s: 10.5 }), { despues: 0 }),
      9000, { fondo: FONDO })]));

    cuerpo.push(etiqueta('POR CONCEPTO DE'));
    cuerpo.push(par(run(d.concepto || '', {}), { despues: 80 }));

    if (d.filas && d.filas.length) {
      var A = [4300, 1100, 1700, 1900], fila = [];
      fila.push(['CONCEPTO', 'CANTIDAD', 'VALOR UNITARIO', 'SUBTOTAL'].map(function (t, i) {
        return celda(par(run(t, { b: true, c: 'FFFFFF', s: 9 }), { al: i ? 'center' : 'left', despues: 0 }), A[i], { fondo: AZUL });
      }).join(''));
      d.filas.forEach(function (f) {
        fila.push([f[0], f[1], f[2], f[3]].map(function (t, i) {
          return celda(par(run(t, { s: 10, b: i === 3 }), { al: i === 0 ? 'left' : (i === 1 ? 'center' : 'right'), despues: 0 }), A[i]);
        }).join(''));
      });
      fila.push(celda(par(run('TOTAL A COBRAR', { b: true, c: AZUL, s: 10 }), { despues: 0 }), A[0] + A[1] + A[2], { fondo: FONDO }).replace('<w:tcW w:w="' + (A[0] + A[1] + A[2]) + '" w:type="dxa"/>', '<w:tcW w:w="' + (A[0] + A[1] + A[2]) + '" w:type="dxa"/><w:gridSpan w:val="3"/>') +
        celda(par(run(pesos(d.valor), { b: true, c: AZUL, s: 10 }), { al: 'right', despues: 0 }), A[3], { fondo: FONDO }));
      cuerpo.push(etiqueta('DETALLE'));
      cuerpo.push(tabla(A, fila));
    }

    cuerpo.push(etiqueta('DATOS PARA EL PAGO'));
    cuerpo.push(par(run(d.banco || '________________________________________________', {}), { despues: 40 }));
    if (d.nota) cuerpo.push(par(run(d.nota, { i: true, c: GRIS, s: 10 }), { antes: 120, despues: 40 }));

    cuerpo.push(par('', { antes: 700, despues: 0 }));
    cuerpo.push(par(run('______________________________________', { c: GRIS }), { despues: 20 }));
    cuerpo.push(par(run(d.nombre || '', { b: true }), { despues: 10 }));
    cuerpo.push(par(run('C.C. ' + (d.cedula || '________________'), { c: GRIS, s: 10 }), { despues: 10 }));
    if (d.celular) cuerpo.push(par(run('Cel. ' + d.celular, { c: GRIS, s: 10 }), { despues: 0 }));

    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      cuerpo.join('') + '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1300" w:right="1500" w:bottom="1200" w:left="1500" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var archivos = [
      { nombre: '[Content_Types].xml', datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>' },
      { nombre: '_rels/.rels', datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { nombre: 'word/document.xml', datos: doc }
    ];
    var z = window.ZipSimple.crear(archivos);
    return new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  window.PMCuenta = { docx: docx, letras: letras, pesos: pesos };
})();

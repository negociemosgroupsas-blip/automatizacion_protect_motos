/* Crea un Excel (.xlsx) CON colores, bordes y columnas anchas. No necesita internet.
   Usa ZipSimple (assets/zip_simple.js).
   XLSXE.libro([{nombre, anchos:[..], filas:[[celda,..],..], uniones:['A1:F1'], congelar:2, filtro:'A2:K50'}]) -> Blob
   celda = valor | {v:valor, s:'estilo'}   estilos: ver ESTILOS abajo */
(function () {
  var ESTILOS = ['norm', 'titulo', 'sub', 'bVerde', 'bNaranja', 'bRojo', 'bMorado', 'enc', 'dinero', 'eVerde', 'eNaranja', 'eRojo', 'eMorado', 'etq', 'centro', 'gestion', 'bAzul', 'num', 'eAzul'];
  function id(s) { var i = ESTILOS.indexOf(s || 'norm'); return i < 0 ? 0 : i; }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
  function col(n) { var s = ''; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

  /* ---- estilos ---- */
  function estilos() {
    var fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    function fill(rgb) { fills.push('<fill><patternFill patternType="solid"><fgColor rgb="FF' + rgb + '"/><bgColor indexed="64"/></patternFill></fill>'); return fills.length - 1; }
    var f = {
      verde: fill('1F9D55'), naranja: fill('D97706'), rojo: fill('DC2626'), morado: fill('7C6BB0'), azul: fill('13223F'),
      vClaro: fill('E3F5EA'), nClaro: fill('FDF0DC'), rClaro: fill('FDE8E8'), mClaro: fill('EFEAF8'), amar: fill('FFF8DC'), gris: fill('F3F5F9'), aClaro: fill('E0ECFB')
    };
    var fonts = [
      '<font><sz val="11"/><color rgb="FF1F2937"/><name val="Calibri"/></font>',
      '<font><b/><sz val="16"/><color rgb="FF13223F"/><name val="Calibri"/></font>',
      '<font><i/><sz val="10"/><color rgb="FF6B7280"/><name val="Calibri"/></font>',
      '<font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FF1F2937"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FF166534"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FF9A5B00"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FFB42318"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FF5B4A99"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FF1F4E79"/><name val="Calibri"/></font>'
    ];
    var borde = '<border><left style="thin"><color rgb="FFD5DAE5"/></left><right style="thin"><color rgb="FFD5DAE5"/></right><top style="thin"><color rgb="FFD5DAE5"/></top><bottom style="thin"><color rgb="FFD5DAE5"/></bottom><diagonal/></border>';
    var borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>', borde];
    var numFmts = '<numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0;[Red]\\-&quot;$&quot;#,##0"/></numFmts>';
    function xf(fo, fi, bo, num, h, wrap) { return '<xf numFmtId="' + (num || 0) + '" fontId="' + fo + '" fillId="' + fi + '" borderId="' + bo + '" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"' + (num ? ' applyNumberFormat="1"' : '') + '><alignment horizontal="' + (h || 'left') + '" vertical="center"' + (wrap === false ? '' : ' wrapText="1"') + '/></xf>'; }
    var x = [];
    x.push(xf(0, 0, 1));                 // norm
    x.push(xf(1, 0, 0, 0, 'left', false)); // titulo
    x.push(xf(2, 0, 0, 0, 'left', false)); // sub
    x.push(xf(3, f.verde, 0, 0, 'left', false));   // bVerde
    x.push(xf(3, f.naranja, 0, 0, 'left', false)); // bNaranja
    x.push(xf(3, f.rojo, 0, 0, 'left', false));    // bRojo
    x.push(xf(3, f.morado, 0, 0, 'left', false));  // bMorado
    x.push(xf(4, f.azul, 1, 0, 'center'));         // enc
    x.push(xf(5, 0, 1, 164, 'right'));             // dinero
    x.push(xf(6, f.vClaro, 1, 0, 'center'));       // eVerde
    x.push(xf(7, f.nClaro, 1, 0, 'center'));       // eNaranja
    x.push(xf(8, f.rClaro, 1, 0, 'center'));       // eRojo
    x.push(xf(9, f.mClaro, 1, 0, 'center'));       // eMorado
    x.push(xf(5, f.gris, 1, 0, 'left'));           // etq
    x.push(xf(0, 0, 1, 0, 'center'));              // centro
    x.push(xf(0, f.amar, 1, 0, 'left'));           // gestion
    x.push(xf(3, f.azul, 0, 0, 'left', false));    // bAzul
    x.push(xf(5, 0, 1, 3, 'center'));              // num
    x.push(xf(10, f.aClaro, 1, 0, 'center'));      // eAzul
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + numFmts +
      '<fonts count="' + fonts.length + '">' + fonts.join('') + '</fonts><fills count="' + fills.length + '">' + fills.join('') + '</fills><borders count="' + borders.length + '">' + borders.join('') + '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + x.length + '">' + x.join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  }

  /* ---- una hoja ---- */
  function hoja(h) {
    var anchos = h.anchos || [], filas = h.filas || [];
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"' + (h.zoom ? ' zoomScale="' + h.zoom + '"' : '') + '>' +
      (h.congelar ? '<pane ySplit="' + h.congelar + '" topLeftCell="A' + (h.congelar + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>';
    if (anchos.length) xml += '<cols>' + anchos.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    xml += '<sheetData>';
    filas.forEach(function (fila, r) {
      var lineas = 1, celdas = '';
      fila.forEach(function (c, i) {
        if (c === null || c === undefined) c = '';
        var s = 'norm', v = c;
        if (typeof c === 'object') { v = c.v; s = c.s || 'norm'; }
        if (v === null || v === undefined) v = '';
        var ref = col(i) + (r + 1), si = id(s);
        if (typeof v === 'number' && isFinite(v)) celdas += '<c r="' + ref + '" s="' + si + '"><v>' + v + '</v></c>';
        else {
          var t = String(v);
          if (t === '') celdas += '<c r="' + ref + '" s="' + si + '"/>';
          else celdas += '<c r="' + ref + '" s="' + si + '" t="inlineStr"><is><t xml:space="preserve">' + esc(t) + '</t></is></c>';
          var w = Math.max(6, (anchos[i] || 10) - 1);
          if (!/^b/.test(s) && s !== 'titulo' && s !== 'sub') {
            var n = 0; t.split(/\n/).forEach(function (p) { n += Math.max(1, Math.ceil(p.length / w)); });
            if (n > lineas) lineas = n;
          }
        }
      });
      var alto = fila.alto || (lineas > 1 ? Math.min(400, lineas * 15 + 4) : 0);
      xml += '<row r="' + (r + 1) + '"' + (alto ? ' ht="' + alto + '" customHeight="1"' : '') + '>' + celdas + '</row>';
    });
    xml += '</sheetData>';
    if (h.filtro) xml += '<autoFilter ref="' + h.filtro + '"/>';
    if (h.uniones && h.uniones.length) xml += '<mergeCells count="' + h.uniones.length + '">' + h.uniones.map(function (u) { return '<mergeCell ref="' + u + '"/>'; }).join('') + '</mergeCells>';
    xml += '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    return xml;
  }

  function libro(hojas) {
    var arch = [];
    arch.push({ nombre: '[Content_Types].xml', datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + hojas.map(function (h, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' });
    arch.push({ nombre: '_rels/.rels', datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    var nombres = [];
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + hojas.map(function (h, i) {
      var n = String(h.nombre).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31), k = 2, base = n; while (nombres.indexOf(n.toLowerCase()) >= 0) n = base.slice(0, 28) + ' ' + (k++);
      nombres.push(n.toLowerCase()); h._n = n;
      return '<sheet name="' + esc(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
    }).join('') + '</sheets>' + hojas.map(function (h, i) { return h.filtro ? '' : ''; }).join('') + '</workbook>';
    // nombres definidos para los filtros
    var dn = hojas.map(function (h, i) { if (!h.filtro) return ''; var p = h.filtro.split(':').map(function (z) { return z.replace(/([A-Z]+)(\d+)/, '$$$1$$$2'); }); return '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + esc(h._n) + '\'!' + p.join(':') + '</definedName>'; }).join('');
    if (dn) wb = wb.replace('</workbook>', '<definedNames>' + dn + '</definedNames></workbook>');
    arch.push({ nombre: 'xl/workbook.xml', datos: wb });
    arch.push({ nombre: 'xl/_rels/workbook.xml.rels', datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + hojas.map(function (h, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
    arch.push({ nombre: 'xl/styles.xml', datos: estilos() });
    hojas.forEach(function (h, i) { arch.push({ nombre: 'xl/worksheets/sheet' + (i + 1) + '.xml', datos: hoja(h) }); });
    var z = ZipSimple.crear(arch);
    return new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  window.XLSXE = { libro: libro, col: col };
})();

/* Varias capturas / comprobantes en el mismo panel.
   PMMulti.crear(input, {raiz, despuesDe, max}) -> {archivos(), limpiar(), agregar(files), cantidad()}
   - El input acepta varios archivos a la vez; cada captura pegada con Ctrl+V (dentro de «raiz») se suma a la lista.
   - La lista muestra miniaturas con una X para quitar la que sobre. Funciona igual si solo se sube una.
   PMMulti.subirTodos(archivos, subirUno, progreso) -> Promise con la lista de resultados (sube uno por uno, en orden). */
(function(w, d){
  var css = '.mc-l{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}.mc-i{position:relative;width:92px;border:1px solid #e1e7f2;background:#fff}'+
    '.mc-i img,.mc-i .pdf{display:block;width:92px;height:68px;object-fit:cover;background:#f4f7fb;text-align:center;line-height:68px;font-weight:700;color:#13223f;font-size:.8rem}'+
    '.mc-i .n{font-size:10px;padding:2px 4px;color:#4a5878;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
    '.mc-i button{position:absolute;top:-8px;right:-8px;width:20px;height:20px;border-radius:50%;border:0;background:#9b2c3f;color:#fff;font-size:13px;line-height:20px;cursor:pointer;padding:0}'+
    '.mc-c{font-size:.8rem;color:#4a5878;margin-top:4px}';
  var st = d.createElement('style'); st.textContent = css; (d.head || d.documentElement).appendChild(st);
  function esArchivoValido(f){ return f && (/^image\//.test(f.type) || f.type === 'application/pdf'); }
  function crear(input, o){
    o = o || {}; var MAX = o.max || 12, lista = [], urls = [];
    input.multiple = true;
    var caja = d.createElement('div'), cuenta = d.createElement('div'); cuenta.className = 'mc-c'; caja.className = 'mc-l';
    var ancla = o.despuesDe || input; ancla.parentNode.insertBefore(cuenta, ancla.nextSibling); cuenta.parentNode.insertBefore(caja, cuenta.nextSibling);
    function liberar(){ urls.forEach(function(u){ try{ URL.revokeObjectURL(u); }catch(e){} }); urls = []; }
    function pintar(){
      liberar(); caja.innerHTML = '';
      lista.forEach(function(f, i){
        var it = d.createElement('div'); it.className = 'mc-i';
        if(/^image\//.test(f.type)){ var im = d.createElement('img'), u = URL.createObjectURL(f); urls.push(u); im.src = u; it.appendChild(im); }
        else { var p = d.createElement('div'); p.className = 'pdf'; p.textContent = 'PDF'; it.appendChild(p); }
        var n = d.createElement('div'); n.className = 'n'; n.textContent = f.name || ('captura ' + (i + 1)); it.appendChild(n);
        var x = d.createElement('button'); x.type = 'button'; x.title = 'Quitar'; x.textContent = '×'; x.addEventListener('click', function(){ lista.splice(i, 1); pintar(); if(o.cambio) o.cambio(lista); });
        it.appendChild(x); caja.appendChild(it);
      });
      cuenta.textContent = lista.length ? (lista.length + ' archivo(s) listo(s). Puedes agregar más con «Elegir archivos» o pegando otra captura (Ctrl+V).') : '';
    }
    function agregar(fs){
      var arr = [].slice.call(fs || []);
      arr.forEach(function(f){
        if(!esArchivoValido(f)) return;
        if(lista.length >= MAX) return;
        if(!f.name || /^image\.(png|jpe?g)$/i.test(f.name)){ try{ f = new File([f], 'captura-' + Date.now() + '-' + (lista.length + 1) + (/png/.test(f.type) ? '.png' : '.jpg'), {type: f.type}); }catch(e){} }
        lista.push(f);
      });
      pintar(); if(o.cambio) o.cambio(lista);
    }
    input.addEventListener('change', function(){ agregar(input.files); input.value = ''; });
    if(o.raiz) o.raiz.addEventListener('paste', function(ev){
      var it = (ev.clipboardData && ev.clipboardData.items) || [], fs = [];
      for(var i = 0; i < it.length; i++){ if(it[i].kind === 'file' && /^image\//.test(it[i].type)){ var f = it[i].getAsFile(); if(f) fs.push(f); } }
      if(fs.length){ ev.preventDefault(); ev.stopPropagation(); agregar(fs); }
    });
    return { archivos:function(){ return lista.slice(); }, cantidad:function(){ return lista.length; }, agregar:agregar, limpiar:function(){ lista = []; input.value = ''; pintar(); } };
  }
  function subirTodos(archivos, subirUno, progreso){
    var res = [];
    return archivos.reduce(function(p, f, i){ return p.then(function(){
      if(progreso) progreso(i + 1, archivos.length);
      return subirUno(f, i).then(function(r){ res.push(r); });
    }); }, Promise.resolve()).then(function(){ return res; });
  }
  w.PMMulti = { crear:crear, subirTodos:subirTodos };
})(window, document);

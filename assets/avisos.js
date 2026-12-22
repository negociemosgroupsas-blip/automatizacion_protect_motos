/* PROTECT MOTOS — Avisos emergentes (ventana en el centro de la pantalla).
   Uso:  PMAviso.ok('Título','Texto',[['Ver archivo','https://…'],['Abrir carpeta','https://…']])
         PMAviso.error('Título','Texto')
   Se queda abierta hasta que la persona pulse «Entendido» (así sabe con seguridad que se guardó). */
(function(){
  if(window.PMAviso) return;
  var css=document.createElement('style');
  css.textContent=[
    '.pma-fondo{position:fixed;inset:0;z-index:99999;background:rgba(19,34,63,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Lato,"Segoe UI",system-ui,sans-serif}',
    '.pma-caja{background:#1d2d5c;color:#fff;border:1px solid #5a74c0;border-radius:16px;max-width:460px;width:100%;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)}',
    '.pma-top{display:flex;gap:12px;align-items:center;padding:16px 20px;background:#fff;border-bottom:1px solid #e1e7f2}',
    '.pma-ico{flex:0 0 38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#2f6f57}',
    '.pma-caja.pma-err .pma-ico{background:#9b2c3f}',
    '.pma-ico svg{width:22px;height:22px;stroke:#fff;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}',
    '.pma-top h3{margin:0;font-size:1.05rem;font-weight:800;color:#13223f}',
    '.pma-cuerpo{padding:16px 20px 6px;font-size:.95rem;line-height:1.5;color:#fff}',
    '.pma-cuerpo p{margin:0 0 10px}',
    '.pma-ruta{background:#14224a;border:1px solid #5a74c0;border-radius:10px;padding:8px 10px;font-size:.85rem;color:#e6edff;word-break:break-word}',
    '.pma-pie{display:flex;gap:8px;padding:14px 20px 18px}',
    '.pma-pie a,.pma-pie button{flex:1 1 0;text-align:center;font:inherit;font-weight:700;font-size:.9rem;border-radius:10px;padding:10px 12px;cursor:pointer;text-decoration:none;border:1px solid #8fa4e0;background:transparent;color:#fff}',
    '.pma-pie .pma-si{background:#fff;border-color:#fff;color:#13223f}',
    /* Modo oscuro de la pantalla: el aviso se ve CLARO (al revés del fondo), pedido de la dueña 21/12/2026 */
    'body.pm-oscuro .pma-caja,body.tema-inicio .pma-caja{background:#fff;color:#13223f;border-color:#e1e7f2}',
    'body.pm-oscuro .pma-top,body.tema-inicio .pma-top{background:#fff;border-bottom-color:#e1e7f2}',
    'body.pm-oscuro .pma-top h3,body.tema-inicio .pma-top h3,body.pm-oscuro .pma-cuerpo,body.tema-inicio .pma-cuerpo{color:#13223f}',
    'body.pm-oscuro .pma-ruta,body.tema-inicio .pma-ruta{background:#f4f7fb;border-color:#e1e7f2;color:#44506b}',
    'body.pm-oscuro .pma-pie a,body.pm-oscuro .pma-pie button,body.tema-inicio .pma-pie a,body.tema-inicio .pma-pie button{background:#fff;color:#13223f;border-color:#13223f}',
    'body.pm-oscuro .pma-pie .pma-si,body.tema-inicio .pma-pie .pma-si{background:#13223f;border-color:#13223f;color:#fff}',
    '.pma-alerta{text-align:center;padding-top:24px;border-color:#e53935;border-width:2px}',
    '.pma-alerta .pma-tri svg{width:84px;height:84px;display:block;margin:0 auto}',
    '.pma-alerta .pma-at{margin:12px 22px 0;font-size:1.25rem;font-weight:800;color:inherit}',
    '.pma-alerta .pma-cuerpo{padding:12px 24px 4px;text-align:center}',
    '.pma-alerta .pma-pie{justify-content:center}.pma-alerta .pma-pie button{flex:0 1 220px}',
    '@media print{.pma-fondo{display:none!important}}'
  ].join('\n');
  document.head.appendChild(css);
  var OK='<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', ER='<svg viewBox="0 0 24 24"><path d="M12 7v6M12 17h.01"/></svg>';
  var AL='<svg viewBox="0 0 100 100"><path d="M50 9 L94 87 H6 Z" fill="#e53935" stroke="#e53935" stroke-width="8" stroke-linejoin="round"/><rect x="45" y="34" width="10" height="30" rx="5" fill="#fff"/><circle cx="50" cy="74" r="6" fill="#fff"/></svg>';
  function esc(t){ var d=document.createElement('div'); d.textContent=t==null?'':String(t); return d.innerHTML; }
  function abrir(tipo,titulo,texto,enlaces,ruta){
    var f=document.createElement('div'); f.className='pma-fondo'; f.setAttribute('role','alertdialog'); f.setAttribute('aria-modal','true');
    var h=(tipo==='alerta')?'<div class="pma-caja pma-alerta"><div class="pma-tri">'+AL+'</div><h3 class="pma-at">'+esc(titulo)+'</h3><div class="pma-cuerpo">'+(texto?'<p>'+esc(texto)+'</p>':'')+(ruta?'<div class="pma-ruta">'+esc(ruta)+'</div>':'')+'</div><div class="pma-pie">':'<div class="pma-caja'+(tipo==='err'?' pma-err':'')+'"><div class="pma-top"><span class="pma-ico">'+(tipo==='err'?ER:OK)+'</span><h3>'+esc(titulo)+'</h3></div><div class="pma-cuerpo">'+(texto?'<p>'+esc(texto)+'</p>':'')+(ruta?'<div class="pma-ruta">'+esc(ruta)+'</div>':'')+'</div><div class="pma-pie">';
    (enlaces||[]).forEach(function(x){ if(x&&x[1]) h+='<a href="'+esc(x[1])+'" target="_blank" rel="noopener">'+esc(x[0])+'</a>'; });
    h+='<button type="button" class="pma-si">Entendido</button></div></div>';
    f.innerHTML=h; document.body.appendChild(f);
    function cerrar(){ if(f.parentNode) f.parentNode.removeChild(f); document.removeEventListener('keydown',tecla); }
    function tecla(e){ if(e.key==='Escape'||e.key==='Enter') cerrar(); }
    f.querySelector('.pma-si').addEventListener('click',cerrar); f.addEventListener('click',function(e){ if(e.target===f) cerrar(); });
    document.addEventListener('keydown',tecla); try{ f.querySelector('.pma-si').focus(); }catch(e){}
    return {cerrar:cerrar};
  }
  window.PMAviso={ alerta:function(t,x,e,r){ return abrir('alerta',t,x,e,r); }, ok:function(t,x,e,r){ return abrir('ok',t,x,e,r); }, error:function(t,x,e,r){ return abrir('err',t,x,e,r); } };
})();

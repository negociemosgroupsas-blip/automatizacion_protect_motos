/* PROTECT MOTOS — Avisos emergentes (ventana en el centro de la pantalla).
   Uso:  PMAviso.ok('Título','Texto',[['Ver archivo','https://…'],['Abrir carpeta','https://…']])
         PMAviso.error('Título','Texto')
   Se queda abierta hasta que la persona pulse «Entendido» (así sabe con seguridad que se guardó). */
(function(){
  if(window.PMAviso) return;
  var css=document.createElement('style');
  css.textContent=[
    '.pma-fondo{position:fixed;inset:0;z-index:99999;background:rgba(19,34,63,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Lato,"Segoe UI",system-ui,sans-serif}',
    '.pma-caja{background:#1d2d5c;color:#fff;border:1px solid #5a74c0;border-radius:14px;max-width:460px;width:100%;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)}',
    '.pma-top{display:flex;gap:12px;align-items:center;padding:16px 20px;background:#2c4180;border-bottom:1px solid #5a74c0}',
    '.pma-ico{flex:0 0 38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#2c4a9a}',
    '.pma-caja.pma-err .pma-ico{background:#13223f;box-shadow:0 0 0 1px #6a84d0}',
    '.pma-ico svg{width:22px;height:22px;stroke:#fff;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}',
    '.pma-top h3{margin:0;font-size:1.05rem;font-weight:800;color:#fff}',
    '.pma-cuerpo{padding:16px 20px;font-size:.95rem;line-height:1.5;color:#fff}',
    '.pma-cuerpo p{margin:0 0 8px}',
    '.pma-ruta{background:#14224a;border:1px solid #5a74c0;border-radius:8px;padding:8px 10px;font-size:.85rem;color:#e6edff;word-break:break-word}',
    '.pma-pie{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;padding:12px 20px 16px}',
    '.pma-pie a,.pma-pie button{font:inherit;font-weight:700;font-size:.9rem;border-radius:8px;padding:9px 16px;cursor:pointer;text-decoration:none;border:1px solid #6a84d0;background:transparent;color:#fff}',
    '.pma-pie .pma-si{background:#2f4690;border-color:#2f4690;color:#fff}',
    /* Modo oscuro de la pantalla: el aviso se ve CLARO (al revés del fondo), pedido de la dueña 21/12/2026 */
    'body.pm-oscuro .pma-caja,body.tema-inicio .pma-caja{background:#fff;color:#13223f;border-color:#e1e7f2}',
    'body.pm-oscuro .pma-top,body.tema-inicio .pma-top{background:#f4f7fb;border-bottom-color:#e1e7f2}',
    'body.pm-oscuro .pma-ico,body.tema-inicio .pma-ico{background:#1e3a8a}',
    'body.pm-oscuro .pma-caja.pma-err .pma-ico,body.tema-inicio .pma-caja.pma-err .pma-ico{background:#13223f;box-shadow:none}',
    'body.pm-oscuro .pma-top h3,body.tema-inicio .pma-top h3,body.pm-oscuro .pma-cuerpo,body.tema-inicio .pma-cuerpo{color:#13223f}',
    'body.pm-oscuro .pma-ruta,body.tema-inicio .pma-ruta{background:#f4f7fb;border-color:#e1e7f2;color:#44506b}',
    'body.pm-oscuro .pma-pie a,body.pm-oscuro .pma-pie button,body.tema-inicio .pma-pie a,body.tema-inicio .pma-pie button{background:#fff;color:#13223f;border-color:#13223f}',
    'body.pm-oscuro .pma-pie .pma-si,body.tema-inicio .pma-pie .pma-si{background:#13223f;border-color:#13223f;color:#fff}',
    '@media print{.pma-fondo{display:none!important}}'
  ].join('\n');
  document.head.appendChild(css);
  var OK='<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', ER='<svg viewBox="0 0 24 24"><path d="M12 7v6M12 17h.01"/></svg>';
  function esc(t){ var d=document.createElement('div'); d.textContent=t==null?'':String(t); return d.innerHTML; }
  function abrir(tipo,titulo,texto,enlaces,ruta){
    var f=document.createElement('div'); f.className='pma-fondo'; f.setAttribute('role','alertdialog'); f.setAttribute('aria-modal','true');
    var h='<div class="pma-caja'+(tipo==='err'?' pma-err':'')+'"><div class="pma-top"><span class="pma-ico">'+(tipo==='err'?ER:OK)+'</span><h3>'+esc(titulo)+'</h3></div><div class="pma-cuerpo">'+(texto?'<p>'+esc(texto)+'</p>':'')+(ruta?'<div class="pma-ruta">'+esc(ruta)+'</div>':'')+'</div><div class="pma-pie">';
    (enlaces||[]).forEach(function(x){ if(x&&x[1]) h+='<a href="'+esc(x[1])+'" target="_blank" rel="noopener">'+esc(x[0])+'</a>'; });
    h+='<button type="button" class="pma-si">Entendido</button></div></div>';
    f.innerHTML=h; document.body.appendChild(f);
    function cerrar(){ if(f.parentNode) f.parentNode.removeChild(f); document.removeEventListener('keydown',tecla); }
    function tecla(e){ if(e.key==='Escape'||e.key==='Enter') cerrar(); }
    f.querySelector('.pma-si').addEventListener('click',cerrar); f.addEventListener('click',function(e){ if(e.target===f) cerrar(); });
    document.addEventListener('keydown',tecla); try{ f.querySelector('.pma-si').focus(); }catch(e){}
    return {cerrar:cerrar};
  }
  window.PMAviso={ ok:function(t,x,e,r){ return abrir('ok',t,x,e,r); }, error:function(t,x,e,r){ return abrir('err',t,x,e,r); } };
})();

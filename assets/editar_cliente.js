/* Editar datos de un cliente desde cualquier pantalla (usa el Maestro de clientes en ventana flotante).
   Uso: PMEditar.abrir({contrato:'123', cedula:'1234', nombre:'Ana'}, funcionQueRecargaLaLista); */
(function(){
  if(window.PMEditar)return;
  var base=(function(){var s=document.currentScript;return s&&s.src?s.src.replace(/assets\/[^\/]*$/,''):''})();
  var cb=null,huboCambio=false,ov=null,cambios={},ctr='';
  function css(){
    if(document.getElementById('pmEdCss'))return;
    var st=document.createElement('style');st.id='pmEdCss';
    st.textContent='#pmEd{position:fixed;inset:0;z-index:99999;background:rgba(15,29,69,.55);display:flex;align-items:center;justify-content:center;padding:18px}'+
    '#pmEd .pmEd-c{background:#f4f5f7;border-radius:14px;width:min(920px,100%);height:min(88vh,760px);display:flex;flex-direction:column;overflow:hidden;border-top:4px solid #fdc33e}'+
    '#pmEd .pmEd-h{background:linear-gradient(135deg,#0f1d45,#18295f);color:#fff;padding:10px 16px;display:flex;align-items:center;gap:10px;font:700 .95rem Lato,sans-serif}'+
    '#pmEd .pmEd-h span{flex:1}#pmEd .pmEd-h button{background:#e3e8f2;color:#13223f;border:0;border-radius:8px;padding:6px 12px;font:700 .82rem Lato,sans-serif;cursor:pointer}'+
    '#pmEd iframe{flex:1;border:0;width:100%;background:#f4f5f7}'+
    '.pm-btn-editar{background:#e3e8f2;color:#13223f;border:0;border-radius:8px;padding:6px 12px;font:700 .8rem Lato,sans-serif;cursor:pointer}.pm-btn-editar:hover{background:#d3dbec}';
    document.head.appendChild(st);
  }
  function cerrar(){
    if(!ov)return;ov.remove();ov=null;document.removeEventListener('keydown',tecla);
    var h=huboCambio,f=cb,cm=cambios,ct=ctr;cb=null;huboCambio=false;cambios={};if(h&&typeof f==='function'){try{f(cm,ct)}catch(e){}}
  }
  function tecla(e){if(e.key==='Escape')cerrar()}
  window.addEventListener('message',function(e){
    var d=e.data;if(!d||d.pm!=='cliente-editor')return;
    if(d.tipo==='guardado'){huboCambio=true;cambios=d.cambios||{};ctr=d.contrato||''}
    if(d.tipo==='cerrar')cerrar();
  });
  window.PMEditar={
    abrir:function(c,alGuardar){
      c=c||{};if(!c.contrato&&!c.cedula){alert('Este cliente no trae contrato ni cédula para buscarlo.');return}
      css();if(ov)ov.remove();cb=alGuardar||null;huboCambio=false;
      ov=document.createElement('div');ov.id='pmEd';
      ov.innerHTML='<div class="pmEd-c"><div class="pmEd-h"><span>Editar datos del cliente'+(c.nombre?' · '+String(c.nombre).replace(/[<>&"]/g,''):'')+'</span><button type="button" id="pmEdX">Cerrar</button></div><iframe title="Editar cliente"></iframe></div>';
      document.body.appendChild(ov);
      ov.querySelector('iframe').src=base+'modulos/clientes.html?modal=1&contrato='+encodeURIComponent(c.contrato||'')+'&cedula='+encodeURIComponent(c.cedula||'')+'&v='+Date.now();
      ov.querySelector('#pmEdX').onclick=cerrar;
      ov.addEventListener('mousedown',function(e){if(e.target===ov)cerrar()});
      document.addEventListener('keydown',tecla);
    }
  };
})();

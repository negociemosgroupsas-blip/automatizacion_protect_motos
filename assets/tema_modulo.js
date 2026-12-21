/* PROTECT MOTOS — Modo oscuro / modo día para los módulos (SOAT y Clientes OMS).
   Un botón flotante cambia el tema y se acuerda de la elección (también entre los dos módulos). Solo cambia colores. */
(function(){
  /* UNA SOLA ELECCIÓN para todo el CRM: la misma que el botón «Fondo oscuro / Fondo claro» del Inicio (pm_tema_inicio).
     Dentro del CRM la cambia el menú (el index avisa a cada pantalla con un mensaje); abierta sola, usa su propio botón. */
  var K='pm_tema_inicio', body=document.body, enMarco=(window.parent&&window.parent!==window);
  function leer(){ try{ return localStorage.getItem(K)==='oscuro'; }catch(e){ return false; } }   // por defecto fondo claro (más corporativo)
  var css=document.createElement('style');
  css.textContent=[
    'body.pm-oscuro{--suave:var(--d-mute,#e6edff);--azul2:var(--d-line,#5a74c0);--fondo:var(--d-page,#101b3a);--tarjeta:var(--d-card,#1d2d5c);--texto:var(--d-text,#ffffff);--texto-suave:var(--d-mute,#e6edff);--borde:var(--d-line,#5a74c0);--azul:#aebff0;--azul-claro:var(--d-line,#5a74c0);--verde-bg:#0f3d33;--rojo-bg:#4a1d24;--naranja-bg:#4a3510;--azulinfo-bg:#16264f;--azulinfo:#8fb0ff;color-scheme:dark}',
    'body.pm-oscuro header,body.pm-oscuro .barra-sup,body.pm-oscuro .cabecera-app{background:#0e1632!important;border-bottom:1px solid #1f2e5b}',
    'body.pm-oscuro .btn-azul{background:#2f4690;color:#fff} body.pm-oscuro .btn-gris{background:var(--d-head,#2c4180);color:var(--d-text,#ffffff)}',
    'body.pm-oscuro .btn-oro{color:#1a1200}',
    'body.pm-oscuro input,body.pm-oscuro select,body.pm-oscuro textarea{background:var(--d-input,#14224a);color:var(--d-text,#ffffff);border-color:var(--d-line2,#6a84d0)}',
    'body.pm-oscuro select option{background:var(--d-input,#14224a);color:var(--d-text,#ffffff)}',
    'body.pm-oscuro th:not(:is(.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk) *){background:var(--d-head,#2c4180);color:#dbe5ff} body.pm-oscuro tbody tr:hover:not(:is(.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk) *){background:var(--d-head,#2c4180)} body.pm-oscuro td:not(:is(.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk) *){border-color:var(--d-line,#5a74c0)}',
    'body.pm-oscuro .chips button{background:var(--d-input,#14224a);color:var(--d-text,#ffffff);border-color:var(--d-line2,#6a84d0)} body.pm-oscuro .chips button.act{background:#2f4690;color:#fff}',
    'body.pm-oscuro .tarjeta-contador,body.pm-oscuro .panel,body.pm-oscuro .dcard,body.pm-oscuro .acciones-top,body.pm-oscuro .modal{background:var(--d-card,#1d2d5c);border-color:var(--d-line,#5a74c0)}',
    'body.pm-oscuro .tarjeta-contador .valor,body.pm-oscuro .dcard h3,body.pm-oscuro .dash-top h2,body.pm-oscuro h2:not(:is(.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk) *),body.pm-oscuro h3:not(:is(.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk) *){color:#fff}',
    'body.pm-oscuro .d-sub,body.pm-oscuro .sub,body.pm-oscuro .etiqueta{color:var(--d-mute,#e6edff)}',
    'body.pm-oscuro .estado-conexion.ok{color:#6ee7b7}',
    /* tablero de SOAT */
    'body.pm-oscuro .svg-d .t-s{fill:var(--d-mute,#e6edff)} body.pm-oscuro .svg-d .t-v,body.pm-oscuro .svg-d .t-n,body.pm-oscuro .svg-d text.t-gn{fill:#fff} body.pm-oscuro .svg-d .grid{stroke:var(--d-line,#5a74c0)}',
    'body.pm-oscuro .svg-d .t-g{stroke:var(--d-card,#1d2d5c)}',
    'body.pm-oscuro .gauge-n{fill:#fff} body.pm-oscuro .gauge-s{fill:var(--d-mute,#e6edff)} body.pm-oscuro .dona-leg i[style*="#13223f"]{background:#6f8fe0!important} body.pm-oscuro .dona-leg b,body.pm-oscuro .dona-leg span{color:var(--d-text,#ffffff)} body.pm-oscuro .dona-leg .p{color:var(--d-mute,#e6edff)}',
    'body.pm-oscuro .svg-d [fill="#13223f"]{fill:#6f8fe0} body.pm-oscuro .svg-d [fill="#fff"]{fill:var(--d-card,#1d2d5c)}',
    'body.pm-oscuro .tipo-band,body.pm-oscuro .dash-top select,body.pm-oscuro .dcard .d-sel{background:var(--d-input,#14224a)}',
    /* tablero de Clientes OMS */
    'body.pm-oscuro .od-top h2{color:#fff} body.pm-oscuro .od-top label,body.pm-oscuro .od-fil label{color:var(--d-mute,#e6edff)}',
    'body.pm-oscuro .od-top select,body.pm-oscuro .od-fil select{background:var(--d-input,#14224a);color:var(--d-text,#ffffff);border-color:var(--d-line2,#6a84d0)}',
    'body.pm-oscuro .od-card{background:linear-gradient(180deg,var(--d-card2,#223565),#111a36);border-color:var(--d-line,#5a74c0);box-shadow:0 8px 24px rgba(0,0,0,.30)} body.pm-oscuro .od-card h3{color:#fff}',
    'body.pm-oscuro .od-sub,body.pm-oscuro .od-ayuda,body.pm-oscuro .od-mute,body.pm-oscuro .od-rk,body.pm-oscuro .od-rq,body.pm-oscuro .od-rq2,body.pm-oscuro .od-ts,body.pm-oscuro .od-leg2,body.pm-oscuro .od-leg .p,body.pm-oscuro .od-gs{color:var(--d-mute,#e6edff);fill:var(--d-mute,#e6edff)}',
    'body.pm-oscuro .od-tv,body.pm-oscuro .od-gn,body.pm-oscuro .od-tsa{fill:#fff!important} body.pm-oscuro .od-leg b,body.pm-oscuro .od-r b,body.pm-oscuro .od-rn{color:#fff}',
    'body.pm-oscuro .od-grid{stroke:var(--d-line,#5a74c0)} body.pm-oscuro .od-base{stroke:#3a4d85} body.pm-oscuro .od-tg{stroke:#111a36}',
    'body.pm-oscuro .od-parts div,body.pm-oscuro .od-tiles div{background:var(--d-head,#2c4180)} body.pm-oscuro .od-parts b,body.pm-oscuro .od-tiles b{color:#fff} body.pm-oscuro .od-parts span,body.pm-oscuro .od-tiles span{color:var(--d-mute,#e6edff)}',
    'body.pm-oscuro .od-rp,body.pm-oscuro .od-band{background:var(--d-input,#14224a)} body.pm-oscuro .od-rb[style*="#13223f"]{background-color:#6f8fe0!important}',
    'body.pm-oscuro .od-svg circle[fill="#fff"]{fill:var(--d-card,#1d2d5c)}',
    'body.pm-oscuro .od-svg circle[stroke="#13223f"]{stroke:#6f8fe0} body.pm-oscuro .od-leg i[style*="#13223f"]{background:#6f8fe0!important} body.pm-oscuro .svg-d circle[stroke="#13223f"]{stroke:#6f8fe0} body.pm-oscuro .d-leg i[style*="#13223f"]{background:#6f8fe0!important}',
    /* Comisiones, Cobros y precobros y Conciliación: fondos blancos que no son de impresión */
    'body.pm-oscuro .btn{background:#2f4690;color:#fff} body.pm-oscuro .btn.g{background:var(--d-head,#2c4180);color:var(--d-text,#ffffff)} body.pm-oscuro .btn.d{background:#d6a417;color:#13223f}',
    'body.pm-oscuro .tab{background:var(--d-card,#1d2d5c);border-color:var(--d-line,#5a74c0);color:#c9d6ff} body.pm-oscuro .tab.act,body.pm-oscuro .tab.on,body.pm-oscuro .tab.activo{background:#2f4690;color:#fff;border-color:#2f4690}',
    'body.pm-oscuro .drop{background:var(--d-input,#14224a);border-color:var(--d-line2,#6a84d0)} body.pm-oscuro .drop:hover,body.pm-oscuro .drop.on{background:#16224a} body.pm-oscuro .drop *{color:#c9d6ff}',
    'body.pm-oscuro .t,body.pm-oscuro .rcard,body.pm-oscuro .caso,body.pm-oscuro .mm-w,body.pm-oscuro .ficha-inline,body.pm-oscuro .persona,body.pm-oscuro .ficha,body.pm-oscuro .vcard,body.pm-oscuro .fdet,body.pm-oscuro .decision{background:var(--d-card,#1d2d5c);border-color:var(--d-line,#5a74c0);color:var(--d-text,#ffffff);box-shadow:none}',
    'body.pm-oscuro .caso.dec{background:#0f2a2a} body.pm-oscuro .rfrase{background:#16224a;color:#dbe5ff} body.pm-oscuro .titulo-lista,body.pm-oscuro .dato,body.pm-oscuro .persona th{background:var(--d-head,#2c4180);color:#dbe5ff;border-color:var(--d-line,#5a74c0)}',
    'body.pm-oscuro .busqueda input,body.pm-oscuro .mm-f select,body.pm-oscuro .pagos input.contrato{background:var(--d-input,#14224a);color:var(--d-text,#ffffff);border-color:var(--d-line2,#6a84d0)} body.pm-oscuro .pagos{background:#16224a;border-color:var(--d-line2,#6a84d0)}',
    'body.pm-oscuro .alerta,body.pm-oscuro .aviso,body.pm-oscuro .alr{background:#3a2a10;border-color:#7a5b00;color:#ffe4a3} body.pm-oscuro .alerta,body.pm-oscuro .alr{background:#3a1a1f;border-color:#7a2a35;color:#ffc9cf}',
    'body.pm-oscuro .panel{color:var(--d-text,#ffffff)} body.pm-oscuro .menos td,body.pm-oscuro .noenc td,body.pm-oscuro tr.alerta td{background:#2a1a22}',
    'body.pm-oscuro .callout.gris{background:var(--d-head,#2c4180);color:#c9d6ff} body.pm-oscuro .pago-botones button{background:var(--d-input,#14224a);color:#c9d6ff;border-color:var(--d-line2,#6a84d0)}',
    'body.pm-oscuro #hoja,body.pm-oscuro .inf,body.pm-oscuro .infk{background:#fff;color:#1f2430;--texto:#1f2430;--azul:#13223f}   /* los informes para imprimir siguen en blanco */',
    '#pmTemaBtn{position:fixed;left:14px;bottom:14px;z-index:9998;border:1px solid #c9d1e4;background:#fff;color:#13223f;border-radius:999px;padding:8px 14px;font:700 .82rem system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.2)}',
    'body.pm-oscuro #pmTemaBtn{background:var(--d-head,#2c4180);color:#fff;border-color:var(--d-line2,#6a84d0)}',
    'body.pm-oscuro .os-card:not(:is(.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk) *),body.pm-oscuro .modal .caja:not(:is(.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk) *){background:var(--d-card,#1d2d5c)!important;border-color:var(--d-line,#5a74c0)!important;color:var(--d-text,#ffffff)}',
    'body.pm-oscuro .otrosi-cob .oc{color:var(--d-text,#ffffff)} body.pm-oscuro .otrosi-cob .oc.on{background:#17304a!important;color:#fff!important;border-color:#2f6f57!important} body.pm-oscuro .otrosi-cob .oc .rd{color:#cfdcff!important}',
    'body.pm-oscuro #ccPanel{background:var(--d-card,#1d2d5c)!important;border-color:var(--d-line,#5a74c0)!important;border-left-color:#2f6f57!important} body.pm-oscuro #visor .barra{background:var(--d-card,#1d2d5c)!important;border-bottom-color:var(--d-line,#5a74c0)!important}',
    '@media print{#pmTemaBtn{display:none!important}}'
  ].join('\n');
  document.head.appendChild(css);
  function pal(){ try{ return localStorage.getItem('pm_paleta_oscuro')==='carbon'; }catch(e){ return false; } }
  function aplicar(o){ body.classList.toggle('pm-oscuro',o); body.classList.toggle('pal-carbon',pal()); if(window.dispatchEvent) setTimeout(function(){ window.dispatchEvent(new Event('resize')); },30); }
  window.addEventListener('message',function(ev){ var d=ev.data; if(d&&typeof d==='object'&&d.pmTema){ if(d.pmPaleta) body.classList.toggle('pal-carbon',d.pmPaleta==='carbon'); aplicar(d.pmTema==='oscuro'); if(d.pmPaleta) body.classList.toggle('pal-carbon',d.pmPaleta==='carbon'); } });
  window.addEventListener('storage',function(ev){ if(ev.key===K||ev.key==='pm_paleta_oscuro') aplicar(leer()); });
  aplicar(leer());
  if(enMarco){ try{ window.parent.postMessage({pmTemaPedir:true},'*'); }catch(e){} return; }   // dentro del CRM no hace falta botón propio: el menú lo cambia
  var b=document.createElement('button'); b.id='pmTemaBtn'; b.type='button'; b.title='Cambiar entre modo día y modo oscuro';
  function pintar(){ var o=body.classList.contains('pm-oscuro'); b.textContent=o?'Modo día':'Modo oscuro'; }
  b.addEventListener('click',function(){ var o=!body.classList.contains('pm-oscuro'); try{ localStorage.setItem(K,o?'oscuro':'claro'); }catch(e){} aplicar(o); pintar(); });
  body.appendChild(b); pintar();
})();

/* letra siempre legible: carga el revisor de contraste */
(function(){try{var me=document.currentScript&&document.currentScript.src;var u=me?me.replace(/tema_modulo\.js/,'contraste.js'):'../assets/contraste.js';var x=document.createElement('script');x.src=u;document.head.appendChild(x);}catch(e){}})();
(function(){try{var me=document.currentScript&&document.currentScript.src;var u=me?me.replace(/tema_modulo\.js/,'avisos.js'):'../assets/avisos.js';var x=document.createElement('script');x.src=u;document.head.appendChild(x);}catch(e){}})();

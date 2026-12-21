/* PROTECT MOTOS — Letra siempre legible (modo claro y modo oscuro).
   Revisa los textos de la pantalla y, si una letra queda casi del mismo color que su fondo,
   la cambia a blanco o azul marino para que se lea. No toca documentos para imprimir (contrato, cartas, informes),
   ni gráficas, ni fondos con degradado o imagen. Se vuelve a revisar solo cuando algo cambia en la pantalla. */
(function(){
  if(window.__pmContraste) return; window.__pmContraste=true;
  var MIN=3.6, CLARO='#ffffff', OSCURO='#13223f';
  var EXCL='.sheet,.doc-scroll,#carta,#vwDoc,#pCarta,#hoja,.inf,.infk,svg,canvas,[data-pm-sinct],#pmTemaBtn';
  var SALTAR=/^(SCRIPT|STYLE|NOSCRIPT|OPTION|OPTGROUP|HEAD|META|LINK|TITLE|BR|HR|IMG|SVG|CANVAS|IFRAME|PATH)$/;
  var tocados=[];
  function P(s){ var m=s&&s.match(/rgba?\(([^)]+)\)/); if(!m) return null; var a=m[1].split(',').map(parseFloat); return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}; }
  function Lum(c){ function f(v){ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); } return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
  function fondo(el){
    var caps=[], e=el; window.__pmBgEl=null;
    while(e&&e.nodeType===1){
      var cs=getComputedStyle(e);
      if(cs.backgroundImage&&cs.backgroundImage!=='none') return null;      /* degradado o imagen: no se toca */
      var c=P(cs.backgroundColor);
      if(c&&c.a>0){ if(!caps.length) window.__pmBgEl=e; caps.push(c); if(c.a>=1) break; }
      e=e.parentElement;
    }
    var base={r:255,g:255,b:255};
    var docBg=getComputedStyle(document.body).backgroundColor, bb=P(docBg); if(bb&&bb.a>0&&!caps.length) base={r:bb.r,g:bb.g,b:bb.b};
    for(var i=caps.length-1;i>=0;i--){ var k=caps[i]; base={r:k.r*k.a+base.r*(1-k.a),g:k.g*k.a+base.g*(1-k.a),b:k.b*k.a+base.b*(1-k.a)}; }
    return base;
  }
  function revisar(el){
    if(!el||el.nodeType!==1||SALTAR.test(el.tagName)) return;
    if(el.closest&&el.closest(EXCL)) return;
    var tiene=false, i, n;
    if(/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)){ if(/^(checkbox|radio|range|file|hidden|color)$/.test(el.type)) return; tiene=true; }
    else for(i=0;i<el.childNodes.length;i++){ n=el.childNodes[i]; if(n.nodeType===3&&n.nodeValue.trim().length>1){ tiene=true; break; } }
    if(!tiene) return;
    var cs=getComputedStyle(el);
    if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return;
    var r=el.getBoundingClientRect(); if(r.width<4||r.height<4) return;
    var fg=P(cs.color); if(!fg) return;
    var bg=fondo(el); if(!bg) return;
    var pe=window.__pmBgEl; if(pe&&pe!==document.body&&pe!==document.documentElement){ var pr=pe.getBoundingClientRect(); if(r.left<pr.left-2||r.right>pr.right+2||r.top<pr.top-2||r.bottom>pr.bottom+2) return; }   /* el texto se sale de la caja que le da el fondo: el fondo real es otro, no se toca */
    var fa=fg.a, f2={r:fg.r*fa+bg.r*(1-fa),g:fg.g*fa+bg.g*(1-fa),b:fg.b*fa+bg.b*(1-fa)};
    var l1=Lum(f2), l2=Lum(bg), cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
    if(cr>=MIN) return;
    if(el.dataset.pmC0===undefined) el.dataset.pmC0=el.style.getPropertyValue('color')+'|'+el.style.getPropertyPriority('color');
    el.style.setProperty('color', l2>0.4?OSCURO:CLARO, 'important');
    tocados.push(el);
  }
  function restaurar(){
    tocados.forEach(function(el){ var v=el.dataset.pmC0; if(v===undefined) return; var p=v.split('|'); if(p[0]) el.style.setProperty('color',p[0],p[1]||''); else el.style.removeProperty('color'); delete el.dataset.pmC0; });
    tocados=[];
  }
  function pasar(raiz, lote){
    var nodos=[raiz].concat([].slice.call((raiz.querySelectorAll?raiz.querySelectorAll('*'):[])));
    var k=0;
    (function trozo(){
      var fin=Math.min(k+lote,nodos.length);
      for(;k<fin;k++){ try{ revisar(nodos[k]); }catch(e){} }
      if(k<nodos.length) setTimeout(trozo,0);
    })();
  }
  var pend=[], timer=null;
  function programar(n){ pend.push(n); if(timer) return; timer=setTimeout(function(){ timer=null; var L=pend; pend=[]; var vistos=[]; L.forEach(function(x){ if(x&&x.nodeType===1&&vistos.indexOf(x)<0&&document.body.contains(x)){ vistos.push(x); pasar(x,500); } }); },350); }
  function todo(){ restaurar(); setTimeout(function(){ pasar(document.body,500); },60); }
  function iniciar(){
    todo(); setTimeout(todo,900); setTimeout(todo,2500);
    var mo=new MutationObserver(function(ms){
      var cambioTema=false;
      ms.forEach(function(m){
        if(m.type==='attributes'&&m.target===document.body&&m.attributeName==='class') cambioTema=true;
        else if(m.type==='attributes'){ if(m.target.dataset&&m.target.dataset.pmC0!==undefined&&m.attributeName==='style') return; programar(m.target); }
        else m.addedNodes.forEach(function(n){ if(n.nodeType===1) programar(n); else if(n.nodeType===3&&n.parentElement) programar(n.parentElement); });
      });
      if(cambioTema){ clearTimeout(window.__pmCtT); window.__pmCtT=setTimeout(todo,120); }
    });
    mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','style']});
  }
  if(document.readyState==='complete') iniciar(); else window.addEventListener('load',iniciar);
})();

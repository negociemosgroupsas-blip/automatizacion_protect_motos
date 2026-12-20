/* PROTECT MOTOS — Venta de un cliente recuperado (solo RC y/o asistencias, sin Protect Motos).
   La usan «Recuperación de clientes» y «Verificación bancaria».
   Hace, en orden y sin borrar nada: 1) busca los datos del cliente y de su moto en Seguimiento (por cédula);
   2) agrega una fila nueva en Seguimiento (Protect Motos en $0) y las filas de RC y/o AP; 3) registra la consignación en Pagos;
   4) (opcional) guarda la gestión «Recuperado» con la comisión de Kelli.
   Si algo falla se puede volver a guardar: contrato y pago repetidos se detectan y no se duplican. */
(function(w){
  function lsg(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
  function valorCO(t){t=String(t==null?'':t).replace(/[^0-9.,]/g,'');if(!t)return 0;if(/^\d{1,3}([.,]\d{3})+$/.test(t))t=t.replace(/[.,]/g,'');else if(/,\d{1,2}$/.test(t))t=t.replace(/\./g,'').replace(',','.');else t=t.replace(/,/g,'');return Number(t)||0}
  function pesos(n){return '$ '+Math.round(n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
  function llamarX(url,tok,params,cb){
    if(!url){cb({ok:false,sinUrl:true,error:'Falta la URL del conector. Pégala en «Conexiones».'});return}
    var n='pmVen'+Date.now()+Math.floor(Math.random()*1e4),s=document.createElement('script'),t;
    function fin(){clearTimeout(t);delete w[n];s.remove()}
    w[n]=function(r){fin();cb(r)};
    t=setTimeout(function(){if(w[n]){fin();cb({ok:false,error:'El conector tardó demasiado en responder.'})}},45000);
    s.onerror=function(){if(w[n]){fin();cb({ok:false,error:'No se pudo conectar. Revisa la URL en «Conexiones».'})}};
    s.onload=function(){if(w[n]){fin();cb({ok:false,error:'El conector no devolvió datos.'})}};
    var q='?';for(var k in params){q+=encodeURIComponent(k)+'='+encodeURIComponent(params[k])+'&'}
    s.src=url+(url.indexOf('?')<0?q:'&'+q.slice(1))+'token='+encodeURIComponent(tok)+'&callback='+n+'&_='+Date.now();
    document.head.appendChild(s);
  }
  function fSlash(iso){var p=String(iso||'').split('-');return p.length===3?(+p[2])+'/'+(+p[1])+'/'+p[0]:''}
  function fNac(iso){var p=String(iso||'').slice(0,10).split('-');return p.length===3?p[2]+'-'+p[1]+'-'+p[0]:''}
  function masAnio(iso){var p=iso.split('-');return (+p[0]+1)+'-'+p[1]+'-'+p[2]}
  function edadDe(iso){if(!iso)return '';var d=new Date(iso),t=new Date(),a=t.getFullYear()-d.getFullYear(),m=t.getMonth()-d.getMonth();if(m<0||(m===0&&t.getDate()<d.getDate()))a--;return a>=0?a:''}
  /* siguiente N° de contrato libre: 1563-R → 1563-R2 → 1563-R3… */
  function contratoSugerido(base,existentes){
    base=String(base||'').replace(/-R\d*$/i,'');if(!base)return '';
    var cs=(existentes||[]).map(function(c){return String(c||'').trim().toLowerCase()});
    for(var i=1;i<50;i++){var c=base+(i===1?'-R':'-R'+i);if(cs.indexOf(c.toLowerCase())<0)return c}return ''}
  /* contrato nuevo en secuencia: 1, 2, 3… (solo cuenta los números enteros chicos; los contratos normales de Protect son más grandes) */
  function contratoSiguiente(existentes){
    var cs={},mx=0;(existentes||[]).forEach(function(c){var t=String(c||'').trim().toLowerCase();cs[t]=1;if(/^\d{1,3}$/.test(t)&&+t<500&&+t>mx)mx=+t});
    var n=mx+1;while(cs[String(n)])n++;return String(n)}
  function asesorHTML(id,est){var N=w.PM_ASESORES||{},v={},h='<label style="font-size:.85rem;font-weight:700">Asesor que hizo la venta<select id="'+id+'" style="'+(est||'')+'">';
    Object.keys(N).forEach(function(k){var n=N[k];if(v[n])return;v[n]=1;var corto=(k==='NATALIA ALVAREZ'?'NATALIA':k).toLowerCase().replace(/(^|\s)\S/g,function(c){return c.toUpperCase()});h+='<option value="'+corto+'"'+(corto==='Kelli'?' selected':'')+'>'+n+'</option>'});
    return h+'</select></label>'}
  function validar(c){
    var rc=/RC/.test(c.producto),ap=/AP/.test(c.producto);
    if(!/^(RC \+ AP juntos|Solo RC|Solo AP)$/.test(c.producto))return 'Elija el producto: RC + AP juntos, Solo RC o Solo AP.';
    if(!String(c.contrato||'').trim())return 'Escriba el N° del contrato nuevo (por ejemplo 1563-R2). No puede ser uno que ya exista en Seguimiento.';
    if((c.existentes||[]).some(function(x){return String(x||'').trim().toLowerCase()===String(c.contrato).trim().toLowerCase()}))return 'El contrato «'+String(c.contrato).trim()+'» ya existe en Seguimiento. Escriba otro número.';
    if(!c.ini)return 'Elija la fecha de inicio.';
    if(rc&&!(valorCO(c.vRC)>0))return 'Escriba el valor de la RC.';
    if(ap&&!(valorCO(c.vAP)>0))return 'Escriba el valor de las asistencias.';
    if(!(valorCO(c.cons)>0))return 'Escriba el valor que consignó el cliente.';
    if(!c.fcons)return 'Elija la fecha de la consignación.';
    if(!String(c.cliente&&c.cliente.cedula||'').replace(/\D/g,''))return 'El cliente no tiene cédula registrada.';
    if(!String(c.cliente&&c.cliente.placa||'').trim())return 'Escriba la placa de la moto (la RC y las asistencias la necesitan).';
    return '';
  }
  function comprobanteHTML(id,est){return '<label style="font-size:.85rem;font-weight:700;display:block;margin-top:8px">Comprobante de la consignación (opcional)<input type="file" id="'+id+'" accept="image/*" style="'+(est||'')+'"></label>'+
    '<div id="'+id+'Zona" tabindex="0" style="margin-top:6px;border:2px dashed #9fb0d6;border-radius:10px;padding:14px;text-align:center;cursor:pointer;font-size:.88rem;color:#5f6f93;background:rgba(95,111,147,.08)">Haga clic aquí y pegue la captura con Ctrl + V</div>'+
    '<img id="'+id+'Img" alt="" style="display:none;max-width:100%;max-height:160px;margin-top:8px;border-radius:8px;border:1px solid #9fb0d6"><span id="'+id+'Ayuda" style="display:block;font-size:.78rem;color:#5f6f93;margin-top:4px"></span>'}
  /* Pegar la captura (Ctrl+V) en cualquier parte de la ventana abierta, igual que en Cobros */
  var PEGAR=[];
  function ponerArchivo(id,f){var inp=document.getElementById(id);if(!inp)return;
    try{var dt=new DataTransfer();dt.items.add(f);inp.files=dt.files}catch(x){}
    mostrar(id,f)}
  function mostrar(id,f){var im=document.getElementById(id+'Img'),ay=document.getElementById(id+'Ayuda');
    if(!f){if(im)im.style.display='none';if(ay)ay.textContent='';return}
    if(im){im.src=URL.createObjectURL(f);im.style.display='block'}if(ay)ay.textContent='Imagen lista: '+(f.name||'captura pegada')}
  function pegarComprobante(root,id){
    var inp=root.ownerDocument.getElementById(id),zona=document.getElementById(id+'Zona');
    if(inp)inp.addEventListener('change',function(){mostrar(id,this.files[0]||null)});
    if(zona)zona.addEventListener('click',function(){zona.focus();zona.style.borderColor='#1e3a8a'});
    PEGAR.push(id);
    if(!PEGAR.hecho){PEGAR.hecho=true;document.addEventListener('paste',function(e){
      var id2=null;for(var k=PEGAR.length-1;k>=0;k--){var el=document.getElementById(PEGAR[k]);if(el&&el.getClientRects().length){id2=PEGAR[k];break}}
      if(!id2)return;var it=(e.clipboardData&&e.clipboardData.items)||[];
      for(var i=0;i<it.length;i++){if(it[i].type&&it[i].type.indexOf('image/')===0){var f=it[i].getAsFile();if(f){e.preventDefault();ponerArchivo(id2,f)}return}}})}}
  function subirComprobante(archivo,datos,cb){
    var url=lsg('pm_cobros_url_conector')||lsg('pm_crm_url');if(!url){cb(null,'Falta la URL del conector.');return}
    if(archivo.size>8*1024*1024){cb(null,'La imagen es muy pesada (máximo 8 MB).');return}
    var L=new FileReader();L.onerror=function(){cb(null,'No se pudo leer el archivo.')};
    L.onload=function(){var b64=String(L.result).split(',')[1]||'';
      fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({token:'PM-COBROS-2026',action:'subirComprobante',conRc:!!datos.conRc,contrato:datos.contrato,cedula:datos.cedula,cliente:datos.cliente,cuota:'1',fecha:datos.fecha,nombreArchivo:archivo.name,tipoMime:archivo.type||'image/jpeg',datosBase64:b64})})
        .then(function(r){return r.json()}).then(function(d){d&&d.ok?cb(d.url):cb(null,(d&&d.error)||'El conector rechazó la imagen.')}).catch(function(e){cb(null,String(e&&e.message||e))})};
    L.readAsDataURL(archivo)}
  function registrar(c,avisar,fallar,listo){
    if(c.archivo&&!c._urlComp){avisar('Subiendo el comprobante…');subirComprobante(c.archivo,{contrato:c.contrato,cedula:(c.cliente&&c.cliente.cedula)||'',cliente:(c.cliente&&c.cliente.cliente)||'',fecha:c.fcons,conRc:/RC/.test(c.producto||'')},function(u,er){if(!u){fallar('No se pudo subir el comprobante: '+er+'. No se guardó nada. Quite la foto y guarde sin ella, o intente de nuevo.');return}c._urlComp=u;registrar(c,avisar,fallar,listo)});return}
    var o=c.cliente||{},pr=c.producto,rc=/RC/.test(pr),ap=/AP/.test(pr),contrato=String(c.contrato).trim(),ini=c.ini,fin=masAnio(ini),
      vRC=rc?Math.round(valorCO(c.vRC)):0,vAP=ap?Math.round(valorCO(c.vAP)):0,cons=Math.round(valorCO(c.cons)),fcons=c.fcons,
      MES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'],mes=MES[+ini.split('-')[1]-1],anio=ini.split('-')[0],
      urlG=c.urlG||lsg('pm_gsurl')||lsg('pm_crm_url'),tokG='PM-9K3ZQ-2026',urlC=c.urlCRM||lsg('pm_crm_url'),tokC=c.tokCRM||lsg('pm_crm_token')||'PM-CRM-2026',avisos=[];
    function crm(p,cb){llamarX(urlC,tokC,p,cb)}
    c.moto=c.moto||o.moto||{};
    avisar('Buscando los datos del cliente en Seguimiento…');
    llamarX(urlG,tokG,{action:'contrato_buscar',q:o.cedula},function(b){
      var fila=0;if(b&&b.ok&&b.resultados&&b.resultados.length){var ced=String(o.cedula||'').replace(/\D/g,'');b.resultados.forEach(function(x){if(!fila&&String(x.cedula||'').replace(/\D/g,'')===ced)fila=x.fila})}
      var seguir=function(T){
        var R=T&&T.row?T.row.slice():null,C=T&&T.rc?T.rc.slice():null,A=T&&T.ap?T.ap.slice():null;
        if(!R){R=[];for(var i=0;i<46;i++)R.push('');R[3]='CC';R[4]=o.cedula||'';R[5]=fNac(o.fechaNacISO);R[7]=o.cliente||'';R[12]=o.placa||'';R[30]=o.celular||'';R[31]=o.correo||'';R[32]=o.direccion||'';avisos.push('no se encontraron los datos de la moto en Seguimiento: complete modelo, motor y chasis')}
        while(R.length<46)R.push('');
        var nac=fNac(o.fechaNacISO)||String(R[5]||'');
        var ASE=String(c.asesor||'Kelli').trim(),ASEU=(w.pmAsesorBase?w.pmAsesorBase(ASE):ASE.toUpperCase());
        R[0]=rc&&ap?'RECUPERACIÓN RC+AP':rc?'RECUPERACIÓN RC':'RECUPERACIÓN AP';R[1]=ASE;R[2]='0';R[5]=nac;R[6]=edadDe(o.fechaNacISO)||R[6];R[8]=mes;R[9]=anio;R[10]=fSlash(ini);R[11]=fSlash(fin);R[13]=contrato;
        R[14]='0';R[15]='';R[16]=0;R[12]=o.placa||R[12]||'';R[17]='Promoción';R[18]=(w.PM_RECUP&&w.PM_RECUP.tarifas[pr])||(rc&&ap?20000:10000);R[19]='CONTADO';R[20]=rc?'SI':'NO';R[21]=rc?vRC:'';R[22]=ap?'SI':'NO';R[23]=ap?'Completo':'';R[24]=ap?'KELLI':'';R[25]=ap?vAP:'';
        for(var j=34;j<=39;j++)R[j]='';R[40]=rc?'':'N/A';R[41]=ap?'':'N/A';R[42]='';R[43]='ACTIVO';R[44]='Contado';R[45]='';
        var q={action:'save',rc:rc?'SI':'NO',ap:ap?'SI':'NO',row:JSON.stringify(R)};
        var tit=String(R[7]||o.cliente||''),w2=tit.trim().split(/\s+/).filter(Boolean),n1=w2.length>2?w2.slice(0,w2.length-2).join(' '):(w2[0]||''),a1=w2.length>2?w2[w2.length-2]:(w2[1]||''),a2=w2.length>2?w2[w2.length-1]:'';
        if(rc){var RCr=C||[];while(RCr.length<27)RCr.push('');
          if(!C){RCr[4]=tit;RCr[5]=R[3];RCr[6]=R[4];RCr[7]=nac;RCr[10]=R[32];RCr[11]=R[30];RCr[15]=R[12];RCr[23]=R[29]||'';RCr[24]='SI';}
          var mt=Object.assign({placa:o.placa||''},c.moto||{});[[15,'placa'],[12,'ciudad'],[13,'sexo'],[14,'fasecolda'],[16,'modelo'],[17,'motor'],[18,'chasis'],[19,'color'],[20,'cilindraje']].forEach(function(p){if(mt[p[1]]&&!String(RCr[p[0]]||'').trim())RCr[p[0]]=mt[p[1]]});
          var fal=[[12,'ciudad'],[13,'sexo'],[14,'Fasecolda'],[16,'modelo'],[17,'motor'],[18,'chasis'],[19,'color']].filter(function(p){return !String(RCr[p[0]]||'').trim()}).map(function(p){return p[1]});if(fal.length)avisos.push('en la hoja de RC quedaron vacíos: '+fal.join(', '));
          RCr[0]='';RCr[2]=anio;RCr[3]=mes.toUpperCase();RCr[8]=fSlash(ini);RCr[9]=fSlash(fin);RCr[25]=ap?'SI':'NO';q.rcRow=JSON.stringify(RCr)}
        if(ap){var APr=A||[];while(APr.length<29)APr.push('');
          if(!A){APr[3]=a1;APr[4]=a2;APr[5]=n1;APr[6]=nac;APr[7]=(C&&C[13])||((c.moto&&c.moto.sexo)||'');APr[8]=R[3];APr[9]=R[4];APr[19]='PLAN_1_OP_2 MUERTE ACCIDENTAL-PLAN 47000';APr[20]=R[12]}
          APr[10]=fSlash(ini);APr[11]=fSlash(fin);APr[22]=ASE.toUpperCase();if(!String(APr[20]||'').trim())APr[20]=R[12];APr[23]=mes;APr[24]=anio;q.apRow=JSON.stringify(APr)}
        avisar('Guardando en Seguimiento…');
        llamarX(urlG,tokG,q,function(r){
          if(!r||!r.ok){fallar('No se pudo guardar en Seguimiento: '+((r&&r.error)||'sin respuesta')+'. No se guardó nada más: puede intentarlo de nuevo.');return}
          var hecho=r.duplicado?'El contrato ya estaba en Seguimiento (fila '+r.fila+').':'Guardado en Seguimiento (fila '+r.fila+(r.fila2?' · RC fila '+r.fila2:'')+(r.fila3?' · asistencias fila '+r.fila3:'')+').';
          if(r.rcError)avisos.push('RC no se guardó: '+r.rcError);if(r.apError)avisos.push('asistencias no se guardó: '+r.apError);
          avisar(hecho+' Registrando la consignación…');
          crm({action:'banco_pago_manual',fecha:fcons,valor:String(cons),contrato:contrato,cedula:o.cedula||'',cliente:o.cliente||'',cuota:'1',nota:'Venta recuperada · '+pr+' · Concepto: '+pr+(c._urlComp?' · Comprobante: '+c._urlComp:'')},function(p){
            if(!p||!p.ok){fallar(hecho+' Pero la consignación NO se registró: '+((p&&p.error)||'sin respuesta')+'. Vuelva a guardar: lo ya hecho no se repite.');return}
            var fin2=function(extra){listo(hecho+' '+(p.repetido?'La consignación ya estaba en Pagos.':'Consignación registrada en Pagos ('+pesos(cons)+').')+(extra||'')+(avisos.length?' Ojo: '+avisos.join('; ')+'.':''),{repetido:!!p.repetido,contrato:contrato,valor:cons,fecha:fcons})};
            if(!c.gestion){fin2();return}
            var ced2=String(o.cedula||'').replace(/\D/g,''),tar=(w.PM_RECUP&&w.PM_RECUP.tarifas[pr])||0;
            avisar('Guardando la comisión de Kelli…');
            crm({action:'recup_guardar',tipo:'gestion',clave:ced2?('c'+ced2):'',cliente:o.cliente||'',cedula:o.cedula||'',celular:o.celular||'',placa:o.placa||'',resultado:'Recuperado',motivo:'',proximo:(function(){var d=new Date(ini+'T12:00:00');d.setFullYear(d.getFullYear()+1);d.setDate(d.getDate()-8);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)})(),valor:String(cons),producto:pr,vendedor:ASEU,comision:String(tar||''),nota:c.notaGestion||'Venta registrada desde Verificación bancaria',por:lsg('pm_cobros_registrado_por')},function(g){
              fin2(g&&g.ok?' Comisión de Kelli guardada.':' (La comisión de Kelli NO se guardó: márquelo «Recuperado» en Recuperación.)')})})})};
      var nm=function(x){return String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim().toUpperCase()};
      var sinCed=function(cb){if(fila||!o.cliente||String(o.cliente).length<3){cb();return}llamarX(urlG,tokG,{action:'contrato_buscar',q:o.cliente},function(b2){if(b2&&b2.ok&&b2.resultados)b2.resultados.forEach(function(x){if(!fila&&nm(x.titular)===nm(o.cliente))fila=x.fila});cb()})};
      sinCed(function(){if(fila)llamarX(urlG,tokG,{action:'contrato_traer',fila:fila},function(T){seguir(T&&T.ok?T:null)});else seguir(null)})})
  }
  var MC=[['Ciu','ciudad','Ciudad'],['Sex','sexo','Sexo (M o F)'],['Fas','fasecolda','Código Fasecolda'],['Mod','modelo','Modelo (año)'],['Mot','motor','N° de motor'],['Cha','chasis','N° de chasis'],['Col','color','Color'],['Cil','cilindraje','Cilindraje']];
  function motoHTML(pref,est){return '<details style="margin-top:8px" open><summary style="cursor:pointer;font-weight:700;font-size:.85rem">Datos de la moto para las hojas de RC y asistencias (los que sepa)</summary><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:6px">'+MC.map(function(m){return '<label style="font-size:.85rem;font-weight:700">'+m[2]+'<input type="text" id="'+pref+m[0]+'" style="'+(est||'')+'"></label>'}).join('')+'</div></details>'}
  function leerMoto(root,pref){var o={};MC.forEach(function(m){var e=root.querySelector('#'+pref+m[0]);o[m[1]]=e?e.value.trim():''});return o}
  w.PM_VENTA={comprobanteHTML:comprobanteHTML,pegarComprobante:pegarComprobante,contratoSiguiente:contratoSiguiente,asesorHTML:asesorHTML,motoHTML:motoHTML,leerMoto:leerMoto,registrar:registrar,validar:validar,contratoSugerido:contratoSugerido,valorCO:valorCO};
})(window);

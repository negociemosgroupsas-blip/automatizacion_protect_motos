/* PROTOTIPO — Dashboard v3: un tipo de gráfica distinto según lo que se muestra, títulos claros, letra del CRM (Lato) y paleta de tablero profesional. */
(function(w){
  'use strict';
  var MES=['E','F','M','A','M','J','J','A','S','O','N','D'],MESL=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  var BL='#3a5ba9',BL2='#13223f',TE='#2a9d8f',AM='#d4a017',SL='#94a3b8',RJ='#ef6a6a',NV='#13223f';
  var Y=null,timer=null,montado=false,FIRMA='',uid=0;
  function $(i){return document.getElementById(i)}
  function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function corto(n){return '$ '+Math.round(n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
  function ceros(){var a=[],i;for(i=0;i<12;i++)a.push(0);return a}
  function suma(a){return a.reduce(function(p,q){return p+q},0)}
  var CSS='\
#v-dashboard{overflow:auto;padding:24px 28px 44px;--cd:#111c3a;--bd:rgba(148,170,230,.16);--tx:#eaf0ff;--sb:#9db0dc;--gl:rgba(148,170,230,.16);--sh:0 10px 28px rgba(2,6,20,.35);background:#0b1226;color:var(--tx)}\
body.inicio-claro #v-dashboard{--cd:#ffffff;--bd:#e2e8f3;--tx:#12203f;--sb:#64748b;--gl:rgba(100,116,139,.18);--sh:0 6px 20px rgba(30,58,138,.07);background:#f1f4f9}\
#v-dashboard .d-top{display:flex;align-items:center;gap:14px;margin-bottom:18px}\
#v-dashboard .d-top h1{margin:0;font-size:1.7rem;color:var(--tx)} #v-dashboard .d-top .pt{width:9px;height:9px;border-radius:50%;background:'+TE+';box-shadow:0 0 0 5px rgba(20,184,166,.22)}\
#v-dashboard .d-top select{margin-left:auto;background:var(--cd);color:var(--tx);border:1px solid var(--bd);border-radius:10px;padding:9px 16px;font-size:.95rem}\
#v-dashboard .d-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px}\
#v-dashboard .d-c{background:var(--cd);border:1px solid var(--bd);border-radius:16px;padding:16px 18px 14px;box-shadow:var(--sh);min-width:0}\
#v-dashboard .hd{display:flex;align-items:center;gap:10px;margin-bottom:10px}\
#v-dashboard .hd h3{margin:0;font-size:.98rem;color:var(--tx);font-weight:700;letter-spacing:.1px}\
#v-dashboard .hd .bar{width:4px;height:18px;border-radius:3px;background:var(--ac,'+BL+')}\
#v-dashboard .hd .tt{margin-left:auto;font-size:.82rem;font-weight:700;color:var(--ac,'+BL+');background:var(--bg2,rgba(59,130,246,.12));padding:4px 11px;border-radius:999px;white-space:nowrap}\
#v-dashboard .s3{grid-column:span 3} #v-dashboard .s4{grid-column:span 4} #v-dashboard .s5{grid-column:span 5} #v-dashboard .s6{grid-column:span 6} #v-dashboard .s7{grid-column:span 7} #v-dashboard .s8{grid-column:span 8} #v-dashboard .s12{grid-column:span 12}\
@media(max-width:1200px){#v-dashboard .s3,#v-dashboard .s4,#v-dashboard .s5{grid-column:span 6} #v-dashboard .s6,#v-dashboard .s7,#v-dashboard .s8{grid-column:span 12}}\
@media(max-width:700px){#v-dashboard .d-grid>*{grid-column:span 12!important}}\
#v-dashboard .k-n{display:flex;align-items:flex-end;justify-content:space-between;gap:8px}\
#v-dashboard .k-n b{font-size:1.45rem;line-height:1;font-weight:700;letter-spacing:-.4px} #v-dashboard .k-s{font-size:.74rem;color:var(--sb);margin-top:4px}\
#v-dashboard .dl{font-size:.74rem;font-weight:700;border-radius:999px;padding:4px 9px;white-space:nowrap} #v-dashboard .dl.up{color:#0f766e;background:rgba(20,184,166,.16)} #v-dashboard .dl.dn{color:#b91c1c;background:rgba(239,106,106,.18)}\
body:not(.inicio-claro) #v-dashboard .dl.up{color:#5eead4} body:not(.inicio-claro) #v-dashboard .dl.dn{color:#fca5a5}\
#v-dashboard svg.ch{display:block;width:100%;height:auto;overflow:visible} #v-dashboard svg text{fill:var(--sb);font-family:inherit}\
#v-dashboard .ley{display:flex;gap:16px;flex-wrap:wrap;font-size:.76rem;color:var(--sb);margin:0 0 4px} #v-dashboard .ley i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px} #v-dashboard .ley i.l{height:3px;width:16px;border-radius:2px;vertical-align:3px}\
#v-dashboard .ring{display:flex;align-items:center;justify-content:center;gap:20px;padding:6px 0} #v-dashboard .ring svg{width:150px;height:150px;flex:none}\
#v-dashboard .lg{display:flex;flex-direction:column;gap:9px;font-size:.84rem;color:var(--sb)} #v-dashboard .lg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px} #v-dashboard .lg b{color:var(--tx);margin-left:6px;font-size:.98rem}\
#v-dashboard .rk{display:flex;flex-direction:column;gap:11px;margin-top:4px} #v-dashboard .rk div.f{display:grid;grid-template-columns:96px 1fr 34px;align-items:center;gap:10px;font-size:.84rem}\
#v-dashboard .rk .nm{color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600} #v-dashboard .rk .br{height:11px;background:var(--gl);border-radius:6px;overflow:hidden} #v-dashboard .rk .br i{display:block;height:100%;border-radius:6px} #v-dashboard .rk b{text-align:right;color:var(--tx)}\
#v-dashboard .seg{display:flex;height:22px;border-radius:11px;overflow:hidden;margin:10px 0 14px;background:var(--gl)} #v-dashboard .seg i{display:block;height:100%}\
#v-dashboard .sg-l{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center} #v-dashboard .sg-l div{background:var(--gl);border-radius:10px;padding:9px 4px} #v-dashboard .sg-l b{display:block;font-size:1.25rem;color:var(--tx)} #v-dashboard .sg-l span{font-size:.74rem;color:var(--sb)}\
#v-dashboard{--a1:#6aa9ff;--a2:#fdc33e;--a3:#4fd1a5;--a4:#ff7a90;--vc:#2a3f7a}\
body.inicio-claro #v-dashboard{--a1:#1e3a8a;--a2:#d6a417;--a3:#2f6f57;--a4:#9b2c3f;--vc:#e1e7f2}\
#v-dashboard .n-c{background:var(--cd);border:1px solid var(--bd);border-radius:14px;display:flex;flex-direction:column;min-width:0;overflow:hidden;min-height:250px}\
#v-dashboard .n-c h3{margin:0;font-size:.82rem;text-transform:uppercase;letter-spacing:.4px;text-align:center;padding:10px 14px;color:var(--tx);background:var(--gl);border-bottom:1px solid var(--bd)}\
#v-dashboard .n-b{flex:1;padding:12px 16px 14px;display:flex;flex-direction:column;justify-content:center;align-items:stretch;color:var(--tx)}\
#v-dashboard .n3{grid-column:span 3}#v-dashboard .n4{grid-column:span 3}#v-dashboard .n5{grid-column:span 6}\
#v-dashboard .f1{min-height:290px}#v-dashboard .f2{min-height:250px}\
@media(max-width:1200px){#v-dashboard .n3,#v-dashboard .n4{grid-column:span 6}#v-dashboard .n5{grid-column:span 12}}@media(max-width:700px){#v-dashboard .n-c{grid-column:span 12!important}}\
#v-dashboard .n-b svg{display:block;width:100%;height:auto}#v-dashboard .n-b svg text{fill:var(--sb)}\
#v-dashboard .n-b .vac{color:var(--sb);text-align:center}\
#v-dashboard .n-big{font-size:2.1rem;font-weight:700;text-align:center;line-height:1.1}\
#v-dashboard .n-g{max-height:150px;margin:2px auto 0}#v-dashboard .n-sub{text-align:center;font-size:.8rem;color:var(--sb);margin-top:4px}\
#v-dashboard .n-par{display:flex;justify-content:center;gap:40px;font-size:1.3rem}\
#v-dashboard .z-r{stroke:var(--a4)}#v-dashboard .z-a{stroke:var(--a2)}#v-dashboard .z-g{stroke:var(--a3)}#v-dashboard .nd{fill:var(--tx)}\
#v-dashboard .gl{stroke:var(--gl);stroke-width:1}#v-dashboard .f1{}\
#v-dashboard rect.f1{fill:var(--a1)}#v-dashboard .s1{stroke:var(--a1)}#v-dashboard .s2{stroke:var(--a2)}#v-dashboard .s4{stroke:var(--a4)}#v-dashboard .sg{stroke:var(--vc)}\
#v-dashboard circle.pt{fill:var(--cd);stroke-width:2}\
#v-dashboard .n-leg{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;font-size:.76rem;color:var(--sb);margin-top:4px}#v-dashboard .n-leg i{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:5px;vertical-align:-1px}\
#v-dashboard .b1{background:var(--a1);fill:var(--a1)}#v-dashboard .b2{background:var(--a2)}#v-dashboard .b3{background:var(--a3)}#v-dashboard .b4{background:var(--a4)}\
#v-dashboard .n-top{display:flex;flex-direction:column;gap:12px}#v-dashboard .n-top>div,#v-dashboard .n-fun>div{display:flex;align-items:center;gap:10px;font-size:.82rem}\
#v-dashboard .nm{width:78px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;color:var(--tx)}\
#v-dashboard .tr{flex:1}#v-dashboard .bb{background:var(--a1);color:#fff;font-size:.74rem;text-align:right;padding:4px 8px;border-radius:3px;font-weight:700}\
#v-dashboard .n-cils{display:flex;justify-content:space-around;align-items:center}#v-dashboard .n-cil{text-align:center;font-size:.82rem}#v-dashboard .n-cil svg{width:84px;margin:0 auto}\
#v-dashboard .vc{fill:var(--vc)}#v-dashboard .c1{fill:var(--a1)}#v-dashboard .c2{fill:var(--a2)}#v-dashboard .tp{filter:brightness(1.2)}#v-dashboard .n-cil text.bl{fill:#13223f!important}#v-dashboard .n-cil text.bl.w{fill:#fff!important}body:not(.inicio-claro) #v-dashboard .n-cil text.bl.w{fill:#0b1226!important}\
#v-dashboard .n-r{width:170px!important;margin:0 auto}#v-dashboard .n-r text.bl2{fill:var(--tx)!important}\
#v-dashboard .n-fun{display:flex;flex-direction:column;gap:12px}#v-dashboard .n-fun .tr{display:flex;justify-content:center}\
#v-dashboard .fb{color:#fff;text-align:center;padding:8px 4px;font-weight:700;clip-path:polygon(0 0,100% 0,96% 100%,4% 100%)}#v-dashboard .fb.b3,#v-dashboard .fb.b1,#v-dashboard .fb.b4{color:#fff}\
body:not(.inicio-claro) #v-dashboard .fb.b1,body:not(.inicio-claro) #v-dashboard .bb,body:not(.inicio-claro) #v-dashboard .fb.b3,body:not(.inicio-claro) #v-dashboard .fb.b4{color:#0b1226}\
#v-dashboard .vac{display:grid;place-items:center;color:var(--sb);min-height:110px}';
  function curva(pts){if(pts.length<2)return '';var d='M'+pts[0][0]+','+pts[0][1];for(var i=0;i<pts.length-1;i++){var p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;d+=' C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+','+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+' '+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+','+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+' '+p2[0]+','+p2[1]}return d}
  var EJE={l:10,r:10,t:22,b:24};
  function base(W,H,mAct,max){var iw=W-EJE.l-EJE.r,ih=H-EJE.t-EJE.b,o='',q,i;for(q=0;q<=3;q++){var yy=EJE.t+ih*q/3;o+='<line x1="'+EJE.l+'" x2="'+(W-EJE.r)+'" y1="'+yy+'" y2="'+yy+'" stroke="var(--gl)" stroke-width="1"'+(q<3?' stroke-dasharray="3 4"':'')+'/>'}
    for(i=0;i<12;i++)o+='<text x="'+(EJE.l+iw*(i+.5)/12)+'" y="'+(H-7)+'" font-size="11" text-anchor="middle"'+(i===mAct?' style="fill:var(--tx);font-weight:700"':'')+'>'+MES[i]+'</text>';return {o:o,iw:iw,ih:ih}}
  function yv(v,max,ih){return Math.round(EJE.t+ih-(v/max)*ih)}
  /* 1) columnas apiladas (contado + financiado) con el total encima */
  function apiladas(a,b,ca,cb,W,H,mAct){var max=1,i;for(i=0;i<12;i++)max=Math.max(max,a[i]+b[i]);max*=1.12;var g=base(W,H,mAct),o=g.o,bw=Math.min(34,g.iw/12*.62);
    for(i=0;i<12;i++){var x=EJE.l+g.iw*(i+.5)/12-bw/2,ya=yv(a[i],max,g.ih),yb=yv(a[i]+b[i],max,g.ih);if(a[i])o+='<rect x="'+x+'" y="'+ya+'" width="'+bw+'" height="'+(EJE.t+g.ih-ya)+'" fill="'+ca+'"/>';if(b[i])o+='<rect x="'+x+'" y="'+yb+'" width="'+bw+'" height="'+(ya-yb)+'" rx="'+(a[i]?0:5)+'" fill="'+cb+'"/>';if(a[i]+b[i])o+='<text x="'+(x+bw/2)+'" y="'+(yb-6)+'" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--tx)">'+(a[i]+b[i])+'</text>'}
    return '<svg class="ch" viewBox="0 0 '+W+' '+H+'">'+o+'</svg>'}
  /* 2) área suave (flujo continuo) */
  function area(v,c,W,H,mAct,f){var max=Math.max.apply(null,v.concat([1]))*1.15,g=base(W,H,mAct),id='a'+(++uid),last=-1,i,mx=0;v.forEach(function(x,k){if(x>0)last=k;if(x>v[mx])mx=k});
    var pts=v.map(function(x,k){return [Math.round(EJE.l+g.iw*(k+.5)/12),yv(x,max,g.ih)]}),P=last>=0?pts.slice(0,last+1):[];if(P.length<2)return '<div class="vac">—</div>';
    var d=curva(P),o=g.o+'<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+c+'" stop-opacity=".4"/><stop offset="100%" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs><path d="'+d+' L'+P[P.length-1][0]+','+(EJE.t+g.ih)+' L'+P[0][0]+','+(EJE.t+g.ih)+' Z" fill="url(#'+id+')"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2.8" stroke-linecap="round"/>';
    [mx,last].forEach(function(k,j){if(j&&(k===mx||last-mx<2))return;o+='<circle cx="'+pts[k][0]+'" cy="'+pts[k][1]+'" r="4" fill="var(--cd)" stroke="'+c+'" stroke-width="2.4"/><text x="'+pts[k][0]+'" y="'+(pts[k][1]-10)+'" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--tx)">'+f(v[k])+'</text>'});
    return '<svg class="ch" viewBox="0 0 '+W+' '+H+'">'+o+'</svg>'}
  /* 3) combo: columnas + línea acumulada o línea de otra serie (eje propio) */
  function combo(bars,line,cb,cl,W,H,mAct,fb,fl){var max=Math.max.apply(null,bars.concat([1]))*1.2,mx2=Math.max.apply(null,line.concat([1]))*1.12,g=base(W,H,mAct),o=g.o,bw=Math.min(30,g.iw/12*.58),i,pts=[],last=-1;
    var ult=-1,mxi=0;bars.forEach(function(x,k){if(x>0)ult=k;if(x>bars[mxi])mxi=k});
    for(i=0;i<12;i++){var x=EJE.l+g.iw*(i+.5)/12;if(bars[i]){var y=yv(bars[i],max,g.ih);o+='<rect x="'+(x-bw/2)+'" y="'+y+'" width="'+bw+'" height="'+(EJE.t+g.ih-y)+'" rx="5" fill="'+cb+'" opacity=".9"/>'+''}if(line[i]>0)last=i;pts.push([Math.round(x),yv(line[i],mx2,g.ih)])}
    var P=last>=0?pts.slice(0,last+1):[];if(P.length>1)o+='<path d="'+curva(P)+'" fill="none" stroke="'+cl+'" stroke-width="2.8" stroke-linecap="round"/>';P.forEach(function(p,k){if(line[k]>0&&(k===last||k===0))o+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="var(--cd)" stroke="'+cl+'" stroke-width="2.4"/>'});
    return '<svg class="ch" viewBox="0 0 '+W+' '+H+'">'+o+'</svg>'}
  /* 4) palitos con círculo (lollipop) */
  function palitos(v,c,W,H,mAct){var max=Math.max.apply(null,v.concat([1]))*1.25,g=base(W,H,mAct),o=g.o,i;for(i=0;i<12;i++){if(!v[i])continue;var x=EJE.l+g.iw*(i+.5)/12,y=yv(v[i],max,g.ih);o+='<line x1="'+x+'" x2="'+x+'" y1="'+(EJE.t+g.ih)+'" y2="'+y+'" stroke="'+c+'" stroke-width="3" stroke-linecap="round" opacity=".45"/><circle cx="'+x+'" cy="'+y+'" r="6.5" fill="'+c+'"/><text x="'+x+'" y="'+(y-11)+'" font-size="11" font-weight="700" text-anchor="middle" style="fill:var(--tx)">'+v[i]+'</text>'}
    return '<svg class="ch" viewBox="0 0 '+W+' '+H+'">'+o+'</svg>'}
  /* 5) escalera acumulada (step) */
  function escalera(v,c,W,H,mAct){var acc=0,cum=v.map(function(x){acc+=x;return acc}),max=Math.max(acc,1)*1.15,g=base(W,H,mAct),id='e'+(++uid),last=-1,i;v.forEach(function(x,k){if(x>0)last=k});if(last<0)return '<div class="vac">—</div>';
    var d='',x0=EJE.l,y0;for(i=0;i<=last;i++){var xa=EJE.l+g.iw*i/12,xb=EJE.l+g.iw*(i+1)/12,y=yv(cum[i],max,g.ih);d+=(i?' L'+xa+','+y:'M'+xa+','+y)+' L'+xb+','+y}
    var xe=EJE.l+g.iw*(last+1)/12;var o=g.o+'<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+c+'" stop-opacity=".35"/><stop offset="100%" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs><path d="'+d+' L'+xe+','+(EJE.t+g.ih)+' L'+EJE.l+','+(EJE.t+g.ih)+' Z" fill="url(#'+id+')"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2.8" stroke-linejoin="round"/><text x="'+xe+'" y="'+(yv(cum[last],max,g.ih)-8)+'" font-size="11" font-weight="700" text-anchor="end" style="fill:var(--tx)">'+cum[last]+'</text>';
    return '<svg class="ch" viewBox="0 0 '+W+' '+H+'">'+o+'</svg>'}
  /* 6) aro, medidor y barra 100 % */
  function aro(partes,centro){var t=suma(partes.map(function(p){return p.v}));if(!t)return '<div class="vac">—</div>';var R=56,C=2*Math.PI*R,acc=0,s='<svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="'+R+'" fill="none" stroke="var(--gl)" stroke-width="16"/>';
    partes.forEach(function(p){var len=p.v/t*C;s+='<circle cx="75" cy="75" r="'+R+'" fill="none" stroke="'+p.c+'" stroke-width="16" stroke-dasharray="'+Math.max(0,len-2)+' '+(C-len+2)+'" stroke-dashoffset="'+(-acc)+'" transform="rotate(-90 75 75)"/>';acc+=len});
    return '<div class="ring">'+s+'<text x="75" y="83" font-size="26" font-weight="700" text-anchor="middle" style="fill:var(--tx)">'+centro+'</text></svg><div class="lg">'+partes.map(function(p){return '<span><i style="background:'+p.c+'"></i>'+esc(p.n)+'<b>'+p.v+'</b></span>'}).join('')+'</div></div>'}
  function gauge(pct,txt,sub){var R=62,L=Math.PI*R,v=Math.min(100,pct)/100*L;return '<div style="text-align:center;padding:10px 0 4px"><svg viewBox="0 0 160 100" style="width:80%;max-width:250px"><path d="M18,88 A62,62 0 0 1 142,88" fill="none" stroke="var(--gl)" stroke-width="15" stroke-linecap="round"/><path d="M18,88 A62,62 0 0 1 142,88" fill="none" stroke="'+TE+'" stroke-width="15" stroke-linecap="round" stroke-dasharray="'+v+' '+L+'"/><text x="80" y="76" font-size="30" font-weight="700" text-anchor="middle" style="fill:var(--tx)">'+pct+'%</text><text x="80" y="96" font-size="11" text-anchor="middle">'+sub+'</text></svg></div>'}
  function segmentos(partes){var t=suma(partes.map(function(p){return p.v}));if(!t)return '<div class="vac">—</div>';return '<div class="seg">'+partes.map(function(p){return '<i style="width:'+(p.v/t*100)+'%;background:'+p.c+'"></i>'}).join('')+'</div><div class="sg-l">'+partes.map(function(p){return '<div><b style="color:'+p.c+'">'+p.v+'</b><span>'+esc(p.n)+'</span></div>'}).join('')+'</div>'}
  function miniBarras(v,c,W,H){var max=Math.max.apply(null,v.concat([1])),bw=W/12,o='';v.forEach(function(x,i){var h=x?Math.max(4,Math.round(x/max*(H-4))):0;o+='<rect x="'+(i*bw+bw*.2)+'" y="'+(H-h)+'" width="'+(bw*.6)+'" height="'+h+'" rx="3" fill="'+c+'" opacity="'+(x?1:.2)+'"/>'});return '<svg class="ch" viewBox="0 0 '+W+' '+H+'" style="margin-top:10px">'+o+'</svg>'}
  function miniLinea(v,c,W,H){var max=Math.max.apply(null,v.concat([1])),last=-1,id='m'+(++uid);v.forEach(function(x,i){if(x>0)last=i});var P=v.slice(0,last+1).map(function(x,i){return [Math.round(W*(i+.5)/12),Math.round(H-3-(x/max)*(H-8))]});if(P.length<2)return '';var d=curva(P);return '<svg class="ch" viewBox="0 0 '+W+' '+H+'" style="margin-top:10px"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+c+'" stop-opacity=".4"/><stop offset="100%" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs><path d="'+d+' L'+P[P.length-1][0]+','+H+' L'+P[0][0]+','+H+' Z" fill="url(#'+id+')"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2.6" stroke-linecap="round"/></svg>'}
  function delta(v){var l=-1,i,hoy=new Date(),corte=(Y===hoy.getFullYear())?hoy.getMonth()-1:11;for(i=0;i<=corte&&i<v.length;i++)if(v[i]>0)l=i;if(l<1||!(v[l-1]>0))return '';var p=Math.round((v[l]-v[l-1])/v[l-1]*100);return '<span class="dl '+(p>=0?'up':'dn')+'">'+(p>=0?'▲':'▼')+' '+Math.abs(p)+'%</span>'}
  function tarjeta(cls,titulo,color,total,cuerpo){return '<div class="d-c '+cls+'" style="--ac:'+color+';--bg2:'+color+'22"><div class="hd"><span class="bar"></span><h3>'+esc(titulo)+'</h3>'+(total!=null&&total!==''?'<span class="tt">'+total+'</span>':'')+'</div>'+cuerpo+'</div>'}
  function kpi(cls,titulo,color,valor,sub,serie,mini){return tarjeta(cls,titulo,color,'','<div class="k-n"><b>'+valor+'</b>'+delta(serie)+'</div><div class="k-s">'+esc(sub)+'</div>'+mini)}

  function datos(){
    var d={anios:{}},R=w.PM_REP;d.cont=ceros();d.fin=ceros();d.ases={};d.rc=0;d.sinrc=0;d.est={ACTIVO:0,FINALIZADO:0,CANCELADO:0};
    if(R){Object.keys(R.cf||{}).forEach(function(k){k=+k;var y=Math.floor((k-1)/12),m=k-y*12;d.anios[y]=1;if(y===Y){d.cont[m-1]+=R.cf[k].C||0;d.fin[m-1]+=R.cf[k].F||0}});
      (R.rcs||[]).forEach(function(r){var y=Math.floor((r.k-1)/12);d.anios[y]=1;if(y!==Y)return;d.ases[r.a]=(d.ases[r.a]||0)+1;if(r.rc)d.rc++;else d.sinrc++});
      (R.ecs||[]).forEach(function(e){if(d.est[e.e]!==undefined)d.est[e.e]++;if(e.y)d.anios[e.y]=1})}
    d.dugo=ceros();var C=w.PM_CONS;if(C&&C.meses)C.meses.forEach(function(o){d.anios[o.anio]=1;if(o.anio===Y)d.dugo[o.mes-1]+=(o.auto!=null?o.auto:(o.c||o.d||0))});
    d.banco=ceros();var B=w.PM_BK;if(B&&B.filas)B.filas.forEach(function(o){d.anios[o.y]=1;if(o.y===Y)d.banco[o.m-1]+=o.v});
    d.mun=ceros();d.munR=ceros();var M=w.PM_MUN;if(M&&M.filas&&w.PMMundial)M.filas.forEach(function(r){var f=r.des||r.has;if(!f)return;d.anios[f.y]=1;if(f.y!==Y||w.PMMundial.claseEst(r.est)==='ignorar')return;d.mun[f.m-1]+=r.val;d.munR[f.m-1]+=r.ret});
    d.soat=ceros();var S=w.PM_SOAT;if(S&&S.soat)S.soat.forEach(function(x){var m=/^(\d{4})-(\d{2})/.exec(x.fechaISO||'');if(!m)return;d.anios[+m[1]]=1;if(+m[1]===Y)d.soat[+m[2]-1]++});
    d.oms=ceros();var O=w.PM_OMS;if(O&&O.contratos)O.contratos.forEach(function(c){var m=/^(\d{4})-(\d{2})/.exec(c.fechaFirmaISO||'');if(!m||!String(c.cliente||'').trim())return;d.anios[+m[1]]=1;if(+m[1]===Y)d.oms[+m[2]-1]++});
    return d}
  /* ===== Estructura nueva del tablero (medidor, combinada, top 5, cilindros, columnas, anillo, embudo). Colores por modo con variables --a1..--a4 ===== */
  function nT(cls,t,c){return '<div class="n-c '+cls+'"><h3>'+esc(t)+'</h3><div class="n-b">'+c+'</div></div>'}
  function nGauge(p){var cx=130,cy=128,r=100;function pt(a,rr){return (cx+rr*Math.cos(Math.PI-a)).toFixed(1)+','+(cy-rr*Math.sin(Math.PI-a)).toFixed(1)}
    var z=[[0,.4,'z-r'],[.4,.75,'z-a'],[.75,1,'z-g']],o='';z.forEach(function(q){o+='<path class="'+q[2]+'" d="M'+pt(q[0]*Math.PI,r)+' A'+r+','+r+' 0 0 1 '+pt(q[1]*Math.PI,r)+'" fill="none" stroke-width="22"/>'});
    var a=Math.min(100,Math.max(0,p))/100*Math.PI;o+='<polygon class="nd" points="'+pt(a,80)+' '+pt(a+Math.PI/2,7)+' '+pt(a-Math.PI/2,7)+'"/><circle class="nd" cx="'+cx+'" cy="'+cy+'" r="10"/>';
    return '<svg class="n-g" viewBox="0 0 260 148"><g>'+o+'</g><text x="22" y="146" font-size="11">0</text><text x="228" y="146" font-size="11">100</text></svg>'}
  function nMax(m){var e=Math.pow(10,Math.floor(Math.log10(Math.max(m,1)))),f=m/e;return (f<=1?1:f<=2?2:f<=5?5:10)*e}
  function nCombo(bars,l1,l2,mAct){var W=700,H=215,L=40,R=46,B=24,iw=W-L-R,ih=H-B-12,mb=nMax(Math.max.apply(null,bars.concat([1]))*1.1),m1=Math.max.apply(null,l1.concat([1]))*1.1,m2=Math.max.apply(null,l2.concat([1]))*1.1,o='',i,q;
    for(q=0;q<=4;q++){var y=12+ih*q/4;o+='<line class="gl" x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'"/><text x="'+(L-6)+'" y="'+(y+4)+'" text-anchor="end" font-size="10">'+Math.round(mb-mb*q/4)+'</text>'}
    bars.forEach(function(v,k){var cx=L+iw*(k+.5)/12,h=v/mb*ih;o+='<rect class="f1" x="'+(cx-9)+'" y="'+(12+ih-h)+'" width="18" height="'+h+'" rx="2" opacity="'+(k===mAct?1:.85)+'"/><text x="'+cx+'" y="'+(H-7)+'" text-anchor="middle" font-size="10">'+MES[k]+'</text>'});
    function ln(a,c,mm){var last=-1;a.forEach(function(x,k){if(x>0)last=k});if(last<0)return '';var P=a.slice(0,last+1).map(function(x,k){return [L+iw*(k+.5)/12,12+ih-x/mm*ih]});return '<polyline class="'+c+'" fill="none" stroke-width="2.6" stroke-linejoin="round" points="'+P.map(function(z){return z[0].toFixed(1)+','+z[1].toFixed(1)}).join(' ')+'"/>'+P.map(function(z){return '<circle class="'+c+' pt" cx="'+z[0].toFixed(1)+'" cy="'+z[1].toFixed(1)+'" r="3"/>'}).join('')}
    o+=ln(l1,'s2',m1)+ln(l2,'s4',m2);
    return '<svg class="n-s" viewBox="0 0 '+W+' '+H+'">'+o+'</svg><div class="n-leg"><span><i class="b1"></i>Contratos</span><span><i class="b2"></i>Entró al banco: '+corto(suma(l1))+'</span><span><i class="b4"></i>Cobrado a Dugo: '+corto(suma(l2))+'</span></div><div class="n-sub">Las líneas usan cada una su propia escala</div>'}
  function nTop(a){var m=a[0][1]||1;return '<div class="n-top">'+a.map(function(x){return '<div><span class="nm">'+esc(x[0])+'</span><div class="tr"><div class="bb" style="width:'+Math.max(10,Math.round(x[1]/m*100))+'%">'+x[1]+'</div></div></div>'}).join('')+'</div>'}
  function nCil(p,c,t){var h=120,y=14+h*(1-p/100);return '<div class="n-cil"><svg viewBox="0 0 90 150"><rect class="vc" x="10" y="14" width="70" height="'+h+'"/><ellipse class="vc" cx="45" cy="14" rx="35" ry="9"/><rect class="'+c+'" x="10" y="'+y+'" width="70" height="'+(h*p/100)+'"/><ellipse class="'+c+'" cx="45" cy="'+(14+h)+'" rx="35" ry="9"/><ellipse class="'+c+' tp" cx="45" cy="'+y+'" rx="35" ry="9"/><text class="bl'+(c==='c1'?' w':'')+'" x="45" y="'+(y+h*p/200+5)+'" text-anchor="middle" font-size="14" font-weight="700">'+p+'%</text></svg><span>'+t+'</span></div>'}
  function nCols(v){var W=320,H=150,mx=Math.max.apply(null,v.concat([1]))*1.15,o='';v.forEach(function(x,k){var cx=18+k*(W-26)/12+9,h=x/mx*(H-30);o+='<rect class="f1" x="'+(cx-9)+'" y="'+(H-18-h)+'" width="18" height="'+h+'" rx="2"/><text x="'+cx+'" y="'+(H-5)+'" text-anchor="middle" font-size="10">'+MES[k]+'</text>'});return '<svg class="n-s" viewBox="0 0 '+W+' '+H+'">'+o+'</svg>'}
  function nRing(p){var n=36,r=52,o='',k;for(k=0;k<n;k++){var a0=k/n*2*Math.PI-Math.PI/2,a1=(k+.8)/n*2*Math.PI-Math.PI/2;o+='<path class="'+(k/n<p/100?'s1':'sg')+'" fill="none" stroke-width="14" d="M'+(65+r*Math.cos(a0)).toFixed(1)+','+(65+r*Math.sin(a0)).toFixed(1)+' A'+r+','+r+' 0 0 1 '+(65+r*Math.cos(a1)).toFixed(1)+','+(65+r*Math.sin(a1)).toFixed(1)+'"/>'}
    return '<svg class="n-r" viewBox="0 0 130 130">'+o+'<text class="bl2" x="65" y="74" text-anchor="middle" font-size="26" font-weight="700">'+p+'%</text></svg>'}
  function nFun(a){var m=Math.max.apply(null,a.map(function(x){return x[1]}).concat([1]));return '<div class="n-fun">'+a.map(function(x){return '<div><span class="nm">'+x[0]+'</span><div class="tr"><div class="fb '+x[2]+'" style="width:'+Math.max(30,Math.round(x[1]/m*100))+'%">'+x[1]+'</div></div></div>'}).join('')+'</div>'}
  var PAL=[BL,TE,AM,'#7c6bb0','#f97316','#64748b'];
  function pintar(){
    var v=$('v-dashboard');if(!v)return;if(!montado){montado=true;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);v.innerHTML='<div class="d-top"><span class="pt"></span><div><h1>Dashboard</h1><p>Resumen del año: contratos, cobros, comisiones y seguros</p></div><select id="dbAnio" aria-label="Año"></select></div><div class="d-grid" id="dbGrid"></div>';$('dbAnio').addEventListener('change',function(){Y=+this.value;FIRMA='';pintar()})}
    var hoy=new Date();if(Y===null)Y=hoy.getFullYear();var d=datos();
    var firma=Y+'|'+JSON.stringify([d.cont,d.fin,d.ases,d.rc,d.sinrc,d.est,d.dugo,d.banco,d.mun,d.munR,d.soat,d.oms,(w.PMK||{}).contratos]);if(firma===FIRMA)return;FIRMA=firma;
    var ys=Object.keys(d.anios).map(Number).filter(function(y){return y>2000}).sort().reverse();if(ys.indexOf(hoy.getFullYear())<0)ys.unshift(hoy.getFullYear());if(ys.indexOf(Y)<0)Y=ys[0];
    $('dbAnio').innerHTML=ys.map(function(y){return '<option'+(y===Y?' selected':'')+'>'+y+'</option>'}).join('');
    var K=w.PMK||{},esAct=Y===hoy.getFullYear(),mAct=esAct?hoy.getMonth():-1,meta=105;try{meta=+localStorage.getItem('pm_meta_contratos')||105}catch(e){}
    var tot=d.cont.map(function(x,i){return x+d.fin[i]}),acum=0,dugoAc=d.dugo.map(function(x){acum+=x;return acum});
    var T=w.PMTab,h='',ML=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    var pm=esAct&&K.contratos!=null?Math.round(K.contratos/meta*100):null;
    var as=Object.keys(d.ases).map(function(a){return [a,d.ases[a]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,5);
    var sc=suma(d.cont),sf=suma(d.fin),prc=Math.round(d.rc/Math.max(1,d.rc+d.sinrc)*100),fut=ML.map(function(_,k){return esAct&&k>mAct});
    function dp(v){var ix=esAct?mAct-1:11;if(ix<1||!(v[ix-1]>0))return null;return {pct:(v[ix]-v[ix-1])/v[ix-1]*100,vs:'vs el mes anterior'}}
    h+=T.kpi('s3','Contratos del año',suma(tot)||'—',dp(tot),tot);
    h+=T.kpi('s3','Entró al banco',suma(d.banco)?T.mill(suma(d.banco)):'—',dp(d.banco),d.banco);
    h+=T.kpi('s3','Cobrado a Dugo Motos',suma(d.dugo)?T.mill(suma(d.dugo)):'—',dp(d.dugo),d.dugo);
    h+=T.kpi('s3','Retorno de Mundial',suma(d.munR)?T.mill(suma(d.munR)):'—',dp(d.munR),d.munR);
    h+=T.card('s3 h1','Meta del mes','meta '+meta+' contratos',pm===null?'<div class="vac">—</div>':T.gauge(pm,null,K.contratos+' de '+meta+' contratos'));
    h+=T.card('s6 h1','Contratos por mes y entradas al banco',String(Y),T.cols(tot,ML,{nc:'Contratos',linea:d.banco,nl:'Entró al banco',fut:fut,fmtl:function(x){return T.mill(x)}}));
    h+=T.card('s3 h1','Top 5 asesores','contratos '+Y,T.bars(as.map(function(x){return [x[0],x[1],x[1]]}),'a'));
    h+=T.card('s3 h2','Forma de pago','contratos '+Y,T.ring([{n:'De contado',v:sc,c:'g'},{n:'Financiado',v:sf,c:'a'}],String(sc+sf),'CONTRATOS'));
    h+=T.card('s3 h2','SOAT vendidos por mes',suma(d.soat)+' en '+Y,suma(d.soat)?T.cols(d.soat,ML,{w:380,h:200,fut:fut}):'<div class="vac">Sin datos en el período</div>');
    h+=T.card('s3 h2','Contratos con RC','',(d.rc+d.sinrc)?T.prog([{n:'Con RC',v:d.rc,t:d.rc+d.sinrc,c:'o',txt:d.rc+' contratos'},{n:'Sin RC',v:d.sinrc,t:d.rc+d.sinrc,c:'m',txt:d.sinrc+' contratos'}])+'<div class="nota">'+prc+' % de los contratos lleva RC</div>':'<div class="vac">Sin datos en el período</div>');
    h+=T.card('s3 h2','Estado de los clientes','',T.funnel([['Activos',d.est.ACTIVO,'a'],['Finalizados',d.est.FINALIZADO,'m'],['Cancelados',d.est.CANCELADO,'r']],true));
    var oac=0,oa=d.oms.map(function(x,k){oac+=x;return fut[k]?null:oac}),mc=0,mca=d.munR.map(function(x,k){mc+=x;return fut[k]?null:mc});
    h+=T.card('s6 h2','Pólizas OMS: acumulado del año',suma(d.oms)+' pólizas',suma(d.oms)?T.area([{n:'Pólizas acumuladas',v:oa,c:'a',fin:String(suma(d.oms))}],ML,function(x){return Math.round(x)},{h:170}):'<div class="vac">Sin datos en el período</div>');
    h+=T.card('s6 h2','Mundial: consignado y retorno',suma(d.munR)?'retorno '+T.mill(suma(d.munR)):'',suma(d.mun)||suma(d.munR)?T.cols(d.mun,ML,{h:170,nc:'Consignado',linea:d.munR,nl:'Retorno',fut:fut,fmt:function(x){return T.mill(x)},fmtl:function(x){return T.mill(x)}}):'<div class="vac">Sin datos en el período</div>');
    $('dbGrid').style.display='block';$('dbGrid').innerHTML=T.grid(h);
  }
  function cop2(n){return '$ '+Math.round(n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
  function activo(){return location.hash==='#dashboard'}
  function ciclo(){clearInterval(timer);if(!activo())return;pintar();try{if(w.cargarBanco)w.cargarBanco();if(w.cargarMundialAl)w.cargarMundialAl()}catch(e){}timer=setInterval(function(){if(!activo()){clearInterval(timer);return}pintar()},3000)}
  w.addEventListener('hashchange',ciclo);document.addEventListener('pm-cobros',function(){if(activo())pintar()});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ciclo);else ciclo();
})(window);

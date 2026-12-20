/* PROTECT MOTOS — Tablero profesional compartido (medidor sobrio, área, barras, anillo fino, progreso, embudo plano, indicadores con tendencia).
   Los colores salen de variables y cambian solos con el modo claro / oscuro del CRM. Uso: PMTab.card(...), PMTab.kpi(...), etc. */
(function(w){
  'use strict';
  var CSS='\
.pmt{--pa:#1e3a8a;--pm:#6b778f;--pt:#e6ebf4;--po:#2f6f57;--pr:#9b2c3f;--pg:#d6a417;--px:#13223f;--pc:#ffffff;--pb:#e1e7f2;--ph:#f4f7fb;--pl:#e8edf6;font-variant-numeric:tabular-nums;color:var(--px)}\
body.pm-oscuro .pmt,body:not(.inicio-claro) #v-dashboard .pmt{--pa:#7fb0ff;--pm:#93a6d6;--pt:#22356f;--po:#5fd3ae;--pr:#ff8a9c;--pg:#fdc33e;--px:#e6ecfb;--pc:#111d44;--pb:#22356f;--ph:#16255a;--pl:#22356f}\
.pmt-g{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px;margin:0 0 18px}\
.pmt-c{background:var(--pc);border:1px solid var(--pb);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;min-width:0}\
.pmt-c>h3{margin:0;font-size:.78rem;text-transform:uppercase;letter-spacing:.5px;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--ph);border-bottom:1px solid var(--pb);color:var(--px);font-weight:700}\
.pmt-c>h3 small{font-size:.7rem;font-weight:400;text-transform:none;letter-spacing:0;color:var(--pm)}\
.pmt-b{padding:10px 16px 14px;flex:1;display:flex;flex-direction:column;justify-content:center;min-width:0}\
.pmt .s3{grid-column:span 3}.pmt .s4{grid-column:span 4}.pmt .s6{grid-column:span 6}.pmt .s8{grid-column:span 8}.pmt .s12{grid-column:span 12}\
.pmt .h1{min-height:262px}.pmt .h2{min-height:232px}\
@media(max-width:1150px){.pmt .s3,.pmt .s4{grid-column:span 6}.pmt .s6,.pmt .s8{grid-column:span 12}}@media(max-width:700px){.pmt-c{grid-column:span 12!important}}\
.pmt .kp{padding:14px 16px 10px}.pmt .kp .l{font-size:.72rem;text-transform:uppercase;letter-spacing:.5px;color:var(--pm)}.pmt .kp .v{font-size:1.75rem;font-weight:700;margin:2px 0;line-height:1.15}\
.pmt .dlt{font-size:.76rem;font-weight:700}.pmt .dlt.up{color:var(--po)}.pmt .dlt.dn{color:var(--pr)}.pmt .dlt span{font-weight:400;color:var(--pm)}\
.pmt svg{display:block;width:100%;height:auto}.pmt svg text{fill:var(--pm);font-family:inherit}.pmt svg text.k{fill:var(--px)}\
.pmt .row{display:flex;align-items:center;gap:10px;font-size:.82rem;margin:8px 0}.pmt .row .n{width:100px;color:var(--pm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pmt .row .bar{flex:1;height:8px;background:var(--pt);border-radius:4px;overflow:hidden}.pmt .row .bar i{display:block;height:100%;border-radius:4px}.pmt .row b{min-width:60px;text-align:right}\
.pmt .leg{display:flex;gap:14px;flex-wrap:wrap;font-size:.74rem;color:var(--pm);margin-top:4px}.pmt .leg i{display:inline-block;width:10px;height:3px;margin-right:5px;vertical-align:3px}\
.pmt .vac{color:var(--pm);text-align:center;padding:26px 0;font-size:.86rem}\
.pmt .nota{font-size:.78rem;color:var(--pm);text-align:center;margin-top:6px}\
.pmt .pg{margin:11px 0}.pmt .pg .t{display:flex;justify-content:space-between;font-size:.82rem}.pmt .pg .t span{color:var(--pm)}.pmt .pg .tr{height:12px;background:var(--pt);border-radius:6px;margin-top:5px;overflow:hidden}.pmt .pg .tr i{display:block;height:100%;border-radius:6px}.pmt .pg .s{font-size:.72rem;color:var(--pm);margin-top:3px}\
.pmt .fn{margin:9px 0}.pmt .fn .t{display:flex;justify-content:space-between;font-size:.8rem}.pmt .fn .t span{color:var(--pm)}.pmt .fn .t em{font-style:normal;color:var(--pm);font-size:.72rem}.pmt .fn .tr{height:22px;background:var(--pt);border-radius:3px;margin-top:4px}.pmt .fn .tr i{display:block;height:100%;border-radius:3px}\
.pmt .rg{display:flex;align-items:center;gap:20px;justify-content:center;flex-wrap:wrap}.pmt .rg svg{width:140px;flex:none}.pmt .rg .lg{font-size:.8rem;line-height:2.1;min-width:150px}.pmt .rg .lg b{float:right;margin-left:16px}\
.pmt .gr{margin:10px 0}.pmt .gr>div:first-child{font-size:.8rem;color:var(--pm);margin-bottom:4px}.pmt .gr .row{margin:3px 0}\
.pmt .pie{font-size:.74rem;color:var(--pm);margin:-6px 0 14px}';
  var ST=false,uid=0;
  function css(){if(ST)return;ST=true;var s=document.createElement('style');s.id='pmtCss';s.textContent=CSS;document.head.appendChild(s)}
  function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function suma(a){return a.reduce(function(p,q){return p+(+q||0)},0)}
  function nMax(m){var e=Math.pow(10,Math.floor(Math.log10(Math.max(m,1)))),f=m/e;return (f<=1?1:f<=2?2:f<=5?5:10)*e}
  function pesos(n){n=Math.round(+n||0);return '$ '+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
  function mill(n){n=+n||0;var a=Math.abs(n);if(a>=1e6)return '$ '+(n/1e6).toFixed(a>=1e8?0:1).replace('.',',')+' M';if(a>=1e3)return '$ '+Math.round(n/1e3)+' mil';return '$ '+Math.round(n)}
  var V={a:'var(--pa)',m:'var(--pm)',t:'var(--pt)',o:'var(--po)',r:'var(--pr)',g:'var(--pg)',x:'var(--px)'};
  function card(cls,t,small,body){return '<div class="pmt-c '+cls+'"><h3><span>'+esc(t)+'</span>'+(small?'<small>'+esc(small)+'</small>':'')+'</h3><div class="pmt-b">'+body+'</div></div>'}
  function grid(h){css();return '<div class="pmt"><div class="pmt-g">'+h+'</div></div>'}
  function spark(v,c){v=(v||[]).map(Number);if(v.length<2||!suma(v))return '';var W=120,H=30,mx=Math.max.apply(null,v),mn=Math.min.apply(null,v),P=v.map(function(x,i){return [i*(W-4)/(v.length-1)+2,H-4-(x-mn)/(mx-mn||1)*(H-8)]});
    return '<svg viewBox="0 0 '+W+' '+H+'" style="height:30px"><polyline fill="none" style="stroke:'+c+'" stroke-width="2" points="'+P.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ')+'"/><circle cx="'+P[P.length-1][0].toFixed(1)+'" cy="'+P[P.length-1][1].toFixed(1)+'" r="2.6" style="fill:'+c+'"/></svg>'}
  /* indicador: etiqueta, valor, variación {pct:número, buena:true/false} (opcional), serie para la línea de tendencia (opcional) */
  function kpi(cls,l,v,d,serie,sub){var dl='';if(d&&d.pct!=null&&isFinite(d.pct)){var up=d.pct>=0,ok=d.buena===undefined?up:d.buena;dl='<div class="dlt '+(ok?'up':'dn')+'">'+(up?'▲':'▼')+' '+Math.abs(d.pct).toFixed(1).replace('.',',')+' % <span>'+esc(d.vs||'vs mes anterior')+'</span></div>'}else if(sub)dl='<div class="dlt"><span>'+esc(sub)+'</span></div>';
    return '<div class="pmt-c '+cls+'"><div class="pmt-b kp"><div class="l">'+esc(l)+'</div><div class="v">'+v+'</div>'+dl+spark(serie,(d&&d.buena===false)||(d&&d.pct<0&&d.buena===undefined)?V.r:V.o)+'</div></div>'}
  function gauge(p,meta,sub){p=Math.max(0,Math.min(100,Math.round(p)));var r=84,cx=110,cy=104;function pt(a,rr){return [cx+rr*Math.cos(Math.PI-a),cy-rr*Math.sin(Math.PI-a)]}
    var e=pt(p/100*Math.PI,r),o='<path d="M'+(cx-r)+','+cy+' A'+r+','+r+' 0 0 1 '+(cx+r)+','+cy+'" fill="none" style="stroke:'+V.t+'" stroke-width="12"/>';
    if(p>0)o+='<path d="M'+(cx-r)+','+cy+' A'+r+','+r+' 0 0 1 '+e[0].toFixed(1)+','+e[1].toFixed(1)+'" fill="none" style="stroke:'+V.a+'" stroke-width="12" stroke-linecap="round"/>';
    if(meta!=null){var m1=pt(meta/100*Math.PI,r-9),m2=pt(meta/100*Math.PI,r+9);o+='<line x1="'+m1[0].toFixed(1)+'" y1="'+m1[1].toFixed(1)+'" x2="'+m2[0].toFixed(1)+'" y2="'+m2[1].toFixed(1)+'" style="stroke:'+V.g+'" stroke-width="3"/>'}
    return '<svg viewBox="0 0 220 125" style="max-width:240px;margin:0 auto">'+o+'<text class="k" x="'+cx+'" y="'+(cy-8)+'" text-anchor="middle" font-size="30" font-weight="700">'+p+'%</text>'+(meta!=null?'<text x="'+cx+'" y="'+(cy+10)+'" text-anchor="middle" font-size="10">Meta '+meta+'%</text>':'')+'<text x="'+(cx-r)+'" y="'+(cy+22)+'" text-anchor="middle" font-size="10">0</text><text x="'+(cx+r)+'" y="'+(cy+22)+'" text-anchor="middle" font-size="10">100</text></svg>'+(sub?'<div class="nota">'+esc(sub)+'</div>':'')}
  /* series: [{n:'2026',v:[12],c:'a'|'m'|..., dash:true, area:true, fin:'texto'}]; labels: 12 etiquetas; fmt: función del eje */
  function area(series,labels,fmt,opt){opt=opt||{};fmt=fmt||function(x){return Math.round(x)};var n=labels.length,W=700,H=opt.h||190,l=48,iw=W-l-14,ih=H-30,all=[];series.forEach(function(s){all=all.concat(s.v.filter(function(x){return x!=null}))});
    var mx=nMax(Math.max.apply(null,all.concat([1]))*1.08),o='',q,i,id='ga'+(++uid);
    for(q=0;q<=4;q++){var y=8+ih*q/4;o+='<line x1="'+l+'" x2="'+(W-14)+'" y1="'+y+'" y2="'+y+'" style="stroke:'+V.t+'"/><text x="'+(l-6)+'" y="'+(y+3)+'" font-size="10" text-anchor="end">'+esc(fmt(mx-mx*q/4))+'</text>'}
    o+='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:'+V.a+'" stop-opacity=".2"/><stop offset="1" style="stop-color:'+V.a+'" stop-opacity="0"/></linearGradient></defs>';
    var legs='';series.forEach(function(s,k){var P=[];s.v.forEach(function(x,j){if(x!=null)P.push([l+iw*(j+.5)/n,8+ih-x/mx*ih])});if(P.length<2)return;var c=V[s.c||'a'],d='M'+P.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' L');
      if(k===0&&!s.dash)o+='<path d="'+d+' L'+P[P.length-1][0].toFixed(1)+','+(8+ih)+' L'+P[0][0].toFixed(1)+','+(8+ih)+'Z" fill="url(#'+id+')"/>';
      o+='<polyline fill="none" style="stroke:'+c+'" stroke-width="'+(s.dash?1.5:2.4)+'"'+(s.dash?' stroke-dasharray="4 3"':'')+' stroke-linejoin="round" points="'+P.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ')+'"/>';
      if(!s.dash){var z=P[P.length-1];o+='<circle cx="'+z[0].toFixed(1)+'" cy="'+z[1].toFixed(1)+'" r="4" style="fill:'+c+'"/>'+(s.fin?'<text class="k" x="'+(z[0]-8).toFixed(1)+'" y="'+(z[1]-9).toFixed(1)+'" font-size="11" font-weight="700" text-anchor="end">'+esc(s.fin)+'</text>':'')}
      legs+='<span><i style="background:'+c+'"></i>'+esc(s.n)+'</span>'});
    labels.forEach(function(t,j){o+='<text x="'+(l+iw*(j+.5)/n).toFixed(1)+'" y="'+(H-8)+'" font-size="10" text-anchor="middle">'+esc(t)+'</text>'});
    return '<svg viewBox="0 0 '+W+' '+H+'">'+o+'</svg><div class="leg">'+legs+'</div>'}
  /* columnas (opcionalmente con línea sobre la misma escala o escala propia): cols(v,labels,{linea:[..],nl:'texto',nc:'texto',fmt}) */
  function cols(v,labels,opt){opt=opt||{};var n=labels.length,W=opt.w||700,fs=(opt.w&&opt.w<500)?12:10,H=opt.h||190,l=44,r=opt.linea?44:14,iw=W-l-r,ih=H-30,mb=nMax(Math.max.apply(null,v.concat([1]))*1.1),o='',q,fmt=opt.fmt||function(x){return Math.round(x)},ml=opt.linea?nMax(Math.max.apply(null,opt.linea.concat([1]))*1.1):1;
    for(q=0;q<=4;q++){var y=8+ih*q/4;o+='<line x1="'+l+'" x2="'+(W-r)+'" y1="'+y+'" y2="'+y+'" style="stroke:'+V.t+'"/><text x="'+(l-6)+'" y="'+(y+3)+'" font-size="'+fs+'" text-anchor="end">'+esc(fmt(mb-mb*q/4))+'</text>'+(opt.linea?'<text x="'+(W-r+6)+'" y="'+(y+3)+'" font-size="'+fs+'">'+esc((opt.fmtl||fmt)(ml-ml*q/4))+'</text>':'')}
    var bw=Math.min(22,iw/n*.6);v.forEach(function(x,j){var cx=l+iw*(j+.5)/n,h=x/mb*ih;o+='<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+(8+ih-h).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(h,x?1.5:0).toFixed(1)+'" rx="2" style="fill:'+V[opt.c||'a']+'"'+(opt.fut&&opt.fut[j]?' opacity=".3"':'')+'/>'+'<text x="'+cx.toFixed(1)+'" y="'+(H-8)+'" font-size="'+fs+'" text-anchor="middle">'+esc(labels[j])+'</text>'});
    var legs='<span><i style="background:'+V[opt.c||'a']+'"></i>'+esc(opt.nc||'')+'</span>';
    if(opt.linea){var P=[];opt.linea.forEach(function(x,j){if(!(opt.fut&&opt.fut[j]))P.push([l+iw*(j+.5)/n,8+ih-x/ml*ih])});if(P.length>1)o+='<polyline fill="none" style="stroke:'+V.g+'" stroke-width="2.4" stroke-linejoin="round" points="'+P.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ')+'"/>'+P.map(function(p){return '<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="2.8" style="fill:'+V.g+'"/>'}).join('');legs+='<span><i style="background:'+V.g+'"></i>'+esc(opt.nl||'')+'</span>'}
    return '<svg viewBox="0 0 '+W+' '+H+'">'+o+'</svg>'+(opt.nc||opt.nl?'<div class="leg">'+legs+'</div>':'')}
  /* barras horizontales: rows [[nombre, valor, texto]], c = color */
  function bars(rows,c){if(!rows.length)return '<div class="vac">Sin datos en el período</div>';var m=Math.max.apply(null,rows.map(function(x){return Math.abs(+x[1]||0)}).concat([1]));return rows.map(function(x){return '<div class="row"><span class="n" title="'+esc(x[0])+'">'+esc(x[0])+'</span><div class="bar"><i style="width:'+Math.max(2,Math.round(Math.abs(x[1])/m*100))+'%;background:'+V[c||'a']+'"></i></div><b>'+esc(x[2]!=null?x[2]:x[1])+'</b></div>'}).join('')}
  /* anillo fino: parts [{n,v,c}] ; centro: texto grande y pequeño */
  function ring(parts,big,small,fmt){fmt=fmt||function(x){return x};var t=suma(parts.map(function(p){return p.v}));if(!t)return '<div class="vac">Sin datos en el período</div>';var r=50,C=2*Math.PI*r,acc=0,o='';
    parts.forEach(function(p){var f=p.v/t;if(f>0){o+='<circle cx="65" cy="65" r="'+r+'" fill="none" style="stroke:'+V[p.c||'a']+'" stroke-width="10" stroke-dasharray="'+Math.max(0,C*f-(parts.length>1?3:0)).toFixed(1)+' '+C.toFixed(1)+'" stroke-dashoffset="'+(-C*acc).toFixed(1)+'" transform="rotate(-90 65 65)"/>'}acc+=f});
    return '<div class="rg"><svg viewBox="0 0 130 130">'+o+'<text class="k" x="65" y="70" text-anchor="middle" font-size="22" font-weight="700">'+esc(big)+'</text>'+(small?'<text x="65" y="85" text-anchor="middle" font-size="10">'+esc(small)+'</text>':'')+'</svg><div class="lg">'+parts.map(function(p){return '<div><span style="color:'+V[p.c||'a']+'">●</span> '+esc(p.n)+'<b>'+esc(fmt(p.v))+' · '+Math.round(p.v/t*100)+'%</b></div>'}).join('')+'</div></div>'}
  /* barras de progreso: rows [{n, v, t (total), c, txt, sub}] */
  function prog(rows){return rows.map(function(x){var f=x.t?Math.min(100,x.v/x.t*100):0;return '<div class="pg"><div class="t"><span>'+esc(x.n)+'</span><b>'+esc(x.txt||(x.v+' de '+x.t))+'</b></div><div class="tr"><i style="width:'+f.toFixed(1)+'%;background:'+V[x.c||'a']+'"></i></div><div class="s">'+Math.round(f)+'% '+esc(x.sub||'')+'</div></div>'}).join('')}
  /* barras agrupadas: groups [{n, a:[etiqueta,valor], b:[etiqueta,valor]}] */
  function grouped(groups,ca,cb){var m=Math.max.apply(null,groups.reduce(function(a,g){return a.concat([g.a[1],g.b[1]])},[1]));return groups.map(function(g){return '<div class="gr"><div>'+esc(g.n)+'</div>'+[[g.a,ca||'a'],[g.b,cb||'g']].map(function(z){return '<div class="row"><span class="n" style="width:86px">'+esc(z[0][0])+'</span><div class="bar"><i style="width:'+Math.round(z[0][1]/m*100)+'%;background:'+V[z[1]]+'"></i></div><b style="min-width:34px">'+z[0][1]+'</b></div>'}).join('')+'</div>'}).join('')}
  /* embudo plano: steps [[nombre, valor, color]] con el % del paso anterior */
  function funnel(steps,sinPct){var m=Math.max.apply(null,steps.map(function(s){return s[1]}).concat([1]));return steps.map(function(s,i){return '<div class="fn"><div class="t"><span>'+esc(s[0])+'</span><span><b style="color:var(--px)">'+s[1]+'</b>'+(!sinPct&&i&&steps[i-1][1]?' <em>· '+Math.round(s[1]/steps[i-1][1]*100)+'% del paso anterior</em>':'')+'</span></div><div class="tr"><i style="width:'+Math.round(s[1]/m*100)+'%;background:'+V[s[2]||'a']+'"></i></div></div>'}).join('')}
  w.PMTab={css:css,card:card,grid:grid,kpi:kpi,gauge:gauge,area:area,cols:cols,bars:bars,ring:ring,prog:prog,grouped:grouped,funnel:funnel,pesos:pesos,mill:mill,suma:suma,esc:esc,spark:spark};
})(window);

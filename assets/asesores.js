/* PROTECT MOTOS — nombres completos de los asesores.
   La hoja trae el nombre corto (SANDRA, YEIRITH…); aquí se pone el nombre completo para los informes.
   Para agregar o corregir uno: escriba «NOMBRE CORTO TAL COMO SALE EN LA HOJA»: 'Nombre completo'.
   Varias formas de escribir el mismo asesor pueden apuntar al mismo nombre. */
(function(){
  var N={
    'SEBASTIAN':'Sebastián Salazar Duque',
    'CAROLINA':'Carolina Álvarez Gutiérrez',
    'DANIELA':'Daniela Barrero Gómez',
    'KELLI':'Kelli Yohana Restrepo Rodríguez',
    'LINA':'Lina María Ledesma Vera',
    'LUIS MIGUEL':'Luis Miguel Rodríguez',
    'NATALIA ALVAREZ':'Natalia Andrea Álvarez Vera',
    'SANDRA':'Sandra Marcela Bohórquez Arango',
    'STEFANIA':'Stefanía Salazar Duque',
    'VANESSA':'Vanessa Taborda Pasos','VANESA':'Vanessa Taborda Pasos',
    'VIVIANA':'Ángela Viviana Henao Gil',
    'YEIRITH':'Yeirith Leidys Rojas Díaz','YERITH':'Yeirith Leidys Rojas Díaz','YEERITH':'Yeirith Leidys Rojas Díaz',
    'BENJAMIN':'Benjamín Cuartas Ortiz',
    'ISAAC':'Isaac Arrieta Bovea',
    'DUVAN':'Duván Francey Castrillón Marín',
    'ANGIBETH':'Angi Beth de los Ángeles Durán','ANGIE':'Angi Beth de los Ángeles Durán','ANGI':'Angi Beth de los Ángeles Durán','ANGI BETH':'Angi Beth de los Ángeles Durán',
    'YEILY':'Yeily Jobana Rodríguez Flórez',
    'JULIANA':'Juliana Cortés Cañaveral',
    'JULIAN':'Julián Santiago Varón Pacheco'
  };
  function k(a){return String(a==null?'':a).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim().toUpperCase()}
  /* Dos formas de escribir al MISMO asesor: se cuentan juntas (la de la izquierda pasa a la de la derecha) */
  var ALIAS={'LUIS':'LUIS MIGUEL','NATALIA':'NATALIA ALVAREZ'};
  window.PM_ASESORES=N;window.PM_ALIAS=ALIAS;
  window.pmAsesorBase=function(a){var x=k(a);return ALIAS[x]||x};
  /* nombre completo en MAYÚSCULAS (como sale en los informes); si no está en la lista deja el que trae la hoja */
  window.pmNombreAsesor=function(a){var n=N[k(a)];return n?n.toUpperCase():String(a==null?'':a)};
})();

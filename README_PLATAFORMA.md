# Protect Motos — Sistema de gestión (guía de la plataforma)

Abra `index.html` con doble clic (Chrome o Edge). **Guarde la carpeta completa** en el computador (no solo el archivo).

## Mapa del sistema

```
index.html                    Plataforma: menú lateral + Inicio (panel ejecutivo)
assets/
  cotizador_core.js           Reglas del cotizador de renovación (mismas de Contratos)
  cotizacion_renov.js         Botón ENVIAR COTIZACIÓN + panel de cotizaciones
  cotizacion_nueva.js         Formulario del Cotizador (clientes nuevos)
  cotizacion_doc.js           Cotización en PDF / imagen (2 opciones, contado y financiado, coberturas por aseguradora)
  logo_data.js                Logo incrustado para el PDF
  dash_oms.js                 Tablero de Clientes OMS
  tema_modulo.js              Modo oscuro / día de los módulos
  informe_diario.js           Informe diario para el jefe: hoja visual, imagen PNG y PDF (botón «Informe diario» del Inicio)
  tipografia.css + fonts/     Tipografía (Lato en todo; títulos en Montserrat; incluidas: funcionan sin internet) para TODO: menú, botones, campos, tablas, gráficas y documentos; negrilla solo en títulos y cifras
  corporativo.css + .js       Imagen corporativa: paleta sobria (azul marino, azul, dorado), íconos de línea en vez de emojis y logo en el encabezado de cada módulo
  lato_b64.js                 Lato incrustada para los documentos que se dibujan como imagen o PDF (cotización, informe diario)
  xlsx.mini.min.js, pptxgen.bundle.js, zip_simple.js, logo*.png
modulos/                      Un archivo por botón del menú
  contratos.html              OPERACIÓN · cotiza, genera e imprime el contrato y lo guarda en la hoja
  cobros.html                 OPERACIÓN · cuotas, pagos, renovaciones, cotizaciones de renovación
  precobros.html              OPERACIÓN · lee el precobro del proveedor y pone asesor y N.º de contrato
  conciliacion.html           OPERACIÓN · cruza Protect contra el Consolidado de pagos
  cotizador.html              OPERACIÓN · cotizaciones para CLIENTES NUEVOS (mismo cotizador de Contratos, PDF/imagen/WhatsApp, hoja «Cotizaciones Clientes Nuevos»)
  banco.html                  OPERACIÓN · Verificación bancaria: lee la hoja de Google del banco (acción banco_leer, crm-9; el ID de la hoja va en BANCO_SHEET_ID dentro del código) y la compara con la hoja Pagos por fecha y valor, con el cliente al frente
  mundial.html                OPERACIÓN · Facturación Mundial: registra y corrige los cobros de «Estado de Facturas» (formulario por columnas A–P, con «# factura Retorno»; alertas de pago de facturas vencidas; pólizas AP 2000725842, RC 2000722986, VG 2000743946) y resume pagado, deuda, facturas pendientes y retorno NG (acciones mundial_leer y mundial_guardar, crm-12; ID de la hoja «Estado de Facturas» en MUNDIAL_SHEET_ID)
  erp.html                    OPERACIÓN · Cruce semanal ERP (clientes ERP-Protect): archivo del jefe vs hoja Protect (cédula + Total vs columna P)
  oms.html / soat.html        SEGUROS · clientes OMS y SOAT (cobros, primer pago, renovaciones, tablero)
  comisiones.html             GESTIÓN · informe de comisiones de asesores (mensual, anual, histórico)
conectores/
  unico/Codigo_UNICO.gs       ⭐ UN SOLO Apps Script con todo (recomendado) — se genera con unico/construir.py
  cobros/ crm/ oms/ soat/ contratos/ conciliacion/   Los conectores originales (siguen siendo la fuente del único)
```

## Menú (organizado por tarea)
**Inicio** · **Operación**: Contratos, Cotizador, Cobro a clientes (antes Cobros), Precobro del proveedor (antes Cobros y precobros), Valor cobrado a Dugo Motos (antes Conciliación), Cruce semanal ERP, Verificación bancaria · **Seguros**: Clientes OMS, SOAT ·
**Gestión**: Comisiones · **Sistema**: Conexiones.

## Inicio = panel gerencial
1. Tarjetas de resumen (contratos del mes vs meta, RC, SOAT, clientes activos, por consolidar).
2. **Resumen gerencial**: contratos del mes (con proyección al cierre), acumulado del año vs año anterior, valor contratado,
   mezcla financiada, cancelaciones y comisiones del mes — cada uno comparado con el período anterior.
3. **Atención requerida**: contratos por vencer, SOAT y OMS por renovar, pendientes de consolidar, comisiones sin decidir.
4. Gráficas ordenadas por módulo (secciones plegables; al abrir el Inicio solo queda abierto el Resumen y el sistema recuerda lo que usted abre):
   · **Ventas y contratos**: avance de la meta, quién vende más, ventas mes a mes, contado o financiado, ventas por asesor (ranking del año o año por año).
   · **Clientes y seguros**: qué protección llevan, contratos con y sin RC, estado de los clientes, edad y ticket.
   · **Cobros y retención**: contratos terminados, retención de clientes y renovaciones de Protect.
   · **Valor cobrado a Dugo Motos**: alertas, consolidado y dinero que entra al banco.
   · **SOAT** (ventas, ganancia y renovaciones) · **Clientes OMS** (tablero y renovaciones) · **Comisiones**.

## Imagen corporativa
Fondo claro por defecto (el oscuro es una opción con el botón «Fondo oscuro» / «Modo oscuro»). Títulos en nombre (no en pregunta), íconos de línea en vez de emojis, un solo acento dorado, azules corporativos en los indicadores, cifras en millones con coma («1,2 M») y fechas dd/mm/aaaa.

## Paleta de gráficas (igual en todo el sistema)
Azul `#4a8fe0` (series y barras) · Oro `#fdc33e` (destacado, mes actual, contado) · Azul `#5b78c7` (financiado) · Azul claro `#9fb8e8` · Dorado oscuro `#c58a1b` · Verde `#1f9d55` (activo, positivo) · Rojo `#dc2626` (cancelado, alerta). Es la misma del Inicio y se aplica en Clientes OMS, SOAT, Conciliación, Comisiones y Cobros.

## Conexión con Google (un solo conector)
1. Nuevo proyecto en script.google.com → pegar `conectores/unico/Codigo_UNICO.gs` → ejecutar **AUTORIZAR_TODO** una vez.
2. Implementar → Aplicación web (Ejecutar como: Yo · Acceso: Cualquier usuario) → copiar la URL `/exec`.
3. En el sistema: **Conexiones → Conector único → Usar en todo el sistema → Probar los 5 conectores**.
4. Para actualizar: pegar el código nuevo y publicar **Nueva versión** sobre la misma implementación (la URL no cambia).
5. Otro computador: **Conexiones → Cargar mis conexiones** (archivo guardado antes con «Guardar mis conexiones»).

Claves (tokens) por módulo: Cobros `PM-COBROS-2026` · CRM `PM-CRM-2026` · OMS `PM-OMS-2026` · SOAT `PM-SOAT-2026` · Contratos `PM-9K3ZQ-2026` · Conciliación (token propio).
El conector único elige el módulo según la clave, por eso los módulos no cambian.

## Datos compartidos
Sheet «Seguimiento Protec Motos 2026 ACTUAL»: **Protect** (contratos) · **Pagos** · **Gestiones** · **Consolidado**. Hojas que crea el sistema solo:
`Comisiones_Config`, `Comisiones_Historico`, `Cotizaciones Renovación`, `Conciliacion_Dugo`, `Historial_Consolidacion`, `Asignaciones_Pagos`, `Ajustes_Manuales`.
Separadas: «Historico polizas» (OMS), «Historico Soat» (SOAT), Responsabilidad Civil (RC: fecha fin en la columna J «Fecha_Fin») y Accidentes Personales (AP: fecha fin en la columna L «Fecha Fin Vigencia»). Cobros avisa cuando esas vigencias vencen.

## Reglas de negocio vigentes
- **Cotizador** (Contratos y renovaciones): contado 7,5 % del valor de la moto; financiado 9 % (3 m), 10 % (6 m), 12 % (12 m); RC $152.857, AP $47.000.
- **Renovación**: valor a garantizar = el menor entre (factura anterior ÷ 1,1) y (Fasecolda actual ÷ 1,1).
- **Comisiones**: los informes muestran el nombre completo del asesor (lista en `assets/asesores.js`; ahí se agregan o corrigen, y ahí mismo se unen los que son la misma persona: LUIS = LUIS MIGUEL, NATALIA = NATALIA ALVAREZ; se cuentan juntos también en Inicio y Dashboard). El informe se imprime en UNA hoja A4 horizontal (se reduce solo si hay muchos asesores). El informe general trae una columna «Total contratos» por asesor (también en el Excel). Tarifas: contado con RC/AP $40.000 · contado sin RC ni AP $25.000 · financiado con RC $15.000 · financiado sin RC $10.000; anulados y cancelados no pagan; SOAT no genera comisión; Kelli suma pólizas OMS.
- **Renovaciones con precio fijo**: las ADX usan precios fijos (hurto/pérdida total contado $887.940 y 12 × $92.493; con RC y AP contado $1.087.797, primera cuota $292.351 y 11 × $92.493). Se editan en el formulario de cotización («Precios fijos de renovación por moto»).
- **Pago**: al registrar un pago el sistema avisa si pagó bien, de menos o de más (tolerancia $1.000).

## Pruebas rápidas antes de mostrar a gerencia
1. Conexiones → «Probar los 5 conectores» (todos deben responder).
2. Inicio → «Resumen gerencial» y «Atención requerida» con números reales.
3. Cobros → Registrar pago (aviso de valor) · ENVIAR COTIZACIÓN · panel «Cotizaciones de renovación».
4. Clientes OMS y SOAT → botón de modo oscuro/día.

## Cuidados
- No borre pestañas ni cambie los nombres de las hojas de Google (los conectores las buscan por nombre).
- Guarde el archivo de conexiones en un lugar privado (contiene las direcciones de sus conectores).
- El espacio de Drive lleno bloquea la subida de comprobantes.

## Otro Sí de un cliente que ya tiene contrato
En «Contratos» el botón **📎 Otro Sí** abre un modo sin formularios: se escribe el N° de contrato (columna N de Protect), el sistema trae titular, identificación, placa y asesor de la hoja, se elige RC y/o AP y se descarga el PDF. Al descargar se escribe **SI en la columna U (RC) y/o W (AP)** de esa fila (acciones `otrosi_buscar` y `otrosi_aplicar` del conector de contratos). Con RC, el PDF trae al final las políticas de Seguros Mundial (Conduce Tranquilo).

## Informe de ventas de SOAT para el jefe
En el módulo **SOAT**, botón **📋 Informe para el jefe**: se elige un cliente (una venta), un día, un mes, un año o todo el histórico; sale el texto para WhatsApp, la imagen PNG y el PDF (assets/informe_soat.js). Al registrar un SOAT nuevo se abre solo el informe de esa venta.

## Consignaciones de SOAT (comprobantes)
En el módulo **SOAT**, tabla «Todos los SOAT», columna **Consignación**: botón **📎 Subir** (valor, fecha, nota y la captura o PDF). También se puede adjuntar al **registrar un SOAT nuevo**. La captura queda en Drive en «Carpeta de clientes» → subcarpeta de la cédula (si ya existe una carpeta cuyo nombre contiene esa cédula, p. ej. `4175780-177281664`, se usa esa; si no, se crea) y el registro en la pestaña **Comprobantes_Soat** del Google Sheet de SOAT. Opcional: `CARPETA_CLIENTES_ID` en el conector fija la carpeta exacta.

## Cotización (PDF / imagen) — diseño nuevo
`assets/cotizacion_doc.js`: una sola hoja = encabezado «Te respaldamos hasta $…» (80 % del valor de la moto), Opción 1 y Opción 2 (la 2 marcada como «Recomendada · la más elegida», con precio por día), cuánto cuesta dar el salto, regalo del plan de salud, 3 pasos, regalo del plan de salud, detalle de coberturas (RC y AP) y botón de WhatsApp. Vigencia de la cotización: `VIGENCIA_DIAS` (5 días). Letra: Lato, igual que el resto del CRM. La imagen (PNG) es la hoja 1.

## Recuperar un contrato ya borrado
En «Contratos», botón **🔎 Recuperar contrato**: se escribe la cédula, el nombre, la placa o el N.º de contrato; el conector lee la hoja Protect (y las de Responsabilidad Civil y Accidentes Personales por cédula) y vuelve a llenar el contrato para imprimirlo (acciones `contrato_buscar` y `contrato_traer`). El beneficiario no se guarda en ninguna hoja y hay que escribirlo a mano.

## Facturación Mundial: gráfica en Inicio y registro de cobros
- **Inicio → Seguros Mundial**: «Valor consignado a Mundial frente al retorno», mes a mes, con filtros de año, producto y facturas (todas o solo pagadas). Valor consignado = suma de la columna «Valor cobrado» (I); retorno = suma de la columna de retorno (se muestra cuál se está leyendo y se puede cambiar en el módulo, «Columna que cuenta como retorno»).
- **Facturación Mundial → ➕ Registrar cobro nuevo**: escribe la fila en «Estado de Facturas» sin abrir Google Sheets; el módulo y el Inicio se actualizan solos cada minuto.

## Gestión de reclamaciones (hurto o pérdida total)
Módulo `modulos/reclamaciones.html` (menú «Gestión de reclamaciones»), integrado desde el cotizador de reclamaciones que se recibió como código aparte (Express/MongoDB) pero adaptado al sistema único: el veredicto, el cálculo del bono, el correo y las cartas en PDF (jsPDF 2.5.1 desde cdnjs) son los mismos; los casos se guardan en la pestaña **Reclamaciones** de la hoja Protect (acciones `reclamacion_listar`, `reclamacion_traer`, `reclamacion_estado` por GET y `reclamacion_guardar` por POST del conector CRM, crm-13). «Traer el cliente desde el CRM» usa `contrato_buscar`/`contrato_traer`. Tipografías y logos van incrustados en `assets/reclamaciones_recursos.js` (el CRM se abre desde una carpeta y no puede leer archivos sueltos con fetch).
Versión 2 del cotizador: lista de **documentos recibidos** (los opcionales no bloquean el caso), datos del **hurto** (N.º de denuncia, fecha y lugar, si el vehículo fue recuperado), carta de **requisitos para radicación** cuando faltan documentos o falta el peritaje (inspección en MOTO WORKING) y respuestas ajustadas a hurto o accidente.

## Recuperación de clientes
Botón del grupo **Gestión** (`modulos/recuperacion.html`): clientes cancelados (y, si se marca, vencidos sin renovar) para volver a ofrecerles la garantía extendida. Cuatro pestañas: Tablero, Mi lista de hoy (vencidos primero y luego los de mayor prioridad), Todos los clientes (filtros, prioridad, WhatsApp, clasificar motivo) y Mensajes (uno por motivo, editable). La promoción vigente (nombre, precio, precio anterior y fecha límite, con calculadora de ganancia) se escribe en los mensajes (mensajes llamativos, con negrilla, precio, fecha límite y llamado a responder SI) y en cada gestión se anota el producto (por ahora solo RC + AP juntos; el Protect Motos Full será una cotización aparte). Cada gestión se califica (Pidió cotización, Compró otra moto, Vendió la moto, Mostró interés, Lo está pensando, Sin dinero por ahora, Sin contestar, No le interesó, Ya compró en otro lado, Ya no tiene la moto, Número errado, Recuperado) y queda en la pestaña **Recuperacion_Gestiones** (conector crm-14, acciones `recup_leer` y `recup_guardar`). Ver `conectores/crm/LEEME_RECUPERACION.md`.

**Ventas de Recuperación y comisiones:** al marcar un cliente como «Recuperado» se elige el producto (RC + AP juntos = $20.000 de comisión · Solo RC = $10.000 · Solo AP = $10.000), el valor cobrado y el valor de la comisión (sugerido, se puede cambiar). Todas las recuperaciones son de Kelli: la comisión entra sola al informe de **Comisiones del mes** en que se guardó (nueva columna «Recuperación», Excel, informe de Kelli, informe anual y gráficas del Inicio). La tarifa está en `assets/recup_core.js`; la comisión de cada venta queda guardada en la hoja y no cambia si la tarifa cambia después.

**Número errado:** el cliente no se descarta. Pasa a «Teléfono por corregir» (debajo de Mi lista de hoy) con los otros números que aparecen en la hoja, un campo para el número correcto y una descarga para corregirlo en Protect; al guardar un número nuevo vuelve a la lista (gestión tipo `telefono` en Recuperacion_Gestiones).

**Imagen de la promoción:** `assets/promo_imagen.html` genera la imagen de 1080 x 1350 para WhatsApp («Promoción válida por tiempo limitado»). Para otro precio o fecha se abre con `promo_imagen.html?precio=290000&hasta=2026-12-15&wa=3001234567&confianza=Respaldado%20por%20Seguros%20Mundial&clientes=700` (solo aparece lo que se escribe; versión vendedora con gancho, beneficios en palabras sencillas y llamado a responder SÍ; la versión anterior quedó en `promo_imagen_v1.html`); con `&tema=` se cambia el color: oscuro (actual), sura (azul vivo), verde, naranja, negro o rojo.

**Contratos · filas para los archivos de RC y AP:** en la pestaña «Fila Google Sheet» hay, además de la fila de Protect, una fila para pegar en el **archivo de RC** y otra para el **archivo de AP** (con su botón «Copiar»). Al **recuperar un contrato**, el aviso de arriba trae los botones «Copiar fila de Protect / RC / AP». Se pegan con Ctrl + V en la columna A de la primera fila vacía; solo salen si el contrato lleva RC o AP.

**Cruce semanal ERP (dos archivos «Plata de terceros»):** se suben los dos archivos juntos (el sistema reconoce cuál es cuál). **Protect Motos:** el «Pactado» de cada negocio debe ser lo que se debe a Protect Motos solamente = columna P de la hoja Protect − RC − AP. **Seguros Mundial:** cada contrato con RC debe tener el RC pactado y **pagado por $152.857**, y con AP, el AP pagado por **$47.000**; no debe haber RC/AP que Protect no tenga ni «Otro seguro» sin explicar. Cruza por placa y, si no hay, por nombre (con la fecha del negocio si el cliente tiene varios contratos). Resultado en cuatro grupos: Consolidados · Pendientes por consolidar · Valores por verificar · En Protect pero no en el archivo (dentro del período del archivo). Excel con todo. Además avisa de forma explícita: si el negocio no está en la hoja Protect, si el archivo marca RC o AP y el contrato no lo tiene en Protect, y si Protect tiene RC o AP y el archivo no lo trae (con las columnas «¿Lleva RC?» y «¿Lleva AP?» archivo frente a Protect, tarjetas que filtran y columnas en el Excel). Requiere el conector crm-17 (lee RC, AP y valores de la hoja Protect).

## Informes (un solo botón para los jefes)
Botón **Informes** (`modulos/informes.html`, debajo de Dashboard): reúne todos los informes para los jefes en tarjetas por tema (Para los jefes · Comisiones · Dinero y pagos · Próximamente) con buscador. Cada tarjeta abre el informe donde vive (módulo, pestaña o botón) y el **Desglose por producto** se muestra dentro de la misma pantalla. Para agregar un informe nuevo basta una línea en la lista `SECCIONES` de `informes.html`; no hay que crear más botones en el menú.

**Más informes** (mismo `reportes.html`): `resumen` (Resumen del mes: vendido, cobrado, para Seguros Mundial, queda para Protect Motos, comisiones guardadas, retorno, mora, vencimientos y meta), `clientes` (cuántos clientes y cuántos cancelados), `mora` (cartera en mora por asesor y antigüedad, **con foto guardada de cada cierre de mes** en la pestaña `Mora_Historico`, conector crm-16), `recaudo` (cuotas pagadas + pagado al firmar), `asesor` (rendimiento por asesor), `meta` (cumplimiento de la meta de contratos), `soatvence` y `omsvence` (renovaciones), `reclam` (reclamaciones), `campana` («Vuelve a protegerte») y `datos` (contratos con datos incompletos).

**Más informes** (mismo `reportes.html`): `resumen` (Resumen del mes: vendido, cobrado, para Seguros Mundial, queda para Protect Motos, comisiones guardadas, retorno, mora, vencimientos y meta), `clientes` (cuántos clientes y cuántos cancelados), `mora` (cartera en mora por asesor y antigüedad, **con foto guardada de cada cierre de mes** en la pestaña `Mora_Historico`, conector crm-16), `recaudo` (cuotas pagadas + pagado al firmar), `asesor` (rendimiento por asesor), `meta` (cumplimiento de la meta de contratos), `soatvence` y `omsvence` (renovaciones), `reclam` (reclamaciones), `campana` («Vuelve a protegerte») y `datos` (contratos con datos incompletos).

**Informes de ventas y seguros** (`modulos/reportes.html?tipo=…`, se abren desde Informes; todos con filtro por año o todos los años, mes y asesor, PDF de una hoja y Excel): `ventas` (contratos de Protect: contado, financiado, RC, AP, valor, cancelados), `mundial` (cobrado, pagado, pendiente y retorno de Seguros Mundial frente a RC + AP de los contratos), `soat` (ventas, valor, cobrado y ganancia), `oms` (pólizas OMS), `cancel` (cancelaciones y motivo) y `renov` (contratos por vencer y lista de los próximos 60 días). Para sumar otro basta una entrada en `REP` de `reportes.html` y una tarjeta en `informes.html`.

## Desglose por producto
Informe **Desglose por producto** (`modulos/producto.html`, se abre desde Informes; para los jefes): como el contrato, muestra **Protect Motos · RC · AP · Pagado en caja**, y de lo pagado en caja cuánto **va para Seguros Mundial** (RC, y el AP si se marca «El AP también se le paga a Seguros Mundial») y cuánto **queda para Protect Motos**. Filtros por año (o todos los años), mes (o todos) y asesor; tabla mes a mes o año a año, contado/financiado y por asesor; PDF de una hoja y Excel (resumen y por contrato). Solo cuenta los contratos que tienen guardados el valor de RC (col. V), de AP (col. Z) y de caja (col. P); los viejos sin esos datos se avisan y no se cuentan. Las ventas de la promoción (RC + AP) entran con RC $152.857 y AP $47.000 y lo demás para Protect Motos. Requiere el conector crm-15 (lee las columnas V y Z).

## Dashboard
Botón **Dashboard** del menú (debajo de Inicio): tablero con un tipo de gráfica distinto según el dato (columnas apiladas, áreas, columnas + línea, palitos, escalera, aro, medidor, barras), con título y total en cada tarjeta (`assets/dashboard.js`). Los valores van en pesos completos (ej. $ 24.000.000). No toca el Inicio ni los demás módulos ni pide datos nuevos: dibuja con lo que el Inicio ya leyó. Paleta azul marino y dorado (colores de Protect Motos). Selector de año; sigue el «Fondo claro / Fondo oscuro» del Inicio.

## Ventana flotante del cliente
Cada vez que se busca un cliente se abre la misma **ventana flotante** (`assets/ficha_cliente.css`): banda azul marino con línea dorada, nombre, CC · Placa · Contrato, y un **sello con el estado** (verde «Al día», naranja «Cobrar hoy / Atraso leve», rojo «Atrasado», azul «Finalizado», gris «Cancelado»). El borde y el fondo suave toman el color del estado; los botones son blancos con borde azul marino (sin color). Se cierra con ✕, Esc o tocando afuera. Aplica en: Cobros (Historial del cliente), buscador del Inicio y ficha del cliente en OMS. No requiere cambiar el conector.

## Corregir la cuota de un pago (Cobros)
En la ventana del cliente (Cobros → Historial del cliente), cada pago tiene el botón **Corregir cuota**: pregunta a qué número de cuota corresponde en realidad, pide confirmación y cambia SOLO ese número en la hoja «Pagos» (la fecha, el valor y el comprobante no se tocan). Deja una anotación en la nota del pago con quién y cuándo lo corrigió. El conector comprueba que la fila siga siendo de ese contrato y de esa cuota antes de cambiarla. Requiere publicar de nuevo `Codigo_UNICO.gs` (acción `corregirCuota`; la lectura de pagos ahora trae el número de fila). Al registrar un pago que se salta una cuota pendiente, ya se avisa (y se aclara que, si no la pagó, debe cancelar y registrar primero esa cuota).

## Imagen de la promoción editable (Recuperación)
En Recuperación → Mensajes → «Promoción vigente» está el panel **Imagen para enviar al cliente**: se cambian el precio, la fecha límite, el WhatsApp, el número de motos protegidas, la línea de confianza y el texto de la cinta; la vista previa se actualiza sola y **Descargar imagen** baja un PNG de 1080 × 1350 listo para WhatsApp (lo que se deja vacío no aparece). Los datos quedan guardados en el navegador. Usa `assets/promo_imagen.html` (parámetros por URL) y `assets/promo_fonts.js` (tipografías incrustadas).

## Cotizador: recuperar contrato para renovar
En el módulo **Cotizador**, arriba, el panel **Renovar a un cliente: recuperar su contrato** busca el contrato anterior (cédula, nombre o placa; mismas acciones `contrato_buscar`/`contrato_traer` del conector de Contratos). «Usar para renovar» llena el cotizador con los datos del cliente y de la moto (valor de la moto de la hoja) y los precios que salen son los **nuevos**. Se escoge con cuál cotizador calcular (el de Contratos, con el valor de la moto, o el de renovación, con factura y Fasecolda); luego la Opción (1 solo hurto/pérdida total, 2 con RC + asistencias) y la forma de pago, y **Crear contrato nuevo con estos valores** abre el módulo **Contratos** con el cliente y la moto cargados, la fecha de hoy, el N° de contrato vacío (se escribe a mano) y Protect, cuota y caja calculados con las reglas nuevas (`assets/cotizador_recuperar.js`; el traspaso va por `pm_renovar`). No cambia el conector.

## Informe para Don Camilo: valores del banco en la imagen
En Inicio → «Informe para Don Camilo»: además de «Dinero en banco (saldo)» hay una casilla **«Consignaciones del mes (si no sale solo)»**; lo que se escriba ahí reemplaza al dato automático. Si la persona corrige a mano el texto del informe, la **imagen y el PDF toman esos valores** (consignaciones, saldo y Dugo Motos) en vez de rehacerse con los datos del sistema.

## Aviso «pagó de más / de menos» sin valor de cuota en la hoja
Al registrar un pago, el aviso compara con el valor de la cuota del contrato. Si el contrato no lo trae (hoja Protect vacía en «valor cuota», plazo 0), ahora compara con lo que el cliente pagó antes (último pago ÷ cuotas que cubría) y lo dice en el aviso; si tampoco hay pagos, avisa que no puede comparar en vez de quedarse mudo. También sugiere ese valor al abrir el pago.

## Registrar pago: cuota sugerida para clientes al día
Al abrir «Registrar pago», el número de cuota se llena solo: la cuota pendiente si ya venció y, si el cliente está al día, la **siguiente cuota sin pagar** (antes quedaba vacío porque la próxima aún no vencía).

## Cliente con varios contratos
- **Cobros:** al abrir el historial desde la lista se busca por **cédula**, así salen todos los contratos del cliente (primero los ACTIVOS y después los demás; en cada grupo, el más reciente primero), cada uno en su ventana con su color, bajo un aviso «Este cliente tiene N contratos».
- **Inicio (buscador):** la ficha muestra arriba una franja «Este cliente tiene N contratos» con un botón por cada otro contrato (N° · placa · estado · fecha) para pasar de uno a otro.


## Cotizador: «Llenar cotización» y «Usar para renovar» son independientes
Al recuperar un contrato, cada fila tiene dos botones que no dependen uno del otro: **⬇ Llenar cotización** pasa al cotizador los datos del cliente y de la moto (nombre, celular, cédula, placa, moto, estado y valor; el mensaje avisa qué falta, p. ej. placa, plazo o Fasecolda) sin crear ningún contrato; **Usar para renovar** solo prepara el contrato nuevo (valor de la moto, plazo, opción y forma de pago) y **Crear contrato nuevo** abre Contratos. Si ya se calculó en el cotizador (con cualquiera de los dos), el contrato usa esos valores; si no, calcula con el valor de la moto del panel.

## Cotizador: las cotizaciones quedan guardadas y se convierten en contrato
- **Se guardan solas:** al descargar el PDF, la imagen, copiar el mensaje o abrir WhatsApp, la cotización se guarda como «Pendiente» en la hoja «Cotizaciones Clientes Nuevos» (no se duplica si no cambió nada; si falta la URL del conector lo avisa). El botón «Guardar cotización» sigue ahí.
- **Se encuentran después:** el panel «Cotizaciones guardadas · busque al cliente» busca por nombre, cédula, placa o ID. Cada fila tiene **Abrir** (vuelve a llenar el cotizador con lo cotizado: datos, valor, plazo, referencia, aseguradora) y **📝 Crear contrato** (elige opción, forma de pago y plazo, marca la cotización como «Aceptó» si se deja la casilla, y abre Contratos con el cliente, la moto y los precios).
- No cambia el conector (usa las acciones `cotRen_guardar/listar/estado` que ya existen); las cotizaciones guardadas antes de este cambio también se pueden abrir.

## Informe «Embudo de renovación» (Informes → Clientes y cobros)
`modulos/embudo.html`. Sin filtro de fechas: toma todos los clientes con mensaje de renovación enviado (hoja Gestiones) y los cruza con las cotizaciones guardadas de **Cotizaciones Renovación** y **Cotizaciones Clientes Nuevos** por cédula, placa o N° de contrato. Muestra cuántos recibieron el mensaje, cuántos cotizaron, aceptaron, no aceptaron, cotizaron sin responder y no cotizaron (con la lista para llamar, primero los pendientes), el valor contratado y, aparte, quién cotizó sin haber recibido el mensaje. Filtros: resultado, asesor y búsqueda; Excel (CSV) y PDF. No cambia el conector (usa `datos`, `renov_gestiones` y `cotRen_listar`).

## Cruce semanal ERP · Excel igual a la pantalla
El botón «⬇ Descargar informe (Excel)» ahora entrega un Excel con colores, como se ve en pantalla: una hoja por archivo (Protect Motos / Seguros Mundial) con resumen y las 4 secciones (verde consolidados, naranja pendientes, rojo valores por verificar, morado en Protect pero no en el archivo), con las mismas columnas de la pantalla (# · Negocio · Cliente · En el archivo · Lo que debe ser · Diferencia · Fila Protect · Estado · Observaciones). Además trae la hoja **«Para gestionar»** (primera): con filtros y dos columnas amarillas vacías, «Gestión / responsable» y «Resultado de la gestión», para ir anotando. Generador propio: `assets/xlsx_estilos.js` (sin internet).

### Cruce ERP · Excel simplificado
El Excel ahora es **una sola hoja «Cliente por cliente»** con 7 columnas: Situación (✔ CONSOLIDADO / ⏳ FALTA / ⚠ EL VALOR NO CONCUERDA), Cliente, Placa, Asesor, Protect Motos (estado en una frase), Seguros Mundial RC y AP (estado en una frase) y Anotaciones (vacía para gestionar). Con filtros y primero lo que hay que resolver. El detalle completo sigue en la pantalla.

### Cruce ERP · RC/AP vacío = no lo lleva
En la hoja Protect, si la columna del RC o del AP está vacía (o dice NO) se entiende que el contrato **no lo lleva**. Si el ERP (Seguros Mundial) trae ese RC o AP, el cruce avisa: «En el ERP está con AP ($47.000) pero en Protect NO lo tiene… Revise Protect», en pantalla y en el Excel.

### Cruce ERP · Excel en dos hojas (versión final sencilla)
El Excel trae solo dos hojas, en el mismo orden del archivo del ERP: **«Protect»** y **«RC y AP»** (Seguros Mundial). Columnas: Cliente · Cédula · Valor en Protect · Valor en ERP · Resultado (✔ CONCUERDA / ⚠ NO CONCUERDA / 🔎 REVISAR) · Qué revisar (una frase). Al final de cada hoja van los clientes que están en Protect y no aparecen en el ERP. La pantalla sigue mostrando el detalle completo.

### Cruce ERP · «Consolidado» manda y no se avisa por RC/AP de un solo lado
- Si en el archivo del ERP el negocio dice **CONSOLIDADO** (columna Estado o cualquier celda de la fila que lo diga), el cliente sale ✔ CONCUERDA y no se verifica nada más.
- Si el RC o el AP está en Protect y no en el ERP (o al revés), **ya no se avisa**: solo se revisan los que lo tienen en los dos lados.
- El Excel ya no lista los contratos que están en Protect pero no en el archivo (en pantalla siguen en la sección 4).
- El Excel del cruce trae la columna **«¿Consolidado en Protect?»** (SÍ si el cliente está en la hoja Protect o el ERP ya lo marca Consolidado; NO si no está) y la columna **«Resultado»** (✔ CONCUERDA / ⚠ NO CONCUERDA / 🔎 REVISAR).
- **Pantalla del Cruce semanal ERP**: ahora muestra lo mismo que el Excel, sencillo: por cada archivo, 4 tarjetas (Clientes · Concuerda · No concuerda · Revisar, que sirven de filtro) y el listado en el orden del ERP con Cliente · Cédula · Valor en Protect · Valor en ERP · ¿Consolidado en Protect? · Resultado · Qué revisar. El detalle por secciones queda guardado en el código (`bloqueDetallado`) sin usarse.

### Cruce ERP · guardar arreglos (conector crm-18)
Cada cliente que no concuerda o hay que revisar tiene el botón **🛠 Arreglar**: se elige qué pasó (**Ya lo arreglé** / **Se deja así (aprobado)** / **Lo estoy gestionando**), un **motivo** de la lista (corregí Protect, corregí el ERP, diferencia aprobada, el cliente ya pagó, sin RC/AP, no estaba en Protect…), una nota opcional y quién lo registra. Se guarda en la hoja nueva **«Cruce_ERP_Ajustes»** (la crea el conector sola). Cuando se vuelve a subir el informe de otra semana, los clientes ya arreglados salen **🛠 ARREGLADO / 👍 ACEPTADO / 🕒 EN GESTIÓN** con su nota, fecha y quién; solo se revisan los que faltan. Si los valores del ERP o de Protect cambiaron después del arreglo, vuelve a salir en **🔎 REVISAR** explicando que cambió. Tarjetas nuevas «Arreglados» y «En gestión»; el Excel trae el arreglo en la columna Resultado. Se puede cambiar o **quitar el arreglo**. **Requiere publicar `Codigo_UNICO.gs` (nueva versión).**

### Cruce ERP · menos avisos innecesarios
- **Tolerancia de $1.000** en el archivo de Protect Motos: diferencias de $1, $450, etc. salen ✔ CONCUERDA (con una nota de cuánto fue).
- Si el ERP tiene de más justo el RC, el AP o los dos, el aviso lo dice: «Parece que el ERP incluye el RC y el AP ($199.857)…».
- **Encontrado por nombre** ya no pide revisión por sí solo: si el valor coincide queda ✔ CONCUERDA con la nota de la fila y placa de Protect; si el valor no coincide, sale NO CONCUERDA.
- **CANCELADO/ANULADO en Protect** sigue saliendo 🔎 REVISAR, con el texto «revise si debe seguir en el ERP».

### Cruce ERP · lo importante: que el cliente no pague menos
- Archivo de Protect Motos: solo es problema (⚠ NO CONCUERDA) si el ERP tiene **menos** de lo que corresponde (más allá de $1.000). Si tiene de más, sale ✔ CONCUERDA con una nota (y la pista de si parece incluir RC/AP).
- Seguros Mundial: solo se avisa si el RC o el AP pactado/pagado es **menor** a $152.857 / $47.000.
- **CANCELADO** en Protect ya no avisa; solo **ANULADO** sale 🔎 REVISAR.
- Tolerancia del cruce ERP subida a **$3.000** (constante `TOL` en `modulos/erp.html`).
- **Cruce ERP · sobrante = RC/AP**: si el ERP tiene de más casi justo el RC y el AP ($199.857 o $200.000), solo el RC ($152.857) o solo el AP ($47.000), el sistema mira la hoja Protect: si el cliente **sí lleva** ese RC/AP → ✔ CONCUERDA (nota «está bien»); si **no lo lleva** → 🔎 REVISAR («el ERP parece sumar el RC y el AP, pero en Protect no los lleva»).
- **Cruce ERP · tolerancia solo de más**: si el cliente pagó de menos se avisa siempre (aunque sea $1); la tolerancia de $3.000 es solo para lo que el ERP tiene de más. Además, la pantalla y el Excel traen la columna **«Fecha del ERP»** (la fecha del negocio que trae el archivo del cliente).
- **Cruce ERP · tabla más clara (opción A)**: encabezado azul oscuro, franja de color a la izquierda de cada fila (verde concuerda, rojo no concuerda, naranja revisar, azul arreglado), valores alineados a la derecha con el valor del ERP en negrita, nombre del cliente con asesor y placa debajo, y la nota de «Qué revisar» completa.
- **Cruce ERP · nombres más claros**: el botón «Arreglar» pasa a **📝 Registrar gestión** (y «✏ Ver / cambiar» cuando ya hay una); la ventana se llama «Registrar gestión», pregunta «¿Cómo quedó este cliente?» (✔ Ya quedó resuelto / 👍 Se deja así / 🕒 Lo estoy gestionando) y el resultado sale **✔ RESUELTO**. Lo ya guardado sigue funcionando.
- **Cruce ERP · Mes y Año**: la pantalla y el Excel traen las columnas **Mes** y **Año** calculadas desde la «Fecha del ERP» (la fecha del negocio del archivo). En la pantalla hay filtros **Mes** y **Año** (las tarjetas se recalculan para el mes elegido); el botón «Descargar informe (Excel)» baja solo lo del mes y año elegidos, y el Excel tiene filtros en el encabezado para filtrar también ahí.
- **Cruce ERP**: la etiqueta de resultado (REVISAR / NO CONCUERDA / RESUELTO…) ahora también se puede pulsar (lleva ▾) y abre «Registrar gestión», igual que el botón de la última columna.
- **Cruce ERP**: el botón **📝 Actualizar estado y nota** (✏ Cambiar estado / nota si ya hay una) ahora va debajo de la etiqueta de Resultado en cada cliente que no concuerda o hay que revisar (ya no hay columna «Acción» al final, que quedaba fuera de la pantalla). La nota guardada se ve en «Qué revisar» y se recuerda en las próximas semanas.
- **Cruce ERP · columna Nota**: la tabla y el Excel traen la columna **Nota** (la que escribe el usuario al registrar la gestión, con quién y cuándo), separada de «Qué revisar» (lo que detectó el sistema). En la pantalla se puede pulsar la celda de la nota para escribirla o cambiarla.
- **Cruce ERP · nota editable**: la nota es un cuadro de texto libre que se puede **modificar cuando quiera** (se pulsa la celda de Nota o el botón «Cambiar estado / nota»); el «Motivo rápido» solo ayuda a escribir la frase. Al guardar de nuevo se actualiza la misma fila de «Cruce_ERP_Ajustes» (no se duplica).
- **Cruce ERP · nota para cualquier cliente**: todos los clientes tienen su botón/celda de nota, también los que ya concuerdan (**📝 Agregar nota** / ✏ Editar nota). En esos casos solo se guarda la nota (decisión «NOTA»), sin cambiar el estado. Para los que no concuerdan hay además la opción «Solo dejar una nota (no cambia el estado)». La nota sale en pantalla y en el Excel.
- **Cruce ERP**: la columna «¿Consolidado en Protect?» ahora se llama **«¿Ya lo pagó Dugo Motos?»** (pantalla y Excel; misma regla: SÍ si el cliente está en la hoja Protect o el ERP ya lo marca CONSOLIDADO). La tabla usa todo el ancho de la pantalla y es más compacta para que la columna **Nota** se vea completa.
- **Cruce ERP**: la columna ahora se llama **«Pago de Dugo Motos»** y dice **✔ Ya lo pagó** / **Aún no** (en el Excel «Aún no lo ha pagado»). Misma regla de antes.

## Cruce ERP: barra para mover la tabla de lado
Se agregó una barra azul arriba de cada tabla (queda fija al bajar) para deslizar a la derecha y ver la columna Nota. Se sincroniza con la barra de abajo.

Actualización: la barra de lado a lado ahora es un control propio (botones Izquierda/Derecha y deslizador dorado) porque la barra nativa no se veía en algunos navegadores.

Diseño de la barra de desplazamiento: ahora es una barra delgada, blanca, con flechas circulares y deslizador navy (más sobria).

## Revisión de ortografía
Se revisaron tildes, mayúsculas y minúsculas de los textos visibles de todo el CRM. Corregido: «(sin descripción)» en Inicio y Verificación bancaria. Los nombres de hojas de Google (p. ej. «Historico polizas») y los encabezados que vienen en los archivos del proveedor no se cambian para no romper la lectura.

## Renovar: «Usar para renovar» trae la última cotización guardada
Al pulsar «Usar para renovar», el sistema busca en el historial de cotizaciones (por cédula o nombre) la más reciente del cliente y llena valor de la moto, plazo y forma de pago (y RC/AP si ya aceptó). Si no hay cotización, deja el valor del contrato anterior. No requiere código nuevo de Apps Script.

Actualización renovar: en «Usar para renovar» los campos ahora son **Valor factura** y **Valor Fasecolda** (traídos de la última cotización guardada); el valor a garantizar se calcula con ambos (el menor entre factura/1,1 y Fasecolda/1,1), igual que el cotizador de renovación.

Actualización renovar: en «Recuperar contrato» hay un botón **📋 Traer cotización guardada** que lista todas las cotizaciones del cliente (hoja de renovaciones y hoja de clientes nuevos) y permite traer la elegida al cotizador. Además, «Usar para renovar» deja un selector para cambiar de cotización.

## Cobro a clientes: pagos partidos
Una cuota queda pagada cuando la suma de las consignaciones con ese mismo N° de cuota llega al valor de la cuota (tolerancia $1.000). Al registrar el segundo pago, el sistema propone solo lo que falta y avisa «queda completa la cuota». Mientras no se complete, la cuota sigue pendiente y la ficha muestra «Pago partido: cuota 4, abonó $X, faltan $Y». Un pago de varias cuotas se reparte en partes iguales. Los pagos históricos cuentan completos.

## Comisiones · informe de Kelli: nombre del cliente y ajuste de la comisión
El informe (PDF, Excel e histórico) ahora trae una segunda hoja «Detalle de las ventas» con cliente, placa/vehículo, tipo y comisión de cada venta. En «Detalle de las ventas de Kelli» (pantalla) cada comisión se puede cambiar a mano con motivo opcional; se guarda en la hoja de configuración por mes (clave ajuste:AAAA-MM:id), suma en una línea «Ajustes manuales» y se puede quitar para volver a la tarifa. Usa la acción guardarClave que ya existe: no requiere código nuevo de Apps Script.

## Cruce ERP: un solo archivo y columna «Archivo»
Se puede subir solo el archivo de Protect Motos, solo el de Seguros Mundial o los dos: el cruce y el Excel se hacen con lo que se suba. Si el sistema no reconoce de quién es un archivo, pregunta (Aceptar = Protect Motos, Cancelar = Seguros Mundial). Nueva columna «Archivo» (Protect Motos / Seguros Mundial) en la tabla de pantalla y en el Excel.

Actualización Cruce ERP: selector «¿Qué va a subir?» con tres botones (Los dos archivos / Solo Protect Motos / Solo Seguros Mundial). En «solo» se lee un archivo y se avisa si parece ser del otro.

Cruce ERP: archivo «todo junto». Se reconoce solo el archivo «Plata de terceros · Protect Motos, RC y AP» (hoja «Reporte por cliente», con columnas Protect Motos, RC y AP y su «cómo va»). Se separa en una parte Protect Motos y una parte RC y AP y se cruzan con las mismas reglas de siempre; «No lleva» no cuenta, «Pendiente por recaudar» cuenta como no pagado. Opción nueva «Un archivo con todo junto» en el selector.

Corrección Cruce ERP «todo junto»: se lee la columna **Ya pagó** (todo lo que el cliente ha pagado) y se compara con la columna P de Protect (Protect + RC + AP). Una sola tabla, una fila por cliente; solo se avisa si pagó menos. Columna Archivo = «Protect + RC + AP».

Cruce ERP: botón «✖ Quitar este archivo» en cada caja de archivo cargado, para dejar de leerlo (el resultado de ese archivo desaparece; se puede volver a subir).

Cruce ERP: (1) cada archivo cargado tiene los botones «🔄 Cambiar por otro archivo» y «✖ Quitar este archivo»; (2) casilla «Perdonar faltantes de hasta $» (por defecto $1.000, se recuerda en el navegador, 0 = avisar siempre): si al cliente le faltan solo unos pesos queda CONCUERDA con una nota.

Comisiones · Kelli: cada venta tiene casilla de nota (se puede guardar sola, sin cambiar el valor) y casilla de valor; botón «Guardar valor y nota». La nota sale en la 2.ª hoja del informe y en el Excel de detalle.

Comisiones · Kelli: el valor de una venta admite negativos (descuento, ej. -20000, que resta del total) y operaciones simples (40000-10000, 25.000+5.000). Los negativos se muestran como «-$20.000» y «Descuento (tarifa …)» en el informe.

Comisiones · Kelli: los valores negativos se muestran en rojo en el detalle del informe.

Versiones: cada pantalla muestra «versión de la pantalla» (ej. ER-04dic-B en Cruce ERP, CB-04dic-A en Cobros, SC-04dic-A en Comisiones, CZ-04dic-A, BK-04dic-A) y el pie del menú muestra «Sistema v2026.12.04 · conector crm-18». Los archivos de assets y las pantallas se piden con ?v=20261204b para que el navegador no use copias viejas (caché). En cada entrega se sube ese número.

Corrección: el conector ahora acepta las claves «ajuste:» (ajustes de comisión de Kelli). Antes daba «Clave no válida». Versión del conector: crm-19 (hay que pegar el código nuevo y publicar «Nueva versión»).

## Revisión de diseño (04-dic-2026)
- Se quitaron los emojis que habían vuelto en el Cruce ERP (selector de archivos, zona de arrastre, avisos y «escribir nota») y en otros módulos: ahora todo usa los íconos de línea sobrios.
- Botón «Cambiar por otro archivo» en gris (el dorado queda solo para la acción principal).
- El subtítulo del encabezado (Comisiones, Cotizador) vuelve a ir debajo del título, no pegado.
- Solo cambia la presentación (HTML/CSS/JS); el conector de Apps Script no cambió.
- Ajuste general: los emojis se cambian por íconos de línea en TODO el texto de TODAS las pantallas (menú, tablas, avisos, ventanas), no solo en botones y títulos. Solo HTML/JS; el conector no cambió.
- Contratos: botones más sobrios (acción principal en azul marino, las demás con borde; «Nuevo contrato» ya no es rojo sólido). Solo HTML.
- Valor cobrado a Dugo Motos: tarjetas blancas con línea fina de color (sin degradados verdes, rojos y azules) y botones sobrios. Solo HTML.
- Diseño sobrio en todas las pantallas: botones principales en azul marino, tarjetas de indicadores en un solo azul con línea dorada, Dashboard y Recuperación con un solo acento. Solo HTML/CSS.
- Contratos: encabezados de tarjeta claros con marca verde, botones de confirmar (Descargar PDF, Guardar) en verde sobrio. Verde sobrio (#2f6f57) para confirmar/guardar en todas las pantallas. Solo HTML/CSS.
- Asesora Angie: nombre completo «Angi Beth de los Ángeles Durán» (assets/asesores.js; sirve para Angie, Angi, Angi Beth o Angibeth). Solo HTML/JS.
- Comisiones Kelli: la venta modificada a mano sale de su grupo (ya no se cuenta dos veces) y el ajuste muestra su valor real (antes mostraba la diferencia, p. ej. -30.000 en vez de -15.000). El total no cambia. Solo HTML.
- Comisiones Kelli: una venta con valor negativo ya NO suma ni resta: queda como «sin comisión» (se ve en rojo en el detalle y en una fila aparte del resumen) y el total solo suma las demás. Solo HTML.
- Informe de Kelli al imprimir/PDF: el resumen en una hoja completa y el detalle en otra hoja completa (letra compacta para que el detalle quepa). Solo HTML.
- Comisiones de Kelli: botón «Cuenta de cobro (Word)». Genera un .docx (a nombre de Negociemos Group S.A.S.) con el valor del informe (editable), valor en letras, detalle, datos de pago y firma. Cédula, celular, ciudad y cuenta se recuerdan en el equipo. Solo HTML/JS.
- Cuenta de cobro de Kelli: cédula 1.017.236.213 ya viene escrita (se puede cambiar). Solo HTML.
- Cuenta de cobro de Kelli: sin datos del banco. Solo HTML/JS.
- Cuenta de cobro de Kelli: sin celular. Solo HTML/JS.

## Maestro de clientes (04-dic-2026)
- Nuevo botón «Maestro de clientes» en el menú (Operación): busca un cliente y permite corregir nombre, cédula, fecha de nacimiento, celular, correo, dirección, placa y asesor, sin entrar a Google Sheets.
- Pide confirmación mostrando el dato de antes y el de después. Valida celular (10 números), correo y que la cédula/nombre no queden vacíos.
- **Cambia el código de Apps Script (versión crm-20):** es lo único que escribe en la hoja Protect, solo esas columnas y solo en la fila del N° de contrato. Si otra persona cambió el dato mientras tanto, no lo pisa. Si el contrato está repetido en la hoja, no deja guardar.
- Cada cambio queda en la pestaña nueva «Cambios_Clientes» (fecha, contrato, cliente, dato, antes, después, quién) y se ve al final de la pantalla.
- No se edita desde aquí: valores, fechas de contrato, estado/cancelación (eso sigue en Contratos y Cobro a clientes).
- Diseño más sobrio en Cobros, Clientes OMS, SOAT y Comisiones: cifras en azul marino, tarjetas OMS en un solo azul, gráficas en paleta sobria, botones de descarga en azul y el informe general de comisiones con encabezado único y celdas claras. Solo HTML/CSS/JS.
- Cobro a clientes: rediseño. Indicadores agrupados en 3 bloques (Cartera, Cobro, Renovaciones) con marca de color a la izquierda, paneles con encabezado claro y marca dorada, tablas con filas alternas y buscador más claro. Solo HTML.
- Un solo CRM (solo HTML/CSS, sin cambios en Apps Script): todas las pantallas comparten el mismo encabezado azul marino con línea dorada (logo, título y subtítulo del mismo tamaño y sin íconos), el mismo fondo gris claro, las mismas tarjetas blancas con borde fino, los mismos títulos con barrita dorada, los mismos indicadores (tarjeta blanca, línea dorada arriba, cifra azul marino) y la misma tabla. Inicio, Dashboard y Gestión de reclamaciones ahora usan el mismo encabezado. Letra única Lato (también en los títulos; se quitó Montserrat). Todo vive en assets/corporativo.css y assets/tipografia.css.
- Títulos de sección estilo informe: cada panel y cada tarjeta de gráfica lleva su título en MAYÚSCULAS dentro de una franja gris clara (Lato). Solo HTML/CSS (assets/corporativo.css).
- Revisión de las 12 pantallas del menú (Inicio, Dashboard, Informes, Contratos, Cotizador, Cobro a clientes, Precobro, Valor cobrado a Dugo Motos, Cruce ERP, Verificación bancaria, Facturación Mundial, Gestión de reclamaciones): mismos títulos en franja, indicadores y encabezado. Dashboard e Inicio también llevan los títulos de tarjeta en franja; Valor cobrado a Dugo Motos usa los mismos indicadores; Informes con línea dorada en todas las tarjetas. Solo HTML/CSS.
- Contratos: restricción de edad. Con la fecha de nacimiento (contra la fecha de hoy), si el cliente es menor de 18 o mayor de 69 años y 364 días, el AP queda bloqueado (casilla desactivada, aviso rojo y no se genera la fila ni el certificado de AP). Si el contrato ya traía AP (renovación o contrato cargado) se permite hasta 75 años y 364 días. Protect Motos y RC no tienen restricción de edad: si el cliente es menor de 18 solo se muestra el aviso. Solo HTML (no cambia Apps Script).
- Corrección: el Maestro de clientes salía en blanco al abrirlo desde el menú (faltaba su sección en index.html). Ya abre normal. Solo HTML.
- Editar datos del cliente desde cualquier pantalla (solo HTML/JS, reutiliza el conector crm-20): nuevo botón «Editar datos» en Cobros (cuotas y renovaciones), «Editar cliente» en Valor cobrado a Dugo Motos, «Editar datos del cliente» en la ficha de Recuperación y en la ficha de la búsqueda general del Inicio. Abre el Maestro de clientes en una ventana flotante (assets/editar_cliente.js + clientes.html?modal=1), guarda en la hoja Protect y deja registro en «Cambios_Clientes». Al guardar, la pantalla se actualiza sola. Clientes OMS y SOAT usan otras hojas: pendientes.
- Maestro de clientes por hoja: el cliente se ve por secciones, una por cada hoja de Google Sheets donde aparece (se busca por cédula): Protect (ya existía), SOAT, Clientes OMS, RC y AP. Solo se pueden editar datos personales (nombre, cédula, celular, correo, dirección, placa…); fechas, valores, estados y fórmulas salen en gris con candado. Consolidado no se incluye (es automático). Cada hoja guarda su cambio por separado y lo anota en su propia pestaña «Cambios_Clientes». CAMBIÓ EL APPS SCRIPT: acciones nuevas maestro_leer / maestro_guardar en SOAT, OMS y Cobros (RC/AP) → hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- Maestro de clientes: «Datos del contrato» ahora se ve en tres grupos con fondo claro (Contrato · Dinero · Fechas y cliente) y dice qué cubre (Protect + RC + AP). Solo HTML/CSS.
- Maestro de clientes: menos verde. Las secciones por hoja, las etiquetas y el cursor de las cajas usan el azul de Protect; los botones «Guardar» son azul marino (solo el «Sí, guardar» de la confirmación sigue verde). Solo HTML/CSS.
- Corrección: el PDF del contrato (Generador de contratos) salía con rayas doradas y cajitas en cada dato porque el estilo de los indicadores (KPI) le llegaba por error a los campos del contrato. Ya no le aplica: el contrato vuelve a verse como era. Solo CSS (assets/corporativo.css).
- Corrección 2 del contrato: las rayas doradas seguían saliendo en varios datos (cuadros de la carátula y totales). Ahora el estilo de indicadores no le llega a NADA dentro del documento (.sheet). Solo CSS.
- Contrato otra vez como lo venían usando: se devuelven los encabezados azul marino de las tablas de coberturas, la letra Montserrat de los títulos del documento y el borde dorado de los cuadros RC/AP marcados. El resto de los cambios del día se queda. Solo HTML/CSS.
- Pantalla de llenar contratos: se queda con el diseño unificado y se arregla el espacio de los títulos de cada cuadro (estaban pegados al borde). El documento PDF del contrato no cambia. Solo HTML/CSS.
- Corrección del PDF del contrato: al imprimir/descargar salía la franja azul «Generador de contratos» y el fondo gris de pantalla. Ahora el encabezado y el fondo no salen en lo impreso: el PDF queda como el que usaban. Solo CSS (assets/corporativo.css).
- Limpieza: el paquete traía archivos viejos en la carpeta principal (borrador.html con números de ejemplo, Protect_Motos_Cobros.html, Codigo_cobros.gs viejo, imágenes y muestras). Se movieron a _archivo_viejo (ya no van en el zip). borrador.html y Protect_Motos_Cobros.html ahora solo redirigen al CRM actual (index.html). Se agrega LEEME_PRIMERO.txt: abrir SIEMPRE index.html. Sin cambios de Apps Script.

## Precobro del proveedor: número en las hojas AP / RC (20261205y)
- Al poner el número del precobro, ahora se lee la hoja con más cuidado: además de la columna de cédula fija, también se miran otras columnas cuyo título diga cédula / identificación / documento; las cédulas con puntos, «CC», ceros a la izquierda o guardadas como número se entienden igual.
- Si algún cliente «no está en la hoja», la pantalla explica cómo se leyó la hoja (pestaña, cantidad de filas, columna y ejemplos) y avisa si esa cédula aparece en OTRA pestaña del mismo archivo (nunca se escribe en otras pestañas).
- Cambió el código de Apps Script (conector de Contratos → Codigo_UNICO.gs): hay que publicarlo como «Nueva versión».

## Precobro: búsqueda también por NOMBRE (20261205y)
- Si la cédula del precobro no aparece en la hoja AP/RC, ahora se busca por nombre (apellidos y nombres en cualquier orden, sin tildes). Solo se acepta si hay UNA sola fila que coincida.
- La pantalla lista los «Encontrados por NOMBRE» con la cédula del precobro, la de la hoja y la fila, para que se revise.
- Cambió Apps Script (conector Contratos → Codigo_UNICO.gs): publicar «Nueva versión».

## Precobro: búsqueda por nombre más estricta (20261205y)
- Revisando el Excel real de AP se vio que una coincidencia «parcial» podía confundir personas. Ahora el nombre debe ser IGUAL (mismas palabras, cualquier orden, sin tildes) y de una sola fila. Cambió Apps Script: publicar «Nueva versión».

## Precobro: registro de números y regla de no borrar (20261205y)
- Cada número que el Precobro escribe en AP/RC queda anotado en la pestaña «Cambios_Clientes» de esa hoja (fecha, fila, cliente, antes, después). Se agregó la «Regla de oro: nunca borrar» a CLAUDE.md. Cambió Apps Script: publicar «Nueva versión».

## Precobro: el aviso verde aclara que es el recuerdo de otro día (20261205y)
- El mensaje «Ya se escribió… No estaban en la hoja» es lo guardado de esa vez; ahora lo dice claro y recuerda pulsar «Ver qué se va a escribir» para revisar con la hoja de hoy. Solo HTML (sin cambio de Apps Script).

## Precobro: el resultado dice qué versión del conector respondió (20261205y)
- Con el Excel real de AP se comprobó que el código nuevo SÍ encuentra a los 17 clientes agregados. Si la pantalla sigue diciendo «no están», es que responde un conector VIEJO: ahora la pantalla lo avisa en rojo y muestra la versión («precobro-v12») y los datos de cómo leyó la hoja. Cambió Apps Script (publicar «Nueva versión»).

## Nueva pantalla «Revisión de hojas» (20261205y)
- Compara Protect (columnas «Lleva RC» U y «Lleva AP» W) con las hojas de RC y AP, por cédula y por nombre. Listas: faltan en AP, faltan en RC, misma persona con otra cédula, están en la hoja pero Protect no marca SI, contratos repetidos. Se descarga en Excel y se puede incluir/excluir cancelados.
- Solo LEE (acción `revisar_hojas` en el conector de Contratos): no escribe ni borra nada. Cambió Apps Script: publicar «Nueva versión».

## Revisión de hojas: se quitó «contratos repetidos» (20261205y)
- Un mismo cliente puede tener varios contratos, así que esa lista no aplica y ya no se muestra. Solo HTML.

## Revisión de hojas: botón «Agregar a la hoja» (20261205y)
- En las listas «Dicen AP/RC en Protect y no están» se marcan clientes, «Ver vista previa» y «Confirmar y agregar». Solo AGREGA filas nuevas al final de la hoja de AP o RC con datos de Protect (mismo orden de columnas que Contratos); nunca cambia ni borra filas. Antes de escribir vuelve a comprobar cédula/nombre (no repite), pide los datos mínimos (cédula, nombre, fechas) y anota cada fila en «Cambios_Clientes». Máximo 40 por tanda. Lo que Protect no tiene (sexo, ciudad, Fasecolda, etc.) queda vacío. Acción `agregar_hojas`; cambió Apps Script: publicar «Nueva versión».

## Revisión de hojas: los contratos «Anulado» no se listan (20261205y)
- Por defecto la revisión también deja fuera los contratos anulados (casilla para incluirlos). Solo HTML.

## Revisión de hojas: ya no excluye a nadie por su estado (20261205y)
- Las hojas de AP y RC son informativas para los pagos a Mundial, así que la revisión muestra TODOS los contratos (activos, cancelados, finalizados y anulados). La casilla ahora es «Ocultar cancelados, finalizados y anulados» y viene sin marcar. Solo HTML.

## Precobro: siempre relee la hoja y avisa si se borró el número (20261205y)
- Cada vez que se pulsa «Ver qué se va a escribir» o «Poner número», se lee la hoja de Google de ese momento y se descarta lo que la pantalla recordaba de antes («ya tenía el número…»). Si el número se borró en la hoja, lo dice y lo vuelve a escribir en la celda vacía. Solo HTML.

## Cobros: lo que sobra de un pago cubre las cuotas anteriores incompletas (20261205y)
- Si un cliente paga de más una cuota (ej. $136.970 por la cuota 4 de $76.990) porque incluye lo que faltaba de cuotas anteriores, lo que sobra se aplica primero a las cuotas anteriores que quedaron incompletas, de la más antigua a la más nueva. Así no hay que partir ni cambiar las consignaciones en la hoja de Pagos. Solo HTML (modulos/cobros.html, función abonosPorCuota).

## Cobros: «al día por saldo» y aviso de valores raros al registrar un pago (20261205y)
- Un cliente NO está en mora si lo pagado en total alcanza para todas las cuotas ya vencidas (desde la cuota 2; la 1 se paga al firmar), aunque un pago grande haya quedado puesto en una sola cuota. La ficha dice «Al día por saldo: ha pagado $X de $Y que debía a hoy». Si el dinero no alcanza, sigue en mora.
- Al guardar un pago, si el valor es menor al 10 % o mayor a 2,5 veces lo que valen las cuotas escritas (ej. $78 o un cero de más) sale un aviso con «Aceptar / Cancelar». Solo HTML (modulos/cobros.html); no cambia Apps Script ni la hoja de Pagos.

## Inicio: «Hojas de asesores» para imprimir (20261205z)
- En «⬇ Reportes» del Inicio hay un botón nuevo «👤 Hojas de asesores (para imprimir)». Crea una hojita por asesor, con su NOMBRE, de las ventas del año elegido en «Período» (o el año actual): contratos vendidos, con RC, con AP, mejor mes, gráfica mes por mes y comparación con el año anterior. Salen 6 por hoja carta, con líneas punteadas para recortar; se imprime o se guarda como PDF desde la ventana nueva. Usa los datos que el Inicio ya cargó (solo lectura, no escribe nada en las hojas). No cambia el Apps Script, solo HTML.
- Hojas de asesores: la gráfica de cada mes muestra tres barras juntas: Protect Motos (azul marino), RC (dorado) y AP (azul medio), con sus números. Solo HTML.
- Hojas de asesores: letra más grande (números sobre las barras, meses, etiquetas) para que se lea bien impresa en opalina carta. Solo HTML.

## Inicio: tarjetas de asesores con foto «Protegiste N motos» (20261205za)
- El botón «👤 Hojas de asesores (para imprimir)» de «⬇ Reportes» ahora abre una ventana donde se puede subir la FOTO de cada asesor (opcional) y luego «Crear tarjetas para imprimir». Cada tarjeta lleva: foto, «PROTEGISTE N motos en el año», comparación con el año anterior, contratos con RC y con AP (con su %), mejor mes y 12 barritas mes a mes. Salen 8 por hoja carta con líneas punteadas para recortar. Sin foto, queda un círculo «Pega tu foto».
- Las fotos se guardan SOLO en el navegador de ese computador (no se envían a Google ni a las hojas); se reducen a un tamaño pequeño. Si se cambia de computador o se borran los datos del navegador, hay que subirlas otra vez. Solo lectura de ventas: no escribe nada en las hojas. No cambia el Apps Script, solo HTML.

## Tarjetas de asesores: espacio de la foto más grande (20261205zb)
- La foto ahora va en un rectángulo vertical grande (23 × 31 mm) en vez de un círculo pequeño, para que no se corte la cara. La foto se guarda un poco más grande (300 × 400) y al recortar se prioriza la parte de arriba (la cabeza). Las fotos ya subidas conviene subirlas otra vez para que usen el nuevo recorte. Solo HTML.

## Tarjetas de asesores: frase motivadora en el espacio en blanco (20261205zc)
- En cada tarjeta, entre los cuadros y las barritas, ahora va un recuadro con la frase: «[Nombre], cada año es un tramo más de carretera. Qué bueno ir contigo en este viaje.» (usa el primer nombre del asesor). La frase la escogió la dueña. Solo HTML.

## Tarjetas de asesores: sin gráfica, la frase ocupa todo el espacio (20261205zd)
- Se quitó la gráfica de barritas mes a mes de la tarjeta para que la frase motivadora sea lo más importante: ahora es más grande y ocupa el espacio que quedaba. Solo HTML.

## Tarjetas de asesores: frase en letra cursiva y «¡Gracias!» (20261205ze)
- La frase de la tarjeta va en letra cursiva «Great Vibes» (archivo nuevo `assets/fonts/great-vibes-400-latin.woff2`, funciona sin internet; solo se usa en esta frase, el resto del CRM sigue en Lato). El nombre del asesor va en Lato negrilla dorada (para que se note la mayúscula) y al final dice «¡Gracias!». La ventana de impresión espera a que carguen las letras antes de abrir el diálogo de impresión. Solo HTML.

## Tarjetas de asesores: Protect Motos, elegir a quiénes imprimir, nombre en cursiva (20261205zf)
- Cada tarjeta ahora trae un cuadro «Protect Motos» con los contratos vendidos (además de RC, AP y mejor mes).
- En la ventana de «Hojas de asesores» cada asesor tiene una casilla; se pueden «Marcar todos» / «Quitar todos» y solo se crean las tarjetas de los marcados (muestra «N de M marcados»).
- El nombre dentro de la frase vuelve a ir en la letra cursiva (Great Vibes) en dorado, como la muestra que aprobó la dueña.
- Arreglo en modo claro: el menú «⬇ Reportes» del Inicio tenía letras oscuras sobre fondo oscuro y no se veía; ahora en modo claro el menú es blanco con letras azul marino (regla nueva al final de `assets/corporativo.css`). El modo oscuro no cambió. Solo HTML/CSS.

## Tarjetas de asesores: la letra cursiva ahora viene dentro de index.html (20261205zg)
- Si el archivo de la letra (`assets/fonts/great-vibes-400-latin.woff2`) no estaba en el computador, la frase salía en una letra de reserva (tipo Comic Sans), más grande, y el texto se cortaba. Ahora la letra Great Vibes va incrustada dentro de `index.html` (constante `FUENTE_CURSIVA`), así funciona aunque solo se reemplace ese archivo. La letra de reserva ahora es sobria (Georgia cursiva) y, si el texto no cabe, el CRM reduce solo el tamaño hasta que quepa antes de imprimir. Solo HTML.

## Tarjetas de asesores: logo más grande (20261205zh)
- En la tarjeta de cada asesor el logo de Protect Motos pasó de 7 mm a 13 mm de alto para que se vea bien al imprimir. Solo cambia `index.html`; el Apps Script no cambió.

## Tarjetas de asesores: marcas de corte en cruz y hoja carta (20261205zi)
- Se quitó la línea punteada; ahora cada tarjeta lleva cruces de corte en sus esquinas. La hoja es tamaño carta (8 tarjetas por hoja, cada hoja con su propio margen) y «¡Gracias!» quedó alineado dentro del recuadro. Solo `index.html`; el Apps Script no cambió.

## Tarjetas de asesores: mismo formato, más grandes, 4 por hoja carta (20261205zj)
- Se conserva el formato de la tarjeta (foto a la izquierda, nombre, logo, cuadros y frase) pero ampliado 30 %. Caben 4 por hoja carta puesta en horizontal (2 × 2), con cruces de corte. Solo `index.html`; el Apps Script no cambió.

## Verificación bancaria: asignar a mano una consignación (20261205zk)
- En cada movimiento «Sin identificar», «Dudoso» o «Fecha cercana» hay un botón «✏️ Asignar a mano». Se elige de qué es (Cliente de Negociemos, Cliente de Protect Motos, SOAT u Otro) y se escribe el nombre o detalle. Queda como «Ya anotado» y deja de contar como sin identificar.
- Se guarda en el navegador y, si se deja marcada la casilla, también se escribe en la columna G de la hoja del banco (con la acción que ya existía, `banco_anotar`: solo en celdas vacías). «Quitar lo anotado» nunca borra lo escrito en la hoja. El Apps Script no cambió.

## Verificación bancaria: el pago asignado a mano se registra en la hoja Pagos (20261205zl)
- «Asignar a mano» ahora también registra el pago en la hoja **Pagos** (casilla marcada por defecto): cliente de Negociemos o de Protect Motos (con N° de contrato y cuota), SOAT u Otro (contrato «SOAT» / «OTRO»). Queda con la fecha y el valor del banco, la nota «Consignación banco · …» y «Registrado por: Verificación bancaria (manual)». Al leer otra vez el banco, ese movimiento sale «Identificado» solo.
- **Cambia el Apps Script (versión crm-21, acción nueva `banco_pago_manual`):** solo AGREGA una fila al final de Pagos. No modifica ni borra filas; si ya hay un pago con la misma fecha, valor y contrato, no lo repite. Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».

## Verificación bancaria: «Cliente de Negociemos» sin pedir datos (20261205zm)
- Al elegir «Cliente de Negociemos» ya no pide contrato, cuota ni nombre. Registra el pago con contrato «NEGOCIEMOS», cliente «Negociemos Group · hacer cruce» y la nota «Hacer cruce con Negociemos Group». Solo HTML; el Apps Script sigue en crm-21.

## Inicio: el buscador de gráficas y el botón Actualizar ahora responden (20261205zn)
- «Buscar gráfica…» no mostraba nada cuando las secciones estaban plegadas (solo se ve «Resumen» abierto): ahora, mientras se escribe, las gráficas que coinciden se muestran aunque su sección esté plegada.
- «↻ Actualizar» solo releía Cobros y Conciliación y no mostraba que trabajaba: ahora vuelve a leer también SOAT, Clientes OMS y Renovaciones, avisa «Actualizando…» y se bloquea unos segundos para no pulsarlo dos veces. Solo `index.html`; el Apps Script no cambió.

## Verificación bancaria: nombre opcional en «Cliente de Negociemos» (20261205zo)
- Al elegir «Cliente de Negociemos» aparece el campo «Nombre del cliente (opcional)». Si se llena, el cliente queda como «Negociemos Group · Nombre · hacer cruce»; si se deja vacío, como «Negociemos Group · hacer cruce». La nota sigue diciendo «Hacer cruce con Negociemos Group». Solo HTML; el Apps Script sigue en crm-21.

## Verificación bancaria: «¿De quién es esta consignación?» (20261205zp)
- La ventana de «Asignar a mano» ahora pregunta el **concepto** (cuota de cliente de Negociemos que consignó a la cuenta por error, cuota de Protect Motos mal consignada, SOAT u otro) y **de qué cliente es**: se busca escribiendo nombre, cédula o contrato entre los clientes de la hoja Protect y se llenan solos contrato y cédula. También hay cuota y observación.
- Al guardar se agrega una fila en **Pagos** (cliente real, contrato/cédula, nota «Consignación banco · … · Concepto: …»), por lo que el cruce del banco la identifica sola y muestra el concepto. También se escribe «Cliente · concepto» en la columna G de la hoja del banco (solo celdas vacías). Solo HTML; el Apps Script sigue en crm-21.

## Verificación bancaria: pantalla reorganizada y botón «Registrar pago que no es de un cliente» (20261205zq)
- Una sola barra arriba con período, tolerancia, «Ignorar intereses…» y un único botón «Leer banco y pagos». Tres tarjetas que también filtran la tabla (Identificadas / Por confirmar / Sin identificar; al abrir queda «Sin identificar»; pulsar la misma otra vez muestra todas). El total que entró al banco va en el título de la tabla.
- «Pagos que no aparecen en el banco», «Resumen del dinero que entra» y «Usar otra hoja» quedan plegados al final. Se quitó la versión de la pantalla del encabezado.
- Botón nuevo **«➕ Registrar pago que no es de un cliente»**: pide fecha y valor de la consignación, concepto (cuota de Negociemos, cuota de Protect Motos mal consignada, SOAT u otro), cliente o detalle y observación; agrega una fila en Pagos y el cruce la une con el banco por fecha y valor. Solo HTML; el Apps Script sigue en crm-21.

## Verificación bancaria: vista «en vivo» (20261205zr)
- **Solo cambia `modulos/banco.html` (HTML/CSS/JS). El Apps Script NO cambió** (sigue en crm-21).
- Arriba, indicador «En vivo · actualizado hh:mm:ss · cada 30 s»: la pantalla vuelve a leer la hoja Pagos y la hoja del banco cada 30 segundos.
- Tarjetas por año («Entró en 2026», 2025…, «Total de todos los años») con el total y el número de consignaciones; al hacer clic filtran la tabla. Respetan las descripciones marcadas como «no es de cliente».
- Botones de mes del año elegido; pestañas Todas / Sin identificar / Por confirmar / Identificadas (abre en «Todas»).
- Tabla agrupada por año y mes (más recientes arriba) con columnas Fecha, Descripción, Valor, Cliente, Estado, Acción. Etiqueta «NUEVA» en lo que llegó desde la última lectura. Botones «Asignar» (a mano) y «Confirmar» (escribe el nombre en la hoja del banco solo en celdas vacías, con aviso).
- Ajustes (tolerancia de fecha, ignorar intereses, otra hoja) quedan escondidos en el botón «Ajustes». Se muestra todo el historial (ya no hay «últimos 15 días»).
- Se conservan: «Registrar pago que no es de un cliente», Excel, Imprimir, «Anotar los nombres», pagos que no aparecen en el banco y el resumen por año y mes.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Verificación bancaria: cuadro «Entró en [mes]» (20261205zs)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió.**
- Entre los botones de mes y la tabla hay un cuadro con lo que entró en el mes elegido (total y número de consignaciones). Al abrir muestra el mes actual; al pulsar otro mes cambia; con «Todos» muestra el año.
- Respeta las descripciones marcadas como «no es de cliente». Probado con datos de ejemplo; las hojas reales NO se probaron.

## Modo claro / modo oscuro en todo el CRM (20261205zt)
- **Solo cambia HTML/CSS/JS. El Apps Script NO cambió** (sigue en crm-21).
- Una sola elección para todo el CRM (`pm_tema_inicio`). Se cambia con el botón «Cambiar a modo oscuro / claro» al pie del menú, o con «Fondo oscuro / Fondo claro» del Inicio. El menú, el Inicio, el Dashboard, Conexiones y todas las pantallas siguen la misma elección; las pantallas abiertas se actualizan al instante (el index les avisa con un mensaje).
- Por defecto sigue en modo claro. El Inicio en oscuro se ve igual que antes.
- El diseño oscuro vive en `assets/corporativo.css` (bloque «MODO OSCURO UNIFICADO», dentro de `@media screen`: al imprimir o sacar PDF siempre sale claro). Los documentos (contrato `.sheet`, cartas, informes `#hoja`) nunca se oscurecen.
- `assets/tema_modulo.js` ahora lee la misma elección y ya no pone el botón flotante «Modo oscuro» cuando la pantalla está dentro del CRM (solo si se abre sola en su pestaña). Se agregó a Contratos y Reclamaciones.
- Arreglo en modo claro: la pestaña activa de Comisiones y Recuperación tenía letra blanca sobre fondo blanco.
- Probado con Playwright y datos de ejemplo, comparando claro y oscuro en las 19 pantallas; las hojas reales NO se probaron.

## Verificación bancaria: el pago queda con el nombre MÁS la nota (20261205zu)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió.**
- Al asignar un pago a mano, en la hoja del banco (columna G) ahora se escribe «Nombre · Concepto · Observación» (antes quedaba sin la observación). Lo mismo con los botones «Anotar los nombres en la hoja del banco» y «Confirmar» cuando el pago tiene nota.
- En la tabla, debajo del nombre del cliente se ve en letra pequeña el concepto y la observación (antes solo aparecían al pasar el cursor).
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Verificación bancaria: «Cruce banco» en la hoja de Google y arreglo de la actualización (20261205zv)
- **Cambia el Apps Script (versión crm-22, acción nueva `banco_estado_cruce`) y `modulos/banco.html`.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- Nueva columna **«Cruce banco»** al frente de cada consignación en la hoja del banco (la siguiente columna libre, normalmente la H). Dice **«Cruzado»** (hay pago registrado con ese valor y fecha, o lo asignó usted) o **«Sin cruce»** (no hay pago, es dudoso o la fecha es cercana sin confirmar). Salidas y movimientos ignorados quedan vacíos.
- Se escribe sola en cada lectura automática (cada 30 s) y solo cuando el estado cambió. Solo toca esa columna: nunca las del banco ni la del nombre (G). Si la celda tiene algo que usted escribió, la respeta. Verifica que el valor de la fila coincida antes de escribir.
- **Arreglo de la actualización:** si la hoja Pagos fallaba una sola vez (internet o Google lento), la pantalla dejaba de actualizarse sola para siempre. Ahora se recupera en el siguiente intento. Además actualiza apenas se vuelve a la pestaña y no actualiza mientras se está asignando una consignación.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Pagos manuales: cada dato en su columna correcta (20261205zw)
- **Cambia el Apps Script (sigue en crm-22). El HTML no cambió.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- Arreglo: al registrar un pago a mano, la hoja Pagos tiene la columna «Comprobante» antes de «nota», y el pago quedaba corrido (la nota caía en «Comprobante» y «Verificación bancaria (manual)» en «nota»). Ahora cada dato se escribe según el TÍTULO de su columna, y la fecha queda solo como fecha (sin hora).
- Al leer Pagos, la nota se toma de la columna «nota»; las filas manuales antiguas (con la nota en «Comprobante») se siguen entendiendo. Esas filas viejas hay que acomodarlas a mano en la hoja (el CRM no mueve ni borra nada).

## Hoja del banco: «Cruce banco» revisada con la estructura real (20261205zx)
- **Cambia el Apps Script (sigue en crm-22). El HTML no cambió.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- Revisado contra la hoja «Consolidado todas las consignaciones» (A mes, B Año, C Fecha dd-mm-aaaa, D Descripción, E Valor, F cuenta, G Nombre del cliente): la columna nueva queda en la **H** con el título «Cruce banco». Al crearla copia el formato del título de la columna G y le da ancho suficiente. Las filas de intereses y salidas quedan vacías.
- Probado con Playwright y datos de ejemplo con esa misma estructura; las hojas reales NO se probaron.

## Verificación bancaria: botón «Verificar la hoja» (20261205zy)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió** (sigue en crm-22).
- Botón nuevo «Verificar la hoja»: lee de nuevo Pagos y la hoja del banco, marca lo que falte en «Cruce banco», vuelve a leer la hoja y dice cuántas consignaciones de clientes hay y cuántas ya tienen su estado. Si falta alguna, muestra la fila, fecha y valor de las primeras 5.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Verificación bancaria: actualización cada minuto (20261205zz)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió** (sigue en crm-22).
- La pantalla vuelve a leer Pagos y la hoja del banco (y marca «Cruce banco») **cada minuto**, igual que el resto del CRM (antes cada 30 s). El indicador dice «cada minuto».
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Verificación bancaria: error «página de error en vez de datos» (20261205zza)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió** (sigue en crm-22).
- Mientras se marca «Cruce banco» (lotes de 120 consignaciones) ya no se vuelve a leer el banco, y el error de una llamada ya no se le atribuye a la otra. Si el conector falla al marcar el cruce, ahora lo dice con su propio mensaje en el indicador de arriba.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## «Cruce banco» también en la hoja Pagos y llamadas cortas al conector (20261205zzb)
- **Cambia el Apps Script (sigue en crm-22: se reescribió `banco_estado_cruce` y se agregó `pagos_estado_banco`) y `modulos/banco.html`.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- Causa del aviso «No se pudo contactar el conector»: el marcado enviaba una lista larga en la dirección web y Google la rechazaba. Ahora manda un solo carácter por fila (bloques de hasta 600 filas, direcciones de ~1 000 caracteres) más una suma de valores para comprobar que la hoja no se movió.
- **Hoja Pagos:** columna nueva «Cruce banco» (la siguiente libre después de «Registrado por») con «En banco» (el pago aparece en el banco), «No aparece» (pasaron más de 2 días y no está) o «Pendiente» (reciente). Solo toca esa columna y respeta lo que usted escriba allí. La hoja Pagos ahora devuelve el número de fila de cada pago.
- «Verificar la hoja» revisa las dos hojas.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Verificación bancaria: «Elegir» el cliente y consignaciones repetidas (20261205zzc)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió** (sigue en crm-22).
- Si hay MÁS consignaciones iguales (misma fecha y valor) que pagos registrados (ej. 2 consignaciones de $92.500 y 1 pago de Jessica), el pago queda anotado de una vez en una de ellas y la sobrante queda «Sin identificar» (antes las dos quedaban «Por confirmar»).
- Si hay VARIOS pagos con la misma fecha y valor (ej. 5 pagos de $92.493), el botón nuevo **«Elegir»** muestra la lista de clientes posibles; al elegir uno se escribe su nombre en la hoja del banco (solo si la celda está vacía) y esa consignación queda «Anotado». Los clientes ya elegidos en otra consignación igual no se vuelven a ofrecer.
- Línea nueva debajo de los botones: «Marcado del cruce en las hojas (hora): …» con el resultado del marcado de «Cruce banco» en el banco y en Pagos (en vino si falla).
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Hoja Pagos: «ya registrado», anotado automático y consignaciones repetidas (20261205zzd)
- **Cambia el Apps Script (sigue en crm-22: `pagos_estado_banco` ahora escribe «ya registrado») y `modulos/banco.html`.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- **Hoja Pagos, columna «Cruce banco» (la J):** dice **«ya registrado»** cuando el nombre de ese pago ya quedó anotado en la hoja del banco; si no, queda vacía. Reemplaza «En banco / No aparece / Pendiente» (el CRM limpia solo sus propias frases; lo que usted escriba lo respeta).
- **Anotado automático:** cada minuto el CRM escribe en la hoja del banco (columna G, solo celdas vacías) el nombre de las consignaciones identificadas con seguridad (misma fecha y valor con un solo pago), en lotes de 12. Las dudosas siguen pidiendo «Elegir» o «Confirmar».
- **Consignaciones repetidas (todas, no solo dos casos):** si hay más consignaciones iguales que pagos, o todos los pagos son del mismo cliente, se emparejan solos (sobrantes: consignación «Sin identificar» o pago «no aparece en el banco»). Si hay varios clientes distintos con el mismo valor y fecha, queda el botón «Elegir».
- «Verificar la hoja» comprueba que los pagos anotados digan «ya registrado».
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Consignaciones iguales: se asignan solas por orden (20261205zze)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió.**
- Por pedido de la dueña: si varias consignaciones y varios pagos coinciden en fecha y valor (aunque sean clientes distintos), el CRM los empareja solo, por orden (consignación más arriba en la hoja con el pago registrado primero), los anota en la hoja del banco y marca «ya registrado» en Pagos. Cada consignación lleva la observación «se asignó por orden; si fue otro cliente use Cambiar». Lo que sobre queda «Sin identificar» (consignación) o aparece en «Pagos que no aparecen en el banco».
- Ya no se pide autorización en estos casos (el botón «Elegir» queda solo para fechas cercanas con varias opciones).
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Hoja Pagos: «falta registrar» (20261205zzf)
- **Cambia el Apps Script (sigue en crm-22: `pagos_estado_banco` acepta «falta registrar») y `modulos/banco.html`.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- En la columna «Cruce banco» (J) de Pagos, un pago que ya pasó más de 2 días y NO tiene consignación en el banco dice **«falta registrar»** (para buscar el problema). Los pagos recientes (hasta 2 días) quedan vacíos porque es normal que el banco aún no los muestre. Cuando el pago aparece en el banco y se anota, cambia solo a «ya registrado». Pagos anteriores al inicio de la hoja del banco no se marcan.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Lectura de las hojas cada minuto en segundo plano (20261205zzg)
- **Cambia `index.html` y `modulos/banco.html`. El Apps Script NO cambió.**
- Al abrir el CRM, 3 segundos después «Verificación bancaria» se carga sola en segundo plano (si el conector está configurado). Así las hojas del banco y de Pagos se leen y se marcan («Cruce banco», nombres, «ya registrado» / «falta registrar») **cada minuto aunque usted esté en otra pantalla**, y también con la pestaña del navegador en segundo plano. Cobros, Comisiones, SOAT, OMS y las demás ya se actualizan solas cada minuto.
- Probado con Playwright y datos de ejemplo abriendo solo el Inicio; las hojas reales NO se probaron.

## Verificación bancaria: avisos de error con diagnóstico y sin falsas alarmas (20261205zzh)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió** (sigue en crm-22).
- Una respuesta tardía del conector (que llegaba después de agotarse el tiempo) podía disparar un falso «el conector devolvió una página de error». Ahora las respuestas tardías se ignoran.
- Cuando el conector sí falla al marcar el cruce, el aviso dice en cuál hoja falló (banco o Pagos) y hace una prueba simple (`ping`) para decir qué versión está publicada (debe ser crm-22) o si no responde.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Hoja Pagos: ahora se lee con el conector del CRM (20261205zzi)
- **Cambia el Apps Script (sigue en crm-22: el módulo de Cobros ahora también devuelve la columna «Cruce banco» y la nota por título) y `modulos/banco.html`.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- Causa de que la hoja Pagos no mostrara nada: «Verificación bancaria» leía los pagos con el conector de Cobros, que no traía la columna «Cruce banco». Ahora usa el conector del CRM (si no lo hay, el de Cobros).
- Si falla el marcado del banco, el de Pagos se intenta igual; el aviso dice «BANCO → …» y «PAGOS → …» por separado.
- Probado con Playwright y datos de ejemplo; las hojas reales NO se probaron.

## Verificación bancaria: falsa alarma de «página de error» (20261205zzj)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió** (sigue en crm-22).
- Causa: el aviso rojo «el conector devolvió una página de error» salía por cualquier aviso suelto del navegador (por ejemplo «ResizeObserver», que aparece al redibujar la tabla) justo mientras se marcaba la hoja del banco. El diagnóstico de la dueña mostró que el conector sí estaba en crm-22 y que solo fallaba «esta acción».
- Ahora solo cuenta como error de Google un aviso que venga del propio conector, y aun así se esperan 6 segundos por si llega la respuesta buena.
- Probado con Playwright (avisos sueltos simulados durante el marcado) y datos de ejemplo; las hojas reales NO se probaron.

## Verificación bancaria: reintento en pedazos pequeños y diagnóstico del marcado del banco (20261205zzk)
- **Solo cambia `modulos/banco.html`. El Apps Script NO cambió** (sigue en crm-22).
- Si el conector no recibe una llamada grande al marcar «Cruce banco» (el aviso «No se pudo contactar el conector»), el CRM la reintenta sola en pedazos de 100 filas.
- Si aun así falla, el aviso rojo agrega dos pruebas: una que no toca la hoja y otra que prueba 1 fila de la hoja del banco, para saber dónde está el problema. La hoja Pagos se marca igual.
- Probado con Playwright (fallo simulado del conector) y datos de ejemplo; las hojas reales NO se probaron.

## Columna H del banco: plan B por el camino de los nombres y prueba desde Apps Script (20261205zzl)
- **Cambia el Apps Script (versión crm-23) y `modulos/banco.html`.** Hay que publicar `Codigo_UNICO.gs` como «Nueva versión».
- **Plan B:** si la llamada normal que marca «Cruce banco» en la hoja del banco no llega, el CRM escribe la columna H por el mismo camino con el que escribe los nombres en la G (`banco_anotar`, 20 filas por llamada). `banco_anotar` ahora acepta el parámetro `sobre` para actualizar SOLO lo que el propio CRM escribió («Cruzado» / «Sin cruce»); lo demás sigue sin pisarse.
- **Errores de «Anotar nombres»:** ahora se muestran en la línea roja («ANOTAR NOMBRES → …»).
- **Función `PRUEBA_ESCRIBIR_BANCO`** (Apps Script, se ejecuta a mano): prueba escribir en H1/H2 de la hoja del banco y muestra el motivo exacto si falla (protecciones, permisos, etc.).
- Probado con Playwright (fallo simulado del conector) y datos de ejemplo; las hojas reales NO se probaron.

## Valor del pago: «92.500» ya no se guarda como 92,5 (20261205zzm)
- **Causa:** el campo «Valor» de Registrar pago era de tipo número; al escribir `92.500` (con punto de miles, como se escribe en Colombia) el navegador lo leía como 92,5. Por eso en Pagos quedó 92,5 y en el cliente «$93».
- **Arreglo:** el campo ahora acepta `92500`, `92.500`, `$ 92.500` o `92,5` y entiende el punto de miles. Aplica a Registrar pago (Cobros), pago de OMS y comprobante de SOAT. Solo HTML; el Apps Script no cambió.
- Los pagos ya mal guardados (como Gonzalo Andrés Ruiz Londoño, cuotas 2 y 4) hay que corregirlos a mano con «Corregir cuota».

## Valor del pago también protegido en Google (20261205zzn)
- Los conectores de Cobros, CRM (pago manual del banco) y OMS ahora leen «92.500» como 92500 aunque la pantalla mande el texto tal cual. Así Pagos queda con el valor completo y cruza con las consignaciones.
- **Cambió Apps Script** (`Codigo_UNICO.gs`): hay que publicarlo como «Nueva versión».

## Aviso al limpiar un contrato que no se guardó en la hoja (20261205zzo)
- En Contratos, al tocar «Nuevo contrato (limpiar todo)», si el cliente escrito NO se ha guardado en Seguimiento, sale una ventana emergente roja: «Este cliente NO se ha copiado en la hoja de Seguimiento», con «Volver y guardar» (lleva al botón) y «Limpiar de todos modos» (pide una confirmación más).
- Si ya se guardó (o estaba duplicado), limpia con la pregunta de siempre. Recuperar un contrato no activa el aviso. Solo HTML.

## Filas repetidas en la hoja del banco (20261205zzp)
- Si la hoja del banco trae la misma persona (nombre ya escrito en la columna «Nombre del cliente»), con la misma fecha y el mismo valor en más de una fila, la primera cuenta y las demás salen como «Fila repetida»: no suman a los totales, no se cruzan con Pagos y no se les escribe «Cruce banco». Pestaña nueva «Repetidas» y aviso con el número de fila de la hoja.
- Excepción: si en Pagos hay tantos pagos de esa persona (misma fecha y valor) como filas, no se marcan (pagó dos veces de verdad).
- El CRM NO borra la fila (regla de oro): la dueña decide si la borra a mano. Solo HTML.

## Emparejado: el nombre ya escrito manda sobre el orden (20261205zzq)
- Cuando hay varias consignaciones con la misma fecha y valor, la que ya tiene un nombre escrito en la hoja se une primero al pago de ese mismo cliente; solo las demás se reparten por orden. Antes el orden podía cruzar mal (caso Jessica Natalia Gómez / Gonzalo Andrés Ruiz, 15 dic, $92.500, que quedaban «Por confirmar»).
- Si sobra un pago (p. ej. un pago manual «OTRO» repetido), sale en «Pagos registrados que no aparecen en el banco». Solo HTML.

## «Por confirmar» ahora dice el motivo y la pantalla muestra su versión (20261205zzr)
- Cada fila «Por confirmar» o «Fecha cercana» muestra en vino, debajo del cliente, el motivo (p. ej. «Su hoja ya dice X, pero el pago registrado es de Y»).
- La línea de resumen de Verificación bancaria empieza con «Versión 20261205zzr» para confirmar que se está usando el archivo nuevo. Solo HTML.

## Elegir el cliente en «Por confirmar» y lo que usted escribe en la hoja manda (20261205zzs)
- Las filas «Por confirmar» y «Fecha cercana» ahora tienen botón **Elegir**: lista los pagos registrados con ese valor y fecha (o muy cerca); al elegir se escribe el nombre en la columna G de la hoja del banco (solo si está vacía) y el cruce se actualiza.
- Si usted escribe o cambia un nombre en la hoja del banco, **manda su nombre**: la fila queda «Anotado» con ese nombre aunque no coincida con el pago; el pago que ese nombre soltó queda libre (sale en «no aparecen en el banco» si pasan días). Se actualiza solo cada minuto.
- Las consignaciones con nombre que no coincide con ningún pago ya no se llevan un pago «por orden». Solo HTML.

## Recuperación: registrar la venta (Seguimiento solo RC/AP) y la consignación (20261205zzt)
- Al calificar un cliente como **Recuperado**, aparece el bloque «Registrar la venta…» (marcado por defecto): N° de contrato nuevo (sugerido, p. ej. 1563-R2; no puede existir ya), fecha de inicio, valor de la RC y/o de las asistencias (según el producto) y fecha de la consignación; el valor consignado es el campo «Valor que consignó el cliente».
- Al guardar: 1) toma los datos del cliente y de la moto de su contrato anterior (por cédula); 2) agrega una fila nueva en Seguimiento con Protect Motos en $0, forma CONTADO, vigencia de 1 año, solo RC y/o asistencias, y las filas de las hojas RC y/o AP; 3) registra la consignación en la hoja Pagos (en Verificación bancaria se une sola con el banco, misma fecha y valor, y se anota el nombre en la hoja del banco); 4) guarda la gestión y la comisión de Kelli como antes. Si algo falla en el camino, se puede volver a guardar: lo ya guardado no se repite (contrato y pago repetidos se detectan).
- Los campos de valor de Recuperación aceptan «92.500» (antes se leía como 92,5). No cambió Apps Script: usa las acciones que ya existían. Solo HTML.

## La venta del cliente recuperado también se registra desde Verificación bancaria (20261205zzu)
- La lógica quedó en un solo archivo, `assets/venta_recuperada.js`, que usan Recuperación y Verificación bancaria (así las dos hacen exactamente lo mismo).
- En Verificación bancaria: botón **Asignar** (o «Registrar pago que no es de un cliente») → concepto **«Venta de un cliente recuperado (RC y/o asistencias, sin Protect Motos)»** → escoger el cliente de la lista, producto, contrato nuevo (sugerido), fecha de inicio y valores de RC / asistencias. La fecha y el valor de la consignación salen de la fila del banco. Guarda: fila nueva en Seguimiento (Protect en $0) + RC/AP, pago en Pagos, nombre en la hoja del banco (si la celda está vacía) y, si deja marcada la casilla, la comisión de Kelli en Recuperación (no se cuenta doble si luego se marca en Recuperación el mismo mes y producto).
- Solo HTML/JS; no cambió Apps Script.

## Registrar un pago que no es de un cliente: concepto libre (20261205zzv)
- En «¿Bajo qué concepto la hizo?» la opción «Otro (escribir el concepto)» abre una caja para escribir cualquier concepto (p. ej. «Arreglo de moto»). Ese texto queda en la nota del pago en la hoja Pagos («Concepto: …») y en la hoja del banco, columna «Nombre del cliente», como «Nombre · concepto». Solo HTML.

## Nombre del cliente y observaciones en columnas separadas de la hoja del banco (20261205zzw)
- Al registrar/asignar un pago a mano: la columna «Nombre del cliente» lleva SOLO el nombre; el concepto y la observación (lo que escriba) van en la columna **«Observaciones»** de la hoja del banco (se crea al lado de «Cruce banco» si no existe; si ya hay una columna con ese título, se usa). Solo se escribe en celdas vacías. En Pagos la nota sigue llevando todo. Solo HTML.

## Hoja Pagos acomodada: Comprobante · nota · Registrado por (20261205zzx)
- Problema: la hoja Pagos tiene las columnas G «Comprobante», H «nota», I «Registrado por», pero las filas de siempre dejaron el texto/comprobante en G y el nombre de quien registró («kelli») en H; así, la ficha del cliente mostraba «kelli» como comprobante y «Registrado por» vacío.
- Lectura (Cobros y CRM): ahora se acomoda al leer: el texto de G es la nota/comprobante y el nombre corto de H pasa a «Registrado por» (si I está vacía). No se cambia nada en la hoja.
- Escritura (Registrar pago de Cobros): cada dato va bajo el título de su columna: texto/comprobante en G, quien registró en I. El pago manual del banco ya escribía por título.
- **Cambió Apps Script** (`Codigo_UNICO.gs`): publicar como «Nueva versión». La fila 1, columna A (fecha) de Pagos tiene el título vacío; el CRM no la toca.

## Recuperación: botón «Ya compró / aceptó el plan», modo oscuro y placa (20261205zzy)
- La ventana «Gestionar» de Recuperación ya se lee en modo oscuro (antes salía blanca con letra clara).
- Botón nuevo «Ya compró / aceptó el plan» dentro de la ventana: marca la calificación (ahora se llama «Ya compró / aceptó el plan (Recuperado)»), abre el bloque de la venta y lleva a él. Al guardar se llena Seguimiento (solo RC y/o asistencias), las hojas RC/AP y la consignación en Pagos.
- Se pide la **placa de la moto** (viene prellenada si el cliente la tiene; en Verificación bancaria también). Sin placa avisa y no guarda.
- Solo cambió HTML/JS; no cambió Apps Script.

## Venta recuperada: más datos para las hojas de RC y AP (20261205zzz)
- En Recuperación y en Verificación bancaria (venta recuperada) hay un cuadro «Datos de la moto»: ciudad, sexo, Fasecolda, modelo, motor, chasis, color y cilindraje. Lo que se escriba va a la hoja de RC (y el sexo a la de AP). La placa también va a RC.
- Solo se escriben celdas que estén vacías; si el cliente ya tenía fila de RC/AP anterior, se copian sus datos. Al terminar avisa qué quedó vacío en RC.
- Solo cambió HTML/JS; no cambió Apps Script.

## Venta recuperada: sin doble comisión (20261205zzza)
- La fila que la venta recuperada deja en Seguimiento (asesor Kelli, contado, con RC/AP) se contaba como venta de Protect ($40.000) además de la comisión de Recuperación ($20.000/$10.000). Ahora la fila queda con la comisión (columna S) en **-1** y Comisiones (y el Inicio) la ignoran como venta de Protect; la comisión sale solo de Recuperación.
- La fila trae fecha de fin a un año y estado ACTIVO, así que entra a Renovaciones de Cobros al acercarse el vencimiento.
- Solo cambió HTML/JS; no cambió Apps Script.

## Cobros: aviso «Promoción de cliente recuperado» (20261205zzzb)
- En la ficha del cliente (Cobros → buscar cliente), si el contrato no lleva valor de Protect pero sí RC y/o AP, sale un aviso dorado «Promoción de cliente recuperado: … NO lleva Protect Motos» y se ocultan «Plazo» y «Cuotas pagadas».
- Solo cambió HTML; no cambió Apps Script.

## Contratos: el asesor se escoge de una lista (20261205zzzc)
- El campo «Asesor» del contrato ahora es una lista desplegable con los asesores de `assets/asesores.js` (se ve el nombre completo; a la hoja va el nombre corto, como antes). Para agregar un asesor nuevo se agrega en ese archivo.
- Al cargar un contrato anterior (renovación/recuperado) el asesor se selecciona solo; si no está en la lista se agrega a las opciones.
- Solo cambió HTML/JS; no cambió Apps Script.

## Venta recuperada: contrato nuevo en secuencia y cualquier asesor (20261205zzzd)
- El N° del contrato de una venta recuperada ya no sale de «1563-R»: es un contrato totalmente nuevo y se sugiere en secuencia 1, 2, 3… (toma el mayor número chico ya usado + 1; si está usado salta al siguiente). Se puede cambiar a mano.
- Nueva lista «Asesor que hizo la venta» (Recuperación y Verificación bancaria): el asesor queda en Seguimiento, en la hoja de AP y es a quien se le suma la comisión de Recuperación (antes siempre Kelli).
- Si el cliente no se encuentra por cédula en Seguimiento, se busca por nombre exacto para copiar sus datos.
- Solo cambió HTML/JS; no cambió Apps Script.

## Ganancia de las promociones: gráfica del Inicio e informe de Don Camilo (20261205zzze)
- El valor de la RC en la venta recuperada sale ya escrito en **152.857** (asistencias 47.000); se puede cambiar.
- Inicio: nueva gráfica «Ganancia de las promociones (RC y AP)», mes a mes por año: vendido, comisión pagada y ganancia. **Ganancia = lo que consignó el cliente menos la comisión del asesor** (si hay otros costos, avisar para restarlos).
- Informe diario para Don Camilo (texto, imagen y PDF): nueva línea/bloque «Promociones RC + AP vendidas · Vendido · Ganancia» del mes hasta la fecha de corte.
- Solo cambió HTML/JS; no cambió Apps Script.

## Ganancia de promociones: línea acumulada en el Inicio y en el informe de Don Camilo (20261205zzzf)
- La gráfica «Ganancia de las promociones (RC y AP)» del Inicio es ahora una línea con la ganancia que va sumando en el año (elegida por la dueña, ejemplo 3). Se dibuja con `PM_RECUP.lineaSvg` (`assets/recup_core.js`).
- El informe diario para Don Camilo (imagen, PDF y texto) trae las promociones solo como DATOS (vendidas, vendido y ganancia), sin gráfica, a pedido de la dueña.
- Solo cambió HTML/JS; no cambió Apps Script.

## N° de contrato automático + comprobante de la consignación (20261205zzzh)
- Contratos y la venta recuperada (Recuperación y Verificación bancaria) ponen solos el N° de contrato: el que sigue en consecutivo en la hoja Protect (mayor número + 1). Si la persona lo cambia: alerta si **ya está en la hoja Protect** (se pone el siguiente) o aviso si **no es el que sigue** (puede usar el suyo o volver al consecutivo). Solo LEE la hoja.
- Nueva acción de Apps Script `contrato_siguiente` (en `Codigo_conector.gs` / `Codigo_UNICO.gs`): **hay que publicar «Nueva versión»**. Sin eso el número queda para escribir a mano y se avisa.
- En la venta recuperada se puede subir la foto/captura del comprobante (botón o Ctrl+V); se guarda en Drive (misma carpeta de Cobros) y su enlace queda en la nota del pago (Pagos y banco). Si falla la subida no se guarda nada.
- `assets/contrato_auto.js` es el ayudante compartido.

## Recuperación: próximo contacto de renovación y sin «motivo de cancelación» (20261205zzzi)
- Al marcar «Ya compró / aceptó el plan», el «Próximo contacto» se pone solo: 8 días antes de que venza (un año exacto desde la fecha de inicio de la venta). Si cambia la fecha de inicio, se recalcula. También se guarda así cuando la venta se registra desde Verificación bancaria.
- En ese caso se oculta «Motivo de cancelación» (no se está cancelando, se está activando).
- Solo cambió HTML/JS; no cambió Apps Script.

## N° de contrato automático: plan B sin publicar el código (20261205zzzj)
- Si el conector todavía no tiene la acción nueva `contrato_siguiente` (versión sin publicar), el número se calcula con la lista de contratos del CRM (acción `datos`) y se avisa. Con la versión nueva publicada se lee directo de la hoja Protect. Si ninguna responde, el mensaje dice qué revisar.
- Solo cambió HTML/JS; no cambió Apps Script.

## Comprobante: pegar la captura con Ctrl+V como en Cobros (20261205zzzk)
- En la venta recuperada (Recuperación y Verificación bancaria) hay ahora una zona «Haga clic aquí y pegue la captura con Ctrl + V» con vista previa. Pegar funciona con el foco en cualquier campo de la ventana (antes solo dentro del cuadro de la venta).
- Solo cambió HTML/JS; no cambió Apps Script.

## Venta recuperada: comisión visible, señal «Promoción», placa y letras legibles (20261205zzzl)
- La fila de Seguimiento ahora trae en «Valor comisión» la comisión real ($20.000 RC+AP · $10.000 solo uno) y en «Plazo» la palabra **Promoción** (esa es la señal; antes era -1). El conector marca esas filas como `promocion` y Comisiones/Inicio no las cuentan como venta de Protect (la comisión sale de Recuperación). Las filas viejas con -1 se siguen ignorando.
- La placa escrita en la venta se guarda también en Seguimiento y en la hoja de AP (antes quedaba vacía si el cliente ya tenía fila anterior).
- Ficha del cliente (Cobros): títulos y notas se leen aunque el CRM esté en modo oscuro.
- **Cambió Apps Script** (`Codigo_UNICO.gs`): publicar «Nueva versión».

## Ganancia de promociones corregida: consignado − costo de RC y AP (20261205zzzm)
- Antes: ganancia = consignado − comisión (daba $270.000 en un caso de $290.000). Ahora: **ganancia = lo que consignó el cliente − el costo del producto** (RC $152.857 y asistencias $47.000; RC + AP = $199.857). Ejemplo: $290.000 − $199.857 = $90.143. La comisión del asesor no se resta aquí; se muestra aparte («comisiones aparte»).
- Cambia en la gráfica del Inicio, en el informe de Don Camilo (imagen, PDF y texto). Costos fijos en `assets/recup_core.js` (`COSTO`).
- Solo cambió HTML/JS; no cambió Apps Script.

## Ficha del cliente (Cobros): se arregla la tabla de pagos en modo oscuro (20261205zzzn)
- Arreglo de mi cambio anterior: la letra oscura quedó sobre filas azul marino (invisibles). Ahora la ventana del cliente tiene filas claras y letras oscuras aunque el CRM esté en modo oscuro (`assets/ficha_cliente.css`). Solo cambió ese CSS; no se tocó nada de la lógica ni el contrato.
- Solo cambió CSS; no cambió Apps Script.

## Revisión general de daños y arreglos (20261205zzzo)
- Se revisaron las 19 pantallas en modo claro y oscuro: sin errores de programa. Se probaron las ventanas que se cambiaron (Cobros ficha del cliente, Recuperación, Verificación bancaria).
- Arreglado en Verificación bancaria → «Venta de un cliente recuperado»: los cuadros salían apretados (asesor, contrato, fecha, valores en una sola fila) y en modo oscuro el cuadro quedaba claro con letra clara. Ahora van en filas ordenadas y se leen en ambos modos. La casilla ya dice «comisión del asesor» (no «de Kelli»).
- El N° de contrato automático ya no muestra «undefined» si el conector responde sin número: pasa al plan B.
- El documento del contrato (.sheet) no tuvo cambios frente al aprobado.
- Solo cambió HTML/JS; no cambió Apps Script.

## Precobro vuelto a como estaba (20261205zzzu)
- Se probó agregar una columna «Fecha del contrato», una regla de «contrato del mes» y leer las hojas de AP/RC; la dueña decidió **dejar el Precobro exactamente como estaba** (fechas «Período desde / hasta», contrato elegido por cercanía a la fecha del cobro, RC y AP de la hoja Protect).
- Apps Script no cambió respecto a lo ya publicado.

## Cobros: aviso de «Promoción» solo cuando de verdad es promoción (20261205zzzv)
- El aviso «Promoción de cliente recuperado… NO lleva Protect Motos» salía también a clientes con Protect financiado cuando la celda «valor Protect» de la hoja estaba vacía o con texto. Ahora solo sale si el contrato es de promoción (plazo «Promoción») o si no tiene valor Protect **ni** valor de cuota **ni** plazo.
- Solo cambió HTML; Apps Script no cambió.

## Columna A «PROMOCIONES» automática (20261205zzzw)
- Al registrar la venta de un cliente recuperado (desde Recuperación o desde Verificación bancaria), la fila nueva de Protect lleva en la columna A el texto **RECUPERACIÓN RC+AP**, **RECUPERACIÓN RC** o **RECUPERACIÓN AP** según lo vendido.
- Solo se escribe en la fila nueva (no toca filas existentes). Los registros hechos antes de este cambio no se actualizan solos.
- Solo cambió JS/HTML; Apps Script no cambió.

## Otro Sí: cambio del día de pago de la cuota (20261205zzzx)
- En Contratos → Otro Sí (cliente que ya tiene contrato) hay una opción nueva: **«Cambiar el día de pago de la cuota»**. Se busca el contrato, se escribe el nuevo día (1 a 31) y sale el documento «Otro Sí — Cambio de la fecha de pago» (no cambia inicio, vencimiento, valor, plazo ni coberturas).
- **Apps Script (cambió):** acción nueva `otrosi_dia_aplicar` y `otrosi_buscar` ahora devuelve el día de pago actual. La columna se busca por su **título** («Día de cobro» / «Fecha de pago…»), no por posición. Solo cambia esa celda de esa fila, solo si sigue diciendo lo mismo que mostró la pantalla (si no, avisa), no toca celdas con fórmula, y anota antes/después en «Cambios_Clientes».
- Antes de escribir en la hoja la pantalla pide confirmar mostrando «Antes / Después». También se puede descargar el PDF sin tocar la hoja.
- El Otro Sí de adición de RC/AP y el documento del contrato no se tocaron.

## Otro Sí del día de pago: columna «DÍA DE COBRO» con números sueltos (20261205zzzy)
- En la hoja Protect la columna AS «DÍA DE COBRO» trae números sueltos (10, 11, 29…). El sistema escribe el día nuevo **como número suelto** en ese caso (y como «04 de cada mes» solo si la celda ya tenía ese formato).
- El documento siempre dice «15 de cada mes → 20 de cada mes»; el aviso de confirmación muestra el dato como está en la hoja («Antes: 15 / Después: 20»).
- Solo cambió HTML; Apps Script igual que en zzzx.

## Otro Sí del día de pago sin nombre del asesor (20261205zzzz)
- La firma de Protect Motos en el Otro Sí de cambio del día de pago ya no lleva el nombre del asesor (solo «Protect Motos — Asesor»). El Otro Sí de adición de RC/AP no se tocó. Solo HTML.

## Otro Sí del día de pago: fecha de firma visible (20261205zzzza)
- El documento ahora muestra la **Fecha de firma** en un recuadro arriba (junto a contrato, titular, identificación y placa) y también sobre las firmas. Toma la fecha de hoy. Solo HTML.

## Otro Sí del día de pago: fecha de firma solo arriba (20261205zzzzb)
- Se quitó la línea «Fecha de firma» que estaba sobre las firmas (quedaba sola al cortarse la hoja). La fecha queda en el recuadro de arriba y en el último párrafo. Solo HTML.

## Otro Sí: buscar por cédula, nombre, placa o contrato (20261205zzzzc)
- En Contratos → Otro Sí el buscador ya no pide solo el número de contrato: acepta **cédula, nombre, placa o N° de contrato**. Si el cliente tiene varios contratos sale una lista (contrato, fecha, titular, placa, estado) para elegir el correcto. Usa la acción que ya existía (contrato_buscar); **Apps Script no cambió**.

## SOAT: la carpeta del cliente en Drive se crea al registrar el SOAT (20261205zzzzd)
- **Apps Script (cambió):** al guardar un SOAT nuevo (`agregar`) el sistema busca la carpeta de la cédula dentro de «9.Soat-Comprobantes de pago / Carpeta de clientes»; si ya existe la usa (también si se llama «cédula-otro número») y si no, la **crea** con el nombre de la cédula. Si no hay cédula o Drive falla, el SOAT se guarda igual y se avisa. No borra ni mueve nada.
- La pantalla dice al guardar: «Carpeta del cliente en Drive creada / ya existía: …». Los comprobantes que se suban después caen en esa misma carpeta.

## SOAT: documentos del cliente (cédula, matrícula, SOAT y consignación) con alerta y chulito (20261205zzzze)
- **Apps Script (cambió):** acción nueva `docs_estado` (solo lee): mira la carpeta de cada cédula en «Carpeta de clientes» y dice cuáles de los 4 documentos están, **reconociéndolos por el nombre del archivo** (cédula / matrícula o tarjeta de propiedad / SOAT / consignación, comprobante o transferencia). Al subir, `subirComprobante` acepta `doc` y nombra el archivo «Cédula <cédula>», «Matrícula <placa>», «SOAT <placa> <fecha>» o «Consignación SOAT …».
- **Pantalla SOAT:** nueva columna «Documentos» en «Todos los SOAT»: chulito verde «Completos» o alerta vino «Faltan N» (con el detalle al pasar el mouse); clic para abrir la ventana «Documentos del cliente» (4 filas con estado y botón Subir; la consignación abre la ventana de consignación que ya existía). Chip «Documentos incompletos» y resumen de cuántos clientes están completos.
- Al **registrar un SOAT nuevo**, tras guardarlo se abre sola esa ventana para adjuntar los documentos (y al cerrarla sigue el informe de la venta como antes).
- Si aún no se publicó la nueva versión de Apps Script, la pantalla lo avisa y todo lo demás sigue funcionando.

## SOAT: subir documentos pegando una captura de pantalla (20261205zzzzf)
- En la ventana «Documentos del cliente» (SOAT), cada documento (Cédula, Matrícula, SOAT) tiene un cuadro punteado: se hace clic y se pega la captura con Ctrl + V; luego se pulsa «Subir».
- Si se pega con Ctrl + V sin hacer clic en ningún cuadro, la captura va al primer documento que falta.
- Solo cambió HTML (`modulos/soat.html`). Apps Script sin cambios respecto a la versión anterior (con `docs_estado`).

## SOAT: cuadro «Clientes con documentos faltantes» (20261205zzzzg)
- Nueva tarjeta arriba (junto a los contadores) con el número de clientes a los que les falta algún documento; al pulsarla baja al panel «Documentos faltantes».
- El panel lista cliente, cédula, placa y qué documentos faltan (Cédula, Matrícula, SOAT, Consignación), con el botón «Editar documentos» que abre la ventana para subir o pegar captura.
- Solo HTML (`modulos/soat.html`). Apps Script sin cambios.

## SOAT: buscador de clientes arriba (20261205zzzzh)
- El buscador (cédula, placa, nombre o celular) pasó de «Todos los SOAT» a la parte de arriba de la pantalla SOAT.
- Al escribir, debajo de la barra salen los clientes que coinciden (hasta 8) con cédula, placa, vence, estado y botón «Documentos»; enlace «Ver todos en la tabla de abajo». La tabla de abajo sigue filtrándose con la misma búsqueda.
- Solo HTML (`modulos/soat.html`). Apps Script sin cambios.

## SOAT: «Documentos faltantes» se abre solo con el botón (20261205zzzzi)
- El panel de clientes con documentos faltantes ya no se muestra al abrir la pantalla: queda oculto y se abre al pulsar la tarjeta «Clientes con documentos faltantes» (o se oculta con ella o con «Ocultar»).
- Solo HTML (`modulos/soat.html`). Apps Script sin cambios.

## SOAT: paneles ocultos hasta pulsar su tarjeta (20261205zzzzj)
- «Por renovar», «Mensajes enviados» y «Todos los SOAT» ya no se ven al abrir SOAT. Se abren al pulsar su tarjeta de arriba (SOAT por renovar, Mensajes enviados, SOAT vigentes) y se ocultan con la misma tarjeta o con «Ocultar».
- «Ver todos en la tabla de abajo» (buscador) abre «Todos los SOAT».
- Solo HTML (`modulos/soat.html`). Apps Script sin cambios.

## SOAT: ficha completa del cliente con corrección de datos (20261205zzzzk)
- Al buscar un cliente (buscador de arriba) cada resultado trae «Ver ficha y editar» (Enter abre el primero; en la tabla hay «Ver ficha»). La ficha muestra toda la información del SOAT, documentos, gestiones y consignaciones, y las columnas de la hoja de ese cliente.
- Se pueden corregir solo datos personales (nombre, cédula, celular, correo, dirección, placa…) usando `maestro_leer`/`maestro_guardar` del conector SOAT: pide confirmación Antes/Después, verifica que el dato no haya cambiado y deja registro en «Cambios_Clientes». Fechas, valores y estados solo se ven (regla de oro).
- Desde la ficha: Documentos, Consignación y WhatsApp.
- Solo HTML (`modulos/soat.html`). Apps Script sin cambios (ya trae maestro_leer/guardar).

## SOAT: gráficas ocultas hasta pulsar «SOAT gráficas» (20261205zzzzl)
- Al entrar a SOAT ya no se muestra el Tablero de SOAT (gráficas). Aparece al pulsar el botón «SOAT gráficas» (junto a «Informe para el jefe») y se oculta pulsándolo otra vez.
- Solo HTML (`modulos/soat.html`). Apps Script sin cambios.

## Dashboard con la estructura nueva, según modo claro/oscuro (20261205zzzzm)
- El Dashboard (`assets/dashboard.js`) se rehízo con 7 cuadros: Meta del mes (medidor con aguja), Contratos/entradas al banco/cobros a Dugo por mes (columnas + 2 líneas), Top 5 asesores, Forma de pago (cilindros), SOAT vendidos por mes, Contratos con RC (anillo) y Estado de los clientes (embudo).
- Sigue el modo del CRM (fondo oscuro / fondo claro, `pm_tema_inicio`) con variables `--a1..--a4`; encabezado oficial sin cambios.
- Siguiente paso pedido: usar esta misma estructura como tablero en cada módulo (uno por uno).
- Solo JS (`assets/dashboard.js`). Apps Script sin cambios.

## SOAT: tablero con la estructura nueva e histórico de clientes visible al entrar (20261205zzzzn)
- «SOAT gráficas» ahora muestra 7 cuadros con la misma estructura del Dashboard (medidor de renovaciones, SOAT vendidos y ganancia por mes, mejores 5 meses, cilindros de forma de pago, ganancia acumulada, motos contra carros, embudo del estado de los SOAT), con colores según modo claro/oscuro. Se quitó el tablero viejo.
- El «Histórico de clientes (todos los SOAT)» queda abierto al entrar (con «Ocultar»); Por renovar y Mensajes enviados siguen ocultos hasta pulsar su tarjeta.
- Solo HTML (`modulos/soat.html`). Apps Script sin cambios.

## Tableros con estilo profesional en Dashboard, SOAT y Cobros (20261205zzzzo)
- Nuevo archivo `assets/tablero.js` (`window.PMTab`): piezas compartidas con colores por modo claro/oscuro — indicador con variación y tendencia, medidor sobrio con marca de meta, área, columnas con línea, barras horizontales, anillo fino, barras de progreso, barras agrupadas y embudo plano.
- Dashboard: 4 indicadores arriba + 9 cuadros (meta, contratos y banco, top 5 asesores, forma de pago, SOAT, RC, estado de clientes, OMS acumulado, Mundial).
- SOAT («SOAT gráficas»): 4 indicadores + 7 cuadros con las mismas piezas.
- Cobros: tablero arriba de los contadores (cobrado del mes y del año, pagos por mes contra el año pasado, mayor saldo pendiente, cartera, cobro de hoy, renovaciones, atraso de financiados). Las listas y filtros de abajo no cambian.
- Pendiente (uno por uno): Comisiones, Producto, Reportes, Mundial, Recuperación, Clientes OMS, Valor cobrado a Dugo y Embudo.
- Solo HTML/JS. Apps Script sin cambios.

## Comisiones con estilo profesional (20261205zzzzp)
- La pestaña «Resumen» de Comisiones usa el mismo tablero profesional (`assets/tablero.js`): 4 indicadores (Total pagado, Promedio por mes, Mejor mes, Mayor comisión), gráfica principal según «Ver» (mes a mes / por asesor / año a año), contado frente a financiado, comisión por tipo de póliza, costo de venta y rendimiento de cada asesor. Sigue el modo claro/oscuro.
- Solo HTML/JS; no cambia Apps Script. Los cálculos y los demás informes no se tocaron.

## Menú lateral con opciones desplegables (20261205zzzzq)
- Cobro a clientes, SOAT, Comisiones y Recuperación de clientes se despliegan debajo del botón (acordeón) con sus opciones; al elegir una, se abre esa sección de la pantalla. Se define en `SUBMENU` de `index.html` y las pantallas lo reciben con el mensaje `pmAccion` (`assets/corporativo.js`: `tab:`, `sel:`, `selx:`, `ir:`).
- Diseño recto, sin esquinas redondeadas en el menú; funciona en modo claro y oscuro. Solo HTML/JS; no cambia Apps Script.

## Color al pasar el mouse en el menú (20261205zzzzr)
- Al poner el mouse sobre un botón del menú o de sus opciones se pinta de color (azul marino con barra dorada en modo claro; dorado suave en modo oscuro). Solo CSS en `index.html`; no cambia Apps Script.

## Carpeta del cliente con RC en Drive (20261205zzzzs)
- Al guardar un contrato que lleva RC, el conector crea en Drive «Clientes RC» / año / cédula del cliente (si ya existe la carpeta con esa cédula, la usa; no duplica). Solo crea: nunca borra, mueve ni renombra. Si no la crea, el contrato se guarda igual y se avisa. El año sale de la fecha de firma.
- Cambia Apps Script (`Codigo_UNICO.gs`: `carpetaRcCliente_` en la acción `save`) y el mensaje de `contratos.html`. Constante opcional `CARPETA_RC_ID`.

## Carpeta de Drive también para clientes sin RC (20261205zzzzt)
- Al guardar un contrato SIN RC se crea (si no existe) «CLIENTES-protect-motos» / año / cédula. Con RC sigue siendo «Clientes RC» / año / cédula. Solo crea; nunca borra ni renombra. Constantes opcionales `CARPETA_PROTECT_ID` y `CARPETA_RC_ID` en el conector de Contratos.
- Cambia Apps Script (`Codigo_UNICO.gs`) y el mensaje de `contratos.html`.

## Carpeta de Drive: buscar antes de crear (20261205zzzzu)
- Antes de crear la carpeta de un cliente, el conector de Contratos la BUSCA en las dos rutas («Clientes RC» y «CLIENTES-protect-motos») y en todos los años: por la cédula dentro del nombre de la carpeta o por el nombre del cliente (reconoce «175 Paola Andrea Agudelo Quiroz» y «(ANULADO)»). Si la encuentra la usa y dice dónde está; solo si no existe en ninguna la crea (con RC en «Clientes RC», sin RC en «CLIENTES-protect-motos», año de la firma, nombre = cédula). Nunca borra, mueve ni renombra.
- Cambia Apps Script (`Codigo_UNICO.gs`) y el mensaje de `contratos.html`.

## PDF completo del contrato dentro de la carpeta del cliente (20261205zzzzv)
- Al guardar un contrato, el CRM arma solo el PDF completo (carátula, contrato, RC si lleva, constancia y AP si lleva) y lo sube a la carpeta de Drive del cliente: cliente nuevo → dentro de su carpeta; cliente que renueva (ya tenía carpeta) → en una subcarpeta «Renovación <año>» dentro de su carpeta. Nombre: «Contrato <N°> <titular>.pdf». Si ya hay un archivo con ese nombre no lo reemplaza ni lo borra.
- El PDF se arma en el navegador con html2canvas + jsPDF (copias locales en `assets/vendor/`): es una imagen fiel de las hojas del contrato (el texto no se puede seleccionar). El PDF para imprimir/descargar de siempre no cambió.
- Cambia Apps Script (`Codigo_UNICO.gs`: `doPost` y `contratoPdf_` del módulo Contratos) y `contratos.html`. El diseño del contrato no se tocó.

## Botón «Carpeta del cliente» en la ficha de Cobros (20261205zzzzw)
- En la ficha del cliente (Cobro a clientes) hay un botón «Carpeta del cliente» que abre en otra pestaña su carpeta de Drive. La busca (solo lee, no crea nada) en «Clientes RC» y «CLIENTES-protect-motos», en todos los años, por cédula o por nombre. Si no hay carpeta lo avisa.
- Cambia Apps Script (`Codigo_UNICO.gs`: acción `carpeta_buscar` del módulo Contratos; la búsqueda se reutiliza al guardar contratos) y `cobros.html`. Usa la misma URL del conector de Cobros (conector único).

## Documentos del cliente en su ficha de Cobros (20261205zzzzx)
- La ficha del cliente (Cobro a clientes) tiene el panel «Documentos del cliente»: Cédula, Matrícula, Factura, SOAT y Pedido; y si la moto es usada (se lee de la hoja Protect, o se marca a mano) también Matrícula del propietario anterior y Matrícula nueva. Muestra ✓ con «Ver» y fecha, o ⚠ «Falta», y una alerta roja con los que faltan.
- Se sube con «Subir» (foto o PDF) o pegando la captura con Ctrl+V; «Cambiar» sube uno nuevo y el anterior se queda en la carpeta (no se borra). Cada subida queda anotada en la pestaña nueva «Documentos_Clientes» (fecha, cédula, cliente, documento, archivo, enlace, quién). Si el cliente no tiene carpeta, se crea al subir el primer documento. También se miran las subcarpetas «Renovación».
- Cambia Apps Script (`Codigo_UNICO.gs`: `docs_cliente_estado` y `doc_cliente_subir` del módulo Contratos) y `cobros.html`.

## Varias capturas en el mismo panel + pantallas limpias con el submenú (20261205zzzzy)
- **Varias capturas:** nueva `assets/multi_capturas.js` (`PMMulti`). En Cobros (registrar pago), Clientes OMS (registrar pago), SOAT (nueva venta y consignación) se pueden elegir varios archivos a la vez o pegar una captura tras otra (Ctrl+V); salen miniaturas con una X para quitar. Un solo pago/consignación lleva todas las imágenes: el primer comprobante va en su columna y los demás se anotan en la nota («Otros comprobantes: …»); todas quedan en la carpeta del cliente. En los paneles de «Documentos del cliente» (Cobros y SOAT) también se suben varias; en Cobros, si no se marca documento, cada captura va al siguiente que falte.
- **Pantallas limpias:** dentro del CRM, Cobro a clientes muestra solo la sección elegida en el submenú (Resumen y gráficas, Cobro de hoy, Por renovar, … Historial del cliente; se agregaron al submenú Retención, Seguimientos, Cotizaciones de renovación y Pagos por mes). Comisiones y Recuperación ocultan su barra de pestañas (se eligen en el submenú). Abierto en pestaña propia sigue viéndose completo. SOAT ya mostraba cada panel solo al elegirlo.
- Solo HTML/JS; Apps Script sin cambios en esta entrega.

## Documentos faltantes solo desde la fecha de corte (20261205zzzzz)
- En la ficha de Cobros, junto al estado aparece la etiqueta «Faltan N documento(s)» (roja) o «Documentos completos» (verde). Solo se exige a contratos con fecha de firma desde el 20/12/2026 (`DOCS_DESDE_ISO` en `cobros.html`). Los contratos anteriores muestran una nota «no se exige la documentación» con un enlace para ver o subir documentos de todos modos (sin alerta).
- Solo HTML/JS; Apps Script sin cambios en esta entrega.

## Íconos del menú sin cuadrito (20261205zzzzzz)
- Los íconos del menú lateral quedan solo como dibujo de línea fina, sin el cuadrito de fondo, en modo claro (azul marino) y modo oscuro (claro/blanco). Solo CSS en `index.html`; Apps Script sin cambios.

## Menú en modo claro: color Índigo (20261205zzzzzzz)
Solo CSS en `index.html`. Modo claro: al pasar el mouse sobre una opción o subopción se pinta de índigo `#2f3e8f` con letra blanca y barra dorada; el botón activo lleva fondo `#e8ebf8` con barra dorada. El modo oscuro no cambió (pendiente elegir entre Grafito y Azul suave).

## Menú en modo oscuro: Grafito y azul acero (20261205zzzzzzzz)
Solo CSS en `index.html`. Modo oscuro: opción activa, hover y subopciones con fondo azul acero translúcido `rgba(79,124,192,.22–.28)` y barra `#4f7cc0` (antes dorado). Alternativa por si se prefiere: «Azul claro suave» (barra `#1e3a8a`).

## Borrar documentos y subir otro contrato en la carpeta del cliente (20261205zzzzzzzzz)
Ficha de Cobros → «Documentos del cliente»: botón **Borrar** en cada documento y en «Contratos y otros archivos de la carpeta» (contratos, versiones anteriores, subcarpetas Renovación), y botón **Subir contrato**. Pide confirmación; el archivo va a la **papelera de Drive** (recuperable), solo si está en la carpeta de ese cliente; nunca borra carpetas ni filas de hojas. Queda anotado en «Documentos_Clientes» («BORRADO (a la papelera)»). **Cambió Apps Script**: acción nueva `doc_cliente_borrar`, `docs_cliente_estado` devuelve `id` y `otros`, y el documento «Contrato» en `doc_cliente_subir`. Hay que publicar `Codigo_UNICO.gs` como Nueva versión.

## Panel de documentos: letras y colores del diseño oficial (20261205zzzzzzzzzz)
Solo CSS en `modulos/cobros.html`: enlaces en azul `#1e3a8a` sin subrayado, «Ver» como botón gris, casilla en azul marino, título de «Contratos y otros archivos» con el mismo estilo de los demás paneles.

## Ficha del cliente alineada al diseño oficial (20261205zzzzzzzzzzz)
Solo CSS en `assets/ficha_cliente.css` (sirve a Cobros y OMS): título en Lato (ya no Montserrat), marco fino `#e1e7f2` radio 14 px (sin el marco grueso verde/naranja/rojo), fondo blanco sin tinte, botones con el estilo oficial (azul marino, verde sobrio, vino para cancelar, gris claro; radio 8 px). El color fuerte del estado queda solo en el sello y en el chip.

## Revisión general del diseño (20261205zzzzzzzzzzzz)
Se revisaron las 16 pantallas con Playwright: letra Lato en todas, botones azul marino / azul / verde / vino / gris con radio 8 px. Ajustes: ficha del cliente (los botones de las ventanas de «Registrar pago», «Cancelar cliente», etc. conservan su estilo normal; WhatsApp en azul como en OMS/SOAT) y botón «Ocultar» de SOAT en gris oficial. Solo CSS/HTML.

## Alerta cuando el cliente paga de menos (20261205zzzzzzzzzzzzz)
Solo HTML/JS en `modulos/cobros.html` (no cambió Apps Script). Pagar de más no tiene problema (aviso verde informativo). Pagar de menos: (1) «Registrar pago» muestra aviso vino «ALERTA · Pagó de menos» y, al guardar, pide confirmar («guardarlo como abono»); (2) la ficha muestra una franja «ALERTA · Pago incompleto» con lo que abonó y lo que falta; (3) en la tabla de pagos la fila dice «Incompleto: faltan $…»; (4) en «Cobro de hoy» la columna Valor dice «Pagó incompleto: abonó…, faltan…». Los colores de los avisos pasaron a la paleta oficial.

## Comprobantes de pago en la carpeta ordenada del cliente (20261205zzzzzzzzzzzzzz)
Cada comprobante subido al registrar un pago (Cobros y venta recuperada) ahora va a `Clientes RC / año / cédula / Pagos` (si el contrato lleva RC) o `CLIENTES-protect-motos / año / cédula / Pagos` (si no). Busca antes en las dos rutas y en todos los años (por cédula o por nombre); si no hay carpeta la crea. Nombre: «Cuota N - fecha» (si se repite, «(2)»). Si algo falla usa la carpeta antigua «Comprobantes de pago» para no perder el archivo. Lo ya guardado en la carpeta antigua NO se mueve ni se borra. **Cambió Apps Script** (`Codigo_cobros.gs` → `Codigo_UNICO.gs`). Pendiente: OMS y SOAT siguen con la carpeta antigua.
Ajuste: la subcarpeta se llama **«Pagos»** y se crea sola en cada carpeta de cliente (al guardar un contrato, cliente nuevo o que renueva, y al subir el primer comprobante). Solo crea; nunca borra ni mueve.
Además: para crear «Pagos» de una vez en TODAS las carpetas de clientes que ya existen, en Apps Script ejecutar la función `CONTRATOS_CREAR_PAGOS_EN_TODAS` (solo crea; si se acaba el tiempo, se vuelve a ejecutar y sigue). OMS y SOAT conservan sus carpetas propias.

## SOAT: consignación por cuenta bancaria se registra en «Pagos»; en efectivo no (20261205zzzzzzzzzzzzzzzzz)
En SOAT, ventana «Consignación del cliente»: nuevo campo **Forma de pago** (Cuenta bancaria / Efectivo). Cuenta bancaria: la captura va a la carpeta del cliente de SOAT (`9.Soat-Comprobantes de pago / Carpeta de clientes / <cédula>`), queda en «Comprobantes_Soat» y **además** se agrega una fila en la hoja «Pagos» (contrato «SOAT-<placa>», cuota «SOAT», nota «SOAT · cuenta bancaria · enlace»; no repite si ya existe). Efectivo: solo «Comprobantes_Soat» (la captura es opcional), nada en «Pagos». Al registrar un SOAT nuevo con consignación adjunta, se usa el campo «Forma de pago» (si dice efectivo no se copia a «Pagos»). **Cambió Apps Script** (`pagoSoatRegistrar` en Cobros → `Codigo_UNICO.gs`).
Ajuste (20261205zzzzzzzzzzzzzzzzzz): en el panel **«Registrar SOAT nuevo»** el campo «Forma de pago» ahora es obligatorio y se elige ahí mismo: **Cuenta bancaria** (el comprobante va a la carpeta del cliente y se registra también en «Pagos») o **Efectivo** (no se registra en «Pagos»). Si elige cuenta bancaria sin adjuntar comprobante, pregunta antes de guardar y en ese caso no se registra en «Pagos». Solo HTML (el Apps Script es el de la entrega anterior).

### SOAT: botón «Carpeta del cliente» (20/12/2026)
- En el buscador de SOAT (y en la ficha del cliente) nuevo botón «Carpeta del cliente»: abre en pestaña nueva la carpeta de Drive del cliente (`9.Soat-Comprobantes de pago / Carpeta de clientes / <cédula>`). Si no tiene carpeta, avisa. Solo HTML, no cambia Apps Script.

### SOAT: ficha del cliente con el diseño de Cobros (20/12/2026)
- La ficha de SOAT usa ahora la misma ventana que Cobros/OMS (`ficha_cliente.css`): banda azul marino con nombre, CC, placa y sello del estado; botones WhatsApp, Consignación, Carpeta del cliente y Cerrar; recuadro de los 4 documentos (Adjunto/Falta con «Ver»), enlace a la carpeta de Drive y «Subir o cambiar documentos». Solo HTML.

### SOAT: la consignación solo se pide si pagó por cuenta bancaria (20/12/2026)
- En SOAT los documentos del cliente son Cédula, Matrícula y SOAT nuevo. «Consignación» solo se exige (y solo cuenta como «falta») cuando la forma de pago es cuenta bancaria; si pagó en efectivo la ficha dice «No aplica (pagó en efectivo)» y no aparece como faltante en la tabla, el contador ni el buscador. Solo HTML.

### SOAT: enlace «Carpeta» en las tablas (20/12/2026)
- Botón «Carpeta» (abre la carpeta de Drive del cliente) en la tabla de renovaciones y junto a «Documentos» en el histórico de clientes, además del buscador y la ficha. Solo HTML.

### Pólizas OMS: carpeta y documentos del cliente (20/12/2026)
- Ruta en Drive: `Mi unidad / Historico protect Motos / 11.Polizas OMS sura / SURA / <cédula>` (la carpeta donde está la hoja «Historico polizas»; se usa la carpeta de la cédula que ya exista, aunque tenga un nombre como `4175780-177281664`).
- Ficha del cliente OMS: sección «Carpeta y documentos» con Cédula, Matrícula, Factura, Póliza y Consignación (Adjunto/Falta, «Ver», subir o reemplazar, varias capturas), botón «Carpeta del cliente» y enlace a Drive. Botón «Carpeta» también en las tablas.
- Apps Script OMS (oms-8): nueva acción `docs_estado` (solo lee) y `subirComprobante` nombra el archivo según el documento. **Cambia Apps Script: publicar `Codigo_UNICO.gs` como «Nueva versión».**

### Pólizas OMS: columna Documentos, contador y filtro (20/12/2026)
- En «Todos los clientes»: columna «Documentos» (Faltan N / Completos) con botón «Abrir carpeta» (enlace directo a Drive), contador «N clientes completos · N con faltantes» y filtro «Documentos incompletos». Revisa Drive de 40 en 40 con `docs_estado` (solo lee). Solo HTML (usa el Apps Script OMS-8 ya entregado).

### Fichas de SOAT y OMS con la misma estructura de Cobros (20/12/2026)
- Tarjeta gris con los datos (`.fic-g`/`.fi-g` en `ficha_cliente.css`), chip de estado debajo (`.fx-chip`) y fila de botones. Cada módulo conserva sus propios datos: SOAT (placa, vence, forma de pago, valor, ganancia, documentos del SOAT) y OMS (aseguradora, asesor, valor de la póliza, cumple su año, primer pago, documentos de la póliza). Solo HTML/CSS.

### OMS: «Pago» en vez de «Primer pago» (20/12/2026)
- La póliza OMS tiene un solo pago: en pantalla ahora dice «Pago» (botones, ficha, tablas, avisos, reportes). Por dentro se conservan los valores ya guardados en las hojas («Primer pago» como concepto y «Primer pago: no pagó» en las gestiones) para no perder datos. La consignación se pide siempre en OMS. Solo HTML.

### Menú lateral: submenús se despliegan suave (21/12/2026)
- Antes los submenús aparecían de golpe (display none → block) y empujaban el resto del menú con un «brinco». Ahora crecen y se encogen con una animación corta (.28 s), y la barra del menú reserva su espacio para que no se mueva el ancho. Respeta «reducir movimiento». Solo HTML/CSS (`index.html`).

### Valor cobrado a Dugo Motos: letra legible en modo oscuro y claro (21/12/2026)
- Modo oscuro: tarjetas de totales, avisos, fichas y tablas con fondo oscuro y letra blanca (antes las tarjetas quedaban blancas con letra lila clara). Modo claro: letras en azul marino casi negro. Solo `modulos/conciliacion.html` (HTML/CSS).

### Modo oscuro nuevo en TODO el CRM: «Azul claro y nítido» y «Gris carbón» (21/12/2026)
- Los colores del modo oscuro (fondo, tarjetas, bordes, encabezados de tabla, campos, botones secundarios, texto) pasaron a variables `--d-page`, `--d-card`, `--d-card2`, `--d-head`, `--d-line`, `--d-line2`, `--d-input`, `--d-hover`, `--d-mute`, `--d-text`. Por defecto valen la paleta A (azul más claro, bordes visibles, letra blanca); con `body.pal-carbon` valen la paleta C (gris carbón). Definidas en `assets/corporativo.css` e `index.html`; se aplican en `index.html`, `assets/corporativo.css`, `assets/tema_modulo.js`, `assets/ficha_cliente.css` y los módulos.
- En el menú, cuando el modo es oscuro aparece el botón «Color: azul / gris carbón» (se recuerda en `pm_paleta_oscuro` y se avisa a cada pantalla por `pmPaleta`). El modo claro no cambia. Los documentos para imprimir y el contrato siguen igual. Solo HTML/CSS/JS.

## Barra de búsqueda de cliente arriba en OMS y Cobros (21/12/2026)
- **Clientes OMS** y **Cobro a clientes** ahora tienen, arriba de la pantalla, la misma barra grande de búsqueda que SOAT («Buscar cliente por cédula, placa, nombre o celular…»). Al escribir salen hasta 8 clientes; al elegir uno (o pulsar Enter) se abre su ficha. En Cobros pasa a «Historial del cliente».
- Las barras de «Todos los clientes» (OMS) y «Historial del cliente» (Cobros) siguen donde estaban. «Valor cobrado a Dugo Motos» y SOAT ya tenían su barra arriba.
- Se ven bien en modo claro y oscuro (ambas paletas). Solo HTML/CSS/JS: el código de Apps Script no cambió.

## Contratos: elegir el Fasecolda por marca, línea y modelo (21/12/2026)
- En «Datos de la moto», al escribir **marca y línea** el CRM busca en la pestaña «Codigos Fasecolda» (sin importar mayúsculas, espacios ni guiones: «HUNK 125 R» = «HUNK125R») y muestra una lista para **elegir el modelo (año)**. Al elegir se llenan Fasecolda, modelo y cilindraje.
- Si hay una sola opción y el Fasecolda está vacío, se llena solo. También se actualiza al cargar un cliente.
- Si la moto no está en la base, se puede escribir el modelo y el Fasecolda a mano y guardarlos con «Guardar Fasecolda en la base». Las opciones «Otro modelo: lo escribo yo» también.
- Solo HTML/JS: el código de Apps Script no cambió. El documento del contrato (PDF) no se tocó.

## Contratos: el chulito del AP se mantiene + contrato intacto en modo oscuro (21/12/2026)
- **AP que se desmarcaba solo:** al escribir la fecha de nacimiento, mientras se tecleaba el año (0002, 0019, 0198…) el CRM creía que el cliente tenía más de 70 años y desmarcaba el AP; al terminar de escribir no lo volvía a marcar. Ahora no juzga la edad hasta que el año es real (1900 en adelante) y, si el CRM lo desmarcó por edad y la edad real sí permite AP, lo vuelve a marcar. Si la persona lo marca o desmarca a mano, se respeta. La regla de edad (18 a 69 años y 364 días; 75 y 364 de permanencia) no cambió.
- **Contrato:** el documento (PDF) es idéntico al aprobado (se comparó con el estado del 3 de diciembre, 0 diferencias en modo claro). En modo oscuro la pantalla le pintaba encabezados azules y bordes por un estilo general de `assets/tema_modulo.js`; ahora el contrato y los documentos imprimibles quedan excluidos. También coincide con el PDF de referencia del contrato 16199.
- Solo HTML/JS: el código de Apps Script no cambió.

## Revisión completa de claro y oscuro: letra siempre legible (21/12/2026)
- **Recuperar contrato / Otro Sí:** en modo oscuro eran tarjetas blancas con letra casi blanca (no se leía). Ahora son tarjetas oscuras con letra clara. Lo mismo en las ventanas de confirmación del Maestro de clientes, el panel de pago de Comisiones y la barra del visor de Informes.
- **Revisor automático de letra** (`assets/contraste.js`, se carga solo en todas las pantallas): si alguna letra queda casi del mismo color que su fondo, la pasa a blanco o azul marino. No toca el contrato, las cartas ni los informes para imprimir, ni gráficas o fondos con degradado. Funciona también con lo que aparece después (ventanas, tablas nuevas).
- **Botón «Color: azul / gris carbón»** del menú (modo oscuro): no cambiaba nada por un error; ya funciona.
- **Revisión hecha con Playwright y datos de ejemplo:** las 19 pantallas, en claro y oscuro, con las dos paletas, incluyendo las partes escondidas (pestañas, ventanas y paneles); más pulsar los botones seguros de cada pantalla. Resultado: 0 letras ilegibles y 0 errores. Los botones que escriben, borran, envían o descargan NO se pulsaron en la prueba.
- Contrato (PDF) igual al aprobado: 0 diferencias contra el 3 de diciembre. Solo HTML/CSS/JS: Apps Script no cambió.

## Contratos: enlaces a la carpeta y al PDF; tablas oscuras de Cobros (21/12/2026)
- **Generador de contratos:** al pulsar «Guardar cliente en la hoja», debajo del mensaje aparecen los botones **«Abrir carpeta del cliente»** (primero, apenas el conector crea o encuentra la carpeta) y **«Ver PDF del contrato»** (cuando el PDF termina de subirse). El conector no cambió: ya devolvía esos enlaces; solo faltaba mostrarlos. Si el contrato ya estaba guardado («ya estaba guardado… no se duplicó») no se vuelve a buscar la carpeta, por eso no sale el enlace en ese caso.
- **Cobros, modo oscuro:** en las tablas (Por renovar, Renovaciones enviadas, Seguimiento…) las filas alternas salían blancas con letra blanca. Ahora son oscuras en todo el CRM (regla en `assets/corporativo.css`).
- Íconos: revisados todos los módulos; no quedan emojis (solo la «✕» de cerrar). Solo HTML/CSS/JS: Apps Script no cambió.

## Avisos emergentes de «guardado en la carpeta del cliente» (21/12/2026)
- Nuevo `assets/avisos.js` (ventana centrada, se queda hasta pulsar «Entendido»; claro y oscuro). Se carga desde `tema_modulo.js`.
- Contratos: al guardar, aviso de que el contrato (PDF) quedó en la carpeta del cliente (con enlaces y ruta), o aviso rojo si el PDF o la carpeta NO se crearon.
- Consignación/comprobante: aviso al guardarse en Cobros, SOAT y OMS; también al subir documentos (cédula, matrícula, etc.) en SOAT y OMS.
- Solo HTML/JS; Apps Script no cambió (requiere tener publicado Codigo_UNICO.gs como «Nueva versión»).

## Contratos: aviso de carpeta más confiable (21/12/2026)
- Al guardar el contrato sale enseguida el aviso «Carpeta del cliente creada / encontrada»; luego lo reemplaza el aviso del PDF guardado.
- Si el contrato ya estaba guardado, también sale un aviso (con enlace a la carpeta si existe).
- Si armar el PDF tarda más de 90 s, sale aviso rojo en vez de quedarse callado.
- Solo HTML/JS; Apps Script no cambió.

## Cobros: documentos del cliente siempre visibles (21/12/2026)
- En la ficha, la lista de documentos (cédula, matrícula, factura, SOAT, pedido, contratos) se muestra SIEMPRE. En contratos anteriores al 20/12/2026 sale una nota gris «no son obligatorios, pero puede subirlos» en vez de esconderla. Solo HTML.

## Inicio con el mismo estilo del Dashboard (21/12/2026)
- Tarjetas de indicadores del Inicio: fondo del tablero, borde fino, sin degradado ni círculo ni línea dorada, etiqueta pequeña y cifra grande (claro y oscuro). Paneles del Inicio sin línea dorada arriba. Solo CSS (`assets/corporativo.css`, al final).

## Informes: ya no se queda vacío (21/12/2026)
- El cuadro de búsqueda empieza siempre limpio (el navegador recordaba un texto viejo y no mostraba ningún informe). Nuevo botón «Quitar la búsqueda y ver todos». Solo HTML.

## Cotizador: columna de acciones sobria (21/12/2026)
- «No aceptó» pasa a vino (#9b2c3f) y «Aceptó» a verde sobrio; en oscuro la columna de acciones ya no es un bloque blanco (toma el color de la tabla). Solo CSS (corporativo.css, final). Aplica también a la tabla de renovaciones de Cobros.

## Cotizador sin verde ni rojo (21/12/2026)
- Por pedido de la dueña: en el Cotizador y la tabla de renovaciones, «Aceptó» y «Abrir WhatsApp» pasan a azul y «No aceptó» a gris con borde. Solo CSS y un texto.

## Cobros: logo arriba a la derecha (21/12/2026)
- En Cobros el logo del encabezado pasó a la esquina superior derecha (a pedido de la dueña). Solo CSS en cobros.html. Se descartó la marca de agua (no le gustó).
- Cobros: el logo de arriba a la derecha usa la versión completa (escudo + «PROTECT MOTOS»), no solo el escudo.
- Cobros: botones de acciones de las tablas en dos columnas del mismo tamaño; «Cancelar» y «No acepto renovación» en gris con borde (sin rojo). Solo CSS en cobros.html.
- Cobros: botones de acciones con la «opción 4, escala de azules» elegida por la dueña (marino, azul medio, azul claro, contorno), en claro y oscuro. Solo CSS en cobros.html.
- Etiquetas de estado (Atrasado / Cobrar hoy / Al día) en escala de azules, opción 4 aprobada por la dueña, en Cobros, SOAT y OMS (claro y oscuro). Solo CSS en corporativo.css.

## Cobros: barra de conexión plegable (21/12/2026)
- La barra con la URL, «Guardar», «Descarga de reportes», «Actualizar datos» y el mensaje verde de «Datos actualizados» quedan escondidos; se ven con el botón «Conexión y opciones». Recuerda la elección. Si aún no hay URL guardada, se muestra abierta. Los errores (mensaje rojo) siguen visibles. Solo HTML/CSS/JS de pantalla.
- Cobros plegado: también se esconden el mensaje rojo y la línea dorada del encabezado; si hay error de conexión, el botón dice «· revisar conexión». Al desplegar vuelve todo.

## Ficha del cliente con la escala de azules (21/12/2026)
- Ficha (Cobros, OMS, SOAT; `assets/ficha_cliente.css`): sello de estado y chip en azules (sin naranja/rojo/verde), botones en fila compacta con la escala de azules («Cancelar cliente» en contorno) y los enlaces largos de comprobantes se muestran como «Ver comprobante» (`notaConEnlace` en cobros.html). Los datos no cambian.
- Ficha de Cobros: el botón «Abrir carpeta del cliente» aparece SIEMPRE en la barra de «Documentos del cliente» (enlace directo si ya se conoce la carpeta; si no, la busca al pulsarlo), además del botón de la fila de acciones. Solo HTML.
- Ficha de Cobros: nuevo botón «Editar datos del cliente» (abre el editor del Maestro de clientes, el mismo de las tablas) en clientes activos, finalizados y cancelados. En los documentos: Ver / Cambiar / Borrar (a la papelera) con «Borrar» en contorno (sin vino). Solo HTML/CSS.

## 21/12/2026 — Cobros: botones de «Por renovar»
- «Enviar cotización» deja el dorado y las mayúsculas: ahora es azul, igual que el resto de botones de la fila (2 columnas, escala de azules). Solo cambió HTML/CSS; Apps Script no cambió.

## 21/12/2026 — SOAT y OMS: botones de las filas
- Los botones de las tablas de SOAT y OMS (WhatsApp, Carpeta, Renovó, No renovará, etc.) usan 2 columnas y la escala de azules, sin verde ni rojo. Gráficos y tarjetas no se tocaron. Solo HTML/CSS; Apps Script no cambió.

## 21/12/2026 — OMS: tabla «Pago de los clientes»
- «No pagó» ya no es vino: queda en contorno fino; «Pago» en azul marino (regla de la dueña: sin verde ni rojo en botones). Solo HTML/CSS; Apps Script no cambió.

## 21/12/2026 — OMS: ficha del cliente con «Editar datos del cliente»
- La ficha de OMS ahora tiene el botón «Editar datos del cliente» (abre el Maestro de clientes en ventana flotante, como en Cobros). Solo HTML/JS; Apps Script no cambió.

## 21/12/2026 — SOAT y OMS: enlaces directos a las carpetas del cliente
- En la ficha de SOAT y de OMS aparece «Carpetas de Drive de este cliente» con dos enlaces directos: la carpeta de la póliza (SOAT/OMS) y la carpeta de Protect Motos (la de «Carpeta de clientes»). Cada producto sigue guardando en su propia ruta; solo se busca, no se crea ni se mueve nada. Archivo nuevo: assets/carpetas_cliente.js. Solo HTML/JS; Apps Script no cambió (usa la acción carpeta_buscar que ya existe).

## 21/12/2026 — OMS: sin carpeta de respaldo
- Se quitó la carpeta de respaldo «Comprobantes de pago OMS». Los documentos de OMS siempre van a la carpeta donde está la hoja de OMS (11.Polizas OMS sura / SURA), una por cédula. Si no se encontrara esa carpeta, el sistema avisa con un mensaje claro y NO inventa otra. CAMBIÓ Apps Script: hay que publicar Codigo_UNICO.gs como «Nueva versión».

## 21/12/2026 — Botones sin vino ni dorado en el cuerpo (aprobado con muestra)
- «No acepto», «No renovará», «No pagó», «Cancelar cliente», «Pendiente por consolidar» y similares: blanco con borde fino (en oscuro, transparente con borde). Guardar en las ventanas: azul marino (claro). El botón dorado del cuerpo pasa a azul en modo oscuro; el dorado queda solo en el encabezado. Regla al final de assets/corporativo.css. Solo CSS; Apps Script no cambió. Nota: en el modo oscuro Guardar sigue azul #1e3a8a.

## 21/12/2026 — OMS: menú desplegable y «Histórico de clientes» primero
- «Clientes OMS» ahora tiene opciones desplegables al lado izquierdo: Histórico de clientes, Por renovar, Mensajes enviados, Seguimiento de renovaciones, Seguimiento a clientes, Pago de los clientes y Resumen y gráficas.
- Al entrar a OMS se ve primero la barra de búsqueda y el Histórico de clientes (los gráficos quedan debajo). Tabla «Pago de los clientes»: botones Pago/No pagó uno encima del otro para que no se corten. Solo HTML/JS; Apps Script no cambió.

## 21/12/2026 — OMS y SOAT: botones principales con colores distintos (escala de azules)
- «Registrar … nuevo», «Registrar pago» y «Descarga de reportes» se diferencian con la escala de azules ya aprobada (marino, azul medio y azul claro), en claro y oscuro. Solo CSS; Apps Script no cambió.

## 21/12/2026 — OMS y SOAT: botones principales con la gama de la muestra
- «Registrar … nuevo», «Registrar pago» y «Descarga de reportes» usan la misma gama aprobada en la muestra (marino, azul #1e3a8a y gris), en claro y oscuro. Solo CSS; Apps Script no cambió.

## 21/12/2026 — SOAT y OMS: barra de conexión plegable
- Igual que en Cobros: la URL, Guardar y Actualizar datos quedan plegados tras el botón «Conexión y opciones»; se recuerda la elección (pm_soat_barra / pm_oms_barra). Si no hay URL guardada se muestra abierta. Solo HTML/CSS/JS; Apps Script no cambió.

## 21/12/2026 — SOAT y OMS: botón «Abrir carpeta del cliente» siempre visible en documentos
- En la ventana de documentos de SOAT y en los documentos de la ficha de OMS el botón «Abrir carpeta del cliente» ya no se esconde: enlace directo si la carpeta se conoce, o botón que la busca. Solo HTML/JS; Apps Script no cambió.

## 21/12/2026 — OMS: rayas de las tarjetas en escala de azules
- Las tarjetas de «Pago de los clientes» y de los seguimientos de OMS (Pagaron, No pagaron, Sin registrar, Renovaron, No renovarán, Vencieron sin responder…) usan la escala de azules en vez de verde/rojo/naranja/morado. Solo diseño; Apps Script no cambió.

## 21/12/2026 — Inicio: tarjetas con raya a la izquierda en escala de azules
- Las 5 tarjetas de arriba del Inicio llevan una raya a la izquierda (escala de azules, distinta en claro y oscuro), como las tarjetas de «Pago de los clientes» de OMS. Reglas al final de assets/corporativo.css. Solo diseño; Apps Script no cambió.

## 21/12/2026 — Inicio: se devuelve el diseño original
- La dueña prefirió el Inicio original (tarjetas con línea dorada arriba, círculo y recuadro de ícono). Se quitaron las reglas «Inicio = Dashboard» y las rayas azules de assets/corporativo.css. Solo diseño; Apps Script no cambió.

## 21/12/2026 — OMS y SOAT: carpeta del cliente al registrarlo, con aviso emergente
- Al registrar un cliente nuevo en OMS se crea (o se encuentra) su carpeta junto a la hoja de OMS (una por cédula) y sale el aviso «Carpeta del cliente creada» con el botón «Abrir carpeta». SOAT ya la creaba; ahora también muestra el aviso. Nunca borra ni mueve nada. CAMBIÓ Apps Script: publicar Codigo_UNICO.gs como «Nueva versión».

## 21/12/2026 — Avisos emergentes en azules (opción A)
- El círculo de los avisos emergentes pasa de verde/vino a azul (éxito: azul con palomita; error: azul marino con signo de admiración), en claro y oscuro. Solo diseño (assets/avisos.js); Apps Script no cambió.

## 21/12/2026 — Avisos emergentes invertidos según el modo
- En modo CLARO el aviso sale oscuro (azul marino); en modo OSCURO sale claro (blanco). Solo diseño (`assets/avisos.js`). Apps Script no cambió.

## 21/12/2026 — Contratos: Marca y Línea con lista desplegable
- «Marca» muestra las marcas de la pestaña «Codigos Fasecolda»; al elegir marca, «Línea» muestra solo las líneas de esa marca. Siempre se puede escribir una línea que no esté.
- Al elegir la línea: si tiene un solo modelo se llena el Fasecolda, modelo y cilindraje; si tiene varios años, sale la lista para elegir el modelo. Si se cambia de línea, se limpian los datos de la moto anterior.
- Solo HTML (`modulos/contratos.html`); Apps Script no cambió. No toca el documento del contrato.

## 21/12/2026 — Contratos: el año ya no se pide para el Fasecolda
- Al elegir marca + línea el Fasecolda se llena solo (el año no cambia el Fasecolda). Se quitó la lista de años; el modelo (año) y el cilindraje del cliente no se sobrescriben. Solo HTML (`modulos/contratos.html`); Apps Script no cambió.

## 21/12/2026 — Clientes OMS y SOAT: columna «Documentos» sin encimarse
- En el Histórico de OMS (y la tabla de SOAT) los botones «Faltan N / Completos» y «Abrir carpeta» se montaban uno sobre otro; ahora quedan uno debajo del otro. Solo HTML; Apps Script no cambió.

## 21/12/2026 — Reclamaciones: cuadro del veredicto en blanco
- El cuadro «Faltan documentos / Procede / No procede» ahora es blanco también en modo oscuro, para que resalte (conserva su línea de color arriba y los botones en azul marino/blanco). Solo HTML (`modulos/reclamaciones.html`); Apps Script no cambió.

## 21/12/2026 — Reclamaciones: veredicto estilo «blanca suave» (opción D)
- El cuadro del veredicto queda blanco, con línea azul arriba, etiqueta azul clara y botones marino/gris claro (antes blanco con título de color). Solo HTML; Apps Script no cambió.

## 21/12/2026 — Verificación bancaria: modo oscuro en «blanca suave» (opción D)
- Tarjetas de año, panel principal y desplegables en blanco con línea azul arriba; botones marino / gris claro; pestañas y meses en azul claro; fila de cada mes en azul muy claro. Solo modo oscuro y solo HTML (`modulos/banco.html`); Apps Script no cambió.

## 21/12/2026 — Repaso general de colores
- Se revisaron todas las pantallas (claro y oscuro) con datos vacíos: no quedan botones verdes ni rojos (salvo Contratos, decidido). En modo oscuro los botones dorados fuera del encabezado (Cotizador PDF/imagen, Embudo Excel, ERP, Mundial, Producto y Reportes Imprimir) pasaron a azul `#1e3a8a`; Precobros «Elegir archivo» se deja dorado. El dorado queda solo en el encabezado y en líneas de acento. Solo CSS; Apps Script no cambió.

## 21/12/2026 — Modo oscuro: opción F en todo el CRM
- Franja de título de cada panel clara con letras azul marino; cuerpo oscuro con letras blancas (también las de apoyo); indicadores/cifras en recuadros azul claro `#e9eefb` con cifra azul marino; el elegido en `#dbe3f6`. Verificación bancaria vuelve al cuerpo oscuro (se quitó el bloque blanco anterior). El veredicto de Reclamaciones se mantiene en «blanca suave». Solo CSS (`assets/corporativo.css`, final); Apps Script no cambió.

## 21/12/2026 — Tableros del Inicio se conservan
- Se confirmó que el Inicio (tarjetas oscuras con línea dorada e ícono) no cambió con la opción F. Solo se anotó la regla en CLAUDE.md.

## 21/12/2026 — Modo claro «con color» (opción B, menos plano)
- Franja de título de paneles en degradado azul marino → azul con letras blancas; recuadros de indicadores con degradado suave y línea azul arriba; encabezado de tablas azul claro y filas alternas azuladas; botón principal en degradado. Solo modo claro (el oscuro sigue en la opción F); no toca Inicio/Dashboard ni el documento del contrato. Solo CSS; Apps Script no cambió.

## 21/12/2026 — Contratos (pantalla) con el estilo nuevo
- Las tarjetas «1 · Cotización», «2 · Valores», «Conexión con tu Google Sheet», etc. usan el estilo nuevo: claro = franja en degradado azul marino → azul; oscuro = franja clara con letras azul marino. Los botones verdes de Contratos y el documento del contrato (`.sheet`) NO se tocaron. Solo CSS; Apps Script no cambió.

## 21/12/2026 — Botones: «Cancelar» en modo oscuro
- Se mostró una hoja con todos los tipos de botón (claro y oscuro). El botón «Cancelar» (`.btn.c`) del modo oscuro estaba en vino; ahora es transparente con borde fino, como el resto de los negativos. Solo CSS; Apps Script no cambió.

## 21/12/2026 — Contratos: no se guardaba el PDF (solo se creaba la carpeta) + letras
- Causa probable: el guardado esperaba solo 15 s; con hoja + RC + AP + carpeta de Drive tarda más, la pantalla decía «No se guardó» aunque ya había escrito en las hojas y creado la carpeta, y al reintentar salía «ya estaba guardado» sin subir el PDF. Ahora: espera hasta 2 minutos; y si el contrato ya estaba en la hoja, el conector devuelve la carpeta del cliente y la pantalla sube el PDF que falte (si ya está, no lo repite). **Cambió Apps Script** (`Codigo_conector.gs` → `Codigo_UNICO.gs`): publicar «Nueva versión».
- Modo claro: letras de apoyo (gris) un poco más oscuras para leer mejor. Solo CSS.

## 21/12/2026 — Avisos emergentes: cabecera con ícono, botones en una fila, chulito verde
- Todos los avisos (`assets/avisos.js`): cabecera azul con ícono cuadrado (chulito verde en éxito, «!» vino en error), esquinas casi rectas, colores sólidos (sin degradado ni formas ovaladas), botones en una sola fila con «Entendido» resaltado. Sigue invertido según el modo (oscuro en claro / claro en oscuro). Solo diseño; Apps Script no cambió.

## 21/12/2026 — Avisos: vuelven las formas redondeadas
- La dueña prefirió las formas ovaladas: ícono en círculo (chulito verde / «!» vino), esquinas redondeadas y botones redondeados; se mantienen los colores sólidos y los botones en una fila. Solo diseño; Apps Script no cambió.

## 21/12/2026 — Avisos: cabecera en blanco
- La franja del título del aviso («Carpeta del cliente creada», etc.) ahora es blanca con letras azul marino, en los dos modos. Solo diseño; Apps Script no cambió.

## 21/12/2026 — Clientes OMS: pegar capturas (Ctrl + V) al subir documentos del cliente
- En la ficha del cliente de OMS, cada documento (Cédula, Matrícula, Factura, Póliza, Consignación) ahora tiene un cuadro «Haga clic aquí y pegue la captura con Ctrl + V», con vista previa. También funciona Ctrl + V en cualquier parte de la ficha (va al primer documento que falta) y se pueden sumar varias capturas. Igual que ya existía en Clientes SOAT. Solo HTML; Apps Script no cambió.

## 21/12/2026 — Cobros: la barra de arriba vuelve a abrir directo al cliente
- La barra de búsqueda de arriba de «Cobro a clientes» ya NO muestra una lista de coincidencias: al escribir (cédula, placa, nombre o contrato) y pulsar Enter abre el cliente con todos los contratos que tiene o ha tenido, como el buscador de siempre del Historial. Solo HTML; Apps Script no cambió.

## 21/12/2026 — Cobros: cuadro visible para pegar capturas en «Documentos del cliente»
- En la ficha de Cobros, «Documentos del cliente» ahora tiene un cuadro «Haga clic aquí y pegue la captura con Ctrl + V» y un botón «Pegar» en cada documento (Cédula, Matrícula, Factura, SOAT, Pedido…) para elegir a cuál va la captura. Antes solo se podía pegar sin ningún aviso en pantalla y «Subir» abría el explorador de archivos. Solo HTML; Apps Script no cambió.

## 21/12/2026 — Cobros: el cuadro de pegar va al frente de cada documento
- «Documentos del cliente» (Cobros): se quitó el cuadro general y el botón «Pegar»; ahora cada documento (Cédula, Matrícula, Factura, SOAT, Pedido…) trae su propio cuadro «Pegar captura aquí (Ctrl + V)» entre el nombre y el botón «Subir». Se hace clic en el cuadro del documento y Ctrl + V. Solo HTML; Apps Script no cambió.

## 21/12/2026 — Cobros: varias fotos por documento
- «Documentos del cliente» (Cobros): cada documento junta varias fotos/capturas/PDF antes de subir (con «Elegir fotos» o pegando una tras otra con Ctrl + V), muestra miniaturas con una × para quitar la que sobre, y el botón pasa a «Subir N fotos». Se suben en orden a la carpeta del cliente; si ya existe una con el mismo nombre queda como «(2)», «(3)» (nunca se reemplaza ni se borra). Solo HTML; Apps Script no cambió.

## 21/12/2026 — SOAT y OMS: varias fotos por documento con miniaturas
- Ficha de documentos de Clientes SOAT y de Clientes OMS: cada documento junta varias fotos/capturas/PDF (se eligen varias a la vez o se pega una tras otra con Ctrl + V), muestra una miniatura de cada una con una × para quitar la que sobre, y «Subir» las envía todas en orden. Si ya existe un archivo con el mismo nombre queda como «(2)», «(3)»; nunca se reemplaza ni se borra. Solo HTML; Apps Script no cambió.

## 22/12/2026 — Cobros: la ficha ya no se cierra sola + Pólizas RC y AP
- La ficha del cliente en Cobros ya NO se repinta con las actualizaciones automáticas de fondo (cada minuto, vigencias, RC/AP desde el Inicio): antes desaparecía a los pocos segundos y perdía las fotos pegadas. Se actualiza al cerrarla o al volver a buscar. Solo HTML.
- «Documentos del cliente»: si el contrato lleva RC se pide también «Póliza RC», y si lleva AP, «Póliza AP» (cuentan en «Faltan N documentos»). **Cambió Apps Script** (`Codigo_conector.gs` → `Codigo_UNICO.gs`): acepta y reconoce `poliza_rc` y `poliza_ap`; hay que publicar «Nueva versión» o saldrá «Documento no válido» al subirlas.

## 22/12/2026 — Contratos: ya no se crea «Renovación <año>» al reintentar un contrato nuevo
- Causa: al repetir el guardado de un contrato que ya estaba en la hoja (doble clic o reintento tras una espera larga), el CRM creía que el cliente «ya tenía carpeta» y mandaba el PDF a una subcarpeta «Renovación <año>». Ahora, en un reintento (`duplicado`), el PDF se busca primero en la carpeta del cliente y en sus «Renovación…»; si ya está no se crea nada, y si falta se sube a la carpeta principal. La subcarpeta «Renovación» solo se crea cuando de verdad es un cliente que renueva. **Cambió Apps Script** (`contratoPdf_` en `Codigo_conector.gs` → `Codigo_UNICO.gs`). Nunca borra nada.

## 22/12/2026 — Contratos: pregunta si es renovación u otra moto
- Si al guardar un contrato el cliente YA tenía carpeta en Drive, el CRM pregunta: «¿Es una renovación o compró otra moto?». Renovación → el PDF va a la subcarpeta «Renovación <año>»; Otra moto → va a la carpeta principal del cliente. Cliente nuevo: no pregunta. En un reintento de un contrato ya guardado tampoco pregunta (busca el PDF y no crea subcarpetas). Solo HTML (`modulos/contratos.html`); Apps Script no cambió respecto a la entrega anterior.

## 22/12/2026 — Contratos: aviso al guardar otra vez un contrato ya guardado
- Si en la misma pantalla se pulsa «Guardar cliente en la hoja» de un contrato que ya se guardó y cuyo PDF ya está en la carpeta, ya no se envía nada al conector: sale el aviso «Este contrato ya se guardó. La carpeta del cliente ya se creó…» con el botón «Abrir carpeta del cliente». Si el PDF no llegó a subirse (falló o tardó), el botón sigue permitiendo reintentar y solo sube el PDF que falta. Solo HTML; Apps Script no cambió respecto a la entrega anterior.

## 22/12/2026 — Cliente que compra OTRA moto: subcarpeta por moto (misma carpeta del cliente)
- Contratos: al responder «Compró otra moto», el PDF va a una subcarpeta propia dentro de la carpeta del cliente: «Moto <año> - Contrato <n.º>» (la renovación sigue yendo a «Renovación <año>»). Reintentos de un contrato ya guardado buscan también en estas subcarpetas y no crean nada.
- Cobros → Documentos del cliente: para un contrato con subcarpeta de moto, los documentos (matrícula, factura, SOAT, pedido, pólizas RC/AP) se miran y se suben en ESA subcarpeta; la cédula se comparte desde la carpeta principal y no se pide dos veces. Contratos sin subcarpeta de moto funcionan igual que antes.
- Una carpeta ya creada a mano se puede «convertir» renombrándola en Drive como «Moto <año> - Contrato <n.º>»; el CRM la reconoce por el nombre.
- **Cambió Apps Script** (`Codigo_conector.gs` → `Codigo_UNICO.gs`: `contratoPdf_`, `docsClienteEstado_`, `docClienteSubir_`, nueva `subMotoPorContrato_`). Nunca borra nada.

## 22/12/2026 — Contratos: revisión del cliente antes de elegir renovación u otra moto
- Cuando el cliente ya tiene carpeta, el aviso de «renovación / otra moto» ahora MUESTRA primero lo que encontró: nombre de la carpeta, si coincide con la CÉDULA del contrato (o si solo se encontró por el nombre, con advertencia), si ya tiene documento de cédula y si el número del archivo coincide, y las subcarpetas que ya tiene. También dice exactamente qué subcarpeta se va a crear: «Renovación <año>» o «Moto <año> - Contrato <n.º>». Botones: «Compró otra moto», «Es una renovación» y «Decidir después» (guarda el contrato y no sube el PDF hasta que vuelva a pulsar Guardar y elija).
- **Cambió Apps Script** (`Codigo_conector.gs` → `Codigo_UNICO.gs`): nueva acción de solo lectura `carpeta_revisar` (`carpetaRevisar_`). No crea ni borra nada.

## 22/12/2026 — Contratos: la pregunta de renovación / otra moto sale ANTES de guardar
- Al pulsar «Guardar cliente en la hoja», el CRM primero busca (solo lectura) si el cliente ya tiene carpeta. Si la tiene, muestra el aviso con la revisión de cédula/nombre y las opciones «Compró otra moto», «Es una renovación» o «No guardar todavía» (no escribe NADA en la hoja). Solo al elegir se guarda el contrato y el PDF va a la subcarpeta elegida. Si el cliente es nuevo, o el conector no responde en 9 s, se guarda como siempre (y, si luego aparece que ya tenía carpeta, pregunta después).
- **Cambió Apps Script** (`Codigo_conector.gs` → `Codigo_UNICO.gs`): `carpeta_buscar` ahora también devuelve el `id` de la carpeta (sigue siendo solo lectura). Sin publicar esa versión la pregunta sale después de guardar, como antes.

## 22/12/2026 — Contratos: restricción de motos (NKD, SZ, NMAX, BOXER y más de 300 cc)
- Protect Motos no asegura las líneas NKD, SZ, NMAX ni BOXER, y solo asegura hasta 300 cc; esas motos van con SURA. Al escribir/elegir la marca, línea, referencia o cilindraje, sale un aviso emergente ROJO en el centro, con triángulo de advertencia, «Esta moto NO aplica a Protect Motos…», y queda una franja roja bajo el cilindraje. Solo avisa: el contrato se puede guardar. Nuevo `PMAviso.alerta` en `assets/avisos.js`. Solo HTML; Apps Script no cambió. El documento del contrato (`.sheet`) no se tocó.

## 22/12/2026 — Cobros: fotos de la moto (usada o renovación) y video (renovación)
- En «Documentos del cliente», al marcar «La moto es usada» salen 5 documentos más: **foto de la moto: frente, atrás, lado derecho, lado izquierdo y tacómetro**. Al marcar «Es una renovación» salen esas mismas 5 fotos y además **Video de la moto** (máx. 30 MB, solo acepta video). Cada una tiene su cuadro de pegar y «Elegir fotos».
- «Es una renovación» se marca solo si el contrato del cliente está dentro de una subcarpeta «Renovación <año>» (o se marca a mano).
- **Cambió Apps Script** (`Codigo_conector.gs` → `Codigo_UNICO.gs`): reconoce foto_frente/atras/der/izq/tacometro y video, y `docs_cliente_estado` devuelve `renov`.

## 22/12/2026 — Cobros: círculo «ya está» en cada documento y conteo desde hoy
- Cada documento de «Documentos del cliente» tiene al frente un **círculo** para marcarlo como listo aunque no tenga archivo; un documento marcado NO cuenta como faltante. Se guarda por cliente + contrato + documento en la hoja nueva «Docs_Marcados» (solo se agregan filas; no se borra nada) y se puede quitar la marca.
- El conteo «Faltan N documento(s)» solo corre para contratos firmados **desde el 22/12/2026**; los anteriores no muestran faltantes (se pueden seguir subiendo/marcando).
- **Cambió Apps Script** (`Codigo_conector.gs` → `Codigo_UNICO.gs`): acción `doc_marcar` y `docs_cliente_estado` devuelve `marcados`. Sin publicarlo la marca no se guarda (avisa).

## 22/12/2026 — Cobros: círculo verde con chulito blanco y marcado automático
- El círculo de cada documento, al marcarse, queda verde (`#2f6f57`) con chulito blanco. Si el documento ya tiene archivo en la carpeta, el círculo sale marcado solo (y bloqueado). Solo HTML; Apps Script no cambió respecto a la entrega anterior.

## 22/12/2026 — Contratos: arreglo de la franja roja vacía bajo el cilindraje
- La franja de «moto restringida» se veía vacía aunque la moto sí aplicaba (el atributo `hidden` perdía contra el estilo del campo). Ahora se oculta de verdad y solo aparece con el aviso escrito. Solo HTML.

## 22/12/2026 — Cobros: botón «Subir todos los documentos»
- Cuando hay fotos listas en uno o más documentos, aparece arriba y abajo de la lista el botón «Subir todos los documentos (N archivos en M documentos)»: sube todo de una vez, en orden, cada foto a su documento. Los botones «Subir N fotos» de cada fila siguen funcionando. Solo HTML; Apps Script no cambió.

## 22/12/2026 — Cobros: «Clientes con documentos pendientes»
- Nuevo indicador «Clientes con documentos pendientes» (grupo «Documentos») y panel con tabla: cliente, contrato, firmado, documentos que le faltan y «Abrir ficha». Solo cuenta contratos firmados desde el 22/12/2026, no cancelados; no cuenta los documentos ya subidos ni marcados con el círculo verde. Se calcula sola al cargar Cobros y con el botón «Actualizar» (revisa las carpetas una por una, solo lectura). Solo HTML; usa la acción `docs_cliente_estado` que ya existe (necesita el Apps Script con `marcados`, de la entrega del círculo).

## 22/12/2026 — Fichas de cliente: letra del encabezado ilegible
- En la banda azul de la ficha (Cobros, OMS, SOAT) la línea «CC … · Placa … · Contrato …» salía en gris oscuro sobre azul marino y casi no se leía. Ahora sale en azul muy claro (`assets/ficha_cliente.css`). Solo CSS.

## 22/12/2026 — Cobros: «Contratos y otros archivos de la carpeta» desalineado
- Al agregar el círculo, las filas de «Contratos y otros archivos» quedaron con una columna de menos: el nombre se apretaba y «Ver» se montaba encima. Ahora esas filas tienen su propia distribución (nombre ancho, «Ver» y «Borrar» a la derecha). Solo HTML.

## 22/12/2026 — Beneficiario del cliente en la ficha
- Hasta hoy el beneficiario solo salía en el PDF del contrato; no se guardaba en ninguna hoja. Ahora, al guardar un contrato con beneficiario, se anota en una hoja NUEVA «Beneficiarios» (Fecha, Contrato, Cédula, Cliente, Beneficiario, Tipo doc., Identificación, Por). Solo se agregan filas; no se toca la hoja Protect.
- La ficha de Cobros muestra «Beneficiario» (nombre y cédula) y un enlace «Agregar/Cambiar» que pide nombre y cédula y agrega una fila nueva (así se pueden completar contratos viejos; la última fila de cada contrato manda).
- **Cambió Apps Script**: acciones `beneficiario_leer` y `beneficiario_guardar`, y `save` acepta `ben`. El documento del contrato no se tocó.

## 22/12/2026 — Cobros: ver en qué carpeta está cada documento
- La ficha ahora dice «Carpeta que revisa el CRM: …», cada documento muestra «en «carpeta»» y, si el cliente tiene más de una carpeta parecida (por cédula o por nombre), avisa con enlaces a todas. Sirve para saber por qué un archivo que el CRM ve no aparece en la carpeta que se abre.
- **Cambió Apps Script**: `docs_cliente_estado` acepta `todas=1` y devuelve `carpetas`, `carpetaPrincipal` y la carpeta de cada archivo (solo lectura).

## 22/12/2026 — Contratos: aviso desde 300 cc
- El aviso rojo de «moto que no aplica a Protect Motos» ahora sale también con **300 cc exactos** (antes solo con más de 300). Menos de 300 cc no avisa. Solo HTML.

## 23/12/2026 — Contratos: el aviso de cilindraje vuelve a ser «mayor de 300»
- Por decisión de la dueña, el aviso rojo sale solo con **más de 300 cc** (con 300 exactos la moto sí se asegura). Las líneas NKD, SZ, NMAX y BOXER siguen avisando siempre. Solo HTML.

## 23/12/2026 — Más rápido: buscar la carpeta del cliente
- Antes, cada subida de documento y cada creación de carpeta recorría TODAS las carpetas de todos los años para ver si el cliente ya tenía una (cada vez más lento). Ahora: 1) se recuerda la carpeta usada para esa cédula (6 horas) y 2) si no, se pregunta a la búsqueda de Drive en una sola consulta (por cédula y por nombre) y se aplica la misma regla de siempre. La carpeta nueva también se recuerda para que los documentos siguientes no la dupliquen.
- **Cambió Apps Script** (`carpetaBuscarCliente_`, `carpetaCandidatas_`, `carpetasDelCliente_`). Sin publicarlo todo sigue como antes (lento). Probado con un Drive de ejemplo (2.000 carpetas): 1 búsqueda en vez de recorrer todo; la 2.ª vez 0.

## 23/12/2026 — Subir todos los documentos, mucho más rápido
- «Subir todos los documentos» ahora manda las fotos/PDF JUNTAS en un solo viaje (acción nueva `doc_cliente_subir_varios`): una sola búsqueda de carpeta y un solo registro en «Documentos_Clientes» (antes se repetía por cada foto). Las fotos se achican a 1600 px (antes 1800) y los videos siguen yendo uno por uno. Si un archivo falla, queda listo para reintentar. El dato «usada» también se recuerda 5 min.
- **Cambió Apps Script y cobros.html.** Sin publicar el código nuevo, «Subir todos» daría error (usar «Subir N fotos» de cada documento mientras tanto). Probado: sintaxis y carga sin errores; el envío real NO se probó (ni Drive ni hojas reales).

## 23/12/2026 — Al terminar un contrato se abre la ficha del cliente
- Después de guardar el contrato y cerrar los avisos, el CRM pasa solo a «Cobro a clientes» y abre la ficha del cliente con un resumen con chulitos: cliente guardado en Protect, carpeta creada/encontrada, PDF en la carpeta, y si lleva RC y AP (guardados o con error). Debajo queda «Documentos del cliente» para subirlos de una vez. Solo cambió HTML/CSS (no Apps Script). Probado con datos de ejemplo; hojas y Drive reales NO.

## 24/12/2026 — Ayuda de ventas en PDF
- Nuevo `material_ventas/Ayuda_Ventas_Protect_Motos.pdf` (2 hojas; fuente editable `material_ventas/ayuda_ventas.html`): coberturas de Protect Motos (hurto/pérdida total 80 %, RC, AP, Carro taller), cómo se paga, motos que NO se aseguran y frases para el cliente. Los datos salen del Cotizador y de Contratos. No cambió el CRM ni Apps Script.

## 24/12/2026 — Ayuda de ventas en media hoja carta
- Nuevo `material_ventas/Ayuda_Ventas_Media_Hoja.pdf` (5,5 x 8,5 in, 1 página, versión sencilla; fuente `ayuda_ventas_media.html`). No cambió el CRM ni Apps Script.

## 24/12/2026 — Ayuda de ventas sin diseño
- `Ayuda_Ventas_Media_Hoja.pdf` ahora es solo texto negro sobre blanco (sin logo, colores ni recuadros), a pedido de la dueña. No cambió el CRM ni Apps Script.

## 24/12/2026 — Ayuda de ventas: coberturas corregidas
- `Ayuda_Ventas_Media_Hoja.pdf` vuelve a listar TODAS las coberturas con sus valores exactos (RC, AP, Carro taller) tomadas del Cotizador; antes estaban resumidas y mezcladas. Sigue en media hoja carta y sin diseño.

## 24/12/2026 — Ayuda de ventas sin valores
- `Ayuda_Ventas_Media_Hoja.pdf`: solo los nombres de las coberturas, sin valores en pesos ni porcentajes de pago (queda el 80 % y la restricción de motos). Media hoja carta, sin diseño.

## 24/12/2026 — Cliente con dos contratos: documentos del contrato activo
- Antes, con 2 contratos el panel de documentos (que es uno solo) quedaba pegado en el último y el contrato activo se quedaba en «Revisando la carpeta…». Ahora los documentos se abren en el contrato ACTIVO (el primero) y en los demás sale el botón «Ver y subir los documentos de este contrato»; al pulsarlo pasan a ese contrato. Solo HTML (cobros.html). Probado con datos de ejemplo; hojas y Drive reales NO.

## 24/12/2026 — Cobros: un solo buscador
- Se quitó (ocultó) el buscador repetido del panel «Historial del cliente»; se busca con la barra de arriba, que abre la ficha igual que antes. Solo HTML (cobros.html). El buscador general de arriba del CRM no se tocó.

## 24/12/2026 — Ficha: botón «Ir a la carpeta del cliente» + ubicación desplegable
- En el espacio vacío de la ficha (a la derecha, junto a Beneficiario) ahora hay un botón «Ir a la carpeta del cliente» (abre Drive) y debajo «Ver ubicación de la carpeta», cerrado por defecto, que muestra la ruta. Se quitó la línea «Carpeta que revisa el CRM» de Documentos (ya está ahí). El correo largo ya no se monta sobre Beneficiario. Solo HTML/CSS. Probado con datos de ejemplo; Drive real NO.

## 24/12/2026 — Ficha: el desplegable lista TODAS las carpetas del cliente
- Si el cliente tiene 2 o más carpetas, «Ver ubicación de la carpeta» muestra cada una con su ruta, un enlace «Abrir esta carpeta» y la marca «la que revisa el CRM». Solo HTML. Probado con datos de ejemplo; Drive real NO.

## 24/12/2026 — Ficha: carpeta en una franja a lo ancho
- El botón «Ir a la carpeta del cliente» y su desplegable ahora van en una franja al final de los datos (sin huecos en blanco); el aviso de «2 carpetas» ya no repite las rutas (se ven en el desplegable). Solo HTML/CSS.

## 28/12/2026 — Verificación bancaria: el resumen por año y mes sube al inicio
- «Resumen del dinero que entra por año y mes» ahora está arriba, al inicio de la hoja (antes estaba abajo, después de «Pagos registrados que no aparecen en el banco»). Mismo contenido y mismo diseño; aparece cuando carga el banco, igual que el resto. Solo HTML (banco.html). Probado con datos de ejemplo (sin conector); hojas reales NO.

## 28/12/2026 — Verificación bancaria: «Fila repetida» muestra lo que dice la hoja Pagos
- La regla ya era: una fila del banco es repetida solo si hay MÁS filas iguales (misma persona, fecha y valor) que pagos registrados en la hoja Pagos (si el cliente pagó dos veces y hay 2 pagos, las dos cuentan). Ahora, en la pestaña «Repetidas», cada fila dice cuántos pagos hay en Pagos, cuántas filas iguales hay en el banco y cuántas sobran. El CRM sigue sin borrar nada. Solo HTML (banco.html). Probado con datos de ejemplo.

## 28/12/2026 — Verificación bancaria: «Pagos repetidos en la hoja Pagos»
- Nuevo panel arriba (bajo el resumen por año y mes) que lista los pagos de la hoja Pagos con el mismo cliente, contrato, cuota, fecha y valor, con el número de fila de cada uno. Por cada grupo la dueña decide: «Está bien: son N pagos» o «Es un pago repetido» (entonces indica qué filas borrar en la hoja Pagos; la primera se queda). La decisión se guarda en el navegador y se puede deshacer; el CRM NO borra nada. Solo HTML (banco.html). Probado con datos de ejemplo; hoja real NO.

## 28/12/2026 — Botón «Borrar fila» para pagos repetidos (hoja Pagos)
- En «Pagos repetidos en la hoja Pagos» cada fila tiene «Borrar fila N». Pide confirmación y el conector (`pago_borrar_repetido`) solo borra si: la fila sigue siendo exactamente ese pago, existe OTRA fila igual, y antes copia la fila completa a la pestaña nueva «Pagos_Borrados». Autorizado por la dueña el 28/12/2026 (queda en CLAUDE.md). **Cambió Apps Script**: hay que publicar `Codigo_UNICO.gs`. Probado con una hoja de ejemplo (borra una de dos iguales; rechaza el único, la fila cambiada y el encabezado); hoja real NO.

## 28/12/2026 — Verificación bancaria: pagos de varias cuotas
- Un pago con varias cuotas (ej. «2-3-4-5») ya no se cuenta como «No aparece en el banco»: queda como «Varias cuotas · revisar a mano» (el banco no lo muestra con ese valor exacto) y no suma a los que no aparecen. Solo HTML. Pendiente: averiguar por qué otros pagos que la dueña sí encontró en el banco salen como «no aparece» (se necesitan ejemplos).

- Ajuste: la etiqueta de pagos de varias cuotas quedó solo como «Varias cuotas» (sin «revisar a mano»), pedido de la dueña.

## 28/12/2026 — Verificación bancaria: resumen por año y mes solo con la hoja del banco
- «Con pago registrado / Sin comprobante» pasan a «Con cliente / Sin identificar» y se calculan SOLO con la hoja del banco: con cliente = la fila ya tiene nombre escrito en la hoja del banco. Ya no usa la hoja Pagos. Solo HTML. Probado solo la sintaxis; hoja real NO.

- Resumen por año y mes: se quitó la separación «Con cliente / Sin identificar»; ahora solo Total que entró y Consignaciones, todo de la hoja del banco sin importar si tiene cliente (pedido de la dueña). Solo HTML.

## 28/12/2026 — Verificación bancaria: por qué un pago «no aparece en el banco»
- Cada pago que no aparece ahora trae una pista: si en la hoja del banco hay un movimiento del mismo valor (±45 días) dice la fila, la fecha y si lo impide un nombre ya escrito o la tolerancia de fecha; si hay uno casi igual (±2 días, diferencia pequeña) lo indica; si no hay nada, lo dice. Solo HTML; no cambia ningún dato.

- «Pagos que no aparecen en el banco»: nueva columna «Qué hacer» con botones: «Unir con la fila N del banco» (solo si esa fila no tiene nombre; escribe el nombre en la celda vacía, no reemplaza nada), «Ya revisé: sí está» / «Ya revisé: no está» (queda anotado en este navegador y se puede deshacer; no cambia hojas). Solo HTML.

## 28/12/2026 — Verificación bancaria: tarjetas como las del Inicio
- Las tarjetas de años y las del Resumen por año y mes ahora son como las del Inicio: azul marino con degradado, línea dorada arriba, círculo y recuadro de ícono; iguales en modo claro y oscuro (pedido de la dueña). Solo HTML (banco.html). Probado con datos de ejemplo; hoja real NO.

## 28/12/2026 — Verificación bancaria: «Entró en [mes]» con más relevancia
- Opción C elegida por la dueña: la cifra del mes va grande (2.4rem) en una tarjeta con borde dorado a la izquierda sobre franja gris suave; en modo oscuro la tarjeta es azul marino. Solo HTML (banco.html). Probado con datos de ejemplo; hoja real NO.

## 28/12/2026 — Modo oscuro: se retira la paleta «gris carbón» (casi negra)
- La paleta «Color: gris carbón» (botón del menú) dejaba el CRM casi negro (`#15171c`). Se quitó el botón y el modo oscuro es SIEMPRE el azul oscuro definido (`#101b3a`), aunque el navegador tuviera «carbón» guardado.
- Archivos: `index.html` (`palPref` fijo en azul, botón oculto) y `assets/tema_modulo.js`. Solo HTML/JS; el código de Apps Script NO cambió.

## 28/12/2026 — Facturación Mundial: tabla de la hoja arriba, alertas que filtran y edición en la misma fila (opción B)
- «Cobros registrados en la hoja» sube justo debajo de los botones; luego las alertas y al final el formulario.
- Las tarjetas y las alertas son pulsables: filtran la tabla a esas facturas (aviso «Mostrando solo…» y botón «Ver todas las filas»).
- «Editar» convierte la fila en cajas (factura, valor, retorno, estado, fecha límite, obs.) con Guardar/Cancelar. Guardar usa el mismo resumen/confirmación y las mismas revisiones del formulario (fila esperada, retorno), y nunca borra filas. Mientras se edita no se refresca solo.
- Solo `modulos/mundial.html`; el código de Apps Script NO cambió. Probado con hoja simulada; hojas reales NO probadas.

## 28/12/2026 — Ficha del cliente (Cobros): letras fijas en modo oscuro
- La ventana del cliente es siempre clara; se fijaron con más fuerza (`assets/ficha_cliente.css`, al final) los colores de etiquetas, valores, título «Documentos del cliente», sello «Al día» y botón «Cancelar cliente», para que el modo oscuro no los aclare. Solo CSS; Apps Script NO cambió. En la prueba con datos de ejemplo las letras ya se leían: si en tu pantalla siguen claras, puede ser una versión guardada del navegador.

## 30/12/2026 — Reporte PowerPoint: lámina «SOAT: ventas y ganancia» corregida
- Con el histórico y SOAT vendidos en un solo año (2026), la lámina mostraba una sola columna y un solo punto (la línea de ganancia no se veía). Ahora, en ese caso, se muestra mes a mes del año (columnas de SOAT vendidos y línea de ganancia). Si hay SOAT de varios años, sigue por año.
- Solo `index.html` (generador del reporte). Apps Script NO cambió. Probado con datos de ejemplo; hojas reales NO probadas.

## 30/12/2026 — Reporte PowerPoint: dos láminas nuevas con el dinero que entró a la cuenta bancaria
- Se AGREGAN al final del reporte (las láminas que ya existían no cambian): «Dinero que entró a la cuenta bancaria, por año» (años anteriores y el año en curso, con el total y las consignaciones de cada año) y «…mes a mes» (un color por año).
- Salen de la hoja del banco, con los mismos totales de Verificación bancaria → «Resumen por año y mes» (respetan las exclusiones). `modulos/banco.html` guarda esa copia (`pm_banco_resumen`) y, al pulsar «Descarga de reportes → PowerPoint», `index.html` abre Verificación bancaria en segundo plano (hasta 40 s) para ponerla al día antes de armar el reporte. Si no hay conector o no responde, el reporte sale sin esas láminas.
- Apps Script NO cambió. Probado con datos de ejemplo; hoja real del banco NO probada.

## 30/12/2026 — Reporte PowerPoint: moneda escrita (pesos colombianos, COP)
- Las láminas con dinero (dinero que entró al banco y SOAT) ahora dicen «pesos colombianos (COP)» en el subtítulo o en el título de la gráfica. Solo textos de `index.html`; Apps Script NO cambió.

## 30/12/2026 — Reporte PowerPoint: lámina SOAT mejorada y «Resumen de los años»
- La lámina «SOAT: ventas y ganancia» (la 15) se reemplaza (aprobado por la dueña): 4 tarjetas (SOAT vendidos, ganancia total, ganancia por SOAT, mejor mes), columnas por mes con el número y línea de ganancia con el valor en pesos de cada mes.
- Lámina nueva al final «Resumen de los años»: contratos, dinero que entró al banco, SOAT vendidos y ganancia del SOAT, una columna por año (y OMS si hay datos). Usa los mismos datos que las láminas anteriores. Solo `index.html`; Apps Script NO cambió. Probado con datos de ejemplo.

## 30/12/2026 — Reporte PowerPoint: «Resumen histórico» y «Clientes: activos, cancelados y edad»
- Dos láminas nuevas al final (las anteriores no cambian): tarjetas con Protect vendidos (histórico), con RC, con AP, contado, financiados, SOAT y su ganancia, pólizas OMS, dinero que ha entrado al banco, ticket promedio (financiado y contado) y edad promedio; y gráficas de clientes activos/finalizados/cancelados y edad por rangos.
- `PM_REP` ahora también guarda `eds` (edades) y `tk` (tickets). Solo `index.html`; Apps Script NO cambió. Probado con datos de ejemplo (OMS no se probó cargada).

## 30/12/2026 — Reporte PowerPoint: crecimiento, Facturación Mundial y Dugo Motos
- Láminas nuevas al final (las anteriores no cambian): «2026 frente a 2025, mes a mes» (el último año contra el anterior; mismo período si el año está en curso); «¿Hemos crecido? Año por año» (opción B elegida por la dueña: columna por año con el % frente al año anterior y tarjetas de crecimiento desde el primer año, dinero al banco y SOAT); «Facturación Mundial» (pagado, pendiente, facturas vencidas, retorno para NG); «Valor cobrado a Dugo Motos» (consolidado mes a mes, total, promedio, mejor mes y pendientes por consolidar).
- Usan los datos que el Inicio ya cargó (`PM_REP`, `PM_MUN`, `PM_CONS`, `PMK.faltaConc`); si un conector no está configurado, esa lámina simplemente no sale. Solo `index.html`; Apps Script NO cambió. Probado con datos de ejemplo.

## 30/12/2026 — Reporte PowerPoint: colores y flechas como en las muestras aprobadas
- Las láminas nuevas con un año por columna (resumen de los años, dinero al banco por año, Facturación Mundial por año, ¿Hemos crecido?) ahora usan azul claro para los años anteriores y azul marino para el último, como en las muestras. Dugo Motos: azul muy claro / azul claro / azul marino.
- «¿Hemos crecido? Año por año» (opción B) lleva flechas con el porcentaje frente al año anterior (verde sube, vino baja, gris igual). Solo `index.html`; Apps Script NO cambió.

## 30/12/2026 — Reporte PowerPoint: años futuros, banco y SOAT en la lámina de crecimiento
- Las láminas de crecimiento y «Resumen de los años» ya no cuentan años posteriores al actual (había contratos con fecha de 2027 que hacían comparar «2027 frente a 2026», con SOAT y banco en cero).
- Lectura del banco más segura: `modulos/banco.html` avisa al Inicio el resumen por mensaje (además de guardarlo), el reporte espera hasta 2 minutos y reutiliza la lectura si es de hace menos de 10 minutos; si no puede leer el banco, lo dice en pantalla. Solo HTML; Apps Script NO cambió.

## 30/12/2026 — Reporte PowerPoint: todas las gráficas en azul claro y azul oscuro
- Todas las gráficas del reporte usan la gama azul (años anteriores / series en azul claro, último año o serie principal en azul marino; con varias series, de claro a oscuro). Se quitaron el dorado, el naranja, el verde y el cian de las gráficas. Lo único que conserva color de alerta es «Vencido» en Facturación Mundial (vino). Las tarjetas de arriba de la lámina 2 y los textos de colores no cambian. Solo `index.html`; Apps Script NO cambió.

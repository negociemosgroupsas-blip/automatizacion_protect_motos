# CRM Protect Motos — reglas para quien trabaje en este proyecto

## Con quién se trabaja
- La dueña/dueño del CRM no es técnica: responder SIEMPRE en español sencillo, sin jerga.
- Antes de un cambio visual, mostrar imágenes de muestra y dejar que elija. No aplicar hasta que decida.
- Probar con Playwright y datos de ejemplo, y decir siempre que las hojas y archivos reales NO se probaron.

## Qué es
CRM en HTML/JS puro. Módulos en `modulos/*.html` (iframes de `index.html`, lista `MODULOS`). Apps Script unificado: `conectores/unico/Codigo_UNICO.gs`, generado con `python3 conectores/unico/construir.py` a partir de `conectores/crm/Codigo_crm.gs` y otros. Datos en Google Sheets.

## DISEÑO OFICIAL (aprobado, conservar siempre)
Todo vive en `assets/corporativo.css` (bloque «UN SOLO CRM» y siguientes) y `assets/tipografia.css`. Un cambio nuevo debe hacerse ahí, no pantalla por pantalla, para que todo el CRM siga viéndose como UN solo sistema.

- **Letra:** solo Lato (incluye títulos). NO usar Montserrat (la dueña dijo que no se ve profesional). Las cartas PDF de Reclamaciones conservan su letra de marca.
- **Colores:** azul marino `#13223f`/`#1b2c4d`, dorado `#d6a417`/`#fdc33e` (solo acento y líneas), verde sobrio `#2f6f57` (confirmar/guardar), azul `#1e3a8a` (descargas), vino `#9b2c3f` (alertas), fondo `#f4f5f7`, bordes `#e1e7f2`. Rojo/verde fuertes solo para estados.
- **Íconos:** de línea (SVG), nunca emojis. `assets/corporativo.js` convierte los emojis solos.
- **Encabezado de pantalla:** banda azul marino `#0f1d45→#18295f` con línea dorada de 4 px, logo en píldora blanca, título de 1.25rem sin ícono, subtítulo de .85rem debajo. Igual en TODAS las pantallas (incluye Inicio, Dashboard y Reclamaciones). Sin «Protect Motos ·» al inicio del título.
- **Títulos de panel/tarjeta:** MAYÚSCULAS, .95rem, azul marino, dentro de una franja gris clara `#f4f7fb` con filete inferior (estilo informe). Sin barrita dorada.
- **Indicadores (KPI):** tarjeta blanca, borde fino, línea dorada de 3 px arriba, cifra azul marino 1.7rem en negrilla, etiqueta en mayúsculas pequeña gris. Vino solo para alertas. Dentro de grupos (Cobros: Cartera / Cobro / Renovaciones) llevan barra izquierda en vez de línea dorada.
- **Tarjetas:** blancas, borde `#e1e7f2`, radio 14 px, sin sombra. **Tablas:** encabezado `#f4f7fb` en mayúsculas pequeñas, filas alternas suaves.
- **Botones:** principal azul marino; confirmar/guardar verde sobrio; dorado solo en el encabezado; «Cancelar» vino; secundario gris claro. Radio 8 px.
- **REGLA DE LA DUEÑA (21/12/2026): sin verde ni rojo en los botones.** Hacen ver poco profesional el CRM. Botones solo en azul marino, azul `#1e3a8a`, gris y borde fino (ej. Cotizador: «Aceptó» azul, «No aceptó» gris con borde, «Abrir WhatsApp» azul). Esto reemplaza al verde sobrio para guardar y al vino para «Cancelar» en los botones: al quitarlos del resto del CRM, primero mostrar UNA pantalla de muestra y que ella decida. Los estados (Al día/Atrasado) pueden conservar color suave. El diseño de referencia aprobado es el del 4 de diciembre (commit `978e82c`): sobrio, Lato, azul marino y dorado.
- **Aprobado 21/12/2026:** botones «No acepto/Cancelar cliente/No pagó…» en blanco con borde fino (sin vino); Guardar azul marino; el dorado solo en el encabezado (regla al final de `assets/corporativo.css`).
- **Aprobado 21/12/2026 (OMS y SOAT):** botones de arriba diferenciados con la gama de la muestra: «Registrar … nuevo» marino (claro) / azul `#1e3a8a` (oscuro); «Registrar pago» azul `#1e3a8a` (claro) / marino con borde (oscuro); «Descarga de reportes» gris. OMS tiene menú desplegable y entra mostrando el Histórico de clientes con la búsqueda arriba.
- **Decidido 21/12/2026:** Contratos («Guardar cliente en la hoja», «Descargar PDF completo» en verde) y Precobros («Elegir archivo» dorado) se DEJAN como están; no volver a proponerlo.
- **Rechazado por la dueña:** banda azul marino grande para los indicadores de Cobros; títulos en Montserrat; quitar colores sin rediseñar.
- **Inicio (21/12/2026):** la dueña probó el Inicio con el estilo del Dashboard y con rayas azules, y prefirió el diseño ORIGINAL (tarjetas con línea dorada arriba, círculo y recuadro de ícono). Se dejó el original; no cambiarlo sin que lo pida.
- **Tableros de indicadores del Inicio (21/12/2026):** tarjetas oscuras con degradado, línea dorada arriba y círculo con ícono: la dueña pidió CONSERVARLOS tal cual. El modo oscuro «opción F» (franja clara, letras blancas, cifras en recuadros claros) aplica a las pantallas de módulos, NO al Inicio ni al Dashboard.

## CONTRATO (documento PDF): YA APROBADO, NO TOCAR
El documento del contrato (carátula, constancia, AP, otro sí, paquete del cliente; todo lo que está dentro de `.sheet` en `modulos/contratos.html`) lo aprobó la dueña tal como se ve en su PDF: tablas con encabezado azul marino, títulos en Montserrat, cuadros RC/AP dorados, sin rayas doradas. Ningún cambio de diseño general debe alterarlo; antes de entregar, comparar con `git show 51a141a` (estado del 3 de diciembre).

## Reglas técnicas de CSS
- Los documentos que se imprimen o descargan en PDF (contrato en Contratos, cartas de Reclamaciones, cotizaciones) NO deben tomar el estilo de la pantalla: al crear reglas globales como `.k`, `.card`, `.panel` revisar que no les lleguen (el contrato usa `.sheet .k`).
- Las reglas del diseño oficial llevan el prefijo `body:not(:has(#v-inicio))` para no afectar el Inicio; Inicio y Dashboard tienen reglas propias con `#v-inicio` / `#v-dashboard`.
- Estilos propios de un módulo van al FINAL de su `<style>` (los posteriores ganan) y, si chocan con el diseño oficial, usar `!important` o más especificidad.
- Cada módulo debe cargar `assets/tipografia.css` y `assets/corporativo.css` (y `corporativo.js`).

## Rutina de entrega (siempre)
1. Anotar el cambio en `README_PLATAFORMA.md`.
2. Subir el `?v=` de los HTML (hoy `20261205zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz`; usar la siguiente letra).
3. Reconstruir el zip COMPLETO: `rm -f CRM_Protect_Motos.zip && zip -qr CRM_Protect_Motos.zip . -x ".git/*" "*.zip" "_archivo_viejo/*"`.
4. Commit con los dos renglones finales (`Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` y `Claude-Session: …`), push a la rama indicada para la sesión. NUNCA abrir Pull Request salvo que lo pidan.
5. Enviar archivos con SendUserFile y decir claramente si cambió el código de Apps Script o solo HTML/CSS.

## Pendientes del lado de la dueña
- Publicar `Codigo_UNICO.gs` (incluye crm-23 (registrar pagos a mano y marcar «Cruce banco» en las hojas del banco y Pagos) y las acciones maestro_leer/maestro_guardar de SOAT, OMS y RC/AP) como «Nueva versión» en Apps Script: sin eso no se guardan los valores «menos» de Kelli ni el Maestro de clientes puede guardar. Probar primero con un cliente sin importancia.
- Reemplazar archivos con el zip y recargar con Ctrl + Shift + R.

## Lógica de negocio a conservar
- Comisiones de Kelli: un valor negativo en el ajuste significa «esa venta NO cuenta» (ni suma ni resta). Total = Protect + OMS + Recuperación + ajustes positivos.
- Cuenta de cobro en Word de Kelli: sin datos bancarios ni celular.
- Maestro de clientes escribe solo en columnas permitidas de la hoja Protect y deja registro en «Cambios_Clientes».
- Restricción de edad del AP (Contratos): edad mínima de ingreso 18 años; máxima de ingreso 69 años y 364 días; máxima de permanencia 75 años y 364 días (aplica si el contrato ya traía AP: renovación/carga de contrato). Si no cumple, el AP queda bloqueado (casilla desactivada, aviso rojo). Protect Motos y RC no tienen restricción de edad: solo avisar si es menor de 18. La edad se calcula SIEMPRE con la fecha de nacimiento contra la fecha de HOY (no con la fecha de inicio del contrato). El Otro Sí no valida edad (no trae la fecha de nacimiento).
- Restricción de motos (Contratos, 22/12/2026): Protect Motos NO asegura las líneas NKD, SZ, NMAX ni BOXER, y solo asegura hasta 300 cc (con 300 exactos SÍ se asegura; el aviso sale solo con MÁS de 300, decisión 22/12/2026); esas motos (y las de más de 300 cc) van con SURA. Al detectarlo sale un aviso emergente rojo con triángulo de advertencia (`PMAviso.alerta`) y una franja roja bajo el cilindraje; el contrato se puede guardar igual (solo avisa). Está en `modulos/contratos.html` (bloque «RESTRICCIÓN DE MOTOS»).
- Al agregar un módulo nuevo en `MODULOS` de `index.html`, crear TAMBIÉN su `<section class="vista" id="v-ID"></section>` (si falta, la pantalla sale en blanco). Probar siempre abriendo `index.html#ID` y no solo el HTML suelto.

## REGLA DE ORO: NUNCA BORRAR (hojas de Google y precobros)
- El CRM NO debe borrar filas, nombres ni números de las hojas Protect, AP, RC, OMS ni SOAT, ni al subir un precobro ni al leer cobros. Solo agrega filas nuevas o escribe en celdas vacías.
- El número del precobro solo se escribe en celdas vacías; reemplazar uno existente exige que la dueña lo autorice cliente por cliente. «Ver qué se va a escribir» y la lectura de cobros son solo lectura.
- Todo número escrito por el Precobro queda anotado en la pestaña «Cambios_Clientes» (fecha, fila, cliente, antes, después).
- Los precobros ya guardados en pantalla no se borran al subir otro. Cualquier cambio futuro que borre algo necesita permiso explícito de la dueña.
- Excepción autorizada por la dueña (28/12/2026): en Verificación bancaria → «Pagos repetidos en la hoja Pagos» puede «Borrar fila» de un pago repetido de la hoja Pagos. Solo si ella confirma, solo si la fila sigue siendo exactamente la que vio, solo si existe OTRA fila igual (nunca el único registro de un pago), y antes se copia a la pestaña «Pagos_Borrados». Es la única fila que el CRM puede borrar de una hoja; el resto de hojas sigue sin borrado.
- Excepción autorizada por la dueña (20/12/2026): en la ficha de Cobros puede «Borrar» archivos de la carpeta de Drive del cliente (documentos, contratos, versiones viejas). Solo va a la PAPELERA de Drive (recuperable), solo archivos de la carpeta de ESE cliente, nunca carpetas, y queda anotado en «Documentos_Clientes». Esto NO aplica a las hojas de Google.

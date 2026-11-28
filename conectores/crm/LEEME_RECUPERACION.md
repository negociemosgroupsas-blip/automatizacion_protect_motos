# Recuperación de clientes — qué hay que actualizar (una sola vez)

El botón **Recuperación de clientes** (grupo Gestión) trabaja con los clientes CANCELADOS de la hoja Protect (opcionalmente también los FINALIZADOS = vencidos sin renovar).
No cuenta como recuperable a quien ya tiene otro contrato ACTIVO.

1. Pegue el código nuevo en su Apps Script (`Codigo_UNICO.gs`, o `Codigo_crm.gs` si aún usa el conector del CRM aparte).
2. Implementar → Administrar implementaciones → ✏️ → Versión: **Nueva versión** → Implementar. La URL no cambia.
3. En el sistema, abra **Recuperación de clientes**. Arriba debe decir «Conectado · … cancelados».

El conector crea solo una pestaña nueva, **Recuperacion_Gestiones** (una fila por gestión o clasificación; nada se borra). No modifica Protect.

## Calificación del cliente
Pidió cotización · Mostró interés (calientes) · Lo está pensando · Sin dinero por ahora (tibios, con fecha de próximo contacto) · Sin contestar ·
No le interesó · Ya compró en otro lado · Ya no tiene la moto · Número errado (se cierran y salen de la lista de hoy) · Recuperado (con el valor de la garantía nueva).

## Prioridad (automática)
Suma puntos por: hace cuánto se fue (más reciente = más), motivo (venció sin renovar > dejó de pagar > solicitud del cliente), si tuvo varias garantías, si tuvo RC y AP y si tiene celular.
La columna «Motivo de cancelación» puede estar vacía: se clasifica desde el mismo módulo (queda en Recuperacion_Gestiones).

## Comisión de las ventas de recuperación
RC + AP juntos $20.000 · solo RC $10.000 · solo AP $10.000. Al marcar «Recuperado» hay que elegir el producto y el asesor que vendió; la venta entra al informe de Comisiones del mes en que se guardó. La pestaña Recuperacion_Gestiones tiene las columnas «Asesor que vendió» y «Comisión asesor» (el conector las agrega solo si faltan).

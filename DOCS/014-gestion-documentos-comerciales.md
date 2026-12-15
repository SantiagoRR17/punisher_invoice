# Gestión de cotizaciones y cuentas de cobro

Documentación funcional y técnica de la feature 014. Ver también
[`specs/features/014-gestion-documentos-comerciales/`](../specs/features/014-gestion-documentos-comerciales/).

## Comportamiento

- Los formularios de cotización y cuenta de cobro permiten ingresar hasta 5000 caracteres de notas adicionales opcionales.
- Las notas se guardan en MongoDB y aparecen en los PDF solo cuando tienen contenido. Al convertir una cotización en cuenta de cobro, sus notas se precargan.
- El historial de cuentas de cobro muestra una opción **Editar** que abre `/cuenta-cobro/{consecutivo}/editar`.
- La edición de una cuenta permite cambiar cliente, ítems y notas. Conserva consecutivo, fecha de creación y abonos. El total y el saldo se recalculan en el servidor; se rechaza un total inferior a los abonos ya registrados.
- El historial de cotizaciones muestra **Eliminar** y pide confirmación. El borrado es lógico: establece `deletedAt` y oculta el documento de los listados y consultas normales, sin borrarlo físicamente. El contador de consecutivos no se altera y los números no se reutilizan.
- El soporte NIT existente (feature 010) se mantiene; no se cambia su modelo ni su presentación.

## Cambios técnicos

- `models/Cotizacion.ts` y `models/CuentaCobro.ts`: campo opcional `notas`; la cotización también puede tener `deletedAt`.
- `services/cotizacionService.ts`: persiste notas, excluye cotizaciones marcadas del historial y ofrece `softDeleteCotizacion`.
- `app/api/cotizaciones/[id]/route.ts`: `DELETE` autenticado para borrado lógico; POST/PUT validan el máximo de notas.
- `services/cuentaCobroService.ts`: obtiene y actualiza cuentas. La actualización es atómica y condiciona el nuevo total a la suma de abonos existentes.
- `app/api/cuentas-cobro/[consecutivo]/route.ts`: `PUT` autenticado para editar datos permitidos; `PATCH` sigue reservado para registrar abonos.
- `components/CotizacionForm.tsx`, `components/CuentaCobroForm.tsx` y los componentes PDF: edición/precarga de notas y su inclusión en el documento.
- `components/HistorialCotizacionesList.tsx` y `components/HistorialList.tsx`: acción de eliminación y acceso a edición de cuentas.

## Compatibilidad y límites

- Los documentos antiguos sin `notas` se siguen leyendo y mostrando como si no tuvieran notas.
- La opción **Eliminar** no borra físicamente cotizaciones; no se agregó una acción para restaurarlas desde la interfaz.
- El texto tipo contrato fijo se excluyó expresamente y no se agregó.
- La revisión del espacio de MongoDB y los backups mensuales a Google Drive quedan para la feature operativa posterior.

# 014 · Gestión de cotizaciones y cuentas de cobro — Plan

## Enfoque técnico propuesto

1. **Notas en ambos documentos**
   - Agregar un campo opcional de hasta 5000 caracteres para notas adicionales al modelo, los formularios, la validación de API y la lectura de registros existentes.
   - Mostrar las notas en el PDF correspondiente solo cuando tengan contenido.
2. **Edición de cuentas de cobro**
   - Agregar edición desde el historial y un endpoint de actualización protegido por autenticación.
   - Limitar la edición a cliente, ítems y notas; conservar consecutivo, fecha de creación y lista de abonos.
   - Recalcular total y saldo en el servidor, rechazando una actualización si los abonos acumulados exceden el nuevo total.
3. **Eliminación de cotizaciones**
   - Agregar una acción visible en el historial y confirmación antes de borrar.
   - Marcar el documento como eliminado sin borrarlo físicamente y excluirlo del listado normal.
   - No alterar el contador de consecutivos; probar que un consecutivo eliminado nunca se asigne de nuevo.
4. **Compatibilidad y pruebas**
   - Mantener compatibilidad con documentos guardados antes del campo de notas, tratándolo como vacío al leerlos.
   - Añadir pruebas focalizadas para validación, persistencia, PDFs, preservación de abonos y continuidad del contador.
   - Ejecutar las comprobaciones pertinentes de TypeScript, pruebas y build.
5. **Documentación**
   - Actualizar los documentos funcionales de cotizaciones y cuentas de cobro, registrar errores encontrados en `DOCS/` y actualizar el roadmap cuando la feature esté validada.

## Riesgos y mitigaciones

- **Abonos exceden el nuevo total:** validar en el servidor antes de guardar y no modificar los abonos.
- **Documentos antiguos sin notas:** normalizar el campo como vacío al leer, sin migración destructiva.
- **Consecutivo reutilizado tras borrar:** conservar intacto el contador y cubrir la asignación posterior con pruebas.
- **Borrado accidental:** exigir confirmación y conservar el documento marcado como eliminado.

## Fuera de alcance

- Backups mensuales y medición de almacenamiento; se analizarán en una feature operativa posterior.
- Nota tipo contrato fija, expresamente excluida de esta feature.
- Cambios a los flujos existentes de autenticación o permisos.

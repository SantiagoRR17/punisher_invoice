# 014 · Gestión de cotizaciones y cuentas de cobro

**Estado:** Implementada y validada.

## Qué hace

Mejora los documentos comerciales y su gestión:

- Permite incluir notas adicionales específicas del cliente en cotizaciones y cuentas de cobro.
- Las notas adicionales son opcionales y tienen un máximo de 5000 caracteres.
- Permite editar una cuenta de cobro existente desde su historial, conservando el consecutivo y los abonos ya registrados.
- Permite eliminar lógicamente cotizaciones desde su historial con una opción visible y confirmación; deja de mostrarlas sin borrar el registro.
- Conserva el soporte de NIT ya disponible en los formularios y PDF (feature 010); no agrega un segundo mecanismo de tipo de documento.

## Decisiones confirmadas

- Al editar una cuenta de cobro se podrán cambiar los datos del cliente, los ítems y las notas.
- Los abonos ya registrados no se editan ni eliminan desde este flujo.
- Al guardar una edición se recalcula el total y el saldo. No se debe aceptar un cambio que deje el saldo negativo (abonos acumulados mayores que el nuevo total).
- Eliminar una cotización no reduce ni reinicia el contador. Los consecutivos asignados no se reutilizan; por tanto, pueden quedar saltos.
- La eliminación será lógica: se conserva el documento y deja de aparecer en el historial normal.
- La revisión de espacio y la automatización mensual de backups quedan fuera de esta feature y se abordarán después como trabajo operativo independiente.

## Criterios de aceptación

- [x] El formulario de cotización permite ingresar notas adicionales opcionales y estas se guardan y aparecen en su PDF.
- [x] El formulario de cuenta de cobro permite ingresar notas adicionales opcionales y estas se guardan y aparecen en su PDF.
- [x] El historial permite abrir una cuenta de cobro para editar cliente, ítems y notas.
- [x] La edición conserva el consecutivo, la fecha de creación y los abonos registrados.
- [x] La edición recalcula total y saldo, y rechaza cambios que produzcan saldo negativo.
- [x] El historial de cotizaciones muestra una opción para eliminar y solicita confirmación antes de proceder.
- [x] El borrado lógico oculta la cotización del historial normal y conserva su registro.
- [x] El borrado lógico no modifica el contador y el siguiente documento recibe un consecutivo nuevo, sin reutilizar el eliminado.
- [x] El tipo de documento NIT continúa funcionando en ambos formularios y se imprime correctamente en ambos PDF.
- [x] La información visible al usuario se mantiene en español.

## Fuera de alcance

- Crear una nueva implementación de NIT, ya cubierto por la feature 010.
- Cambiar o eliminar abonos ya registrados mediante la edición de una cuenta.
- Agregar la nota tipo contrato fija; queda excluida de esta feature.
- Revisar límites de almacenamiento o configurar backups mensuales; se documentará como una feature posterior.
- Cambiar la estrategia de consecutivos o reutilizar consecutivos eliminados.

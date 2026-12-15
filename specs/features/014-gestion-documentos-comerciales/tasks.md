# 014 · Gestión de cotizaciones y cuentas de cobro — Tareas

_Checklist de implementación y validación._

## Implementación

- [x] Agregar notas adicionales opcionales a los modelos y formularios de cotización y cuenta de cobro.
- [x] Validar y persistir las notas en los endpoints correspondientes, manteniendo compatibilidad con documentos antiguos.
- [x] Mostrar las notas adicionales en los PDF de cotización y cuenta de cobro.
- [x] Agregar edición de cuentas de cobro desde el historial para cliente, ítems y notas.
- [x] Preservar consecutivo, fecha y abonos durante la edición; recalcular total y saldo en el servidor.
- [x] Rechazar ediciones que dejen el saldo negativo.
- [x] Agregar la opción de eliminación lógica de cotizaciones con confirmación y ocultarlas del historial normal.
- [x] Asegurar que eliminar una cotización no reduzca el contador ni permita reutilizar su consecutivo.
- [x] Verificar que el soporte NIT existente siga funcionando en formularios y PDF.

## Validación y cierre

- [x] Añadir pruebas focalizadas para los nuevos comportamientos y casos límite.
- [x] Ejecutar TypeScript, suite unitaria, E2E y build; resolver fallos introducidos por esta feature.
- [x] Confirmar con E2E las rutas protegidas y la vista móvil existente de acceso.
- [x] Actualizar documentación funcional y documentar errores de implementación en `DOCS/`.
- [x] Marcar la feature como hecha en `specs/constitution/roadmap.md` después de validarla.

_La nota tipo contrato fija está fuera del alcance y no debe implementarse en esta feature._

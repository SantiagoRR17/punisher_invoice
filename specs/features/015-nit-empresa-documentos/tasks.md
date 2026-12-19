# 015 · NIT de la empresa en cotizaciones y cuentas de cobro — Tareas

_Checklist de implementación y validación._

## Implementación

- [x] Agregar el NIT empresarial confirmado a los datos compartidos del encabezado PDF.
- [x] Mostrarlo debajo del nombre empresarial en cotizaciones y cuentas de cobro.
- [x] Mantener el logo existente y no alterar el bloque de datos del cliente.

## Validación y cierre

- [x] Añadir pruebas focalizadas para ambos PDF y la separación entre NIT empresarial y NIT del cliente.
- [x] Ejecutar pruebas, TypeScript, lint y build.
- [x] Verificar en ambos árboles PDF la referencia al logo existente y la ubicación del NIT empresarial separado del NIT del cliente.
- [x] Actualizar la documentación funcional y documentar errores de implementación en `DOCS/`.
- [x] Marcar la feature como hecha en `specs/constitution/roadmap.md` después de validarla.

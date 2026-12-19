# NIT empresarial en cotizaciones y cuentas de cobro

Documentación funcional de la feature 015. Ver también
[`specs/features/015-nit-empresa-documentos/`](../specs/features/015-nit-empresa-documentos/).

## Comportamiento implementado

- Mostrar `NIT 1015447307-0` debajo de “EL TALLER DEL SOLDADOR” en el encabezado de ambos PDF.
- Mantener el logo existente, el eslogan y los datos de contacto empresariales.
- Mantener el NIT o CC del cliente en “Datos del cliente”, separado del identificador de la empresa.

La vista previa compartida es una maqueta de disposición. El emblema genérico mostrado en ella no es el logo final: el PDF de producción conservará el logo real de `public/logo.png`.

El encabezado común incorpora este dato, de modo que aplica a las cotizaciones y cuentas de cobro que se generen con la versión actualizada.

No se modificaron formularios, API, modelos ni datos guardados.

## Validación

- Pruebas focalizadas de ambos PDF: 2 pasaron.
- Suite unitaria: 22 archivos y 123 pruebas pasaron.
- TypeScript y build de producción: pasaron.
- ESLint: sin errores; permanecen cinco advertencias preexistentes de `alt` en imágenes de PDF.

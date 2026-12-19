# 015 · NIT de la empresa en cotizaciones y cuentas de cobro

**Estado:** Implementada y validada.

## Qué hace

Muestra el NIT de la empresa emisora, `1015447307-0`, en el encabezado de los PDF de cotización y cuenta de cobro, junto a la identidad de la empresa.

El NIT aparecerá debajo de “EL TALLER DEL SOLDADOR” y antes del eslogan. Se mantiene el logo existente y los demás datos empresariales del encabezado.

## Decisiones confirmadas

- El NIT indicado corresponde a la empresa emisora, no al cliente.
- El NIT del cliente permanece en la sección “Datos del cliente” y conserva su comportamiento actual (CC o NIT).
- Se reutilizan el encabezado compartido y el logo actual (`public/logo.png`).
- No se agregan campos a formularios, modelos, API ni base de datos; es un dato fijo de la empresa en sus documentos.
- La vista previa aprobada es una maqueta de ubicación, no una captura exacta del PDF final; usó un emblema genérico. La implementación debe mostrar el logo real existente.

## Criterios de aceptación

- [x] El PDF de cotización muestra `NIT 1015447307-0` debajo del nombre de la empresa.
- [x] El PDF de cuenta de cobro muestra el mismo NIT en la misma ubicación.
- [x] Ambos PDF conservan el logo real, el eslogan y los datos de contacto existentes.
- [x] El NIT empresarial se distingue del NIT del cliente; no reemplaza ni altera los datos de cliente.
- [x] Los documentos siguen generándose correctamente y la información visible se mantiene en español.

## Fuera de alcance

- Cambiar la captura o validación del NIT del cliente.
- Agregar datos empresariales editables en formularios o en la base de datos.
- Cambiar el logo, el diseño general del encabezado o la identidad de marca.
- Cambiar el contenido de documentos históricos ya exportados.

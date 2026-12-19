# 015 · NIT de la empresa en cotizaciones y cuentas de cobro — Plan

## Enfoque técnico

1. Añadir el NIT empresarial confirmado (`1015447307-0`) a la constante `EMPRESA` de `components/pdf/PdfBrand.tsx`.
2. Renderizarlo debajo del nombre empresarial en `PdfHeader`, antes del eslogan, manteniendo el estilo metalizado actual y el logo `/logo.png`.
3. Como `CotizacionPdf` y `CuentaCobroPdf` reutilizan `PdfHeader`, la misma línea aparecerá en ambos documentos sin cambios en datos del cliente, formularios, API ni persistencia.
4. Añadir pruebas focalizadas que generen ambos árboles PDF y comprueben el NIT empresarial, preservando la prueba existente de que se muestra por separado la identificación del cliente.
5. Actualizar la documentación funcional, registrar errores encontrados durante la implementación y validación, y cerrar la feature en el roadmap solo tras ejecutar las pruebas pertinentes.

## Riesgos y mitigaciones

- **Confundir el NIT de la empresa con el del cliente:** ubicarlo en el bloque del emisor y comprobar en pruebas que el documento del cliente continúa en “Datos del cliente”.
- **Afectar el encabezado compartido o desplazar elementos:** limitar el cambio a una línea de texto y validar visualmente cotización y cuenta de cobro.
- **Perder el logo actual:** conservar el `Image` existente que referencia `/logo.png` y verificar su presencia en la salida.

## Fuera de alcance

- Formularios, modelos, endpoints, migraciones y datos persistidos.
- Cambios en el NIT del cliente o validación de su formato.
- Rediseño general del PDF, logo o demás datos empresariales.

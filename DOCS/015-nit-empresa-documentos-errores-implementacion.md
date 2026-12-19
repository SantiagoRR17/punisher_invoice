# Errores de implementación — Feature 015

## 1. El primer test no recorría los componentes PDF anidados

- **Causa:** el test invocaba directamente la función de cotización/cuenta de cobro; React dejaba `PdfHeader` como un elemento hijo sin ejecutar. La búsqueda de imagen también encontró las props tipadas como `unknown`.
- **Solución:** se cambió la prueba focalizada a renderizar el árbol del documento con React Testing Library y se completó el mock de primitivas SVG requeridas (`Svg`, `Path` y `Circle`).
- **Verificación:** las dos pruebas de PDF pasaron; comprueban el NIT de empresa, la identificación del cliente y `/logo.png`.

## 2. Fallo intermitente al ejecutar la suite completa

- **Síntoma:** una ejecución de la suite completa falló en dos pruebas de `CuentaCobroForm` (timeout esperando el mensaje de éxito y conteo inesperado del clic de descarga).
- **Causa:** no determinada; no se reprodujo al ejecutar el archivo de pruebas afectado de forma aislada.
- **Solución/verificación:** se repitió la suite completa en serie y las 123 pruebas pasaron.

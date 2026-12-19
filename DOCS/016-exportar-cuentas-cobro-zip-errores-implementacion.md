# Errores de implementación — Feature 016

## 1. La prueba de colisiones discrepaba sobre dónde colocar el sufijo

- **Causa:** la primera versión agregaba el sufijo al consecutivo, mientras que la prueba esperaba que el identificador permaneciera intacto.
- **Solución:** mantener el consecutivo completo y añadir el sufijo incremental al nombre saneado del cliente.
- **Verificación:** la prueba confirma nombres distintos, consecutivo y fecha intactos y longitud dentro del límite.

## 2. TypeScript no estrechaba el tipo de la descarga a `Blob`

- **Causa:** `URL.createObjectURL` recibe `Blob | MediaSource`, mientras que JSZip no acepta `MediaSource`.
- **Solución:** comprobar en la prueba que el objeto descargado sea `Blob` y aplicar una guarda explícita antes de abrirlo con JSZip.
- **Verificación:** TypeScript y la prueba de lectura del ZIP pasaron.

## 3. jsdom intentó navegar al enlace de descarga

- **Causa:** una prueba de interacción permitía que el clic del enlace de descarga ejecutara la navegación no implementada por jsdom.
- **Solución:** espiar `HTMLAnchorElement.click` en la prueba y verificar el ZIP recibido mediante el objeto URL.
- **Verificación:** las pruebas del historial pasaron sin errores de navegación.

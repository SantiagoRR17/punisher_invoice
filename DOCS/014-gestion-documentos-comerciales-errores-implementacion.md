# Errores de implementación — Feature 014

## 1. El filtro de cotizaciones activas no aceptaba `null` en TypeScript

- **Causa:** el filtro contempla documentos con `deletedAt` ausente o nulo, pero el modelo inicialmente solo permitía una fecha opcional.
- **Solución:** se tipó `deletedAt` como `Date | null` opcional, manteniendo compatibilidad con documentos existentes.
- **Verificación:** `pnpm exec tsc --noEmit` pasó.

## 2. Pruebas de generación PDF demoradas en ejecución paralela

- **Síntoma:** dos pruebas de formularios no encontraron el mensaje de éxito antes del timeout y mostraban el botón todavía en estado de generación.
- **Causa identificada:** la ejecución paralela de varios workers con generación PDF dinámica produjo una demora que no se reprodujo al aislar las pruebas.
- **Solución:** se repitieron las pruebas afectadas y la batería focalizada en serie; ambas pruebas pasaron sin cambiar el comportamiento de producción.

## 3. Mock del renderer incompleto en la prueba de notas PDF

- **Causa:** `PdfBrand` registra el callback de partición de palabras mediante `Font.registerHyphenationCallback`, que el mock inicial no exponía.
- **Solución:** se añadió `Font.registerHyphenationCallback` al mock del renderer.
- **Verificación:** las pruebas de notas para ambos PDF pasaron.

## 4. Advertencia de navegación de jsdom en la prueba de edición

- **Causa:** el clic del enlace de descarga dispara navegación no implementada por jsdom.
- **Solución:** se espió el método `HTMLAnchorElement.click` en la prueba, igual que en los casos existentes de descarga.
- **Verificación:** la prueba de edición pasó sin la advertencia.

## 5. ESLint detectó una variable de prueba sin uso

- **Causa:** el test de edición espiaba el clic de descarga, pero no comprobaba la llamada.
- **Solución:** se agregó una aserción para verificar que el PDF se descargue al completar la edición.

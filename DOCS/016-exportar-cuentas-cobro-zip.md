# Exportación de cuentas de cobro por periodo

Documentación funcional de la feature 016. Ver también
[`specs/features/016-exportar-cuentas-cobro-zip/`](../specs/features/016-exportar-cuentas-cobro-zip/).

## Comportamiento

En el historial de cuentas de cobro se puede descargar un ZIP con:

- Hasta la fecha actual de Colombia.
- Para un mes/año.
- Para un rango personalizado inclusivo (por ejemplo, una o dos semanas, uno o varios meses).

Antes de generar, una ventana preguntará si se exportan solo las cuentas que coinciden con la búsqueda y el estado actuales o todas las cuentas del periodo. Mostrará el conteo de cada opción.

Los límites se evalúan contra la fecha de emisión (`fecha`) en la zona horaria `America/Bogota`. Los documentos sin una fecha válida se excluyen y se indican en la ventana. Si el periodo no tiene cuentas exportables, no se genera un ZIP vacío.

La generación de los PDF es secuencial. La interfaz muestra el avance y comunica fallos de PDF o de empaquetado sin descargar un archivo parcial. La exportación reutiliza el componente PDF actual y no modifica las cuentas ni sus filtros.

## Nombres y seguridad de archivos

Cada entrada es un PDF en la raíz del ZIP y se nombra con consecutivo, nombre normalizado del cliente y fecha de emisión; por ejemplo, `CC-2026-0012_Acme-SAS_2026-12-19.pdf`. Los nombres se normalizan a ASCII, no contienen separadores de ruta ni caracteres inválidos para Windows y tienen un máximo de 180 caracteres incluida la extensión. Si el nombre del cliente es largo, se acorta esa parte; el consecutivo y la fecha se conservan. Si hay una colisión, se añade un sufijo al nombre del cliente.

El ZIP usa JSZip 3.10.2 y se descarga con un nombre que identifica el periodo. La exportación es manual y no reemplaza una política de backup automático.

## Validación

- 23 archivos de pruebas unitarias; 145 pruebas pasaron.
- 16 pruebas focalizadas de periodos, filtros, saneamiento y ZIP; 12 pruebas de interacción del historial.
- El test de integración crea un ZIP real, lo vuelve a abrir y verifica los nombres y contenido de sus entradas.
- TypeScript, build de producción y las 7 pruebas E2E existentes pasaron.
- ESLint terminó sin errores; reportó cinco advertencias existentes de `alt` en imágenes de PDF.

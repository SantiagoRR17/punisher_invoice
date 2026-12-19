# 016 · Exportar cuentas de cobro por periodo — Tareas

_Checklist de implementación y validación._

## Especificación y preparación

- [x] Confirmar periodos hasta hoy/mes/rango, fechas inclusivas y decisión en ventana sobre filtros actuales o todas las cuentas.
- [x] Definir consecutivo, fecha, saneamiento, longitud máxima y tratamiento de colisiones para nombres PDF.

## Implementación

- [x] Crear utilidades de periodo, fecha Colombia, validación y selección de cuentas.
- [x] Crear saneamiento de nombres con máximo de 180 caracteres, extensión única y nombres duplicados seguros.
- [x] Añadir selector de periodos (hasta hoy, mes/año, personalizado) al historial.
- [x] Añadir ventana con opción de respetar filtros actuales o exportar todas las cuentas del periodo.
- [x] Generar PDF en secuencia, crear el ZIP, informar progreso y comunicar errores sin descargas incompletas.
- [x] Añadir JSZip como dependencia y documentar su uso.

## Pruebas y validación

- [x] Probar “hasta hoy”, un día, semana, dos semanas, un mes y dos meses.
- [x] Probar cruces de mes/año, año bisiesto y límites inclusivos/exclusivos.
- [x] Probar mes/año y rangos vacíos, inválidos, invertidos, futuros y sin resultados.
- [x] Probar ambas opciones de ventana junto con búsqueda y estado; verificar conteos y archivos incluidos.
- [x] Probar caracteres Windows, separadores, acentos, nombre vacío, nombres largos, duplicados y límite de longitud.
- [x] Leer el ZIP generado en una prueba y confirmar nombres, cantidad y contenido de PDF; validar la extensión.
- [x] Ejecutar pruebas, TypeScript, lint, build y la suite E2E existente.
- [x] Verificar en pruebas de componentes la interacción del flujo; los controles nativos son accesibles por teclado y hay estilos responsive.
- [x] Actualizar `DOCS/`, registrar errores encontrados y mover la feature a Hecho tras validarla.

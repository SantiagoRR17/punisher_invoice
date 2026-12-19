# 016 · Exportar cuentas de cobro por periodo — Plan

**Estado:** Ejecutado y validado.

## Enfoque técnico

1. Añadir utilidades puras en `lib/cuentaCobroExport.ts` para:
   - Construir periodos “hasta hoy”, por mes/año y personalizado.
   - Validar fechas reales y rangos inclusivos en `America/Bogota`.
   - Filtrar por fecha, normalizar nombres de archivo, truncar el nombre del cliente al límite definido y resolver colisiones sin sobrescribir entradas.
2. Incorporar en `HistorialList` controles accesibles para el tipo de periodo y el botón de exportación. Al activarlo, mostrar una ventana con las opciones de respetar filtros o incluir todas las cuentas del periodo y el conteo correspondiente.
3. Generar los PDF secuencialmente con `CuentaCobroPdf`, `fetchFirmaDataUrl` y `fetchQrDataUrl`, reutilizando la cuenta completa del historial. Empaquetar los blobs con JSZip, generar un nombre de ZIP que identifique el periodo y mostrar progreso/errores explícitos.
4. Agregar JSZip como dependencia de producción. No se modificarán la API, MongoDB ni datos guardados.
5. Añadir pruebas unitarias de rangos, filtros, saneamiento, longitud, colisiones y contenido del ZIP, además de pruebas del flujo de historial; ejecutar la suite E2E existente.
6. Documentar el comportamiento y errores de implementación, ejecutar validaciones, comprobar el ZIP en una prueba de integración y cerrar el roadmap tras superar los criterios.

## Casos límite y mitigación

- **Diferencia entre UTC y fecha colombiana:** derivar claves `YYYY-MM-DD` en `America/Bogota` para la fecha de emisión y “hoy”; comparar límites inclusivos.
- **Rango inválido o sin coincidencias:** validarlo antes de renderizar PDF y mostrar un mensaje; no generar un archivo vacío.
- **Nombre peligroso o excesivo:** conservar consecutivo/fecha, sanear el nombre del cliente y limitar el archivo completo a 180 caracteres.
- **Nombres duplicados:** asignar sufijos incrementales dentro del ZIP; verificar que no se sobreescriban entradas.
- **Exportaciones grandes:** generar los PDF de uno en uno, actualizar progreso y mantener desactivadas las acciones mientras se construye el archivo.
- **Error parcial durante generación:** cancelar la entrega del ZIP y mostrar el error; nunca presentar el proceso como exitoso.
- **Filtros olvidados:** pedir una decisión explícita en la ventana antes de empezar y mostrar el conteo por opción.

## Fuera de alcance

- Exportación de cotizaciones y backups recurrentes.
- Cambios de persistencia, permisos o formato de los PDF.

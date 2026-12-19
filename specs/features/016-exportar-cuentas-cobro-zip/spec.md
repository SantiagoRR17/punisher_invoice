# 016 · Exportar cuentas de cobro por periodo

**Estado:** Implementada y validada.

## Qué hace

Agrega al historial de cuentas de cobro una acción para descargar un ZIP con los PDF de las cuentas de un periodo elegido. El periodo se basa en la fecha de emisión de cada cuenta, con límites inclusivos y calendario `America/Bogota`.

El usuario puede elegir:

- Todas las cuentas hasta hoy.
- Un mes y año específicos.
- Un rango de fechas personalizado, incluyendo semanas, varios meses y rangos que cruzan de año.

Al solicitar la exportación, una ventana pregunta si se deben conservar los filtros actuales del historial (búsqueda y estado) o incluir todas las cuentas del periodo.

## Decisiones confirmadas

- El identificador del archivo PDF es el consecutivo de cuenta (`CC-AAAA-NNNN`).
- Cada PDF se nombra con consecutivo, nombre saneado del cliente y fecha de emisión, por ejemplo `CC-2026-0012_Acme-SAS_2026-12-19.pdf`.
- Los PDF quedan en la raíz del ZIP, sin crear carpetas.
- Los nombres se normalizan a caracteres ASCII seguros, no pueden contener separadores de ruta ni caracteres inválidos para Windows y tienen un máximo de 180 caracteres, incluida la extensión `.pdf`.
- El nombre del cliente se acorta cuando haga falta para respetar el máximo; el consecutivo y la fecha se conservan.
- Si dos cuentas producen el mismo nombre de archivo, se añade un sufijo incremental para no sobrescribir ninguna.
- Si no hay cuentas que coincidan, se informa al usuario y no se descarga un ZIP vacío.
- La exportación es manual; no programa backups ni modifica los documentos almacenados.

## Criterios de aceptación

- [x] Se puede exportar todo hasta la fecha actual de Colombia, un mes/año, o un rango personalizado inclusivo.
- [x] Se pueden exportar periodos de un día, una semana, dos semanas, un mes, dos meses y periodos que cruzan meses o años.
- [x] El rango respeta inicio y fin, excluye cuentas inmediatamente fuera del rango y maneja correctamente años bisiestos.
- [x] Fechas vacías, inválidas o un rango con inicio posterior al fin muestran un error en español y no generan un ZIP.
- [x] Antes de generar el archivo, la ventana permite elegir entre respetar filtros actuales o exportar todas las cuentas del periodo e informa cuántas incluirá cada opción.
- [x] Todos los PDF incluidos corresponden a cuentas de cobro del periodo y se generan con el renderer actual.
- [x] Los nombres de PDF incluyen consecutivo, cliente y fecha; son únicos, seguros para Windows y no exceden 180 caracteres contando `.pdf`.
- [x] La extensión `.pdf` aparece una sola vez y cada entrada se conserva dentro del ZIP.
- [x] Durante la generación se informa el progreso; errores al crear el PDF o ZIP se comunican y no se presenta una descarga exitosa.
- [x] Los controles usan elementos nativos y estados accesibles; los estilos son responsive y la exportación no modifica las cuentas.

## Fuera de alcance

- Exportar cotizaciones.
- Crear backups automáticos o ejecutar una tarea programada.
- Cambiar la búsqueda/filtro normal del historial, los PDF existentes o el almacenamiento de cuentas.
- Editar o eliminar cuentas desde el ZIP.

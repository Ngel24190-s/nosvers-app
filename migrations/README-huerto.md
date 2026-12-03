# Plano Huerto compartido
Dos cuentas, un plano por granja. El código de cada plancha (p. ej. 1.1 o 6.12) no cambia con el cultivo. Se actualiza al abrir, al recuperar foco y cada cinco segundos con el plano abierto. Los conflictos conservan la edición sin sobrescribir la actualización de la otra persona.

Las fichas antiguas siguen guardadas en cada navegador. La sección **Anciennes planches de cet appareil** permite copiar cada ficha con su código correcto; no importarlas automáticamente ni importar duplicados desde ambos móviles.

Antes de publicar: confirmar que las dos cuentas autorizadas acceden a la misma instancia; respaldar la BD y los archivos servidos; aplicar `2026-12-03-huerto-plano.sql` y desplegar juntos HTML y API en un entorno de prueba. Verificar con dos cuentas de prueba y una plancha ficticia. Después repetir en producción. Si hay que volver atrás, restaurar la pareja anterior y conservar la tabla del plano. No borrar el almacenamiento de los móviles.

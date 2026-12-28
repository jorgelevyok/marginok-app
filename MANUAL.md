# Manual de usuario de MargenOK

## Qué es MargenOK

MargenOK es una aplicación para comercios que necesitan cuidar el margen de ganancia de sus productos.

Sirve para registrar costos y precios de venta, ver si cada producto llega al margen deseado y estimar qué pasa si aumenta el costo. Así se puede decidir un precio nuevo antes de perder rentabilidad.

Está pensada para comercios chicos que hoy hacen estas cuentas a mano o en una planilla.

![Pantalla Resumen de MargenOK](docs/screenshots/01-dashboard.png)

## Cómo ingresar

MargenOK no pide usuario ni contraseña. Cuando la aplicación está iniciada, se abre en el navegador con esta dirección:

[http://localhost:5173](http://localhost:5173)

Si todavía no está iniciada, pedile a quien prepara el sistema que siga las instrucciones de [README.md](README.md). Después volvé a abrir esa dirección.

Al entrar vas a ver el **Resumen**. El catálogo inicial de ejemplo tiene 19 productos.

## Conocer la aplicación

En el menú de la izquierda hay tres pantallas:

- **Resumen.** Muestra el estado general de los productos: cuántos hay, el margen promedio, cuántos están por debajo del margen deseado y la ganancia bruta promedio.
- **Productos.** Es el catálogo. Ahí se busca, se crea, se edita y se elimina un producto.
- **Simulador.** Permite elegir un producto y estimar el efecto de un aumento de costo.

En el celular, el menú se abre con el botón de las tres líneas. El botón de ayuda, arriba a la derecha, explica estas mismas pantallas.

Los importes que ves son valores de cada producto. No son las ventas ni la ganancia total del comercio.

## Consultar el resumen

En **Resumen** aparecen cuatro indicadores:

- **Total de productos.** Cuántos productos hay cargados.
- **Margen promedio.** El promedio de los márgenes actuales.
- **Por debajo del margen deseado.** Cuántos productos no llegan al margen que se definió para ellos.
- **Ganancia bruta promedio por producto.** El promedio de la diferencia entre precio de venta y costo, producto por producto.

Más abajo hay dos gráficos:

- **Cumplimiento del margen deseado.** Agrupa los productos en Cumple el objetivo, Por debajo del objetivo, Margen negativo y Margen indefinido.
- **Margen promedio por categoría.** Muestra el margen promedio de cada categoría, en una escala de 0 % a 100 %.

La tabla **Productos que requieren revisión** lista los productos que no cumplen el objetivo.

![Resumen con indicadores, gráficos y productos a revisar](docs/screenshots/01-dashboard.png)

Si todavía no hay productos, el resumen lo indica y ofrece ir a Productos.

## Crear un producto

1. Entrá a **Productos**.
2. Pulsá **Nuevo producto**.
3. Completá **Nombre del producto** y **SKU**. El SKU es el código interno con el que identificás el producto, por ejemplo `ALM-MER-CAM-454`.
4. Elegí la **Categoría**.
5. Ingresá el **Costo unitario** y el **Precio de venta**.
6. Definí el **Margen deseado**. Tiene que ser mayor o igual a 0 y menor a 100.
7. Revisá la **Vista previa financiera**: ganancia bruta, margen actual y precio sugerido. Si querés usar ese precio, pulsá **Utilizar precio sugerido**.
8. Pulsá **Crear producto**.
9. El producto aparece en el listado y se muestra el aviso **Producto creado correctamente.**

Ejemplo de carga:

- Nombre: Mermelada La Campagnola 454 g
- SKU: ALM-MER-CAM-454
- Categoría: Almacén
- Costo unitario: 1450.00
- Precio de venta: 2100.00
- Margen deseado: 30.00

![Formulario para crear un producto, con vista previa financiera](docs/screenshots/03-create-product.png)

![Producto creado y visible en el listado](docs/screenshots/04-product-created.png)

Si un dato no es válido, el formulario lo indica debajo del campo y no guarda el producto.

## Buscar y filtrar productos

En **Productos** podés:

- Buscar por nombre o SKU en el campo **Buscar**.
- Filtrar por **Categoría**.
- Filtrar por **Estado del margen**: cumple el objetivo, por debajo del objetivo, margen negativo o margen indefinido.
- Ordenar por nombre, SKU, costo, precio de venta, margen deseado o fecha de alta.
- Elegir orden ascendente o descendente.
- Cambiar de página y la cantidad de productos por página.
- Pulsar **Limpiar filtros** para volver al listado completo.

La búsqueda y los filtros quedan en la dirección de la página. Podés copiar ese enlace y compartirlo: al abrirlo se ve el mismo listado.

![Listado filtrado por la búsqueda yerba y la categoría Almacén](docs/screenshots/05-product-filters.png)

Si no hay coincidencias, la pantalla muestra **No hay resultados para esa búsqueda** o **No hay productos con esos filtros**.

![Búsqueda sin resultados](docs/screenshots/14-empty-results.png)

## Editar un producto

1. En **Productos**, buscá el producto.
2. Pulsá el lápiz de la fila, **Editar**.
3. Cambiá los datos que necesites.
4. Revisá la vista previa financiera.
5. Pulsá **Guardar cambios**.
6. El listado muestra los valores nuevos y aparece **Producto actualizado correctamente.**

Mientras se guarda, el producto puede mostrar **Guardado pendiente**. El aviso de éxito aparece cuando el cambio quedó confirmado.

![Formulario para editar un producto](docs/screenshots/06-edit-product.png)

## Simular un aumento de costos

Esta pantalla estima un aumento. No consulta índices oficiales de inflación y no cambia el producto hasta que confirmás.

1. Entrá a **Simulador**.
2. Buscá el producto por nombre o SKU y seleccionalo.
3. Revisá **Situación actual**: costo, precio de venta, margen deseado, ganancia bruta y margen actual.
4. Ingresá el **Porcentaje estimado de aumento del costo**, o usá un atajo como **15%**.
5. Si hace falta, ajustá el **Margen de ganancia deseado**.
6. Pulsá **Confirmar simulación**.
7. Revisá los resultados y la comparación financiera.
8. El **Precio de venta sugerido** es el precio que permitiría recuperar el margen deseado con el costo nuevo.

Ejemplo con un producto de demostración, Yerba mate Playadito 1 kg:

- Costo actual: $ 2.850,00
- Precio de venta: $ 3.990,00
- Margen deseado: 28,00 %
- Aumento estimado del costo: 15 %
- Nuevo costo: $ 3.277,50
- Precio sugerido: $ 4.552,09
- Si se mantiene el precio actual, el margen baja a 17,86 %

![Simulador con la yerba seleccionada, antes de ingresar el aumento](docs/screenshots/07-simulator-configuration.png)

![Resultados de simular un aumento del 15 % en la yerba](docs/screenshots/08-simulator-results.png)

Si mantenés el precio actual y el margen queda por debajo del objetivo, aparece una advertencia.

**Restablecer parámetros** vuelve el porcentaje y el margen a los valores de partida.

## Aplicar los valores simulados

1. Después de confirmar la simulación, pulsá **Aplicar nuevos valores**.
2. Revisá el costo y el precio que se van a guardar.
3. Elegí una opción:
   - **Actualizar solamente el costo**
   - **Actualizar el costo y el precio sugerido**
4. Si cambiaste el margen deseado, podés marcar **Guardar también el margen deseado**.
5. Pulsá **Aplicar nuevos valores**. Para no guardar, pulsá **Cancelar**.
6. En **Productos**, buscá el mismo SKU y comprobá el costo y el precio.

![Confirmación para aplicar el costo y el precio sugerido](docs/screenshots/09-apply-simulation.png)

![Yerba actualizada en el listado después de aplicar la simulación](docs/screenshots/10-product-updated.png)

Hasta que no confirmás esta ventana, el producto no cambia.

## Eliminar un producto

1. En **Productos**, buscá el producto.
2. Pulsá el tacho de la fila, **Eliminar**.
3. Leé el aviso: se eliminará el producto y esa acción no se puede deshacer.
4. Para no borrar, pulsá **Cancelar** o Escape.
5. Para borrar, pulsá **Eliminar producto**.

No hay papelera ni forma de recuperar el producto desde la aplicación.

![Confirmación antes de eliminar un producto](docs/screenshots/11-delete-confirmation.png)

## Errores comunes y qué hacer

| Situación | Qué significa | Qué podés hacer |
| --- | --- | --- |
| No aparecen productos | El catálogo está vacío, o todavía se están cargando los datos. | Esperá a que termine la carga. Si el catálogo está vacío, creá el primer producto. |
| No se encuentra un producto buscado | Ningún nombre o SKU coincide con lo que escribiste. | Probá con otro texto o pulsá **Limpiar filtros**. |
| Un campo tiene un valor incorrecto | El formulario encontró un dato inválido, por ejemplo un costo negativo. | Corregí el campo marcado y volvé a guardar. |
| El SKU ya existe | Ya hay otro producto con ese código. | Usá un SKU distinto. |
| No se pudieron cargar los datos | La pantalla no pudo obtener la información. | Pulsá **Reintentar**. Si sigue igual, pedí que revisen que la aplicación esté iniciada. |
| No se pudieron guardar los cambios | El cambio no se pudo confirmar. El listado recupera los valores anteriores. El formulario de edición sigue abierto con los datos que ingresaste, para que puedas corregirlos y reintentar. | Revisá el aviso, corregí los datos si hace falta y pulsá **Guardar cambios**. Si cerrás el formulario, Escape o **Cancelar** piden confirmar porque esos datos todavía no se guardaron. |
| El margen está por debajo del objetivo | El precio actual no alcanza el margen deseado. | Revisá el producto en el listado o usá el simulador para ver un precio sugerido. |
| La simulación todavía no tiene un producto seleccionado | El simulador necesita un producto para calcular. | Buscá y seleccioná un producto. |

![Costo negativo marcado en el formulario](docs/screenshots/12-validation-error.png)

![Aviso de que no se pudieron guardar los cambios y se restauraron los valores anteriores](docs/screenshots/13-update-error.png)

Esa captura muestra un fallo de guardado. En el uso normal no aparece **Modo demo**. Esa herramienta solo se ve si quien prepara el sistema activó las demostraciones técnicas del README.

## Uso mediante teclado

Podés usar MargenOK sin mouse:

- **Tab** pasa al siguiente control. El control activo se ve con un recuadro de foco.
- **Shift + Tab** vuelve al control anterior.
- Al entrar, el primer Tab muestra **Saltar al contenido**. Enter lleva al contenido principal.
- **Enter** o la barra espaciadora activan botones y enlaces.
- **Escape** cierra ventanas de crear, editar, eliminar, aplicar valores y ayuda, si no hay un guardado en curso. Si el formulario de crear o editar tiene cambios sin guardar, Escape abre **Cambios sin guardar**. Para salir, pulsá **Descartar cambios**. Para seguir editando, pulsá **Cancelar**.

Los campos del formulario tienen nombre visible: Nombre del producto, SKU, Categoría, Costo unitario, Precio de venta y Margen deseado. Si un dato es inválido, el foco va al primer campo con error.

# MargenOK

MVP para administrar costos, precios de venta y márgenes de un comercio. El monorepo incluye frontend React, API NestJS y el paquete compartido `@marginok/shared`.

## Actualizaciones optimistas y rollback

La edición de un producto (`PATCH /products/:uuid`) actualiza la interfaz antes de recibir la respuesta del servidor. Si el servidor confirma, los valores quedan reconciliados con la respuesta. Si falla, se restauran los valores anteriores y se avisa al usuario.

### Cómo funciona la actualización optimista

1. El formulario o el simulador validan el parche con `updateProductSchema` de `@marginok/shared`.
2. TanStack Query ejecuta `onMutate`: cancela consultas de productos y dashboard, guarda un snapshot y escribe el producto optimista en el caché.
3. Los indicadores derivados se recalculan con `calculateProductMetrics`. No hay fórmulas duplicadas.
4. La tabla, el detalle y el simulador muestran los nuevos valores de inmediato, con el estado **Guardado pendiente**.
5. La notificación de éxito aparece solo después de la confirmación del servidor.

El simulador reutiliza la misma mutación `useUpdateProduct`. La simulación por sí sola no modifica datos: la actualización optimista empieza únicamente cuando el usuario confirma **Aplicar nuevos valores**.

### Cómo se conserva el snapshot

Antes de enviar el PATCH se guarda, por producto:

- el producto en cada listado paginado o filtrado donde ya aparece;
- el detalle del producto;
- la lista completa usada por el simulador, si está en caché;
- el resumen del dashboard, solo cuando se pudo reconstruir con el catálogo completo.

El dashboard no se calcula a partir de la página visible. Si el catálogo completo no está en caché, los indicadores globales quedan pendientes hasta el refetch confirmado.

### Cómo se restaura el estado anterior

Si la solicitud falla (400, 404, 409, 500 o error de conexión):

- se restaura únicamente ese producto en las entradas de caché modificadas;
- se recalculan o restauran los indicadores afectados;
- se muestra **Valores restaurados**;
- aparece el mensaje: `No se pudo actualizar el producto. Se restauraron los valores anteriores.` junto con el mensaje original del backend;
- el formulario se reabre con los valores que el usuario intentó guardar, para reintentar.

Las consultas se invalidan al finalizar para sincronizar con el servidor. El rollback de un producto no pisa actualizaciones exitosas de otros productos.

### Concurrencia

Mientras un producto tiene una actualización pendiente, no se acepta otra modificación del mismo UUID. Productos distintos pueden actualizarse en paralelo.

### Consistencia de listados

Si el producto ya está en una página o filtro, se reemplaza en el lugar. No se inserta en páginas o filtros a los que no pertenece. Si el cambio altera el orden, la pertenencia a un filtro o la paginación, la reconciliación final queda a cargo de la invalidación posterior.

### Cómo habilitar el modo de demostración

Backend (`backend/.env`):

```env
ENABLE_DEMO_FAILURES=true
```

Frontend (`frontend/.env`):

```env
VITE_ENABLE_DEMO_FAILURES=true
```

Reiniciá ambos procesos. En producción el mecanismo permanece desactivado aunque se envíe el header a mano.

Con el modo activo, CORS permite el header `X-Demo-Failure`.

### Cómo provocar manualmente el fallo

1. Abrí la aplicación en desarrollo.
2. En el encabezado, activá **Herramienta de demostración: Simular error en la próxima actualización**.
3. Editá un producto o aplicá valores del simulador.
4. El frontend envía `X-Demo-Failure: 1` solo en esa próxima actualización y desmarca la opción.
5. El backend espera unos 1500 ms, responde HTTP 500 y no escribe en PostgreSQL.

También se puede provocar con curl, con la API en desarrollo o testing y `ENABLE_DEMO_FAILURES=true`:

```bash
curl -X PATCH "http://localhost:3000/products/22222222-2222-4222-8222-222222222201" ^
  -H "Content-Type: application/json" ^
  -H "X-Demo-Failure: 1" ^
  -d "{\"sale_price\":\"4999.00\"}"
```

### Cómo verificar visualmente el rollback

1. Anotá el precio o el nombre actual del producto.
2. Activá la simulación de error y guardá un cambio visible, por ejemplo un nombre nuevo.
3. La tabla debe mostrar el nombre nuevo y **Guardado pendiente** antes de la respuesta.
4. Tras ~1,5 s debe volver el valor original, aparecer **Valores restaurados** y el aviso de error.
5. No debe aparecer la notificación de éxito.

### Cómo comprobar que PostgreSQL conserva los datos originales

Con la API de desarrollo y el mecanismo habilitado:

```bash
curl "http://localhost:3000/products/22222222-2222-4222-8222-222222222201"
```

Provocá el fallo y volvé a consultar el mismo UUID. Costo, precio, margen y `updated_at` deben coincidir con la lectura anterior.

### Cómo ejecutar las pruebas

Desde la raíz:

```bash
npm run test -w frontend
npm run test:unit -w backend
npm run test:integration -w backend
```

Las pruebas de frontend cubren la actualización inmediata, el recálculo financiero, la confirmación, el rollback y el simulador. Las de integración del backend cubren el fallo controlado, la persistencia intacta, el mecanismo deshabilitado y el bloqueo en producción.

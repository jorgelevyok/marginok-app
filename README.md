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

## Filtros y paginación en la URL

El listado de productos usa la URL como única fuente de verdad. Un enlace compartido, una recarga o los botones Atrás y Adelante reconstruyen el mismo estado.

### Parámetros admitidos

Se usan los nombres del contrato `GET /products` y de `productListQuerySchema`:

- `search`: nombre o SKU
- `category_uuid`
- `margin_status`: `meets`, `below`, `negative` o `undefined`
- `sort_by`: `name`, `sku`, `cost`, `sale_price`, `target_margin` o `created_at`
- `sort_order`: `asc` o `desc`
- `page`
- `limit`

Los valores predeterminados (`sort_by=name`, `sort_order=asc`, `page=1`, `limit=10`) se omiten de la URL.

Ejemplos:

```text
/products
/products?search=yerba
/products?category_uuid=11111111-1111-4111-8111-111111111102&margin_status=below
/products?sort_by=cost&sort_order=desc&page=2&limit=10
```

### Validación

Los parámetros se leen con `useSearchParams` y se normalizan con los esquemas Zod compartidos. Una página negativa, un UUID inválido o un orden desconocido se reemplazan por el valor predeterminado. Si un parámetro está duplicado, se usa el primero. La URL inválida se corrige con `replace` para no crear un ciclo ni una entrada extra en el historial. El frontend no envía parámetros inválidos al backend.

### Historial y debounce

Los cambios de filtros, orden y página hechos por el usuario usan `push`. Las normalizaciones automáticas y el ajuste de una página fuera de rango usan `replace`.

El buscador actualiza el texto visible al instante y espera 300 ms antes de escribir `search` en la URL. Cada búsqueda consolidada crea una entrada de historial. Al volver atrás, al limpiar filtros o al desmontar la vista se cancela el debounce pendiente, así un temporizador viejo no pisa el estado restaurado.

Al cambiar búsqueda, categoría, estado del margen, orden o límite, la página vuelve a 1 en la misma navegación. Si una eliminación deja la página actual fuera de rango, se navega a la última página válida.

## Descarte de respuestas antiguas

Cada combinación normalizada de filtros tiene su propia query key. TanStack Query cancela la consulta anterior con `AbortSignal` y solo la consulta vigente actualiza la tabla, el total y la paginación.

Aunque una respuesta antigua no pueda cancelarse, queda aislada en su query key y no reemplaza los resultados actuales. Un error de una búsqueda anterior tampoco se muestra si la consulta vigente ya terminó bien.

Mientras llega la consulta nueva se pueden conservar un momento los resultados anteriores, con el aviso **Actualizando resultados. Los valores visibles corresponden a la consulta anterior.**

### Demostración de respuestas en desorden

Backend:

```env
ENABLE_DEMO_SEARCH_DELAYS=true
```

Frontend:

```env
VITE_ENABLE_DEMO_SEARCH_DELAYS=true
```

Reiniciá ambos procesos. En producción el mecanismo permanece desactivado.

Con el modo activo, `GET /products` demora solo estas búsquedas:

- `yerba`: 2500 ms. Resultado: Yerba mate Playadito 1 kg.
- `aceite`: 1500 ms. Resultado: Aceite de girasol Cocinero 900 ml.
- `azucar` o `azúcar`: 300 ms. Resultado: Azúcar Ledesma 1 kg.

Para verificarlo a mano:

1. Abrí `/products`.
2. Buscá `yerba` y, antes de que termine, buscá `aceite`.
3. La tabla debe quedar con el aceite aunque la búsqueda de yerba termine después.
4. En Network, la solicitud `search=yerba` puede aparecer cancelada. Si el navegador no la cancela, igual no debe reemplazar el resultado de `aceite`.

La demostración no modifica PostgreSQL y no demora búsquedas fuera de esa lista.

### Prueba obligatoria

Desde la raíz:

```bash
npm run test -w frontend -- src/pages/stale-search-responses.spec.tsx
```

Esa prueba inicia la búsqueda A, deja su respuesta pendiente, inicia B, resuelve B, comprueba la tabla y los metadatos de B, resuelve A más tarde y verifica que A no pisa a B. El transporte simulado ignora `AbortSignal`. El archivo está en `frontend/src/pages/stale-search-responses.spec.tsx`.

Las pruebas de sincronización con la URL están en `frontend/src/pages/product-url-sync.spec.tsx`. Las de integración de las demoras están en `backend/test/demo-search-delay.e2e-spec.ts`.

## Accesibilidad y estados de interfaz

Esta sección describe la estrategia de accesibilidad y de estados de la interfaz. No es una certificación WCAG ni un sello de conformidad.

### Estrategia

La referencia técnica es WCAG 2.2 nivel AA. Se priorizan elementos HTML nativos, nombres accesibles, foco visible y mensajes en español. La identidad visual de MargenOK se mantiene. El documento usa `lang="es-AR"` y el título cambia según la pantalla.

### Navegación mediante teclado

- El enlace **Saltar al contenido** aparece al recibir foco y lleva a `#contenido`.
- Tab y Shift+Tab recorren los controles en el orden visual.
- Enter y Space activan botones. Escape cierra menús, modales y diálogos cuando la operación no está en curso.
- Los encabezados de la tabla se ordenan con botones. La paginación indica la página actual con `aria-current`.
- No se usan `tabindex` positivos.

### Gestión de foco

Los modales usan `dialog` nativo, atrapan el foco, cierran con Escape y restauran el foco al control que los abrió. En los diálogos de confirmación el foco inicial está en **Cancelar**. Durante un guardado o una eliminación en curso no se permite cerrar el diálogo. El menú móvil también atrapa el foco y lo devuelve al botón de menú.

El encabezado fijo reserva espacio con `scroll-padding` para no tapar el control enfocado.

### Estados de carga, error y vacío

La carga inicial usa skeletons con `aria-busy` y un nombre accesible. Una actualización en segundo plano no reemplaza toda la pantalla: la tabla o los indicadores siguen visibles y se indica que hay una consulta en curso.

Los errores de conexión, HTTP y validación se muestran en español. Los mensajes de Zod compartidos se conservan. Hay **Reintentar** en las lecturas. Las escrituras no se reintentan solas. Las solicitudes canceladas y las respuestas antiguas no se presentan como error.

Los estados vacíos distinguen:

- el comercio todavía no tiene productos;
- una búsqueda no encontró resultados;
- los filtros no encontraron resultados;
- no hay categorías;
- el simulador no tiene productos;
- no hay un producto seleccionado;
- el resumen no tiene información suficiente.

Una falla de red no se muestra como listado vacío. Las métricas indefinidas se muestran como **Indefinido** o **—**, no como cero.

### Notificaciones

Los éxitos usan `role="status"` y los errores `role="alert"`. El texto incluye **Éxito** o **Error**, además del color. El aviso de éxito aparece solo después de la confirmación del servidor. Cada notificación se puede cerrar y permanece el tiempo suficiente para leerla.

### Movimiento reducido

Si el sistema pide `prefers-reduced-motion`, las animaciones y transiciones no esenciales se reducen, incluidos skeletons y el spinner.

### Pruebas automatizadas

```bash
npm run test -w frontend -- src/pages/accessibility.spec.tsx
npm run test -w frontend -- src/pages/ui-states.spec.tsx
```

Las pruebas de accesibilidad usan axe-core con Vitest y React Testing Library. También verifican teclado, foco, Escape, etiquetas, validación, notificaciones, ordenamiento y paginación. axe-core no reemplaza una revisión manual.

En jsdom, la regla de contraste de axe puede quedar incompleta porque el entorno no calcula todos los estilos. El contraste de los tokens se revisó aparte: el texto cumple 4.5:1 y los bordes de controles se oscurecieron para acercarse a 3:1.

### Revisión manual

1. Recorrer Resumen, Productos y Simulador solo con teclado.
2. Abrir crear, editar, eliminar y aplicar simulación. Comprobar foco inicial, Escape y retorno del foco.
3. Probar estados vacíos, búsqueda sin resultados, filtros sin resultados y Reintentar tras un error de red.
4. Revisar 1440, 1024, 768, 390 y 320 px, y el zoom al 200 %.
5. Activar movimiento reducido en el sistema y confirmar que skeletons y spinner no distraen.

### Limitaciones conocidas

- No hay certificación de accesibilidad.
- axe-core en jsdom no sustituye una auditoría con lector de pantalla ni una medición de contraste en el navegador.
- La tabla de productos usa desplazamiento horizontal en pantallas angostas; ese desplazamiento es una excepción de contenido bidimensional.
- El Error Boundary cubre fallos de renderizado. No reemplaza el manejo de errores HTTP ni de mutaciones.

## Pruebas End-to-End con Playwright

La suite E2E verifica los flujos principales de MargenOK contra un frontend y un backend reales. Usa Chromium, TypeScript estricto y la base PostgreSQL `marginok_e2e`, separada de desarrollo (`marginok`) y de integración (`marginok_test`).

### Requisitos previos

- Node.js y npm.
- Docker Desktop en ejecución.
- Dependencias instaladas con `npm install`.
- `backend/.env` creado a partir de `backend/.env.example`.
- `frontend/.env` creado a partir de `frontend/.env.example`.
- Navegador Chromium de Playwright:

```bash
npx playwright install chromium
```

En Windows también funciona desde Git Bash. Los scripts no dependen de rutas absolutas de una computadora.

### Bases de datos

| Uso | Nombre | Puerto |
| --- | --- | --- |
| Desarrollo | `marginok` | 5434 |
| Integración | `marginok_test` | 5434 |
| E2E | `marginok_e2e` | 5434 |

Los scripts E2E rechazan `marginok`, `marginok_test`, `postgres` y cualquier nombre distinto de `marginok_e2e`. Tampoco se ejecutan con `NODE_ENV=production`.

Si el volumen de Docker ya existía, el script de preparación crea `marginok_e2e` cuando falta. En un volumen nuevo, `docker/postgres/init/01-create-test-db.sql` crea `marginok_test` y `marginok_e2e`.

La preparación ejecuta las migraciones reales y carga datos deterministas: el catálogo base más un producto para el simulador y un producto con pérdida. Cada prueba restablece esa base. No usa productos creados a mano durante el desarrollo.

### Servidores de la suite

`npm run test:e2e` levanta:

- API en `http://localhost:3001`, con `DATABASE_NAME=marginok_e2e`;
- frontend en `http://localhost:5174`, con `VITE_API_URL=http://localhost:3001`.

No reutiliza los servidores de desarrollo en 3000 y 5173. Así las pruebas no escriben en la base de desarrollo. Al terminar, Playwright cierra los procesos que inició.

Las demoras y el fallo controlado de demostración se habilitan solo en estos procesos E2E. En producción permanecen desactivados.

### Ejecución

Suite completa:

```bash
npm run test:e2e
```

Una prueba o un archivo:

```bash
npx playwright test e2e/specs/products-crud.spec.ts
npx playwright test e2e/specs/products-crud.spec.ts -g "crea un producto"
```

Modo visual, UI y debug:

```bash
npm run test:e2e:headed
npm run test:e2e:ui
npm run test:e2e:debug
```

Reporte HTML:

```bash
npm run test:e2e:report
```

El reporte queda en `playwright-report/`. Capturas, videos y traces de fallos quedan en `test-results/`. Esos artefactos no se versionan.

Las pruebas de integración del backend siguen en:

```bash
npm run test:integration
```

### Ubicación de los archivos

```
e2e/
  fixtures/
  helpers/
  specs/
    navigation.spec.ts
    products-crud.spec.ts
    shared-validation.spec.ts
    optimistic-update.spec.ts
    filters-url.spec.ts
    stale-responses.spec.ts
    simulator.spec.ts
    ui-states.spec.ts
    accessibility.spec.ts
    responsive.spec.ts
playwright.config.ts
```

La suite usa un solo worker porque las pruebas de escritura comparten `marginok_e2e`. Cada caso restablece los datos y no depende del anterior.

### Pruebas reales e interceptaciones

Los flujos de alta, edición, baja, validación compartida, persistencia del simulador y rollback usan la API y PostgreSQL reales.

Algunas pruebas de estados de interfaz interceptan HTTP para reproducir carga, error de conexión, HTTP 500 o reintento. La actualización optimista retiene el `PATCH` real y después lo deja continuar; no reemplaza la persistencia por una respuesta ficticia.

La prueba E2E de búsquedas usa las demoras controladas del backend. Si `AbortSignal` cancela la búsqueda anterior, se verifica la cancelación y que sigan visibles los resultados nuevos. La prueba de Vitest `frontend/src/pages/stale-search-responses.spec.tsx` sigue cubriendo el descarte aunque el transporte ignore la cancelación.

### Matriz de requisitos

| Requisito | Archivos |
| --- | --- |
| Navegación y rutas | `e2e/specs/navigation.spec.ts` |
| CRUD de productos e indicadores | `e2e/specs/products-crud.spec.ts` |
| Validación compartida frontend/backend | `e2e/specs/shared-validation.spec.ts` |
| Actualización optimista | `e2e/specs/optimistic-update.spec.ts` |
| Rollback con fallo controlado real | `e2e/specs/optimistic-update.spec.ts` |
| Filtros, paginación y URL | `e2e/specs/filters-url.spec.ts` |
| Descarte de respuestas antiguas | `e2e/specs/stale-responses.spec.ts`, `frontend/src/pages/stale-search-responses.spec.tsx` |
| Simulador de inflación | `e2e/specs/simulator.spec.ts` |
| Estados de carga, error y vacío | `e2e/specs/ui-states.spec.ts` |
| Teclado y auditorías axe | `e2e/specs/accessibility.spec.ts` |
| Viewports desktop, tablet y mobile | `e2e/specs/responsive.spec.ts` |
| Aislamiento de PostgreSQL | `backend/src/database/e2e-database.ts`, `backend/src/database/prepare-e2e-database.ts` |


# MargenOK

MargenOK es una aplicación web que ayuda a pequeños comercios argentinos a gestionar sus márgenes de ganancia y recalcular precios de venta ante aumentos de costos e inflación.

El comercio registra cada producto con su costo, precio de venta y margen deseado. MargenOK calcula el margen actual, la ganancia bruta unitaria y un precio sugerido, y permite simular un aumento de costos antes de decidir si se actualizan los valores.

![Resumen de MargenOK con indicadores del catálogo de demostración](docs/screenshots/01-dashboard.png)

## Problema que resuelve

En un comercio chico, los costos de adquisición cambian con frecuencia. Si el precio de venta no se actualiza a tiempo, el margen se achica o desaparece.

Además, es fácil confundir el margen de ganancia con el recargo sobre el costo. Un recargo del 30 % sobre el costo no equivale a un margen del 30 % sobre el precio de venta. Esa diferencia lleva a precios mal calculados cuando se trabaja a mano o en una planilla.

MargenOK centraliza el catálogo, muestra el margen real de cada producto y permite anticipar el impacto de un aumento de costos antes de cambiar los precios.

## Solución propuesta

El flujo principal es:

1. Registrar un producto con costo, precio de venta y margen deseado.
2. Consultar el margen actual, la ganancia bruta unitaria y el precio sugerido.
3. Simular un porcentaje estimado de aumento del costo.
4. Comparar el escenario actual con el simulado.
5. Aplicar el nuevo costo, y si se desea el precio sugerido, solo cuando el usuario lo confirma.

La simulación no consulta índices oficiales de inflación. El porcentaje lo ingresa el usuario. Los productos no se modifican hasta confirmar **Aplicar nuevos valores**.

Frente a una planilla, MargenOK evita fórmulas duplicadas, muestra qué productos quedaron por debajo del objetivo y deja el mismo cálculo en el formulario, el listado, el resumen y el simulador.

## Alcance del MVP

Este MVP incluye únicamente lo que está implementado:

- Resumen con total de productos, margen promedio, productos por debajo del margen deseado y ganancia bruta promedio por producto.
- Gráficos de cumplimiento del margen y margen promedio por categoría.
- Listado de productos que requieren revisión.
- Alta, edición y eliminación de productos.
- Clasificación por categorías.
- Búsqueda por nombre y SKU.
- Filtros por categoría y estado del margen.
- Ordenamiento y paginación.
- Cálculo de margen actual, ganancia bruta unitaria, markup y precio sugerido.
- Identificación de productos por debajo del margen deseado, con margen negativo o con margen indefinido.
- Simulación de un aumento estimado de costos.
- Comparación entre la situación actual, el aumento sin cambiar el precio y el aumento con precio sugerido.
- Aplicación del nuevo costo, o del costo y el precio sugerido, después de la confirmación.
- Persistencia en PostgreSQL.

Los indicadores corresponden a valores unitarios de cada producto. No representan ventas realizadas ni la ganancia total del comercio.

Los datos iniciales de desarrollo cargan 8 categorías y 19 productos de ejemplo.

## Funcionalidades dejadas para después

Quedaron fuera de este MVP, de forma deliberada:

- Autenticación y gestión de usuarios.
- Gestión de múltiples comercios.
- Integración automática con índices oficiales de inflación.
- Historial de costos y precios.
- Actualización masiva de productos.
- Importación y exportación de planillas.
- Gestión de inventario.
- Facturación.
- Reportes históricos de ventas.

Se priorizó un flujo principal pequeño, completo y verificable para cumplir los requisitos técnicos de la prueba. Esta lista no es un compromiso de implementación futura.

## Stack tecnológico

### Frontend

- React 19 y TypeScript.
- Vite.
- React Router, para las rutas y los filtros en la URL.
- TanStack Query, para el estado del servidor, la actualización optimista y la cancelación de consultas.
- React Hook Form y Zod, para el formulario.
- Axios, como cliente HTTP.

### Backend

- NestJS y TypeScript.
- TypeORM, con migraciones y `synchronize: false`.
- Swagger, generado a partir de los controladores.

### Base de datos

- PostgreSQL 16, levantado con Docker Compose.

### Paquete compartido

- `@marginok/shared`: esquemas Zod, tipos y funciones financieras con Decimal.js.

### Testing

- Vitest, React Testing Library y axe-core.
- Playwright con Chromium.

### Infraestructura

- npm workspaces.
- Docker Compose.
- Scripts de Node para preparar el entorno de desarrollo y las bases de prueba.

## Arquitectura del proyecto

```text
marginok-app/
  frontend/              React + Vite
  backend/               NestJS + TypeORM
  packages/shared/       Zod, tipos y cálculos
  e2e/                   Playwright
  docs/screenshots/      Capturas del manual
  scripts/               Preparación de desarrollo y E2E
  docker/                Inicialización de PostgreSQL
  docker-compose.yml
  README.md
  MANUAL.md
```

El frontend llama a la API HTTP. La API valida con los esquemas compartidos, calcula con las funciones compartidas y persiste en PostgreSQL. El paquete `@marginok/shared` es la única fuente de las reglas de validación y de las fórmulas de margen, ganancia, precio sugerido y simulación.

```mermaid
flowchart LR
  Frontend["Frontend React"] --> Shared["@marginok/shared"]
  Backend["API NestJS"] --> Shared
  Frontend -->|"HTTP"| Backend
  Backend --> Postgres["PostgreSQL"]
```

## Cómo levantar la aplicación

### Requisitos

- Git
- Node.js 24 o superior
- npm
- Docker Desktop, o Docker Engine con Compose

En esta máquina se verificó con Node.js 24.19.0, npm 11.17.0 y Docker Compose v2.39.4.

### Un solo comando

```bash
git clone https://github.com/jorgelevyok/marginok-app.git
cd marginok-app
npm run dev
```

`npm run dev` prepara el entorno y después levanta el paquete compartido, la API y el frontend:

1. Instala dependencias si todavía no existe `node_modules`.
2. Crea `.env`, `backend/.env` y `frontend/.env` a partir de los `.env.example` solo si esos archivos no existen.
3. Levanta PostgreSQL con Docker Compose y espera a que esté disponible.
4. Compila `@marginok/shared`.
5. Ejecuta las migraciones.
6. Carga los datos iniciales solo si faltan. No pisa productos ya editados.
7. Inicia los tres procesos. Si uno falla, se detienen los demás.

No hace falta crear los `.env` a mano en una copia limpia. Los archivos existentes no se sobrescriben.

### URLs

| Servicio | URL |
| --- | --- |
| Frontend | [http://localhost:5173](http://localhost:5173) |
| API | [http://localhost:3000](http://localhost:3000) |
| Salud de la API | [http://localhost:3000/health](http://localhost:3000/health) |
| Swagger | [http://localhost:3000/api/docs](http://localhost:3000/api/docs) |

PostgreSQL de desarrollo queda en el puerto `5434`, base `marginok`. Compose nombra el contenedor, la red y el volumen con el nombre del proyecto, que por defecto es el de la carpeta. El volumen de esta copia queda como `marginok-app_marginok_pgdata` si la carpeta se llama `marginok-app`.

### Segundo clon en la misma máquina

Un segundo clon no choca por el nombre del contenedor. Sí puede chocar si el primer clon sigue usando los puertos `5434`, `3000` o `5173`.

En el segundo clon, con el primero todavía en ejecución:

1. En `.env`, cambiá `POSTGRES_PORT` a un puerto libre, por ejemplo `5435`.
2. En `backend/.env`, igualá `DATABASE_PORT` a ese puerto. Si `3000` está ocupado, cambiá también `PORT` y `CORS_ORIGIN`.
3. En `frontend/.env`, apuntá `VITE_API_URL` a la API de ese clon.
4. Si `5173` está ocupado, levantá el frontend en otro puerto, por ejemplo `npm run dev -w frontend -- --port 5175`, después de iniciar la base y la API.

`npm run db:down` detiene el contenedor de esa carpeta y no borra el volumen. No uses `docker compose down -v` si querés conservar los datos.

### Detener y volver a iniciar

En la terminal de `npm run dev`, usá `Ctrl+C`. Eso detiene el frontend, la API y la compilación en observación del paquete compartido. PostgreSQL sigue en ejecución.

Para detener también la base:

```bash
npm run db:down
```

Para volver a iniciar:

```bash
npm run dev
```

### Problemas frecuentes

- **Docker no está en ejecución.** Abrí Docker Desktop y volvé a ejecutar `npm run dev`.
- **El puerto 5434, 3000 o 5173 está ocupado.** Cerrá el proceso que lo usa o detené una instancia anterior de MargenOK.
- **La API no conecta a PostgreSQL.** Confirmá que `DATABASE_PORT` en `backend/.env` coincida con `POSTGRES_PORT` del `.env` de la raíz. El valor de ejemplo es `5434`.
- **El frontend no encuentra la API.** Confirmá que `VITE_API_URL` en `frontend/.env` sea `http://localhost:3000`.
- **Faltan Chromium para E2E.** Ejecutá `npx playwright install chromium`.

Más detalle de la API: [backend/README.md](backend/README.md).

## Decisiones técnicas

### Monorepo con paquete compartido

El formulario y la API tienen que rechazar el mismo dato inválido con el mismo mensaje. Un monorepo con `@marginok/shared` permite importar el mismo esquema Zod y las mismas funciones financieras en ambos lados. El compromiso es que hay que compilar el paquete compartido antes de levantar cliente y servidor; `npm run dev` ya lo hace.

### React y NestJS con TypeScript estricto

El enunciado pide TypeScript estricto en cliente y servidor. React cubre la interfaz. NestJS organiza controladores, validación y acceso a datos. El modo `strict` está activo en los `tsconfig` del frontend, el backend, el paquete compartido y las pruebas E2E.

### PostgreSQL y TypeORM

Los productos y las categorías necesitan persistencia real, unicidad de SKU y migraciones reproducibles. TypeORM se usa con `synchronize: false` y `migrationsRun: true`. El esquema no se altera solo al arrancar.

### Validación en tiempo de ejecución

TypeScript no valida datos que llegan del navegador o de una solicitud HTTP. Zod valida en el formulario y otra vez en la API. El servidor no confía en el cliente.

### TanStack Query, actualización optimista y rollback

Al editar un producto, la tabla muestra el cambio antes de la respuesta del servidor. `onMutate` cancela consultas, guarda un snapshot y escribe el producto optimista. Si la API confirma, se reconcilia con la respuesta. Si falla, se restaura el snapshot, se avisa y el formulario de edición vuelve a abrirse con los valores que se intentaron guardar, para reintentar. El éxito se notifica solo después de la confirmación.

La simulación no usa esta mutación hasta que el usuario confirma **Aplicar nuevos valores**.

### Control de concurrencia

Mientras un producto tiene una actualización pendiente, no se acepta otra modificación del mismo UUID. Productos distintos pueden actualizarse en paralelo. El rollback de uno no pisa el éxito de otro.

### URL como fuente de verdad

Búsqueda, filtros, orden y página viven en la URL. Un enlace compartido, una recarga o el botón Atrás reconstruyen el mismo listado. El buscador espera 300 ms antes de escribir `search`, para no crear una entrada de historial por cada tecla.

### AbortSignal y descarte de respuestas antiguas

Cada combinación de filtros tiene su propia query key. TanStack Query cancela la consulta anterior con `AbortSignal`. Aunque una respuesta vieja no se pueda cancelar, queda aislada en su clave y no reemplaza los resultados vigentes.

### Precisión monetaria

Los importes se calculan con Decimal.js. El margen actual se redondea a dos decimales. El precio sugerido se redondea hacia arriba al centavo, para no quedar por debajo del margen deseado por un redondeo.

El margen se calcula sobre el precio de venta: `(precio - costo) / precio`. No es el markup sobre el costo.

### UUID públicos

La API expone UUID. Los identificadores internos de PostgreSQL no salen en las respuestas.

### Bases de testing aisladas

| Uso | Base | Puerto de API / frontend |
| --- | --- | --- |
| Desarrollo | `marginok` | 3000 / 5173 |
| Integración | `marginok_test` | — |
| E2E | `marginok_e2e` | 3001 / 5174 |

Los scripts de prueba se niegan a usar la base de desarrollo. Las pruebas E2E no reutilizan los servidores de `npm run dev`.

### Accesibilidad

Se usan controles nativos, etiquetas visibles, foco visible y diálogos que atrapan el foco. La referencia es WCAG 2.2 AA, sin certificación. El flujo principal se puede recorrer con teclado.

### Estrategia de pruebas

Las fórmulas y los esquemas se prueban en el paquete compartido. El frontend cubre formularios, URL, rollback, estados y respuestas en desorden. El backend cubre integración HTTP contra `marginok_test`. Playwright recorre el flujo principal contra API y PostgreSQL reales.

## Cumplimiento del núcleo obligatorio

| Punto del núcleo | Implementación | Dónde se demuestra | Prueba o comando |
| --- | --- | --- | --- |
| 1. TypeScript estricto en cliente y servidor, sin `any` explícito ni `@ts-ignore` | `strict: true` en frontend, backend, paquete compartido y E2E. El código propio no usa `any` explícito ni `@ts-ignore`. | [frontend/tsconfig.app.json](frontend/tsconfig.app.json), [frontend/tsconfig.node.json](frontend/tsconfig.node.json), [backend/tsconfig.json](backend/tsconfig.json), [packages/shared/tsconfig.json](packages/shared/tsconfig.json), [e2e/tsconfig.json](e2e/tsconfig.json) | `npm run lint` y `npm run build` |
| 2. El mismo esquema de validación en el formulario y en la API | `createProductSchema` y `updateProductSchema` se usan en el formulario y en `ZodValidationPipe`. | [packages/shared/src/schemas/product.schema.ts](packages/shared/src/schemas/product.schema.ts), [frontend/src/features/products/ProductForm.tsx](frontend/src/features/products/ProductForm.tsx), [backend/src/modules/products/products.controller.ts](backend/src/modules/products/products.controller.ts) | `npm run test -w frontend -- src/pages/validation-parity.spec.tsx` compara el formulario con el esquema compartido y no necesita la API. La paridad contra la API real está en `npm run test:integration` y `npx playwright test e2e/specs/shared-validation.spec.ts`. |
| 3. Actualización optimista con reversión y aviso si el servidor falla | `useUpdateProduct` escribe el cambio, guarda snapshot y restaura si el PATCH falla. El aviso es `No se pudo actualizar el producto. Se restauraron los valores anteriores.` | [frontend/src/features/products/use-products.ts](frontend/src/features/products/use-products.ts), [frontend/src/features/demo/DemoToolsControl.tsx](frontend/src/features/demo/DemoToolsControl.tsx) | Ver [Actualización optimista y rollback](#actualización-optimista-y-rollback). Pruebas: `npm run test -w frontend -- src/pages/optimistic-updates.spec.tsx` y `npx playwright test e2e/specs/optimistic-update.spec.ts` |
| 4. Filtros y página del listado en la URL | `useProductFilters` lee y escribe `search`, `category_uuid`, `margin_status`, `sort_by`, `sort_order`, `page` y `limit`. | [frontend/src/features/products/use-product-filters.ts](frontend/src/features/products/use-product-filters.ts) | Abrir `/products?search=yerba&category_uuid=11111111-1111-4111-8111-111111111101`. Pruebas: `npm run test -w frontend -- src/pages/product-url-sync.spec.tsx` y `npx playwright test e2e/specs/filters-url.spec.ts` |
| 5. Búsqueda o filtro que descarta respuestas viejas | Query key por filtros, `AbortSignal` y descarte aunque la respuesta vieja llegue después. | [frontend/src/features/products/use-products.ts](frontend/src/features/products/use-products.ts), [frontend/src/pages/stale-search-responses.spec.tsx](frontend/src/pages/stale-search-responses.spec.tsx) | `npm run test -w frontend -- src/pages/stale-search-responses.spec.tsx`. La prueba `keeps the latest search results when an older response arrives later` resuelve las respuestas en orden inverso e ignora `AbortSignal`. |
| 6. Estados de carga, error y vacío | Resumen, Productos y Simulador muestran carga, error con **Reintentar** y vacíos distintos para catálogo, búsqueda y filtros. | [frontend/src/features/dashboard/DashboardView.tsx](frontend/src/features/dashboard/DashboardView.tsx), [frontend/src/features/products/ProductsView.tsx](frontend/src/features/products/ProductsView.tsx), [frontend/src/features/simulator/SimulatorView.tsx](frontend/src/features/simulator/SimulatorView.tsx) | `npm run test -w frontend -- src/pages/ui-states.spec.tsx` y `npx playwright test e2e/specs/ui-states.spec.ts` |
| 7. Flujo principal solo con teclado, foco visible y etiquetas | Tab, Shift+Tab, Enter, Space y Escape. Labels en Nombre del producto, SKU, Categoría, Costo unitario, Precio de venta y Margen deseado. | [frontend/src/layouts/AppLayout.tsx](frontend/src/layouts/AppLayout.tsx), [frontend/src/features/products/ProductForm.tsx](frontend/src/features/products/ProductForm.tsx), [frontend/src/pages/accessibility.spec.tsx](frontend/src/pages/accessibility.spec.tsx) | Recorrer Resumen → Productos → Nuevo producto con teclado. Pruebas: `npm run test -w frontend -- src/pages/accessibility.spec.tsx` y `npx playwright test e2e/specs/accessibility.spec.ts` |
| 8. Prueba de punta a punta del flujo principal; todo se levanta con un comando | Playwright crea, edita, simula y persiste contra API y PostgreSQL reales. `npm run dev` levanta base, migraciones, seed, API y frontend. | [e2e/specs/products-crud.spec.ts](e2e/specs/products-crud.spec.ts), [e2e/specs/simulator.spec.ts](e2e/specs/simulator.spec.ts), [scripts/prepare-dev.mjs](scripts/prepare-dev.mjs) | `npm run test:e2e` y `npm run dev` |

## Demostraciones técnicas

Las herramientas de demostración vienen desactivadas en los `.env.example`. Para los puntos 3 y 5, activalas y reiniciá `npm run dev`.

### Validación compartida

1. En Productos, abrí **Nuevo producto**.
2. Completá nombre, SKU, categoría Almacén, precio `150` y margen `25`.
3. En **Costo unitario** ingresá `-10` y pulsá **Crear producto**.
4. El formulario muestra: `El valor monetario no puede ser negativo`.

La misma solicitud, sin pasar por el formulario:

```bash
curl -X POST "http://localhost:3000/products" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Producto inválido\",\"sku\":\"TEST-NEG-COST\",\"category_uuid\":\"11111111-1111-4111-8111-111111111101\",\"cost\":\"-10\",\"sale_price\":\"150.00\",\"target_margin\":\"25.00\"}"
```

En Git Bash o Linux:

```bash
curl -X POST "http://localhost:3000/products" \
  -H "Content-Type: application/json" \
  -d '{"name":"Producto inválido","sku":"TEST-NEG-COST","category_uuid":"11111111-1111-4111-8111-111111111101","cost":"-10","sale_price":"150.00","target_margin":"25.00"}'
```

La API responde 400 y el mensaje incluye `El valor monetario no puede ser negativo`.

### Actualización optimista y rollback

En `backend/.env`:

```env
ENABLE_DEMO_FAILURES=true
```

En `frontend/.env`:

```env
VITE_ENABLE_DEMO_FAILURES=true
```

Reiniciá `npm run dev`. En el encabezado aparece **Modo demo**. En producción el mecanismo no se activa.

1. Abrí Productos y localizá un producto, por ejemplo Yerba mate Playadito 1 kg.
2. Abrí **Modo demo** y marcá **Herramienta de demostración: Simular error en la próxima actualización**.
3. Editá el producto y cambiá el precio de venta.
4. Pulsá **Guardar cambios**.
5. La tabla muestra el precio nuevo y **Guardado pendiente**.
6. Aproximadamente 1,5 s después, la API responde 500 y no escribe en PostgreSQL.
7. Vuelven el precio y los indicadores anteriores, con **Valores restaurados**.
8. Aparece el aviso `No se pudo actualizar el producto. Se restauraron los valores anteriores.`
9. El formulario de edición queda abierto con los valores que intentaste guardar, para reintentar. El listado ya muestra los valores restaurados.
10. Recargá la página: el producto conserva los valores originales.

También se puede provocar con la API, si `ENABLE_DEMO_FAILURES=true`:

```bash
curl -X PATCH "http://localhost:3000/products/22222222-2222-4222-8222-222222222201" \
  -H "Content-Type: application/json" \
  -H "X-Demo-Failure: 1" \
  -d "{\"sale_price\":\"4999.00\"}"
```

### Filtros en la URL

Ejemplo:

```text
http://localhost:5173/products?search=yerba&category_uuid=11111111-1111-4111-8111-111111111101
```

1. Abrí Productos, buscá `yerba` y elegí la categoría Almacén.
2. Copiá la URL, recargá o abrila en otra pestaña: el listado se reconstruye.
3. Cambiá de página o de filtro y usá Atrás: vuelve el estado anterior.

Los valores predeterminados (`page=1`, `limit=10`, orden por nombre ascendente) se omiten de la URL.

### Respuestas en desorden

En `backend/.env`:

```env
ENABLE_DEMO_SEARCH_DELAYS=true
```

En `frontend/.env`:

```env
VITE_ENABLE_DEMO_SEARCH_DELAYS=true
```

Reiniciá `npm run dev`. Con el modo activo, `GET /products` demora solo estas búsquedas:

- `yerba`: 2500 ms. Resultado: Yerba mate Playadito 1 kg.
- `aceite`: 1500 ms. Resultado: Aceite de girasol Cocinero 900 ml.
- `azucar` o `azúcar`: 300 ms. Resultado: Azúcar Ledesma 1 kg.

1. Abrí Productos.
2. Buscá `yerba` y, antes de que termine, buscá `aceite`.
3. La tabla queda con el aceite aunque la búsqueda de yerba termine después.
4. En Network, `search=yerba` puede aparecer cancelada. Si el navegador no la cancela, igual no reemplaza el resultado de `aceite`.

La prueba que demuestra el descarte aunque la cancelación se ignore:

```bash
npm run test -w frontend -- src/pages/stale-search-responses.spec.tsx
```

## Pruebas automatizadas

### Requisitos previos

`npm test` y `npm run test:unit` no necesitan la API, el frontend ni Docker. Usan el paquete compartido, pruebas unitarias del backend y pruebas de componentes del frontend con una API simulada.

Para integración y E2E:

- Dependencias instaladas.
- Docker en ejecución.
- Chromium de Playwright, solo para E2E: `npx playwright install chromium`.

`npm run test:integration` levanta PostgreSQL si hace falta, crea `backend/.env.test` a partir de [backend/.env.test.example](backend/.env.test.example) cuando no existe, prepara `marginok_test` y ejecuta las pruebas HTTP. No hace falta tener `npm run dev` en marcha.

`npm run test:e2e` levanta PostgreSQL si hace falta, prepara `marginok_e2e`, inicia la API en `3001` y el frontend en `5174`. No reutiliza los servidores de `npm run dev`.

Las pruebas de integración usan `marginok_test`. Las E2E usan `marginok_e2e`. Ninguna de las dos escribe en la base de desarrollo `marginok`.

### Comandos

Desde la raíz:

```bash
npm test
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:e2e:headed
npm run test:e2e:ui
npm run test:e2e:report
npm run lint
npm run build
```

`npm test` ejecuta las pruebas unitarias y de componentes del paquete compartido, el backend y el frontend. No incluye integración ni E2E.

No hay un script raíz llamado `typecheck`. La comprobación de tipos queda cubierta por:

- `npm run lint`, que incluye `tsc` de E2E y el lint con tipos del backend.
- `npm run build`, que ejecuta `tsc` del paquete compartido, Nest y `tsc -b` del frontend.
- `npm run typecheck -w @marginok/shared`.

Pruebas puntuales del núcleo:

```bash
npm run test -w frontend -- src/pages/validation-parity.spec.tsx
npm run test -w frontend -- src/pages/optimistic-updates.spec.tsx
npm run test -w frontend -- src/pages/product-url-sync.spec.tsx
npm run test -w frontend -- src/pages/stale-search-responses.spec.tsx
npm run test -w frontend -- src/pages/ui-states.spec.tsx
npm run test -w frontend -- src/pages/accessibility.spec.tsx
```

El reporte HTML de Playwright queda en `playwright-report/`. Capturas, videos y traces de fallos quedan en `test-results/`. Esos artefactos no se versionan.

## Manual de usuario

El uso de la aplicación, para quien no programa, está en [MANUAL.md](MANUAL.md).

## Uso de IA

Durante el desarrollo se usaron estas herramientas:

**ChatGPT**

- Definición y planificación del MVP.
- Organización de las etapas de desarrollo.
- Elaboración de instrucciones técnicas para Cursor.
- Revisión de decisiones técnicas.
- Revisión de capturas y propuestas de mejoras visuales.
- Preparación de documentación.

**Cursor**

- Asistencia en la implementación del código.
- Refactorización.
- Generación y revisión de pruebas.
- Corrección de errores.
- Revisión técnica.
- Mejoras visuales.

Ejemplo concreto de una propuesta corregida:

Cursor dejó los tooltips de las acciones de la tabla con placement superior y renderizados dentro del contenedor de la tabla. En la primera fila, el tooltip quedaba recortado por el encabezado. También, los botones **Restablecer parámetros** y **Confirmar simulación** quedaban estirados y desalineados.

El problema se detectó al revisar la aplicación en funcionamiento, con capturas de la primera fila y del simulador. Se pidió corregir ambos puntos. Los tooltips de la tabla pasaron a un portal y a placement inferior, y los botones del simulador se alinearon. El resultado está en [frontend/src/components/ui/Tooltip.tsx](frontend/src/components/ui/Tooltip.tsx), [frontend/src/features/products/ProductTable.tsx](frontend/src/features/products/ProductTable.tsx) y el commit `05afa32`.

La IA se usó como asistencia. Las decisiones de alcance, las correcciones y la revisión final quedaron a cargo del desarrollo.

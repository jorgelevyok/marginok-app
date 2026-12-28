# MargenOK API

API REST de MargenOK construida con NestJS, TypeORM y PostgreSQL. Expone productos, categorías, indicadores financieros y simulación de aumentos de costos.

## Requisitos

- Node.js 24+
- Docker y Docker Compose
- Dependencias del monorepo instaladas desde la raíz: `npm install`

## Iniciar la API

Desde la raíz del monorepo:

```bash
npm run db:up
npm run migration:run
npm run db:seed
npm run build -w @marginok/shared
npm run dev -w backend
```

La API queda disponible en `http://localhost:3000`.

Variables de desarrollo: copiar `backend/.env.example` a `backend/.env`.

## Swagger

Con la API en ejecución:

- Interfaz: [http://localhost:3000/api/docs](http://localhost:3000/api/docs)
- OpenAPI JSON: [http://localhost:3000/api/docs-json](http://localhost:3000/api/docs-json)

La documentación se genera a partir de los controladores NestJS. Los cuerpos, parámetros y query params reutilizan los esquemas Zod de `@marginok/shared`, que siguen siendo la única fuente de verdad de las validaciones.

## Base de datos de testing

Las pruebas de integración usan una base exclusiva, `marginok_test`, en el mismo PostgreSQL de Docker. Nunca deben apuntar a `marginok`.

Desde la raíz, `npm run test:integration` levanta PostgreSQL si hace falta, crea `backend/.env.test` a partir de `.env.test.example` cuando no existe, prepara `marginok_test` y ejecuta las pruebas. Docker tiene que estar en ejecución. No hace falta tener la API de desarrollo levantada.

Si preferís preparar la base a mano:

1. Copiar `backend/.env.test.example` a `backend/.env.test`.
2. Levantar PostgreSQL:

```bash
npm run db:up
```

3. Crear la base, ejecutar migraciones y cargar datos deterministas:

```bash
npm run db:test:prepare
```

`db:test:prepare` se niega a continuar si `NODE_ENV` no es `test` o si `DATABASE_NAME` no es `marginok_test`. El truncado de tablas solo ocurre después de esa comprobación y de verificar `current_database()`.

Para detener PostgreSQL:

```bash
npm run db:down
```

`.env` y `.env.test` no se versionan.

## Pruebas

Pruebas unitarias del backend:

```bash
npm run test:unit -w backend
```

Pruebas de integración HTTP contra PostgreSQL de testing:

```bash
npm run test:integration -w backend
```

Todas las pruebas del backend:

```bash
npm run test:all -w backend
```

Lint y build:

```bash
npm run lint -w backend
npm run build -w backend
```

Desde la raíz también están `npm run test:unit`, `npm run test:integration`, `npm run test:all`, `npm run lint` y `npm run build`.

## Ejemplos de endpoints

Listar productos:

```bash
curl "http://localhost:3000/products?search=yerba&sort_by=name&sort_order=asc&page=1&limit=20"
```

Obtener un producto:

```bash
curl "http://localhost:3000/products/22222222-2222-4222-8222-222222222201"
```

Crear un producto:

```bash
curl -X POST "http://localhost:3000/products" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Mermelada La Campagnola 454 g\",\"sku\":\"ALM-MER-CAM-454\",\"category_uuid\":\"11111111-1111-4111-8111-111111111101\",\"cost\":\"1450.00\",\"sale_price\":\"2100.00\",\"target_margin\":\"30.00\"}"
```

## Actualizaciones optimistas y rollback

El detalle del flujo, el snapshot, el rollback y la demostración de fallos está en el README de la raíz, sección **Actualizaciones optimistas y rollback**.

Para habilitar el fallo controlado en desarrollo o testing:

```env
ENABLE_DEMO_FAILURES=true
```

Luego enviá `X-Demo-Failure: 1` en un `PATCH /products/:uuid`. La API espera 1500 ms, responde 500 y no modifica PostgreSQL. En producción el mecanismo no se activa.

## Descarte de respuestas antiguas

Para demorar de forma controlada algunas búsquedas de `GET /products` en desarrollo o testing:

```env
ENABLE_DEMO_SEARCH_DELAYS=true
```

Las búsquedas `yerba`, `aceite` y `azúcar` esperan 2500 ms, 1500 ms y 300 ms. El detalle está en el README de la raíz, secciones **Filtros y paginación en la URL** y **Descarte de respuestas antiguas**.

Actualizar un producto:

```bash
curl -X PATCH "http://localhost:3000/products/22222222-2222-4222-8222-222222222201" ^
  -H "Content-Type: application/json" ^
  -d "{\"sale_price\":\"4100.50\"}"
```

Simular un aumento de costos:

```bash
curl -X POST "http://localhost:3000/products/22222222-2222-4222-8222-222222222201/simulate" ^
  -H "Content-Type: application/json" ^
  -d "{\"inflation_percentage\":\"10.00\",\"target_margin\":\"30.00\"}"
```

Listar categorías:

```bash
curl "http://localhost:3000/categories"
```

Los errores de validación responden `400` con el formato real de NestJS y los mensajes exactos de Zod:

```json
{
  "statusCode": 400,
  "message": ["El nombre es obligatorio"],
  "error": "Bad Request"
}
```

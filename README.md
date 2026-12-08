# liquidatoys — ¡Encuentra más, paga menos!

Tienda de liquidaciones en México, inventario propio. Next.js 14 (App Router) + React + TypeScript + Tailwind CSS + Supabase (PostgreSQL) + Mercado Pago. Lista para GitHub y Vercel.

> Esta es la versión desplegable e independiente. La tienda que ya usas dentro de Muse sigue intacta; este paquete no la borra ni la sustituye.

## Qué incluye (operativo con datos reales, no solo diseño)

- Tienda pública: hero, categorías, ofertas con % real, destacados, más vendidos (solo ventas pagadas), recién agregados, beneficios y envíos a todo México.
- Catálogo: búsqueda, filtro por categoría y precio, orden por precio / popularidad / novedad. Solo productos activos con stock.
- Ficha de producto: galería, precio anterior, % de descuento calculado, stock, variantes, relacionados.
- Carrito + checkout como invitado (sin cuenta obligatoria) con todos los datos de envío mexicanos. Totales recalculados en el servidor (`src/lib/cart-totals.ts`); nunca se confía en totales del navegador. Stock verificado antes de confirmar.
- Pedidos con folio `LQ-AAAA-MM-####`, precio y costo snapshot por línea, rastreo por folio + correo (`/rastreo`).
- Mercado Pago: preferencia creada en servidor (`POST /api/checkout`), webhook (`POST /api/mercadopago/webhook`) que verifica el pago contra la API de Mercado Pago y solo entonces marca pagado. Estados: pendiente / aprobado / rechazado / cancelado. Nunca se marca pagado solo por volver a la página de éxito.
- Envíos: tarifa manual configurable + gratis por monto. Estructura lista para Estafeta / DHL / FedEx en `src/lib/shipping.ts`, sin inventar cotizaciones ni guías. El admin registra paquetería, guía y estado.
- Admin protegido por middleware (`/admin`): dashboard, CRUD de productos con costo privado, inventario con historial, pedidos, promociones/cupones, reportes con ganancia = precio snapshot − costo snapshot, exportación CSV.
- Datos DEMO: 12 productos etiquetados `[DEMO]` / `is_demo=true`, sin ventas falsas, eliminables con un botón en Admin → Productos o con `DELETE FROM products WHERE is_demo = true;`.

## 1. Supabase (base de datos)

1. Entra a https://supabase.com → tu proyecto (ya creado).
2. **SQL Editor → New query** → pega todo `supabase/schema.sql` → Run.
3. Opcional (demo): pega `supabase/seed-demo.sql` → Run.
4. **Project Settings → API**: copia `Project URL` y `anon public`. **Settings → API → service_role** (secreta, solo servidor).
5. Storage (opcional, para fotos): crea un bucket público `product-images` y sube ahí las fotos; guarda su URL en `product_images.image_url`.

## 2. Variables de entorno

```bash
cp .env.example .env.local   # y rellena tus valores reales
```

| Variable | Dónde se consigue |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role (secreta) |
| `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_PUBLIC_KEY` | https://www.mercadopago.com.mx/developers → Tus credenciales. Primero TEST-, luego APP_USR- |
| `MERCADOPAGO_WEBHOOK_SECRET` | Mercado Pago → Webhooks (opcional) |
| `ADMIN_PASSWORD_HASH` | Hash SHA-256 de tu clave: `node -e "console.log(require('crypto').createHash('sha256').update('TU-CLAVE').digest('hex'))"` — nunca pongas la clave en texto plano |
| `NEXTAUTH_SECRET` | Cadena aleatoria larga (≥32 caracteres) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` en local; tu dominio de Vercel en producción |
| `FREE_SHIPPING_MIN`, `FLAT_SHIPPING_MX` | Opcional: 999 y 99 por defecto |

Nunca subas `.env.local` a Git (ya está en `.gitignore`).

## 3. Local

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run build
```

## 4. Subir a GitHub y desplegar en Vercel

```bash
git init
git add .
git commit -m "liquidatoys v1"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/liquidatoys.git
git push -u origin main
```

En https://vercel.com → **Add New → Project** → importa el repositorio `liquidatoys` → Framework: Next.js → en **Environment Variables** pega TODAS las variables de `.env.example` con tus valores reales → **Deploy**.

Después del deploy:
1. En Mercado Pago → Developers → Webhooks, registra `https://TU-DOMINIO-VERCEL.vercel.app/api/mercadopago/webhook` (evento `payment`).
2. Cambia `NEXT_PUBLIC_SITE_URL` en Vercel a ese dominio y vuelve a desplegar.
3. Entra a `https://TU-DOMINIO/admin/login` con tu clave de admin.
4. Prueba una compra con credenciales de PRUEBA de Mercado Pago antes de pasar a producción.
5. Elimina los productos DEMO en Admin → Productos cuando vayas a operar de verdad.

## 5. Qué falta (requiere tus credenciales)

- Credenciales reales de Mercado Pago (prueba y luego producción) — sin ellas los pedidos quedan en `pending_payment`.
- Credenciales de paquetería si quieres cotización en vivo (Estafeta / DHL / FedEx). Mientras tanto funciona el envío manual.
- Dominio propio (opcional): en Vercel → Settings → Domains.

## Seguridad

- Costos (`cost_price`) solo se consultan con `service_role` en el servidor; la tienda pública nunca los selecciona.
- RLS: lectura pública solo de productos/categorías activos.
- Precios, descuentos y totales se recalculan en el servidor en cada checkout.
- El inventario se descuenta al crear el pedido y se registra en `inventory_movements`.
- Sin reseñas, ventas ni escasez inventadas.

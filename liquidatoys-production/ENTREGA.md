# ENTREGA — liquidatoys producción v1

Fecha: 2026-12-07. Paquete en `~/workspace/liquidatoys-production/`. La tienda ya construida en Muse NO se tocó ni se borró.

## Qué está operativo (código real, no solo diseño)

- Tienda pública: home, catálogo con búsqueda/filtros/orden, ficha con galería, % descuento, stock, variantes y relacionados. Paleta #D92332 / #FF791F / #FFC928 / #252A35 / #F5F6FA, móvil primero.
- Carrito (localStorage + cotización en servidor), checkout invitado con dirección mexicana completa, verificación de stock, folio y rastreo por folio+email.
- Mercado Pago: preferencia en servidor + webhook que verifica contra la API y solo entonces marca pagado. Estados pendiente/aprobado/rechazado/cancelado.
- Admin protegido (middleware + cookie httpOnly, clave por hash en env): dashboard día/semana/mes, ticket promedio, más vendidos, stock bajo, ganancia estimada; crear productos con costo privado y borrado de DEMO; inventario con entradas/salidas/ajustes e historial; pedidos con cambio de estado, paquetería y guía; promociones/cupones validados en servidor; reportes por periodo/producto con ganancia snapshot y export CSV.
- Base de datos: `supabase/schema.sql` (14 tablas, FK, índices, RLS básica) y `supabase/seed-demo.sql` (7 categorías, 12 productos DEMO, cupón LIQUIDA10).
- Totales recalculados en servidor, pedidos con precio/costo snapshot, sin reseñas/ventas/escasez inventadas.

## Qué falta (requiere credenciales reales del usuario)

1. Valores reales en `.env.local` / Vercel (ver `.env.example` y README §2): Supabase URL + anon + service_role; Mercado Pago Access Token + Public Key (primero TEST, luego APP_USR); ADMIN_PASSWORD_HASH; NEXTAUTH_SECRET; NEXT_PUBLIC_SITE_URL.
2. Registrar el webhook en Mercado Pago: `https://TU-DOMINIO/api/mercadopago/webhook`.
3. Paquetería en vivo (Estafeta/DHL/FedEx): sin credenciales funciona el envío manual. No hay cotizaciones ni guías inventadas.
4. Dominio propio (opcional).

## Pasos exactos para desplegar

1. En Supabase: SQL Editor → ejecutar `supabase/schema.sql`, luego opcional `supabase/seed-demo.sql`. Copiar URL, anon key y service_role.
2. Local: `cp .env.example .env.local` → rellenar → `npm install && npm run dev` → probar en http://localhost:3000.
3. GitHub: `git init && git add . && git commit -m "liquidatoys v1" && git push` a un repositorio nuevo.
4. Vercel: Add New Project → importar el repo → pegar todas las variables de entorno → Deploy.
5. Mercado Pago: crear webhook con la URL de Vercel, probar compra con tarjeta de prueba, luego cambiar a credenciales de producción.
6. Entrar a `/admin/login`, revisar pedidos, eliminar productos DEMO antes de operar.

## Verificación realizada

- Revisión de archivos: estructura completa, sin rutas críticas vacías ni TODO sin implementar en checkout/webhook/admin.
- Sintaxis: `node --check` en archivos JS de configuración; revisión manual de TSX/TS y SQL (tablas, FK e índices).
- Limitación honesta: no se ejecutó `npm install / next build` en este entorno (no se instaló el proyecto), así que el primer `npm run build` local es la prueba final antes de subir a Vercel; si marca un error de tipos, se corrige ahí. Tampoco se probó con credenciales reales de Supabase/Mercado Pago porque no existen en este paquete por diseño.

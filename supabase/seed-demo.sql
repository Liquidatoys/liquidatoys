-- liquidatoys — DATOS DEMO (is_demo = true). NO son ventas reales.
-- Para eliminarlos antes de operar: DELETE FROM products WHERE is_demo = true;
-- (las imágenes/variantes se borran en cascada). No mezclar con estadísticas reales.
insert into categories (name, slug, description) values
('Tecnología','tecnologia','Audífonos, bocinas, cargadores y gadgets en liquidación'),
('Hogar','hogar','Cocina, organización y decoración'),
('Herramientas','herramientas','Herramienta manual y eléctrica'),
('Juguetes','juguetes','Juguetes y juegos para todas las edades'),
('Moda','moda','Accesorios y prendas en oferta'),
('Belleza','belleza','Cuidado personal y belleza'),
('Temporada','temporada','Artículos de temporada')
on conflict (slug) do nothing;

-- 12 productos DEMO. Precios/costos de ejemplo, no reales.
-- Se insertan con slugs fijos para poder re-ejecutar el seed sin duplicar.
insert into products (name, slug, description, price, compare_at_price, cost_price, stock, category_id, is_featured, is_demo) values
('Audífonos Bluetooth Pro [DEMO]','audifonos-bluetooth-pro-demo','Audífonos inalámbricos con estuche de carga. Producto DEMO.', 349, 599, 210, 18, (select id from categories where slug='tecnologia'), true, true),
('Bocina Portátil 20W [DEMO]','bocina-portatil-20w-demo','Bocina resistente al agua, batería de 12 h. Producto DEMO.', 499, 899, 300, 12, (select id from categories where slug='tecnologia'), true, true),
('Cargador Rápido USB-C 25W [DEMO]','cargador-usb-c-25w-demo','Cargador rápido con cable incluido. Producto DEMO.', 149, 249, 85, 40, (select id from categories where slug='tecnologia'), false, true),
('Set de Ollas Antiadherentes [DEMO]','set-ollas-demo','Set de 5 piezas antiadherentes. Producto DEMO.', 899, 1499, 540, 8, (select id from categories where slug='hogar'), true, true),
('Aspiradora de Mano [DEMO]','aspiradora-mano-demo','Aspiradora portátil para auto y hogar. Producto DEMO.', 399, 699, 230, 15, (select id from categories where slug='hogar'), false, true),
('Taladro Inalámbrico 20V [DEMO]','taladro-20v-demo','Taladro con 2 baterías y maletín. Producto DEMO.', 1199, 1999, 720, 6, (select id from categories where slug='herramientas'), true, true),
('Kit de Herramientas 128 pzas [DEMO]','kit-herramientas-128-demo','Kit completo en maletín. Producto DEMO.', 749, 1199, 450, 10, (select id from categories where slug='herramientas'), false, true),
('Set de Construcción 250 pzas [DEMO]','set-construccion-demo','Bloques de construcción compatibles. Producto DEMO.', 299, 499, 170, 25, (select id from categories where slug='juguetes'), false, true),
('Muñeca Coleccionable [DEMO]','muneca-coleccionable-demo','Muñeca articulada con accesorios. Producto DEMO.', 259, 429, 150, 20, (select id from categories where slug='juguetes'), false, true),
('Mochila Urbana Impermeable [DEMO]','mochila-urbana-demo','Mochila con puerto USB y compartimento laptop. Producto DEMO.', 449, 799, 260, 14, (select id from categories where slug='moda'), true, true),
('Kit Cuidado Facial [DEMO]','kit-cuidado-facial-demo','Kit de cuidado facial 5 pasos. Producto DEMO.', 329, 549, 190, 22, (select id from categories where slug='belleza'), false, true),
('Luces LED Decorativas 10m [DEMO]','luces-led-demo','Tira LED RGB con control. Producto DEMO.', 199, 349, 110, 30, (select id from categories where slug='temporada'), false, true)
on conflict (slug) do nothing;

insert into product_images (product_id, image_url, sort_order)
select id, 'https://placehold.co/800x800/D92332/FFFFFF?text=' || replace(slug,'-','+'), 0 from products where is_demo = true
on conflict do nothing;

insert into coupons (code, discount_type, discount_value, min_purchase, is_active) values
('LIQUIDA10','percent',10,299,true)
on conflict (code) do nothing;

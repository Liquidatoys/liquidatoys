import { supabaseAdmin } from '@/lib/supabase-server';
import { revalidatePath } from 'next/cache';
export const dynamic = 'force-dynamic';

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function revalidateAll() {
  revalidatePath('/admin/categorias');
  revalidatePath('/admin/productos');
  revalidatePath('/catalogo');
  revalidatePath('/');
}

async function createCategory(fd: FormData) {
  'use server';
  const name = String(fd.get('name') ?? '').trim();
  if (!name) return;
  const slug = slugify(name) + '-' + Date.now().toString(36);
  await supabaseAdmin().from('categories').insert({
    name,
    slug,
    description: String(fd.get('description') ?? '').trim() || null,
    is_active: true,
  });
  revalidateAll();
}

async function renameCategory(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const name = String(fd.get('name') ?? '').trim();
  if (!name) return;
  await supabaseAdmin()
    .from('categories')
    .update({ name, description: String(fd.get('description') ?? '').trim() || null })
    .eq('id', id);
  revalidateAll();
}

async function toggleCategory(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const active = String(fd.get('active')) === 'true';
  await supabaseAdmin().from('categories').update({ is_active: !active }).eq('id', id);
  revalidateAll();
}

async function deleteCategory(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  // Los productos de esa categoría quedan sin categoría (no se borran).
  await supabaseAdmin().from('categories').delete().eq('id', id);
  revalidateAll();
}

export default async function AdminCategorias() {
  const db = supabaseAdmin();
  const { data: cats } = await db
    .from('categories')
    .select('id,name,slug,description,is_active,created_at')
    .order('created_at', { ascending: true });
  const { data: counts } = await db.from('products').select('category_id');
  const countByCat = new Map<string, number>();
  (counts ?? []).forEach((p: any) => {
    if (p.category_id) countByCat.set(p.category_id, (countByCat.get(p.category_id) ?? 0) + 1);
  });

  return (
    <div>
      <h2 className="font-black text-xl">Categorías</h2>
      <p className="text-sm text-gray-600">
        Crea, cambia el nombre o borra categorías. Las que crees aquí ya salen en la tienda y en el
        menú para elegir al crear un producto.
      </p>

      <form action={createCategory} className="card p-4 mt-4 grid md:grid-cols-3 gap-3">
        <input name="name" required placeholder="Nombre de la categoría *" className="input" />
        <input name="description" placeholder="Descripción (opcional)" className="input md:col-span-2" />
        <button className="btn-primary">Crear categoría</button>
      </form>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="p-3">Categoría</th>
              <th>Productos</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {(cats ?? []).map((c) => (
              <tr key={c.id} className="border-b align-top">
                <td className="p-3">
                  <form action={renameCategory} className="flex flex-wrap gap-2 items-center">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="name" defaultValue={c.name} className="input !w-40" />
                    <input
                      name="description"
                      defaultValue={c.description ?? ''}
                      placeholder="Descripción"
                      className="input !w-48"
                    />
                    <button className="bg-gray-200 px-2 py-1 rounded-lg text-xs">Guardar nombre</button>
                  </form>
                  <span className="text-xs text-gray-400">/{c.slug}</span>
                </td>
                <td className="p-3">{countByCat.get(c.id) ?? 0}</td>
                <td className="p-3">{c.is_active ? 'Activa' : 'Inactiva'}</td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <form action={toggleCategory}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="active" value={String(c.is_active)} />
                      <button className="bg-gray-200 px-2 py-1 rounded-lg text-xs">
                        {c.is_active ? 'Desactivar' : 'Activar'}
                      </button>
                    </form>
                    <form action={deleteCategory}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="bg-[#D92332] text-white px-2 py-1 rounded-lg text-xs">
                        Eliminar
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-500 mt-2">
        Al eliminar una categoría sus productos no se borran, solo quedan sin categoría. Si una
        categoría está inactiva, no aparece en la tienda.
      </p>
    </div>
  );
}

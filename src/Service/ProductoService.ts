// src/Service/ProductoService.ts
import type { Producto } from '../data/Producto';

const API_URL = 'http://localhost:8083/api/productos';

async function parse<T>(res: Response, mensaje: string): Promise<T> {
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.mensaje || data?.error || mensaje);
  }
  return res.json();
}

export const productoService = {
  async getAll(): Promise<Producto[]> {
    const res = await fetch(API_URL);
    return parse<Producto[]>(res, 'No se pudo cargar el catálogo.');
  },

  async getById(id: number): Promise<Producto | undefined> {
    const res = await fetch(`${API_URL}/${id}`);
    if (res.status === 404) return undefined;
    return parse<Producto>(res, 'No se pudo obtener el producto.');
  },

  async create(nuevo: Omit<Producto, 'id'>): Promise<Producto> {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevo),
    });
    return parse<Producto>(res, 'No se pudo crear el producto.');
  },

  async update(id: number, producto: Partial<Producto>): Promise<Producto | null> {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(producto),
    });
    if (res.status === 404) return null;
    return parse<Producto>(res, 'No se pudo actualizar el producto.');
  },

  async delete(id: number): Promise<boolean> {
    const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    return res.ok;
  },

  async search(termino: string, categoria?: string): Promise<Producto[]> {
    const lista = await this.getAll();
    const q = termino.trim().toLowerCase();
    return lista.filter((p) => {
      const okTexto = !q || p.titulo.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q);
      const okCat = !categoria || categoria === 'Todas' || p.categoria === categoria;
      return okTexto && okCat;
    });
  },
};
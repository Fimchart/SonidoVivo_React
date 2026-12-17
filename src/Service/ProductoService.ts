import type { Producto } from '../data/Producto';

const BASE_URL = 'http://localhost:8083/api/productos';

export const productoService = {
  // READ (Obtener todos los productos desde msProductos)
  getAll: async (): Promise<Producto[]> => {
    const res = await fetch(BASE_URL);
    if (!res.ok) {
      throw new Error(`Error al obtener productos (${res.status})`);
    }
    return res.json();
  },

  // READ (Obtener por ID)
  getById: async (id: number): Promise<Producto | null> => {
    const res = await fetch(`${BASE_URL}/${id}`);
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      throw new Error(`Error al obtener el producto ${id} (${res.status})`);
    }
    return res.json();
  },

  // CREATE (Crear nuevo producto)
  create: async (nuevoProducto: Omit<Producto, 'id'>): Promise<Producto> => {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevoProducto),
    });
    if (!res.ok) {
      throw new Error(`Error al crear producto (${res.status})`);
    }
    return res.json();
  },

  // UPDATE (Actualizar producto existente)
  update: async (id: number, productoActualizado: Partial<Producto>): Promise<Producto> => {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productoActualizado),
    });
    if (!res.ok) {
      throw new Error(`Error al actualizar producto ${id} (${res.status})`);
    }
    return res.json();
  },

  // DELETE (Eliminar producto)
  delete: async (id: number): Promise<boolean> => {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error(`Error al eliminar producto ${id} (${res.status})`);
    }
    return true;
  },
};
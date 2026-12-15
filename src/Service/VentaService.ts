// src/Service/VentaService.ts
const API_URL = 'http://localhost:8084/api/ventas';

export interface DetalleVentaPayload {
  productoId: number;
  productoCodigo: string;
  productoTitulo: string;
  precioUnitario: number;
  cantidad: number;
}

export interface DetalleVentaResponse extends DetalleVentaPayload {
  id?: number;
  subtotal: number;
}

export interface VentaPayload {
  usuarioId: number;
  usuarioEmail: string;
  usuarioNombre: string;
  metodoPago?: string;
  direccionEnvio?: string;
  detalles: DetalleVentaPayload[];
}

export interface VentaResponse {
  id: number;
  usuarioId: number | null;
  usuarioEmail: string;
  usuarioNombre: string;
  fecha: string;
  total: number;
  estado: 'COMPLETADA' | 'ENVIADO' | 'ENTREGADO' | 'ANULADA' | string;
  metodoPago?: string;
  direccionEnvio?: string;
  detalles: DetalleVentaResponse[];
}

export const ventaService = {
  async crearVenta(venta: VentaPayload): Promise<VentaResponse> {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(venta),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || 'No se pudo registrar la venta en el servidor.');
    }

    return response.json();
  },

  async getAll(): Promise<VentaResponse[]> {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error('Error al obtener las ventas.');
    }
    return response.json();
  },

  async getByEmail(email: string): Promise<VentaResponse[]> {
    const response = await fetch(`${API_URL}/usuario/${encodeURIComponent(email)}`);
    if (!response.ok) {
      throw new Error('Error al obtener el historial del usuario.');
    }
    return response.json();
  },

  async actualizarEstado(id: number, estado: string): Promise<VentaResponse> {
    const response = await fetch(`${API_URL}/${id}/estado`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado }),
    });
    if (!response.ok) {
      throw new Error('No se pudo actualizar el estado de la venta.');
    }
    return response.json();
  },
};
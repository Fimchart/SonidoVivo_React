// src/pages/MisCompras.tsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ventaService, type VentaResponse } from '../Service/VentaService';

function MisCompras() {
  const { usuario } = useAuth();
  const [ventas, setVentas] = useState<VentaResponse[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!usuario) return;
    (async () => {
      setCargando(true);
      setError('');
      try {
        const data = await ventaService.getByEmail(usuario);
        setVentas(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error al cargar tus compras.');
      } finally {
        setCargando(false);
      }
    })();
  }, [usuario]);

  const fmt = (v: number) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(v);

  const badgeEstado = (estado: string) => {
    switch (estado) {
      case 'COMPLETADA':
        return 'bg-success';
      case 'ENVIADO':
        return 'bg-info text-dark';
      case 'ENTREGADO':
        return 'bg-primary';
      case 'ANULADA':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  };

  if (cargando) {
    return (
      <div className="container py-5 text-center text-warning">
        <div className="spinner-border" role="status" />
        <p className="mt-2 mb-0">Cargando tus compras...</p>
      </div>
    );
  }

  return (
    <div className="container py-5 text-white">
      <h1 className="mb-4" style={{ fontFamily: 'Montserrat', fontWeight: 800 }}>
        Mis Compras
      </h1>

      {error && <div className="alert alert-danger">{error}</div>}

      {!error && ventas.length === 0 && (
        <div className="text-center py-5 bg-dark rounded border border-secondary">
          <p className="text-secondary fs-5 mb-3">
            Aún no tienes compras registradas con <strong>{usuario}</strong>.
          </p>
          <Link to="/productos" className="btn btn-warning fw-bold text-dark">
            Explorar Catálogo 🎸
          </Link>
        </div>
      )}

      <div className="row g-4">
        {ventas.map((v) => (
          <div key={v.id} className="col-12">
            <div className="bg-dark border border-secondary rounded-4 p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3 pb-2 border-bottom border-secondary">
                <div>
                  <h5 className="text-warning fw-bold mb-1">
                    Orden #SV-{String(v.id).padStart(6, '0')}
                  </h5>
                  <small className="text-secondary">
                    {new Date(v.fecha).toLocaleString('es-CL')}
                  </small>
                </div>
                <span className={`badge ${badgeEstado(v.estado)} px-3 py-2`}>
                  {v.estado}
                </span>
              </div>

              <div className="table-responsive">
                <table className="table table-dark table-sm align-middle mb-3">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Código</th>
                      <th className="text-end">Precio</th>
                      <th className="text-center">Cant.</th>
                      <th className="text-end">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {v.detalles?.map((d, i) => (
                      <tr key={i}>
                        <td>{d.productoTitulo}</td>
                        <td className="text-secondary">{d.productoCodigo}</td>
                        <td className="text-end">{fmt(d.precioUnitario)}</td>
                        <td className="text-center">{d.cantidad}</td>
                        <td className="text-end text-warning fw-semibold">
                          {fmt(d.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2">
                <div className="small text-secondary">
                  <div>
                    <strong className="text-light">Pago:</strong>{' '}
                    {v.metodoPago || '—'}
                  </div>
                  <div>
                    <strong className="text-light">Envío:</strong>{' '}
                    {v.direccionEnvio || '—'}
                  </div>
                </div>
                <div className="fs-5">
                  <span className="text-secondary me-2">Total:</span>
                  <span className="text-warning fw-bold">{fmt(v.total)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MisCompras;
// src/pages/CheckoutModal.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Button, Spinner } from 'react-bootstrap';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  ventaService,
  type DetalleVentaPayload,
  type VentaResponse,
} from '../Service/VentaService';

interface Props {
  show: boolean;
  onHide: () => void;
}

type Estado = 'form' | 'procesando' | 'exito' | 'error';

const formInicial = {
  numeroTarjeta: '',
  titular: '',
  vencimiento: '',
  cvv: '',
  cuotas: '1',
  direccion: 'Av. Providencia 1234, Santiago',
};

export default function CheckoutModal({ show, onHide }: Props) {
  const { carrito, totalPrecio, vaciarCarrito } = useCart();
  const { usuario, usuarioId, usuarioNombre } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(formInicial);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<Estado>('form');
  const [errorMsg, setErrorMsg] = useState('');
  const [venta, setVenta] = useState<VentaResponse | null>(null);

  const fmt = (v: number) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(v);

  const formatCard = (v: string) =>
    v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

  const formatExp = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 4);
    return d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  const construirDetalles = (): DetalleVentaPayload[] => {
    const mapa = new Map<number, DetalleVentaPayload>();
    for (const prod of carrito) {
      const ex = mapa.get(prod.id);
      if (ex) ex.cantidad += 1;
      else
        mapa.set(prod.id, {
          productoId: prod.id,
          productoCodigo: prod.codigo,
          productoTitulo: prod.titulo,
          precioUnitario: Number(prod.precio),
          cantidad: 1,
        });
    }
    return Array.from(mapa.values());
  };

  const validar = () => {
    const e: Record<string, string> = {};
    const num = form.numeroTarjeta.replace(/\s/g, '');
    if (!/^\d{16}$/.test(num)) e.numeroTarjeta = 'Debe tener 16 dígitos.';
    if (!form.titular.trim()) e.titular = 'El titular es obligatorio.';
    if (!/^\d{2}\/\d{2}$/.test(form.vencimiento)) e.vencimiento = 'Formato MM/AA.';
    if (!/^\d{3,4}$/.test(form.cvv)) e.cvv = '3 o 4 dígitos.';
    if (!form.direccion.trim()) e.direccion = 'La dirección es obligatoria.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const handlePagar = async () => {
    if (!validar() || !usuario) return;

    if (!usuarioId) {
      setEstado('error');
      setErrorMsg('Sesión inválida o usuario sin ID. Cierra sesión y vuelve a iniciar sesión.');
      return;
    }

    setEstado('procesando');
    setErrorMsg('');

    // Simulación de pasarela
    await new Promise((r) => setTimeout(r, 1800));

    const numLimpio = form.numeroTarjeta.replace(/\s/g, '');

    // Regla: tarjeta terminada en 0000 => rechazada
    if (numLimpio.endsWith('0000')) {
      setEstado('error');
      setErrorMsg(
        'Tarjeta rechazada por el banco emisor (fondos insuficientes). Prueba con otra tarjeta.'
      );
      return;
    }

    try {
      const ultimos4 = numLimpio.slice(-4);
      const ventaRegistrada = await ventaService.crearVenta({
        usuarioId,
        usuarioEmail: usuario,
        usuarioNombre: usuarioNombre || usuario,
        metodoPago: `Tarjeta ****${ultimos4} (${form.cuotas} ${
          form.cuotas === '1' ? 'cuota' : 'cuotas'
        })`,
        direccionEnvio: form.direccion,
        detalles: construirDetalles(),
      });
      setVenta(ventaRegistrada);
      vaciarCarrito();
      setEstado('exito');
    } catch (err) {
      setEstado('error');
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo procesar la venta.');
    }
  };

  const resetear = () => {
    setEstado('form');
    setForm(formInicial);
    setErrores({});
    setErrorMsg('');
    setVenta(null);
  };

  const handleClose = () => {
    if (estado === 'procesando') return;
    const eraExito = estado === 'exito';
    resetear();
    onHide();
    // Si ya compró y cierra el modal con la X / backdrop, lo llevamos a Mis Compras
    if (eraExito) {
      navigate('/mis-compras');
    }
  };

  const irAMisCompras = () => {
    resetear();
    onHide();
    navigate('/mis-compras');
  };

  const seguirComprando = () => {
    resetear();
    onHide();
    navigate('/productos');
  };

  const numeroOrden = venta ? `SV-${String(venta.id).padStart(6, '0')}` : '';

  return (
    <Modal
      show={show}
      onHide={handleClose}
      centered
      size="lg"
      backdrop="static"
      contentClassName="bg-dark text-white border-warning shadow-lg"
    >
      {/* Estilos de animación locales */}
      <style>{`
        @keyframes popCheck {
          0% { transform: scale(0.2); opacity: 0; }
          60% { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(25, 135, 84, 0.55); }
          50% { box-shadow: 0 0 0 18px rgba(25, 135, 84, 0); }
        }
        .sv-check-circle {
          width: 86px;
          height: 86px;
          border-radius: 50%;
          background: linear-gradient(135deg, #198754, #20c997);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          animation: popCheck 0.45s ease-out, pulseGlow 1.8s infinite;
        }
        .sv-receipt {
          background: rgba(0, 0, 0, 0.35);
          border: 1px solid rgba(255, 193, 7, 0.25);
          border-radius: 14px;
        }
      `}</style>

      <Modal.Header closeButton closeVariant="white" className="border-secondary">
        <Modal.Title className="text-warning fw-bold">
          {estado === 'exito'
            ? '¡Gracias por tu compra!'
            : estado === 'procesando'
            ? 'Procesando pago...'
            : 'Simulador de Pago'}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {estado === 'form' && (
          <>
            <div className="alert alert-info py-2 small mb-3">
              <strong>Modo simulación:</strong> no se realizará ningún cargo real. Ingresa
              cualquier tarjeta de 16 dígitos (terminada en <code>0000</code> simula rechazo).
            </div>

            <div className="mb-3">
              <label className="form-label text-light small">Número de tarjeta</label>
              <input
                type="text"
                className={`form-control bg-dark text-white ${
                  errores.numeroTarjeta ? 'is-invalid' : ''
                }`}
                value={form.numeroTarjeta}
                onChange={(e) =>
                  setForm({ ...form, numeroTarjeta: formatCard(e.target.value) })
                }
                placeholder="1234 5678 9012 3456"
              />
              {errores.numeroTarjeta && (
                <div className="invalid-feedback">{errores.numeroTarjeta}</div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label text-light small">Titular</label>
              <input
                type="text"
                className={`form-control bg-dark text-white ${
                  errores.titular ? 'is-invalid' : ''
                }`}
                value={form.titular}
                onChange={(e) => setForm({ ...form, titular: e.target.value })}
                placeholder="Como aparece en la tarjeta"
              />
              {errores.titular && (
                <div className="invalid-feedback">{errores.titular}</div>
              )}
            </div>

            <div className="row g-2 mb-3">
              <div className="col-6">
                <label className="form-label text-light small">Vencimiento</label>
                <input
                  type="text"
                  className={`form-control bg-dark text-white ${
                    errores.vencimiento ? 'is-invalid' : ''
                  }`}
                  value={form.vencimiento}
                  onChange={(e) =>
                    setForm({ ...form, vencimiento: formatExp(e.target.value) })
                  }
                  placeholder="MM/AA"
                />
                {errores.vencimiento && (
                  <div className="invalid-feedback">{errores.vencimiento}</div>
                )}
              </div>
              <div className="col-6">
                <label className="form-label text-light small">CVV</label>
                <input
                  type="text"
                  className={`form-control bg-dark text-white ${
                    errores.cvv ? 'is-invalid' : ''
                  }`}
                  value={form.cvv}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      cvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                    })
                  }
                  placeholder="123"
                />
                {errores.cvv && <div className="invalid-feedback">{errores.cvv}</div>}
              </div>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-4">
                <label className="form-label text-light small">Cuotas</label>
                <select
                  className="form-select bg-dark text-white"
                  value={form.cuotas}
                  onChange={(e) => setForm({ ...form, cuotas: e.target.value })}
                >
                  {[1, 3, 6, 12].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'cuota' : 'cuotas'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-8">
                <label className="form-label text-light small">Dirección de envío</label>
                <input
                  type="text"
                  className={`form-control bg-dark text-white ${
                    errores.direccion ? 'is-invalid' : ''
                  }`}
                  value={form.direccion}
                  onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                />
                {errores.direccion && (
                  <div className="invalid-feedback">{errores.direccion}</div>
                )}
              </div>
            </div>

            <hr className="border-secondary" />
            <div className="d-flex justify-content-between align-items-center">
              <span className="text-secondary">Total a pagar:</span>
              <span className="text-warning fw-bold fs-4">{fmt(totalPrecio)}</span>
            </div>
          </>
        )}

        {estado === 'procesando' && (
          <div className="text-center py-5">
            <Spinner
              animation="border"
              variant="warning"
              style={{ width: '4rem', height: '4rem' }}
            />
            <h5 className="mt-4 text-warning">Procesando tu pago...</h5>
            <p className="text-secondary mb-0">Conectando con la pasarela simulada</p>
          </div>
        )}

        {estado === 'exito' && venta && (
          <div className="text-center py-2">
            <div className="sv-check-circle mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="46"
                height="46"
                fill="#fff"
                viewBox="0 0 16 16"
              >
                <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
              </svg>
            </div>

            <h4 className="text-success fw-bold mb-1">¡Pago aprobado y compra registrada!</h4>
            <p className="text-secondary small mb-4">
              Te enviamos el resumen a <span className="text-info">{venta.usuarioEmail}</span>
            </p>

            <div className="sv-receipt p-3 text-start mb-3">
              <div className="d-flex justify-content-between flex-wrap border-bottom border-secondary pb-2 mb-3">
                <div>
                  <span className="text-secondary small d-block">N° de Orden</span>
                  <span className="text-warning fw-bold fs-5">{numeroOrden}</span>
                </div>
                <div className="text-end">
                  <span className="text-secondary small d-block">Fecha</span>
                  <span className="small">
                    {new Date(venta.fecha).toLocaleString('es-CL')}
                  </span>
                </div>
              </div>

              {/* Lista de productos comprados */}
              <div className="table-responsive mb-2">
                <table className="table table-dark table-sm align-middle mb-0">
                  <thead>
                    <tr className="text-secondary small">
                      <th>Producto</th>
                      <th className="text-center">Cant.</th>
                      <th className="text-end">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {venta.detalles?.map((d, i) => (
                      <tr key={i}>
                        <td>
                          <div className="fw-semibold">{d.productoTitulo}</div>
                          <small className="text-secondary">{d.productoCodigo}</small>
                        </td>
                        <td className="text-center">{d.cantidad}</td>
                        <td className="text-end text-warning fw-semibold">
                          {fmt(d.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-top border-secondary pt-2 small">
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary">Cliente:</span>
                  <span>{venta.usuarioNombre}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary">Método de pago:</span>
                  <span>{venta.metodoPago}</span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-secondary">Dirección de envío:</span>
                  <span>{venta.direccionEnvio}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary">
                  <span className="fw-bold fs-6">Total pagado</span>
                  <span className="text-warning fw-bold fs-4">{fmt(venta.total)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {estado === 'error' && (
          <div className="text-center py-4">
            <div style={{ fontSize: '4rem' }}>❌</div>
            <h5 className="text-danger">Pago rechazado</h5>
            <p className="text-secondary mb-0">{errorMsg}</p>
          </div>
        )}
      </Modal.Body>

      <Modal.Footer className="border-secondary justify-content-between">
        {estado === 'form' && (
          <>
            <Button variant="outline-secondary" onClick={handleClose}>
              Cancelar
            </Button>
            <Button variant="warning" className="fw-bold" onClick={handlePagar}>
              Confirmar Pago
            </Button>
          </>
        )}

        {estado === 'exito' && (
          <>
            <Button variant="outline-light" onClick={seguirComprando}>
              Seguir comprando
            </Button>
            <Button variant="warning" className="fw-bold px-4" onClick={irAMisCompras}>
              Ver Mis Compras 📦 →
            </Button>
          </>
        )}

        {estado === 'error' && (
          <>
            <Button variant="outline-secondary" onClick={handleClose}>
              Cerrar
            </Button>
            <Button variant="warning" onClick={() => setEstado('form')}>
              Reintentar
            </Button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
}
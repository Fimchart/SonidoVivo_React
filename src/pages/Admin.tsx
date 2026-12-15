// src/pages/Admin.tsx
import { useState, useEffect } from 'react';
import { productoService } from '../Service/ProductoService';
import { ventaService, type VentaResponse } from '../Service/VentaService';
import type { Producto } from '../data/Producto';

interface MensajeContacto {
  id: number;
  nombreCompleto: string;
  correo: string;
  mensaje: string;
  estado?: string;
  fechaCreacion?: string;
}

const formInicial: Omit<Producto, 'id'> = {
  codigo: '',
  titulo: '',
  descripcion: '',
  descripcionLarga: '',
  especificaciones: [],
  precio: 0,
  categoria: 'Guitarras Acústicas',
  imagen: '/imagenes/productos/default.jpg',
};

function Admin() {
  const [tabActiva, setTabActiva] = useState<'productos' | 'ventas' | 'mensajes'>('productos');

  // --- Estados Productos ---
  const [productos, setProductos] = useState<Producto[]>([]);
  const [formData, setFormData] = useState<Omit<Producto, 'id'>>(formInicial);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [errores, setErrores] = useState<{ [key: string]: string }>({});
  const [cargandoProductos, setCargandoProductos] = useState(false);
  const [errorProductos, setErrorProductos] = useState('');

  // --- Estados Ventas ---
  const [ventas, setVentas] = useState<VentaResponse[]>([]);
  const [cargandoVentas, setCargandoVentas] = useState(false);
  const [errorVentas, setErrorVentas] = useState('');

  // --- Estados Mensajes ---
  const [mensajes, setMensajes] = useState<MensajeContacto[]>([]);
  const [cargandoMensajes, setCargandoMensajes] = useState(false);
  const [errorMensajes, setErrorMensajes] = useState('');
  const [mensajeSeleccionado, setMensajeSeleccionado] = useState<MensajeContacto | null>(null);

  // ==========================================
  // CARGA DE DATOS
  // ==========================================
  const cargarProductos = async () => {
    setCargandoProductos(true);
    setErrorProductos('');
    try {
      const lista = await productoService.getAll();
      setProductos(lista);
    } catch (error) {
      console.error('Error al cargar productos:', error);
      setProductos([]);
      setErrorProductos('No se pudo conectar con el catálogo de productos (puerto 8083).');
    } finally {
      setCargandoProductos(false);
    }
  };

  const cargarVentas = async () => {
    setCargandoVentas(true);
    setErrorVentas('');
    try {
      const lista = await ventaService.getAll();
      setVentas(lista);
    } catch (error) {
      console.error('Error al cargar ventas:', error);
      setVentas([]);
      setErrorVentas('No se pudieron cargar las ventas desde el servidor (puerto 8084).');
    } finally {
      setCargandoVentas(false);
    }
  };

  const cargarMensajes = async () => {
    setCargandoMensajes(true);
    setErrorMensajes('');
    try {
      const respuesta = await fetch('http://localhost:8082/api/mensajes');
      if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status}`);
      }
      const datos = await respuesta.json();
      setMensajes(Array.isArray(datos) ? datos : []);
    } catch (error) {
      console.error('Error al cargar mensajes:', error);
      setMensajes([]);
      setErrorMensajes('No se pudieron cargar los mensajes desde el servidor (puerto 8082).');
    } finally {
      setCargandoMensajes(false);
    }
  };

  useEffect(() => {
    cargarProductos();
    cargarMensajes();
  }, []);

  // ==========================================
  // ACCIONES DE VENTAS
  // ==========================================
  const cambiarEstadoVenta = async (id: number, nuevoEstado: string) => {
    try {
      const actualizada = await ventaService.actualizarEstado(id, nuevoEstado);
      setVentas((prev) => prev.map((v) => (v.id === id ? actualizada : v)));
    } catch (error) {
      console.error('Error al actualizar estado de venta:', error);
      alert('No se pudo actualizar el estado de la venta.');
    }
  };

  // ==========================================
  // ACCIONES DE MENSAJES
  // ==========================================
  const abrirMensaje = async (msg: MensajeContacto) => {
    setMensajeSeleccionado(msg);

    if ((msg.estado || 'PENDIENTE') === 'PENDIENTE') {
      try {
        const respuesta = await fetch(`http://localhost:8082/api/mensajes/${msg.id}/visto`, {
          method: 'PUT',
        });

        if (respuesta.ok) {
          const actualizado: MensajeContacto = await respuesta.json();
          const nuevoEstado = actualizado.estado || 'VISTO';

          setMensajes((prev) =>
            prev.map((m) => (m.id === msg.id ? { ...m, estado: nuevoEstado } : m))
          );
          setMensajeSeleccionado((prev) =>
            prev && prev.id === msg.id ? { ...prev, estado: nuevoEstado } : prev
          );
        }
      } catch (error) {
        console.error('Error al marcar mensaje como visto:', error);
      }
    }
  };

  const eliminarMensaje = async (id: number) => {
    if (!window.confirm('¿Estás seguro de eliminar este mensaje?')) return;

    try {
      const respuesta = await fetch(`http://localhost:8082/api/mensajes/${id}`, {
        method: 'DELETE',
      });

      if (respuesta.ok) {
        setMensajes((prev) => prev.filter((m) => m.id !== id));
        if (mensajeSeleccionado?.id === id) {
          setMensajeSeleccionado(null);
        }
      }
    } catch (error) {
      console.error('Error al eliminar mensaje:', error);
      alert('No se pudo eliminar el mensaje.');
    }
  };

  // ==========================================
  // ACCIONES DE PRODUCTOS
  // ==========================================
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'precio' ? Number(value) : value,
    }));
    if (errores[name]) {
      setErrores((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validarFormulario = () => {
    const nuevosErrores: { [key: string]: string } = {};

    if (!formData.codigo.trim()) nuevosErrores.codigo = 'El código es obligatorio.';
    if (!formData.titulo.trim()) nuevosErrores.titulo = 'El título es obligatorio.';
    if (!formData.descripcion.trim()) nuevosErrores.descripcion = 'La descripción es obligatoria.';
    if (formData.precio <= 0) nuevosErrores.precio = 'El precio debe ser mayor a 0.';

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    try {
      if (editandoId !== null) {
        await productoService.update(editandoId, formData);
        setEditandoId(null);
        alert('Producto actualizado correctamente');
      } else {
        await productoService.create(formData);
        alert('Producto creado correctamente');
      }

      setFormData(formInicial);
      await cargarProductos();
    } catch (error) {
      console.error('Error al guardar producto:', error);
      alert(error instanceof Error ? error.message : 'No se pudo guardar el producto.');
    }
  };

  const handleEdit = (prod: Producto) => {
    setFormData({
      codigo: prod.codigo,
      titulo: prod.titulo,
      descripcion: prod.descripcion,
      descripcionLarga: prod.descripcionLarga ?? '',
      especificaciones: prod.especificaciones ?? [],
      precio: prod.precio,
      categoria: prod.categoria,
      imagen: prod.imagen,
    });
    setEditandoId(prod.id);
    setErrores({});
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Estás seguro de eliminar este producto?')) return;

    try {
      const eliminado = await productoService.delete(id);
      if (!eliminado) {
        alert('El producto no existía o ya fue eliminado.');
      }
      await cargarProductos();
      if (editandoId === id) {
        setEditandoId(null);
        setFormData(formInicial);
      }
    } catch (error) {
      console.error('Error al eliminar producto:', error);
      alert(error instanceof Error ? error.message : 'No se pudo eliminar el producto.');
    }
  };

  const badgeEstadoVenta = (estado: string) => {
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

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="container mt-4 pb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <h1 className="text-white mb-0">Panel de Administración</h1>

        <div className="btn-group flex-wrap" role="group">
          <button
            type="button"
            className={`btn ${tabActiva === 'productos' ? 'btn-primary' : 'btn-outline-light'}`}
            onClick={() => {
              setTabActiva('productos');
              cargarProductos();
            }}
          >
            Productos ({productos.length})
          </button>

          <button
            type="button"
            className={`btn ${tabActiva === 'ventas' ? 'btn-primary' : 'btn-outline-light'}`}
            onClick={() => {
              setTabActiva('ventas');
              cargarVentas();
            }}
          >
            Ventas ({ventas.length})
          </button>

          <button
            type="button"
            className={`btn ${tabActiva === 'mensajes' ? 'btn-primary' : 'btn-outline-light'}`}
            onClick={() => {
              setTabActiva('mensajes');
              cargarMensajes();
            }}
          >
            Mensajes de Contacto ({mensajes.length})
          </button>
        </div>
      </div>

      {/* ========================================== */}
      {/* TAB PRODUCTOS                              */}
      {/* ========================================== */}
      {tabActiva === 'productos' && (
        <>
          {errorProductos && <div className="alert alert-danger">{errorProductos}</div>}

          <div className="row">
            <div className="col-md-4 mb-4">
              <div className="bg-dark p-4 rounded border border-secondary">
                <h3 className="text-white mb-3">
                  {editandoId ? 'Editar Producto' : 'Nuevo Producto'}
                </h3>
                <form onSubmit={handleSubmit} noValidate>
                  <div className="mb-3">
                    <label className="form-label text-light">Código</label>
                    <input
                      type="text"
                      className={`form-control ${errores.codigo ? 'is-invalid' : ''}`}
                      name="codigo"
                      value={formData.codigo}
                      onChange={handleChange}
                    />
                    {errores.codigo && <div className="invalid-feedback">{errores.codigo}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-light">Título</label>
                    <input
                      type="text"
                      className={`form-control ${errores.titulo ? 'is-invalid' : ''}`}
                      name="titulo"
                      value={formData.titulo}
                      onChange={handleChange}
                    />
                    {errores.titulo && <div className="invalid-feedback">{errores.titulo}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-light">Descripción</label>
                    <textarea
                      className={`form-control ${errores.descripcion ? 'is-invalid' : ''}`}
                      name="descripcion"
                      value={formData.descripcion}
                      onChange={handleChange}
                      rows={2}
                    />
                    {errores.descripcion && (
                      <div className="invalid-feedback">{errores.descripcion}</div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-light">Precio</label>
                    <input
                      type="number"
                      className={`form-control ${errores.precio ? 'is-invalid' : ''}`}
                      name="precio"
                      value={formData.precio}
                      onChange={handleChange}
                      min="0"
                    />
                    {errores.precio && <div className="invalid-feedback">{errores.precio}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-light">Categoría</label>
                    <select
                      className="form-select"
                      name="categoria"
                      value={formData.categoria}
                      onChange={handleChange}
                    >
                      <option value="Guitarras Acústicas">Guitarras Acústicas</option>
                      <option value="Guitarras Eléctricas">Guitarras Eléctricas</option>
                      <option value="Bajos">Bajos</option>
                      <option value="Baterías">Baterías</option>
                      <option value="Teclados">Teclados</option>
                      <option value="Amplificadores">Amplificadores</option>
                      <option value="Micrófonos">Micrófonos</option>
                      <option value="Pedales">Pedales</option>
                      <option value="Accesorios">Accesorios</option>
                      <option value="Estudio">Estudio</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-light">Ruta de Imagen</label>
                    <input
                      type="text"
                      className="form-control"
                      name="imagen"
                      value={formData.imagen}
                      onChange={handleChange}
                    />
                  </div>

                  <button type="submit" className="btn btn-primary w-100 mb-2">
                    {editandoId ? 'Guardar Cambios' : 'Crear Producto'}
                  </button>

                  {editandoId && (
                    <button
                      type="button"
                      className="btn btn-secondary w-100"
                      onClick={() => {
                        setEditandoId(null);
                        setFormData(formInicial);
                        setErrores({});
                      }}
                    >
                      Cancelar Edición
                    </button>
                  )}
                </form>
              </div>
            </div>

            <div className="col-md-8">
              <div className="bg-dark p-4 rounded border border-secondary">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h3 className="text-white mb-0">Lista de Productos ({productos.length})</h3>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-light"
                    onClick={cargarProductos}
                    disabled={cargandoProductos}
                  >
                    {cargandoProductos ? 'Actualizando...' : 'Actualizar'}
                  </button>
                </div>

                {cargandoProductos && productos.length === 0 ? (
                  <p className="text-secondary mb-0">Cargando productos...</p>
                ) : productos.length === 0 ? (
                  <p className="text-secondary mb-0">No hay productos registrados.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-dark table-hover">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Código</th>
                          <th>Título</th>
                          <th>Precio</th>
                          <th>Categoría</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productos.map((prod) => (
                          <tr key={prod.id}>
                            <td>{prod.id}</td>
                            <td>{prod.codigo}</td>
                            <td>{prod.titulo}</td>
                            <td>${Number(prod.precio).toLocaleString('es-CL')}</td>
                            <td>{prod.categoria}</td>
                            <td>
                              <button
                                className="btn btn-sm btn-warning me-2"
                                onClick={() => handleEdit(prod)}
                              >
                                Editar
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => handleDelete(prod.id)}
                              >
                                Eliminar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ========================================== */}
      {/* TAB VENTAS                                 */}
      {/* ========================================== */}
      {tabActiva === 'ventas' && (
        <div className="bg-dark p-4 rounded border border-secondary">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3 className="text-white mb-0">Ventas Registradas ({ventas.length})</h3>
            <button
              type="button"
              className="btn btn-sm btn-outline-light"
              onClick={cargarVentas}
              disabled={cargandoVentas}
            >
              {cargandoVentas ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>

          {errorVentas && <div className="alert alert-danger py-2">{errorVentas}</div>}

          {cargandoVentas && ventas.length === 0 ? (
            <p className="text-secondary mb-0">Cargando ventas...</p>
          ) : ventas.length === 0 && !errorVentas ? (
            <p className="text-secondary mb-0">Aún no hay ventas registradas.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-dark table-hover align-middle">
                <thead>
                  <tr>
                    <th>Orden</th>
                    <th>Fecha</th>
                    <th>ID Usuario</th>
                    <th>Cliente</th>
                    <th>Productos</th>
                    <th>Pago / Envío</th>
                    <th className="text-end">Total</th>
                    <th>Estado</th>
                    <th>Cambiar Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {ventas.map((v) => (
                    <tr key={v.id}>
                      <td className="text-warning fw-bold">
                        SV-{String(v.id).padStart(6, '0')}
                      </td>
                      <td>
                        <small>{new Date(v.fecha).toLocaleString('es-CL')}</small>
                      </td>
                      <td>
                        {v.usuarioId != null ? (
                          <span className="badge bg-secondary">#{v.usuarioId}</span>
                        ) : (
                          <span className="text-danger">Sin ID</span>
                        )}
                      </td>
                      <td>
                        <div className="fw-semibold">{v.usuarioNombre}</div>
                        <small className="text-info">{v.usuarioEmail}</small>
                      </td>
                      <td>
                        <small>
                          {v.detalles && v.detalles.length > 0 ? (
                            v.detalles.map((d, i) => (
                              <div key={i}>
                                {d.cantidad} × {d.productoTitulo}{' '}
                                <span className="text-secondary">({d.productoCodigo})</span>
                              </div>
                            ))
                          ) : (
                            <span className="text-secondary">Sin detalle</span>
                          )}
                        </small>
                      </td>
                      <td>
                        <small className="d-block">{v.metodoPago || '—'}</small>
                        <small className="text-secondary">{v.direccionEnvio || '—'}</small>
                      </td>
                      <td className="text-end text-warning fw-bold">
                        ${Number(v.total).toLocaleString('es-CL')}
                      </td>
                      <td>
                        <span className={`badge ${badgeEstadoVenta(v.estado)}`}>
                          {v.estado}
                        </span>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm bg-dark text-white border-secondary"
                          value={v.estado}
                          onChange={(e) => cambiarEstadoVenta(v.id, e.target.value)}
                        >
                          <option value="COMPLETADA">COMPLETADA</option>
                          <option value="ENVIADO">ENVIADO</option>
                          <option value="ENTREGADO">ENTREGADO</option>
                          <option value="ANULADA">ANULADA</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* TAB MENSAJES                               */}
      {/* ========================================== */}
      {tabActiva === 'mensajes' && (
        <div className="bg-dark p-4 rounded border border-secondary">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3 className="text-white mb-0">Contactos Recibidos ({mensajes.length})</h3>
            <button
              type="button"
              className="btn btn-sm btn-outline-light"
              onClick={cargarMensajes}
              disabled={cargandoMensajes}
            >
              {cargandoMensajes ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>

          {errorMensajes && <div className="alert alert-danger py-2">{errorMensajes}</div>}

          {!cargandoMensajes && !errorMensajes && mensajes.length === 0 ? (
            <p className="text-secondary mb-0">Aún no hay mensajes registrados.</p>
          ) : (
            <div className="row g-3">
              {mensajes.map((msg) => {
                const esVisto = msg.estado === 'VISTO';
                return (
                  <div className="col-md-6" key={msg.id}>
                    <div
                      onClick={() => abrirMensaje(msg)}
                      className="p-3 rounded border border-secondary h-100 d-flex flex-column justify-content-between"
                      style={{ backgroundColor: '#16161a', cursor: 'pointer' }}
                    >
                      <div>
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <div>
                            <h5 className="text-white mb-0">{msg.nombreCompleto}</h5>
                            <small className="text-info">{msg.correo}</small>
                          </div>
                          <span
                            className={`badge ${esVisto ? 'bg-success' : 'bg-warning text-dark'}`}
                          >
                            {msg.estado || 'PENDIENTE'}
                          </span>
                        </div>
                        <p className="text-light mt-2 mb-3 text-truncate">{msg.mensaje}</p>
                      </div>

                      <div className="d-flex justify-content-between align-items-center border-top border-secondary pt-2">
                        <small className="text-secondary">
                          {msg.fechaCreacion ? `Recibido: ${String(msg.fechaCreacion)}` : ''}
                        </small>
                        <small className="text-primary">Clic para leer</small>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL MENSAJE                              */}
      {/* ========================================== */}
      {mensajeSeleccionado && (
        <div
          className="modal show d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}
          onClick={() => setMensajeSeleccionado(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content bg-dark text-white border border-secondary">
              <div className="modal-header border-secondary">
                <div>
                  <h5 className="modal-title mb-0">{mensajeSeleccionado.nombreCompleto}</h5>
                  <a
                    href={`mailto:${mensajeSeleccionado.correo}`}
                    className="text-info small text-decoration-none"
                  >
                    {mensajeSeleccionado.correo}
                  </a>
                </div>
                <span
                  className={`badge ms-auto me-3 ${
                    mensajeSeleccionado.estado === 'VISTO'
                      ? 'bg-success'
                      : 'bg-warning text-dark'
                  }`}
                >
                  {mensajeSeleccionado.estado || 'PENDIENTE'}
                </span>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setMensajeSeleccionado(null)}
                />
              </div>

              <div className="modal-body">
                <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                  {mensajeSeleccionado.mensaje}
                </p>
              </div>

              <div className="modal-footer border-secondary justify-content-between">
                <small className="text-secondary">
                  {mensajeSeleccionado.fechaCreacion
                    ? `Recibido: ${String(mensajeSeleccionado.fechaCreacion)}`
                    : ''}
                </small>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => eliminarMensaje(mensajeSeleccionado.id)}
                  >
                    Eliminar
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => setMensajeSeleccionado(null)}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
import { getUser, esPersonal } from '../utils/session';

export const EVENTO_SESION_EXPIRADA = 'educapro:sesion-expirada';

// =====================================================================
// El frontend SOLO conoce el API Gateway (puerto 8080) y CODIGOS ANONIMOS.
// Cada operacion es un codigo opaco (C001, C044...) + un verbo HTTP.
// El navegador nunca ve nombres de microservicios ni de operaciones:
// el gateway traduce cada codigo al microservicio y a la ruta real.
// =====================================================================
export const GATEWAY = 'http://localhost:8080/api/v1';

/** URL de un codigo del gateway, con sus parametros de ruta: ep('C011', 7) -> .../C011/7 */
export const ep = (codigo, ...params) =>
  [`${GATEWAY}/${codigo}`, ...params.map((p) => encodeURIComponent(p))].join('/');

const getToken = () => {
  try {
    const tokenDirecto = localStorage.getItem('educapro_token');
    if (tokenDirecto) return tokenDirecto;
    const savedUser = localStorage.getItem('educapro_user');
    if (savedUser) return JSON.parse(savedUser)?.token || '';
  } catch {
    return '';
  }
  return '';
};

const authHeaders = (extra = {}) => {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra
  };
};

// fetch que cierra la sesion si el backend responde 401 (token vencido o invalido)
const fetchAuth = async (url, opts) => {
  const res = await fetch(url, opts);
  if (res.status === 401 && getToken()) {
    localStorage.removeItem('educapro_token');
    localStorage.removeItem('educapro_user');
    window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
  }
  return res;
};

// Lee el mensaje de error que envia el backend (400 / 403 / 409 / 503 ...)
const mensajeError = async (res, porDefecto) => {
  const data = await res.json().catch(() => null);
  if (data?.mensaje) return data.mensaje;
  if (res.status === 403) return 'No tienes permisos para esta acción';
  if (res.status === 503) return 'Servicio no disponible, intenta más tarde';
  return porDefecto;
};

/**
 * Peticion REST generica a traves del gateway.
 * method: GET | POST | PUT | DELETE. Devuelve el JSON, o null si la respuesta es 204 (DELETE).
 */
export const peticion = async (method, url, body, errorPorDefecto = 'Error al comunicarse con el servidor') => {
  const res = await fetchAuth(url, {
    method,
    headers: authHeaders(),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  if (!res.ok) throw new Error(await mensajeError(res, errorPorDefecto));
  if (res.status === 204) return null;
  const texto = await res.text();
  return texto ? JSON.parse(texto) : null;
};

// =====================================================================
// USUARIOS Y SESION
// =====================================================================
export const refrescarToken = async () => {
  const res = await fetchAuth(ep('C002'), { method: 'POST', headers: authHeaders() });
  if (!res.ok) throw new Error('No se pudo renovar la sesión');
  const data = await res.json();
  if (data.token) localStorage.setItem('educapro_token', data.token);
};

export const loginUsuarioBackend = async ({ email, password }) => {
  const res = await fetchAuth(ep('C001'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim().toLowerCase(), password })
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.mensaje || 'Credenciales inválidas o usuario inactivo');
  }

  const data = await res.json();
  const u = data.usuario || data;
  return {
    ...u,
    idUsuario: u.idUsuario ?? data.idUsuario,
    nombreReal: u.nombre,
    apellido: u.apellido,
    nombre: `${u.nombre || ''} ${u.apellido || ''}`.trim() || u.email,
    rol: (u.rol || data.rol || 'ESTUDIANTE').toUpperCase(),
    token: data.token || ''
  };
};

export const registrarUsuarioBackend = async (formData) => {
  const payload = {
    rut: formData.rut.trim(),
    nombre: formData.nombre.trim(),
    apellido: formData.apellido.trim(),
    email: formData.email.trim().toLowerCase(),
    password: formData.password
  };

  const res = await fetchAuth(ep('C012'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    throw new Error(await mensajeError(res, 'No se pudo registrar el usuario (verifica si el RUT o correo ya existen).'));
  }

  return loginUsuarioBackend({ email: payload.email, password: payload.password });
};

// CRUD de usuarios del sistema (ADMIN)
export const listarUsuarios = () => peticion('GET', ep('C010'), undefined, 'Error al obtener usuarios');
export const listarUsuariosPorRol = (rol) => peticion('GET', ep('C016', rol), undefined, 'Error al obtener usuarios');
export const obtenerUsuario = (id) => peticion('GET', ep('C011', id), undefined, 'Error al obtener el usuario');
export const crearUsuarioAdmin = (usuario) => peticion('POST', ep('C013'), usuario, 'Error al crear el usuario');
export const actualizarUsuario = (id, usuario) => peticion('PUT', ep('C014', id), usuario, 'Error al actualizar el usuario');
export const eliminarUsuario = (id) => peticion('DELETE', ep('C015', id), undefined, 'Error al eliminar el usuario');
export const listarDocentes = () => peticion('GET', ep('C030'), undefined, 'Error al obtener docentes');

// =====================================================================
// CATALOGO DE CURSOS
// =====================================================================
export const AREAS = ['Tecnología', 'Diseño', 'Marketing', 'Oficios Técnicos', 'Administración'];

const IMAGENES_POR_AREA = {
  'Tecnología': 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=500&auto=format&fit=crop',
  'Diseño': 'https://images.unsplash.com/photo-1626785774573-4b799315345d?q=80&w=500&auto=format&fit=crop',
  'Marketing': 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=500&auto=format&fit=crop',
  'Oficios Técnicos': 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=500&auto=format&fit=crop',
  'Administración': 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=500&auto=format&fit=crop'
};

export const mapCursoFromBackend = (c, docentesPorId = {}) => {
  // Compatibilidad con cursos antiguos que guardaban "Area | 40 horas | Prof. X" en la descripcion
  const partes = (c.descripcion || '').split('|').map((p) => p.trim());
  const areaAntigua = partes.find((p) => IMAGENES_POR_AREA[p]);
  const horasAntiguas = partes.find((p) => /\d+\s*horas/i.test(p));
  const profAntiguo = partes.find((p) => /^Prof\./i.test(p));

  const area = c.area || areaAntigua || 'Tecnología';
  const docente = docentesPorId[c.idDocente];

  return {
    id: c.codigo || `CRS00${c.idCurso}`,
    idNumerico: c.idCurso,
    codigo: c.codigo || `CRS00${c.idCurso}`,
    nombre: c.nombre,
    descripcion: c.descripcion || 'Programa de capacitación técnica y profesional EducaPro.',
    area,
    duracion: c.duracionHoras || (horasAntiguas ? Number(horasAntiguas.replace(/\D/g, '')) : 40),
    precio: Number(c.precio || 0),
    capacidadMax: c.cupoMaximo || 25,
    idDocente: c.idDocente ?? null,
    profesor: docente ? `${docente.nombre} ${docente.apellido}` : (profAntiguo ? profAntiguo.replace(/^Prof\.\s*/i, '') : 'Docente por asignar'),
    idEstado: c.idEstado ?? 1,
    activo: (c.idEstado ?? 1) === 1,
    imagen: IMAGENES_POR_AREA[area] || IMAGENES_POR_AREA['Tecnología']
  };
};

export const mapCursoToBackend = (curso) => ({
  codigo: curso.codigo,
  nombre: curso.nombre.trim(),
  descripcion: (curso.descripcion || '').trim(),
  area: curso.area,
  duracionHoras: Number(curso.duracion),
  precio: Number(curso.precio),
  cupoMaximo: Number(curso.capacidadMax),
  idDocente: curso.idDocente ? Number(curso.idDocente) : null,
  idEstado: curso.activo === false ? 0 : 1
});

export const fetchCursosBackend = async () => {
  const [lista, docentes] = await Promise.all([
    peticion('GET', ep('C020'), undefined, 'Error al obtener cursos'),
    listarDocentes().catch(() => [])
  ]);
  const docentesPorId = Object.fromEntries((docentes || []).map((d) => [d.idUsuario, d]));
  return (lista || []).map((c) => mapCursoFromBackend(c, docentesPorId));
};

export const crearCursoBackend = async (curso) =>
  mapCursoFromBackend(await peticion('POST', ep('C022'), mapCursoToBackend(curso), 'Error al crear curso (requiere rol ADMIN)'));

export const actualizarCursoBackend = async (idNumerico, curso) =>
  mapCursoFromBackend(await peticion('PUT', ep('C023', idNumerico), mapCursoToBackend(curso), 'Error al actualizar curso'));

export const eliminarCursoBackend = (idNumerico) =>
  peticion('DELETE', ep('C024', idNumerico), undefined, 'Error al eliminar curso');

// =====================================================================
// MATRICULAS = VENTAS
// =====================================================================
export const ESTADOS = {
  1: { texto: 'Matriculado', codigo: 'EST001', color: '#3b82f6' },
  2: { texto: 'En curso', codigo: 'EST002', color: '#eab308' },
  3: { texto: 'Aprobado', codigo: 'EST003', color: '#22c55e' },
  4: { texto: 'Reprobado', codigo: 'EST004', color: '#ef4444' },
  5: { texto: 'Certificado', codigo: 'EST005', color: '#a855f7' },
  6: { texto: 'Anulado', codigo: 'EST006', color: '#6b7280' }
};

export const METODOS_PAGO = ['Efectivo', 'Débito', 'Crédito', 'Transferencia'];

export const fetchInscripcionesBackend = () =>
  peticion('GET', ep(esPersonal(getUser()) ? 'C040' : 'C041'), undefined, 'Error al obtener inscripciones');

export const listarMatriculasDeCurso = (idCurso) =>
  peticion('GET', ep('C042', idCurso), undefined, 'Error al obtener las matrículas del curso');

export const cuposDeCurso = (idCurso) =>
  peticion('GET', ep('C043', idCurso), undefined, 'Error al consultar cupos');

/** Venta: el backend valida cupo y curso activo, cobra el precio vigente del curso y registra el pago. */
export const crearInscripcionBackend = ({ idEstudiante, idCurso, metodoPago }) =>
  peticion('POST', ep('C044'), { idEstudiante, idCurso, metodoPago }, 'Error al registrar inscripción');

export const actualizarMatricula = (id, datos) =>
  peticion('PUT', ep('C045', id), datos, 'Error al actualizar la matrícula');

/** Devolucion: anula la matricula y calcula el reembolso (100% Matriculado, 50% En curso, 0% si el efectivo no se pago). */
export const anularMatricula = (idInscripcion, motivo) =>
  peticion('POST', ep('C062'), { idInscripcion, motivo }, 'Error al anular la matrícula');

/** Solicitud de recuperacion de un curso Reprobado (flujo del caso). */
export const solicitarRecuperacion = (idInscripcion, motivo) =>
  peticion('POST', ep('C102'), { idInscripcion, motivo }, 'Error al solicitar la recuperación');

export const eliminarMatricula = (id) =>
  peticion('DELETE', ep('C046', id), undefined, 'Error al eliminar la matrícula');

// =====================================================================
// CALIFICACIONES
// =====================================================================
export const fetchCalificacionesBackend = () =>
  peticion('GET', ep(esPersonal(getUser()) ? 'C070' : 'C071'), undefined, 'Error al obtener calificaciones');

export const crearNotas = (idInscripcion, { nota1, nota2, nota3 }) =>
  peticion('POST', ep('C072'), { idInscripcion, nota1, nota2, nota3 }, 'Error al registrar las notas');

export const actualizarNotas = (idCalificacion, { nota1, nota2, nota3 }) =>
  peticion('PUT', ep('C073', idCalificacion), { nota1, nota2, nota3 }, 'Error al actualizar las notas');

export const eliminarNotas = (idCalificacion) =>
  peticion('DELETE', ep('C074', idCalificacion), undefined, 'Error al eliminar las notas');

// =====================================================================
// ASISTENCIA
// =====================================================================
export const fetchAsistenciaBackend = () =>
  peticion('GET', ep(esPersonal(getUser()) ? 'C080' : 'C081'), undefined, 'Error al obtener asistencia');

export const registrarAsistencia = (idInscripcion, fecha, presente) =>
  peticion('POST', ep('C082'), { idInscripcion, fecha, presente }, 'Error al registrar asistencia');

export const actualizarAsistencia = (idAsistencia, datos) =>
  peticion('PUT', ep('C083', idAsistencia), datos, 'Error al actualizar asistencia');

export const eliminarAsistencia = (idAsistencia) =>
  peticion('DELETE', ep('C084', idAsistencia), undefined, 'Error al eliminar asistencia');

// =====================================================================
// CERTIFICADOS
// =====================================================================
export const fetchCertificadosBackend = () =>
  peticion('GET', ep(esPersonal(getUser()) ? 'C090' : 'C091'), undefined, 'Error al obtener certificados');

export const emitirCertificado = (idInscripcion) =>
  peticion('POST', ep('C093'), { idInscripcion }, 'Error al emitir el certificado');

/** Reemitir: el backend genera un nuevo codigo de verificacion (PUT). */
export const reemitirCertificado = (idCertificado) =>
  peticion('PUT', ep('C095', idCertificado), {}, 'Error al reemitir el certificado');

/** Revocar: elimina el certificado y la matricula vuelve a Aprobado (DELETE). */
export const eliminarCertificado = (idCertificado) =>
  peticion('DELETE', ep('C094', idCertificado), undefined, 'Error al eliminar el certificado');

// =====================================================================
// PAGOS (efectivo pendiente hasta pagar en sucursal)
// =====================================================================
export const ESTADOS_PAGO = {
  PAGADO: { texto: 'Pagado', color: 'success' },
  PENDIENTE: { texto: 'Pendiente (sucursal)', color: 'warning' },
  REEMBOLSADO: { texto: 'Reembolsado', color: 'secondary' },
  ANULADO: { texto: 'Anulado', color: 'secondary' }
};

export const listarPagos = () => peticion('GET', ep('C050'), undefined, 'Error al obtener los pagos');
export const misPagos = () => peticion('GET', ep('C051'), undefined, 'Error al obtener tus pagos');
export const confirmarPago = (idPago) => peticion('PUT', ep('C052', idPago), undefined, 'Error al confirmar el pago');

// =====================================================================
// RECUPERACIONES (cursos reprobados)
// =====================================================================
export const listarRecuperaciones = () =>
  peticion('GET', ep(esPersonal(getUser()) ? 'C100' : 'C101'), undefined, 'Error al obtener las solicitudes de recuperación');
export const aprobarRecuperacion = (idRecuperacion, observacion) =>
  peticion('PUT', ep('C103', idRecuperacion), { observacion }, 'Error al aprobar la recuperación');
export const rechazarRecuperacion = (idRecuperacion, observacion) =>
  peticion('PUT', ep('C104', idRecuperacion), { observacion }, 'Error al rechazar la recuperación');

// =====================================================================
// DOCENTES (carga academica y asignacion de cursos)
// =====================================================================
export const obtenerCargaDocente = () => peticion('GET', ep('C031'), undefined, 'Error al obtener la carga académica');
export const asignarCursoDocente = (idDocente, idCurso) =>
  peticion('PUT', ep('C033', idDocente, idCurso), undefined, 'Error al asignar el curso');
export const quitarCursoDocente = (idDocente, idCurso) =>
  peticion('DELETE', ep('C034', idDocente, idCurso), undefined, 'Error al quitar el curso');

// =====================================================================
// REPORTES (ventas y rendimiento)
// =====================================================================
export const obtenerReporte = ({ desde, hasta } = {}) => {
  const params = new URLSearchParams();
  if (desde) params.set('desde', desde);
  if (hasta) params.set('hasta', hasta);
  const qs = params.toString();
  return peticion('GET', `${ep('C110')}${qs ? `?${qs}` : ''}`, undefined, 'Error al obtener el reporte');
};

// Utilidades de formato
export const formatoCLP = (n) => `$${Math.round(Number(n || 0)).toLocaleString('es-CL')}`;
export const hoyISO = () => {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
};

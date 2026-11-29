import { getUser, esPersonal } from '../utils/session';

export const EVENTO_SESION_EXPIRADA = 'educapro:sesion-expirada';

const API_USUARIOS = 'http://localhost:8081/api/v1/usuarios';
const API_CURSOS = 'http://localhost:8082/api/v1/cursos';
const API_ACADEMICO = 'http://localhost:8083/api/v1';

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

// Lee el mensaje de error que envia el backend (400 / 403 / 409 ...)
const mensajeError = async (res, porDefecto) => {
  const data = await res.json().catch(() => null);
  return data?.mensaje || (res.status === 403 ? 'No tienes permisos para esta acción' : porDefecto);
};

// Renueva el token JWT (el backend valida el token vigente y emite uno nuevo)
export const refrescarToken = async () => {
  const res = await fetchAuth(`${API_USUARIOS}/refresh`, { method: 'POST', headers: authHeaders() });
  if (!res.ok) throw new Error('No se pudo renovar la sesión');
  const data = await res.json();
  if (data.token) localStorage.setItem('educapro_token', data.token);
};

// --- MS-USUARIOS (8081) ---
export const loginUsuarioBackend = async ({ email, password }) => {
  const res = await fetchAuth(`${API_USUARIOS}/login`, {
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
    password: formData.password,
    rol: 'ESTUDIANTE',
    idEstado: 1
  };

  const res = await fetchAuth(API_USUARIOS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    throw new Error(await mensajeError(res, 'No se pudo registrar el usuario (verifica si el RUT o correo ya existen).'));
  }

  return loginUsuarioBackend({ email: payload.email, password: payload.password });
};

// --- MS-CURSOS (8082) ---
const IMAGENES_POR_AREA = {
  'Tecnología': 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=500&auto=format&fit=crop',
  'Diseño': 'https://images.unsplash.com/photo-1626785774573-4b799315345d?q=80&w=500&auto=format&fit=crop',
  'Marketing': 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=500&auto=format&fit=crop',
  'Oficios Técnicos': 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=500&auto=format&fit=crop',
  'Administración': 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=500&auto=format&fit=crop'
};

const mapCursoFromBackend = (c) => {
  const partes = (c.descripcion || '').split('|').map((p) => p.trim());
  const area = partes.find((p) => IMAGENES_POR_AREA[p]) || 'Tecnología';
  const horasPart = partes.find((p) => /\d+\s*horas/i.test(p));
  const profPart = partes.find((p) => /^Prof\./i.test(p));

  return {
    id: c.codigo || `CRS00${c.idCurso}`,
    idNumerico: c.idCurso,
    codigo: c.codigo || `CRS00${c.idCurso}`,
    nombre: c.nombre,
    descripcion: c.descripcion || 'Programa de capacitación técnica y profesional EducaPro.',
    area,
    duracion: horasPart ? Number(horasPart.replace(/\D/g, '')) : 40,
    precio: Number(c.precio || 0),
    capacidadMax: c.cupoMaximo || 25,
    profesor: profPart ? profPart.replace(/^Prof\.\s*/i, '') : 'Docente Asignado',
    estado: c.idEstado === 1 ? 'Matriculado' : 'En curso',
    imagen: IMAGENES_POR_AREA[area]
  };
};

const mapCursoToBackend = (curso) => ({
  codigo: curso.codigo,
  nombre: curso.nombre,
  descripcion: `${curso.area || 'Tecnología'} | ${curso.duracion || 40} horas | Prof. ${curso.profesor || 'Docente Asignado'}`,
  precio: Number(curso.precio),
  cupoMaximo: Number(curso.capacidadMax || 25),
  idDocente: 2,
  idEstado: 1
});

export const fetchCursosBackend = async () => {
  const res = await fetchAuth(API_CURSOS);
  if (!res.ok) throw new Error('Error al obtener cursos');
  const lista = await res.json();
  return lista.map(mapCursoFromBackend);
};

export const crearCursoBackend = async (curso) => {
  const res = await fetchAuth(API_CURSOS, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(mapCursoToBackend(curso))
  });
  if (!res.ok) throw new Error('Error al crear curso (requiere rol ADMIN)');
  return mapCursoFromBackend(await res.json());
};

export const actualizarCursoBackend = async (idNumerico, curso) => {
  const res = await fetchAuth(`${API_CURSOS}/${idNumerico}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(mapCursoToBackend(curso))
  });
  if (!res.ok) throw new Error('Error al actualizar curso');
  return mapCursoFromBackend(await res.json());
};

export const eliminarCursoBackend = async (idNumerico) => {
  const res = await fetchAuth(`${API_CURSOS}/${idNumerico}`, {
    method: 'DELETE',
    headers: authHeaders()
  });
  if (!res.ok) throw new Error('Error al eliminar curso');
};

// --- MS-ACADEMICO (8083) ---
export const fetchInscripcionesBackend = async () => {
  const res = await fetchAuth(`${API_ACADEMICO}/inscripciones${esPersonal(getUser()) ? '' : '/mis'}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Error al obtener inscripciones');
  return res.json();
};

export const crearInscripcionBackend = async ({ idEstudiante, idCurso, montoPagado }) => {
  const res = await fetchAuth(`${API_ACADEMICO}/inscripciones`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      idEstudiante,
      idCurso,
      montoPagado: Number(montoPagado || 0),
      idEstado: 1
    })
  });
  if (!res.ok) throw new Error(await mensajeError(res, 'Error al registrar inscripción'));
  return res.json();
};

export const fetchCalificacionesBackend = async () => {
  const res = await fetchAuth(`${API_ACADEMICO}/calificaciones${esPersonal(getUser()) ? '' : '/mis'}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Error al obtener calificaciones');
  return res.json();
};

export const fetchAsistenciaBackend = async () => {
  const res = await fetchAuth(`${API_ACADEMICO}/asistencia${esPersonal(getUser()) ? '' : '/mis'}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Error al obtener asistencia');
  return res.json();
};

export const fetchCertificadosBackend = async () => {
  const res = await fetchAuth(`${API_ACADEMICO}/certificados${esPersonal(getUser()) ? '' : '/mis'}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Error al obtener certificados');
  return res.json();
};
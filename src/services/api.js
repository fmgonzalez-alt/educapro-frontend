import { cursosIniciales } from '../data/db';

const API_USUARIOS = 'http://localhost:8081/api';
const API_CURSOS = 'http://localhost:8082/api';
const API_ACADEMICO = 'http://localhost:8083/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('educapro_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

// --- MICROSERVICIO USUARIOS (8081) ---
export const loginUsuarioBackend = async ({ email, password }) => {
  const res = await fetch(`${API_USUARIOS}/usuarios/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password
    })
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.mensaje || 'Credenciales inválidas o usuario inactivo');
  }

  const data = await res.json();
  const usuario = data.usuario || data;
  return {
    ...usuario,
    token: data.token,
    idUsuario: usuario.idUsuario || data.idUsuario
  };
};

export const registrarUsuarioBackend = async (formData) => {
  const partesNombre = formData.nombre.trim().split(/\s+/);
  const primerNombre = partesNombre[0] || formData.nombre.trim();
  const apellido = formData.apellido?.trim() || partesNombre.slice(1).join(' ') || 'Estudiante';

  const resCrear = await fetch(`${API_USUARIOS}/usuarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      rut: formData.rut.trim(),
      nombre: primerNombre,
      apellido,
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      rol: 'ESTUDIANTE',
      idEstado: 1
    })
  });

  if (!resCrear.ok) {
    throw new Error('No se pudo registrar el usuario (verifica si el RUT o correo ya existen).');
  }

  return await loginUsuarioBackend({
    email: formData.email,
    password: formData.password
  });
};

// --- MICROSERVICIO CURSOS (8082) ---
export const fetchCursosBackend = async () => {
  const res = await fetch(`${API_CURSOS}/cursos`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error('Error al obtener cursos');
  const data = await res.json();
  return data.map((c) => {
    const base = cursosIniciales.find((i) => i.codigo === c.codigo) || {};
    return {
      ...base,
      id: c.codigo || `CRS00${c.idCurso || c.id_curso}`,
      idNumerico: c.idCurso || c.id_curso,
      codigo: c.codigo,
      nombre: c.nombre || base.nombre,
      area: base.area || c.area || 'Tecnología',
      duracion: base.duracion || c.duracion || 40,
      precio: Number(c.precio) || base.precio || 0,
      capacidadMax: c.cupoMaximo || c.cupo_maximo || base.capacidadMax || 25,
      profesor: base.profesor || c.profesor || 'Juan López',
      descripcion: base.descripcion || c.descripcion || 'Curso oficial del catálogo EducaPro.',
      metodosPago: 'Efectivo, Débito, Crédito',
      imagen: base.imagen || c.imagen || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=600&auto=format&fit=crop'
    };
  });
};

export const crearCursoBackend = async (nuevoCurso) => {
  const res = await fetch(`${API_CURSOS}/cursos`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      codigo: nuevoCurso.codigo,
      nombre: nuevoCurso.nombre,
      descripcion: `Área: ${nuevoCurso.area} | Duración: ${nuevoCurso.duracion} horas | Profesor: ${nuevoCurso.profesor}`,
      precio: Number(nuevoCurso.precio),
      cupoMaximo: Number(nuevoCurso.capacidadMax),
      idEstado: 1
    })
  });
  if (!res.ok) throw new Error('Error al crear curso (requiere rol ADMIN y token JWT)');
  return await res.json();
};

export const actualizarCursoBackend = async (idNumerico, cursoEditado) => {
  const res = await fetch(`${API_CURSOS}/cursos/${idNumerico}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      codigo: cursoEditado.codigo,
      nombre: cursoEditado.nombre,
      descripcion: `Área: ${cursoEditado.area} | Duración: ${cursoEditado.duracion} horas | Profesor: ${cursoEditado.profesor}`,
      precio: Number(cursoEditado.precio),
      cupoMaximo: Number(cursoEditado.capacidadMax),
      idEstado: 1
    })
  });
  if (!res.ok) throw new Error('Error al actualizar curso (requiere rol ADMIN y token JWT)');
  return await res.json();
};

export const eliminarCursoBackend = async (idNumerico) => {
  const res = await fetch(`${API_CURSOS}/cursos/${idNumerico}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error('Error al eliminar curso (requiere rol ADMIN y token JWT)');
};

// --- MICROSERVICIO ACADÉMICO (8083) ---
export const crearInscripcionBackend = async ({ idEstudiante, idCurso, montoPagado }) => {
  const res = await fetch(`${API_ACADEMICO}/inscripciones`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      idEstudiante: Number(idEstudiante) || 1,
      idCurso: Number(idCurso) || 1,
      montoPagado: Number(montoPagado) || 0,
      idEstado: 1
    })
  });
  if (!res.ok) throw new Error('Error al registrar inscripción');
  return await res.json();
};

export const fetchInscripcionesBackend = async () => {
  const res = await fetch(`${API_ACADEMICO}/inscripciones`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error('Error al listar inscripciones');
  return await res.json();
};

export const fetchCalificacionesBackend = async () => {
  const res = await fetch(`${API_ACADEMICO}/calificaciones`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error('Error al listar calificaciones');
  return await res.json();
};

export const fetchAsistenciaBackend = async () => {
  const res = await fetch(`${API_ACADEMICO}/asistencia`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error('Error al listar asistencia');
  return await res.json();
};

export const fetchCertificadosBackend = async () => {
  const res = await fetch(`${API_ACADEMICO}/certificados`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error('Error al listar certificados');
  return await res.json();
};
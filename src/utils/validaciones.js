// Validaciones reutilizables de formularios (IE1.2.1)

/** Limpia un RUT: quita puntos y espacios y deja el DV en mayuscula. Ej: "12.345.678-5" -> "12345678-5" */
export const limpiarRut = (rut) => {
  const limpio = String(rut || '').replace(/[.\s]/g, '').toUpperCase();
  if (!limpio) return '';
  if (limpio.includes('-')) return limpio;
  return `${limpio.slice(0, -1)}-${limpio.slice(-1)}`;
};

/** Valida un RUT chileno con su digito verificador (modulo 11). */
export const validarRut = (rut) => {
  const limpio = limpiarRut(rut);
  if (!/^\d{7,8}-[\dK]$/.test(limpio)) return false;
  const [cuerpo, dv] = limpio.split('-');
  let suma = 0;
  let multiplo = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplo;
    multiplo = multiplo === 7 ? 2 : multiplo + 1;
  }
  const resto = 11 - (suma % 11);
  const dvEsperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
  return dv === dvEsperado;
};

export const validarEmail = (email) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || '').trim());

/** Nota chilena entre 1.0 y 7.0 con un decimal como maximo. */
export const validarNota = (nota) => {
  if (nota === '' || nota === null || nota === undefined) return false;
  const n = Number(nota);
  return !Number.isNaN(n) && n >= 1 && n <= 7 && /^\d(\.\d)?$/.test(String(nota));
};

/** Devuelve true si el valor es un entero mayor que 0. */
export const enteroPositivo = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

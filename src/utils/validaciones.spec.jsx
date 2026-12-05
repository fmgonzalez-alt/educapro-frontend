import { validarRut, limpiarRut, validarEmail, validarNota, enteroPositivo } from './validaciones';

describe('utils/validaciones', () => {
  it('valida el dígito verificador del RUT (módulo 11)', () => {
    expect(validarRut('12345678-5')).toBe(true);
    expect(validarRut('12.345.678-5')).toBe(true);
    expect(validarRut('12345678-4')).toBe(false);
    expect(validarRut('abc')).toBe(false);
    expect(validarRut('')).toBe(false);
  });

  it('acepta RUT con dígito K', () => {
    // 10.000.013 -> DV K
    expect(validarRut('10000013-K')).toBe(true);
    expect(validarRut('10000013-k')).toBe(true);
  });

  it('limpia puntos y agrega el guion', () => {
    expect(limpiarRut('12.345.678-5')).toBe('12345678-5');
    expect(limpiarRut('123456785')).toBe('12345678-5');
  });

  it('valida correos', () => {
    expect(validarEmail('ana@educapro.cl')).toBe(true);
    expect(validarEmail('ana@educapro')).toBe(false);
    expect(validarEmail('')).toBe(false);
  });

  it('valida notas entre 1.0 y 7.0 con un decimal', () => {
    expect(validarNota('4.0')).toBe(true);
    expect(validarNota('7')).toBe(true);
    expect(validarNota('0.9')).toBe(false);
    expect(validarNota('7.1')).toBe(false);
    expect(validarNota('5.55')).toBe(false);
    expect(validarNota('')).toBe(false);
  });

  it('valida enteros positivos', () => {
    expect(enteroPositivo('25')).toBe(true);
    expect(enteroPositivo('0')).toBe(false);
    expect(enteroPositivo('2.5')).toBe(false);
  });
});

// Utilidades de prueba: simulan el API Gateway espiando window.fetch (no se necesita el backend encendido).

export const respuesta = (data, status = 200) =>
  Promise.resolve(
    new Response(status === 204 ? null : JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' }
    })
  );

/**
 * rutas: lista de [METODO, patron, datos, status?]
 *  - patron: string (la URL termina en el) o RegExp
 *  - datos: objeto o funcion (url, opts) => objeto
 */
export const instalarFetch = (rutas = []) =>
  spyOn(window, 'fetch').and.callFake((url, opts = {}) => {
    const metodo = (opts.method || 'GET').toUpperCase();
    const ruta = rutas.find(([m, patron]) =>
      m === metodo && (patron instanceof RegExp ? patron.test(url) : String(url).endsWith(patron)));
    if (!ruta) return respuesta({ mensaje: `Sin simulacion para ${metodo} ${url}` }, 404);
    const [, , datos, status = 200] = ruta;
    return respuesta(typeof datos === 'function' ? datos(url, opts) : datos, status);
  });

/** Llamadas hechas a fetch con un metodo dado: [{ url, body }] */
export const llamadas = (metodo) =>
  window.fetch.calls.allArgs()
    .filter(([, opts = {}]) => (opts.method || 'GET').toUpperCase() === metodo)
    .map(([url, opts = {}]) => ({ url, body: opts.body ? JSON.parse(opts.body) : undefined }));

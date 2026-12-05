import React from 'react';
import { Link } from 'react-router-dom';

const ANIO = new Date().getFullYear();

/** Pie de página informativo: sedes, contacto, enlaces internos y horario de atención. */
export const Footer = () => (
  <footer className="ep-footer pt-4 pb-3 mt-auto">
    <div className="container">
      <div className="row g-4">
        <section className="col-12 col-md-4" aria-labelledby="footer-institucion">
          <h2 id="footer-institucion">EducaPro</h2>
          <p className="mb-1">Instituto de formación técnica y profesional desde 2010.</p>
          <address className="mb-0">
            Sedes: Santiago · Valparaíso · Concepción
          </address>
        </section>

        <nav className="col-6 col-md-4" aria-labelledby="footer-enlaces">
          <h2 id="footer-enlaces">Navegación</h2>
          <ul className="list-unstyled mb-0">
            <li><Link to="/">Inicio</Link></li>
            <li><Link to="/categorias">Categorías de cursos</Link></li>
            <li><Link to="/informacion-academica">Información académica</Link></li>
            <li><Link to="/contacto">Contacto</Link></li>
          </ul>
        </nav>

        <section className="col-6 col-md-4" aria-labelledby="footer-contacto">
          <h2 id="footer-contacto">Contacto</h2>
          <ul className="list-unstyled mb-0">
            <li><a href="mailto:contacto@educapro.cl">contacto@educapro.cl</a></li>
            <li><a href="tel:+56229000000">+56 2 2900 0000</a></li>
            <li>Lunes a viernes, 09:00 a 19:00</li>
          </ul>
        </section>
      </div>

      <p className="ep-footer-base small text-center mt-4 pt-3 mb-0">
        © {ANIO} EducaPro · Gestión de cursos. Todos los derechos reservados.
      </p>
    </div>
  </footer>
);

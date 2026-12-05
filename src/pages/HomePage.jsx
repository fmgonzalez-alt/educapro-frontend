import React from 'react';
import { Link } from 'react-router-dom';

export const HomePage = () => {
  const areas = [
    { 
      nombre: 'Tecnología', 
      imagen: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=400&auto=format&fit=crop',
      colorBadge: '#5a2a43'
    },
    { 
      nombre: 'Diseño', 
      imagen: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?q=80&w=400&auto=format&fit=crop',
      colorBadge: '#c4738f'
    },
    { 
      nombre: 'Marketing', 
      imagen: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=400&auto=format&fit=crop',
      colorBadge: '#6e4775'
    },
    { 
      nombre: 'Oficios Técnicos', 
      imagen: 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?q=80&w=400&auto=format&fit=crop',
      colorBadge: '#9b83b3'
    }
  ];

  return (
    <div 
      style={{ 
        background: 'linear-gradient(135deg, #2a1824 0%, #3d2233 50%, #1f1420 100%)', 
        minHeight: 'calc(100vh - 60px)', 
        paddingTop: '2.5rem', 
        paddingBottom: '3.5rem' 
      }}
    >
      <div className="container">
        <section 
          aria-label="Presentación de EducaPro"
          className="card border-0 text-white shadow-lg mb-5 overflow-hidden" 
          style={{ 
            background: 'linear-gradient(135deg, rgba(90, 42, 67, 0.88), rgba(110, 71, 117, 0.92)), url("https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=1200&auto=format&fit=crop")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            borderRadius: '16px',
            padding: '65px 25px',
            border: '1px solid #7c4463'
          }}
        >
          <div className="card-body text-center">
            <span 
              className="badge mb-3 px-3 py-2 fw-bold text-uppercase shadow-sm"
              style={{ backgroundColor: '#c4738f', color: '#ffffff', letterSpacing: '1px' }}
            >
              Excelencia Académica
            </span>
            <h1 className="fw-bold display-4 mb-3 text-white">EducaPro - Instituto de Formación</h1>
            <p className="lead max-w-2xl mx-auto" style={{ color: '#f3dbe3' }}>
              Formación técnica y profesional de alto nivel. Transforma tu futuro laboral inscribiéndote en nuestras especialidades.
            </p>
          </div>
        </section>

        <section aria-labelledby="titulo-areas">
        <div className="d-flex align-items-center justify-content-between mb-4 pb-2 border-bottom" style={{ borderColor: '#6e4775' }}>
          <h2 id="titulo-areas" className="h3 fw-bold m-0 ep-titulo-seccion">Áreas de Especialización</h2>
          <span className="small fw-semibold" style={{ color: '#e4b9c9' }}>Explora nuestros programas</span>
        </div>

        <div className="row g-4">
          {areas.map((area, idx) => (
            <article key={idx} className="col-12 col-sm-6 col-md-3">
              <Link to={`/categorias?area=${area.nombre}`} className="text-decoration-none" aria-label={`Ver cursos de ${area.nombre}`}>
                <div 
                  className="card ep-area border-0 text-white shadow-lg overflow-hidden h-100"
                  style={{
                    backgroundImage: `linear-gradient(rgba(42, 24, 36, 0.5), rgba(90, 42, 67, 0.85)), url("${area.imagen}")`,
                    border: `1px solid ${area.colorBadge}`
                  }}
                >
                  <div className="card-body d-flex flex-column align-items-center justify-content-center p-3 text-center">
                    <span 
                      className="badge mb-2 px-2 py-1 extra-small fw-bold"
                      style={{ backgroundColor: area.colorBadge, color: '#ffffff' }}
                    >
                      Especialidad
                    </span>
                    <h3 className="h4 fw-bold text-white m-0">{area.nombre}</h3>
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </div>
        </section>

        <section className="mt-5" aria-labelledby="titulo-video">
          <div className="row g-4 align-items-center">
            <div className="col-12 col-lg-5">
              <h2 id="titulo-video" className="h3 fw-bold ep-titulo-seccion">Clase de muestra</h2>
              <p style={{ color: '#e4b9c9' }}>
                Antes de matricularte en <strong>Fundamentos de Programación</strong>, revisa esta introducción a la
                programación y a las ciencias de la computación (freeCodeCamp, en inglés con subtítulos).
              </p>
              <Link to="/categorias?area=Tecnología" className="btn btn-light ep-boton px-4">Ver cursos de Tecnología</Link>
            </div>
            <div className="col-12 col-lg-7">
              <div className="ratio ratio-16x9 ep-video shadow-lg">
                <iframe
                  src="https://www.youtube-nocookie.com/embed/zOjov-2OZ0E"
                  title="Introducción a la programación y a las ciencias de la computación"
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
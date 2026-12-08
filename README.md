# EducaPro — Frontend (React)

Sitio web del instituto **EducaPro**: los estudiantes revisan el catálogo de cursos, se matriculan y pagan en línea, y consultan sus notas, asistencia y certificados. Los docentes registran notas y asistencia, y el administrador gestiona cursos, usuarios, docentes, matrículas, pagos y reportes.

- React 19 + Vite, React Router y Bootstrap 5 (diseño responsivo).
- Se comunica **solo con el API Gateway** (`http://localhost:8080/api/v1`) usando **códigos anónimos** (`C001`…`C110`) y los verbos GET, POST, PUT y DELETE (`src/services/api.js`).
- Sesión con token JWT, rutas protegidas por rol (ADMIN, DOCENTE, ESTUDIANTE) y renovación automática del token.

Backend (12 microservicios + gateway): https://github.com/fmgonzalez-alt/educapro-backend

## Cómo ejecutarlo

```
npm install
npm run dev          # http://localhost:5173
npm run test:karma   # pruebas Jasmine + Karma con cobertura (coverage-karma/index.html)
```

El backend debe estar encendido (ver el README del repositorio backend).

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/pages` | Pantallas: inicio, categorías, pago, información académica, contacto, ajustes, panel docente y panel de administración |
| `src/components` | Navbar, footer, login, pago con tarjeta y pestañas del administrador (`admin/`) |
| `src/services/api.js` | Todas las llamadas REST al gateway |
| `src/utils` | Sesión, validaciones (RUT, correo, notas) y certificado |
| `src/index.css`, `src/App.css` | Hojas de estilo propias de EducaPro |
| `*.spec.jsx` | Pruebas unitarias (Jasmine + Karma + React Testing Library) |

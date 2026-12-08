import React, { useState } from 'react';
import { CursosAdmin } from '../components/admin/CursosAdmin';
import { UsuariosAdmin } from '../components/admin/UsuariosAdmin';
import { MatriculasAdmin } from '../components/admin/MatriculasAdmin';
import { ReportesAdmin } from '../components/admin/ReportesAdmin';
import { DocentesAdmin } from '../components/admin/DocentesAdmin';

const PESTANAS = [
  { id: 'cursos', titulo: '📚 Cursos', componente: CursosAdmin },
  { id: 'usuarios', titulo: '👥 Usuarios', componente: UsuariosAdmin },
  { id: 'docentes', titulo: '🧑‍🏫 Docentes', componente: DocentesAdmin },
  { id: 'matriculas', titulo: '🧾 Matrículas y ventas', componente: MatriculasAdmin },
  { id: 'reportes', titulo: '📊 Reportes', componente: ReportesAdmin }
];

/** Panel del administrador: cada pestaña es un componente con una sola responsabilidad. */
export const AdminDashboard = ({ pestanaInicial = 'cursos' }) => {
  const [activa, setActiva] = useState(pestanaInicial);
  const Componente = (PESTANAS.find((p) => p.id === activa) || PESTANAS[0]).componente;

  return (
    <div className="container-fluid px-3 px-lg-5 my-4">
      <h2 className="fw-bold mb-3 text-white">Panel de Administración</h2>
      <ul className="nav nav-tabs mb-4" role="tablist">
        {PESTANAS.map((p) => (
          <li className="nav-item" key={p.id} role="presentation">
            <button
              type="button"
              role="tab"
              aria-selected={activa === p.id}
              className={`nav-link fw-semibold ${activa === p.id ? 'active' : ''}`}
              onClick={() => setActiva(p.id)}
            >
              {p.titulo}
            </button>
          </li>
        ))}
      </ul>
      <Componente />
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { CategoriasPage } from './pages/CategoriasPage';
import { InformacionAcademica } from './pages/InformacionAcademica';
import { ContactoPage } from './pages/ContactoPage';
import { AjustesPage } from './pages/AjustesPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { DocentePanel } from './pages/DocentePanel';
import { CheckoutPage } from './pages/CheckoutPage';
import { PagoExitoso } from './pages/PagoExitoso';
import { LoginModal } from './components/LoginModal';
import { Footer } from './components/Footer';
import { restaurarSesion, guardarSesion, guardarUsuario, limpiarSesion, getToken, segundosRestantes, tieneRol } from './utils/session';
import { refrescarToken, EVENTO_SESION_EXPIRADA } from './services/api';

// Componente para restringir acceso según sesión y rol (IE3.3.3)
// roles: lista de roles permitidos (vacía = cualquier usuario autenticado)
export const RutaProtegida = ({ isLoggedIn, user, roles = [], onOpenLogin, children }) => {
  if (!isLoggedIn || !user) {
    return (
      <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#fff' }}>
        <h2>🔒 Acceso Restringido</h2>
        <p style={{ margin: '1rem 0', color: '#cbd5e1' }}>
          Debes iniciar sesión para acceder a esta sección institucional.
        </p>
        <button
          onClick={onOpenLogin}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Iniciar Sesión
        </button>
      </div>
    );
  }

  // El acceso depende SOLO del rol que entrega el backend en el token
  if (roles.length > 0 && !tieneRol(user, ...roles)) {
    return (
      <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
        <h2>⛔ Acceso Denegado</h2>
        <p style={{ margin: '1rem 0' }}>
          Tu perfil actual (<strong>{user.nombre}</strong>) no tiene permisos para esta sección (requiere rol {roles.join(' o ')}).
        </p>
        <a
          href="/"
          style={{
            display: 'inline-block',
            padding: '0.75rem 1.5rem',
            backgroundColor: '#334155',
            color: '#fff',
            borderRadius: '8px',
            textDecoration: 'none'
          }}
        >
          Volver al Inicio
        </a>
      </div>
    );
  }

  return children;
};

export const App = () => {
  // Sesión persistente: se restaura desde localStorage al recargar, solo si el token JWT sigue vigente (IE3.3.2)
  const [user, setUser] = useState(() => restaurarSesion());
  const isLoggedIn = Boolean(user);

  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem('educapro_cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });

  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('educapro_cart', JSON.stringify(cart));
  }, [cart]);

  const handleLoginSuccess = (userData) => {
    setUser(guardarSesion(userData)); // guarda el token por separado y devuelve los datos del usuario
  };

  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser);
    guardarUsuario(updatedUser);
  };

  const handleLogout = () => {
    limpiarSesion();
    setUser(null);
  };

  // Cierra la sesión si el backend responde 401 o el token expira; renueva el token cuando le quedan menos de 10 minutos
  useEffect(() => {
    const alExpirar = () => setUser(null);
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);

    const revisar = async () => {
      const token = getToken();
      if (!token) return;
      const restante = segundosRestantes(token);
      if (restante <= 0) {
        limpiarSesion();
        setUser(null);
      } else if (restante < 600) {
        try { await refrescarToken(); } catch { /* se reintenta en la siguiente revisión */ }
      }
    };
    const id = setInterval(revisar, 60000);
    return () => {
      clearInterval(id);
      window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    };
  }, []);

  const handleAddToCart = (curso) => {
    if (!cart.some(item => item.id === curso.id)) {
      setCart([...cart, curso]);
    }
  };

  const handleRemoveFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  return (
    <>
      <a href="#contenido" className="ep-saltar">Saltar al contenido</a>
      <Navbar 
        cartCount={cart.length} 
        isLoggedIn={isLoggedIn} 
        user={user}
        onOpenLogin={() => setIsModalOpen(true)} 
        onLogout={handleLogout} 
      />

      <main id="contenido" className="ep-main">
      <Routes>
        <Route path="/" element={<HomePage onAddToCart={handleAddToCart} isLoggedIn={isLoggedIn} />} />
        <Route 
          path="/categorias" 
          element={
            <CategoriasPage 
              user={user}
              onAddToCart={handleAddToCart} 
              onRemoveFromCart={handleRemoveFromCart}
              isLoggedIn={isLoggedIn} 
              onOpenLogin={() => setIsModalOpen(true)} 
            />
          } 
        />
        <Route 
          path="/informacion-academica" 
          element={
            <RutaProtegida isLoggedIn={isLoggedIn} user={user} onOpenLogin={() => setIsModalOpen(true)}>
              <InformacionAcademica user={user} />
            </RutaProtegida>
          } 
        />
        <Route path="/contacto" element={<ContactoPage />} />
        <Route 
          path="/ajustes" 
          element={
            <AjustesPage 
              user={user} 
              isLoggedIn={isLoggedIn} 
              onOpenLogin={() => setIsModalOpen(true)}
              onUpdateUser={handleUpdateUser} 
            />
          } 
        />
        <Route 
          path="/admin" 
          element={
            <RutaProtegida isLoggedIn={isLoggedIn} user={user} roles={['ADMIN']} onOpenLogin={() => setIsModalOpen(true)}>
              <AdminDashboard />
            </RutaProtegida>
          } 
        />
        <Route
          path="/docente"
          element={
            <RutaProtegida isLoggedIn={isLoggedIn} user={user} roles={['ADMIN', 'DOCENTE']} onOpenLogin={() => setIsModalOpen(true)}>
              <DocentePanel user={user} />
            </RutaProtegida>
          }
        />
        <Route 
          path="/checkout" 
          element={
            <RutaProtegida isLoggedIn={isLoggedIn} user={user} onOpenLogin={() => setIsModalOpen(true)}>
              <CheckoutPage 
                cart={cart} 
                user={user}
                onRemove={handleRemoveFromCart} 
                onClear={handleClearCart} 
              />
            </RutaProtegida>
          } 
        />
        <Route path="/pago-exitoso" element={<PagoExitoso />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </main>

      <Footer />

      <LoginModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onLoginSuccess={handleLoginSuccess} 
      />
    </>
  );
};

export default App;
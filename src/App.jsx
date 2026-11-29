import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/shop/CartDrawer';
import { ToastContainer } from './components/ui/ToastContainer';
import { ConfirmProvider } from './components/ui/ConfirmDialog';
import { BotonesContacto } from './components/ui/BotonesContacto';
import { ScrollProgress } from './components/ui/ScrollProgress';
import { UpdatePrompt } from './components/ui/UpdatePrompt';
import { SystemAlert } from './components/ui/SystemAlert';
import { SizeGuideModal } from './components/shop/SizeGuideModal';
import { Home } from './pages/Home';
import { Maintenance } from './pages/Maintenance';
import { AvisoNovedades } from './components/ui/AvisoNovedades';
import { PushOptIn } from './components/ui/PushOptIn';
import { NewsletterPopup } from './components/layout/NewsletterPopup';
import { ShopAssistant } from './components/shop/ShopAssistant';
import { ChatConsultas } from './components/ui/ChatConsultas';
import { AdminLauFab } from './components/admin/AdminLauFab';
import React, { useLayoutEffect, useEffect, Suspense } from 'react';
import { startPresence } from './utils/presence';
import { marcarDispositivoDeLaCasa } from './utils/visitasPropias';
import { lazyConReintento } from './utils/lazyConReintento';
import { LogoCargando, CargandoRuta, ocultarPantallaDeEntrada } from './components/ui/LogoCargando';

// Lazy-loaded routes (code-splitting to shrink initial bundle)
const Shop = lazyConReintento(() => import('./pages/Shop').then(m => ({ default: m.Shop })));
const ProductDetail = lazyConReintento(() => import('./pages/ProductDetail').then(m => ({ default: m.ProductDetail })));
const About = lazyConReintento(() => import('./pages/About').then(m => ({ default: m.About })));
const Checkout = lazyConReintento(() => import('./pages/Checkout').then(m => ({ default: m.Checkout })));
const PaymentStatus = lazyConReintento(() => import('./pages/PaymentStatus').then(m => ({ default: m.PaymentStatus })));
const Admin = lazyConReintento(() => import('./pages/Admin').then(m => ({ default: m.Admin })));
const Tracking = lazyConReintento(() => import('./pages/Tracking').then(m => ({ default: m.Tracking })));
const PrivacyPolicy = lazyConReintento(() => import('./pages/PrivacyPolicy').then(m => ({ default: m.PrivacyPolicy })));
const TermsConditions = lazyConReintento(() => import('./pages/TermsConditions').then(m => ({ default: m.TermsConditions })));
const Wishlist = lazyConReintento(() => import('./pages/Wishlist').then(m => ({ default: m.Wishlist })));
const Insta = lazyConReintento(() => import('./pages/Insta').then(m => ({ default: m.Insta })));
const UserProfile = lazyConReintento(() => import('./pages/UserProfile').then(m => ({ default: m.UserProfile })));
const NotFound = lazyConReintento(() => import('./pages/NotFound').then(m => ({ default: m.NotFound })));
const Success = lazyConReintento(() => import('./pages/Success').then(m => ({ default: m.Success })));
const FAQ = lazyConReintento(() => import('./pages/FAQ').then(m => ({ default: m.FAQ })));
const Shipping = lazyConReintento(() => import('./pages/Shipping').then(m => ({ default: m.Shipping })));
const Baja = lazyConReintento(() => import('./pages/Baja').then(m => ({ default: m.Baja })));
const Contact = lazyConReintento(() => import('./pages/Contact').then(m => ({ default: m.Contact })));

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    if (hash) return; // respetar anclas en la URL
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    // Limpieza defensiva: si algún modal dejó el body bloqueado, al cambiar de
    // ruta forzamos que el body vuelva a scrollear. Cura síntomas tipo
    // "no puedo scrolear" después de cerrar un QuickView o navegar.
    document.body.style.overflow = '';
  }, [pathname, hash]);
  return null;
}

// Bypass QA: ?qa=CLAVE saltea el gate de mantenimiento (para revisión
// visual/screenshots sin abrir la tienda al público). Se persiste en
// localStorage para sobrevivir la navegación SPA. Override por env.
const QA_BYPASS_KEY = import.meta.env.VITE_QA_BYPASS || 'lbde-qa-7f3a2c';

const hasQaBypass = () => {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('qa');
    if (fromUrl && fromUrl === QA_BYPASS_KEY) {
      localStorage.setItem('qa_bypass', QA_BYPASS_KEY);
    }
    return localStorage.getItem('qa_bypass') === QA_BYPASS_KEY;
  } catch {
    return false;
  }
};

// AppContent assumes Router context exists
const AppContent = () => {
  const { isSizeGuideOpen, setIsSizeGuideOpen, isMaintenance, isAdmin, loading, incrementVisits, isCartOpen, setIsCartOpen, user } = useStore();

  // Use location here works because Router is now parent
  const location = useLocation();

  // Trigger visits exactly once on mount
  useEffect(() => { incrementVisits(); }, []);

  // Un dispositivo donde entró un admin queda como "de la casa" y deja de
  // sumar visitas, aunque después navegue sin sesión.
  useEffect(() => { if (isAdmin) marcarDispositivoDeLaCasa(); }, [isAdmin]);

  // Presence tracking (visitantes live) — ignora admin
  useEffect(() => {
    const stop = startPresence(user);
    return stop;
  }, [user]);

  // La pantalla de entrada (index.html) se va apenas hay página pintada, no
  // cuando terminan de bajar todas las fotos del hero.
  useEffect(() => { if (!loading) ocultarPantallaDeEntrada(); }, [loading]);

  // Con la home ya quieta, se bajan por adelantado la tienda y la ficha de
  // producto: son las dos secciones a las que va casi toda clienta.
  useEffect(() => {
    if (loading || location.pathname.startsWith('/admin') || navigator.connection?.saveData) return;
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 2500));
    const id = idle(() => { import('./pages/Shop'); import('./pages/ProductDetail'); });
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, [loading]);

  if (loading) return <div className="min-h-screen bg-[#11100D] flex items-center justify-center"><LogoCargando texto="Moda femenina · Argentina" /></div>;

  // Si está en mantenimiento y NO es admin, muestra pantalla de bloqueo
  if (isMaintenance && !isAdmin && !hasQaBypass()) {
    // Excepción: Permitir login de admin (ruta /admin) para que pueda entrar a apagarlo
    const isTryingToLogin = location.pathname.startsWith('/admin');
    if (!isTryingToLogin) return <Maintenance />;
  }

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-[#11100D] transition-colors duration-500">
      <ScrollToTop />
      <NavbarWrapper onOpenCart={() => setIsCartOpen(true)} />
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      {isSizeGuideOpen && <SizeGuideModal producto={typeof isSizeGuideOpen === 'object' ? isSizeGuideOpen : null} onClose={() => setIsSizeGuideOpen(false)} />}
      <ToastContainer />
      <ScrollProgress />
      <UpdatePrompt />
      <BotonesContacto />
      <ChatConsultas />
      <AvisoNovedades />
      <SystemAlert />
      <NewsletterPopup />
      {location.pathname !== '/admin' && location.pathname !== '/checkout' && <PushOptIn />}
      {/* Elegancia IA Chat Widget */}
      <ShopAssistantWrapper />
      {/* Asistente Lau flotante — solo para el admin */}
      {ADMIN_LAU_FAB_ENABLED && <AdminLauFab />}
      <div className={`flex-grow ${location.pathname !== '/' && location.pathname !== '/shop' && !location.pathname.startsWith('/admin') ? 'pt-28' : ''}`}>
        <Suspense fallback={<CargandoRuta />}>
          <div key={location.pathname} className="animate-pagina-entra">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/about" element={<About />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/payment-status" element={<PaymentStatus />} />
            <Route path="/success" element={<Success />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/tracking" element={<Tracking />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/envios" element={<Shipping />} />
            <Route path="/baja" element={<Baja />} />
            <Route path="/contacto" element={<Contact />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsConditions />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/insta" element={<Insta />} />
            <Route path="/profile" element={<UserProfile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </div>
        </Suspense>
      </div>
      <FooterWrapper />
    </div>
  );
};

const NavbarWrapper = ({ onOpenCart }) => {
  const location = useLocation();
  if (location.pathname.startsWith('/admin')) return null;
  return <Navbar onOpenCart={onOpenCart} />;
};

const FooterWrapper = () => {
  const location = useLocation();
  if (location.pathname.startsWith('/admin') || location.pathname === '/checkout') return null;
  return <Footer />;
};

// El chat del cliente "Elegancia IA" queda OCULTO a pedido del dueño hasta
// terminar de configurar la IA. Para reactivarlo: poné SHOP_ASSISTANT_ENABLED = true.
const SHOP_ASSISTANT_ENABLED = false;
// El botón flotante dorado de Lau en la tienda queda OCULTO a pedido del dueño
// (Lau sigue disponible dentro de /admin). Para reactivarlo: true.
const ADMIN_LAU_FAB_ENABLED = false;
const ShopAssistantWrapper = () => {
  const location = useLocation();
  if (!SHOP_ASSISTANT_ENABLED) return null;
  if (location.pathname.startsWith('/admin')) return null;
  return <ShopAssistant />;
};

// Error Boundary
class GlobalErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, info) {
    // Reportar a Sentry si está configurado
    import('./lib/sentry').then(({ captureError }) => captureError(error, info)).catch(() => {});
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, backgroundColor: '#000', color: 'red', height: '100vh', zIndex: 99999, position: 'relative' }}>
          <h1 style={{ fontSize: 24, marginBottom: 20 }}>Ha ocurrido un error crítico</h1>
          <pre style={{ backgroundColor: '#111', padding: 20, borderRadius: 8, overflow: 'auto' }}>
            {this.state.error?.toString()}
          </pre>
          <button onClick={() => window.location.reload()} style={{ marginTop: 20, padding: '10px 20px', background: '#333', color: 'white', border: 'none', borderRadius: 4 }}>
            Recargar Página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <GlobalErrorBoundary>
      <StoreProvider>
        <ConfirmProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </ConfirmProvider>
      </StoreProvider>
    </GlobalErrorBoundary>
  );
}

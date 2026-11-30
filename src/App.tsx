import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AdminDashboardLayout } from './admin/AdminDashboardLayout';
import { AdminLoginPage } from './admin/AdminLoginPage';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { AppRoute, Navbar } from './components/Navbar';
import { PropertyDetailPage } from './components/PropertyDetailPage';
import { PropertyListingPage } from './components/PropertyListingPage';
import { QrCodeSection } from './components/QrCodeSection';
import { auth } from './lib/firebase';
import {
  checkIsAdminUser,
  subscribePublishedProperties,
  subscribeSiteSettings,
} from './services/firestoreService';
import { Property, PropertyFilters, SiteSettings, SortOption } from './types/property';
import { DEFAULT_SITE_SETTINGS } from './utils/formatters';

interface RouteState {
  route: AppRoute;
  propertySlug?: string;
}

function parsePathname(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin' || clean.startsWith('/admin/')) return { route: 'admin' };
  if (clean === '/comprar') return { route: 'comprar' };
  if (clean === '/alugar') return { route: 'alugar' };
  if (clean === '/sobre') return { route: 'sobre' };
  if (clean === '/contato') return { route: 'contato' };
  if (clean.startsWith('/imovel/')) {
    const slug = clean.replace('/imovel/', '');
    if (slug) return { route: 'imovel', propertySlug: slug };
  }
  return { route: 'home' };
}

function AppShell() {
  const [routeState, setRouteState] = useState<RouteState>(() =>
    parsePathname(window.location.pathname),
  );

  // Live Firestore public state
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [firestoreProperties, setFirestoreProperties] = useState<Property[]>([]);
  const [firestoreLoaded, setFirestoreLoaded] = useState(false);

  // Firebase Auth & Admin verification state
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);

  // Public filter & inquiry state
  const [heroFilters, setHeroFilters] = useState<PropertyFilters>({
    purpose: 'venda',
    type: 'all',
    city: 'all',
    neighborhood: 'all',
    priceRange: 'all',
    minBedrooms: 0,
    searchQuery: '',
  });
  const [saleFilters, setSaleFilters] = useState<PropertyFilters>({
    purpose: 'venda',
    type: 'all',
    city: 'all',
    neighborhood: 'all',
    priceRange: 'all',
    minBedrooms: 0,
    searchQuery: '',
  });
  const [rentFilters, setRentFilters] = useState<PropertyFilters>({
    purpose: 'aluguel',
    type: 'all',
    city: 'all',
    neighborhood: 'all',
    priceRange: 'all',
    minBedrooms: 0,
    searchQuery: '',
  });
  const [saleSort, setSaleSort] = useState<SortOption>('relevancia');
  const [rentSort, setRentSort] = useState<SortOption>('relevancia');
  const [contactSubject, setContactSubject] = useState<string>('');
  const [relatedProperty, setRelatedProperty] = useState<
    { id: string; code: string; title: string } | undefined
  >(undefined);

  // Subscribe to Site Settings & Published Properties
  useEffect(() => {
    const unsubSettings = subscribeSiteSettings((next) => setSettings(next));
    const unsubProps = subscribePublishedProperties(
      (list) => {
        setFirestoreProperties(list);
        setFirestoreLoaded(true);
      },
      () => {
        setFirestoreLoaded(true);
      },
    );
    return () => {
      unsubSettings();
      unsubProps();
    };
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const ok = await checkIsAdminUser(user);
        setIsAuthorizedAdmin(ok);
        setUnauthorizedEmail(ok ? null : (user.email ?? null));
      } else {
        setIsAuthorizedAdmin(false);
        setUnauthorizedEmail(null);
      }
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  // Sync browser history
  useEffect(() => {
    const handlePopState = () => {
      setRouteState(parsePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Update page title cleanly between public site and admin console
  useEffect(() => {
    if (routeState.route === 'admin') {
      document.title = 'Millioli Imóveis Admin';
    } else {
      document.title = `${settings.brandName} | Compra, Venda e Locação Tradicional de Imóveis`;
    }
  }, [routeState.route, settings.brandName]);

  const pushPath = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
  }, []);

  const handleNavigate = useCallback(
    (route: AppRoute) => {
      const pathMap: Record<AppRoute, string> = {
        home: '/',
        comprar: '/comprar',
        alugar: '/alugar',
        sobre: '/sobre',
        contato: '/contato',
        admin: '/admin',
        imovel: '/',
      };
      pushPath(pathMap[route]);
      setRouteState({ route });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushPath],
  );

  const handleHeroSearchSubmit = useCallback(
    (filters: PropertyFilters) => {
      const targetPurpose = filters.purpose === 'aluguel' ? 'aluguel' : 'venda';
      if (targetPurpose === 'aluguel') {
        setRentFilters({ ...filters, purpose: 'aluguel' });
        handleNavigate('alugar');
      } else {
        setSaleFilters({ ...filters, purpose: 'venda' });
        handleNavigate('comprar');
      }
    },
    [handleNavigate],
  );

  const handleSelectProperty = useCallback(
    (property: Property) => {
      pushPath(`/imovel/${property.slug}`);
      setRouteState({ route: 'imovel', propertySlug: property.slug });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushPath],
  );

  const handleInquireAboutProperty = useCallback(
    (property: Property) => {
      setRelatedProperty({
        id: property.id,
        code: property.code,
        title: property.title,
      });
      setContactSubject(`Interesse no imóvel ${property.code} — ${property.title}`);
      pushPath('/contato');
      setRouteState({ route: 'contato' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushPath],
  );

  // Admin route protection
  if (routeState.route === 'admin') {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#F7F5F2] flex items-center justify-center p-6">
          <p className="text-sm font-medium text-[#6E5451]">
            Verificando sessão administrativa...
          </p>
        </div>
      );
    }

    if (!currentUser || !isAuthorizedAdmin) {
      return (
        <AdminLoginPage
          onBackToSite={() => handleNavigate('home')}
          onAuthenticated={() => setIsAuthorizedAdmin(true)}
          initialUnauthorizedEmail={unauthorizedEmail}
        />
      );
    }

    return (
      <AdminDashboardLayout
        user={currentUser}
        settings={settings}
        onExitToPublicSite={() => handleNavigate('home')}
        onViewPublicProperty={handleSelectProperty}
      />
    );
  }

  // Public catalog strictly backed by real Firestore properties (no fake/local fallback)
  const publicProperties = firestoreProperties;
  void firestoreLoaded;

  const activeProperty =
    routeState.route === 'imovel' && routeState.propertySlug
      ? publicProperties.find(
          (p) => p.slug === routeState.propertySlug || p.id === routeState.propertySlug,
        )
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F2] text-[#3F1C20]">
      <Navbar
        currentRoute={routeState.route}
        settings={settings}
        onNavigate={handleNavigate}
      />

      <div className="flex-1">
        {routeState.route === 'comprar' && (
          <PropertyListingPage
            properties={publicProperties}
            purpose="venda"
            filters={saleFilters}
            sort={saleSort}
            onFiltersChange={setSaleFilters}
            onSortChange={setSaleSort}
            onSelectProperty={handleSelectProperty}
          />
        )}

        {routeState.route === 'alugar' && (
          <PropertyListingPage
            properties={publicProperties}
            purpose="aluguel"
            filters={rentFilters}
            sort={rentSort}
            onFiltersChange={setRentFilters}
            onSortChange={setRentSort}
            onSelectProperty={handleSelectProperty}
          />
        )}

        {routeState.route === 'sobre' && (
          <main>
            <AboutSection
              settings={settings}
              onNavigate={(route) => handleNavigate(route)}
            />
            <ContactSection
              settings={settings}
              initialSubject={contactSubject}
              relatedProperty={relatedProperty}
            />
          </main>
        )}

        {routeState.route === 'contato' && (
          <main>
            <ContactSection
              settings={settings}
              initialSubject={contactSubject}
              relatedProperty={relatedProperty}
            />
          </main>
        )}

        {routeState.route === 'imovel' && activeProperty && (
          <PropertyDetailPage
            property={activeProperty}
            settings={settings}
            onBack={(purpose) => handleNavigate(purpose === 'aluguel' ? 'alugar' : 'comprar')}
            onInquire={handleInquireAboutProperty}
          />
        )}

        {(routeState.route === 'home' ||
          (routeState.route === 'imovel' && !activeProperty)) && (
          <HomePage
            properties={publicProperties}
            settings={settings}
            searchFilters={heroFilters}
            onSearchFiltersChange={setHeroFilters}
            onSearchSubmit={handleHeroSearchSubmit}
            onNavigate={handleNavigate}
            onSelectProperty={handleSelectProperty}
            contactSubject={contactSubject}
            relatedProperty={relatedProperty}
          />
        )}
      </div>

      <QrCodeSection settings={settings} />

      <Footer settings={settings} onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}

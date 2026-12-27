import { useState, useMemo, useEffect, useCallback } from 'react';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { CartProvider, useCart } from '@/contexts/CartContext';
import { DarkModeProvider } from '@/contexts/DarkModeContext';
import { AdminProvider, useAdmin } from '@/contexts/AdminContext';
import { TableProvider } from '@/contexts/TableContext';
import { NotificationsProvider } from '@/contexts/NotificationsContext';
import { supabase } from '@/lib/supabase';
import type { MenuItem, Diet, NavRoute } from '@/types';
import type { PriceRange } from '@/components/PriceFilterModal';
import Header from '@/components/Header';
import SideDrawer from '@/components/SideDrawer';
import BannerCarousel from '@/components/BannerCarousel';
import SpecialsCarousel from '@/components/SpecialsCarousel';
import CategoryIcons from '@/components/CategoryIcons';
import DietaryFilters from '@/components/DietaryFilters';
import FoodGrid, { FoodGridSkeleton, FoodGridError } from '@/components/FoodGrid';
import CartDrawer from '@/components/CartDrawer';
import AboutModal from '@/components/AboutModal';
import BottomNav from '@/components/BottomNav';
import FreeWiFiModal from '@/components/FreeWiFiModal';
import PriceFilterModal from '@/components/PriceFilterModal';
import CallWaiterModal from '@/components/CallWaiterModal';
import Toast from '@/components/Toast';
import AdminLogin from '@/components/AdminLogin';
import AdminDashboard from '@/components/AdminDashboard';
import OrderNotificationWatcher from '@/components/OrderNotificationWatcher';
import AiAssistant from '@/components/AiAssistant';
import PaymentReturnHandler from '@/components/PaymentReturnHandler';

const CATEGORIES = [
  'all', 'breakfast', 'juice', 'cake', 'mouqeta', 'sandwich',
  'burgers', 'club_sandwich', 'pizza', 'shiro', 'rice', 'salad',
  'fish', 'pasta', 'fruit_mix', 'cold_drinks', 'coffee', 'hot_drinks',
];

function MenuApp() {
  const { t } = useLanguage();
  const { openCart } = useCart();
  const { isAuthed } = useAdmin();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeDiet, setActiveDiet] = useState<Diet>('all');
  const [activePriceRange, setActivePriceRange] = useState<PriceRange>('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);
  const [priceFilterOpen, setPriceFilterOpen] = useState(false);
  const [callWaiterOpen, setCallWaiterOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('home');
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    async function fetchMenu() {
      try {
        const { data, error: fetchError } = await supabase
          .from('menu_items')
          .select('*')
          .order('created_at', { ascending: true });
        if (fetchError) throw fetchError;
        setMenuItems((data ?? []) as MenuItem[]);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchMenu();
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2500);
  }, []);

  const specialItems = useMemo(
    () => menuItems.filter((item) => item.is_special),
    [menuItems],
  );

  const filteredItems = useMemo(() => {
    let items = menuItems;
    if (activeCategory !== 'all') {
      items = items.filter((item) => item.category === activeCategory);
    }
    if (activeDiet !== 'all') {
      items = items.filter((item) => item.diet === activeDiet);
    }
    if (activePriceRange !== 'all') {
      items = items.filter((item) => {
        if (activePriceRange === '0-100') return item.price <= 100;
        if (activePriceRange === '101-200') return item.price > 100 && item.price <= 200;
        if (activePriceRange === '200+') return item.price > 200;
        return true;
      });
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        (item) =>
          item.name_en.toLowerCase().includes(q) ||
          item.name_am.toLowerCase().includes(q) ||
          item.description_en.toLowerCase().includes(q) ||
          item.description_am.toLowerCase().includes(q),
      );
    }
    return items;
  }, [menuItems, activeCategory, activeDiet, activePriceRange, searchQuery]);

  const handleNavigate = (route: NavRoute) => {
    setActiveRoute(route);
    if (route === 'menu') {
      setActiveCategory('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (route === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (route === 'profile') {
      setAboutOpen(true);
    }
  };

  const handleOpenAdmin = () => {
    if (isAuthed) {
      setShowAdmin(true);
    } else {
      setAdminLoginOpen(true);
    }
  };

  const handleAdminLoginSuccess = () => {
    setAdminLoginOpen(false);
    setShowAdmin(true);
  };

  if (showAdmin && isAuthed) {
    return <AdminDashboard onExit={() => setShowAdmin(false)} />;
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 pb-14 sm:pb-0">
      <Header
        onOpenSidebar={() => setSidebarOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenWiFi={() => setWifiOpen(true)}
        onOpenPriceFilter={() => setPriceFilterOpen(true)}
        onOpenCallWaiter={() => setCallWaiterOpen(true)}
      />
      <SideDrawer
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={handleNavigate}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      />

      <BannerCarousel />
      <SpecialsCarousel items={specialItems} />
      <CategoryIcons
        categories={CATEGORIES}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
      />
      <DietaryFilters
        activeDiet={activeDiet}
        onDietChange={setActiveDiet}
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {loading ? (
          <FoodGridSkeleton />
        ) : error ? (
          <FoodGridError message={t.error} />
        ) : (
          <FoodGrid items={filteredItems} />
        )}
      </main>

      <CartDrawer />
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
      <FreeWiFiModal isOpen={wifiOpen} onClose={() => setWifiOpen(false)} />
      <PriceFilterModal
        isOpen={priceFilterOpen}
        onClose={() => setPriceFilterOpen(false)}
        activeRange={activePriceRange}
        onApply={setActivePriceRange}
      />
      <CallWaiterModal
        isOpen={callWaiterOpen}
        onClose={() => setCallWaiterOpen(false)}
        onToast={showToast}
      />
      <AdminLogin
        isOpen={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onSuccess={handleAdminLoginSuccess}
      />
      <Toast message={toastMessage} isVisible={toastVisible} />
      <AiAssistant
        isOpen={aiOpen}
        onOpen={() => setAiOpen(true)}
        onClose={() => setAiOpen(false)}
      />
      <BottomNav
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        onOpenOrders={openCart}
        onOpenAi={() => setAiOpen(true)}
      />

      {/* Footer */}
      <footer className="hidden sm:block border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center">
          <p className="text-sm text-neutral-400 dark:text-neutral-500">
            {t.brand} &copy; {new Date().getFullYear()} &middot; {t.tagline}
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <DarkModeProvider>
      <LanguageProvider>
        <TableProvider>
          <CartProvider>
            <AdminProvider>
              <NotificationsProvider>
                <PaymentReturnHandler />
                <MenuApp />
                <OrderNotificationWatcher />
              </NotificationsProvider>
            </AdminProvider>
          </CartProvider>
        </TableProvider>
      </LanguageProvider>
    </DarkModeProvider>
  );
}

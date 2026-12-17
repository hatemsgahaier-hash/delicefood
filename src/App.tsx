import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import AuthScreen from '@/screens/AuthScreen';
import ClientHome from '@/screens/client/ClientHome';
import CategoryProducts from '@/screens/client/CategoryProducts';
import RestaurantMenu from '@/screens/client/RestaurantMenu';
import CartScreen from '@/screens/client/CartScreen';
import OrderTracking from '@/screens/client/OrderTracking';
import OrderHistory from '@/screens/client/OrderHistory';
import ProfileScreen from '@/screens/ProfileScreen';
import StartScreen from '@/screens/client/StartScreen';
import RestaurateurDashboard from '@/screens/restaurateur/RestaurateurDashboard';
import LivreurDashboard from '@/screens/livreur/LivreurDashboard';
import NotificationBell from '@/components/NotificationBell';
import type { Restaurant, Order, Product, Supplement, Drink, Sauce, Category } from '@/lib/supabase';
import { addToCart } from '@/screens/client/CartScreen';
import { Home, ShoppingCart, Clock, User, UtensilsCrossed, Bike, Bell } from 'lucide-react';
import { Spinner } from '@/components/ui';

type ClientView =
  | { name: 'start' }
  | { name: 'home' }
  | { name: 'category'; category: Category; restaurant: Restaurant }
  | { name: 'menu'; restaurant: Restaurant }
  | { name: 'cart' }
  | { name: 'tracking'; orderId: string }
  | { name: 'history' }
  | { name: 'profile' };

type RestoView = 'dashboard' | 'profile';
type LivreurView = 'dashboard' | 'profile';

export default function App() {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Spinner />
      </div>
    );
  }

  if (!session || !profile) {
    return <AuthScreen />;
  }

  if (profile.role === 'client') return <ClientApp />;
  if (profile.role === 'restaurateur') return <RestaurateurApp />;
  if (profile.role === 'livreur') return <LivreurApp />;
  return null;
}

function ClientApp() {
  const { session } = useAuth();
  const [view, setView] = useState<ClientView>({ name: 'start' });
  const [toast, setToast] = useState<string | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const historyRef = useRef<ClientView[]>([]);

  const navigate = useCallback((next: ClientView) => {
    setView((prev) => {
      historyRef.current.push(prev);
      return next;
    });
  }, []);

  const goBack = useCallback((fallback?: ClientView) => {
    if (historyRef.current.length > 0) {
      const prev = historyRef.current.pop()!;
      setView(prev);
    } else if (fallback) {
      setView(fallback);
    } else {
      setView({ name: 'home' });
    }
  }, []);

  const refreshCartCount = useCallback(async () => {
    if (!session) return;
    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (!cart) { setCartCount(0); return; }
    const { count } = await supabase
      .from('cart_items')
      .select('*', { count: 'exact', head: true })
      .eq('cart_id', cart.id);
    setCartCount(count ?? 0);
  }, [session]);

  useEffect(() => {
    refreshCartCount();
  }, [refreshCartCount]);

  async function handleAddToCart(product: Product, supplements: Supplement[], drinks: Drink[], sauces: Sauce[], ingredients: string[]) {
    if (!session) return;
    await addToCart(session.user.id, product.restaurant_id, product, supplements, drinks, sauces, ingredients);
    setToast('Produit ajouté au panier');
    setTimeout(() => setToast(null), 2000);
    refreshCartCount();
  }

  const navActive = ['home', 'cart', 'history', 'profile'].includes(view.name) ? view.name : 'home';
  const showBottomNav = view.name !== 'start';

  function handleNavChange(key: string) {
    historyRef.current = [];
    setView({ name: key } as ClientView);
  }

  return (
    <div className={`min-h-screen bg-slate-50 ${showBottomNav ? 'pb-20' : ''}`}>
      {view.name === 'start' && (
        <StartScreen onCommander={() => navigate({ name: 'home' })} />
      )}
      {view.name === 'home' && (
        <ClientHome
          onSelectCategory={(cat, resto) => navigate({ name: 'category', category: cat, restaurant: resto })}
        />
      )}
      {view.name === 'category' && (
        <CategoryProducts
          category={view.category}
          restaurant={view.restaurant}
          onBack={() => goBack({ name: 'home' })}
          onAddToCart={handleAddToCart}
        />
      )}
      {view.name === 'menu' && (
        <RestaurantMenu
          restaurant={view.restaurant}
          onBack={() => goBack({ name: 'home' })}
          onAddToCart={handleAddToCart}
        />
      )}
      {view.name === 'cart' && (
        <CartScreen
          userId={session!.user.id}
          onBack={() => goBack({ name: 'home' })}
          onOrderPlaced={(order: Order) => { refreshCartCount(); navigate({ name: 'tracking', orderId: order.id }); }}
        />
      )}
      {view.name === 'tracking' && (
        <OrderTracking orderId={view.orderId} onBack={() => goBack({ name: 'history' })} />
      )}
      {view.name === 'history' && (
        <OrderHistory userId={session!.user.id} onSelectOrder={(id) => navigate({ name: 'tracking', orderId: id })} />
      )}
      {view.name === 'profile' && <ProfileScreen />}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      {showBottomNav && (
        <BottomNav
          items={[
            { key: 'home', icon: Home, label: 'Accueil' },
            { key: 'cart', icon: ShoppingCart, label: 'Panier', badge: cartCount },
            { key: 'history', icon: Clock, label: 'Commandes' },
            { key: 'profile', icon: User, label: 'Profil' },
          ]}
          active={navActive}
          onChange={handleNavChange}
        />
      )}
    </div>
  );
}

function RestaurateurApp() {
  const [view, setView] = useState<RestoView>('dashboard');

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {view === 'dashboard' && <RestaurateurDashboard />}
      {view === 'profile' && <ProfileScreen />}
      <BottomNav
        items={[
          { key: 'dashboard', icon: UtensilsCrossed, label: 'Restaurant' },
          { key: 'profile', icon: User, label: 'Profil' },
        ]}
        active={view}
        onChange={(key) => setView(key as RestoView)}
      />
    </div>
  );
}

function LivreurApp() {
  const [view, setView] = useState<LivreurView>('dashboard');

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {view === 'dashboard' && <LivreurDashboard />}
      {view === 'profile' && <ProfileScreen />}
      <BottomNav
        items={[
          { key: 'dashboard', icon: Bike, label: 'Livraisons' },
          { key: 'profile', icon: User, label: 'Profil' },
        ]}
        active={view}
        onChange={(key) => setView(key as LivreurView)}
      />
    </div>
  );
}

function BottomNav({
  items,
  active,
  onChange,
}: {
  items: { key: string; icon: typeof Home; label: string; badge?: number }[];
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-4 py-2">
      <div className="max-w-2xl mx-auto flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onChange(item.key)}
              className={`relative flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
                isActive ? 'text-orange-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
                {item.badge != null && item.badge > 0 && (
                  <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

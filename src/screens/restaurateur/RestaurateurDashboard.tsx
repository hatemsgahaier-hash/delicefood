import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Restaurant, Category, Product, Order, OrderItem, Delivery, Ingredient, Supplement, Drink, Sauce } from '@/lib/supabase';
import { Card, Spinner, Button, Input, Textarea, Select, Badge, EmptyState, Modal } from '@/components/ui';
import { UtensilsCrossed, Plus, Edit, Trash2, Package, LayoutGrid, Tag, Star, TrendingUp, DollarSign, Clock, Bike, Printer, Leaf, FlaskConical, AlertCircle, Check, CupSoda, Droplet, Search, User, Phone, Home } from 'lucide-react';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, DELIVERY_STATUS_LABELS, DELIVERY_STATUS_COLORS, formatPrice, formatDate, orderNumber } from '@/lib/constants';
import NotificationBell from '@/components/NotificationBell';
import ImageUpload from '@/components/ImageUpload';

type Tab = 'overview' | 'orders' | 'deliveries' | 'products' | 'categories' | 'ingredients' | 'supplements' | 'sauces' | 'drinks';

export default function RestaurateurDashboard() {
  const { profile } = useAuth();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [showRestaurantModal, setShowRestaurantModal] = useState(false);

  const loadRestaurant = useCallback(async () => {
    if (!profile) return;
    const { data } = await supabase.from('restaurants').select('*').eq('owner_id', profile.id).maybeSingle();
    setRestaurant(data as Restaurant | null);
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    loadRestaurant();
  }, [loadRestaurant]);

  if (loading) return <Spinner />;

  if (!restaurant) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6">
        <EmptyState
          icon={<UtensilsCrossed className="w-8 h-8" />}
          title="Aucun restaurant"
          message="Créez votre restaurant pour commencer à recevoir des commandes."
        />
        <div className="text-center mt-4">
          <Button onClick={() => setShowRestaurantModal(true)}>
            <Plus className="w-4 h-4" /> Créer mon restaurant
          </Button>
        </div>
        <RestaurantFormModal
          open={showRestaurantModal}
          onClose={() => setShowRestaurantModal(false)}
          onSaved={loadRestaurant}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{restaurant.name}</h1>
          <p className="text-sm text-slate-400">{restaurant.city}</p>
        </div>
        <div className="flex items-center gap-2 relative">
          <NotificationBell />
          <button
            onClick={async () => {
              const newVal = !restaurant.is_open;
              await supabase.from('restaurants').update({ is_open: newVal }).eq('id', restaurant.id);
              setRestaurant({ ...restaurant, is_open: newVal });
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer hover:shadow-sm ${
              restaurant.is_open
                ? 'bg-green-100 text-green-700 border-green-200 hover:bg-green-200'
                : 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200'
            }`}
          >
            {restaurant.is_open ? 'Ouvert' : 'Fermé'} — Cliquer pour basculer
          </button>
          <Button size="sm" variant="outline" onClick={() => setShowRestaurantModal(true)}>
            <Edit className="w-4 h-4" /> Modifier
          </Button>
        </div>
      </div>

      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl mb-6 overflow-x-auto">
        {([
          { key: 'overview', label: 'Aperçu', icon: TrendingUp },
          { key: 'orders', label: 'Commandes', icon: Package },
          { key: 'deliveries', label: 'Livraisons', icon: Bike },
          { key: 'products', label: 'Produits', icon: UtensilsCrossed },
          { key: 'categories', label: 'Catégories', icon: LayoutGrid },
          { key: 'ingredients', label: 'Ingrédients', icon: Leaf },
          { key: 'supplements', label: 'Suppléments', icon: FlaskConical },
          { key: 'sauces', label: 'Sauces', icon: Droplet },
          { key: 'drinks', label: 'Boissons', icon: CupSoda },
        ] as const).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
                tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && <OverviewTab restaurant={restaurant} />}
      {tab === 'orders' && <OrdersTab restaurantId={restaurant.id} restaurantName={restaurant.name} />}
      {tab === 'deliveries' && <DeliveriesTab restaurantId={restaurant.id} />}
      {tab === 'products' && <ProductsTab restaurantId={restaurant.id} />}
      {tab === 'categories' && <CategoriesTab restaurantId={restaurant.id} />}
      {tab === 'ingredients' && <IngredientsTab restaurantId={restaurant.id} />}
      {tab === 'supplements' && <SupplementsTab restaurantId={restaurant.id} />}
      {tab === 'sauces' && <SaucesTab restaurantId={restaurant.id} />}
      {tab === 'drinks' && <DrinksTab restaurantId={restaurant.id} />}

      <RestaurantFormModal
        open={showRestaurantModal}
        onClose={() => setShowRestaurantModal(false)}
        onSaved={loadRestaurant}
        existing={restaurant}
      />
    </div>
  );
}

function OverviewTab({ restaurant }: { restaurant: Restaurant }) {
  const [stats, setStats] = useState({ totalOrders: 0, pendingOrders: 0, revenue: 0, avgRating: 0 });

  useEffect(() => {
    (async () => {
      const { count } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('restaurant_id', restaurant.id);
      const { count: pendingCount } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('restaurant_id', restaurant.id).in('status', ['pending', 'accepted', 'preparing']);
      const { data: orders } = await supabase.from('orders').select('total').eq('restaurant_id', restaurant.id).eq('status', 'delivered');
      const revenue = (orders ?? []).reduce((sum: number, o: any) => sum + Number(o.total), 0);
      const { data: reviews } = await supabase.from('reviews').select('rating').eq('restaurant_id', restaurant.id);
      const avg = reviews && reviews.length > 0 ? reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length : 0;
      setStats({ totalOrders: count ?? 0, pendingOrders: pendingCount ?? 0, revenue, avgRating: avg });
    })();
  }, [restaurant.id]);

  const cards = [
    { label: 'Commandes totales', value: stats.totalOrders, icon: Package, color: 'text-blue-600 bg-blue-100' },
    { label: 'En cours', value: stats.pendingOrders, icon: Clock, color: 'text-orange-600 bg-orange-100' },
    { label: 'Chiffre d\'affaires',  /*value: formatPrice(stats.revenue),*/ Text:('--'), icon: DollarSign , color: 'text-green-600 bg-green-100' },
    { label: 'Note moyenne', value: stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)} ★` : 'N/A', icon: Star, color: 'text-amber-600 bg-amber-100' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Card key={c.label} className="p-5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${c.color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{c.value}</p>
            <p className="text-sm text-slate-400">{c.label}</p>
          </Card>
        );
      })}
    </div>
  );
}

function OrdersTab({ restaurantId, restaurantName }: { restaurantId: string; restaurantName: string }) {
  const [orders, setOrders] = useState<(Order & { order_items: OrderItem[]; deliveries: Delivery[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [deliveryEnabled, setDeliveryEnabled] = useState(true);
  const [minAmount, setMinAmount] = useState('0');
  const [autoAccept, setAutoAccept] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderClient, setOrderClient] = useState<{ full_name: string; phone: string | null } | null>(null);
  const [orderClientLoading, setOrderClientLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, order_items:order_items(*, product:products(category:categories(name))), deliveries:deliveries(*)')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false });
    setOrders((data as any[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 10000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  useEffect(() => {
    supabase.from('restaurants').select('delivery_enabled, min_delivery_amount, auto_accept_orders').eq('id', restaurantId).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setDeliveryEnabled((data as any).delivery_enabled);
          setMinAmount(String((data as any).min_delivery_amount ?? 0));
          setAutoAccept((data as any).auto_accept_orders ?? false);
        }
      });
  }, [restaurantId]);

  async function saveDeliverySettings() {
    setSavingSettings(true);
    setSettingsError(null);
    const { error } = await supabase.from('restaurants').update({
      delivery_enabled: deliveryEnabled,
      min_delivery_amount: parseFloat(minAmount) || 0,
      auto_accept_orders: autoAccept,
    }).eq('id', restaurantId);
    setSavingSettings(false);
    if (error) {
      setSettingsError('Échec de la sauvegarde: ' + error.message);
    } else {
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    }
  }

  async function toggleAutoAccept(checked: boolean) {
    setAutoAccept(checked);
    setSettingsError(null);
    const { error } = await supabase.from('restaurants').update({ auto_accept_orders: checked }).eq('id', restaurantId);
    if (error) {
      setSettingsError('Échec: ' + error.message);
      setAutoAccept(!checked);
    } else {
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    }
  }

  async function updateStatus(orderId: string, status: Order['status']) {
    await supabase.from('orders').update({ status }).eq('id', orderId);
    loadOrders();
  }

  function printReceipt(order: Order & { order_items: any[] }) {
    const win = window.open('', '_blank', 'width=400,height=600');
    if (!win) return;
    const itemsHtml = order.order_items.map((item: any) => {
      const catName = item.product?.category?.name;
      const label = catName ? `${catName} — ${item.name}` : item.name;
      const extras: string[] = [];
      if (item.ingredients && item.ingredients.length > 0)
        extras.push(`<tr><td colspan="2" style="padding-left:8px;font-size:17px;font-weight:900;color:#000">Ingrédients: ${item.ingredients.join(', ')}</td></tr>`);
      if (item.sauces && item.sauces.length > 0)
        extras.push(`<tr><td colspan="2" style="padding-left:8px;font-size:17px;font-weight:900;color:#000">Sauces: ${item.sauces.map((s: any) => s.name).join(', ')}</td></tr>`);
      if (item.supplements && item.supplements.length > 0)
        item.supplements.forEach((s: any) => {
          extras.push(`<tr><td style="padding-left:8px;font-size:17px;font-weight:900;color:#000">+ ${s.name}</td><td style="text-align:right;font-size:17px;font-weight:900;color:#000">${formatPrice(s.price * item.quantity)}</td></tr>`);
        });
      if (item.drinks && item.drinks.length > 0)
        item.drinks.forEach((d: any) => {
          extras.push(`<tr><td style="padding-left:8px;font-size:17px;font-weight:900;color:#000">+ ${d.name}</td><td style="text-align:right;font-size:17px;font-weight:900;color:#000">${formatPrice(d.price * item.quantity)}</td></tr>`);
        });
      
      return `<tr>
        <td>${item.quantity}× ${label}</td>
        <td style="text-align:right">${formatPrice(item.unit_price * item.quantity)}</td>
      </tr>${extras.join('')}`;
    }).join('');
    const num = orderNumber(order.id);
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ticket #${num}</title>
      <style>
        @page { size: 58mm auto; margin: 0; }
        html, body { width: 100%; margin: 0; padding: 0; }
        * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #000 !important; }
        body { width: 100%; padding: 1mm 1mm 3mm; color: #000; font-weight: 900; font-size: 19px; line-height: 1.2; text-align: left; }
        h1 { font-size: 27px; line-height: 1.05; text-align: left; margin: 0 0 7px; font-weight: 900; }
        .info { font-size: 18px; line-height: 1.2; text-align: left; margin-bottom: 9px; color: #000; font-weight: 900; }
        table { width: 100%; table-layout: fixed; font-size: 19px; line-height: 1.2; border-collapse: collapse; }
        td { padding: 5px 0; vertical-align: top; overflow-wrap: anywhere; }
        td:first-child { width: 72%; padding-right: 5px; }
        td:last-child { width: 28%; white-space: nowrap; }
        .total { border-top: 2px dashed #000; margin-top: 9px; padding-top: 10px; font-size: 26px; line-height: 1.1; font-weight: 900; display: flex; justify-content: space-between; }
        .addr { font-size: 18px; line-height: 1.2; margin: 9px 0; padding: 7px 0; border-top: 2px dashed #000; border-bottom: 2px dashed #000; overflow-wrap: anywhere; }
        .footer { text-align: left; font-size: 18px; line-height: 1.2; margin-top: 14px; color: #000; font-weight: 900; }
        @media print {
          html, body { width: 100% !important; }
          * { color: #000 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style></head><body>
      <h1>${restaurantName}</h1>
      <div class="info">Ticket de caisse<br>${formatDate(order.created_at)}</div>
      <div class="info">Commande N°${num}</div>
      <table>${itemsHtml}</table>
      <div class="addr">Livraison: ${order.delivery_address.street}, ${order.delivery_address.city}</div>
      <div class="total"><span>TOTAL</span><span>${formatPrice(order.total)}</span></div>
      ${order.notes ? `<div class="info" style="text-align:left">Notes: ${order.notes}</div>` : ''}
      <div class="footer">Merci de votre confiance!</div>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 500);
  }

  async function assignDriver(orderId: string, driverId: string) {
    await supabase.from('deliveries').insert({
      order_id: orderId,
      driver_id: driverId,
      status: 'pending',
    });
    await supabase.from('orders').update({ status: 'driver_assigned' }).eq('id', orderId);
    loadOrders();
  }

  if (loading) return <Spinner />;

  const currentOrder = selectedOrder ? orders.find((o) => o.id === selectedOrder) : null;

  const filteredOrders = orderSearch.trim()
    ? orders.filter((o) => {
        const q = orderSearch.toLowerCase().trim();
        const num = orderNumber(o.id);
        if (num.includes(q)) return true;
        return o.order_items.some((item) => item.name.toLowerCase().includes(q));
      })
    : orders;

  return (
    <div>
      <Card className="p-4 mb-4">
        <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Bike className="w-5 h-5 text-orange-500" /> Paramètres de livraison
        </h2>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={deliveryEnabled}
              onChange={(e) => setDeliveryEnabled(e.target.checked)}
              className="w-4 h-4 rounded accent-orange-500"
            />
            <span className="text-sm font-medium text-slate-700">Livraison disponible</span>
          </label>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-500 mb-1">Montant minimum de commande (€)</label>
            <input
              type="number"
              step="0.01"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-orange-400"
            />
          </div>
          <Button size="sm" onClick={saveDeliverySettings} disabled={savingSettings}>
            {savingSettings ? 'Sauvegarde...' : 'Enregistrer'}
          </Button>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoAccept}
              onChange={(e) => toggleAutoAccept(e.target.checked)}
              className="w-4 h-4 rounded accent-orange-500"
            />
            <span className="text-sm font-medium text-slate-700">Acceptation automatique des commandes</span>
          </label>
          <p className="text-xs text-slate-400 mt-1 ml-6">
            Si activé, les nouvelles commandes passent automatiquement en « En préparation ». Sinon, vous devez les accepter manuellement.
          </p>
        </div>
        {settingsSaved && (
          <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
            <Check className="w-3 h-3" /> Paramètres sauvegardés avec succès
          </p>
        )}
        {settingsError && (
          <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {settingsError}
          </p>
        )}
      </Card>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={orderSearch}
          onChange={(e) => setOrderSearch(e.target.value)}
          placeholder="Rechercher par numéro de commande ou produit..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-orange-400"
        />
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState icon={<Package className="w-8 h-8" />} title={orderSearch ? "Aucun résultat" : "Aucune commande"} message={orderSearch ? "Aucune commande ne correspond à votre recherche." : "Les nouvelles commandes apparaîtront ici."} />
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const num = orderNumber(order.id);
            return (
            <Card key={order.id} className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="font-bold text-slate-900">N°{num}</span>
                  <p className="text-xs text-slate-400">{formatDate(order.created_at)}</p>
                </div>
                <Badge className={ORDER_STATUS_COLORS[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Badge>
              </div>

              <div className="text-sm text-slate-600 mb-3">
                {order.order_items.map((item) => (
                  <div key={item.id}>{item.quantity}× {item.name}</div>
                ))}
              </div>

              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-slate-400">{order.delivery_address.street}, {order.delivery_address.city}</span>
                <span className="font-bold text-slate-900">{formatPrice(order.total)}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {order.status === 'pending' && (
                  <>
                    <Button size="sm" onClick={() => updateStatus(order.id, 'accepted')}>Accepter</Button>
                    <Button size="sm" variant="danger" onClick={() => updateStatus(order.id, 'refused')}>Refuser</Button>
                  </>
                )}
                {order.status === 'accepted' && (
                  <Button size="sm" onClick={() => updateStatus(order.id, 'preparing')}>Commencer préparation</Button>
                )}
                {['accepted', 'preparing', 'ready', 'awaiting_driver', 'driver_assigned', 'driver_enroute', 'delivered'].includes(order.status) && (
                  <Button size="sm" variant="outline" onClick={() => printReceipt(order)}>
                    <Printer className="w-4 h-4" /> Ticket
                  </Button>
                )}
                {order.status === 'preparing' && (
                  <Button size="sm" onClick={() => updateStatus(order.id, 'ready')}>Marquer comme prête</Button>
                )}
                {order.status === 'ready' && (
                  <DriverAssign orderId={order.id} onAssign={assignDriver} />
                )}
                <Button size="sm" variant="ghost" onClick={async () => {
                  setSelectedOrder(order.id);
                  setOrderClient(null);
                  setOrderClientLoading(true);
                  const { data: client } = await supabase
                    .from('profiles')
                    .select('full_name, phone')
                    .eq('id', order.client_id)
                    .maybeSingle();
                  setOrderClient(client as { full_name: string; phone: string | null } | null);
                  setOrderClientLoading(false);
                }}>Détails</Button>
              </div>
            </Card>
            );})}
        </div>
      )}

      <Modal open={!!currentOrder} onClose={() => { setSelectedOrder(null); setOrderClient(null); }} title="Détails de la commande">
        {currentOrder && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Numéro de commande</p>
                <p className="text-lg font-bold text-slate-900">N°{orderNumber(currentOrder.id)}</p>
              </div>
              <Badge className={ORDER_STATUS_COLORS[currentOrder.status]}>{ORDER_STATUS_LABELS[currentOrder.status]}</Badge>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-sm text-slate-400 mb-2">Client</p>
              {orderClientLoading ? (
                <p className="text-sm text-slate-400">Chargement...</p>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm text-slate-700">
                    <User className="w-4 h-4 text-slate-400" />
                    <span className="font-medium">{orderClient?.full_name ?? '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-700">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span>{orderClient?.phone ?? '—'}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-sm text-slate-400 mb-2">Adresse de livraison</p>
              <div className="flex items-start gap-2 text-sm text-slate-700">
                <Home className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <p className="font-medium">{currentOrder.delivery_address.label}</p>
                  <p>{currentOrder.delivery_address.street}</p>
                  <p>{currentOrder.delivery_address.city}{currentOrder.delivery_address.postal_code ? ` ${currentOrder.delivery_address.postal_code}` : ''}</p>
                </div>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <p className="text-sm text-slate-400 mb-2">Articles</p>
              {currentOrder.order_items.map((item) => (
                <div key={item.id} className="py-2 border-b border-slate-50 last:border-0">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{item.quantity}× {item.name}</span>
                    <span>{formatPrice(item.unit_price * item.quantity)}</span>
                  </div>
                  {item.ingredients && item.ingredients.length > 0 && (
                    <p className="text-xs text-slate-400 mt-1 ml-4">Ingrédients: {item.ingredients.join(', ')}</p>
                  )}
                  {item.supplements && item.supplements.length > 0 && (
                    <p className="text-xs text-slate-400 mt-1 ml-4">+ Suppléments: {item.supplements.map((s) => s.name).join(', ')}</p>
                  )}
                  {item.drinks && item.drinks.length > 0 && (
                    <p className="text-xs text-slate-400 mt-1 ml-4">+ Boissons: {item.drinks.map((d) => d.name).join(', ')}</p>
                  )}
                  {item.sauces && item.sauces.length > 0 && (
                    <p className="text-xs text-slate-400 mt-1 ml-4">Sauces: {item.sauces.map((s) => s.name).join(', ')}</p>
                  )}
                </div>
              ))}
              <div className="border-t border-slate-100 pt-2 flex justify-between font-bold">
                <span>Total</span><span>{formatPrice(currentOrder.total)}</span>
              </div>
            </div>
            {currentOrder.notes && (
              <div>
                <p className="text-sm text-slate-400">Notes</p>
                <p className="text-slate-600">{currentOrder.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function DriverAssign({ orderId, onAssign }: { orderId: string; onAssign: (orderId: string, driverId: string) => void }) {
  const [drivers, setDrivers] = useState<{ id: string; full_name: string }[]>([]);

  useEffect(() => {
    supabase.from('profiles').select('id, full_name').eq('role', 'livreur').eq('is_available', true)
      .then(({ data }) => setDrivers((data as any[]) ?? []));
  }, []);

  const [open, setOpen] = useState(false);

  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        <Plus className="w-4 h-4" /> Affecter un livreur
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Affecter un livreur">
        {drivers.length === 0 ? (
          <p className="text-sm text-slate-400">Aucun livreur disponible pour le moment.</p>
        ) : (
          <div className="space-y-2">
            {drivers.map((d) => (
              <button
                key={d.id}
                onClick={() => { onAssign(orderId, d.id); setOpen(false); }}
                className="w-full p-3 rounded-xl border border-slate-200 text-left hover:bg-slate-50 transition-colors"
              >
                <span className="font-medium text-slate-700">{d.full_name}</span>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}

function DeliveriesTab({ restaurantId }: { restaurantId: string }) {
  const [deliveries, setDeliveries] = useState<(Delivery & { order: Order & { order_items: OrderItem[] } })[]>([]);
  const [loading, setLoading] = useState(true);
  const [drivers, setDrivers] = useState<{ id: string; full_name: string; is_available: boolean }[]>([]);
  const [reassigning, setReassigning] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('deliveries')
      .select('*, order:orders(*, order_items:order_items(*))')
      .eq('order.restaurant_id', restaurantId)
      .order('assigned_at', { ascending: false });
    setDeliveries((data as any[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, is_available').eq('role', 'livreur')
      .then(({ data }) => setDrivers((data as any[]) ?? []));
  }, []);

  async function reassignDriver(deliveryId: string, newDriverId: string) {
    await supabase.from('deliveries').update({ driver_id: newDriverId, status: 'pending' }).eq('id', deliveryId);
    setReassigning(null);
    load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <h2 className="font-bold text-slate-900 mb-4">Gestion des livraisons</h2>
      {deliveries.length === 0 ? (
        <EmptyState icon={<Bike className="w-8 h-8" />} title="Aucune livraison" message="Les livraisons de vos commandes apparaîtront ici." />
      ) : (
        <div className="space-y-3">
          {deliveries.map((delivery) => (
            <Card key={delivery.id} className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="font-bold text-slate-900">N°{orderNumber(delivery.order.id)}</span>
                  <p className="text-xs text-slate-400">{formatDate(delivery.assigned_at)}</p>
                </div>
                <Badge className={DELIVERY_STATUS_COLORS[delivery.status]}>
                  {DELIVERY_STATUS_LABELS[delivery.status]}
                </Badge>
              </div>

              <div className="text-sm text-slate-600 mb-3 border-t border-slate-100 pt-2">
                {delivery.order.order_items.map((item) => (
                  <div key={item.id}>{item.quantity}× {item.name}</div>
                ))}
              </div>

              <div className="flex items-center justify-between text-sm">
                <div>
                  <span className="text-slate-400">Livreur: </span>
                  <span className="font-medium text-slate-700">
                    {drivers.find((d) => d.id === delivery.driver_id)?.full_name ?? 'Non affecté'}
                  </span>
                </div>
                <span className="font-bold text-slate-900">{formatPrice(delivery.order.total)}</span>
              </div>

              {delivery.status !== 'delivered' && delivery.status !== 'refused' && (
                <div className="mt-3">
                  {reassigning === delivery.id ? (
                    <div className="flex gap-2 flex-wrap">
                      {drivers.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => reassignDriver(delivery.id, d.id)}
                          disabled={!d.is_available}
                          className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-all ${
                            d.is_available
                              ? 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
                              : 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                          }`}
                        >
                          {d.full_name} {d.is_available ? '' : '(indispo.)'}
                        </button>
                      ))}
                      <button onClick={() => setReassigning(null)} className="text-xs px-3 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => setReassigning(delivery.id)}>
                      {delivery.driver_id ? 'Modifier l\'affectation' : 'Affecter un livreur'}
                    </Button>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductsTab({ restaurantId }: { restaurantId: string }) {
  const [products, setProducts] = useState<(Product & { category: Category })[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('products').select('*, category:categories(*)').eq('restaurant_id', restaurantId).order('name');
    setProducts((data as any[]) ?? []);
    const { data: cats } = await supabase.from('categories').select('*').eq('restaurant_id', restaurantId).order('name');
    setCategories((cats as Category[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { load(); }, [load]);

  async function toggleAvailability(product: Product) {
    await supabase.from('products').update({ is_available: !product.is_available }).eq('id', product.id);
    load();
  }

  async function deleteProduct(id: string) {
    await supabase.from('products').delete().eq('id', id);
    load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-bold text-slate-900">Produits ({products.length})</h2>
        <Button size="sm" onClick={() => { setEditing(null); setShowModal(true); }}>
          <Plus className="w-4 h-4" /> Ajouter
        </Button>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={productSearch}
          onChange={(e) => setProductSearch(e.target.value)}
          placeholder="Rechercher un produit..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-orange-400"
        />
      </div>

      {products.length === 0 ? (
        <EmptyState icon={<UtensilsCrossed className="w-8 h-8" />} title="Aucun produit" message="Ajoutez vos premiers produits au menu." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {products
            .filter((p) => {
              const q = productSearch.toLowerCase().trim();
              if (!q) return true;
              return p.name.toLowerCase().includes(q) || (p.category?.name ?? '').toLowerCase().includes(q);
            })
            .map((p) => (
            <Card key={p.id} className="p-4 flex gap-3">
              <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0">
                {p.image_url && <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-slate-900 truncate">{p.name}</h3>
                <p className="text-xs text-slate-400">{p.category?.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-bold text-slate-700">{formatPrice(p.price)}</span>
                  {p.promotion_price && p.promotion_price < p.price && (
                    <Badge className="bg-orange-100 text-orange-700 border-orange-200">
                      <Tag className="w-3 h-3" /> Promo
                    </Badge>
                  )}
                </div>
                <div className="flex gap-1 mt-2">
                  <button onClick={() => toggleAvailability(p)} className={`text-xs px-2 py-1 rounded-lg font-medium ${p.is_available ? 'text-green-600 bg-green-50' : 'text-gray-500 bg-gray-100'}`}>
                    {p.is_available ? 'Disponible' : 'Indisponible'}
                  </button>
                  <button onClick={() => { setEditing(p); setShowModal(true); }} className="text-xs px-2 py-1 rounded-lg text-blue-600 bg-blue-50">
                    <Edit className="w-3 h-3" />
                  </button>
                  <button onClick={() => deleteProduct(p.id)} className="text-xs px-2 py-1 rounded-lg text-red-500 bg-red-50">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </Card>
            ))}
        </div>
      )}

      <ProductFormModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSaved={load}
        restaurantId={restaurantId}
        categories={categories}
        product={editing}
      />
    </div>
  );
}

function ProductFormModal({
  open, onClose, onSaved, restaurantId, categories, product,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  restaurantId: string;
  categories: Category[];
  product: Product | null;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [promoPrice, setPromoPrice] = useState('');
  const [available, setAvailable] = useState(true);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [restaurantIngredients, setRestaurantIngredients] = useState<Ingredient[]>([]);
  const [selectedSuppIds, setSelectedSuppIds] = useState<string[]>([]);
  const [restaurantSupplements, setRestaurantSupplements] = useState<Supplement[]>([]);
  const [selectedDrinkIds, setSelectedDrinkIds] = useState<string[]>([]);
  const [restaurantDrinks, setRestaurantDrinks] = useState<Drink[]>([]);
  const [selectedSauceIds, setSelectedSauceIds] = useState<string[]>([]);
  const [restaurantSauces, setRestaurantSauces] = useState<Sauce[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('ingredients').select('*').eq('restaurant_id', restaurantId).order('name')
      .then(({ data }) => setRestaurantIngredients((data as Ingredient[]) ?? []));
    supabase.from('supplements').select('*').eq('restaurant_id', restaurantId).order('name')
      .then(({ data }) => setRestaurantSupplements((data as Supplement[]) ?? []));
    supabase.from('drinks').select('*').eq('restaurant_id', restaurantId).order('name')
      .then(({ data }) => setRestaurantDrinks((data as Drink[]) ?? []));
    supabase.from('sauces').select('*').eq('restaurant_id', restaurantId).order('name')
      .then(({ data }) => setRestaurantSauces((data as Sauce[]) ?? []));
  }, [restaurantId, open]);

  useEffect(() => {
    if (product) {
      setName(product.name);
      setDescription(product.description ?? '');
      setPrice(String(product.price));
      setCategoryId(product.category_id);
      setImageUrl(product.image_url ?? '');
      setPromoPrice(product.promotion_price ? String(product.promotion_price) : '');
      setAvailable(product.is_available);
      setSelectedIngredients(product.ingredients ?? []);
      supabase
        .from('product_supplements')
        .select('supplement_id')
        .eq('product_id', product.id)
        .then(({ data: prodSupps }) => {
          setSelectedSuppIds((prodSupps ?? []).map((row: any) => row.supplement_id).filter(Boolean));
        });
      supabase
        .from('product_drinks')
        .select('drink_id')
        .eq('product_id', product.id)
        .then(({ data: prodDrinks }) => {
          setSelectedDrinkIds((prodDrinks ?? []).map((row: any) => row.drink_id).filter(Boolean));
        });
      supabase
        .from('product_sauces')
        .select('sauce_id')
        .eq('product_id', product.id)
        .then(({ data: prodSauces }) => {
          setSelectedSauceIds((prodSauces ?? []).map((row: any) => row.sauce_id).filter(Boolean));
        });
    } else {
      setName(''); setDescription(''); setPrice(''); setCategoryId(categories[0]?.id ?? '');
      setImageUrl(''); setPromoPrice(''); setAvailable(true); setSelectedIngredients([]); setSelectedSuppIds([]); setSelectedDrinkIds([]); setSelectedSauceIds([]);
    }
  }, [product, open, categories]);

  function toggleIngredient(ingName: string) {
    setSelectedIngredients((prev) =>
      prev.includes(ingName) ? prev.filter((i) => i !== ingName) : [...prev, ingName]
    );
  }
  function toggleAllIngredients() {
    setSelectedIngredients((prev) =>
      prev.length === restaurantIngredients.length ? [] : restaurantIngredients.map((i) => i.name)
    );
  }

  function toggleSupplement(id: string) {
    setSelectedSuppIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }
  function toggleAllSupplements() {
    setSelectedSuppIds((prev) =>
      prev.length === restaurantSupplements.length ? [] : restaurantSupplements.map((s) => s.id)
    );
  }

  function toggleDrink(id: string) {
    setSelectedDrinkIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  }
  function toggleAllDrinks() {
    setSelectedDrinkIds((prev) =>
      prev.length === restaurantDrinks.length ? [] : restaurantDrinks.map((d) => d.id)
    );
  }

  function toggleSauce(id: string) {
    setSelectedSauceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }
  function toggleAllSauces() {
    setSelectedSauceIds((prev) =>
      prev.length === restaurantSauces.length ? [] : restaurantSauces.map((s) => s.id)
    );
  }

  async function save() {
    if (!name || !price || !categoryId) return;
    setSaving(true);
    setError(null);
    const payload = {
      restaurant_id: restaurantId,
      category_id: categoryId,
      name,
      description: description || null,
      price: parseFloat(price),
      image_url: imageUrl || null,
      promotion_price: promoPrice ? parseFloat(promoPrice) : null,
      is_available: available,
      ingredients: selectedIngredients,
    };
    let productId = product?.id;
    if (product) {
      const { error: updateError } = await supabase.from('products').update(payload).eq('id', product.id);
      if (updateError) { setError('L\'enregistrement a échoué, veuillez réessayer.'); setSaving(false); return; }
    } else {
      const { data: newProd, error: insertError } = await supabase.from('products').insert(payload).select().single();
      if (insertError) { setError('L\'enregistrement a échoué, veuillez réessayer.'); setSaving(false); return; }
      productId = newProd?.id;
    }
    if (productId) {
      await supabase.from('product_supplements').delete().eq('product_id', productId);
      for (const suppId of selectedSuppIds) {
        await supabase.from('product_supplements').insert({ product_id: productId, supplement_id: suppId });
      }
      await supabase.from('product_drinks').delete().eq('product_id', productId);
      for (const drinkId of selectedDrinkIds) {
        await supabase.from('product_drinks').insert({ product_id: productId, drink_id: drinkId });
      }
      await supabase.from('product_sauces').delete().eq('product_id', productId);
      for (const sauceId of selectedSauceIds) {
        await supabase.from('product_sauces').insert({ product_id: productId, sauce_id: sauceId });
      }
    }
    setSaving(false);
    onClose();
    onSaved();
  }

  return (
    <Modal open={open} onClose={onClose} title={product ? 'Modifier le produit' : 'Nouveau produit'}>
      <div className="space-y-3">
        <Input label="Nom" value={name} onChange={(e) => setName(e.target.value)} />
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Prix (€)" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
          <Input label="Prix promo (€)" type="number" step="0.01" value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} />
        </div>
        <Select label="Catégorie" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <ImageUpload label="Image du produit" value={imageUrl || null} onChange={(url) => setImageUrl(url ?? '')} folder={`products/${restaurantId}`} />

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-slate-700">Ingrédients</label>
            {restaurantIngredients.length > 0 && (
              <button type="button" onClick={toggleAllIngredients} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
                {selectedIngredients.length === restaurantIngredients.length ? 'Tout désélectionner' : 'Tout sélectionner'}
              </button>
            )}
          </div>
          {restaurantIngredients.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Aucun ingrédient créé. Ajoutez-en dans l'onglet Ingrédients.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {restaurantIngredients.map((ing) => {
                const checked = selectedIngredients.includes(ing.name);
                return (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => toggleIngredient(ing.name)}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all text-left ${
                      checked ? 'border-orange-400 bg-orange-50' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {ing.image_url ? (
                        <img src={ing.image_url} alt={ing.name} className="w-full h-full object-contain" />
                      ) : (
                        <Leaf className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                    <span className="flex-1 text-xs font-medium text-slate-700 truncate">{ing.name}</span>
                    <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${
                      checked ? 'bg-orange-500' : 'border border-slate-300'
                    }`}>
                      {checked && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-slate-700">Sauces</label>
            {restaurantSauces.length > 0 && (
              <button type="button" onClick={toggleAllSauces} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
                {selectedSauceIds.length === restaurantSauces.length ? 'Tout désélectionner' : 'Tout sélectionner'}
              </button>
            )}
          </div>
          {restaurantSauces.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Aucune sauce créée. Ajoutez-en dans l'onglet Sauces.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {restaurantSauces.map((suc) => {
                const checked = selectedSauceIds.includes(suc.id);
                return (
                  <button
                    key={suc.id}
                    type="button"
                    onClick={() => toggleSauce(suc.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all text-left ${
                      checked ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {suc.image_url ? (
                        <img src={suc.image_url} alt={suc.name} className="w-full h-full object-contain" />
                      ) : (
                        <Droplet className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-xs font-medium text-slate-700 truncate">{suc.name}</span>
                    </div>
                    <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${
                      checked ? 'bg-amber-500' : 'border border-slate-300'
                    }`}>
                      {checked && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-slate-700">Suppléments</label>
            {restaurantSupplements.length > 0 && (
              <button type="button" onClick={toggleAllSupplements} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
                {selectedSuppIds.length === restaurantSupplements.length ? 'Tout désélectionner' : 'Tout sélectionner'}
              </button>
            )}
          </div>
          {restaurantSupplements.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Aucun supplément créé. Ajoutez-en dans l'onglet Suppléments.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {restaurantSupplements.map((sup) => {
                const checked = selectedSuppIds.includes(sup.id);
                return (
                  <button
                    key={sup.id}
                    type="button"
                    onClick={() => toggleSupplement(sup.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all text-left ${
                      checked ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {sup.image_url ? (
                        <img src={sup.image_url} alt={sup.name} className="w-full h-full object-contain" />
                      ) : (
                        <FlaskConical className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-xs font-medium text-slate-700 truncate">{sup.name}</span>
                      <span className="block text-[10px] text-orange-600 font-semibold">{formatPrice(sup.price)}</span>
                    </div>
                    <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${
                      checked ? 'bg-blue-500' : 'border border-slate-300'
                    }`}>
                      {checked && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-slate-700">Boissons</label>
            {restaurantDrinks.length > 0 && (
              <button type="button" onClick={toggleAllDrinks} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
                {selectedDrinkIds.length === restaurantDrinks.length ? 'Tout désélectionner' : 'Tout sélectionner'}
              </button>
            )}
          </div>
          {restaurantDrinks.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Aucune boisson créée. Ajoutez-en dans l'onglet Boissons.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {restaurantDrinks.map((drk) => {
                const checked = selectedDrinkIds.includes(drk.id);
                return (
                  <button
                    key={drk.id}
                    type="button"
                    onClick={() => toggleDrink(drk.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all text-left ${
                      checked ? 'border-green-400 bg-green-50' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {drk.image_url ? (
                        <img src={drk.image_url} alt={drk.name} className="w-full h-full object-contain" />
                      ) : (
                        <CupSoda className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-xs font-medium text-slate-700 truncate">{drk.name}</span>
                      <span className="block text-[10px] text-orange-600 font-semibold">{formatPrice(drk.price)}</span>
                    </div>
                    <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${
                      checked ? 'bg-green-500' : 'border border-slate-300'
                    }`}>
                      {checked && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} className="w-4 h-4 accent-orange-500" />
          Disponible à la vente
        </label>

        <Button onClick={save} disabled={saving} className="w-full">{saving ? 'Enregistrement...' : 'Enregistrer'}</Button>
      </div>
    </Modal>
  );
}

function CategoriesTab({ restaurantId }: { restaurantId: string }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState('');
  const [editImage, setEditImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('categories').select('*').eq('restaurant_id', restaurantId).order('sort_order');
    setCategories((data as Category[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { load(); }, [load]);

  async function addCategory() {
    if (!newName) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from('categories').insert({ restaurant_id: restaurantId, name: newName, image_url: newImage });
    if (insertError) {
      setError('L\'ajout a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setNewName('');
    setNewImage(null);
    setSaving(false);
    load();
  }

  async function updateCategory(id: string) {
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase.from('categories').update({ name: editName, image_url: editImage }).eq('id', id);
    if (updateError) {
      setError('La modification a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setEditing(null);
    setSaving(false);
    load();
  }

  async function deleteCategory(id: string) {
    setError(null);
    const { error: deleteError } = await supabase.from('categories').delete().eq('id', id);
    if (deleteError) {
      setError('La suppression a échoué, veuillez réessayer.');
      return;
    }
    load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <h2 className="font-bold text-slate-900 mb-4">Catégories du menu</h2>

      <Card className="p-4 mb-4 space-y-3">
        <Input label="Nom de la catégorie" placeholder="Ex: Pizzas, Sandwichs..." value={newName} onChange={(e) => setNewName(e.target.value)} />
        <ImageUpload label="Image de la catégorie" value={newImage} onChange={setNewImage} folder={`categories/${restaurantId}`} />
        <Button onClick={addCategory} disabled={saving} className="w-full">{saving ? 'Enregistrement...' : 'Ajouter la catégorie'}</Button>
      </Card>
      {error && (
        <div className="flex items-center gap-2 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {categories.length === 0 ? (
        <EmptyState icon={<LayoutGrid className="w-8 h-8" />} title="Aucune catégorie" message="Créez des catégories pour organiser votre menu." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => (
            <Card key={cat.id} className="p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {cat.image_url ? (
                  <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                ) : (
                  <LayoutGrid className="w-5 h-5 text-slate-300" />
                )}
              </div>
              {editing?.id === cat.id ? (
                <div className="flex-1 space-y-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-orange-400"
                    autoFocus
                  />
                  <ImageUpload label="" value={editImage} onChange={setEditImage} folder={`categories/${restaurantId}`} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => updateCategory(cat.id)}>OK</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="flex-1 font-medium text-slate-700 text-sm">{cat.name}</span>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(cat); setEditName(cat.name); setEditImage(cat.image_url); }} className="text-xs px-2 py-1 rounded-lg text-blue-600 bg-blue-50">
                      <Edit className="w-3 h-3" />
                    </button>
                    <button onClick={() => deleteCategory(cat.id)} className="text-xs px-2 py-1 rounded-lg text-red-500 bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function IngredientsTab({ restaurantId }: { restaurantId: string }) {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [editName, setEditName] = useState('');
  const [editImage, setEditImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('ingredients').select('*').eq('restaurant_id', restaurantId).order('name');
    setIngredients((data as Ingredient[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { load(); }, [load]);

  async function addIngredient() {
    if (!newName) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from('ingredients').insert({ restaurant_id: restaurantId, name: newName, image_url: newImage, is_available: true });
    if (insertError) {
      setError('L\'ajout a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setNewName('');
    setNewImage(null);
    setSaving(false);
    load();
  }

  async function updateIngredient(id: string) {
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase.from('ingredients').update({ name: editName, image_url: editImage }).eq('id', id);
    if (updateError) {
      setError('La modification a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setEditing(null);
    setSaving(false);
    load();
  }

  async function deleteIngredient(id: string) {
    setError(null);
    const { error: deleteError } = await supabase.from('ingredients').delete().eq('id', id);
    if (deleteError) {
      setError('La suppression a échoué, veuillez réessayer.');
      return;
    }
    load();
  }

  async function toggleIngredientAvailability(ing: Ingredient) {
    await supabase.from('ingredients').update({ is_available: !ing.is_available }).eq('id', ing.id);
    load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <h2 className="font-bold text-slate-900 mb-4">Ingrédients</h2>

      <Card className="p-4 mb-4 space-y-3">
        <Input label="Nom de l'ingrédient" placeholder="Ex: Tomate, Fromage..." value={newName} onChange={(e) => setNewName(e.target.value)} />
        <ImageUpload label="Image de l'ingrédient" value={newImage} onChange={setNewImage} folder={`ingredients/${restaurantId}`} shape="round" />
        <Button onClick={addIngredient} disabled={saving} className="w-full">{saving ? 'Enregistrement...' : 'Ajouter l\'ingrédient'}</Button>
      </Card>
      {error && (
        <div className="flex items-center gap-2 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {ingredients.length === 0 ? (
        <EmptyState icon={<Leaf className="w-8 h-8" />} title="Aucun ingrédient" message="Ajoutez des ingrédients pour vos produits." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ingredients.map((ing) => (
            <Card key={ing.id} className="p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {ing.image_url ? (
                  <img src={ing.image_url} alt={ing.name} className="w-full h-full object-contain" />
                ) : (
                  <Leaf className="w-5 h-5 text-slate-300" />
                )}
              </div>
              {editing?.id === ing.id ? (
                <div className="flex-1 space-y-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-orange-400"
                    autoFocus
                  />
                  <ImageUpload label="" value={editImage} onChange={setEditImage} folder={`ingredients/${restaurantId}`} shape="round" />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => updateIngredient(ing.id)}>OK</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="flex-1 font-medium text-slate-700 text-sm">{ing.name}</span>
                  <button onClick={() => toggleIngredientAvailability(ing)} className={`text-xs px-2 py-1 rounded-lg font-medium ${ing.is_available ? 'text-green-600 bg-green-50' : 'text-gray-500 bg-gray-100'}`}>
                    {ing.is_available ? 'Disponible' : 'Indisponible'}
                  </button>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(ing); setEditName(ing.name); setEditImage(ing.image_url); }} className="text-xs px-2 py-1 rounded-lg text-blue-600 bg-blue-50">
                      <Edit className="w-3 h-3" />
                    </button>
                    <button onClick={() => deleteIngredient(ing.id)} className="text-xs px-2 py-1 rounded-lg text-red-500 bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function SupplementsTab({ restaurantId }: { restaurantId: string }) {
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Supplement | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editImage, setEditImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('supplements').select('*').eq('restaurant_id', restaurantId).order('name');
    setSupplements((data as Supplement[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { load(); }, [load]);

  async function addSupplement() {
    if (!newName || !newPrice) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from('supplements').insert({ restaurant_id: restaurantId, name: newName, price: parseFloat(newPrice), image_url: newImage, is_available: true });
    if (insertError) {
      setError('L\'ajout a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setNewName('');
    setNewPrice('');
    setNewImage(null);
    setSaving(false);
    load();
  }

  async function updateSupplement(id: string) {
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase.from('supplements').update({ name: editName, price: parseFloat(editPrice), image_url: editImage }).eq('id', id);
    if (updateError) {
      setError('La modification a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setEditing(null);
    setSaving(false);
    load();
  }

  async function deleteSupplement(id: string) {
    setError(null);
    const { error: deleteError } = await supabase.from('supplements').delete().eq('id', id);
    if (deleteError) {
      setError('La suppression a échoué, veuillez réessayer.');
      return;
    }
    load();
  }

  async function toggleSupplementAvailability(sup: Supplement) {
    await supabase.from('supplements').update({ is_available: !sup.is_available }).eq('id', sup.id);
    load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <h2 className="font-bold text-slate-900 mb-4">Suppléments</h2>

      <Card className="p-4 mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Nom du supplément" placeholder="Ex: Sauce extra..." value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Input label="Prix (€)" type="number" step="0.01" placeholder="0.00" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
        </div>
        <ImageUpload label="Image du supplément" value={newImage} onChange={setNewImage} folder={`supplements/${restaurantId}`} />
        <Button onClick={addSupplement} disabled={saving} className="w-full">{saving ? 'Enregistrement...' : 'Ajouter le supplément'}</Button>
      </Card>
      {error && (
        <div className="flex items-center gap-2 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {supplements.length === 0 ? (
        <EmptyState icon={<FlaskConical className="w-8 h-8" />} title="Aucun supplément" message="Ajoutez des suppléments proposés avec vos produits." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {supplements.map((sup) => (
            <Card key={sup.id} className="p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {sup.image_url ? (
                  <img src={sup.image_url} alt={sup.name} className="w-full h-full object-contain" />
                ) : (
                  <FlaskConical className="w-5 h-5 text-slate-300" />
                )}
              </div>
              {editing?.id === sup.id ? (
                <div className="flex-1 space-y-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-orange-400"
                    autoFocus
                  />
                  <input
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    type="number"
                    step="0.01"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-orange-400"
                  />
                  <ImageUpload label="" value={editImage} onChange={setEditImage} folder={`supplements/${restaurantId}`} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => updateSupplement(sup.id)}>OK</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1">
                    <span className="block font-medium text-slate-700 text-sm">{sup.name}</span>
                    <span className="block text-xs text-orange-600 font-semibold">{formatPrice(sup.price)}</span>
                  </div>
                  <button onClick={() => toggleSupplementAvailability(sup)} className={`text-xs px-2 py-1 rounded-lg font-medium ${sup.is_available ? 'text-green-600 bg-green-50' : 'text-gray-500 bg-gray-100'}`}>
                    {sup.is_available ? 'Disponible' : 'Indisponible'}
                  </button>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(sup); setEditName(sup.name); setEditPrice(String(sup.price)); setEditImage(sup.image_url); }} className="text-xs px-2 py-1 rounded-lg text-blue-600 bg-blue-50">
                      <Edit className="w-3 h-3" />
                    </button>
                    <button onClick={() => deleteSupplement(sup.id)} className="text-xs px-2 py-1 rounded-lg text-red-500 bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function DrinksTab({ restaurantId }: { restaurantId: string }) {
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Drink | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editImage, setEditImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('drinks').select('*').eq('restaurant_id', restaurantId).order('name');
    setDrinks((data as Drink[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { load(); }, [load]);

  async function addDrink() {
    if (!newName || !newPrice) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from('drinks').insert({ restaurant_id: restaurantId, name: newName, price: parseFloat(newPrice), image_url: newImage, is_available: true });
    if (insertError) {
      setError('L\'ajout a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setNewName(''); setNewPrice(''); setNewImage(null);
    setSaving(false);
    load();
  }

  async function updateDrink(id: string) {
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase.from('drinks').update({ name: editName, price: parseFloat(editPrice), image_url: editImage }).eq('id', id);
    if (updateError) {
      setError('La modification a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setEditing(null);
    setSaving(false);
    load();
  }

  async function deleteDrink(id: string) {
    setError(null);
    const { error: deleteError } = await supabase.from('drinks').delete().eq('id', id);
    if (deleteError) {
      setError('La suppression a échoué, veuillez réessayer.');
      return;
    }
    load();
  }

  async function toggleDrinkAvailability(drink: Drink) {
    await supabase.from('drinks').update({ is_available: !drink.is_available }).eq('id', drink.id);
    load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <Card className="p-4 mb-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Nom de la boisson" placeholder="Ex: Coca, Eau..." value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Input label="Prix (€)" type="number" step="0.01" placeholder="0.00" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
        </div>
        <ImageUpload label="Image de la boisson" value={newImage} onChange={setNewImage} folder={`drinks/${restaurantId}`} />
        <Button onClick={addDrink} disabled={saving} className="w-full">{saving ? 'Enregistrement...' : 'Ajouter la boisson'}</Button>
      </Card>
      {error && (
        <div className="flex items-center gap-2 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}
      {drinks.length === 0 ? (
        <EmptyState icon={<CupSoda className="w-8 h-8" />} title="Aucune boisson" message="Ajoutez des boissons proposées avec vos produits." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {drinks.map((drink) => (
            <Card key={drink.id} className="p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {drink.image_url ? (
                  <img src={drink.image_url} alt={drink.name} className="w-full h-full object-contain" />
                ) : (
                  <CupSoda className="w-5 h-5 text-slate-300" />
                )}
              </div>
              {editing?.id === drink.id ? (
                <div className="flex-1 space-y-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-orange-400"
                    autoFocus
                  />
                  <input
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    type="number"
                    step="0.01"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-orange-400"
                  />
                  <ImageUpload label="" value={editImage} onChange={setEditImage} folder={`drinks/${restaurantId}`} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => updateDrink(drink.id)}>OK</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1">
                    <span className="block font-medium text-slate-700 text-sm">{drink.name}</span>
                    <span className="block text-xs text-orange-600 font-semibold">{formatPrice(drink.price)}</span>
                  </div>
                  <button onClick={() => toggleDrinkAvailability(drink)} className={`text-xs px-2 py-1 rounded-lg font-medium ${drink.is_available ? 'text-green-600 bg-green-50' : 'text-gray-500 bg-gray-100'}`}>
                    {drink.is_available ? 'Disponible' : 'Indisponible'}
                  </button>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(drink); setEditName(drink.name); setEditPrice(String(drink.price)); setEditImage(drink.image_url); }} className="text-xs px-2 py-1 rounded-lg text-blue-600 bg-blue-50">
                      <Edit className="w-3 h-3" />
                    </button>
                    <button onClick={() => deleteDrink(drink.id)} className="text-xs px-2 py-1 rounded-lg text-red-500 bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function SaucesTab({ restaurantId }: { restaurantId: string }) {
  const [sauces, setSauces] = useState<Sauce[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Sauce | null>(null);
  const [editName, setEditName] = useState('');
  const [editImage, setEditImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('sauces').select('*').eq('restaurant_id', restaurantId).order('name');
    setSauces((data as Sauce[]) ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { load(); }, [load]);

  async function addSauce() {
    if (!newName) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from('sauces').insert({ restaurant_id: restaurantId, name: newName, price: 0, image_url: newImage, is_available: true });
    if (insertError) {
      setError('L\'ajout a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setNewName(''); setNewImage(null);
    setSaving(false);
    load();
  }

  async function updateSauce(id: string) {
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase.from('sauces').update({ name: editName, image_url: editImage }).eq('id', id);
    if (updateError) {
      setError('La modification a échoué, veuillez réessayer.');
      setSaving(false);
      return;
    }
    setEditing(null);
    setSaving(false);
    load();
  }

  async function deleteSauce(id: string) {
    setError(null);
    const { error: deleteError } = await supabase.from('sauces').delete().eq('id', id);
    if (deleteError) {
      setError('La suppression a échoué, veuillez réessayer.');
      return;
    }
    load();
  }

  async function toggleSauceAvailability(sauce: Sauce) {
    await supabase.from('sauces').update({ is_available: !sauce.is_available }).eq('id', sauce.id);
    load();
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <h2 className="font-bold text-slate-900 mb-4">Sauces</h2>

      <Card className="p-4 mb-4 space-y-3">
        <Input label="Nom de la sauce" placeholder="Ex: Ketchup, Mayo..." value={newName} onChange={(e) => setNewName(e.target.value)} />
        <ImageUpload label="Image de la sauce" value={newImage} onChange={setNewImage} folder={`sauces/${restaurantId}`} />
        <Button onClick={addSauce} disabled={saving} className="w-full">{saving ? 'Enregistrement...' : 'Ajouter la sauce'}</Button>
      </Card>
      {error && (
        <div className="flex items-center gap-2 mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}
      {sauces.length === 0 ? (
        <EmptyState icon={<Droplet className="w-8 h-8" />} title="Aucune sauce" message="Ajoutez des sauces proposées avec vos produits." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sauces.map((sauce) => (
            <Card key={sauce.id} className="p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {sauce.image_url ? (
                  <img src={sauce.image_url} alt={sauce.name} className="w-full h-full object-contain" />
                ) : (
                  <Droplet className="w-5 h-5 text-slate-300" />
                )}
              </div>
              {editing?.id === sauce.id ? (
                <div className="flex-1 space-y-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-orange-400"
                    autoFocus
                  />
                  <ImageUpload label="" value={editImage} onChange={setEditImage} folder={`sauces/${restaurantId}`} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => updateSauce(sauce.id)}>OK</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="flex-1 font-medium text-slate-700 text-sm">{sauce.name}</span>
                  <button onClick={() => toggleSauceAvailability(sauce)} className={`text-xs px-2 py-1 rounded-lg font-medium ${sauce.is_available ? 'text-green-600 bg-green-50' : 'text-gray-500 bg-gray-100'}`}>
                    {sauce.is_available ? 'Disponible' : 'Indisponible'}
                  </button>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(sauce); setEditName(sauce.name); setEditImage(sauce.image_url); }} className="text-xs px-2 py-1 rounded-lg text-blue-600 bg-blue-50">
                      <Edit className="w-3 h-3" />
                    </button>
                    <button onClick={() => deleteSauce(sauce.id)} className="text-xs px-2 py-1 rounded-lg text-red-500 bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function RestaurantFormModal({
  open, onClose, onSaved, existing,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  existing?: Restaurant | null;
}) {
  const { profile } = useAuth();
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [city, setCity] = useState(existing?.city ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [logoUrl, setLogoUrl] = useState(existing?.logo_url ?? '');
  const [coverUrl, setCoverUrl] = useState(existing?.cover_url ?? '');
  const [backgroundUrl, setBackgroundUrl] = useState(existing?.background_image_url ?? '');
  const [startPageUrl, setStartPageUrl] = useState(existing?.start_page_image_url ?? '');
  const [isOpen, setIsOpen] = useState(existing?.is_open ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing) {
      setName(existing.name); setDescription(existing.description ?? ''); setAddress(existing.address);
      setCity(existing.city); setPhone(existing.phone ?? ''); setLogoUrl(existing.logo_url ?? '');
      setCoverUrl(existing.cover_url ?? ''); setBackgroundUrl(existing.background_image_url ?? '');
      setStartPageUrl(existing.start_page_image_url ?? '');
      setIsOpen(existing.is_open);
    }
  }, [existing, open]);

  async function save() {
    if (!name || !address || !city || !profile) return;
    setSaving(true);
    const payload = {
      owner_id: profile.id,
      name, description: description || null, address, city,
      phone: phone || null, logo_url: logoUrl || null, cover_url: coverUrl || null,
      background_image_url: backgroundUrl || null,
      start_page_image_url: startPageUrl || null,
      is_open: isOpen,
    };
    if (existing) {
      await supabase.from('restaurants').update(payload).eq('id', existing.id);
    } else {
      await supabase.from('restaurants').insert(payload);
    }
    setSaving(false);
    onClose();
    onSaved();
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Modifier le restaurant' : 'Créer mon restaurant'}>
      <div className="space-y-3">
        <Input label="Nom du restaurant" value={name} onChange={(e) => setName(e.target.value)} />
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        <Input label="Adresse" value={address} onChange={(e) => setAddress(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Ville" value={city} onChange={(e) => setCity(e.target.value)} />
          <Input label="Téléphone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <ImageUpload label="Logo" value={logoUrl} onChange={(url) => setLogoUrl(url ?? '')} folder={`logos/${profile?.id ?? 'temp'}`} />
        <ImageUpload label="Image de couverture" value={coverUrl} onChange={(url) => setCoverUrl(url ?? '')} folder={`covers/${existing?.id ?? 'new'}`} />
        <ImageUpload label="Image d'arrière-plan" value={backgroundUrl} onChange={(url) => setBackgroundUrl(url ?? '')} folder={`backgrounds/${existing?.id ?? 'new'}`} />
        <ImageUpload label="Thème page d'accueil" value={startPageUrl} onChange={(url) => setStartPageUrl(url ?? '')} folder={`startpage/${existing?.id ?? 'new'}`} />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} className="w-4 h-4 accent-orange-500" />
          Restaurant ouvert
        </label>
        <Button onClick={save} disabled={saving} className="w-full">{saving ? 'Enregistrement...' : 'Enregistrer'}</Button>
      </div>
    </Modal>
  );
}

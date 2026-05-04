import { useEffect, useMemo, useState } from "react";
import {
  createAdminMenuItem,
  deleteAdminMenuItem,
  fetchAdminBanquets,
  fetchAdminBookings,
  fetchAdminDashboard,
  fetchAdminMenu,
  fetchAdminOrders,
  fetchAdminSettings,
  toggleAdminMenuItem,
  updateAdminBanquetStatus,
  updateAdminBookingStatus,
  updateAdminMenuItem,
  updateAdminOrderStatus,
  updateAdminSettings,
} from "../lib/api";

const CLIENT_ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || "";

const tabs = [
  { id: "dashboard", label: "Dashboard" },
  { id: "menu", label: "Menu" },
  { id: "orders", label: "Orders" },
  { id: "bookings", label: "Bookings" },
  { id: "banquets", label: "Banquets" },
  { id: "settings", label: "Settings" },
];

const emptyMenuForm = {
  category: "popular",
  title: "",
  description: "",
  price: 0,
  image_url: "",
  badge: "",
  is_available: true,
};

const emptySettings = {
  restaurant_name: "",
  phone: "",
  address: "",
  working_hours: "",
  telegram_username: "",
  theme_color: "#d67c1f",
};

const orderStatuses = ["new", "accepted", "cooking", "completed", "cancelled"];
const bookingStatuses = ["new", "confirmed", "cancelled"];
const banquetStatuses = ["new", "contacted", "confirmed", "cancelled"];

function formatMoney(amount) {
  return Number(amount || 0).toLocaleString("ru-RU");
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ru-RU");
}

function AdminCard({ label, value, hint }) {
  return (
    <div className="admin-card">
      <p className="text-xs uppercase tracking-[0.22em] text-[#8e7b68]">{label}</p>
      <p className="mt-3 text-3xl font-bold text-slate-950">{value}</p>
      <p className="mt-2 text-sm text-slate-500">{hint}</p>
    </div>
  );
}

function StatusSelect({ value, options, onChange }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="field min-h-0 rounded-full py-2 text-sm"
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

export default function AdminApp() {
  const [tab, setTab] = useState("dashboard");
  const [passwordInput, setPasswordInput] = useState(() => sessionStorage.getItem("admin-password") || "");
  const [password, setPassword] = useState(() => sessionStorage.getItem("admin-password") || "");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [menuState, setMenuState] = useState({ categories: [], items: [] });
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [banquets, setBanquets] = useState([]);
  const [settings, setSettings] = useState(emptySettings);
  const [menuForm, setMenuForm] = useState(emptyMenuForm);
  const [editingId, setEditingId] = useState(null);
  const [savingMenu, setSavingMenu] = useState(false);
  const [settingsState, setSettingsState] = useState({ saving: false, message: "", error: false });

  const isAuthenticated = Boolean(password);

  const loadAdminData = async (adminPassword) => {
    setLoading(true);
    setAuthError("");
    try {
      const [dashboardData, menuData, ordersData, bookingsData, banquetsData, settingsData] = await Promise.all([
        fetchAdminDashboard(adminPassword),
        fetchAdminMenu(adminPassword),
        fetchAdminOrders(adminPassword),
        fetchAdminBookings(adminPassword),
        fetchAdminBanquets(adminPassword),
        fetchAdminSettings(adminPassword),
      ]);

      setDashboard(dashboardData);
      setMenuState(menuData);
      setOrders(ordersData);
      setBookings(bookingsData);
      setBanquets(banquetsData);
      setSettings(settingsData);
      setMenuForm((current) => ({
        ...current,
        category: menuData.categories[0]?.id || current.category,
      }));
    } catch (error) {
      setAuthError(error.message || "Не удалось открыть админ-панель");
      sessionStorage.removeItem("admin-password");
      setPassword("");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!password) return;
    loadAdminData(password);
  }, [password]);

  const onLogin = async (event) => {
    event.preventDefault();
    if (CLIENT_ADMIN_PASSWORD && passwordInput !== CLIENT_ADMIN_PASSWORD) {
      setAuthError("Неверный demo password");
      return;
    }
    sessionStorage.setItem("admin-password", passwordInput);
    setPassword(passwordInput);
  };

  const logout = () => {
    sessionStorage.removeItem("admin-password");
    setPassword("");
    setPasswordInput("");
  };

  const startCreate = () => {
    setEditingId(null);
    setMenuForm({
      ...emptyMenuForm,
      category: menuState.categories[0]?.id || "popular",
    });
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setMenuForm({
      category: item.category,
      title: item.title,
      description: item.description,
      price: item.price,
      image_url: item.image_url,
      badge: item.badge,
      is_available: item.is_available,
    });
    setTab("menu");
  };

  const saveMenuItem = async (event) => {
    event.preventDefault();
    setSavingMenu(true);
    try {
      if (editingId) {
        await updateAdminMenuItem(password, editingId, menuForm);
      } else {
        await createAdminMenuItem(password, menuForm);
      }
      await loadAdminData(password);
      startCreate();
    } catch (error) {
      setAuthError(error.message || "Не удалось сохранить блюдо");
    } finally {
      setSavingMenu(false);
    }
  };

  const handleDeleteMenuItem = async (itemId) => {
    try {
      await deleteAdminMenuItem(password, itemId);
      await loadAdminData(password);
      if (editingId === itemId) {
        startCreate();
      }
    } catch (error) {
      setAuthError(error.message || "Не удалось удалить блюдо");
    }
  };

  const handleToggleMenuItem = async (itemId) => {
    try {
      await toggleAdminMenuItem(password, itemId);
      await loadAdminData(password);
    } catch (error) {
      setAuthError(error.message || "Не удалось изменить доступность");
    }
  };

  const changeOrderStatus = async (orderId, status) => {
    try {
      await updateAdminOrderStatus(password, orderId, status);
      setOrders((current) => current.map((order) => (order.id === orderId ? { ...order, status } : order)));
      await loadAdminData(password);
    } catch (error) {
      setAuthError(error.message || "Не удалось обновить статус заказа");
    }
  };

  const changeBookingStatus = async (bookingId, status) => {
    try {
      await updateAdminBookingStatus(password, bookingId, status);
      setBookings((current) => current.map((item) => (item.id === bookingId ? { ...item, status } : item)));
      await loadAdminData(password);
    } catch (error) {
      setAuthError(error.message || "Не удалось обновить статус брони");
    }
  };

  const changeBanquetStatus = async (requestId, status) => {
    try {
      await updateAdminBanquetStatus(password, requestId, status);
      setBanquets((current) => current.map((item) => (item.id === requestId ? { ...item, status } : item)));
      await loadAdminData(password);
    } catch (error) {
      setAuthError(error.message || "Не удалось обновить статус банкета");
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    setSettingsState({ saving: true, message: "", error: false });
    try {
      const result = await updateAdminSettings(password, settings);
      setSettings(result);
      setSettingsState({ saving: false, message: "Настройки сохранены", error: false });
    } catch (error) {
      setSettingsState({
        saving: false,
        message: error.message || "Не удалось сохранить настройки",
        error: true,
      });
    }
  };

  const categoryOptions = useMemo(() => menuState.categories, [menuState.categories]);

  if (!isAuthenticated) {
    return (
      <div className="admin-shell px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md rounded-[28px] border border-white/15 bg-[#171311]/85 p-6 text-white shadow-[0_28px_100px_rgba(10,10,10,0.35)] backdrop-blur">
          <p className="text-xs uppercase tracking-[0.28em] text-[#d8c1a2]">Restaurant Admin</p>
          <h1 className="mt-4 font-display text-4xl leading-none">Luma Control</h1>
          <p className="mt-4 text-sm leading-6 text-white/70">
            Демо-панель для заявок, меню и ресторанных настроек.
          </p>
          <form className="mt-6 space-y-4" onSubmit={onLogin}>
            <input
              type="password"
              value={passwordInput}
              onChange={(event) => setPasswordInput(event.target.value)}
              placeholder="Введите admin password"
              className="field bg-white/95"
              required
            />
            <button type="submit" className="theme-button w-full rounded-2xl px-5 py-3.5 text-sm font-bold text-white">
              Открыть админку
            </button>
            {authError ? <p className="text-sm text-rose-300">{authError}</p> : null}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-screen px-3 py-3 sm:px-4 sm:py-4 lg:px-6">
      <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-[28px] border border-white/10 bg-[#171311]/88 p-4 text-white shadow-[0_24px_80px_rgba(17,12,10,0.35)] backdrop-blur">
          <div className="flex items-center justify-between gap-3 lg:block">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[#d8c1a2]">Premium demo</p>
              <h1 className="mt-3 font-display text-3xl">Admin Panel</h1>
            </div>
            <button type="button" onClick={logout} className="rounded-full border border-white/15 px-3 py-2 text-sm text-white/80">
              Выйти
            </button>
          </div>

          <nav className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-2xl px-4 py-3 text-left text-sm font-semibold transition ${
                  tab === item.id
                    ? "bg-white text-slate-950"
                    : "border border-white/10 bg-white/5 text-white/75 hover:bg-white/10"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="space-y-4">
          <section className="rounded-[28px] border border-[#eadfce] bg-white/90 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-[#8e7b68]">Operations</p>
                <h2 className="mt-2 font-display text-3xl text-slate-950">Restaurant back office</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Управление меню, заявками и демо-настройками в одном месте.
                </p>
              </div>
              {loading ? <p className="text-sm text-slate-500">Обновление данных...</p> : null}
            </div>
            {authError ? <p className="mt-4 text-sm text-rose-600">{authError}</p> : null}
          </section>

          {tab === "dashboard" && dashboard ? (
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <AdminCard label="Заказы" value={dashboard.orders_count} hint="Всего оформленных заказов" />
              <AdminCard label="Брони" value={dashboard.bookings_count} hint="Заявки на столики" />
              <AdminCard label="Банкеты" value={dashboard.banquets_count} hint="Корпоративы и события" />
              <AdminCard label="Выручка" value={`${formatMoney(dashboard.total_sales)} сум`} hint="Сумма по заказам" />
              <AdminCard label="Новые" value={dashboard.new_requests} hint="Новые заявки без смены статуса" />
            </section>
          ) : null}

          {tab === "menu" ? (
            <section className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_380px]">
              <div className="admin-card">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-slate-950">Список блюд</h3>
                    <p className="mt-1 text-sm text-slate-500">Изменения сразу отражаются в Mini App.</p>
                  </div>
                  <button type="button" onClick={startCreate} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">
                    Новое блюдо
                  </button>
                </div>
                <div className="mt-5 grid gap-3">
                  {menuState.items.map((item) => (
                    <div key={item.id} className="rounded-[22px] border border-slate-200 bg-slate-50/80 p-4">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0">
                          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{item.category}</p>
                          <h4 className="mt-2 text-lg font-bold text-slate-950">{item.title}</h4>
                          <p className="mt-2 text-sm leading-6 text-slate-500">{item.description}</p>
                          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                            <span className="rounded-full bg-white px-3 py-1 text-slate-600">{formatMoney(item.price)} сум</span>
                            <span className={`rounded-full px-3 py-1 ${item.is_available ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                              {item.is_available ? "Доступно" : "Скрыто"}
                            </span>
                            {item.badge ? <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">{item.badge}</span> : null}
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <button type="button" onClick={() => startEdit(item)} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">
                            Изменить
                          </button>
                          <button type="button" onClick={() => handleToggleMenuItem(item.id)} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">
                            {item.is_available ? "Выключить" : "Включить"}
                          </button>
                          <button type="button" onClick={() => handleDeleteMenuItem(item.id)} className="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600">
                            Удалить
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form className="admin-card h-fit space-y-3" onSubmit={saveMenuItem}>
                <div>
                  <h3 className="text-xl font-bold text-slate-950">{editingId ? "Редактирование блюда" : "Новое блюдо"}</h3>
                  <p className="mt-1 text-sm text-slate-500">Заполните карточку меню для публичного Mini App.</p>
                </div>
                <select
                  value={menuForm.category}
                  onChange={(event) => setMenuForm((current) => ({ ...current, category: event.target.value }))}
                  className="field"
                >
                  {categoryOptions.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.title}
                    </option>
                  ))}
                </select>
                <input className="field" value={menuForm.title} onChange={(event) => setMenuForm((current) => ({ ...current, title: event.target.value }))} placeholder="Название блюда" required />
                <textarea className="field resize-none" value={menuForm.description} onChange={(event) => setMenuForm((current) => ({ ...current, description: event.target.value }))} placeholder="Описание" />
                <input className="field" type="number" min="0" value={menuForm.price} onChange={(event) => setMenuForm((current) => ({ ...current, price: Number(event.target.value) }))} placeholder="Цена" required />
                <input className="field" value={menuForm.image_url} onChange={(event) => setMenuForm((current) => ({ ...current, image_url: event.target.value }))} placeholder="Image URL" />
                <input className="field" value={menuForm.badge} onChange={(event) => setMenuForm((current) => ({ ...current, badge: event.target.value }))} placeholder="Badge" />
                <label className="flex items-center gap-3 rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <input type="checkbox" checked={menuForm.is_available} onChange={(event) => setMenuForm((current) => ({ ...current, is_available: event.target.checked }))} />
                  Блюдо доступно в Mini App
                </label>
                <button type="submit" disabled={savingMenu} className="theme-button w-full rounded-2xl px-5 py-3.5 text-sm font-bold text-white">
                  {savingMenu ? "Сохранение..." : editingId ? "Сохранить изменения" : "Добавить блюдо"}
                </button>
              </form>
            </section>
          ) : null}

          {tab === "orders" ? (
            <section className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="admin-card">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-bold text-slate-950">{order.customer_name}</h3>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">#{order.id}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-500">{order.phone}</p>
                      <p className="mt-4 text-sm font-semibold text-slate-700">Состав заказа</p>
                      <div className="mt-2 space-y-2 text-sm text-slate-600">
                        {order.items.map((item) => (
                          <p key={item.id}>{item.title} x{item.quantity} · {formatMoney(item.price * item.quantity)} сум</p>
                        ))}
                      </div>
                      <p className="mt-4 text-sm text-slate-500">Комментарий: {order.comment || "—"}</p>
                      <p className="mt-2 text-sm text-slate-500">Дата: {formatDate(order.created_at)}</p>
                    </div>
                    <div className="flex w-full flex-col gap-3 lg:w-56">
                      <div className="rounded-[20px] bg-slate-950 px-4 py-4 text-white">
                        <p className="text-xs uppercase tracking-[0.22em] text-white/60">Сумма</p>
                        <p className="mt-2 text-2xl font-bold">{formatMoney(order.total_price)} сум</p>
                      </div>
                      <StatusSelect value={order.status} options={orderStatuses} onChange={(status) => changeOrderStatus(order.id, status)} />
                    </div>
                  </div>
                </div>
              ))}
            </section>
          ) : null}

          {tab === "bookings" ? (
            <section className="grid gap-4">
              {bookings.map((booking) => (
                <div key={booking.id} className="admin-card">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-slate-950">{booking.name}</h3>
                      <p className="mt-2 text-sm text-slate-500">{booking.phone}</p>
                      <p className="mt-3 text-sm text-slate-600">Дата: {booking.date}</p>
                      <p className="mt-1 text-sm text-slate-600">Время: {booking.time}</p>
                      <p className="mt-1 text-sm text-slate-600">Гостей: {booking.guests}</p>
                      <p className="mt-3 text-sm text-slate-500">Комментарий: {booking.comment || "—"}</p>
                    </div>
                    <div className="flex w-full flex-col gap-3 lg:w-56">
                      <p className="text-sm text-slate-500">Создано: {formatDate(booking.created_at)}</p>
                      <StatusSelect value={booking.status} options={bookingStatuses} onChange={(status) => changeBookingStatus(booking.id, status)} />
                    </div>
                  </div>
                </div>
              ))}
            </section>
          ) : null}

          {tab === "banquets" ? (
            <section className="grid gap-4">
              {banquets.map((item) => (
                <div key={item.id} className="admin-card">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-slate-950">{item.name}</h3>
                      <p className="mt-2 text-sm text-slate-500">{item.phone}</p>
                      <p className="mt-3 text-sm text-slate-600">Дата: {item.date}</p>
                      <p className="mt-1 text-sm text-slate-600">Гостей: {item.guests}</p>
                      <p className="mt-1 text-sm text-slate-600">Тип мероприятия: {item.event_type}</p>
                      <p className="mt-1 text-sm text-slate-600">Бюджет: {item.budget}</p>
                      <p className="mt-3 text-sm text-slate-500">Комментарий: {item.comment || "—"}</p>
                    </div>
                    <div className="flex w-full flex-col gap-3 lg:w-56">
                      <p className="text-sm text-slate-500">Создано: {formatDate(item.created_at)}</p>
                      <StatusSelect value={item.status} options={banquetStatuses} onChange={(status) => changeBanquetStatus(item.id, status)} />
                    </div>
                  </div>
                </div>
              ))}
            </section>
          ) : null}

          {tab === "settings" ? (
            <form className="admin-card space-y-3" onSubmit={saveSettings}>
              <div>
                <h3 className="text-xl font-bold text-slate-950">Demo settings</h3>
                <p className="mt-1 text-sm text-slate-500">Эти данные используются в Mini App и админ-панели.</p>
              </div>
              <input className="field" value={settings.restaurant_name || ""} onChange={(event) => setSettings((current) => ({ ...current, restaurant_name: event.target.value }))} placeholder="Restaurant name" required />
              <input className="field" value={settings.phone || ""} onChange={(event) => setSettings((current) => ({ ...current, phone: event.target.value }))} placeholder="Phone" required />
              <input className="field" value={settings.address || ""} onChange={(event) => setSettings((current) => ({ ...current, address: event.target.value }))} placeholder="Address" required />
              <input className="field" value={settings.working_hours || ""} onChange={(event) => setSettings((current) => ({ ...current, working_hours: event.target.value }))} placeholder="Working hours" required />
              <input className="field" value={settings.telegram_username || ""} onChange={(event) => setSettings((current) => ({ ...current, telegram_username: event.target.value }))} placeholder="Telegram username" required />
              <div className="grid gap-3 sm:grid-cols-[120px_minmax(0,1fr)]">
                <input className="field h-[54px] p-2" type="color" value={settings.theme_color || "#d67c1f"} onChange={(event) => setSettings((current) => ({ ...current, theme_color: event.target.value }))} />
                <input className="field" value={settings.theme_color || ""} onChange={(event) => setSettings((current) => ({ ...current, theme_color: event.target.value }))} placeholder="Theme color" required />
              </div>
              <button type="submit" disabled={settingsState.saving} className="theme-button w-full rounded-2xl px-5 py-3.5 text-sm font-bold text-white">
                {settingsState.saving ? "Сохранение..." : "Сохранить настройки"}
              </button>
              {settingsState.message ? (
                <p className={`text-sm ${settingsState.error ? "text-rose-600" : "text-emerald-600"}`}>
                  {settingsState.message}
                </p>
              ) : null}
            </form>
          ) : null}
        </main>
      </div>
    </div>
  );
}

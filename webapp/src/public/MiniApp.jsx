import { useEffect, useMemo, useState } from "react";
import Header from "../components/Header";
import CategoryTabs from "../components/CategoryTabs";
import MenuCard from "../components/MenuCard";
import Cart from "../components/Cart";
import BookingForm from "../components/BookingForm";
import BanquetForm from "../components/BanquetForm";
import PromoSection from "../components/PromoSection";
import { categories as fallbackCategories, menuItems as fallbackMenuItems, promos, restaurantInfo as fallbackInfo } from "../data/menu";
import { fetchPublicMenu, fetchPublicSettings, submitBanquet, submitBooking, submitOrder } from "../lib/api";

const createSubmitState = () => ({
  loading: false,
  error: false,
  message: "",
});

function scrollToSection(sectionId) {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function toPublicItem(item) {
  return {
    id: item.id,
    category: item.category,
    name: item.title,
    description: item.description,
    price: item.price,
    image: item.image_url,
    badge: item.badge,
  };
}

function toRestaurantInfo(settings) {
  return {
    name: settings.restaurant_name || fallbackInfo.name,
    tagline: fallbackInfo.tagline,
    address: settings.address || fallbackInfo.address,
    hours: settings.working_hours || fallbackInfo.hours,
    phone: settings.phone || fallbackInfo.phone,
    telegram: settings.telegram_username || fallbackInfo.telegram,
    themeColor: settings.theme_color || "#d67c1f",
  };
}

export default function MiniApp() {
  const [activeCategory, setActiveCategory] = useState(fallbackCategories[0]?.id || "popular");
  const [cartItems, setCartItems] = useState([]);
  const [orderState, setOrderState] = useState(createSubmitState);
  const [bookingState, setBookingState] = useState(createSubmitState);
  const [banquetState, setBanquetState] = useState(createSubmitState);
  const [menuData, setMenuData] = useState({
    categories: fallbackCategories.map((category) => ({ id: category.id, title: category.label })),
    items: fallbackMenuItems,
  });
  const [restaurantInfo, setRestaurantInfo] = useState({
    ...fallbackInfo,
    themeColor: "#d67c1f",
  });

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;

    tg.ready();
    tg.expand();

    const theme = tg.themeParams || {};
    const root = document.documentElement;
    root.style.setProperty("--tg-bg", theme.bg_color || "#f5efe7");
    root.style.setProperty("--tg-text", theme.text_color || "#0f172a");
    root.style.setProperty("--tg-hint", theme.hint_color || "#64748b");
    root.style.setProperty("--tg-card", theme.secondary_bg_color || "rgba(255,255,255,0.86)");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--theme-color", restaurantInfo.themeColor || "#d67c1f");
  }, [restaurantInfo.themeColor]);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      try {
        const [menu, settings] = await Promise.all([fetchPublicMenu(), fetchPublicSettings()]);
        if (ignore) return;
        setMenuData({
          categories: menu.categories,
          items: menu.items.map(toPublicItem),
        });
        setRestaurantInfo(toRestaurantInfo(settings));
      } catch (error) {
        console.error("Failed to load live menu data", error);
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, []);

  const categories = useMemo(
    () => menuData.categories.map((category) => ({ id: category.id, label: category.title })),
    [menuData.categories],
  );

  useEffect(() => {
    if (!categories.some((category) => category.id === activeCategory) && categories.length > 0) {
      setActiveCategory(categories[0].id);
    }
  }, [activeCategory, categories]);

  const visibleItems = useMemo(
    () => menuData.items.filter((item) => item.category === activeCategory),
    [activeCategory, menuData.items],
  );

  const total = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cartItems],
  );

  const addToCart = (item) => {
    setCartItems((current) => {
      const existing = current.find((cartItem) => cartItem.id === item.id);
      if (existing) {
        return current.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem,
        );
      }

      return [...current, { ...item, quantity: 1 }];
    });
  };

  const incrementItem = (itemId) => {
    setCartItems((current) =>
      current.map((item) =>
        item.id === itemId ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    );
  };

  const decrementItem = (itemId) => {
    setCartItems((current) =>
      current
        .map((item) =>
          item.id === itemId ? { ...item, quantity: item.quantity - 1 } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeItem = (itemId) => {
    setCartItems((current) => current.filter((item) => item.id !== itemId));
  };

  const submitOrderForm = async (form) => {
    setOrderState({ loading: true, error: false, message: "" });

    try {
      const result = await submitOrder({
        ...form,
        total_amount: total,
        items: cartItems.map(({ id, name, price, quantity }) => ({
          id,
          name,
          price,
          quantity,
        })),
      });
      setOrderState({ loading: false, error: false, message: result.message });
      setCartItems([]);
      return true;
    } catch (error) {
      setOrderState({
        loading: false,
        error: true,
        message: error.message || "Не удалось отправить заказ",
      });
      return false;
    }
  };

  const submitBookingForm = async (form) => {
    setBookingState({ loading: true, error: false, message: "" });

    try {
      const result = await submitBooking(form);
      setBookingState({ loading: false, error: false, message: result.message });
      return true;
    } catch (error) {
      setBookingState({
        loading: false,
        error: true,
        message: error.message || "Не удалось отправить бронь",
      });
      return false;
    }
  };

  const submitBanquetForm = async (form) => {
    setBanquetState({ loading: true, error: false, message: "" });

    try {
      const result = await submitBanquet(form);
      setBanquetState({ loading: false, error: false, message: result.message });
      return true;
    } catch (error) {
      setBanquetState({
        loading: false,
        error: true,
        message: error.message || "Не удалось отправить заявку",
      });
      return false;
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[var(--tg-bg)] px-3 pb-[calc(1rem+var(--safe-bottom))] pt-3 text-[var(--tg-text)] sm:px-4 sm:pb-[calc(1.5rem+var(--safe-bottom))] sm:pt-4">
      <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-4 sm:gap-5 lg:gap-6">
        <Header restaurantInfo={restaurantInfo} onNavigate={scrollToSection} />

        <div className="grid w-full min-w-0 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)] xl:gap-6">
          <div className="min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
            <section id="menu" className="panel">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Menu</p>
                  <h2 className="section-title">Меню ресторана</h2>
                  <p className="section-text">
                    Актуальные блюда загружаются из backend и управляются из админ-панели.
                  </p>
                </div>
              </div>

              <div className="mt-5 sm:mt-6">
                <CategoryTabs
                  categories={categories}
                  activeCategory={activeCategory}
                  onSelectCategory={setActiveCategory}
                />
              </div>

              <div className="mt-5 grid min-w-0 gap-4 lg:grid-cols-2 lg:gap-5">
                {visibleItems.map((item) => (
                  <MenuCard key={item.id} item={item} onAddToCart={addToCart} />
                ))}
              </div>
            </section>

            <section id="promos">
              <PromoSection promos={promos} />
            </section>

            <section id="booking">
              <BookingForm onSubmit={submitBookingForm} submitState={bookingState} />
            </section>

            <section id="banquet">
              <BanquetForm onSubmit={submitBanquetForm} submitState={banquetState} />
            </section>

            <section id="address" className="panel grid min-w-0 gap-4 md:grid-cols-2 md:gap-6">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Location</p>
                <h2 className="section-title">Адрес и часы работы</h2>
                <p className="mt-3 text-sm leading-6 text-slate-600 sm:mt-4 sm:leading-7">
                  {restaurantInfo.address}
                  <br />
                  {restaurantInfo.hours}
                </p>
              </div>

              <div className="min-w-0 rounded-[20px] bg-slate-950 p-4 text-white sm:rounded-[24px] sm:p-6">
                <p className="text-sm text-white/70">Связь с рестораном</p>
                <p className="mt-4 break-words text-lg font-bold sm:text-xl">{restaurantInfo.phone}</p>
                <p className="mt-2 break-all text-sm text-white/70">{restaurantInfo.telegram}</p>
                <a
                  href={`tel:${restaurantInfo.phone.replace(/\s+/g, "")}`}
                  className="theme-button mt-5 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-center text-sm font-bold text-white sm:mt-6 sm:w-auto"
                >
                  Позвонить
                </a>
              </div>
            </section>
          </div>

          <div className="min-w-0 xl:sticky xl:top-4 xl:self-start">
            <Cart
              items={cartItems}
              total={total}
              onIncrement={incrementItem}
              onDecrement={decrementItem}
              onRemove={removeItem}
              onSubmitOrder={submitOrderForm}
              submitState={orderState}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

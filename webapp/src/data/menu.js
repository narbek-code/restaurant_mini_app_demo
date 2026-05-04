export const categories = [
  { id: "popular", label: "Популярное" },
  { id: "main", label: "Основные блюда" },
  { id: "salads", label: "Салаты" },
  { id: "desserts", label: "Десерты" },
  { id: "drinks", label: "Напитки" },
];

export const menuItems = [
  {
    id: 1,
    category: "popular",
    name: "Филе лосося на гриле",
    description: "Сливочный шпинат, соус бер-блан и лимонная цедра.",
    price: 129000,
    image:
      "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80",
    badge: "Хит",
  },
  {
    id: 2,
    category: "popular",
    name: "Стейк мачете",
    description: "Мраморная говядина, печёный картофель и перечный соус.",
    price: 148000,
    image:
      "https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=800&q=80",
    badge: "Chef's choice",
  },
  {
    id: 3,
    category: "popular",
    name: "Трюфельная паста",
    description: "Фетучини, пармезан, трюфельное масло и грибы.",
    price: 96000,
    image:
      "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80",
    badge: "Новинка",
  },
  {
    id: 4,
    category: "main",
    name: "Утиная грудка",
    description: "С глазированной морковью и вишнёвым демигласом.",
    price: 118000,
    image:
      "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 5,
    category: "main",
    name: "Курица су-вид",
    description: "С киноа, брокколи и соусом из зелёного масла.",
    price: 79000,
    image:
      "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 6,
    category: "main",
    name: "Ризотто с белыми грибами",
    description: "Кремовая текстура, пармезан и обжаренные грибы.",
    price: 84000,
    image:
      "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 7,
    category: "salads",
    name: "Салат с бурратой",
    description: "Томаты, рукола, базилик и выдержанный бальзамик.",
    price: 67000,
    image:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 8,
    category: "salads",
    name: "Цезарь с креветками",
    description: "Романо, соус цезарь, тигровые креветки и чипсы пармезана.",
    price: 73000,
    image:
      "https://images.unsplash.com/photo-1546793665-c74683f339c1?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 9,
    category: "desserts",
    name: "Фисташковый чизкейк",
    description: "Нежный крем, фисташковый пралине и ягоды.",
    price: 52000,
    image:
      "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 10,
    category: "desserts",
    name: "Шоколадный фондан",
    description: "С жидким центром и шариком ванильного мороженого.",
    price: 49000,
    image:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 11,
    category: "drinks",
    name: "Цитрусовый спритц",
    description: "Апельсин, тоник, лимон и лёгкая газированность.",
    price: 34000,
    image:
      "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 12,
    category: "drinks",
    name: "Авторский cold brew",
    description: "Холодный кофе с карамельной пеной и апельсиновой цедрой.",
    price: 32000,
    image:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
  },
];

export const promos = [
  {
    title: "Ужин на двоих",
    description: "Сет из 3 курсов и десерта со скидкой 15% по будням после 18:00.",
    tag: "-15%",
  },
  {
    title: "День рождения",
    description: "Комплимент от шефа и специальное предложение на банкетное меню.",
    tag: "VIP",
  },
  {
    title: "Бранч выходного дня",
    description: "Игристое, свежая выпечка и сезонное меню каждую субботу и воскресенье.",
    tag: "Weekend",
  },
];

export const restaurantInfo = {
  name: "Luma Bistro",
  tagline: "Contemporary dining & signature hospitality",
  address: "Demo Street 21, Tashkent",
  hours: "Ежедневно, 10:00 — 23:00",
  phone: "+998 90 123 45 67",
  telegram: "@luma_bistro_demo",
};

export default function CategoryTabs({ categories, activeCategory, onSelectCategory }) {
  return (
    <div className="grid w-full max-w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
      {categories.map((category) => {
        const isActive = category.id === activeCategory;
        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelectCategory(category.id)}
            className={`w-full min-w-0 rounded-full px-3 py-2 text-center text-sm font-semibold leading-5 transition sm:w-auto sm:px-4 ${
              isActive
                ? "theme-tab-active text-white"
                : "bg-white/70 text-slate-700 ring-1 ring-slate-200/80 hover:bg-white"
            }`}
          >
            {category.label}
          </button>
        );
      })}
    </div>
  );
}

export default function MenuCard({ item, onAddToCart }) {
  return (
    <article className="group w-full max-w-full overflow-hidden rounded-[22px] border border-slate-200/70 bg-white/90 shadow-[0_18px_60px_rgba(15,23,42,0.08)] backdrop-blur transition hover:-translate-y-1 sm:rounded-[26px]">
      <div className="relative h-44 overflow-hidden sm:h-48 lg:h-52">
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
        {item.badge ? (
          <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-slate-900 sm:left-4 sm:top-4 sm:text-xs">
            {item.badge}
          </span>
        ) : null}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="min-w-0">
          <h3 className="break-words text-base font-bold text-slate-900 sm:text-lg">{item.name}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Цена</p>
            <p className="mt-1 break-words text-lg font-extrabold text-slate-950 sm:text-xl">
              {item.price.toLocaleString("ru-RU")} сум
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAddToCart(item)}
            className="theme-button w-full rounded-full px-4 py-3 text-center text-sm font-semibold text-white transition sm:w-auto"
          >
            Добавить
          </button>
        </div>
      </div>
    </article>
  );
}

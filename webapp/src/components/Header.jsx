export default function Header({ restaurantInfo, onNavigate }) {
  return (
    <header className="relative w-full max-w-full overflow-hidden rounded-[22px] border border-white/10 bg-slate-950/80 p-4 text-white shadow-luxury sm:rounded-[26px] sm:p-5 lg:p-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(214,124,31,0.35),_transparent_35%),linear-gradient(135deg,_rgba(15,23,42,0.98),_rgba(30,41,59,0.82))]" />
      <div className="relative z-10 flex min-w-0 flex-col gap-5 sm:gap-6">
        <div className="flex min-w-0 items-start justify-between gap-3 sm:items-center sm:gap-4">
          <div className="min-w-0 flex-1">
            <span className="inline-flex max-w-full items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-white/75 sm:text-xs sm:tracking-[0.25em]">
              Premium demo
            </span>
            <h1 className="mt-3 break-words font-display text-[2rem] leading-[1.05] sm:mt-4 sm:text-4xl lg:text-5xl">
              {restaurantInfo.name}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
              {restaurantInfo.tagline}
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-2xl backdrop-blur sm:h-16 sm:w-16 sm:rounded-3xl sm:text-3xl">
            ✦
          </div>
        </div>

        <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
          {[
            ["menu", "🍽 Меню"],
            ["booking", "📅 Забронировать"],
            ["banquet", "🎉 Банкет"],
            ["promos", "🎁 Акции"],
            ["address", "📍 Адрес"],
          ].map(([section, label]) => (
            <button
              key={section}
              type="button"
              onClick={() => onNavigate(section)}
              className="min-w-0 rounded-[18px] border border-white/10 bg-white/10 px-3 py-3 text-left text-sm font-semibold leading-5 transition hover:bg-white/15 sm:px-4"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid min-w-0 gap-3 rounded-[20px] border border-white/10 bg-black/20 p-4 backdrop-blur sm:rounded-[24px] sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.25em] text-white/50">Адрес</p>
            <p className="mt-2 break-words text-sm leading-6 text-white/90">{restaurantInfo.address}</p>
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.25em] text-white/50">Часы работы</p>
            <p className="mt-2 break-words text-sm leading-6 text-white/90">{restaurantInfo.hours}</p>
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.25em] text-white/50">Контакт</p>
            <p className="mt-2 break-words text-sm leading-6 text-white/90">{restaurantInfo.phone}</p>
          </div>
        </div>
      </div>
    </header>
  );
}

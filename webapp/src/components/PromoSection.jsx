export default function PromoSection({ promos }) {
  return (
    <section className="panel">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Special offers</p>
          <h2 className="section-title">Акции и предложения</h2>
        </div>
        <span className="w-fit rounded-full bg-brand-100 px-4 py-2 text-sm font-semibold text-brand-900">
          Актуально сейчас
        </span>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {promos.map((promo) => (
          <article
            key={promo.title}
            className="w-full max-w-full rounded-[20px] bg-slate-950 p-4 text-white shadow-[0_18px_60px_rgba(15,23,42,0.16)] sm:rounded-[24px] sm:p-5"
          >
            <span className="inline-flex rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-white/70">
              {promo.tag}
            </span>
            <h3 className="mt-4 break-words text-lg font-bold sm:text-xl">{promo.title}</h3>
            <p className="mt-3 text-sm leading-6 text-white/70">{promo.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

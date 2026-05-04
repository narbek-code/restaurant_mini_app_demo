import { useState } from "react";

const emptyOrderForm = {
  customer_name: "",
  phone: "",
  comment: "",
};

export default function Cart({
  items,
  total,
  onIncrement,
  onDecrement,
  onRemove,
  onSubmitOrder,
  submitState,
}) {
  const [form, setForm] = useState(emptyOrderForm);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const success = await onSubmitOrder(form);
    if (success) {
      setForm(emptyOrderForm);
    }
  };

  return (
    <section className="panel">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Корзина</p>
          <h2 className="section-title">Оформление заказа</h2>
        </div>
        <div className="shrink-0 rounded-2xl bg-slate-950 px-3 py-2 text-sm font-semibold text-white">
          {items.length} поз.
        </div>
      </div>

      <div className="mt-5 space-y-3 sm:mt-6 sm:space-y-4">
        {items.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-slate-300 bg-slate-50 p-5 text-sm leading-6 text-slate-500 sm:rounded-3xl sm:p-6">
            Выберите блюда из меню. Здесь появится состав заказа и форма отправки админу.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-[20px] border border-slate-200 bg-slate-50/80 p-4 sm:rounded-3xl"
            >
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="break-words font-semibold text-slate-900">{item.name}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    {item.price.toLocaleString("ru-RU")} сум за порцию
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  className="self-start text-sm font-medium text-rose-600"
                >
                  Удалить
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex w-fit items-center gap-3 rounded-full border border-slate-200 bg-white px-2 py-2">
                  <button
                    type="button"
                    onClick={() => onDecrement(item.id)}
                    className="h-8 w-8 rounded-full bg-slate-100 text-lg"
                  >
                    −
                  </button>
                  <span className="min-w-6 text-center text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onIncrement(item.id)}
                    className="h-8 w-8 rounded-full bg-slate-950 text-lg text-white"
                  >
                    +
                  </button>
                </div>
                <p className="break-words text-base font-bold text-slate-950">
                  {(item.price * item.quantity).toLocaleString("ru-RU")} сум
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-5 rounded-[20px] bg-slate-950 p-4 text-white sm:mt-6 sm:rounded-[24px] sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-white/70">Итоговая сумма</span>
          <span className="break-words text-xl font-bold sm:text-2xl">{total.toLocaleString("ru-RU")} сум</span>
        </div>
      </div>

      <form className="mt-5 space-y-3 sm:mt-6 sm:space-y-4" onSubmit={handleSubmit}>
        <input
          name="customer_name"
          value={form.customer_name}
          onChange={handleChange}
          placeholder="Ваше имя"
          className="field"
          required
        />
        <input
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder="Телефон"
          className="field"
          required
        />
        <textarea
          name="comment"
          value={form.comment}
          onChange={handleChange}
          placeholder="Комментарий к заказу"
          className="field resize-none"
        />
        <button
          type="submit"
          disabled={items.length === 0 || submitState.loading}
          className="theme-button w-full rounded-2xl px-5 py-3.5 text-center text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 sm:py-4"
        >
          {submitState.loading ? "Отправка..." : "Оформить заказ"}
        </button>
        {submitState.message ? (
          <p className={`text-sm ${submitState.error ? "text-rose-600" : "text-emerald-600"}`}>
            {submitState.message}
          </p>
        ) : null}
      </form>
    </section>
  );
}

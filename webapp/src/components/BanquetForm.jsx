import { useState } from "react";

const initialForm = {
  customer_name: "",
  phone: "",
  event_date: "",
  guests: 20,
  event_type: "",
  budget: "",
  comment: "",
};

export default function BanquetForm({ onSubmit, submitState }) {
  const [form, setForm] = useState(initialForm);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: name === "guests" ? Number(value) : value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const success = await onSubmit(form);
    if (success) {
      setForm(initialForm);
    }
  };

  return (
    <section className="panel">
      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Events</p>
      <h2 className="section-title">Заявка на банкет</h2>
      <p className="section-text">
        Для частных и корпоративных мероприятий с индивидуальным предложением.
      </p>

      <form className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4" onSubmit={handleSubmit}>
        <input
          name="customer_name"
          value={form.customer_name}
          onChange={handleChange}
          placeholder="Ваше имя"
          className="field sm:col-span-2"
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
        <input
          name="event_date"
          value={form.event_date}
          onChange={handleChange}
          type="date"
          className="field"
          required
        />
        <input
          name="guests"
          value={form.guests}
          onChange={handleChange}
          type="number"
          min="5"
          max="500"
          placeholder="Количество гостей"
          className="field"
          required
        />
        <input
          name="event_type"
          value={form.event_type}
          onChange={handleChange}
          placeholder="Тип мероприятия"
          className="field"
          required
        />
        <input
          name="budget"
          value={form.budget}
          onChange={handleChange}
          placeholder="Бюджет"
          className="field sm:col-span-2"
          required
        />
        <textarea
          name="comment"
          value={form.comment}
          onChange={handleChange}
          placeholder="Комментарий"
          className="field resize-none sm:col-span-2"
        />
        <button
          type="submit"
          disabled={submitState.loading}
          className="theme-button w-full rounded-2xl px-5 py-3.5 text-center text-sm font-bold text-white transition sm:col-span-2 sm:py-4"
        >
          {submitState.loading ? "Отправка..." : "Отправить заявку"}
        </button>
        {submitState.message ? (
          <p className={`text-sm sm:col-span-2 ${submitState.error ? "text-rose-600" : "text-emerald-600"}`}>
            {submitState.message}
          </p>
        ) : null}
      </form>
    </section>
  );
}

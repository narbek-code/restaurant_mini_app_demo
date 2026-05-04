import { useState } from "react";

const initialForm = {
  customer_name: "",
  phone: "",
  booking_date: "",
  booking_time: "",
  guests: 2,
  comment: "",
};

export default function BookingForm({ onSubmit, submitState }) {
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
      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Reservation</p>
      <h2 className="section-title">Бронь столика</h2>
      <p className="section-text">
        Укажите удобное время, и администратор подтвердит бронь в Telegram.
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
          name="guests"
          value={form.guests}
          onChange={handleChange}
          type="number"
          min="1"
          max="30"
          placeholder="Количество персон"
          className="field"
          required
        />
        <input
          name="booking_date"
          value={form.booking_date}
          onChange={handleChange}
          type="date"
          className="field"
          required
        />
        <input
          name="booking_time"
          value={form.booking_time}
          onChange={handleChange}
          type="time"
          className="field"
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
          className="w-full rounded-2xl bg-slate-950 px-5 py-3.5 text-center text-sm font-bold text-white transition hover:bg-slate-800 sm:col-span-2 sm:py-4"
        >
          {submitState.loading ? "Отправка..." : "Забронировать"}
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

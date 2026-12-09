import { ReliefProgressBar } from "./ReliefProgressBar";

export function FoodQueueBoard({ requests }: { requests: any[] }) {
  const meals = requests.filter((r) => r.meal_type || r.request_type === "FOOD");
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {meals.map((r) => (
        <section key={r.id}>
          <h3>
            {r.meal_type || r.request_type} · {r.meal_window?.label || ""}
          </h3>
          <ReliefProgressBar
            required={r.quantity_needed}
            pledged={r.pledged ?? r.quantity_fulfilled ?? 0}
            remaining={r.remaining ?? Math.max(0, r.quantity_needed - (r.quantity_fulfilled || 0))}
          />
        </section>
      ))}
      {!meals.length && <p>No meal requests yet.</p>}
    </div>
  );
}

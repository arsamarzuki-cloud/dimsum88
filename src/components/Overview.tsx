import { Order, Product, rp, baseId } from "@/lib/model";
import { Photo } from "./Navigation";
import { ChartNoAxesColumn, PackageOpen } from "lucide-react";
export const day = (s: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(
    new Date(s),
  );
export default function Overview({
  paid,
  products,
}: {
  paid: Order[];
  products: Product[];
}) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    return {
      key: day(d.toISOString()),
      label: d.toLocaleDateString("id-ID", {
        weekday: "short",
        timeZone: "Asia/Jakarta",
      }),
      value: paid.reduce(
        (n, o) => (day(o.created) === day(d.toISOString()) ? n + o.total : n),
        0,
      ),
    };
  });
  const max = Math.max(1, ...days.map((d) => d.value));
  const ranked = products
    .map((p) => ({
      p,
      n: paid
        .flatMap((o) => o.items)
        .reduce((n, item) => (baseId(item.id) === p.id ? n + item.qty : n), 0),
    }))
    .sort((a, b) => b.n - a.n);
  return (
    <div className="summary">
      <section className="box stack">
        <h2 className="row">
          <ChartNoAxesColumn />
          Penjualan
        </h2>
        <small>7 hari terakhir · Transaksi lunas (WIB)</small>
        <strong>{rp(days.reduce((n, d) => n + d.value, 0))}</strong>
        <div className="bars">
          {days.map((d) => (
            <div key={d.key}>
              <div className="track">
                <div style={{ height: (d.value / max) * 100 + "%" }} />
              </div>
              <button aria-label={d.key + " " + rp(d.value)} type="button">
                {d.label}
                <span>{rp(d.value)}</span>
              </button>
            </div>
          ))}
        </div>
      </section>
      <section className="box stack">
        <h2 className="row">
          <PackageOpen />
          Penjualan menu
        </h2>
        <small>Paket terjual dari seluruh transaksi lunas</small>
        {ranked.slice(0, 5).map(({ p, n }) => (
          <div className="row rank" key={p.id}>
            <Photo p={p} />
            <b className="grow">{p.name.replace(/^Dimsum /, "")}</b>
            <span>{n} paket</span>
          </div>
        ))}
        {!ranked.length && <p>Belum ada produk.</p>}
      </section>
    </div>
  );
}

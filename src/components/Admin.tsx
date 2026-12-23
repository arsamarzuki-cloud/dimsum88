"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/store";
import { Order, Product, rp, steps, date } from "@/lib/model";
import Overview, { day } from "./Overview";
import { Photo, Mascot } from "./Navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Utensils,
  ChartColumn,
  Store,
  LogOut,
  Plus,
  Wallet,
  Clock,
  Boxes,
  Trash2,
  Pencil,
  MapPin,
} from "lucide-react";
type Data = { products: Product[]; orders: Order[]; cloud: boolean };
const tabs = [
  ["", "Ringkasan"],
  ["/pesanan", "Pesanan"],
  ["/produk", "Produk"],
  ["/laporan", "Laporan"],
];
export default function Admin({ path }: { path: string }) {
  const router = useRouter();
  const [data, set] = useState<Data>(),
    [edit, form] = useState<Partial<Product> | null>(null),
    [start, from] = useState(""),
    [end, to] = useState(""),
    [busy, wait] = useState(false),
    [state, filter] = useState(-1);
  async function reload() {
    try {
      set(await api("admin"));
    } catch (e) {
      if ((e as Error).message === "Masuk sebagai admin.")
        router.replace("/admin/login");
      else toast.error((e as Error).message);
    }
  }
  useEffect(() => {
    if (path === "/admin/login") return;
    reload();
    const t = setInterval(reload, 12000);
    return () => clearInterval(t);
  }, [path]);
  async function run(action: string, b: unknown) {
    if (busy) return;
    wait(true);
    try {
      await api(action, b);
      if (action === "login") router.replace("/admin");
      else if (action === "logout") router.replace("/admin/login");
      else {
        form(null);
        await reload();
        toast.success("Tersimpan");
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      wait(false);
    }
  }
  if (path === "/admin/login")
    return (
      <main className="wrap narrow">
        <form
          className="box stack login"
          onSubmit={(e) => {
            e.preventDefault();
            run("login", Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <Mascot />
          <h1>Admin Dimsum 88@</h1>
          <p>Masuk untuk mengelola toko.</p>
          <label>
            Kata sandi
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={busy} className="primary">
            Masuk
          </button>
          <Link href="/">Kembali ke toko</Link>
        </form>
      </main>
    );
  if (!data) return <p className="wrap">Memeriksa akses…</p>;
  const { products, orders } = data;
  const paid = orders.filter(
    (o) =>
      o.paid &&
      o.status !== 4 &&
      (!start || day(o.created) >= start) &&
      (!end || day(o.created) <= end),
  );
  const active = orders.filter((o) => o.status < 3);
  return (
    <main className="adminShell">
      <aside>
        <Link className="brand row" href="/">
          <Mascot />
          Dimsum <em>88@</em>
        </Link>
        <nav>
          {tabs.map(([link, label], i) => {
            const Icon = [
              LayoutDashboard,
              ClipboardList,
              Utensils,
              ChartColumn,
            ][i];
            return (
              <Link
                key={link}
                aria-current={path === "/admin" + link ? "page" : undefined}
                href={"/admin" + link}
              >
                <Icon size={19} />
                {label}
                {i === 1 && !!active.length && <b>{active.length}</b>}
              </Link>
            );
          })}
        </nav>
        <Link className="row shopLink" href="/">
          <Store size={18} />
          Lihat toko
        </Link>
      </aside>
      <div className="admin stack">
        <div className="between adminTop">
          <Link href="/" className="row">
            <Mascot />
            Dimsum 88@
          </Link>
          <small>{data.cloud ? "Supabase" : "Demo lokal"}</small>
          <button className="row" onClick={() => run("logout", {})}>
            <LogOut size={17} /> Keluar
          </button>
        </div>
        {path === "/admin" && (
          <>
            <h1>Ringkasan toko</h1>
            <div className="stats">
              {[
                ["Penjualan lunas", rp(paid.reduce((n, o) => n + o.total, 0))],
                ["Pesanan aktif", active.length],
                [
                  "Stok menipis",
                  products.filter(
                    (p) => p.stock < (p.variants?.[0]?.size || 1) * 2,
                  ).length,
                ],
              ].map(([k, v], i) => {
                const Icon = [Wallet, Clock, Boxes][i];
                return (
                  <div className="box" key={k}>
                    <small className="row">
                      <Icon size={19} />
                      {k}
                    </small>
                    <h1>{v}</h1>
                  </div>
                );
              })}
            </div>
            <Overview paid={paid} products={products} />
            <div className="between">
              <h2>Pesanan aktif</h2>
              <Link className="accent" href="/admin/pesanan">
                Lihat semua →
              </Link>
            </div>
            {!active.length && <p className="box">Belum ada pesanan aktif.</p>}
            {active.map((o) => (
              <Link key={o.id} className="box between" href="/admin/pesanan">
                <div>
                  <b>{o.name}</b>
                  <small>{o.id}</small>
                </div>
                {steps[o.status]} · {rp(o.total)}
              </Link>
            ))}
          </>
        )}
        {path === "/admin/produk" && (
          <>
            <div className="between">
              <h1>Menu dan stok</h1>
              <button
                className="primary"
                onClick={() => form({ variants: [{ size: 1, price: 0 }] })}
              >
                <Plus size={16} />
                Produk
              </button>
            </div>
            {edit && (
              <form
                key={edit.id || "new"}
                className="box stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  const b = Object.fromEntries(new FormData(e.currentTarget));
                  run("admin/product", {
                    ...b,
                    id: edit.id,
                    originalStock: edit.stock,
                    variants: edit.variants?.map((v, i) => ({
                      size: Number(b["size" + i]),
                      price: Number(b["price" + i]),
                    })),
                    stock: Number(b.stock),
                  });
                }}
              >
                <label>
                  Nama produk
                  <input name="name" required defaultValue={edit.name} />
                </label>
                <label>
                  Kategori
                  <input
                    required
                    name="category"
                    defaultValue={edit.category}
                  />
                </label>
                <label>
                  Stok (buah)
                  <input
                    type="number"
                    required
                    min="0"
                    max="9999"
                    name="stock"
                    defaultValue={edit.stock}
                  />
                </label>
                {edit.variants?.map((v, i) => (
                  <div className="row" key={i}>
                    <label>
                      Isi (buah)
                      <input
                        type="number"
                        min="1"
                        max="999"
                        required
                        name={"size" + i}
                        value={v.size || ""}
                        onChange={(e) =>
                          form({
                            ...edit,
                            variants: edit.variants?.map((x, j) =>
                              i === j ? { ...x, size: +e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Harga (Rp)
                      <input
                        type="number"
                        min="1"
                        required
                        name={"price" + i}
                        value={v.price || ""}
                        onChange={(e) =>
                          form({
                            ...edit,
                            variants: edit.variants?.map((x, j) =>
                              i === j ? { ...x, price: +e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      aria-label="Hapus ukuran"
                      disabled={edit.variants?.length === 1}
                      onClick={() =>
                        form({
                          ...edit,
                          variants: edit.variants?.filter((x, j) => i !== j),
                        })
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="chip"
                  disabled={edit.variants?.length === 8}
                  onClick={() =>
                    form({
                      ...edit,
                      variants: [
                        ...(edit.variants || []),
                        { size: 0, price: 0 },
                      ],
                    })
                  }
                >
                  + Ukuran paket
                </button>
                <label>
                  Deskripsi
                  <textarea
                    name="description"
                    required
                    defaultValue={edit.description}
                  />
                </label>
                <label>
                  Lokasi gambar
                  <input
                    name="image"
                    placeholder="/images/products/contoh.jpg atau https://…"
                    defaultValue={edit.image}
                  />
                </label>
                <div className="row">
                  <button className="primary" disabled={busy}>
                    Simpan
                  </button>
                  <button type="button" onClick={() => form(null)}>
                    Batal
                  </button>
                </div>
              </form>
            )}
            {products.some((p) => !p.variants) && (
              <button className="chip" onClick={() => run("admin/import", {})}>
                Tambahkan menu poster
              </button>
            )}
            {products.map((p) => (
              <div className="box row prodRow" key={p.id}>
                <Photo p={p} />
                <div className="grow">
                  <h3>{p.name}</h3>
                  <small>Stok {p.stock} buah</small>
                  <small>
                    {p.variants
                      ?.map((v) => v.size + " pcs · " + rp(v.price))
                      .join("  /  ") || rp(p.price)}
                  </small>
                </div>
                <button
                  onClick={() => {
                    form({
                      ...p,
                      variants: p.variants?.length
                        ? p.variants
                        : [{ size: 1, price: p.price }],
                    });
                    window.scrollTo(0, 0);
                  }}
                >
                  <Pencil size={17}/>
                  Edit
                </button>
                <button
                  className="accent"
                  onClick={() =>
                    confirm("Hapus " + p.name + "?") &&
                    run("admin/product", { id: p.id, remove: true })
                  }
                >
                  <Trash2 size={17} />
                  Hapus
                </button>
              </div>
            ))}
          </>
        )}
        {path === "/admin/pesanan" && (
          <>
            <div className="between">
              <h1>Pesanan</h1>
              <select
                aria-label="Status"
                value={state}
                onChange={(e) => filter(+e.target.value)}
              >
                <option value="-1">Semua</option>
                {steps.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            {!orders.some((o) => state === -1 || o.status === state) && (
              <p>Belum ada pesanan.</p>
            )}
            {orders
              .filter((o) => state === -1 || o.status === state)
              .map((o) => (
                <section key={o.id} className="stack box">
                  <div className="between">
                    <h3>{o.id}</h3>
                    <b className={"status s" + o.status}>{steps[o.status]}</b>
                  </div>
                  <small>
                    {date(o.created)} WIB · {o.method}
                  </small>
                  <p>
                    {o.name} · {o.phone}
                    <br />
                    {o.address && (
                      <span className="row pickup">
                        <MapPin size={17} />
                        {o.address}
                      </span>
                    )}
                  </p>
                  {o.items.map((i) => (
                    <div key={i.id} className="between">
                      <span>
                        {i.qty} × {i.name}
                        <small>{i.note}</small>
                      </span>
                      {rp(i.qty * i.price)}
                    </div>
                  ))}
                  {!!o.fee && <small>Ongkir {rp(o.fee)}</small>}
                  <div className="between">
                    <b>
                      {o.payment} · {o.paid ? "Lunas" : "Belum dibayar"}
                    </b>
                    <b>{rp(o.total)}</b>
                  </div>
                  {o.status < 3 && (
                    <div className="row flex-wrap">
                      {!o.paid && (
                        <button
                          className="chip"
                          onClick={() =>
                            confirm("Dana sudah diterima?") &&
                            run("admin/order", { id: o.id, pay: true })
                          }
                        >
                          Verifikasi bayar
                        </button>
                      )}
                      <button
                        className="chip active"
                        disabled={busy || (!o.paid && o.status === 2)}
                        onClick={() =>
                          run("admin/order", { id: o.id, status: o.status + 1 })
                        }
                      >
                        {steps[o.status + 1]}
                      </button>
                      {!o.paid && (
                        <button
                          onClick={() =>
                            confirm("Batalkan dan kembalikan stok?") &&
                            run("admin/order", { id: o.id, status: 4 })
                          }
                        >
                          Batalkan
                        </button>
                      )}
                    </div>
                  )}
                </section>
              ))}
          </>
        )}
        {path === "/admin/laporan" && (
          <>
            <h1>Laporan penjualan</h1>
            <div className="row">
              <label>
                Mulai
                <input
                  type="date"
                  value={start}
                  onChange={(e) => from(e.target.value)}
                />
              </label>
              <label>
                Sampai
                <input
                  type="date"
                  min={start}
                  value={end}
                  onChange={(e) => to(e.target.value)}
                />
              </label>
            </div>
            <div className="box stack">
              <small>
                {paid.length} transaksi lunas · berdasarkan tanggal pesan (WIB),
                termasuk ongkir
              </small>
              <h1>{rp(paid.reduce((n, o) => n + o.total, 0))}</h1>
              <button
                className="chip"
                onClick={() => {
                  const csv = [
                    "Pesanan,Tanggal,Metode,Ongkir,Total",
                    ...paid.map((o) =>
                      [o.id, day(o.created), o.payment, o.fee, o.total].join(
                        ",",
                      ),
                    ),
                  ].join("\n");
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([csv], { type: "text/csv" }),
                  );
                  a.download = "penjualan.csv";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
                }}
              >
                Unduh CSV
              </button>
            </div>
            {paid.map((o) => (
              <div className="box between" key={o.id}>
                <span>
                  {o.id}
                  <small>
                    {day(o.created)} · {o.payment}
                  </small>
                </span>
                {rp(o.total)}
              </div>
            ))}
          </>
        )}
      </div>
    </main>
  );
}

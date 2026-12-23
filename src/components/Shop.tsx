"use client";
import { baseId, variant, pieces } from "@/lib/model";
import { orderChat, locationChat, whatsapp } from "@/lib/contact";
import { MessageCircle } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  ShoppingBag,
  Trash2,
  Search,
  Check,
  ReceiptText,
  MapPin,
  Store,
  Truck,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { toast } from "sonner";
import { api, useCart } from "@/lib/store";
import { rp, Product, Order, date, steps } from "@/lib/model";
import { Nav, Smooth, Photo, Mascot, Qty } from "./Navigation";
import Dimi from "./Dimi";
type Data = {
  products: Product[];
  orders: Order[];
  fee: number;
  banner: boolean;
  dimi: boolean;
  logo: boolean;
  qris: boolean;
  cloud: boolean;
};
const titles: Record<string, string> = {
  "/keranjang": "Keranjang",
  "/checkout": "Checkout",
  "/pesanan": "Pesanan",
  "/cari": "Cari menu",
};
export default function Shop({ path }: { path: string }) {
  const router = useRouter();
  const [data, load] = useState<Data>(),
    [error, fail] = useState(""),
    [cat, choose] = useState("Semua"),
    [q, search] = useState(""),
    [sort, orderBy] = useState(""),
    [size, pick] = useState(0),
    [qty, count] = useState(1),
    [note, write] = useState(""),
    [method, methodSet] = useState("Ambil"),
    [payment, pay] = useState("Tunai"),
    [busy, wait] = useState(false),
    [chat, open] = useState(path === "/chatbot"),
    [past, history] = useState(false);
  const { lines, set } = useCart(),
    requestId = useRef("");
  const home = path === "/",
    main = home || path === "/cari" || path === "/pesanan";
  useEffect(() => {
    useCart.persist.rehydrate();
    let alive = true;
    async function refresh() {
      try {
        const d = await api("shop");
        if (alive) {
          const order = d.orders.find(
            (item: Order) => path === "/pesanan/" + item.id,
          );
          if (order && sessionStorage.getItem("confirmOrder") === order.id) {
            sessionStorage.removeItem("confirmOrder");
            location.assign(orderChat(order));
          }
          load(d);
          fail("");
        }
      } catch (e) {
        if (alive) fail((e as Error).message);
      }
    }
    refresh();
    const t = setInterval(
      () => {
        if (!document.hidden) refresh();
      },
      path.startsWith("/pesanan") ? 6000 : 30000,
    );
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [path]);
  useEffect(() => {
    if (!chat) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [chat]);
  if (!data)
    return (
      <main className="wrap loading">
        {error ? (
          <>
            <p>{error}</p>
            <button className="primary" onClick={() => location.reload()}>
              Coba lagi
            </button>
          </>
        ) : (
          <>
            <Mascot />
            Memuat menu…
          </>
        )}
      </main>
    );
  const { products, orders } = data;
  const find = (id: string) => variant(products, id);
  const p = products.find((x) => x.id === path.split("/")[2]),
    o = orders.find((x) => x.id === path.split("/")[2]);
  const available = (id: string, exclude = false) => {
    const source = products.find((x) => x.id === baseId(id));
    const used = lines.reduce(
      (sum, l) =>
        sum +
        (baseId(l.id) === baseId(id) && (!exclude || l.id !== id)
          ? pieces(l.id) * l.qty
          : 0),
      0,
    );
    return Math.max(0, Math.floor(((source?.stock || 0) - used) / pieces(id)));
  };
  const choice =
    p &&
    find(p.variants?.length ? p.id + ":" + (size || p.variants[0].size) : p.id);
  const filtered = products.filter(
    (p) =>
      (cat === "Semua" || cat === p.category) &&
      (p.name + " " + p.category)
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  if (sort)
    filtered.sort((a, b) =>
      sort === "low" ? a.price - b.price : b.price - a.price,
    );
  const total = lines.reduce((n, l) => n + l.qty * (find(l.id)?.price || 0), 0);
  const fee = method === "Kirim" ? data.fee : 0;
  const items = lines.reduce((n, l) => n + l.qty, 0);
  const invalid = lines.some(
    (l) => !find(l.id) || l.qty > available(l.id, true),
  );
  const cart = (
    <Link href="/keranjang" className="circle bag" aria-label="Keranjang">
      <ShoppingBag size={21} />
      {items > 0 && <b>{items}</b>}
    </Link>
  );
  const back = (
    <Link
      className="circle"
      href={
        path === "/checkout"
          ? "/keranjang"
          : path.startsWith("/pesanan/")
            ? "/pesanan"
            : "/"
      }
      aria-label="Kembali"
    >
      <ArrowLeft size={20} />
    </Link>
  );
  function add(product: Product, n = 1, msg = "") {
    const old = lines.find((l) => l.id === product.id);
    if ((old?.qty || 0) + n > Math.min(available(product.id, true), 99)) {
      toast.error("Jumlah melebihi stok atau batas 99 porsi.");
      return false;
    }
    set([
      ...lines.filter((l) => l.id !== product.id),
      {
        id: product.id,
        qty: (old?.qty || 0) + n,
        note: msg || old?.note || "",
      },
    ]);
    toast.success(product.name + " masuk keranjang");
    return true;
  }
  async function checkout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    try {
      requestId.current ||=
        Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
      const result: Order = await api("orders", {
        ...fields,
        requestId: requestId.current,
        method,
        payment,
        items: lines.map((l) => ({ ...l, price: find(l.id)?.price })),
      });
      set([]);
      sessionStorage.setItem("confirmOrder", result.id);
      router.replace("/pesanan/" + result.id);
    } catch (e) {
      toast.error((e as Error).message);
      api("shop")
        .then(load)
        .catch(() => {});
      wait(false);
    }
  }
  const empty = (text: string) => (
    <div className="empty">
      <Mascot />
      <h2>{text}</h2>
      <Link className="primary" href="/">
        Lihat menu
      </Link>
    </div>
  );
  const selected = orders.filter((x) => x.status >= 3 === past);
  const hero =
    products.find(
      (x) =>
        x.id === "mentai-noriko" && x.stock >= (x.variants?.[0]?.size || 1),
    ) ??
    products.find((x) => x.stock >= (x.variants?.[0]?.size || 1)) ??
    products[0];
  const address = (
    <div className="pickup row">
      <MapPin size={20} />
      <div>
        <b>Lokasi pengambilan</b>
        <p>{"Lubuklinggau"}</p>
        <a
          className="accent"
          href={locationChat}
          target="_blank"
          rel="noreferrer"
        >
          {"Tanya lokasi via WhatsApp"} ↗
        </a>
      </div>
    </div>
  );
  const icon = data.dimi ? "/images/dimi.png" : "";
  return (
    <MotionConfig reducedMotion="user">
      {!chat && <Smooth path={path} />}
      <div
        inert={chat}
        className={"wrap " + (p ? "wideDetail" : !main ? "narrow" : "")}
      >
        {main ? (
          <header className="row">
            <Link className="row brand" href="/">
              <Mascot src={data.logo ? "/images/logo.png" : ""} />
              <span>
                Dimsum <em>88@</em>
              </span>
            </Link>
            {cart}
            <button
              className="dimi glass"
              aria-label="Tanya Dimi"
              title="Tanya Dimi"
              onClick={() => open(true)}
            >
              <Mascot src={icon} />
            </button>
          </header>
        ) : (
          path !== "/chatbot" && (
            <header className="row">
              {back}
              <h2 className="grow">
                {titles[path] || (p ? "Detail menu" : "Detail pesanan")}
              </h2>
              {p && cart}
            </header>
          )
        )}
        <motion.main
          initial={{ opacity: 0, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26 }}
        >
          {(home || path === "/cari") && (
            <>
              {home && hero ? (
                <Link className="hero" href={"/produk/" + hero.id}>
                  <div
                    className={data.banner ? "heroImg customBanner" : "heroImg"}
                  >
                    {data.banner ? (
                      <img src="/images/banners/utama.jpg" alt="" />
                    ) : (
                      <Photo p={hero} />
                    )}
                  </div>
                  <div className="heroText">
                    <span>PILIHAN DIMSUM 88@</span>
                    <h1>{hero.name.replace(/^Dimsum /, "")}</h1>
                    <strong>
                      Mulai {rp(hero.price)} <ArrowRight size={16} />
                    </strong>
                  </div>
                </Link>
              ) : (
                !home && (
                  <>
                    <h1>Cari menu</h1>
                    <div className="search row">
                      <Search size={20} />
                      <input
                        type="search"
                        placeholder="Cari dimsum favoritmu"
                        aria-label="Cari menu"
                        value={q}
                        onChange={(e) => search(e.target.value)}
                      />
                    </div>
                  </>
                )
              )}
              <div className="row section">
                <h2>{home ? "Pilihan menu" : "Hasil pencarian"}</h2>
                {home ? (
                  <span className="row location">
                    <MapPin size={14} />
                    Lubuklinggau
                  </span>
                ) : (
                  <select
                    aria-label="Urutkan"
                    value={sort}
                    onChange={(e) => orderBy(e.target.value)}
                  >
                    <option value="">Urutkan</option>
                    <option value="low">Harga terendah</option>
                    <option value="high">Harga tertinggi</option>
                  </select>
                )}
              </div>
              <div className="chips">
                {["Semua", ...new Set(products.map((p) => p.category))].map(
                  (c) => (
                    <button
                      className={"chip " + (cat === c ? "active" : "")}
                      key={c}
                      onClick={() => choose(c)}
                    >
                      {c}
                    </button>
                  ),
                )}
              </div>
              <div className="gridMenu">
                {filtered.map((product, i) => (
                  <motion.article
                    layout="position"
                    className="card"
                    key={product.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: Math.min(i, 5) * 0.04,
                    }}
                  >
                    <Link href={"/produk/" + product.id}>
                      <Photo p={product} />
                      <div className="info">
                        <small className="stock">
                          {product.stock >= (product.variants?.[0]?.size || 1)
                            ? product.variants?.length
                              ? product.variants
                                  .map((v) => v.size)
                                  .join(" / ") + " pcs"
                              : "Tersedia"
                            : "Habis"}
                        </small>
                        <h3>{product.name.replace(/^Dimsum /, "")}</h3>
                        <strong>{rp(product.price)}</strong>
                      </div>
                    </Link>
                    <button
                      className="plus"
                      disabled={
                        product.stock < (product.variants?.[0]?.size || 1)
                      }
                      aria-label={"Tambah " + product.name}
                      onClick={() => router.push("/produk/" + product.id)}
                    >
                      <Plus size={18} />
                    </button>
                  </motion.article>
                ))}
              </div>
              {!filtered.length && (
                <p>Menu tidak ditemukan. Coba kategori lain.</p>
              )}
              {home && (
                <footer data-reveal>
                  <strong>Dimsum 88@</strong>
                  <small>Sejak 2022</small>
                  {address}
                  <a className="accent" href={whatsapp}>
                    WhatsApp · 0895 4247 70300
                  </a>
                </footer>
              )}
            </>
          )}
          {path.startsWith("/produk/") &&
            (p ? (
              <div className="detail">
                <Photo p={p} />
                <section className="stack">
                  <small>
                    {p.category} · {p.stock} pcs tersedia
                  </small>
                  <h1>{p.name}</h1>
                  <h1 className="accent">{rp(choice?.price || p.price)}</h1>
                  <p>{p.description}</p>
                  {!!p.variants?.length && (
                    <>
                      <h3>Pilih isi per paket</h3>
                      <div className="portions">
                        {p.variants.map((v) => (
                          <button
                            key={v.size}
                            aria-pressed={choice?.id === p.id + ":" + v.size}
                            disabled={available(p.id + ":" + v.size) < 1}
                            onClick={() => {
                              pick(v.size);
                              count(1);
                            }}
                          >
                            Isi {v.size}
                            <small>{rp(v.price)}</small>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  <label>
                    Catatan
                    <textarea
                      placeholder="Contoh, saus dipisah"
                      maxLength={180}
                      value={note}
                      onChange={(e) => write(e.target.value)}
                    />
                  </label>
                  <div className="row">
                    <Qty
                      value={qty}
                      set={count}
                      max={choice ? available(choice.id) : 0}
                    />
                    <button
                      className="primary grow"
                      disabled={!choice || qty > available(choice.id)}
                      onClick={() => {
                        if (choice && add(choice, qty, note))
                          router.push("/keranjang");
                      }}
                    >
                      {choice && available(choice.id)
                        ? "Tambah · " + rp(qty * choice.price)
                        : "Stok terbatas"}
                    </button>
                  </div>
                </section>
              </div>
            ) : (
              empty("Menu tidak tersedia")
            ))}
          {(path === "/keranjang" || path === "/checkout") &&
            (!items ? (
              empty("Keranjang masih kosong")
            ) : (
              <div className="stack">
                {lines.map((l) => {
                  const prod = find(l.id);
                  return (
                    <div className="box row" key={l.id}>
                      <Photo p={prod} />
                      <div className="grow">
                        <h3>{prod?.name || "Produk dihapus"}</h3>
                        <p>
                          {rp(prod?.price || 0)} × {l.qty}
                        </p>
                        {l.note && <small>{l.note}</small>}
                        {(!prod || l.qty > available(l.id, true)) && (
                          <span className="accent">Stok tidak cukup</span>
                        )}
                        {path === "/keranjang" && (
                          <Qty
                            value={l.qty}
                            max={available(l.id, true)}
                            set={(n) =>
                              set(
                                lines.map((x) =>
                                  x === l ? { ...x, qty: n } : x,
                                ),
                              )
                            }
                          />
                        )}
                      </div>
                      {path === "/keranjang" ? (
                        <button
                          aria-label="Hapus produk"
                          onClick={() => set(lines.filter((x) => x !== l))}
                        >
                          <Trash2 size={18} />
                        </button>
                      ) : (
                        <b>{rp(l.qty * (prod?.price || 0))}</b>
                      )}
                    </div>
                  );
                })}
                {path === "/keranjang" ? (
                  <>
                    <div className="between">
                      <h2>Total</h2>
                      <h2>{rp(total)}</h2>
                    </div>
                    <button
                      className="primary"
                      disabled={invalid}
                      onClick={() => router.push("/checkout")}
                    >
                      Lanjut checkout <ArrowRight size={18} />
                    </button>
                  </>
                ) : (
                  <form onSubmit={checkout} className="stack">
                    <h2>Metode pesanan</h2>
                    <div className="row">
                      {["Ambil", "Kirim"].map((m) => (
                        <button
                          type="button"
                          key={m}
                          className={
                            "chip grow " + (m === method ? "active" : "")
                          }
                          onClick={() => methodSet(m)}
                        >
                          {m === "Ambil" ? <Store /> : <Truck />}
                          {m === "Ambil" ? "Ambil sendiri" : "Kirim"}
                        </button>
                      ))}
                    </div>
                    {method === "Ambil" && address}
                    <label>
                      Nama lengkap
                      <input
                        required
                        name="name"
                        autoComplete="name"
                        maxLength={80}
                      />
                    </label>
                    <label>
                      WhatsApp
                      <input
                        required
                        type="tel"
                        name="phone"
                        placeholder="08xxxxxxxxxx"
                        autoComplete="tel"
                        maxLength={20}
                      />
                    </label>
                    {method === "Kirim" && (
                      <label>
                        Alamat pengiriman
                        <textarea
                          required
                          autoComplete="street-address"
                          placeholder="Nama jalan, nomor rumah, kelurahan, kota dan patokan"
                          name="address"
                          maxLength={300}
                        />
                      </label>
                    )}
                    <h2>Pembayaran</h2>
                    <div className="row">
                      {["Tunai", "QRIS"].map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={
                            "grow chip " + (payment === m ? "active" : "")
                          }
                          onClick={() => pay(m)}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    {payment === "QRIS" && (
                      <small>
                        {data.qris
                          ? "Kode QRIS ditampilkan setelah pesanan dibuat. Pembayaran diverifikasi admin."
                          : "QRIS belum diunggah. Konfirmasikan kode ke penjual."}
                      </small>
                    )}
                    {fee > 0 && (
                      <div className="between">
                        Ongkir <b>{rp(fee)}</b>
                      </div>
                    )}
                    <div className="between">
                      <h2>Total</h2>
                      <h2>{rp(total + fee)}</h2>
                    </div>
                    <small>
                      Pesanan akan tercatat di toko. Tekan Kirim di WhatsApp
                      untuk mengonfirmasi ke 0895 4247 70300.
                    </small>
                    <button disabled={invalid || busy} className="primary">
                      <MessageCircle size={18} />
                      {busy ? "Menyimpan…" : "Pesan via WhatsApp"}
                    </button>
                    {!data.cloud && (
                      <small>Demo lokal · Gunakan data contoh.</small>
                    )}
                  </form>
                )}
              </div>
            ))}
          {path === "/pesanan" && (
            <div className="stack">
              <h1>Pesanan</h1>
              <p>Riwayat tersimpan untuk browser ini.</p>
              <div className="row">
                {["Aktif", "Riwayat"].map((t, i) => (
                  <button
                    className={"chip " + (past === !!i ? "active" : "")}
                    key={t}
                    onClick={() => history(!!i)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {selected.map((x) => (
                <Link className="row box" key={x.id} href={"/pesanan/" + x.id}>
                  <ReceiptText />
                  <div className="grow">
                    <h3>{x.id}</h3>
                    <small>{date(x.created)} WIB</small>
                    <p>{x.items.map((i) => i.name).join(", ")}</p>
                  </div>
                  <div>
                    <b>{rp(x.total)}</b>
                    <small>{steps[x.status]}</small>
                  </div>
                  <ChevronRight size={16} />
                </Link>
              ))}
              {!selected.length && empty("Belum ada pesanan")}
            </div>
          )}
          {path.startsWith("/pesanan/") &&
            (o ? (
              <div className="stack">
                <h1>{o.id}</h1>
                {o.status < 3 && (
                  <a className="primary" href={orderChat(o)}>
                    Konfirmasi via WhatsApp
                  </a>
                )}
                {o.method === "Ambil" ? (
                  address
                ) : (
                  <p>Alamat pengiriman · {o.address}</p>
                )}
                <p>
                  {date(o.created)} WIB · {o.method}
                </p>
                <div className="box stack">
                  {o.status === 4
                    ? "Pesanan dibatalkan"
                    : steps.slice(0, 4).map((s, i) => (
                        <div
                          key={s}
                          className={
                            "row step " + (i <= o.status ? "done" : "")
                          }
                        >
                          <span>
                            {i <= o.status ? <Check size={16} /> : i + 1}
                          </span>
                          {s}
                        </div>
                      ))}
                </div>
                {o.items.map((i) => (
                  <div className="between" key={i.id}>
                    <div>
                      {i.qty} × {i.name}
                      <small>{i.note}</small>
                    </div>
                    <b>{rp(i.price * i.qty)}</b>
                  </div>
                ))}
                {!!o.fee && (
                  <div className="between">
                    Ongkir <b>{rp(o.fee)}</b>
                  </div>
                )}
                <div className="between">
                  <h2>Total</h2>
                  <h2>{rp(o.total)}</h2>
                </div>
                <p>
                  {o.payment} ·{" "}
                  {o.status === 4
                    ? "Dibatalkan"
                    : o.paid
                      ? "Lunas"
                      : "Menunggu verifikasi"}
                </p>
                {o.payment === "QRIS" &&
                  !o.paid &&
                  o.status !== 4 &&
                  (data.qris ? (
                    <img
                      className="qr"
                      src="/images/qris.png"
                      alt="QRIS penjual"
                    />
                  ) : (
                    <p>Hubungi penjual untuk kode QRIS.</p>
                  ))}
                <Link className="primary" href="/pesanan">
                  Semua pesanan
                </Link>
              </div>
            ) : (
              empty("Pesanan tidak ditemukan")
            ))}
        </motion.main>
        {main && <Nav path={path} />}
      </div>
      <AnimatePresence>
        {chat && (
          <Dimi
            icon={icon}
            close={() =>
              path === "/chatbot" ? router.replace("/") : open(false)
            }
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

import { NextRequest, NextResponse } from "next/server";
import {
  createHmac,
  randomBytes,
  createHash,
  timingSafeEqual,
} from "node:crypto";
import { existsSync } from "node:fs";
import { change, read, cloud } from "@/lib/db";
import {
  Item,
  Line,
  Order,
  variant,
  pieces,
  baseId,
  initial,
} from "@/lib/model";
import { chat } from "@/lib/chat";
const pass = process.env.ADMIN_PASSWORD || "";
const fee = Number(process.env.DELIVERY_FEE || 5000);
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const sign = (s: string) =>
  createHmac("sha256", pass)
    .update("admin:" + s)
    .digest("hex");
const options = {
  httpOnly: true,
  secure: !!process.env.VERCEL || process.env.COOKIE_SECURE === "true",
  sameSite: "strict" as const,
  path: "/",
};
const json = (x: unknown, status = 200) =>
  NextResponse.json(x, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const err = (message: string, status = 400) => json({ error: message }, status);
function check(ok: unknown, message = "Data tidak valid."): asserts ok {
  if (!ok) throw Error(message);
}
function str(x: unknown, n: number) {
  check(typeof x === "string" && x.trim().length && x.length <= n);
  return x.trim();
}
function num(x: number, min = 0, max = 10000000) {
  check(Number.isSafeInteger(x) && x >= min && x <= max);
  return x;
}
function admin(req: NextRequest) {
  const [t, h] = req.cookies.get("shop_admin")?.value.split(".") || [];
  return !!pass && Number(t) > Date.now() && h === sign(t);
}
const safe = ({ owner, ...order }: Order & { owner: string }) => order;
const counter = new Map<string, { expires: number; n: number }>();
function limit(k: string, n: number) {
  let c = counter.get(k);
  if (!c || c.expires < Date.now()) {
    c = { expires: Date.now() + 60000, n: 0 };
    counter.set(k, c);
  }
  return ++c.n > n;
}
export async function GET(req: NextRequest) {
  try {
    const path = req.nextUrl.pathname;
    if (path === "/api/admin" && !admin(req))
      return err("Masuk sebagai admin.", 401);
    if (path === "/api/admin") {
      const s = await read();
      return json({
        products: s.products.map((p) => ({
          ...p,
          slot: p.variants ? p.slot : -1,
        })),
        orders: s.orders.map(safe),
        cloud,
      });
    }
    if (path === "/api/shop") {
      const s = await read(),
        token = req.cookies.get("shop_guest")?.value;
      const image = (name: string) => existsSync("public/images/" + name);
      return json({
        products: s.products.map((p) => ({
          ...p,
          slot: p.variants ? p.slot : -1,
          // Static files are served separately from the API on Vercel.
          image: p.image || initial.find((item) => item.id === p.id)?.image || "",
        })),
        orders: token
          ? s.orders.filter((o) => o.owner === hash(token)).map(safe)
          : [],
        fee,
        cloud,
        qris: image("qris.png"),
        logo: image("logo.png"),
        dimi: image("dimi.png"),
        banner: image("banners/utama.jpg"),
      });
    }
    return err("Tidak ditemukan", 404);
  } catch {
    return err(
      "Data gagal dimuat. Cek konfigurasi Supabase dan schema.sql.",
      503,
    );
  }
}
export async function POST(req: NextRequest) {
  try {
    const path = req.nextUrl.pathname;
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      return err("Akses ditolak.", 403);
    if (Number(req.headers.get("content-length")) > 40000)
      return err("Data terlalu panjang.", 413);
    const b = await req.json();
    if (path === "/api/login") {
      if (limit("login", 12)) return err("Coba lagi dalam satu menit.", 429);
      if (
        !pass ||
        !timingSafeEqual(
          Buffer.from(hash(String(b.password))),
          Buffer.from(hash(pass)),
        )
      )
        return err("Kata sandi salah.", 401);
      const t = String(Date.now() + 28800000),
        res = json({ ok: true });
      res.cookies.set("shop_admin", t + "." + sign(t), {
        ...options,
        maxAge: 28800,
      });
      return res;
    }
    if (path === "/api/logout") {
      const res = json({ ok: true });
      res.cookies.delete("shop_admin");
      return res;
    }
    if (path === "/api/chat") {
      if (limit("chat", 30))
        return err("Dimi sedang sibuk. Coba lagi sebentar.", 429);
      return await chat(b.messages);
    }
    if (path === "/api/orders") {
      if (limit("orders", 30)) return err("Terlalu banyak pesanan.", 429);
      const token =
        req.cookies.get("shop_guest")?.value || randomBytes(32).toString("hex");
      const owner = hash(token);
      const name = str(b.name, 80),
        phone = str(b.phone, 20),
        method = str(b.method, 10),
        payment = str(b.payment, 10);
      check(
        /^(08|628|\+628)\d{7,12}$/.test(phone),
        "Masukkan nomor WhatsApp yang valid.",
      );
      check(
        ["Ambil", "Kirim"].includes(method) &&
          ["Tunai", "QRIS"].includes(payment),
      );
      const address = method === "Kirim" ? str(b.address, 300) : "";
      check(
        Array.isArray(b.items) && b.items.length && b.items.length <= 50,
        "Keranjang tidak valid.",
      );
      check(
        typeof b.requestId === "string" &&
          /^[a-z0-9-]{12,64}$/i.test(b.requestId),
      );
      const id =
        "DM-" +
        hash(owner + b.requestId)
          .slice(0, 12)
          .toUpperCase();
      const result = await change((s) => {
        const prior = s.orders.find((o) => o.id === id && o.owner === owner);
        if (prior) return safe(prior);
        const items: Item[] = b.items.map((line: Line) => {
          const p = variant(s.products, line.id),
            qty = num(line.qty, 1, 99);
          check(
            p && p.stock >= qty,
            "Stok berubah. Periksa kembali keranjang.",
          );
          check(
            (line as Item).price === p.price,
            "Harga berubah. Periksa ulang keranjang.",
          );
          s.products.find((x) => x.id === baseId(line.id))!.stock -=
            qty * pieces(line.id);
          return {
            id: p.id,
            name: p.name,
            price: p.price,
            qty,
            note: String(line.note || "").slice(0, 180),
          };
        });
        const delivery = method === "Kirim" ? num(fee) : 0;
        const order = {
          id,
          owner,
          created: new Date().toISOString(),
          name,
          phone,
          address,
          method,
          payment,
          items,
          total: items.reduce((a, i) => a + i.price * i.qty, delivery),
          fee: delivery,
          status: 0,
          paid: false,
        };
        s.orders.unshift(order);
        return safe(order);
      });
      const res = json(result);
      res.cookies.set("shop_guest", token, {
        ...options,
        maxAge: 60 * 60 * 24 * 180,
      });
      return res;
    }
    if (!admin(req)) return err("Masuk sebagai admin.", 401);
    if (path === "/api/admin/import")
      return json(
        await change((s) => {
          for (const item of initial)
            if (!s.products.some((x) => x.id === item.id))
              s.products.push(structuredClone(item));
          return { ok: true };
        }),
      );
    if (path === "/api/admin/product")
      return json(
        await change((s) => {
          const index = s.products.findIndex((p) => p.id === b.id);
          if (b.id) check(index >= 0, "Produk sudah dihapus.");
          if (b.remove) {
            check(index >= 0);
            check(
              !s.orders.some(
                (o) =>
                  o.status < 3 && o.items.some((i) => baseId(i.id) === b.id),
              ),
              "Masih ada pesanan aktif untuk produk ini.",
            );
            s.products.splice(index, 1);
            return { ok: true };
          }
          const image = String(b.image || "");
          check(
            !image ||
              /^\/images\/[\w/-]+\.(png|webp|jpe?g)$/i.test(image) ||
              /^https:\/\/[^\s]+$/i.test(image),
            "Pakai URL HTTPS atau /images/products/nama.jpg",
          );
          if (index >= 0)
            check(
              s.products[index].stock === b.originalStock,
              "Stok berubah. Muat ulang halaman sebelum mengedit.",
            );
          check(
            Array.isArray(b.variants) &&
              b.variants.length >= 1 &&
              b.variants.length <= 8,
            "Masukkan pilihan porsi.",
          );
          const variants = b.variants
            .map((v: { size: number; price: number }) => ({
              size: num(v.size, 1, 999),
              price: num(v.price, 1),
            }))
            .sort(
              (a: { size: number }, b: { size: number }) => a.size - b.size,
            );
          check(
            new Set(variants.map((v: { size: number }) => v.size)).size ===
              variants.length,
            "Jumlah isi harus berbeda.",
          );
          const p = {
            id: b.id || randomBytes(6).toString("hex"),
            name: str(b.name, 60),
            category: str(b.category, 30),
            description: str(b.description, 400),
            stock: num(b.stock, 0, 9999),
            variants,
            price: variants[0].price,
            image,
            slot: s.products[index]?.slot ?? -1,
          };
          if (index >= 0) s.products[index] = p;
          else s.products.push(p);
          return p;
        }),
      );
    if (path === "/api/admin/order")
      return json(
        await change((s) => {
          const o = s.orders.find((x) => x.id === b.id);
          check(o && o.status < 3, "Pesanan sudah ditutup.");
          if (b.pay === true) o.paid = true;
          else if (b.status === 4) {
            check(!o.paid, "Pembayaran telah diverifikasi.");
            o.status = 4;
            for (const item of o.items) {
              const p = s.products.find((x) => x.id === baseId(item.id));
              if (p) p.stock += item.qty * pieces(item.id);
            }
          } else {
            check(b.status === o.status + 1 && b.status <= 3);
            check(b.status !== 3 || o.paid, "Verifikasi pembayaran dahulu.");
            o.status = b.status;
          }
          return safe(o);
        }),
      );
    return err("Tidak ditemukan.", 404);
  } catch (e) {
    return err(
      e instanceof Error && e.constructor === Error
        ? e.message
        : "Permintaan gagal. Periksa data.",
    );
  }
}

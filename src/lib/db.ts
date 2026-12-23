import { createClient } from "@supabase/supabase-js";
import { initial, Product, Order } from "./model";
import fs from "node:fs";
import { randomBytes } from "node:crypto";
type PrivateOrder = Order & { owner: string };
type State = { products: Product[]; orders: PrivateOrder[]; revision: number };
const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
const file = ".data/shop.json";
export const cloud = !!(url && key);
const empty = (): State => ({
  products: structuredClone(initial),
  orders: [],
  revision: 0,
});
function client() {
  if (!cloud) throw Error("Konfigurasi Supabase belum lengkap.");
  return createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export async function read(): Promise<State> {
  if (!url && !key) {
    if (process.env.VERCEL) throw Error("Supabase diperlukan di Vercel.");
    return fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : empty();
  }
  const { data, error } = await client()
    .from("dimsum_store")
    .select("revision,products,orders")
    .eq("id", 1)
    .single();
  if (error) throw Error("Periksa koneksi dan schema Supabase.");
  return data.products === null ? empty() : data;
}
// Pembaruan seluruh transaksi hanya jika versi stok belum berubah.
export async function change<T>(update: (s: State) => T): Promise<T> {
  for (let i = 0; i < 5; i++) {
    if (!cloud) {
      const s = await read();
      if (
        fs.existsSync(file) &&
        JSON.parse(fs.readFileSync(file, "utf8")).revision !== s.revision
      )
        continue;
      const result = update(s);
      s.revision++;
      fs.mkdirSync(".data", { recursive: true });
      const tmp = file + randomBytes(6).toString("hex");
      fs.writeFileSync(tmp, JSON.stringify(s), { mode: 0o600 });
      fs.renameSync(tmp, file);
      return result;
    }
    const s = await read(),
      result = update(s);
    const { data, error } = await client()
      .from("dimsum_store")
      .update({ ...s, revision: s.revision + 1 })
      .eq("id", 1)
      .eq("revision", s.revision)
      .select("revision");
    if (error) throw Error("Gagal menyimpan transaksi.");
    if (data.length) return result;
  }
  throw Error("Data berubah, silakan coba lagi.");
}

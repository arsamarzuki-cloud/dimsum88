export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  variants: { size: number; price: number }[];
  stock: number;
  description: string;
  image: string;
  slot: number;
};
export type Line = { id: string; qty: number; note: string };
export type Item = Line & { name: string; price: number };
export const steps = ["Menunggu", "Diproses", "Siap", "Selesai", "Dibatalkan"];
export type Order = {
  id: string;
  created: string;
  items: Item[];
  total: number;
  fee: number;
  status: number;
  paid: boolean;
  name: string;
  phone: string;
  address: string;
  method: string;
  payment: string;
};
export const rp = (n: number) => "Rp" + n.toLocaleString("id-ID");
export const date = (s: string) =>
  new Date(s).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
function menu(
  id: string,
  name: string,
  category: string,
  prices: number[],
  slot: number,
  description: string,
): Product {
  const sizes = category === "Goreng" ? [5, 10, 15] : [4, 6, 8];
  return {
    id,
    name: "Dimsum " + name,
    category,
    description,
    slot,
    image: "/images/products/" + id + ".jpg",
    stock: 100,
    price: prices[0],
    variants: sizes.map((size, i) => ({ size, price: prices[i] })),
  };
}
export const initial = [
  menu(
    "goreng-original",
    "Goreng Original",
    "Goreng",
    [14000, 28000, 41000],
    0,
    "Dimsum goreng klasik dengan bagian luar renyah.",
  ),
  menu(
    "goreng-keju",
    "Goreng Keju",
    "Goreng",
    [18000, 36000, 54000],
    1,
    "Dimsum goreng dengan isian keju yang lembut.",
  ),
  menu(
    "mentai-cheese",
    "Mentai Cheese",
    "Mentai",
    [18000, 26000, 34000],
    2,
    "Dimsum mentai dengan keju panggang di atasnya.",
  ),
  menu(
    "mentai-noriko",
    "Mentai Noriko",
    "Mentai",
    [16000, 23000, 30000],
    3,
    "Dimsum bersaus mentai dengan taburan nori.",
  ),
  menu(
    "mentai-lava",
    "Mentai Lava",
    "Mentai",
    [18000, 26000, 34000],
    4,
    "Dimsum dengan saus mentai pedas.",
  ),
];
export const baseId = (id: string) => id.split(":")[0];
export const pieces = (id: string) => Number(id.split(":")[1]) || 1;
export function variant(products: Product[], id: string) {
  const p = products.find((x) => x.id === baseId(id));
  if (!p) return;
  if (!p.variants?.length) return p.id === id ? p : undefined;
  const v = p.variants.find((v) => id === p.id + ":" + v.size);
  if (v)
    return {
      ...p,
      id,
      stock: Math.floor(p.stock / v.size),
      name: p.name + " · Isi " + v.size,
      price: v.price,
    };
}

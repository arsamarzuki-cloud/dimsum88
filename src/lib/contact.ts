import { Order, rp } from "./model";
export const whatsapp = "https://wa.me/62895424770300";
export const locationChat =
  whatsapp +
  "?text=" +
  encodeURIComponent("Halo Dimsum 88@, boleh minta titik lokasi pengambilan?");
export function orderChat(o: Order) {
  const text = [
    "Halo Dimsum 88@, saya ingin konfirmasi pesanan " + o.id,
    "Nama: " + o.name,
    "WhatsApp: " + o.phone,
    "",
    ...o.items.map(
      (i) =>
        i.qty +
        " × " +
        i.name +
        " — " +
        rp(i.price * i.qty) +
        (i.note ? " (" + i.note + ")" : ""),
    ),
    "",
    o.method === "Kirim"
      ? "Kirim ke: " + o.address
      : "Ambil sendiri di Lubuklinggau",
    "Ongkir: " + rp(o.fee),
    "Total: " + rp(o.total),
    "Pembayaran: " + o.payment,
  ].join("\n");
  return whatsapp + "?text=" + encodeURIComponent(text);
}

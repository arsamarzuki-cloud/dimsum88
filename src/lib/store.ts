"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Line } from "./model";
type Cart = { lines: Line[]; set: (lines: Line[]) => void };
export const useCart = create<Cart>()(
  persist((set) => ({ lines: [], set: (lines) => set({ lines }) }), {
    name: "dimsum-cart-paket",
    skipHydration: true,
  }),
);
export async function api(path: string, body?: unknown) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Terjadi kesalahan.");
  return data;
}

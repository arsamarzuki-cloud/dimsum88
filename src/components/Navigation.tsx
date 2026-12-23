"use client";
import { useEffect, useState } from "react";
import {
  House,
  Search,
  ReceiptText,
  Plus,
  Minus,
  Utensils,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Product } from "@/lib/model";

export function Smooth({ path }: { path: string }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = matchMedia("(pointer:fine)").matches
      ? new Lenis({
          lerp: 0.105,
          wheelMultiplier: 0.95,
          syncTouch: false,
          autoRaf: false,
        })
      : null;
    const tick = (t: number) => lenis?.raf(t * 1000);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
    }
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        if (el.getBoundingClientRect().top >= innerHeight)
          gsap.from(el, {
            opacity: 0,
            y: 14,
            duration: 0.42,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 99%", once: true },
          });
      });
    });
    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, [path]);
  return null;
}
const tabs = [
  { name: "Cari", href: "/cari", Icon: Search },
  { name: "Beranda", href: "/", Icon: House },
  { name: "Pesanan", href: "/pesanan", Icon: ReceiptText },
];
export function Nav({ path }: { path: string }) {
  const [small, setSmall] = useState(false),
    reduce = useReducedMotion();
  useEffect(() => {
    let last = scrollY,
      total = 0;
    function scroll() {
      const pos = Math.max(0, scrollY),
        delta = pos - last;
      last = pos;
      if (delta * total < 0) total = 0;
      total += delta;
      if (pos < 24 || total <= -12) {
        setSmall(false);
        total = 0;
      } else if (total >= 80) {
        setSmall(true);
        total = 0;
      }
    }
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  const transition = {
    duration: reduce ? 0 : 0.38,
    ease: [0.22, 0.8, 0.22, 1] as const,
  };
  return (
    <motion.nav
      aria-label="Navigasi utama"
      className="dock glass"
      initial={false}
      animate={{ width: small ? 52 : 268, height: small ? 52 : 60 }}
      transition={transition}
    >
      {tabs.map(({ name, href, Icon }, i) => {
        const active = path === href;
        return (
          <motion.div
            key={name}
            className="tab"
            initial={false}
            animate={{
              x: small ? 0 : (i - 1) * 84,
              opacity: small && !active ? 0 : 1,
            }}
            transition={transition}
            style={{
              pointerEvents: small && !active ? "none" : "auto",
              zIndex: active ? 2 : 1,
            }}
          >
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              aria-hidden={small && !active}
              tabIndex={small && !active ? -1 : 0}
              aria-label={small && active ? "Buka navigasi" : name}
              onClick={(e) => {
                if (small) {
                  e.preventDefault();
                  setSmall(false);
                }
              }}
            >
              <motion.div
                animate={{ y: small ? 9 : 0 }}
                transition={transition}
              >
                <Icon size={21} strokeWidth={active ? 2.3 : 1.8} />
              </motion.div>
              <motion.span
                animate={{ opacity: small ? 0 : 1 }}
                transition={{ duration: reduce ? 0 : 0.16 }}
              >
                {name}
              </motion.span>
            </Link>
          </motion.div>
        );
      })}
    </motion.nav>
  );
}
export function Mascot({ src = "" }: { src?: string }) {
  return src ? (
    <img className="mascot" alt="" src={src} />
  ) : (
    <svg
      className="mascot"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <path
        d="M6 29C6 19 17 18 18 10Q21 9 24 13Q27 8 30 10C31 18 42 19 42 29C42 43 6 43 6 29Z"
        fill="#fff4db"
      />
      <path d="M21 15L17 21M27 15L31 21M21 30Q24 34 27 30" />
      <path d="M16 27v1M32 27v1" strokeWidth="3.5" />
      <path d="M12 31h3m18 0h3" stroke="#ff946d" />
    </svg>
  );
}
export function Photo({ p }: { p?: Product }) {
  if (!p)
    return (
      <div className="photo blank">
        <Utensils />
      </div>
    );
  return (
    <div className={"photo pos" + p.slot} role="img" aria-label={p.name}>
      {p.image ? (
        <img
          src={p.image}
          alt=""
          onError={(e) => (e.currentTarget.hidden = true)}
        />
      ) : p.slot < 0 ? (
        <Utensils />
      ) : null}
    </div>
  );
}
export function Qty({
  value,
  max,
  set,
}: {
  value: number;
  max: number;
  set: (v: number) => void;
}) {
  return (
    <div className="qty">
      <button
        aria-label="Kurangi"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
      >
        <Minus size={15} />
      </button>
      <strong>{value}</strong>
      <button
        aria-label="Tambah jumlah"
        disabled={value >= Math.min(99, max)}
        onClick={() => set(value + 1)}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

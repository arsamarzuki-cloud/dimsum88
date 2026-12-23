"use client";
import { ArrowLeft, ArrowUp, Trash2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Mascot } from "./Navigation";
type Message = { role: "user" | "model"; text: string };
export default function Dimi({
  close,
  icon,
}: {
  close: () => void;
  icon: string;
}) {
  const [messages, set] = useState<Message[]>([]),
    [input, draft] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const log = useRef<HTMLDivElement>(null),
    abort = useRef<AbortController | null>(null),
    reduce = useReducedMotion();
  useEffect(() => {
    const saved = sessionStorage.getItem("dimi");
    if (saved) set(JSON.parse(saved));
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", esc);
    return () => {
      abort.current?.abort();
      document.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, error, busy]);
  async function send(value: string) {
    if (!value.trim() || busy) return;
    const next: Message[] = [...messages, { role: "user", text: value.trim() }];
    set(next);
    fail("");
    wait(true);
    draft("");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-9) }),
        signal: controller.signal,
      });
      if (!r.ok) throw Error((await r.json()).error);
      const reader = r.body!.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      while (true) {
        const c = await reader.read();
        if (c.done) break;
        text += c.value;
        set([...next, { role: "model", text }]);
      }
      const history: Message[] = [
        ...next.slice(-39),
        { role: "model", text: text.slice(0, 2400) },
      ];
      sessionStorage.setItem("dimi", JSON.stringify(history));
      set(history);
    } catch (e) {
      set(messages);
      draft(value);
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <motion.div
      className="chat"
      initial={
        reduce ? false : { clipPath: "circle(22px at calc(100% - 42px) 34px)" }
      }
      animate={{ clipPath: "circle(150% at calc(100% - 42px) 34px)" }}
      exit={{ clipPath: "circle(0px at calc(100% - 42px) 34px)" }}
      transition={{ duration: reduce ? 0 : 0.42, ease: [0.22, 0.72, 0.25, 1] }}
    >
      <div className="chatInner">
        <div className="row">
          <button aria-label="Kembali" className="circle" onClick={close}>
            <ArrowLeft />
          </button>
          <Mascot src={icon} />
          <div className="grow">
            <strong>Dimi</strong>
            <small>Asisten AI Dimsum 88@</small>
          </div>
          <button
            aria-label="Hapus obrolan"
            disabled={busy}
            onClick={() => {
              sessionStorage.removeItem("dimi");
              set([]);
              fail("");
            }}
          >
            <Trash2 size={19} />
          </button>
        </div>
        <div className="conversation" role="log" ref={log} data-lenis-prevent>
          {!messages.length && (
            <div className="hello">
              <Mascot src={icon} />
              <h1>Hai, aku Dimi!</h1>
              <p>Mau makan apa hari ini?</p>
              {[
                "Apa yang bisa kubeli dengan Rp25.000?",
                "Rekomendasi dimsum yang pedas",
                "Bagaimana cara pesan?",
              ].map((q) => (
                <button className="chip" key={q} onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}
          {messages.map((m, i) => (
            <div className={"bubble " + m.role} key={i}>
              {m.text}
            </div>
          ))}
          {busy && messages.at(-1)?.role === "user" && (
            <small>Dimi sedang mengetik…</small>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
        <form
          className="row box"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            maxLength={500}
            placeholder="Tanya Dimi…"
            aria-label="Pertanyaan"
            value={input}
            onChange={(e) => draft(e.target.value)}
            readOnly={busy}
          />
          <button
            aria-label="Kirim pesan"
            className="circle red"
            disabled={busy || !input.trim()}
          >
            <ArrowUp />
          </button>
        </form>
        <small className="center">
          Diproses oleh Gemini. Hindari mengirim data pribadi.
        </small>
      </div>
    </motion.div>
  );
}

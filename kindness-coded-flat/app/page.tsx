"use client";
import React, { useRef, useState } from "react";

export default function Page() {
  const [input, setInput] = useState("");
  const [audience, setAudience] = useState("work");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const buttons = [
    { key: "school", label: "School", icon: "🎓" },
    { key: "work",   label: "Work",   icon: "💼" },
    { key: "family", label: "Family", icon: "🏡" },
    { key: "friend", label: "Friend", icon: "🤝" },
    { key: "public", label: "Public", icon: "🌐" },
  ];

  async function rewrite() {
    if (!input.trim()) return;
    setOutput("");
    setLoading(true);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch("/api/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, audience }),
        signal: ctrl.signal,
      });
      if (!res.body) throw new Error("No response body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        setOutput(prev => prev + decoder.decode(value, { stream: true }));
      }
    } catch (e: any) {
      setOutput("(Error calling AI) " + (e?.message ?? String(e)));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-neutral-800 bg-neutral-950 p-5 space-y-4">
        <h1 className="text-2xl font-semibold">Kindness, Coded</h1>
        <p className="text-neutral-400">If an algorithm can learn to be kind, so can we.</p>

        <div className="flex flex-wrap gap-2">
          {buttons.map(b => (
            <button
              key={b.key}
              onClick={() => setAudience(b.key)}
              className={
                "px-3 py-1.5 rounded-lg text-sm border " +
                (audience === b.key
                  ? "bg-blue-600 border-blue-500"
                  : "bg-neutral-800 border-neutral-700")
              }
              aria-pressed={audience === b.key}
            >
              <span className="mr-1">{b.icon}</span>{b.label}
            </button>
          ))}
        </div>

        <textarea
          className="w-full h-24 rounded-xl bg-neutral-900 p-3 outline-none focus:ring-2 ring-blue-600 placeholder:text-neutral-500"
          placeholder="Type your message (e.g., 'what the fuck')…"
          value={input}
          onChange={e => setInput(e.target.value)}
        />

        <div className="flex gap-3">
          {!loading ? (
            <button onClick={rewrite} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 font-medium">Rewrite with AI</button>
          ) : (
            <button onClick={() => { abortRef.current?.abort(); setLoading(false); }} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 font-medium">Stop</button>
          )}
          <button className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700" disabled={!output} onClick={() => navigator.clipboard?.writeText(output)}>Copy</button>
          <button className="ml-auto px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700" onClick={() => { setInput(""); setOutput(""); }}>Clear</button>
        </div>

        <div className="rounded-xl bg-neutral-900 p-3 space-y-3">
          <div>
            <div className="text-xs text-neutral-400">Original message</div>
            <p className="mt-1 whitespace-pre-wrap">{input || "—"}</p>
          </div>
          <div>
            <div className="text-xs text-neutral-400">Kinder rewrite</div>
            <p className="mt-1 whitespace-pre-wrap">{output || (loading ? "Rewriting…" : "—")}</p>
          </div>
        </div>
      </div>
    </main>
  );
}

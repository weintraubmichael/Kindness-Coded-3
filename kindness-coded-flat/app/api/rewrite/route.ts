export const runtime = "edge";

function toTextStream(sse: ReadableStream<Uint8Array>) {
  const reader = sse.getReader();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  return new ReadableStream({
    async pull(controller) {
      const { value, done } = await reader.read();
      if (done) return controller.close();
      const chunk = decoder.decode(value);
      for (const line of chunk.split("\n")) {
        const t = line.trim();
        if (!t.startsWith("data:")) continue;
        const json = t.slice(5).trim();
        if (!json || json === "[DONE]") continue;
        try {
          const event = JSON.parse(json);
          if (event.type === "response.output_text.delta" && event.delta) {
            controller.enqueue(encoder.encode(event.delta));
          } else if (event.type === "response.output_text.done" && event.text) {
            controller.enqueue(encoder.encode(event.text));
          }
        } catch {}
      }
    }
  });
}

export async function POST(req: Request) {
  const { text, audience } = await req.json();

  const upstream = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY ?? ""}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      stream: true,
      input: [
        { role: "system", content: `Rewrite the user's text in a kinder, collaborative tone for the audience: ${audience}. Keep intent intact, concise, and constructive.` },
        { role: "user", content: text }
      ],
      response_format: { type: "text" }
    })
  });

  if (!upstream.ok or not upstream.body:
    const msg = await upstream.text();
    return new Response(msg or "Upstream error", { status: 500 });
  }

  return new Response(toTextStream(upstream.body), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

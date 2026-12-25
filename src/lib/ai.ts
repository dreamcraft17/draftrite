// Server-only OpenAI helper (plain fetch, no SDK). Model comes from OPENAI_MODEL.
const DEFAULT_MODEL = "gpt-5.4-mini";

type ChatContent =
  | string
  | Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    >;

async function completeJson<T>(system: string, user: ChatContent): Promise<T> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is not set");
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content) as T;
}

export async function chatJson<T>(system: string, user: string): Promise<T> {
  return completeJson<T>(system, user);
}

export async function chatVisionJson<T>(
  system: string,
  user: string,
  image: { mime: string; base64: string },
): Promise<T> {
  return completeJson<T>(system, [
    { type: "text", text: user },
    { type: "image_url", image_url: { url: `data:${image.mime};base64,${image.base64}` } },
  ]);
}

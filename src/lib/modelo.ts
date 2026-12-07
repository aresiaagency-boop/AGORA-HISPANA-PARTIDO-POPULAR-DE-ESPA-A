// Model Gateway mínimo: el único punto por el que la app llama a un modelo de lenguaje.
// Sin clave no hay modelo y el panel lo dice; nunca se simula una respuesta.
export interface Respuesta { texto: string; modelo: string; ms: number }

const proveedor = () => (process.env.ANTHROPIC_API_KEY ? 'anthropic' : process.env.OPENAI_API_KEY ? 'openai' : null);
export const modeloListo = () => proveedor() !== null;
export const modeloNombre = () => (proveedor() === 'anthropic' ? process.env.MODELO_ALTO ?? 'claude-opus-5-5' : proveedor() === 'openai' ? process.env.MODELO_ALTO ?? 'gpt-4.1' : null);

export async function pedir(sistema: string, usuario: string, maxTokens = 900): Promise<Respuesta | null> {
  const modelo = modeloNombre();
  if (!modelo) return null;
  const t0 = Date.now();
  try {
    if (proveedor() === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal: AbortSignal.timeout(30_000),
        headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY ?? '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: modelo, max_tokens: maxTokens, system: sistema, messages: [{ role: 'user', content: usuario }] }),
      });
      if (!r.ok) return null;
      const j = (await r.json()) as { content?: { type: string; text?: string }[] };
      return { texto: (j.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join(''), modelo, ms: Date.now() - t0 };
    }
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(30_000),
      headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ''}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: modelo, max_completion_tokens: maxTokens, messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    return { texto: j.choices?.[0]?.message?.content ?? '', modelo, ms: Date.now() - t0 };
  } catch { return null; }
}

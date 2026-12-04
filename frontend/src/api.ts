export type User = { id: number; name: string; email: string; role: "employee" | "manager" | "hr"; employee_code?: string };
const tok = () => localStorage.getItem("token") || "";
export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData | URLSearchParams } = {}): Promise<T> {
  const h: Record<string, string> = { Authorization: `Bearer ${tok()}` };
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form; else if (opts.body !== undefined) { h["Content-Type"] = "application/json"; body = JSON.stringify(opts.body); }
  const r = await fetch("/api" + path, { method: opts.method || (body ? "POST" : "GET"), headers: h, body });
  if (r.status === 401 && tok()) { localStorage.clear(); location.reload(); }
  const ct = r.headers.get("content-type") || "";
  const data = ct.includes("json") ? await r.json() : await r.blob();
  if (!r.ok) throw new Error(typeof (data as any).detail === "string" ? (data as any).detail : "Please check the form and try again");
  return data as T;
}
export const download = async (path: string, name: string) => { const b = await api<Blob>(path); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); };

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

export type JobListing = {
  id: number; title: string; department: string; description: string;
  skills: string[]; experience: string; employment_type: string; location: string;
};

export type DepartmentItem = {
  id: number; code: string; name: string; description: string;
};

export async function fetchJobs(): Promise<JobListing[]> {
  const r = await fetch("/api/jobs");
  if (!r.ok) throw new Error("Failed to load jobs");
  return r.json();
}

export async function fetchDepartments(): Promise<DepartmentItem[]> {
  const r = await fetch("/api/departments");
  if (!r.ok) throw new Error("Failed to load departments");
  return r.json();
}

export async function submitContact(payload: {
  name: string; email: string; subject: string; message: string;
}): Promise<void> {
  const r = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const data = await r.json().catch(() => ({}));
    throw new Error((data as any).detail ?? "Submission failed");
  }
}

export const identifyEmployee = (employeeId: string) =>
  api<any>('/shadow/identify', { method: 'POST', body: { employee_id: employeeId } });
export const aiAssignProject = () =>
  api<any>('/shadow/ai-assign-project', { method: 'POST' });
export const getMyTimeline = () => api<any>('/shadow/my-timeline');
export const submitSelfAssessment = (skills: any[]) =>
  api<any>('/twin/self-assessment', { method: 'POST', body: { skills } });
export const getSelfAssessment = () => api<any>('/twin/self-assessment');
export const runTwinAnalysis = () => api<any>('/twin/analyze', { method: 'POST' });
export const getTwinAnalysis = () => api<any>('/twin/analysis');

export const getCopilotConversations = () => api<any[]>('/copilot/conversations');
export const createConversation = (title?: string) =>
  api<any>('/copilot/conversations', { method: 'POST', body: { title: title || 'New Conversation' } });
export const getConversation = (id: number) => api<any>(`/copilot/conversations/${id}`);
export const renameConversation = (id: number, title: string) =>
  api<any>(`/copilot/conversations/${id}`, { method: 'PATCH', body: { title } });
export const deleteConversation = (id: number) =>
  api<any>(`/copilot/conversations/${id}`, { method: 'DELETE' });
export const sendCopilotMessage = (conversationId: number, content: string) =>
  api<any>(`/copilot/conversations/${conversationId}/messages`, { method: 'POST', body: { content } });

export const getMyDependencies = () => api<any[]>('/dependencies/my')
export const createDependency = (data: any) => api<any>('/dependencies', { method: 'POST', body: data })
export const getDependency = (id: number) => api<any>(`/dependencies/${id}`)
export const getDependencyChain = (id: number) => api<any>(`/dependencies/${id}/chain`)
export const requestOwner = (id: number, data: any) => api<any>(`/dependencies/${id}/request-owner`, { method: 'POST', body: data })
export const sendReminder = (id: number) => api<any>(`/dependencies/${id}/send-reminder`, { method: 'POST', body: {} })
export const resolveDependency = (id: number, note: string) => api<any>(`/dependencies/${id}/resolve`, { method: 'POST', body: { resolution_note: note } })
export const escalateDependency = (id: number, reason: string) => api<any>(`/dependencies/${id}/escalate`, { method: 'POST', body: { reason } })
export const aiAnalyzeDependencies = (task: string, context: string) => api<any>('/dependencies/ai-analyze', { method: 'POST', body: { task_description: task, context } })
export const getDependencyAnalytics = () => api<any>('/dependencies/analytics')
export const getTeamDependencies = () => api<any[]>('/dependencies/team')
export const assignDepOwner = (id: number, data: any) => api<any>(`/dependencies/${id}/assign-owner`, { method: 'POST', body: data })
export const getAllDependenciesAdmin = (params?: { status?: string; priority?: string; skip?: number; limit?: number }) => {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  if (params?.priority) qs.set('priority', params.priority)
  if (params?.skip != null) qs.set('skip', String(params.skip))
  if (params?.limit != null) qs.set('limit', String(params.limit))
  return api<any[]>(`/dependencies/admin/all?${qs.toString()}`)
}

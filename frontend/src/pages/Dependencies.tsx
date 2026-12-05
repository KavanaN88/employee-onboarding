import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  getMyDependencies,
  createDependency,
  getDependencyChain,
  requestOwner,
  sendReminder,
  resolveDependency,
  escalateDependency,
  aiAnalyzeDependencies,
  getDependencyAnalytics,
  getAllDependenciesAdmin,
  assignDepOwner,
} from '../api'

interface Props {
  userRole: string
}

// ─── Status / Priority badge styling ────────────────────────────────────────

function statusStyle(status: string): { background: string; color: string } {
  switch (status) {
    case 'pending':      return { background: 'rgba(245,158,11,0.15)',  color: '#F59E0B' }
    case 'in_progress':  return { background: 'rgba(65,105,245,0.15)',  color: '#4169F5' }
    case 'resolved':     return { background: 'rgba(34,197,94,0.15)',   color: '#22C55E' }
    case 'overdue':      return { background: 'rgba(244,63,94,0.15)',   color: '#F43F5E' }
    case 'escalated':    return { background: 'rgba(113,85,232,0.15)',  color: '#7155E8' }
    default:             return { background: 'rgba(168,181,202,0.15)', color: '#A8B5CA' }
  }
}

function priorityStyle(priority: string): { background: string; color: string } {
  switch (priority) {
    case 'critical': return { background: 'rgba(244,63,94,0.15)',   color: '#F43F5E' }
    case 'high':     return { background: 'rgba(245,158,11,0.15)',  color: '#F59E0B' }
    case 'medium':   return { background: 'rgba(65,105,245,0.15)',  color: '#4169F5' }
    case 'low':      return { background: 'rgba(34,197,94,0.15)',   color: '#22C55E' }
    default:         return { background: 'rgba(168,181,202,0.15)', color: '#A8B5CA' }
  }
}

function reqStatusStyle(rs: string): { background: string; color: string } {
  switch (rs) {
    case 'sent':         return { background: 'rgba(65,105,245,0.15)',  color: '#4169F5' }
    case 'acknowledged': return { background: 'rgba(39,199,217,0.15)',  color: '#27C7D9' }
    case 'completed':    return { background: 'rgba(34,197,94,0.15)',   color: '#22C55E' }
    default:             return { background: 'rgba(168,181,202,0.15)', color: '#A8B5CA' }
  }
}

// ─── Type icon ───────────────────────────────────────────────────────────────

function typeIcon(t: string): string {
  switch (t) {
    case 'access':        return '🔑'
    case 'knowledge':     return '📚'
    case 'approval':      return '✅'
    case 'resource':      return '📦'
    case 'technical':     return '⚙️'
    case 'documentation': return '📄'
    default:              return '🔗'
  }
}

// ─── Small badge ─────────────────────────────────────────────────────────────

function Badge({ label, style }: { label: string; style: { background: string; color: string } }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 10px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        ...style,
      }}
    >
      {label}
    </span>
  )
}

// ─── Card wrapper ─────────────────────────────────────────────────────────────

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: '#142440',
        border: '1px solid #263B5B',
        borderRadius: 12,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <Card style={{ flex: 1, minWidth: 120 }}>
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 12, color: '#A8B5CA', marginTop: 4 }}>{label}</div>
    </Card>
  )
}

// ─── Btn ─────────────────────────────────────────────────────────────────────

function Btn({
  onClick,
  children,
  color = '#4169F5',
  small = false,
  outline = false,
}: {
  onClick: () => void
  children: React.ReactNode
  color?: string
  small?: boolean
  outline?: boolean
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: small ? '4px 10px' : '7px 14px',
        borderRadius: 8,
        border: outline ? `1px solid ${color}` : 'none',
        background: outline ? 'transparent' : color,
        color: outline ? color : '#fff',
        fontSize: small ? 11 : 13,
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'opacity 150ms',
      }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = '0.8')}
      onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = '1')}
    >
      {children}
    </button>
  )
}

// ─── New dependency form modal ────────────────────────────────────────────────

function NewDepForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    task_context: '',
    dependency_type: 'access',
    priority: 'medium',
    due_date: '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async () => {
    if (!form.title.trim()) { setErr('Title is required'); return }
    setSaving(true)
    setErr('')
    try {
      await createDependency(form)
      onCreated()
      onClose()
    } catch (e: any) {
      setErr(e.message || 'Failed to create')
    } finally {
      setSaving(false)
    }
  }

  const labelStyle: React.CSSProperties = { fontSize: 12, color: '#A8B5CA', marginBottom: 4, display: 'block' }
  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid #263B5B',
    borderRadius: 8,
    padding: '8px 12px',
    color: '#F8FAFC',
    fontSize: 13,
    outline: 'none',
    boxSizing: 'border-box',
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
      }}
    >
      <Card style={{ width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ color: '#F8FAFC', margin: 0, fontSize: 16, fontWeight: 700 }}>Report New Blocker</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#A8B5CA', cursor: 'pointer', fontSize: 20 }}>×</button>
        </div>
        {err && <div style={{ color: '#F43F5E', fontSize: 12, marginBottom: 12 }}>{err}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={labelStyle}>Title *</label>
            <input style={inputStyle} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="What is blocking you?" />
          </div>
          <div>
            <label style={labelStyle}>Description</label>
            <textarea style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Describe the blocker..." />
          </div>
          <div>
            <label style={labelStyle}>Task Context (what task is blocked?)</label>
            <input style={inputStyle} value={form.task_context} onChange={(e) => set('task_context', e.target.value)} placeholder="e.g. Deploy Employee Management API" />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Type</label>
              <select style={{ ...inputStyle }} value={form.dependency_type} onChange={(e) => set('dependency_type', e.target.value)}>
                {['access', 'knowledge', 'approval', 'resource', 'technical', 'documentation'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Priority</label>
              <select style={{ ...inputStyle }} value={form.priority} onChange={(e) => set('priority', e.target.value)}>
                {['low', 'medium', 'high', 'critical'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Due Date (optional)</label>
            <input type="date" style={inputStyle} value={form.due_date} onChange={(e) => set('due_date', e.target.value)} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 20, justifyContent: 'flex-end' }}>
          <Btn onClick={onClose} outline color="#A8B5CA">Cancel</Btn>
          <Btn onClick={submit} color="#4169F5">{saving ? 'Creating…' : 'Create Blocker'}</Btn>
        </div>
      </Card>
    </div>
  )
}

// ─── Assign owner modal ───────────────────────────────────────────────────────

function AssignOwnerModal({ depId, onClose, onDone }: { depId: number; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({ owner_name: '', owner_designation: '', owner_department: '' })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async () => {
    setSaving(true)
    try { await assignDepOwner(depId, form); onDone(); onClose() }
    catch { /* ignore */ }
    finally { setSaving(false) }
  }
  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid #263B5B',
    borderRadius: 8, padding: '8px 12px', color: '#F8FAFC', fontSize: 13, outline: 'none', boxSizing: 'border-box',
  }
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <Card style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ color: '#F8FAFC', margin: 0, fontSize: 15, fontWeight: 700 }}>Assign Owner</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#A8B5CA', cursor: 'pointer', fontSize: 20 }}>×</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input style={inputStyle} placeholder="Owner name" value={form.owner_name} onChange={(e) => set('owner_name', e.target.value)} />
          <input style={inputStyle} placeholder="Designation" value={form.owner_designation} onChange={(e) => set('owner_designation', e.target.value)} />
          <input style={inputStyle} placeholder="Department" value={form.owner_department} onChange={(e) => set('owner_department', e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
          <Btn onClick={onClose} outline color="#A8B5CA">Cancel</Btn>
          <Btn onClick={submit} color="#7155E8">{saving ? 'Saving…' : 'Assign'}</Btn>
        </div>
      </Card>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Dependencies({ userRole }: Props) {
  const tabs = ['My Dependencies', 'AI Analysis', 'Dependency Chain', ...(userRole === 'hr' ? ['Admin'] : [])]
  const [activeTab, setActiveTab] = useState(0)
  const [deps, setDeps] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [showNewForm, setShowNewForm] = useState(false)
  const [selectedChainId, setSelectedChainId] = useState<number | null>(null)

  // AI tab
  const [aiTask, setAiTask] = useState('')
  const [aiContext, setAiContext] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResults, setAiResults] = useState<any[] | null>(null)

  // Chain tab
  const [chainData, setChainData] = useState<{ nodes: any[]; edges: any[] } | null>(null)
  const [chainLoading, setChainLoading] = useState(false)

  // Admin tab
  const [analytics, setAnalytics] = useState<any | null>(null)
  const [adminDeps, setAdminDeps] = useState<any[]>([])
  const [adminFilter, setAdminFilter] = useState({ status: '', priority: '' })
  const [assignModal, setAssignModal] = useState<number | null>(null)

  const fetchDeps = async () => {
    setLoading(true)
    setLoadErr('')
    try {
      const data = await getMyDependencies()
      setDeps(data)
    } catch (e: any) {
      setLoadErr(e.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDeps() }, [])

  // When chain tab is selected and a dep was pre-selected
  useEffect(() => {
    if (activeTab === 2 && selectedChainId) {
      loadChain(selectedChainId)
    }
  }, [activeTab, selectedChainId])

  // When admin tab selected
  useEffect(() => {
    if (activeTab === tabs.indexOf('Admin') && tabs.includes('Admin')) {
      loadAdminData()
    }
  }, [activeTab])

  const loadChain = async (id: number) => {
    setChainLoading(true)
    try {
      const data = await getDependencyChain(id)
      setChainData(data)
    } catch { /* ignore */ }
    finally { setChainLoading(false) }
  }

  const loadAdminData = async () => {
    try {
      const [a, d] = await Promise.all([
        getDependencyAnalytics(),
        getAllDependenciesAdmin(adminFilter.status || adminFilter.priority ? adminFilter : undefined),
      ])
      setAnalytics(a)
      setAdminDeps(d)
    } catch { /* ignore */ }
  }

  const reloadAdmin = async () => {
    try {
      const d = await getAllDependenciesAdmin({
        status: adminFilter.status || undefined,
        priority: adminFilter.priority || undefined,
      })
      setAdminDeps(d)
    } catch { /* ignore */ }
  }

  // ─── Stats ──────────────────────────────────────────────────────────────────

  const total = deps.length
  const pending = deps.filter((d) => d.status === 'pending').length
  const inProgress = deps.filter((d) => d.status === 'in_progress').length
  const resolved = deps.filter((d) => d.status === 'resolved').length

  // ─── Actions ────────────────────────────────────────────────────────────────

  const handleRequestOwner = async (dep: any) => {
    const ownerName = prompt('Owner name?')
    if (!ownerName) return
    const designation = prompt('Designation?') || ''
    const department = prompt('Department?') || ''
    try {
      await requestOwner(dep.id, { owner_name: ownerName, owner_designation: designation, owner_department: department })
      fetchDeps()
    } catch (e: any) { alert(e.message) }
  }

  const handleSendReminder = async (dep: any) => {
    try {
      await sendReminder(dep.id)
      fetchDeps()
    } catch (e: any) { alert(e.message) }
  }

  const handleResolve = async (dep: any) => {
    const note = prompt('Resolution note?')
    if (note === null) return
    try {
      await resolveDependency(dep.id, note)
      fetchDeps()
    } catch (e: any) { alert(e.message) }
  }

  const handleEscalate = async (dep: any) => {
    const reason = prompt('Reason for escalation?')
    if (!reason) return
    try {
      await escalateDependency(dep.id, reason)
      fetchDeps()
    } catch (e: any) { alert(e.message) }
  }

  const handleAIAnalyze = async () => {
    if (!aiTask.trim()) return
    setAiLoading(true)
    setAiResults(null)
    try {
      const res = await aiAnalyzeDependencies(aiTask, aiContext)
      setAiResults(res.dependencies || [])
    } catch { setAiResults([]) }
    finally { setAiLoading(false) }
  }

  const handleAddAIDep = async (aiDep: any) => {
    try {
      await createDependency({
        title: aiDep.title,
        description: aiDep.description,
        dependency_type: aiDep.type,
        priority: aiDep.priority || 'medium',
        task_context: aiTask,
      })
      fetchDeps()
    } catch (e: any) { alert(e.message) }
  }

  // ─── Circular dependency detection ──────────────────────────────────────────

  const hasCircular = (nodes: any[], edges: any[]) => {
    const idSet = nodes.map((n: any) => n.id)
    return idSet.length !== new Set(idSet).size
  }

  // ─── Render chain nodes ───────────────────────────────────────────────────

  const renderChainNode = (node: any) => {
    const st = statusStyle(node.status)
    const borderColor =
      node.status === 'pending' ? '#F59E0B'
      : node.status === 'in_progress' ? '#4169F5'
      : node.status === 'resolved' ? '#22C55E'
      : node.status === 'overdue' ? '#F43F5E'
      : '#263B5B'
    return (
      <div
        key={node.id}
        style={{
          background: '#142440',
          border: `2px solid ${borderColor}`,
          borderRadius: 10,
          padding: '12px 20px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          minWidth: 220,
          maxWidth: 400,
        }}
      >
        <span style={{ fontSize: 18 }}>{typeIcon(node.type)}</span>
        <div>
          <div style={{ color: '#F8FAFC', fontWeight: 600, fontSize: 14 }}>{node.title}</div>
          <Badge label={node.status} style={st} />
        </div>
      </div>
    )
  }

  // ─── Tab content ──────────────────────────────────────────────────────────

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid #263B5B',
    borderRadius: 8, padding: '10px 14px', color: '#F8FAFC', fontSize: 13, outline: 'none', boxSizing: 'border-box',
  }

  const renderTab0 = () => (
    <div>
      {/* Stats row */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <StatCard label="Total" value={total} color="#4169F5" />
        <StatCard label="Pending" value={pending} color="#F59E0B" />
        <StatCard label="In Progress" value={inProgress} color="#27C7D9" />
        <StatCard label="Resolved" value={resolved} color="#22C55E" />
      </div>

      {/* New blocker button */}
      <div style={{ marginBottom: 20 }}>
        <Btn onClick={() => setShowNewForm(true)} color="#4169F5">+ Report New Blocker</Btn>
      </div>

      {/* Loading / error / empty */}
      {loading && (
        <div style={{ color: '#A8B5CA', padding: 40, textAlign: 'center' }}>Loading dependencies…</div>
      )}
      {!loading && loadErr && (
        <div style={{ color: '#F43F5E', padding: 20 }}>{loadErr}</div>
      )}
      {!loading && !loadErr && deps.length === 0 && (
        <Card>
          <div style={{ textAlign: 'center', color: '#A8B5CA', padding: 32 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
            <div style={{ fontWeight: 600, color: '#F8FAFC', marginBottom: 4 }}>No dependencies yet</div>
            <div style={{ fontSize: 13 }}>Use "Report New Blocker" or the AI Analysis tab to identify blockers.</div>
          </div>
        </Card>
      )}

      {/* Dependency cards */}
      {!loading && deps.map((dep) => {
        const owner = dep.owners && dep.owners[0]
        const initials = owner
          ? owner.owner_name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()
          : '?'
        return (
          <Card key={dep.id} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 16 }}>{typeIcon(dep.dependency_type)}</span>
                  <span style={{ color: '#F8FAFC', fontWeight: 700, fontSize: 15 }}>{dep.title}</span>
                  <Badge label={dep.status} style={statusStyle(dep.status)} />
                  <Badge label={dep.priority} style={priorityStyle(dep.priority)} />
                </div>
                {dep.task_context && (
                  <div style={{ color: '#A8B5CA', fontSize: 12, marginBottom: 8 }}>
                    🔗 {dep.task_context}
                  </div>
                )}
                {dep.description && (
                  <div style={{ color: '#A8B5CA', fontSize: 13, marginBottom: 10 }}>{dep.description}</div>
                )}
                {dep.ai_next_action && (
                  <div style={{ background: 'rgba(65,105,245,0.08)', border: '1px solid rgba(65,105,245,0.2)', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#4169F5', marginBottom: 10 }}>
                    💡 {dep.ai_next_action}
                  </div>
                )}

                {/* Owner */}
                {owner && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, marginBottom: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(113,85,232,0.2)', color: '#7155E8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                      {initials}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: '#F8FAFC', fontSize: 13, fontWeight: 600 }}>{owner.owner_name}</div>
                      <div style={{ color: '#A8B5CA', fontSize: 11 }}>{owner.owner_designation} · {owner.owner_department}</div>
                    </div>
                    <Badge label={owner.request_status} style={reqStatusStyle(owner.request_status)} />
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
              <Btn small onClick={() => handleRequestOwner(dep)} color="#7155E8">Send Request</Btn>
              {owner && <Btn small onClick={() => handleSendReminder(dep)} color="#27C7D9" outline>Send Reminder</Btn>}
              {dep.status !== 'resolved' && <Btn small onClick={() => handleResolve(dep)} color="#22C55E">Mark Resolved</Btn>}
              {dep.status !== 'escalated' && dep.status !== 'resolved' && (
                <Btn small onClick={() => handleEscalate(dep)} color="#F43F5E" outline>Escalate</Btn>
              )}
              <Btn small onClick={() => { setSelectedChainId(dep.id); setActiveTab(2) }} color="#4169F5" outline>View Chain</Btn>
            </div>
          </Card>
        )
      })}
    </div>
  )

  const renderTab1 = () => (
    <div>
      <Card style={{ marginBottom: 20 }}>
        <h3 style={{ color: '#F8FAFC', margin: '0 0 16px', fontSize: 16, fontWeight: 700 }}>AI Dependency Analyzer</h3>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 12, color: '#A8B5CA', display: 'block', marginBottom: 6 }}>
            Describe your blocked task *
          </label>
          <textarea
            style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
            placeholder="e.g. Deploy Employee Management API to development environment..."
            value={aiTask}
            onChange={(e) => setAiTask(e.target.value)}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: '#A8B5CA', display: 'block', marginBottom: 6 }}>
            Additional context (optional)
          </label>
          <textarea
            style={{ ...inputStyle, minHeight: 60, resize: 'vertical' }}
            placeholder="Your role, project details, what you've already tried..."
            value={aiContext}
            onChange={(e) => setAiContext(e.target.value)}
          />
        </div>
        <Btn onClick={handleAIAnalyze} color="#7155E8">
          {aiLoading ? '⏳ Analyzing…' : '🤖 Analyze Dependencies'}
        </Btn>
      </Card>

      {aiLoading && (
        <div style={{ color: '#A8B5CA', padding: 32, textAlign: 'center' }}>
          AI is analyzing your task dependencies…
        </div>
      )}

      {!aiLoading && aiResults === null && (
        <Card>
          <div style={{ textAlign: 'center', color: '#A8B5CA', padding: 24 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🧠</div>
            <div style={{ fontSize: 13 }}>Describe a task above to identify what's blocking you.</div>
          </div>
        </Card>
      )}

      {!aiLoading && aiResults !== null && aiResults.length === 0 && (
        <Card><div style={{ color: '#A8B5CA', padding: 16 }}>No dependencies identified.</div></Card>
      )}

      {!aiLoading && aiResults && aiResults.map((dep, i) => (
        <Card key={i} style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 20 }}>{typeIcon(dep.type)}</span>
                <span style={{ color: '#F8FAFC', fontWeight: 700, fontSize: 15 }}>{dep.title}</span>
                <Badge label={dep.priority || 'medium'} style={priorityStyle(dep.priority || 'medium')} />
              </div>
              <div style={{ color: '#A8B5CA', fontSize: 13, marginBottom: 8 }}>{dep.description}</div>
              <div style={{ display: 'flex', gap: 16, marginBottom: 8, flexWrap: 'wrap' }}>
                <div style={{ fontSize: 12, color: '#A8B5CA' }}>
                  <span style={{ color: '#F8FAFC', fontWeight: 600 }}>Dept:</span> {dep.responsible_department}
                </div>
                <div style={{ fontSize: 12, color: '#A8B5CA' }}>
                  <span style={{ color: '#F8FAFC', fontWeight: 600 }}>Role:</span> {dep.responsible_role}
                </div>
              </div>
              {dep.next_action && (
                <div style={{ background: 'rgba(65,105,245,0.08)', border: '1px solid rgba(65,105,245,0.2)', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#4169F5' }}>
                  💡 {dep.next_action}
                </div>
              )}
            </div>
            <Btn small onClick={() => handleAddAIDep(dep)} color="#22C55E">+ Add to My Dependencies</Btn>
          </div>
        </Card>
      ))}
    </div>
  )

  const renderTab2 = () => {
    const selectedDep = deps.find((d) => d.id === selectedChainId)
    const circular = chainData && hasCircular(chainData.nodes, chainData.edges)

    return (
      <div>
        {/* Selector */}
        <Card style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: '#A8B5CA', display: 'block', marginBottom: 8 }}>Select a dependency to visualize</label>
          <select
            style={{ ...inputStyle, maxWidth: 400 }}
            value={selectedChainId ?? ''}
            onChange={(e) => {
              const id = Number(e.target.value)
              setSelectedChainId(id || null)
              if (id) loadChain(id)
              else setChainData(null)
            }}
          >
            <option value="">— choose —</option>
            {deps.map((d) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </select>
        </Card>

        {/* Chain visualization */}
        {chainLoading && <div style={{ color: '#A8B5CA', padding: 32, textAlign: 'center' }}>Loading chain…</div>}

        {!chainLoading && chainData && (
          <Card>
            {circular && (
              <div style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#F43F5E', fontSize: 13 }}>
                ⚠️ Circular dependency detected
              </div>
            )}

            {chainData.nodes.length === 0 ? (
              <div style={{ color: '#A8B5CA', textAlign: 'center', padding: 24 }}>No chain data.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                {chainData.nodes.map((node: any, i: number) => (
                  <div key={node.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    {renderChainNode(node)}
                    {i < chainData.nodes.length - 1 && (
                      <div style={{ color: '#A8B5CA', fontSize: 20, margin: '4px 0' }}>↓</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Resolution history */}
            {selectedDep && selectedDep.updates && selectedDep.updates.length > 0 && (
              <div style={{ marginTop: 24, borderTop: '1px solid #263B5B', paddingTop: 16 }}>
                <div style={{ color: '#F8FAFC', fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Resolution History</div>
                {selectedDep.updates.map((u: any) => (
                  <div key={u.id} style={{ padding: '8px 0', borderBottom: '1px solid rgba(38,59,91,0.5)', fontSize: 12 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 2 }}>
                      <Badge label={u.update_type} style={statusStyle(u.new_status || '')} />
                      {u.old_status && u.new_status && (
                        <span style={{ color: '#A8B5CA' }}>{u.old_status} → {u.new_status}</span>
                      )}
                      <span style={{ color: '#A8B5CA', marginLeft: 'auto' }}>
                        {new Date(u.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {u.note && <div style={{ color: '#A8B5CA', paddingLeft: 4 }}>{u.note}</div>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {!chainLoading && !chainData && (
          <Card>
            <div style={{ textAlign: 'center', color: '#A8B5CA', padding: 32 }}>
              Select a dependency above to view its chain.
            </div>
          </Card>
        )}
      </div>
    )
  }

  const renderAdminTab = () => (
    <div>
      {/* Analytics */}
      {analytics && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          <StatCard label="Active Dependencies" value={analytics.active_dependencies} color="#4169F5" />
          <StatCard label="Overdue" value={analytics.overdue_count} color="#F43F5E" />
          <StatCard label="Resolved This Week" value={analytics.resolved_this_week} color="#22C55E" />
          <StatCard label="Avg Resolution (hrs)" value={analytics.avg_resolution_hours} color="#27C7D9" />
        </div>
      )}

      {/* Filters */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid #263B5B', borderRadius: 8, padding: '6px 12px', color: '#F8FAFC', fontSize: 13, outline: 'none' }}
            value={adminFilter.status}
            onChange={(e) => setAdminFilter((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">All statuses</option>
            {['pending', 'in_progress', 'resolved', 'overdue', 'escalated'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid #263B5B', borderRadius: 8, padding: '6px 12px', color: '#F8FAFC', fontSize: 13, outline: 'none' }}
            value={adminFilter.priority}
            onChange={(e) => setAdminFilter((f) => ({ ...f, priority: e.target.value }))}
          >
            <option value="">All priorities</option>
            {['low', 'medium', 'high', 'critical'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <Btn onClick={reloadAdmin} color="#4169F5" small>Apply Filter</Btn>
        </div>
      </Card>

      {/* Table */}
      <Card style={{ overflowX: 'auto', padding: 0 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid #263B5B' }}>
              {['Title', 'Status', 'Priority', 'Employee ID', 'Type', 'Actions'].map((h) => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', color: '#A8B5CA', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {adminDeps.map((dep) => (
              <tr key={dep.id} style={{ borderBottom: '1px solid rgba(38,59,91,0.5)' }}>
                <td style={{ padding: '10px 16px', color: '#F8FAFC', fontWeight: 500 }}>{dep.title}</td>
                <td style={{ padding: '10px 16px' }}><Badge label={dep.status} style={statusStyle(dep.status)} /></td>
                <td style={{ padding: '10px 16px' }}><Badge label={dep.priority} style={priorityStyle(dep.priority)} /></td>
                <td style={{ padding: '10px 16px', color: '#A8B5CA' }}>{dep.employee_id}</td>
                <td style={{ padding: '10px 16px', color: '#A8B5CA' }}>{dep.dependency_type || '—'}</td>
                <td style={{ padding: '10px 16px' }}>
                  <Btn small onClick={() => setAssignModal(dep.id)} color="#7155E8">Assign Owner</Btn>
                </td>
              </tr>
            ))}
            {adminDeps.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#A8B5CA' }}>No dependencies found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ background: '#0B1530', minHeight: '100vh', padding: 24 }}
    >
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ color: '#F8FAFC', fontSize: 24, fontWeight: 700, margin: 0 }}>Dependency Intelligence</h1>
        <p style={{ color: '#A8B5CA', fontSize: 13, margin: '6px 0 0' }}>
          Identify, track, and resolve blockers preventing task completion.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid #263B5B', paddingBottom: 0 }}>
        {tabs.map((tab, i) => (
          <button
            key={tab}
            onClick={() => setActiveTab(i)}
            style={{
              padding: '8px 18px',
              border: 'none',
              borderBottom: activeTab === i ? '2px solid #4169F5' : '2px solid transparent',
              background: 'transparent',
              color: activeTab === i ? '#4169F5' : '#A8B5CA',
              fontSize: 13,
              fontWeight: activeTab === i ? 700 : 400,
              cursor: 'pointer',
              transition: 'color 150ms',
              marginBottom: -1,
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 0 && renderTab0()}
      {activeTab === 1 && renderTab1()}
      {activeTab === 2 && renderTab2()}
      {activeTab === tabs.indexOf('Admin') && tabs.includes('Admin') && renderAdminTab()}

      {/* Modals */}
      {showNewForm && (
        <NewDepForm onClose={() => setShowNewForm(false)} onCreated={fetchDeps} />
      )}
      {assignModal !== null && (
        <AssignOwnerModal
          depId={assignModal}
          onClose={() => setAssignModal(null)}
          onDone={() => { loadAdminData(); setAssignModal(null) }}
        />
      )}
    </motion.div>
  )
}

import React, { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { api } from '../../api';

interface Task {
  id: number;
  title: string;
  description: string | null;
  task_type: string;
  difficulty: string;
  starter_code: string | null;
  max_score: number;
  hints: string[] | null;
  time_limit_minutes: number | null;
  order_index: number;
  test_cases?: Array<{ id: number; description: string; input_data: string; expected_output: string; points: number }>;
}

interface SimInfo {
  id: number;
  title: string;
  job_role: string | null;
  difficulty: string;
  technologies: string[] | null;
}

interface Assignment {
  id: number;
  status: string;
}

interface WorkspaceData {
  assignment: Assignment;
  simulation: SimInfo;
  tasks: Task[];
  progress: { tasks_completed: number; tasks_total: number; total_score: number; max_possible_score: number } | null;
}

interface EvalResult {
  final_score: number;
  max_score: number;
  test_cases_passed: number;
  test_cases_total: number;
  ai_feedback: string | null;
  strengths: string[] | null;
  improvements: string[] | null;
}

interface TestRunResult {
  test_results: Array<{ description: string; passed: boolean; actual_output: string; expected_output: string }>;
  stdout: string;
  stderr: string;
}

interface AIChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface SimulationWorkspaceProps {
  assignmentId: number;
  user: { id: number; name: string; role: string };
}

export function SimulationWorkspace({ assignmentId, user }: SimulationWorkspaceProps) {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // test run state
  const [testRunResult, setTestRunResult] = useState<TestRunResult | null>(null);
  const [runningTests, setRunningTests] = useState(false);

  // submit state
  const [submitting, setSubmitting] = useState(false);
  const [evalResult, setEvalResult] = useState<EvalResult | null>(null);

  // hints
  const [revealedHints, setRevealedHints] = useState<number[]>([]);

  // AI chat
  const [aiMessages, setAiMessages] = useState<AIChatMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const startTime = useRef<number>(Date.now());
  const aiChatBottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    api<WorkspaceData>(`/shadow/workspace/${assignmentId}`)
      .then(data => {
        setWorkspace(data);
        // ensure assignment is started
        if (data.assignment.status === 'not_started') {
          api(`/shadow/assignments/${assignmentId}/start`, { body: {} }).catch(() => null);
        }
        // select first task
        if (data.tasks.length > 0) {
          loadTask(data.tasks[0]);
        }
        setLoading(false);
      })
      .catch((err: Error) => { setError(err.message); setLoading(false); });
  }, [assignmentId]);

  useEffect(() => {
    if (aiChatBottom.current) {
      aiChatBottom.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiMessages]);

  const loadTask = (task: Task) => {
    setSelectedTask(task);
    setCode(task.starter_code ?? '# write your solution here\n');
    setTestRunResult(null);
    setEvalResult(null);
    setRevealedHints([]);
    startTime.current = Date.now();
    // load task detail with test cases
    api<Task>(`/shadow/workspace/${assignmentId}/task/${task.id}`)
      .then(detail => setSelectedTask(detail))
      .catch(() => null);
  };

  const handleRunTests = async () => {
    if (!selectedTask) return;
    setRunningTests(true);
    setTestRunResult(null);
    try {
      const result = await api<TestRunResult>(
        `/shadow/workspace/${assignmentId}/task/${selectedTask.id}/run-tests`,
        { body: { code } }
      );
      setTestRunResult(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to run tests';
      setTestRunResult({ test_results: [], stdout: '', stderr: msg });
    } finally {
      setRunningTests(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      const timeSpent = Math.round((Date.now() - startTime.current) / 1000);
      const result = await api<EvalResult>(
        `/shadow/workspace/${assignmentId}/task/${selectedTask.id}/submit`,
        { body: { submitted_code: code, submission_type: 'code', time_spent_seconds: timeSpent } }
      );
      setEvalResult(result);
      // refresh workspace progress
      api<WorkspaceData>(`/shadow/workspace/${assignmentId}`)
        .then(d => setWorkspace(d))
        .catch(() => null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submission failed';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    if (selectedTask) {
      setCode(selectedTask.starter_code ?? '');
      setTestRunResult(null);
      setEvalResult(null);
    }
  };

  const handleRevealHint = (idx: number) => {
    setRevealedHints(prev => prev.includes(idx) ? prev : [...prev, idx]);
  };

  const handleAskAI = async () => {
    if (!aiInput.trim() || !selectedTask) return;
    const question = aiInput.trim();
    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', content: question }]);
    setAiLoading(true);
    try {
      const res = await api<{ answer: string; task_id: number }>('/shadow/ai/assist', {
        body: { task_id: selectedTask.id, question, context_code: code.slice(0, 500) },
      });
      setAiMessages(prev => [...prev, { role: 'assistant', content: res.answer }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI unavailable';
      setAiMessages(prev => [...prev, { role: 'assistant', content: msg }]);
    } finally {
      setAiLoading(false);
    }
  };

  const isTaskCompleted = (taskId: number): boolean => {
    if (!workspace?.progress) return false;
    // simple heuristic — if eval result for this task has been fetched
    return evalResult !== null && selectedTask?.id === taskId;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#A8B5CA', fontSize: '0.9rem' }}>
        Loading workspace...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <div style={{ backgroundColor: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: '10px', padding: '1rem 1.5rem', color: '#F43F5E' }}>
          {error}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden', backgroundColor: '#0B1530' }}>

      {/* LEFT: Task list (20%) */}
      <div style={{
        width: '20%', minWidth: '180px',
        backgroundColor: '#0A1429', borderRight: '1px solid #263B5B',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* Sim header */}
        <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid #263B5B', flexShrink: 0 }}>
          <div style={{ fontSize: '0.78rem', color: '#27C7D9', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600, marginBottom: '0.2rem' }}>
            {workspace?.simulation.title ?? 'Workspace'}
          </div>
          {workspace?.progress && (
            <div style={{ fontSize: '0.72rem', color: '#A8B5CA' }}>
              {workspace.progress.tasks_completed}/{workspace.progress.tasks_total} tasks
            </div>
          )}
        </div>

        {/* Task list */}
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {workspace?.tasks.map((task, idx) => {
            const isSelected = selectedTask?.id === task.id;
            const done = isTaskCompleted(task.id);
            return (
              <div
                key={task.id}
                onClick={() => loadTask(task)}
                style={{
                  padding: '0.75rem 1rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid rgba(38,59,91,0.5)',
                  backgroundColor: isSelected ? 'rgba(65,105,245,0.1)' : 'transparent',
                  borderLeft: isSelected ? '3px solid #4169F5' : '3px solid transparent',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                  <span style={{
                    width: '18px', height: '18px', borderRadius: '50%',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.65rem', fontWeight: 700, flexShrink: 0,
                    backgroundColor: done ? 'rgba(34,197,94,0.2)' : isSelected ? 'rgba(65,105,245,0.2)' : 'rgba(38,59,91,0.6)',
                    color: done ? '#22C55E' : isSelected ? '#4169F5' : '#A8B5CA',
                  }}>
                    {done ? '✓' : idx + 1}
                  </span>
                  <span style={{
                    fontSize: '0.8rem', fontWeight: isSelected ? 600 : 400,
                    color: isSelected ? '#F8FAFC' : '#A8B5CA',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {task.title}
                  </span>
                </div>
                <div style={{ fontSize: '0.68rem', color: '#A8B5CA', paddingLeft: '1.5rem', textTransform: 'capitalize' }}>
                  {task.task_type.replace('_', ' ')}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CENTER: Editor (55%) */}
      <div style={{ width: '55%', display: 'flex', flexDirection: 'column', borderRight: '1px solid #263B5B', overflow: 'hidden' }}>
        {/* File tab */}
        <div style={{
          height: '38px', backgroundColor: '#0A1429', borderBottom: '1px solid #263B5B',
          display: 'flex', alignItems: 'center', padding: '0 1rem', gap: '0.5rem', flexShrink: 0,
        }}>
          <span style={{
            backgroundColor: 'rgba(39,199,217,0.1)', color: '#27C7D9',
            padding: '0.2rem 0.75rem', borderRadius: '4px 4px 0 0',
            fontSize: '0.78rem', border: '1px solid rgba(39,199,217,0.25)', borderBottom: 'none',
          }}>
            solution.py
          </span>
          <span style={{ marginLeft: 'auto', fontSize: '0.72rem', color: '#A8B5CA' }}>
            {selectedTask?.title ?? 'No task selected'}
          </span>
        </div>

        {/* Monaco Editor */}
        <div style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
          <Editor
            height="100%"
            language="python"
            theme="vs-dark"
            value={code}
            onChange={(val) => setCode(val ?? '')}
            options={{
              fontSize: 13,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              lineNumbers: 'on',
              automaticLayout: true,
              padding: { top: 8 },
            }}
          />
        </div>

        {/* Bottom action bar */}
        <div style={{
          height: '48px', backgroundColor: '#0A1429', borderTop: '1px solid #263B5B',
          display: 'flex', alignItems: 'center', padding: '0 1rem', gap: '0.5rem', flexShrink: 0,
        }}>
          <button
            onClick={handleRunTests}
            disabled={runningTests || !selectedTask}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
              padding: '0.3rem 0.9rem', borderRadius: '7px', fontSize: '0.8rem', fontWeight: 600,
              cursor: runningTests || !selectedTask ? 'not-allowed' : 'pointer',
              opacity: runningTests || !selectedTask ? 0.5 : 1,
              backgroundColor: '#27C7D9', color: '#0B1530', border: 'none', transition: 'opacity 0.2s',
            }}
          >
            {runningTests ? '⏳' : '▶'} Run Tests
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting || !selectedTask}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
              padding: '0.3rem 0.9rem', borderRadius: '7px', fontSize: '0.8rem', fontWeight: 600,
              cursor: submitting || !selectedTask ? 'not-allowed' : 'pointer',
              opacity: submitting || !selectedTask ? 0.5 : 1,
              background: 'linear-gradient(135deg, #4169F5, #7155E8)',
              color: '#F8FAFC', border: 'none', transition: 'opacity 0.2s',
            }}
          >
            {submitting ? '⏳' : '📤'} Submit
          </button>

          <button
            onClick={handleReset}
            disabled={!selectedTask}
            style={{
              padding: '0.3rem 0.75rem', borderRadius: '7px', fontSize: '0.78rem',
              cursor: !selectedTask ? 'not-allowed' : 'pointer',
              opacity: !selectedTask ? 0.4 : 1,
              backgroundColor: 'transparent', color: '#A8B5CA',
              border: '1px solid #263B5B', transition: 'opacity 0.2s',
            }}
          >
            Reset
          </button>
        </div>
      </div>

      {/* RIGHT: Info panel (25%) */}
      <div style={{
        width: '25%', backgroundColor: '#0B1530',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>

          {/* Task description */}
          {selectedTask && (
            <div style={{ backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
              <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: '#F8FAFC', margin: '0 0 0.5rem 0' }}>
                {selectedTask.title}
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#A8B5CA', whiteSpace: 'pre-wrap', lineHeight: 1.6, margin: 0 }}>
                {selectedTask.description ?? ''}
              </p>
              {selectedTask.time_limit_minutes && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.72rem', color: '#F59E0B' }}>
                  ⏱ {selectedTask.time_limit_minutes} min limit
                </div>
              )}
            </div>
          )}

          {/* Hints */}
          {selectedTask?.hints && selectedTask.hints.length > 0 && (
            <div style={{ backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F59E0B', marginBottom: '0.5rem' }}>💡 Hints</div>
              {selectedTask.hints.map((hint, i) => (
                <div key={i} style={{ marginBottom: '0.4rem' }}>
                  {revealedHints.includes(i) ? (
                    <div style={{ fontSize: '0.78rem', color: '#A8B5CA', backgroundColor: 'rgba(245,158,11,0.08)', borderRadius: '6px', padding: '0.4rem 0.6rem', border: '1px solid rgba(245,158,11,0.2)' }}>
                      {hint}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleRevealHint(i)}
                      style={{
                        fontSize: '0.75rem', color: '#F59E0B', background: 'none',
                        border: '1px dashed rgba(245,158,11,0.3)', borderRadius: '6px',
                        padding: '0.3rem 0.6rem', cursor: 'pointer', width: '100%', textAlign: 'left',
                      }}
                    >
                      Reveal hint {i + 1}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Test results */}
          {testRunResult && (
            <div style={{ backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F8FAFC', marginBottom: '0.5rem' }}>🧪 Test Results</div>
              {testRunResult.test_results.length === 0 ? (
                <div>
                  {testRunResult.stdout && (
                    <pre style={{ fontSize: '0.72rem', color: '#22C55E', whiteSpace: 'pre-wrap', backgroundColor: 'rgba(0,0,0,0.3)', padding: '0.5rem', borderRadius: '6px', margin: '0 0 0.3rem 0' }}>
                      {testRunResult.stdout}
                    </pre>
                  )}
                  {testRunResult.stderr && (
                    <pre style={{ fontSize: '0.72rem', color: '#F43F5E', whiteSpace: 'pre-wrap', backgroundColor: 'rgba(0,0,0,0.3)', padding: '0.5rem', borderRadius: '6px', margin: 0 }}>
                      {testRunResult.stderr}
                    </pre>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {testRunResult.test_results.map((tr, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'flex-start', gap: '0.4rem',
                      backgroundColor: tr.passed ? 'rgba(34,197,94,0.07)' : 'rgba(244,63,94,0.07)',
                      borderRadius: '7px', padding: '0.4rem 0.5rem',
                      border: `1px solid ${tr.passed ? 'rgba(34,197,94,0.2)' : 'rgba(244,63,94,0.2)'}`,
                    }}>
                      <span style={{ fontSize: '0.8rem', flexShrink: 0 }}>{tr.passed ? '✅' : '❌'}</span>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: tr.passed ? '#22C55E' : '#F43F5E', fontWeight: 600 }}>
                          {tr.description}
                        </div>
                        {!tr.passed && (
                          <div style={{ fontSize: '0.68rem', color: '#A8B5CA', marginTop: '0.15rem' }}>
                            Expected: <code style={{ color: '#27C7D9' }}>{tr.expected_output.slice(0, 40)}</code>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Evaluation result */}
          {evalResult && (
            <div style={{ backgroundColor: '#142440', border: '1px solid #263B5B', borderRadius: '12px', padding: '1rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F8FAFC', marginBottom: '0.5rem' }}>📊 Evaluation</div>
              <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
                <div style={{
                  fontSize: '2.5rem', fontWeight: 700,
                  color: evalResult.final_score >= 80 ? '#22C55E' : evalResult.final_score >= 60 ? '#F59E0B' : '#F43F5E',
                }}>
                  {evalResult.final_score}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#A8B5CA' }}>/ {evalResult.max_score}</div>
                <div style={{ fontSize: '0.75rem', color: '#A8B5CA', marginTop: '0.25rem' }}>
                  {evalResult.test_cases_passed}/{evalResult.test_cases_total} tests passed
                </div>
              </div>
              {evalResult.ai_feedback && (
                <p style={{ fontSize: '0.76rem', color: '#A8B5CA', lineHeight: 1.5, margin: '0.5rem 0 0 0' }}>
                  {evalResult.ai_feedback}
                </p>
              )}
              {evalResult.strengths && evalResult.strengths.length > 0 && (
                <div style={{ marginTop: '0.5rem' }}>
                  <div style={{ fontSize: '0.72rem', color: '#22C55E', fontWeight: 600, marginBottom: '0.25rem' }}>Strengths</div>
                  {evalResult.strengths.map((s, i) => (
                    <div key={i} style={{ fontSize: '0.72rem', color: '#A8B5CA', marginBottom: '0.15rem' }}>• {s}</div>
                  ))}
                </div>
              )}
              {evalResult.improvements && evalResult.improvements.length > 0 && (
                <div style={{ marginTop: '0.4rem' }}>
                  <div style={{ fontSize: '0.72rem', color: '#F59E0B', fontWeight: 600, marginBottom: '0.25rem' }}>Improvements</div>
                  {evalResult.improvements.map((s, i) => (
                    <div key={i} style={{ fontSize: '0.72rem', color: '#A8B5CA', marginBottom: '0.15rem' }}>• {s}</div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* AI Assistant */}
        <div style={{
          borderTop: '1px solid #263B5B', backgroundColor: '#0A1429',
          display: 'flex', flexDirection: 'column', flexShrink: 0, maxHeight: '220px',
        }}>
          <div style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: '#7155E8', borderBottom: '1px solid rgba(38,59,91,0.5)' }}>
            🤖 AI Mentor
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '120px' }}>
            {aiMessages.length === 0 && (
              <div style={{ fontSize: '0.72rem', color: '#A8B5CA', fontStyle: 'italic' }}>Ask a question about this task…</div>
            )}
            {aiMessages.map((msg, i) => (
              <div key={i} style={{
                fontSize: '0.75rem', lineHeight: 1.5,
                color: msg.role === 'user' ? '#F8FAFC' : '#A8B5CA',
                backgroundColor: msg.role === 'user' ? 'rgba(65,105,245,0.12)' : 'rgba(38,59,91,0.4)',
                borderRadius: '7px', padding: '0.35rem 0.5rem',
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '90%',
              }}>
                {msg.content}
              </div>
            ))}
            {aiLoading && (
              <div style={{ fontSize: '0.72rem', color: '#7155E8', fontStyle: 'italic' }}>Thinking…</div>
            )}
            <div ref={aiChatBottom} />
          </div>
          <div style={{ display: 'flex', borderTop: '1px solid rgba(38,59,91,0.5)', padding: '0.4rem 0.5rem', gap: '0.35rem' }}>
            <input
              value={aiInput}
              onChange={e => setAiInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleAskAI()}
              placeholder="Ask the AI mentor…"
              style={{
                flex: 1, backgroundColor: 'rgba(38,59,91,0.4)', border: '1px solid #263B5B',
                borderRadius: '6px', padding: '0.3rem 0.5rem', fontSize: '0.75rem',
                color: '#F8FAFC', outline: 'none',
              }}
            />
            <button
              onClick={handleAskAI}
              disabled={aiLoading || !aiInput.trim()}
              style={{
                padding: '0.3rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem',
                cursor: aiLoading || !aiInput.trim() ? 'not-allowed' : 'pointer',
                opacity: aiLoading || !aiInput.trim() ? 0.5 : 1,
                backgroundColor: '#7155E8', color: '#F8FAFC', border: 'none',
              }}
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

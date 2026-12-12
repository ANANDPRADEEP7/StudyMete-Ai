import {
  Bot,
  Code2,
  HelpCircle,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';
import aiService from '../services/aiService';
import subjectService from '../services/subjectService';

const MODES = [
  { id: 'general', label: 'Academic Doubt', icon: HelpCircle },
  { id: 'concept', label: 'Explain Concept', icon: Code2 },
  { id: 'practice', label: 'Practice Questions', icon: Sparkles },
];

const QUICK_PROMPTS = [
  'Explain recursion and base cases with a simple example.',
  'Compare time and space complexity of Merge Sort vs Quick Sort.',
  'Give me 3 practice questions on database normalization (1NF to 3NF).',
];

export function AiAssistantPage() {
  const [subjects, setSubjects] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);

  const [subjectId, setSubjectId] = useState('');
  const [mode, setMode] = useState('general');
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;

    Promise.all([subjectService.getSubjects(), aiService.getConversations()])
      .then(([subjRes, convRes]) => {
        if (!active) return;
        setSubjects(Array.isArray(subjRes.data) ? subjRes.data : []);
        setConversations(Array.isArray(convRes.data) ? convRes.data : []);
      })
      .catch(() => {
        // Errors surfaced on interaction
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages?.length, sending]);

  const selectConversation = async (convId) => {
    setLoadingThread(true);
    setError('');
    try {
      const res = await aiService.getConversation(convId);
      setActiveConversation(res.data);
      if (res.data?.mode) setMode(res.data.mode);
      if (res.data?.subject_id) setSubjectId(String(res.data.subject_id));
    } catch (err) {
      setError(err.message || 'Unable to load conversation.');
    } finally {
      setLoadingThread(false);
    }
  };

  const handleNewChat = () => {
    setActiveConversation(null);
    setError('');
  };

  const handleDeleteConversation = async (convId, event) => {
    event.stopPropagation();
    setError('');
    try {
      await aiService.deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConversation?.id === convId) {
        setActiveConversation(null);
      }
    } catch (err) {
      setError(err.message || 'Unable to delete conversation.');
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const trimmed = messageInput.trim();
    if (trimmed.length < 2 || sending) return;

    setSending(true);
    setError('');

    try {
      const res = await aiService.sendChatMessage({
        conversation_id: activeConversation?.id || null,
        subject_id: !activeConversation && subjectId ? Number(subjectId) : null,
        mode,
        message: trimmed,
      });

      const updatedConversation = res.data.conversation;
      setActiveConversation(updatedConversation);
      setMessageInput('');

      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== updatedConversation.id);
        return [updatedConversation, ...filtered];
      });
    } catch (err) {
      setError(err.message || 'Failed to get AI response.');
    } finally {
      setSending(false);
    }
  };

  const messages = activeConversation?.messages ?? [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Conversation History Sidebar */}
      <Card className="lg:col-span-4 flex flex-col">
        <CardHeader
          title="Chat History"
          description="Saved study conversations."
          action={
            <Button size="sm" onClick={handleNewChat}>
              <MessageSquarePlus className="h-3.5 w-3.5" />
              New Chat
            </Button>
          }
        />
        <CardContent className="flex-1">
          {loadingList ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
              Loading conversations...
            </div>
          ) : conversations.length === 0 ? (
            <EmptyState
              icon={Bot}
              title="No chats yet"
              description="Ask a study question, request code explanations, or generate practice questions."
            />
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {conversations.map((conv) => {
                const isActive = activeConversation?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => selectConversation(conv.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && selectConversation(conv.id)}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-indigo-300 bg-indigo-50/60'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {conv.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        {conv.subject && (
                          <span className="font-semibold text-indigo-600">
                            {conv.subject.subject_code}
                          </span>
                        )}
                        <span>{conv.mode}</span>
                        {conv.messages_count !== undefined && (
                          <span>• {conv.messages_count} msgs</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(conv.id, e)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label={`Delete ${conv.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Chat Panel */}
      <Card className="lg:col-span-8 flex flex-col min-h-[600px]">
        <CardHeader
          title="AI Study Assistant"
          description="Ask academic doubts, programming questions, or request practice problems."
          action={
            activeConversation?.subject && (
              <StatusBadge tone="indigo">
                {activeConversation.subject.subject_code}
              </StatusBadge>
            )
          }
        />

        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  mode === id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {!activeConversation && (
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              aria-label="Select subject context"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Subjects (General)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code} — {s.subject_name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[430px]">
          {loadingThread ? (
            <div className="flex items-center justify-center py-16 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
              Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="space-y-5 py-6">
              <div className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Bot className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  How can I help you study today?
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Choose a mode above or try one of these prompts:
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setMessageInput(prompt)}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? 'justify-end' : ''}`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Bot className="h-4 w-4 animate-pulse" />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                Thinking...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <div className="border-t border-slate-200 p-4">
          {error && (
            <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSend} className="flex items-end gap-2.5">
            <textarea
              rows={2}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Ask a question, paste code to explain, or request practice problems..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              className="block flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <Button type="submit" loading={sending} disabled={messageInput.trim().length < 2}>
              {!sending && <Send className="h-4 w-4" />}
              Send
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}


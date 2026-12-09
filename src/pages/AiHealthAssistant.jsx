import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  User,
  Stethoscope,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import API from '../api';
import { useAuth } from '../context/AuthContext';

const COMMON_CONCERNS = [
  { label: 'Mild fever & cold', query: 'I have a mild fever (99.8 F) and a runny nose since yesterday. What self-care steps should I take?' },
  { label: 'Throat irritation', query: 'I have a scratchy throat and dry cough. What supportive care helps and when should I see a doctor?' },
  { label: 'Indigestion & acidity', query: 'I feel bloated with mild burning after spicy meals. Which dietary steps help and which specialist treats persistent acidity?' },
  { label: 'Chest pain & tightness', query: 'I am experiencing sharp pressure on the left side of my chest with breathlessness.' },
  { label: 'Knee joint pain', query: 'My knee joints ache when climbing stairs in the morning. Which specialist should I consult?' },
  { label: 'Migraine / Headache', query: 'I have a throbbing headache on one side of my forehead sensitive to light.' },
];

const renderInlineMarkdown = (line) => {
  if (!line) return null;
  const parts = line.split(/(\*\*.*?\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} style={{ fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i} style={{ opacity: 0.9 }}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
};

const renderMessageText = (text) => {
  if (!text) return null;
  const lines = text.split('\n');
  return lines.map((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) return <div key={idx} style={{ height: 6 }} />;
    if (line === '---') {
      return <hr key={idx} style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '8px 0' }} />;
    }
    if (line.startsWith('### ')) {
      return (
        <div key={idx} style={{ fontSize: 14.5, fontWeight: 700, marginTop: idx > 0 ? 6 : 0, marginBottom: 4 }}>
          {renderInlineMarkdown(line.slice(4))}
        </div>
      );
    }
    if (line.startsWith('## ')) {
      return (
        <div key={idx} style={{ fontSize: 15, fontWeight: 700, marginTop: idx > 0 ? 6 : 0, marginBottom: 4 }}>
          {renderInlineMarkdown(line.slice(3))}
        </div>
      );
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return (
        <div key={idx} style={{ display: 'flex', gap: 8, paddingLeft: 4, marginBottom: 2 }}>
          <span>•</span>
          <span>{renderInlineMarkdown(line.slice(2))}</span>
        </div>
      );
    }
    return <div key={idx} style={{ marginBottom: 2 }}>{renderInlineMarkdown(rawLine)}</div>;
  });
};

const INITIAL_MESSAGE = () => ({
  sender: 'assistant',
  text:
    'Hello — share the symptoms, vitals, or health question you want to explore.\n\n'
    + 'I can discuss possible causes in plain language, practical self-care and monitoring steps, tests worth asking about, and which OPD specialist fits your concern.\n\n'
    + '*Note: Informational guidance only, not a formal diagnosis or substitute for an in-person doctor visit.*',
  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  isWelcome: true,
});

const getHistoryStorageKey = (user) => {
  const identity = (user?.id || user?.email || 'guest').toString().toLowerCase().replace(/[^a-z0-9_.-]/g, '_');
  return `medplus_ai_chat_history_${identity}`;
};

export const AiHealthAssistant = () => {
  const { user } = useAuth();
  const storageKey = getHistoryStorageKey(user);

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore corrupt storage
    }
    return [INITIAL_MESSAGE()];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusInfo, setStatusInfo] = useState(null);
  const chatContainerRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      }
    } catch {
      // ignore
    }
    setMessages([INITIAL_MESSAGE()]);
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-50)));
    } catch {
      // ignore quota limits
    }
  }, [messages, storageKey]);

  useEffect(() => {
    API.get('/api/agent/config')
      .then((res) => setStatusInfo(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, loading]);

  const handleSend = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const userMsg = {
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const priorHistory = messages
      .filter((m) => !m.isWelcome && m.text)
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        content: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await API.post('/api/agent/chat', {
        message: query,
        patientName: user?.fullName || 'Guest',
        history: priorHistory,
      });

      const replyText =
        res.data?.reply ||
        'Thank you for reaching out. Please consult a qualified physician for personalized medical advice.';

      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: replyText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          liveModelUsed: Boolean(res.data?.liveModelUsed),
        },
      ]);
    } catch (err) {
      const status = err.response?.status;
      const errMsg =
        status === 429
          ? 'You have reached the temporary request limit. Please wait a minute before sending another question.'
          : 'Unable to reach the guidance service right now. If you have urgent or worsening symptoms, please seek in-person care or call 108 / 112.';

      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: errMsg,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="assistant-split">
      <aside className="surface-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent-blue)' }}>
              Symptom &amp; Care Guide
            </span>
            <span className={`badge ${statusInfo?.liveConnected ? 'badge-emerald' : 'badge-secondary'}`}>
              {statusInfo?.liveConnected ? 'Live Guidance' : 'Standard Guide'}
            </span>
          </div>
          <h1 className="display-heading" style={{ fontSize: 22, margin: '0 0 6px' }}>
            Clinical Guidance Desk
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
            Ask about symptoms, home comfort steps, or which OPD department fits your concern.
          </p>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 8 }}>
            Common Symptom Topics
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {COMMON_CONCERNS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSend(item.query)}
                disabled={loading}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-band)',
                  color: 'var(--text-main)',
                  fontSize: 12.5,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--warning-light)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            fontSize: 11.5,
            color: 'var(--text-secondary)',
            lineHeight: 1.45,
          }}
        >
          <AlertTriangle size={15} color="var(--warning)" style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Not a medical diagnosis.</strong> For chest pain, severe shortness of breath, or stroke signs, call <strong>108 / 112</strong> immediately.
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            const fresh = [INITIAL_MESSAGE()];
            setMessages(fresh);
            try {
              localStorage.removeItem(storageKey);
            } catch {
              // ignore
            }
          }}
          className="btn btn-secondary btn-sm"
        >
          <RefreshCw size={13} />
          <span>Clear Chat History</span>
        </button>
      </aside>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
        <div
          ref={chatContainerRef}
          className="surface-card"
          style={{
            padding: '18px 16px',
            minHeight: 420,
            maxHeight: 540,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {messages.map((msg, index) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  gap: 10,
                  flexDirection: isUser ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isUser ? 'var(--primary)' : 'var(--bg-band)',
                    border: isUser ? 'none' : '1px solid var(--border)',
                    color: isUser ? '#ffffff' : 'var(--accent-blue)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {isUser ? <User size={15} /> : <Stethoscope size={15} />}
                </div>

                <div
                  style={{
                    maxWidth: '82%',
                    backgroundColor: isUser ? 'var(--primary)' : 'var(--bg-band)',
                    color: isUser ? '#ffffff' : 'var(--text-main)',
                    padding: '12px 15px',
                    borderRadius: 'var(--radius-md)',
                    border: isUser ? 'none' : '1.5px solid var(--border)',
                    lineHeight: 1.6,
                    fontSize: 13.5,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 12 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>
                      {isUser ? (user?.fullName || 'You') : 'MedPlus Care Guide'}
                    </span>
                    <span className="mono-code" style={{ fontSize: 10.5, opacity: 0.7 }}>{msg.time}</span>
                  </div>
                  <div style={{ lineHeight: 1.55 }}>{renderMessageText(msg.text)}</div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-band)',
                  border: '1px solid var(--border)',
                  color: 'var(--accent-blue)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Stethoscope size={15} />
              </div>
              <div
                style={{
                  backgroundColor: 'var(--bg-band)',
                  border: '1px solid var(--border)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <RefreshCw size={14} className="spin" />
                <span>Preparing guidance...</span>
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="surface-card"
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            padding: 8,
          }}
        >
          <input
            type="text"
            aria-label="Describe your symptoms"
            placeholder="Describe your symptoms or ask which specialist department to visit..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            maxLength={2000}
            style={{ border: 'none', backgroundColor: 'transparent', boxShadow: 'none' }}
          />

          <button type="submit" disabled={loading || !input.trim()} className="btn btn-primary btn-sm" style={{ padding: '10px 16px' }}>
            <span>Ask</span>
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
};

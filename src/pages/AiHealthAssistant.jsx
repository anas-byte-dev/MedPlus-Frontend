import React, { useState, useRef, useEffect } from 'react';
import {
  HeartPulse,
  Send,
  User,
  Bot,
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

const renderMessageText = (text) => {
  if (!text) return null;
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} style={{ fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

const INITIAL_MESSAGE = () => ({
  sender: 'assistant',
  text:
    'Hello! I am the **MedPlus Health Guidance Assistant**.\n\n'
    + 'I can share general wellness information, help you monitor symptoms, and suggest which medical specialty to consult in the MedPlus directory.\n\n'
    + '*Note: I am an informational AI assistant, not a licensed physician, and cannot provide medical diagnoses.*',
  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
});

export const AiHealthAssistant = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusInfo, setStatusInfo] = useState(null);
  const chatContainerRef = useRef(null);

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

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await API.post('/api/agent/chat', {
        message: query,
        patientName: user?.fullName || 'Guest',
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
    <div style={{ maxWidth: 880, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        className="surface-card"
        style={{
          padding: '18px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              backgroundColor: 'var(--accent-blue-light)',
              color: 'var(--accent-blue)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <HeartPulse size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                MedPlus Health Guidance Assistant
              </h1>
              <span className={`badge ${statusInfo?.liveConnected ? 'badge-emerald' : 'badge-secondary'}`}>
                {statusInfo?.liveConnected ? 'Gemini AI Active' : 'Informational Guidance'}
              </span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '2px 0 0' }}>
              Symptom orientation, general wellness care, and specialist department navigation.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMessages([INITIAL_MESSAGE()])}
          className="btn btn-secondary btn-sm"
        >
          <RefreshCw size={13} />
          <span>New Chat</span>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.4 }}>
          Example Questions
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {COMMON_CONCERNS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleSend(item.query)}
              disabled={loading}
              className="btn btn-secondary btn-sm"
              style={{ borderRadius: 999, fontSize: 12 }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={chatContainerRef}
        className="surface-card"
        style={{
          padding: '18px 16px',
          minHeight: 380,
          maxHeight: 520,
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
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: isUser ? 'var(--primary)' : 'var(--accent-blue-light)',
                  color: isUser ? '#ffffff' : 'var(--accent-blue)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {isUser ? <User size={16} /> : <Bot size={16} />}
              </div>

              <div
                style={{
                  maxWidth: '82%',
                  backgroundColor: isUser ? 'var(--primary)' : 'var(--bg-muted)',
                  color: isUser ? '#ffffff' : 'var(--text-main)',
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: isUser ? 'none' : '1px solid var(--border)',
                  lineHeight: 1.6,
                  fontSize: 13.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 12 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>
                    {isUser ? (user?.fullName || 'You') : 'Health Guidance Assistant'}
                  </span>
                  <span style={{ fontSize: 10.5, opacity: 0.7 }}>{msg.time}</span>
                </div>
                <div style={{ whiteSpace: 'pre-line' }}>{renderMessageText(msg.text)}</div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: 'var(--accent-blue-light)',
                color: 'var(--accent-blue)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={16} />
            </div>
            <div
              style={{
                backgroundColor: 'var(--bg-muted)',
                border: '1px solid var(--border)',
                padding: '10px 16px',
                borderRadius: 12,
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
          placeholder="Describe your symptoms or ask which specialist to consult..."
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

      <div
        style={{
          padding: '10px 14px',
          borderRadius: 10,
          backgroundColor: 'var(--warning-light)',
          border: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          fontSize: 12,
          color: 'var(--text-secondary)',
        }}
      >
        <AlertTriangle size={16} color="var(--warning)" style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Medical Disclaimer:</strong> This assistant provides general informational guidance only and does not diagnose medical conditions or replace a licensed physician. For chest pain, sudden weakness, severe bleeding, or breathing difficulty, seek emergency care or call <strong>108 / 112</strong> immediately.
        </span>
      </div>
    </div>
  );
};

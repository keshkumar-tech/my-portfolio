import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Loader2 } from 'lucide-react';
import api from '../api/axios';
import SupportAvatar from './SupportAvatar';

/**
 * Renders the assistant's reply with light markdown formatting.
 *
 * The model returns **bold** and `code` spans, which looked like raw asterisks
 * and backticks when printed as plain text. This handles just those two inline
 * styles (plus newlines) - deliberately not a full markdown parser, since the
 * content is short and never contains lists, images or links.
 */
function MessageText({ text }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**')) {
          return (
            <strong key={i} className="font-semibold">
              {p.slice(2, -2)}
            </strong>
          );
        }
        if (p.startsWith('`') && p.endsWith('`')) {
          return (
            <code key={i} className="rounded bg-black/30 px-1 py-0.5 text-[0.85em]">
              {p.slice(1, -1)}
            </code>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! 👋 Ask me anything about my skills, experience, or projects — I'll do my best to answer." },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/chat/', { message: text, history });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      const msg = err.response?.data?.detail || "Sorry, something went wrong. Please try again.";
      setMessages((prev) => [...prev, { role: 'assistant', content: msg }]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="mb-4 w-[92vw] max-w-sm h-[70vh] max-h-130 glass rounded-2xl flex flex-col overflow-hidden shadow-2xl shadow-primary/20"
          >
            <div className="hero-gradient px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 text-white">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20">
                  <SupportAvatar size={26} waving={false} />
                </span>
                <div>
                  <p className="font-heading font-bold text-sm leading-tight">Ask Me Anything</p>
                  <p className="text-[11px] text-white/80 font-mono flex items-center gap-1.5">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Online · replies in seconds
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-dark">
              {messages.map((m, i) => (
                <div key={i} className={`flex items-end gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role !== 'user' && (
                    <span className="mb-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-linear-to-br from-primary to-secondary">
                      <SupportAvatar size={19} waving={false} />
                    </span>
                  )}
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-linear-to-r from-primary to-secondary text-white rounded-br-sm'
                      : 'bg-white/5 border border-white/10 text-light/90 rounded-bl-sm'
                  }`}>
                    <span className="whitespace-pre-wrap break-words">
                      <MessageText text={m.content} />
                    </span>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex items-end gap-2 justify-start">
                  <span className="mb-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-linear-to-br from-primary to-secondary">
                    <SupportAvatar size={19} waving={false} />
                  </span>
                  <div className="bg-white/5 border border-white/10 rounded-2xl rounded-bl-sm px-4 py-2.5 flex items-center gap-2 text-muted text-sm">
                    <Loader2 size={14} className="animate-spin" /> Thinking...
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-white/10 flex items-end gap-2 shrink-0 bg-dark">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your question..."
                rows={1}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-accent resize-none max-h-24"
              />
              <button onClick={send} disabled={loading || !input.trim()}
                className="shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-linear-to-r from-primary to-secondary text-white disabled:opacity-40">
                <Send size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setOpen(!open)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        title={open ? 'Close chat' : 'Chat with my AI assistant'}
        aria-label={open ? 'Close chat' : 'Open chat'}
        className="relative w-16 h-16 rounded-full bg-linear-to-br from-primary to-secondary text-white flex items-center justify-center shadow-lg shadow-primary/40"
      >
        {open ? (
          <X size={24} />
        ) : (
          <>
            <SupportAvatar size={40} waving />
            {/* “available now” cue */}
            <span className="support-online-dot absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full bg-emerald-400" />
          </>
        )}
      </motion.button>
    </div>
  );
}
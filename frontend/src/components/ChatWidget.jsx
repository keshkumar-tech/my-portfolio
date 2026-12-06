import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Loader2, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import api from '../api/axios';
import SupportAvatar from './SupportAvatar';
import useVoiceAssistant from '../hooks/useVoiceAssistant';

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

/**
 * The portfolio's floating AI assistant.
 *
 * Mounted once in <App>, not on an individual page, so it stays reachable on
 * every screen — the public site and the admin dashboard alike.
 */
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! 👋 Ask me anything from Kesh's portfolio — projects, skills, experience, education, or contact info.",
    },
  ]);

  const quickPrompts = [
    'Tell me about your projects',
    'What skills do you work with?',
    'Work experience summary',
    'How can I contact Kesh?',
  ];
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  // Voice replies are on by default: once the visitor has spoken a question,
  // hearing the answer is the whole point of the hands-free mode.
  const [voiceReplies, setVoiceReplies] = useState(true);
  const scrollRef = useRef(null);

  const voice = useVoiceAssistant();

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  /**
   * `override` lets the voice path send the spoken sentence straight away,
   * without waiting for React to flush `setInput`.
   */
  const send = async (override) => {
    const text = (typeof override === 'string' ? override : input).trim();
    if (!text || loading) return;

    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);

    let reply;
    let failed = false;
    try {
      const { data } = await api.post('/chat/', { message: text, history });
      ({ reply } = data);
    } catch (err) {
      failed = true;
      reply = err.response?.data?.detail || 'Sorry, something went wrong. Please try again.';
    }

    setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    setLoading(false);

    // Speak the answer back — but never read an error banner aloud.
    if (voiceReplies && voice.canSpeak && !failed) voice.speak(reply);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  /** Mic button: start/stop listening, then send the transcript. */
  const toggleMic = () => {
    if (voice.listening) {
      voice.stopListening();
      return;
    }
    setInput('');
    voice.startListening({ onFinal: (transcript) => send(transcript) });
  };

  const toggleVoiceReplies = () => {
    if (voiceReplies) voice.stopSpeaking();
    setVoiceReplies((v) => !v);
  };

  const toggleOpen = () => {
    // Closing the panel must also end a listening session or a read-aloud
    // reply, or the microphone/voice keeps running behind a shut card.
    if (open) {
      voice.stopListening();
      voice.stopSpeaking();
    }
    setOpen(!open);
  };

  return (
    <>
      {/*
        The conversation panel stays pinned to the bottom-right, where a chat
        card belongs. Only the LAUNCHER moved to the top (see below), so the
        two are siblings rather than one anchored column.
      */}
      <div className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="mb-3 sm:mb-4 w-[calc(100vw-1.5rem)] sm:w-96 h-[72dvh] max-h-[520px] glass rounded-2xl flex flex-col overflow-hidden shadow-2xl shadow-primary/20"
          >
            <div className="hero-gradient px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 text-white">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20">
                  <SupportAvatar size={26} waving={false} />
                </span>
                <div>
                  <p className="font-heading font-bold text-sm leading-tight">Ask Me Anything</p>
                  <p className="text-[11px] text-white/80 font-mono flex items-center gap-1.5">
                    <span className={`inline-block h-1.5 w-1.5 rounded-full ${voice.listening ? 'bg-accent mic-pulse' : 'bg-emerald-400'}`} />
                    {voice.listening ? 'Listening… speak your question' : 'Online · replies in seconds'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {voice.canSpeak && (
                  <button
                    onClick={toggleVoiceReplies}
                    title={voiceReplies ? 'Turn voice replies off' : 'Turn voice replies on'}
                    aria-label={voiceReplies ? 'Turn voice replies off' : 'Turn voice replies on'}
                    className={`grid h-8 w-8 place-items-center rounded-lg transition-colors ${
                      voiceReplies ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {voiceReplies ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  </button>
                )}
                <button
                  onClick={toggleOpen}
                  aria-label="Close chat"
                  className="grid h-8 w-8 place-items-center text-white/80 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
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
              {messages.length === 1 && !loading && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => send(prompt)}
                      className="text-left text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/15 text-light/85 hover:border-accent hover:text-accent transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
              {/* Live (not-yet-final) words while the visitor is speaking. */}
              {voice.listening && (
                <div className="flex items-end gap-2 justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm px-4 py-2.5 text-sm text-muted bg-white/5 border-dashed border-accent/50 flex items-center gap-2">
                    <span className="mic-pulse inline-block h-2 w-2 shrink-0 rounded-full bg-accent" />
                    <span className="break-words">{voice.interim || 'Listening… speak your question'}</span>
                  </div>
                </div>
              )}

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

            {voice.error && (
              <p className="px-4 pb-1 shrink-0 text-[11px] font-mono text-amber-300">{voice.error}</p>
            )}

            <div className="p-3 border-t border-white/10 flex items-end gap-2 shrink-0 bg-dark">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={voice.listening ? 'Listening…' : 'Type or speak your question...'}
                rows={1}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-accent resize-none max-h-24"
              />
              {voice.supported && (
                <button
                  onClick={toggleMic}
                  title={voice.listening ? 'Stop listening' : 'Ask by voice'}
                  aria-label={voice.listening ? 'Stop listening' : 'Ask by voice'}
                  className={`shrink-0 w-10 h-10 flex items-center justify-center rounded-xl border transition-colors ${
                    voice.listening
                      ? 'bg-red-500/20 border-red-400 text-red-300'
                      : 'bg-white/5 border-white/10 text-light hover:border-accent'
                  }`}
                >
                  {voice.listening ? <MicOff size={16} className="mic-pulse" /> : <Mic size={16} />}
                </button>
              )}
              <button onClick={() => send()} disabled={loading || !input.trim()}
                className="shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-linear-to-r from-primary to-secondary text-white disabled:opacity-40">
                <Send size={16} />
              </button>
            </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/*
          Launcher — bottom-right, inside the same fixed container as the panel,
          so the pair stack vertically and never drift apart. The old curved
          "ASK ANYTHING ABOUT ME" ring was removed: it forced a 180px box around
          a 64px button, which is what kept pushing the launcher to the top of
          the screen.
        */}
        <motion.div
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          className="relative grid place-items-center mt-3"
        >
          {/*
            The launcher breathes on its own (auto zoom in / out) so a first-time
            visitor notices the assistant without being interrupted. The halo ring
            makes the zoom read as a soft "ping". Both stop once the chat is open,
            because the open panel is already the focal point.
          */}
          <button
            onClick={toggleOpen}
            title={open ? 'Close chat' : 'Chat with my AI assistant'}
            aria-label={
              open
                ? 'Close chat'
                : 'Ask anything about me — chat with my AI assistant, by typing or by voice'
            }
            className={`relative w-16 h-16 rounded-full bg-linear-to-br from-primary to-secondary text-white flex items-center justify-center shadow-lg shadow-primary/40 ${open ? '' : 'ai-pulse'}`}
          >
            {/* Expanding halo — sits behind the button, behind the content. */}
            {!open && <span aria-hidden="true" className="ai-halo" />}
            {open ? (
              <X size={24} />
            ) : (
              <>
                <SupportAvatar size={40} waving={voice.listening} />
                {/* “available now” cue */}
                <span className="support-online-dot absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full bg-emerald-400" />
              </>
            )}
          </button>
        </motion.div>
      </div>
    </>
  );
}
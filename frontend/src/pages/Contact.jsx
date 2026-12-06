import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import { Mail, Phone, MapPin, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { FaGithub, FaLinkedin, FaWhatsapp } from "react-icons/fa";
import { iconForPlatform } from "./admin/AllLinks";
import useSiteContent from '../hooks/useSiteContent';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from '../components/WhatsAppButton';

const CONTACT_DEFAULTS = {
  heading: 'Get In Touch',
  subheading: 'Based in Faridabad, Haryana — open to Full Stack Developer roles and project collaborations.',
  form_note: 'Leave your name, WhatsApp number and a short message — I usually reply within a day.',
  success_message: "Thanks! Your message is on its way — I'll get back to you shortly.",
  availability: 'Full Stack Developer · Faridabad, Haryana · +91 9569648077',
};

export default function Contact() {
  const [profile, setProfile] = useState(null);
  const [links, setLinks] = useState([]);
  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [waLink, setWaLink] = useState("");
  const content = useSiteContent('contact', CONTACT_DEFAULTS);

  useEffect(() => {
    api
      .get("/profile/")
      .then((r) => setProfile(r.data[0]))
      .catch(() => {});
    api
      .get("/links/")
      .then((r) => setLinks(r.data))
      .catch(() => {});
  }, []);

  /**
   * Submits to the backend, which stores the message and mirrors it to
   * WhatsApp. If the WhatsApp provider is not configured the response still
   * succeeds (the message is saved) and hands back a wa.me link, which we show
   * as a one-tap fallback so the visitor can always reach the owner.
   */
  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const { data } = await api.post("/contact/", form);
      setSent(true);
      setWaLink(data.whatsapp_sent ? "" : data.whatsapp_link || "");
      setForm({ name: "", phone: "", message: "" });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Sorry, the message could not be sent. Please try WhatsApp instead."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 sm:pb-12 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">{content.heading}</h1>
        <span className="headline-bar mb-3" />
        <p className="text-muted mb-4">{content.subheading}</p>
        <p className="text-sm text-accent font-mono mb-8">{content.availability}</p>

        {/* Direct WhatsApp route — fastest way to reach me. */}
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
            "Hi Kesh! I'd like to talk about a project."
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full sm:w-auto items-center justify-center gap-3 rounded-full px-5 py-3 mb-8 bg-[#25D366] text-white font-semibold shadow-lg shadow-[#25D366]/30 hover:scale-105 active:scale-95 transition-transform text-sm sm:text-base"
        >
          <FaWhatsapp size={20} className="shrink-0" />
          <span>Chat on WhatsApp — {WHATSAPP_DISPLAY}</span>
        </a>
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-light/90 min-w-0">
            <Mail className="text-accent shrink-0" size={20} />
            <span className="min-w-0 break-all">{profile?.email || 'skeshkumar918@gmail.com'}</span>
          </div>
          <div className="flex items-center gap-3 text-light/90 min-w-0">
            <Phone className="text-accent shrink-0" size={20} />
            <span>{profile?.phone || "+91 9569648077"}</span>
          </div>
          <div className="flex items-center gap-3 text-light/90 min-w-0">
            <MapPin className="text-accent shrink-0" size={20} />
            <span>{profile?.location || "Faridabad, Haryana"}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 sm:gap-4 mt-8">
          {links.length ? (
            links.map((l) => {
              const Icon = iconForPlatform(l.icon);
              return (
                <a
                  key={l.id}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  title={l.platform}
                  aria-label={l.platform}
                  className="glass rounded-full p-3 hover:text-accent transition-colors"
                >
                  <Icon size={18} />
                </a>
              );
            })
          ) : (
            <>
              <a href="https://github.com/keshkumar-tech" target="_blank" rel="noreferrer" aria-label="GitHub" className="glass rounded-full p-3 hover:text-accent">
                <FaGithub size={18} />
              </a>
              <a href="https://linkedin.com/in/kesh-kumar-2658b927a" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="glass rounded-full p-3 hover:text-accent">
                <FaLinkedin size={18} />
              </a>
            </>
          )}
        </div>
      </Reveal>

      <Reveal delay={0.15}>
        <form onSubmit={submit} className="glass rounded-2xl p-5 sm:p-8 space-y-4">
          <p className="text-muted text-sm pb-1">{content.form_note}</p>
          <input
            required
            placeholder="Your Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-accent"
          />
          <input
            required
            type="tel"
            inputMode="tel"
            placeholder="Your WhatsApp Number (e.g. +91 98765 43210)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-accent"
          />
          <textarea
            required
            rows={5}
            placeholder="Message"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform disabled:opacity-60 disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {sending ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Sending...
              </>
            ) : (
              <>Send Message</>
            )}
          </button>
          {sent && (
            <div className="rounded-xl border-green-400/30 bg-green-500/10 px-4 py-3 space-y-2">
              <p className="text-green-400 text-sm font-medium flex items-center gap-2">
                <CheckCircle2 size={16} /> {content.success_message}
              </p>
              {waLink && (
                <p className="text-muted text-xs">
                  One last tap below opens WhatsApp with your message ready to
                  send.
                </p>
              )}
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 bg-[#25D366] text-white text-sm font-bold hover:scale-105 transition-transform"
                >
                  <FaWhatsapp size={16} /> Tap here to send it on WhatsApp
                </a>
              )}
            </div>
          )}

          {error && (
            <p className="text-red-400 text-sm flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </p>
          )}
        </form>
      </Reveal>
    </div>
  );
}

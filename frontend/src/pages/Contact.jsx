import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import { Mail, Phone, MapPin } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { iconForPlatform } from "./admin/AllLinks";
import useSiteContent from '../hooks/useSiteContent';

const CONTACT_DEFAULTS = {
  heading: 'Get In Touch',
  subheading: 'Have a project in mind or just want to say hi? Reach out anytime.',
};

export default function Contact() {
  const [profile, setProfile] = useState(null);
  const [links, setLinks] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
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

  const submit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 pt-32 pb-20 grid md:grid-cols-2 gap-16">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-6">{content.heading}</h1>
        <p className="text-muted mb-8">{content.subheading}</p>
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-light/90"><Mail className="text-accent" size={20} /> {profile?.email || 'you@example.com'}</div>
          <div className="flex items-center gap-3 text-light/90">
            <Phone className="text-accent" size={20} />{" "}
            {profile?.phone || "+91 00000 00000"}
          </div>
          <div className="flex items-center gap-3 text-light/90">
            <MapPin className="text-accent" size={20} />{" "}
            {profile?.location || "India"}
          </div>
        </div>
        <div className="flex gap-4 mt-8">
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
                  className="glass rounded-full p-3 hover:text-accent transition-colors"
                >
                  <Icon size={18} />
                </a>
              );
            })
          ) : (
            <>
              <a href="#" className="glass rounded-full p-3 hover:text-accent">
                <FaGithub size={18} />
              </a>
              <a href="#" className="glass rounded-full p-3 hover:text-accent">
                <FaLinkedin size={18} />
              </a>
            </>
          )}
        </div>
      </Reveal>

      <Reveal delay={0.15}>
        <form onSubmit={submit} className="glass rounded-2xl p-8 space-y-4">
          <input
            required
            placeholder="Your Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 outline-none focus:border-accent"
          />
          <input
            required
            type="email"
            placeholder="Your Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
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
            className="w-full rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform"
          >
            Send Message
          </button>
          {sent && (
            <p className="text-accent text-sm font-mono">
              Message ready to send — connect this form to an email API/backend
              endpoint.
            </p>
          )}
        </form>
      </Reveal>
    </div>
  );
}

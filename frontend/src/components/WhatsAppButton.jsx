import { FaWhatsapp } from "react-icons/fa";

/**
 * Floating WhatsApp button pinned to the LEFT edge of the viewport.
 *
 * The AI assistant already owns the bottom-right corner, so the WhatsApp
 * shortcut sits on the left — the two never overlap and a visitor can reach
 * either one at any scroll position.
 *
 * The icon does a periodic little wiggle (see `.wa-float` in index.css) so it
 * reads as interactive, and it pauses under the cursor. A short label slides
 * out on hover (desktop only — on small screens the round icon stays compact).
 */
export const WHATSAPP_NUMBER = "919569648077";
export const WHATSAPP_DISPLAY = "+91 95696 48077";

export default function WhatsAppButton({
  number = WHATSAPP_NUMBER,
  message = "Hi Kesh! I saw your portfolio and I'd like to talk about a project.",
}) {
  const href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on WhatsApp at ${WHATSAPP_DISPLAY}`}
      title="Chat with me on WhatsApp"
      className="group fixed left-4 bottom-6 z-50 flex items-center gap-0 hover:gap-2 no-underline"
    >
      <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#25D366]/40 transition-transform duration-300 group-hover:scale-110">
        {/* Soft pulsing halo so the button is noticeable without being loud. */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#25D366]/40 animate-ping"
          style={{ animationDuration: "3s" }}
        />
        <FaWhatsapp size={28} className="wa-float relative z-10" />
      </span>

      {/* Label — hidden on small screens, revealed on hover for desktop. */}
      <span className="hidden md:block max-w-0 overflow-hidden whitespace-nowrap rounded-full bg-darkCard/90 border-white/10 px-0 py-2 text-sm font-medium text-light opacity-0 transition-all duration-300 group-hover:max-w-[10rem] group-hover:px-4 group-hover:opacity-100">
        Chat on WhatsApp
      </span>
    </a>
  );
}

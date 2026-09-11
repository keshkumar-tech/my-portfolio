import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

/**
 * Premium floating "Back" button shown on every admin screen except the
 * Dashboard home. It returns to the previously visited screen (browser
 * history), so navigating away from a page (e.g. Dashboard -> Projects)
 * lets the user step straight back to where they came from.
 */
export default function AdminBackButton() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Don't show on the dashboard home — there's nothing to go back to.
  if (pathname === "/admin" || pathname === "/admin/") return null;

  const goBack = () => {
    // If there is in-app history, go back; otherwise fall back to Dashboard.
    if (window.history.length > 1) navigate(-1);
    else navigate("/admin");
  };

  return (
    <button
      onClick={goBack}
      title="Go back"
      aria-label="Go back"
      className="group relative mb-6 inline-flex items-center gap-2.5 rounded-2xl p-[1.5px] transition-transform duration-200 hover:-translate-x-1 active:scale-95"
    >
      {/* Animated gradient border */}
      <span className="absolute inset-0 rounded-2xl bg-gradient-to-r from-primary via-secondary to-accent opacity-70 blur-[2px] group-hover:opacity-100 transition-opacity" />

      {/* Button body */}
      <span className="relative flex items-center gap-2.5 rounded-2xl bg-[#12121c]/95 backdrop-blur-xl pl-3 pr-5 py-2.5 text-sm font-semibold text-light shadow-lg shadow-black/40 group-hover:text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary text-white shadow-md shadow-primary/40 transition-transform duration-300 group-hover:-translate-x-0.5">
          <ArrowLeft size={18} strokeWidth={2.5} />
        </span>
        <span className="tracking-wide">Back</span>
      </span>
    </button>
  );
}

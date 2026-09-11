import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Drop-in replacement for <input type="password" /> that adds an eye icon on
 * the right side. Clicking the icon toggles between hidden and visible text.
 * Any extra props (value, onChange, className, placeholder, required, ...) are
 * forwarded straight to the underlying <input>.
 */
export default function PasswordInput({
  className = "",
  wrapperClassName = "",
  ...props
}) {
  const [show, setShow] = useState(false);

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        {...props}
        type={show ? "text" : "password"}
        className={`${className} pr-11`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        title={show ? "Hide password" : "Show password"}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-light/50 hover:text-accent transition-colors"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

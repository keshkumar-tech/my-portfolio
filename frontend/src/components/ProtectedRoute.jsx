import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loggingOutRef } = useAuth();
  /**
   * An explicit logout sends the visitor to the public home page, not to the
   * login screen. While a logout is in flight the redirect below is suppressed
   * — AuthContext.logout has already navigated to /, so rendering nothing for
   * this one tick lets the home page settle instead of bouncing via /login.
   *
   * The flag is a ref, read synchronously here: a state flag was committed too
   * late (batched with the navigation) and this render still redirected.
   */
  //
  // `replace` matters: without it the protected URL stays in the history and a
  // back-press would bounce the visitor straight back into /admin.
  if (loggingOutRef?.current) return <Navigate to="/" replace />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/admin" replace />;
  return children;
}

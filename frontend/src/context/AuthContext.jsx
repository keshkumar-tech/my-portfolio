import { createContext, useContext, useRef, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  // Read SYNCHRONOUSLY by <ProtectedRoute> during the render that follows an
  // explicit logout. A ref is used rather than state on purpose: state updates
  // are batched with the navigation, so the protected route re-rendered (and
  // redirected to /login) before the flag had been committed.
  const loggingOutRef = useRef(false);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login/', { email, password });
    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  /**
   * Ends the session and returns to the PUBLIC home page (not /login).
   *
   * Three things have to happen in this order, and getting it wrong is exactly
   * what sent people to the login screen:
   *
   *   1. Raise `loggingOut`. <ProtectedRoute> reads this and, while it is true,
   *      stops rendering its <Navigate to="/login"> — without this, clearing the
   *      token makes the still-mounted protected route redirect immediately.
   *   2. Navigate to / with replace, so /admin leaves the tree (and history).
   *   3. Only then drop the tokens and the user object.
   *
   * `loggingOut` is lowered on the next tick, once the route change has
   * committed and /admin is no longer mounted to redirect from.
   */
  const logout = () => {
    // Raised first, and read synchronously by <ProtectedRoute>, which then
    // redirects to the HOME page instead of /login for this one tick.
    loggingOutRef.current = true;

    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    setUser(null);

    // Released on the next tick, once the route change above has committed and
    // /admin is no longer mounted to redirect from.
    setTimeout(() => {
      loggingOutRef.current = false;
    }, 0);
  };

  const isAuthenticated = !!localStorage.getItem('access_token');
  const isViewer = user?.role === 'viewer';
  const isAdmin = isAuthenticated && !isViewer;

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated, isViewer, isAdmin, loggingOutRef }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

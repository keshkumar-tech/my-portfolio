import { http } from "./client";
import { tokenStorage } from "./tokenStorage";
import type { LoginResponse, Profile } from "../types";

/**
 * Authentication API — talks to the EXISTING Django endpoints:
 *   POST /auth/login/            { email, password }
 *   POST /auth/refresh/          { refresh }
 *   POST /auth/forgot-password/  { email }
 *   POST /auth/reset-password/   { email, code, new_password }
 *   GET  /auth/me/               profile of the signed-in user
 *   POST /auth/change-password/  { current_password, new_password }
 */
export const authApi = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const data = await http.post<LoginResponse>("/auth/login/", {
      email: email.trim(),
      password,
    });
    // Persist credentials in the Android Keystore before returning.
    await tokenStorage.save(data.access, data.refresh);
    return data;
  },

  logout(): Promise<void> {
    return tokenStorage.clear();
  },

  me(): Promise<Profile> {
    return http.get<Profile>("/auth/me/");
  },

  requestPasswordReset(email: string): Promise<{ detail: string }> {
    return http.post<{ detail: string }>("/auth/forgot-password/", {
      email: email.trim(),
    });
  },

  resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<{ detail: string }> {
    return http.post<{ detail: string }>("/auth/reset-password/", {
      email: email.trim(),
      code: code.trim(),
      new_password: newPassword,
    });
  },

  changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<{ detail: string }> {
    return http.post<{ detail: string }>("/auth/change-password/", {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },
};

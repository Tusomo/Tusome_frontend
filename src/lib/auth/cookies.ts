/** Cookie names and options for the JWT-in-httpOnly-cookie BFF session. */

export const ACCESS_COOKIE = "sr_access";
export const REFRESH_COOKIE = "sr_refresh";

export const ACCESS_MAX_AGE = 60 * 15; // mirrors JWT_ACCESS_MINUTES
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7; // mirrors JWT_REFRESH_DAYS

export const baseCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export type AuthCookie = {
  name: string;
  value: string;
  maxAge: number;
};

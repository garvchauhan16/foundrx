// Minimal OAuth 2.0 "authorization code" client for Google and GitHub. No extra dependencies (uses Node's fetch).
import { config } from "../config.js";

const TIMEOUT = () => AbortSignal.timeout(10_000);

export const PROVIDERS = {
  google: {
    label: "Google",
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scope: "openid email profile",
    extraAuthParams: { prompt: "select_account" },
    async profile(accessToken) {
      const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: TIMEOUT(),
      });
      if (!res.ok) throw new Error(`Google userinfo failed (${res.status})`);
      const p = await res.json();
      return { id: String(p.sub), email: p.email_verified ? p.email : null, name: p.name || "" };
    },
  },
  github: {
    label: "GitHub",
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scope: "read:user user:email",
    extraAuthParams: {},
    async profile(accessToken) {
      const headers = { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json", "User-Agent": "foundrx" };
      const userRes = await fetch("https://api.github.com/user", { headers, signal: TIMEOUT() });
      if (!userRes.ok) throw new Error(`GitHub user failed (${userRes.status})`);
      const p = await userRes.json();
      // The public profile email can be empty or unverified, so ask for the verified primary one.
      let email = null;
      const mailRes = await fetch("https://api.github.com/user/emails", { headers, signal: TIMEOUT() });
      if (mailRes.ok) {
        const list = await mailRes.json();
        email = (list.find((e) => e.primary && e.verified) || list.find((e) => e.verified))?.email ?? null;
      }
      return { id: String(p.id), email, name: p.name || p.login || "" };
    },
  },
};

export const isConfigured = (provider) => Boolean(config.oauth[provider]?.clientId && config.oauth[provider]?.clientSecret);
export const callbackUrl = (provider) => `${config.appUrl}/api/auth/oauth/${provider}/callback`;

export function authorizeUrl(provider, state) {
  const p = PROVIDERS[provider];
  const params = new URLSearchParams({
    client_id: config.oauth[provider].clientId,
    redirect_uri: callbackUrl(provider),
    response_type: "code",
    scope: p.scope,
    state,
    ...p.extraAuthParams,
  });
  return `${p.authorizeUrl}?${params}`;
}

/** Trade the one-time code for an access token, then read the user's profile. */
export async function fetchProfile(provider, code) {
  const p = PROVIDERS[provider];
  const res = await fetch(p.tokenUrl, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.oauth[provider].clientId,
      client_secret: config.oauth[provider].clientSecret,
      code,
      redirect_uri: callbackUrl(provider),
      grant_type: "authorization_code",
    }),
    signal: TIMEOUT(),
  });
  const token = await res.json().catch(() => ({}));
  if (!res.ok || !token.access_token) throw new Error(`Token exchange failed: ${token.error || res.status}`);
  return p.profile(token.access_token);
}

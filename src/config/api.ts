// ── API endpoint ──────────────────────────────────────────────────────────────
// TUNNEL MODE (current): public Cloudflare tunnel to the Laravel server.
// Works from any network — phone doesn't need to reach the PC directly.
// NOTE: this URL changes every time cloudflared restarts. Get the new one from
// the cloudflared terminal output and paste it here.
export const API_BASE_URL = "https://avenue-venues-code-pretty.trycloudflare.com/api";

// LAN MODE (alternative — faster, but phone must reach the PC directly):
// export const API_BASE_URL = "http://192.168.1.13:8001/api";

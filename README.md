# PRISM Mobile Companion

An Expo/React Native client for the PRISM campus procurement system. It connects to the existing Laravel API rather than maintaining an independent procurement database.

**Scope:** mobile companion project. The main PRISM web system is used by our university's Procurement Office; that does not establish a separate production rollout of this mobile client.

[PRISM case study](https://portfolio-two-flame-45.vercel.app/#project-prism/walkthrough/case-study.md) · [Companion project details](https://portfolio-two-flame-45.vercel.app/#project-prism-mobile)

## Application areas

- Sign-in and authenticated navigation
- Budget proposals and purchase requests
- Document tracking and signature screens
- Market-scoping interface
- Reports and notifications

Available actions depend on the connected backend, account permissions, device support, and configuration.

## Stack

Expo SDK 54, React Native 0.81, React 19, TypeScript, and Expo Router. The project also uses Expo SecureStore, Camera, Image Picker, and Notifications.

## Run locally

1. Install a Node.js version supported by Expo SDK 54 and install the locked dependencies:

   ```bash
   npm ci
   ```

2. Set `API_BASE_URL` in [`src/config/api.ts`](src/config/api.ts) to your reachable PRISM API base URL, including `/api`.

   The checked-in temporary tunnel address is an example from development, not a permanent service endpoint. On a physical phone, `localhost` refers to the phone itself; use a reachable development-server address.

3. Start the app:

   ```bash
   npx expo start
   ```

   Use `npm run android`, `npm run ios`, or `npm run web` for the intended target. iOS simulator use requires macOS. Use an appropriate development build when the selected native feature is unavailable in Expo Go.

4. Sign in with an authorized account on your test PRISM backend and verify the role-specific screens.

## Notifications

Remote push requires compatible device/build support, permission, Expo/EAS project configuration, and the backend push-token endpoint. Source code for a notification screen alone is not proof that remote delivery is configured.

## Repository map

| Path | Purpose |
| --- | --- |
| `app/` | File-based routes and application screens |
| `src/config/api.ts` | Backend base URL |
| `src/` | Supporting application code |
| `components/` | Reusable interface components |
| `assets/` | Images and bundled assets |

## Check the source

```bash
npm run lint
```

Do not run `reset-project` as a setup step: it is the starter-template reset utility. Backend credentials and third-party service secrets belong on the server, not in the mobile bundle.

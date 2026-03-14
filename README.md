# Copilot Chat – React SPA with Microsoft Login & Copilot Studio

Single-page app that requires **Microsoft login**, then shows a full-screen chat UI with an embedded **Microsoft Copilot Studio** agent.

## Tech stack

- **React** + **TypeScript** + **Vite**
- **TailwindCSS**
- **MSAL** for Microsoft login
- **Bot Framework Web Chat** (CDN) for the Copilot embed

## Prerequisites

- Node.js 18+
- A **Microsoft Entra (Azure AD)** app registration for sign-in
- A **Copilot Studio** agent

---

## 1. Configure Microsoft login

1. In [Azure Portal](https://portal.azure.com), go to **Microsoft Entra ID** → **App registrations** → **New registration**.
2. Set **Redirect URI** to **Single-page application** and value `http://localhost:5173` (add production URL when you deploy).
3. Copy **Application (client) ID** → `VITE_CLIENT_ID` and **Directory (tenant) ID** → `VITE_TENANT_ID`.
4. Under **API permissions**, add **Microsoft Graph** → **Delegated** → **User.Read**.

---

## 2. Copilot token (VITE_COPILOT_TOKEN)

You do **not** get “Channels → Web app → Get embed code” when your agent uses authentication or secured access. Use one of these approaches instead.

### Option A – Secured access (recommended when you’re not using “No authentication”)

When your agent has **Web channel security** enabled (or you don’t use “No authentication”), there is no public embed token URL. You use a **Direct Line secret** and a small **token proxy server** so the secret never goes to the browser.

1. In **Copilot Studio**, open your agent → **Settings** → **Security** → **Web channel security**.
2. Enable **Require secured access** if you want only your app to connect.
3. Under **Secret 1** or **Secret 2**, select **Copy** (or the visibility icon to reveal, then copy).  
   Do **not** put this secret in the frontend or in any client-visible code.
4. In the project root, add to `.env`:
   ```env
   DIRECT_LINE_SECRET=paste-your-secret-here
   TOKEN_SERVER_PORT=3001
   ```
5. Run both the token server and the app with:
   ```bash
   npm start
   ```
6. In `.env`, set the app to use the **relative** token URL (so Vite proxies it and Direct Line – avoids CORS):
   ```env
   VITE_COPILOT_TOKEN=/api/token
   ```

The Vite dev server proxies `/api/token` to the token server and `/v3/directline` to Microsoft’s Direct Line API, so the browser only talks to your app origin. For production, host the token server securely and set `VITE_COPILOT_TOKEN` to that full URL (and consider proxying Direct Line in your backend if needed).

### Agent authentication and workflows

If you set the agent to **No authentication**, the Web channel works, but **workflows** that rely on the user’s identity (e.g. Power Automate, Microsoft Graph, APIs using `System.User.AccessToken`) may stop working, because the agent no longer has an authenticated user context.

**To keep authentication and workflows working**, use **Single Sign-On (SSO)** on the **Custom Website** channel so the agent still has Microsoft Entra authentication while your app passes the user’s token:

1. **Microsoft docs:** [Configure single sign-on with Microsoft Entra ID](https://learn.microsoft.com/en-us/microsoft-copilot-studio/configure-sso).
2. **Summary:**
   - You need **two** Azure AD app registrations: one for the **agent** (authentication app) and one for your **website** (canvas app).
   - In Copilot Studio: **Settings** → **Security** → **Authentication** → set **Token exchange URL (required for SSO)** to the scope from your auth app’s “Expose an API”.
   - Use the **Custom Website** channel (not the generic Web/Direct Line embed). The [Copilot Studio SSO sample](https://github.com/microsoft/CopilotStudioSamples/tree/main/SSOSamples/SSOwithEntraID) shows how to get a token from MSAL and pass it so the agent receives the user’s identity and workflows (e.g. `System.User.AccessToken`) work.
3. **This app:** The current repo uses the Direct Line + token server pattern. To use SSO with authentication and workflows, you would need to integrate the [SSO sample pattern](https://github.com/microsoft/CopilotStudioSamples/tree/main/SSOSamples/SSOwithEntraID) (token exchange when the bot sends an OAuth card) and use the agent’s token endpoint from **Channels** → **Mobile app** (or Custom website), with the canvas app registration and redirect URIs pointing at your app.

**If you don’t need workflows to run as the user:** Set the agent to **No authentication**. The app still signs users in with MSAL and sends **userId** and **username** to the agent; only the agent’s own auth (and thus `System.User.AccessToken` / workflow identity) is off.

#### Why connectors (Excel, SharePoint, etc.) work in “Test your agent” but not in the custom app

In **Test your agent**, the conversation runs with **your** signed-in identity. Connector actions (e.g. “List rows present in a table” for Excel) use that user’s permissions and connections, so they succeed.

In the **custom app** with **No authentication**, the conversation has **no authenticated user**. Connectors that run “as the user” or use user-based connections have no identity to use, so they fail or return no data. The agent still replies, but it cannot call the Excel/SharePoint connector successfully. Enabling **SSO** (above) passes the signed-in user’s token to the agent so connectors run in the user’s context and work as in Test.

### Option B – No authentication (embed code)

Only if your agent is set to **No authentication** (Settings → Security → Authentication):

1. In Copilot Studio, go to **Channels** → **Web app** (or Demo website).
2. Use **Get embed code** and copy the **token endpoint URL** from the snippet (e.g. `https://...powervirtualagents.../token?api-version=...`).
3. In `.env`:
   ```env
   VITE_COPILOT_TOKEN=https://your-copied-token-endpoint-url
   ```
   You do **not** need the token server for this option.

### Testing with another agent (No authentication)

To verify the app end-to-end without auth issues, use a **second** Copilot Studio agent with **No authentication**:

1. Create a new agent (or use an existing one) and set **Settings** → **Security** → **Authentication** → **No authentication**.
2. **Option B (simplest):** **Channels** → **Web app** → **Get embed code** → copy the **token endpoint URL** into `.env`:
   ```env
   VITE_COPILOT_TOKEN=https://...powervirtualagents.../token?api-version=...
   ```
   Run `npm run dev` (no token server needed).
3. **Option A (token server):** **Settings** → **Security** → **Web channel security** → copy **Secret 1** (or 2) into `.env` as `DIRECT_LINE_SECRET`, and set `VITE_COPILOT_TOKEN=/api/token`. Run `npm start`.

Then open the app, sign in with Microsoft, and chat with the test agent.

---

## 3. Run the app locally

**If using Option A (token server):**

```bash
npm install
npm start
```

This runs both the token server and the React app in one terminal. Or run them separately: `npm run token-server` in one terminal and `npm run dev` in another.

**If using Option B (embed token URL only):**

```bash
npm install
npm run dev
```

Open the dev URL (e.g. `http://localhost:5173`), sign in with Microsoft, and use the chat. The logged-in user’s **email** and **display name** are sent to the agent.

---

## Project structure

```text
src/
  auth/           MSAL config and provider
  components/     Header, ChatWindow (Web Chat + token fetch)
  pages/          LoginPage, ChatPage
server/
  token-server.mjs   Token proxy for Direct Line secret (Option A)
```

## Environment variables (.env)

| Variable               | Description |
|------------------------|-------------|
| `VITE_CLIENT_ID`       | Azure AD app (client) ID |
| `VITE_TENANT_ID`      | Azure AD directory (tenant) ID |
| `VITE_COPILOT_TOKEN`  | Token URL: either `http://localhost:3001/api/token` (Option A) or the embed token endpoint (Option B) |
| `DIRECT_LINE_SECRET`  | Only for Option A: from Copilot Studio → Settings → Security → Web channel security |
| `TOKEN_SERVER_PORT`   | Optional; default `3001` for the token server |

After changing `.env`, restart the dev server (and the token server if you use Option A).

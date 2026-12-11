/**
 * "Continue with Google Workspace": Google Identity Services, authorization-code flow in a popup.
 * The popup returns a one-time code (never a token) that the backend swaps with its client secret.
 * `hd` asks Google to offer only accounts of our Workspace domain; the backend enforces it.
 */

interface CodeResponse {
  code?: string;
  state?: string;
  error?: string;
  error_description?: string;
}

interface CodeClient {
  requestCode(): void;
}

interface GoogleOAuth2 {
  initCodeClient(config: {
    client_id: string;
    scope: string;
    ux_mode: "popup";
    hd?: string;
    state: string;
    select_account?: boolean;
    callback: (response: CodeResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }): CodeClient;
}

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } };
  }
}

const GIS_SRC = "https://accounts.google.com/gsi/client";
let loading: Promise<GoogleOAuth2> | null = null;

function loadGis(): Promise<GoogleOAuth2> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  loading ??= new Promise<GoogleOAuth2>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      const oauth2 = window.google?.accounts?.oauth2;
      if (oauth2) resolve(oauth2);
      else reject(new Error("Google sign-in did not load."));
    };
    script.onerror = () => {
      loading = null;
      reject(new Error("Could not reach Google. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Opens Google's account picker and resolves with the one-time authorization code. */
export async function requestGoogleWorkspaceCode(clientId: string, hostedDomain: string): Promise<string> {
  const oauth2 = await loadGis();
  const state = crypto.randomUUID();
  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initCodeClient({
      client_id: clientId,
      scope: "openid email profile",
      ux_mode: "popup",
      hd: hostedDomain,
      state,
      select_account: true,
      callback: (response) => {
        if (response.error || !response.code) {
          reject(new Error(response.error === "access_denied" ? "Google sign-in was cancelled." : "Google sign-in did not complete."));
          return;
        }
        // CSRF: the answer must belong to the request this tab made
        if (response.state !== state) {
          reject(new Error("Google sign-in did not complete. Try again."));
          return;
        }
        resolve(response.code);
      },
      error_callback: (error) => {
        reject(
          new Error(
            error.type === "popup_closed"
              ? "Google sign-in was cancelled."
              : error.type === "popup_failed_to_open"
                ? "Allow pop-ups for this site to continue with Google."
                : "Google sign-in did not complete."
          )
        );
      },
    });
    client.requestCode();
  });
}

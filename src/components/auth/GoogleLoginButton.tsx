import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { DASHBOARD } from "../../utils/route.constants";
import { getErrorMessage } from "../../utils/error";

/**
 * Google OAuth Client ID. Set `VITE_GOOGLE_CLIENT_ID` in the root `.env` to
 * enable the real Google sign-in button. Until then a styled, disabled
 * fallback is rendered so the page never looks broken.
 */
const GOOGLE_CLIENT_ID: string | undefined = import.meta.env
  .VITE_GOOGLE_CLIENT_ID as string | undefined;

// Minimal typing for the Google Identity Services global
interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: {
      credential?: string;
      error?: string;
    }) => void;
  }) => void;
  renderButton: (
    element: HTMLElement | null,
    options: Record<string, unknown>
  ) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

// Single shared promise so the GIS script is only injected once
let gsiScriptPromise: Promise<void> | null = null;

function loadGsiScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();

  if (!gsiScriptPromise) {
    gsiScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gsiScriptPromise = null;
        reject(new Error("Failed to load Google sign-in"));
      };
      document.head.appendChild(script);
    });
  }

  return gsiScriptPromise;
}

const GoogleIcon = () => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
    />
  </svg>
);

export default function GoogleLoginButton() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { googleLogin } = useAuth();
  const navigate = useNavigate();

  const handleCredential = useCallback(
    async (credential: string) => {
      setIsSubmitting(true);
      try {
        await googleLogin(credential);
        navigate(DASHBOARD);
      } catch (err) {
        setLoadError(
          getErrorMessage(err, "Google sign-in failed. Please try again.")
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [googleLogin, navigate]
  );

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    let cancelled = false;

    loadGsiScript()
      .then(() => {
        if (cancelled || !containerRef.current) return;

        window.google!.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.error) {
              setLoadError("Google sign-in was cancelled or could not complete.");
              return;
            }
            if (response.credential) {
              void handleCredential(response.credential);
            }
          },
        });

        window.google!.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "left",
          width: 320,
        });

        // Stretch the Google iframe to fill the card width for a cleaner look
        window.setTimeout(() => {
          const iframe = containerRef.current?.querySelector("iframe");
          if (iframe) iframe.style.width = "100%";
        }, 100);

        setIsReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Couldn't load Google sign-in. Please try again later.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [handleCredential]);

  // Graceful fallback: no client ID configured yet
  if (!GOOGLE_CLIENT_ID) {
    return (
      <div>
        <button
          type="button"
          disabled
          title="Configure VITE_GOOGLE_CLIENT_ID to enable"
          className="flex w-full cursor-not-allowed items-center justify-center gap-3 rounded-full border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-500 shadow-sm"
        >
          <GoogleIcon />
          Continue with Google
        </button>
        <p className="mt-3 text-center text-xs text-gray-400">
          Google sign-in coming soon — set your free{" "}
          <code className="rounded bg-gray-100 px-1 py-0.5 font-mono">
            VITE_GOOGLE_CLIENT_ID
          </code>{" "}
          to enable it.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        ref={containerRef}
        className={`flex justify-center transition-opacity duration-300 ${
          isReady ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden={!isReady}
      />
      {isSubmitting && (
        <p className="mt-2 flex items-center justify-center gap-2 text-sm text-gray-500">
          <svg
            className="h-4 w-4 animate-spin text-primary-600"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          Signing in with Google…
        </p>
      )}
      {loadError && (
        <p className="mt-2 text-center text-sm text-red-600">{loadError}</p>
      )}
    </div>
  );
}

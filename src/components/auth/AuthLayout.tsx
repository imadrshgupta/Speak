import type { ReactNode } from "react";

interface AuthLayoutProps {
  /** Heading shown on mobile (the branding panel carries the desktop heading) */
  title: string;
  /** Subtitle shown on mobile */
  subtitle: string;
  /** Card contents (Google button, form, etc.) */
  children: ReactNode;
  /** Optional bottom-of-card footer, e.g. "Don't have an account? Sign up" */
  footer?: ReactNode;
}

const FEATURES = [
  {
    icon: "M8 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
    title: "AI-powered feedback",
    description:
      "Grammar, vocabulary, fluency & confidence scores after every session.",
  },
  {
    icon: "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
    title: "Real conversation practice",
    description:
      "Record your speech on curated topics and improve out loud, not just in your head.",
  },
  {
    icon: "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
    title: "Track your progress",
    description:
      "Watch your scores climb across sessions on your personal dashboard.",
  },
];

const SPEECH_CARDS = [
  { text: "Hello! I'd like to order a coffee, please.", delay: "animate-float" },
  {
    text: "My favorite hobby is reading science fiction.",
    delay: "animate-float-delayed",
  },
];

const LOGO_PATH =
  "M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z";

/** Circular microphone logo mark */
function LogoMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d={LOGO_PATH}
      />
    </svg>
  );
}

/**
 * AuthLayout — split-screen shell used by the login and register pages.
 *
 * - Left: gradient branding panel (desktop only) with features + floating
 *   speech-bubble cards.
 * - Right: mobile heading + white card containing `children`, plus an
 *   optional `footer` link line.
 */
export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* ─── Branding panel (desktop) ─────────────────────────────── */}
      <aside className="relative hidden w-[45%] flex-col justify-between overflow-hidden bg-gradient-to-br from-primary-800 via-primary-600 to-blue-500 p-12 text-white lg:flex">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-blue-400/20 blur-3xl" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 shadow-lg backdrop-blur">
            <LogoMark />
          </div>
          <span className="text-xl font-bold tracking-tight">SpeakAI</span>
        </div>

        {/* Headline + features */}
        <div className="relative space-y-10">
          <div>
            <h1 className="text-4xl font-bold leading-tight">
              Speak with confidence.
              <br />
              <span className="text-primary-100">
                Get instant AI feedback.
              </span>
            </h1>
            <p className="mt-4 max-w-md text-primary-100/90">
              Practice real conversations and receive personalized feedback on
              your fluency, grammar, and pronunciation — anywhere, anytime.
            </p>
          </div>

          <ul className="space-y-5">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex items-start gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 shadow backdrop-blur">
                  <svg
                    className="h-5 w-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d={feature.icon}
                    />
                  </svg>
                </span>
                <span>
                  <p className="font-semibold">{feature.title}</p>
                  <p className="mt-0.5 text-sm text-primary-100/80">
                    {feature.description}
                  </p>
                </span>
              </li>
            ))}
          </ul>

          {/* Floating speech bubbles */}
          <div className="relative h-44">
            <div className={`absolute right-0 top-0 ${SPEECH_CARDS[0].delay}`}>
              <div className="max-w-[280px] rounded-2xl rounded-tr-sm bg-white/95 px-4 py-3 shadow-xl">
                <p className="text-sm font-medium text-gray-800">
                  {SPEECH_CARDS[0].text}
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-600">
                  ★ Fluency 92% · Grammar 88%
                </p>
              </div>
            </div>
            <div className={`absolute bottom-0 left-0 ${SPEECH_CARDS[1].delay}`}>
              <div className="max-w-[300px] rounded-2xl rounded-tl-sm bg-white/95 px-4 py-3 shadow-xl">
                <p className="text-sm font-medium text-gray-800">
                  {SPEECH_CARDS[1].text}
                </p>
                <p className="mt-1 text-xs font-semibold text-primary-600">
                  Great vocabulary! Consider a natural pause here. 💡
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative text-sm text-primary-200/80">
          © 2026 SpeakAI — Practice makes fluent.
        </p>
      </aside>

      {/* ─── Form panel ───────────────────────────────────────────── */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md animate-slide-up">
          {/* Mobile logo */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-600 to-blue-500 shadow-lg shadow-primary-200">
              <LogoMark className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <p className="mt-1 text-gray-500">{subtitle}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-xl shadow-gray-200/60">
            {children}
          </div>

          {footer && (
            <p className="mt-6 text-center text-sm text-gray-500">{footer}</p>
          )}
        </div>
      </main>
    </div>
  );
}

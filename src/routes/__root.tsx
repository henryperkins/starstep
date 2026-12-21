import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import appCss from "../styles.css?url";
import typography from "../components/game/typography.css?url";
import { productionHero } from "@/game/art/production-hero";

const APP_NAME = "STARSTEP";

export const Route = createRootRoute({
  head: ({ match }) => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { title: APP_NAME },
      { name: "description", content: "Jump, dive, and bring the crests home." },
      { name: "theme-color", content: "#79c6ef" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      // On a plain M3 visit the courier is known before any JS executes.
      // Leave explicit comparisons to the client so Before never downloads
      // an unselected actor, even when two URLs share the same document.
      ...(import.meta.env.VITE_STARSTEP_ENTRY === "integrated" &&
          !["p5", "compare", "view", "p4-load"].some(k => Object.hasOwn(match.search, k))
        ? [{ rel: "preload", as: "fetch", href: productionHero.url, crossOrigin: "anonymous" as const }]
        : []),
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      ...(import.meta.env.VITE_STARSTEP_ENTRY === "integrated" &&
          Reflect.get(match.search, "p5-fonts") !== "before"
        ? [{ rel: "stylesheet", href: typography }]
        : [
            { rel: "preconnect", href: "https://fonts.googleapis.com" },
            { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" as const },
            {
              rel: "stylesheet",
              href: "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700&family=Outfit:wght@400;500;600;700&display=swap",
            },
          ]),
    ],
  }),
  component: () => (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});

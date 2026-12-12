import type { BetterAuthPlugin } from "better-auth";
import { genericOAuth, type GenericOAuthOptions } from "better-auth/plugins/generic-oauth";

/** Keep the broker's registered URLs and existing account IDs across Better Auth 1.7. */
export function brokerOAuth({ config }: GenericOAuthOptions) {
  const ids = new Set(config.map((c) => c.providerId));
  const oauth = genericOAuth({
    config: config.map((c) => ({
      ...c,
      // The broker uses static endpoints. Without discovery 1.7 reads only "id".
      accountSubject: ({ profile: { id, sub } }) => (id == null || id === "" ? (sub ?? "") : id),
    })),
  });

  return {
    ...oauth,
    async init(ctx) {
      const result = await oauth.init(ctx);
      for (const provider of result.context.socialProviders) {
        if (!ids.has(provider.id)) continue;
        provider.callbackPath = `/oauth2/callback/${provider.id}`;
        // The old broker flow took its upstream and prompt only from our configuration.
        const authorize = provider.createAuthorizationURL.bind(provider);
        provider.createAuthorizationURL = (data) =>
          authorize({ ...data, additionalParams: undefined, loginHint: undefined });
      }
      return result;
    },
    // Hand the original request to the standard callback, including its state and cookies.
    async onRequest(request, ctx) {
      const url = new URL(request.url);
      const base = new URL(ctx.baseURL).pathname;
      for (const id of ids) {
        if (url.pathname !== `${base}/oauth2/callback/${id}`) continue;
        url.pathname = `${base}/callback/${id}`;
        return { request: new Request(url, request) };
      }
    },
  } satisfies BetterAuthPlugin;
}

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { betterAuth } from "better-auth";
import { brokerOAuth } from "../src/lib/auth/broker-oauth.ts";

// Exercise Better Auth with an in-memory database and a local stand-in for the upstream broker.
const origin = "https://app.example.test";
const back = origin + "/auth/popup?done=1";
const provider = "grok-google";
const redirect = origin + "/api/auth/oauth2/callback/" + provider;

function fixture(profile) {
  const config = [
    {
      providerId: provider,
      clientId: "fixture",
      clientSecret: randomBytes(32).toString("hex"),
      authorizationUrl: "https://broker.example.test/authorize",
      authorizationUrlParams: { idp: "google", prompt: "login" },
      getToken: async ({ redirectURI, codeVerifier }) => {
        assert.equal(redirectURI, redirect);
        assert.ok(codeVerifier);
        return { accessToken: "fixture" };
      },
      getUserInfo: async () => ({ name: "Test", email: "test@example.test", ...profile }),
    },
  ];
  return betterAuth({
    baseURL: origin,
    secret: randomBytes(32).toString("hex"),
    plugins: [brokerOAuth({ config })],
  });
}

test("social sign-in uses the registered broker callback in both directions", async () => {
  const auth = fixture({ sub: "subject-1" });
  const start = await auth.api.signInSocial({
    body: { provider, callbackURL: back, disableRedirect: true },
    asResponse: true,
  });
  assert.equal(start.status, 200);
  const params = new URL((await start.json()).url).searchParams;
  assert.equal(params.get("redirect_uri"), redirect);
  assert.equal(params.get("idp"), "google");
  assert.equal(params.get("prompt"), "login");
  assert.equal(params.get("code_challenge_method"), "S256");
  const cookie = start.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const callback = new URL(redirect);
  callback.searchParams.set("state", params.get("state"));
  callback.searchParams.set("code", "fixture");
  const result = await auth.handler(new Request(callback, { headers: { cookie } }));
  assert.equal(result.status, 302);
  assert.equal(result.headers.get("location"), back);
  const { adapter } = await auth.$context;
  const accounts = await adapter.findMany({ model: "account" });
  assert.deepEqual(
    accounts.map((a) => [a.providerId, a.accountId]),
    [[provider, "subject-1"]],
  );
});

test("existing broker identities keep id precedence and accept sub for OIDC profiles", async () => {
  const { socialProviders } = await fixture({}).$context;
  const { accountSubject } = socialProviders.find((p) => p.id === provider);
  assert.equal(await accountSubject({ profile: { id: "old", sub: "new" } }), "old");
  assert.equal(await accountSubject({ profile: { sub: "subject" } }), "subject");
  assert.equal(await accountSubject({ profile: { email: "test@example.test" } }), "");
});

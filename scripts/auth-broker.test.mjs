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

function cookies(response) {
  return response.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}

const conflictingHints = {
  provider,
  callbackURL: back,
  disableRedirect: true,
  additionalParams: { idp: "other", prompt: "none" },
  loginHint: "other@example.test",
};

function checkBrokerSettings(url) {
  const params = new URL(url).searchParams;
  assert.deepEqual(params.getAll("idp"), ["google"]);
  assert.deepEqual(params.getAll("prompt"), ["login"]);
  assert.equal(params.has("login_hint"), false);
  assert.equal(params.get("redirect_uri"), redirect);
  assert.ok(params.get("state"));
  assert.equal(params.get("code_challenge_method"), "S256");
}

test("sign-in cannot override the broker's upstream or login prompt", async () => {
  const auth = fixture({ sub: "subject-1" });
  const { url } = await auth.api.signInSocial({ body: conflictingHints });
  checkBrokerSettings(url);
});

async function completeSignIn(auth) {
  const start = await auth.api.signInSocial({
    body: {
      provider,
      callbackURL: back,
      errorCallbackURL: back + "&auth_error=1",
      disableRedirect: true,
    },
    asResponse: true,
  });
  assert.equal(start.status, 200);
  const { url } = await start.json();
  checkBrokerSettings(url);
  const params = new URL(url).searchParams;
  const cookie = cookies(start);
  const callback = new URL(redirect);
  callback.searchParams.set("state", params.get("state"));
  callback.searchParams.set("code", "fixture");
  const result = await auth.handler(new Request(callback, { headers: { cookie } }));
  assert.equal(result.status, 302);
  return result;
}

test("missing broker subjects fail before an account or session is created", async () => {
  const auth = fixture({});
  const result = await completeSignIn(auth);
  const location = new URL(result.headers.get("location"));
  assert.equal(location.pathname, "/auth/popup");
  assert.equal(location.searchParams.get("auth_error"), "1");
  assert.deepEqual(location.searchParams.getAll("error"), ["unable_to_get_user_info"]);
  const { adapter } = await auth.$context;
  for (const model of ["user", "account", "session"]) {
    assert.deepEqual(await adapter.findMany({ model }), []);
  }
});

test("social sign-in preserves the registered callback and linking keeps broker settings", async () => {
  const auth = fixture({ sub: "subject-1" });
  const result = await completeSignIn(auth);
  assert.equal(result.headers.get("location"), back);
  const { adapter } = await auth.$context;
  const accounts = await adapter.findMany({ model: "account" });
  assert.deepEqual(
    accounts.map((a) => [a.providerId, a.accountId]),
    [[provider, "subject-1"]],
  );
  const link = await auth.api.linkSocialAccount({
    headers: { cookie: cookies(result) },
    body: conflictingHints,
  });
  checkBrokerSettings(link.url);
});

test("existing broker identities keep id precedence and accept sub for OIDC profiles", async () => {
  const { socialProviders } = await fixture({}).$context;
  const { accountSubject } = socialProviders.find((p) => p.id === provider);
  assert.equal(await accountSubject({ profile: { id: "old", sub: "new" } }), "old");
  assert.equal(await accountSubject({ profile: { sub: "subject" } }), "subject");
  assert.equal(await accountSubject({ profile: { email: "test@example.test" } }), "");
});

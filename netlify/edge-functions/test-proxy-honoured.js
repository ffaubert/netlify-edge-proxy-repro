// Does fetch actually USE the proxy of a Deno.createHttpClient client?
// The client points at an unreachable proxy (10.255.255.1:9, a non-routable address).
// If the client is honoured, the proxied fetch must FAIL (timeout / connect error).
// If it comes back 200 with the same IP as the unproxied control, the client was ignored
// and the request left directly from the edge node.
const ECHO_URL = "https://api.ipify.org/?format=json";
const DEAD_PROXY_URL = "http://10.255.255.1:9";

async function attempt(label, run) {
  const startedAt = Date.now();
  try {
    const response = await run();
    return { label, ms: Date.now() - startedAt, status: response.status, body: (await response.text()).slice(0, 200) };
  } catch (error) {
    return { label, ms: Date.now() - startedAt, error: `${error.name}: ${error.message}` };
  }
}

export default async () => {
  const client = Deno.createHttpClient({ proxy: { url: DEAD_PROXY_URL } });
  const signal = () => AbortSignal.timeout(5000);
  const results = await Promise.all([
    attempt("control: fetch without a client", () => fetch(ECHO_URL, { signal: signal() })),
    attempt("fetch(url, { client }) through the dead proxy", () => fetch(ECHO_URL, { client, signal: signal() })),
    attempt("fetch(new Request(url, { client })) through the dead proxy", () => fetch(new Request(ECHO_URL, { client, signal: signal() }))),
  ]);
  client.close();
  const proxiedSucceeded = results.slice(1).some((result) => result.status === 200);
  return Response.json({
    verdict: proxiedSucceeded
      ? "BROKEN: a fetch through an unreachable proxy succeeded, so the HttpClient's proxy was ignored"
      : "OK: fetches through the unreachable proxy failed, so the HttpClient's proxy is honoured",
    deno: Deno.version,
    results,
  });
};

export const config = {
  path: "/test-proxy-honoured",
};

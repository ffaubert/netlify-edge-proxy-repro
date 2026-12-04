# Netlify Edge Function - Deno.createHttpClient Reproduction

This is a minimal reproduction repo demonstrating that `Deno.createHttpClient` fails in Netlify Edge Functions in production but works locally in the Netlify CLI.

## The Issue

`Deno.createHttpClient` is marked as **Stable** in Deno 2.x, but when deployed to Netlify Edge Functions, it throws:

```
Deno.createHttpClient is not a function
```

## Steps to Reproduce

1. Deploy this repo to Netlify
2. Visit `/test-proxy`
3. Observe the error

## Expected Behavior

The edge function should successfully create an HTTP client with proxy configuration.

## Actual Behavior

- **Local (netlify dev)**: Works correctly
- **Production**: Fails with "Deno.createHttpClient is not a function"

## Files

- `netlify/edge-functions/test-proxy.js` - Edge function using `Deno.createHttpClient`
- `netlify.toml` - Netlify configuration
- `public/index.html` - Simple test page

## Update (Dec 2026): the client exists, but its proxy is ignored

`/test-proxy-honoured` gives a `Deno.createHttpClient` client an unreachable proxy (`10.255.255.1:9`) and
fetches an IP echo service through it. If the client's proxy is honoured, that fetch must fail. In
production it succeeds with the edge node's own IP, the same as the unproxied control, so the request
never went through the proxy. Locally (Deno 2.4.5) the same code fails as expected.

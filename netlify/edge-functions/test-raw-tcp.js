// Can an edge function open raw TCP and TLS connections? That is what a hand-built proxy
// tunnel needs (Deno.connect to the proxy, CONNECT, then Deno.startTls to the target).
// No proxy here: each test talks straight to an IP echo service, so no credentials are needed.
const HOST = "api.ipify.org";
const GET = `GET /?format=json HTTP/1.1\r\nHost: ${HOST}\r\nConnection: close\r\n\r\n`;

async function readAll(conn) {
  const decoder = new TextDecoder();
  const buffer = new Uint8Array(4096);
  let text = "";
  while (true) {
    const n = await conn.read(buffer);
    if (n === null) {
      break;
    }
    text += decoder.decode(buffer.subarray(0, n));
  }
  return text;
}

async function attempt(label, run) {
  const startedAt = Date.now();
  try {
    const reply = await Promise.race([
      run(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timed out after 10s")), 10000)),
    ]);
    return { label, ms: Date.now() - startedAt, status: reply.split("\r\n")[0], body: reply.split("\r\n\r\n").slice(1).join("").trim().slice(0, 200) };
  } catch (error) {
    return { label, ms: Date.now() - startedAt, error: `${error.name}: ${error.message}` };
  }
}

export default async () => {
  const results = await Promise.all([
    attempt("Deno.connect port 443, then Deno.startTls", async () => {
      const tcp = await Deno.connect({ hostname: HOST, port: 443 });
      const conn = await Deno.startTls(tcp, { hostname: HOST });
      await conn.write(new TextEncoder().encode(GET));
      return await readAll(conn);
    }),
    attempt("Deno.connectTls port 443", async () => {
      const conn = await Deno.connectTls({ hostname: HOST, port: 443 });
      await conn.write(new TextEncoder().encode(GET));
      return await readAll(conn);
    }),
    attempt("Deno.connect port 80, plain HTTP", async () => {
      const conn = await Deno.connect({ hostname: HOST, port: 80 });
      await conn.write(new TextEncoder().encode(GET));
      return await readAll(conn);
    }),
    attempt("fetch, for comparison", async () => {
      const response = await fetch(`https://${HOST}/?format=json`);
      return `HTTP/1.1 ${response.status}\r\n\r\n${await response.text()}`;
    }),
  ]);
  return Response.json({
    available: {
      connect: typeof Deno.connect,
      startTls: typeof Deno.startTls,
      connectTls: typeof Deno.connectTls,
    },
    results,
  });
};

export const config = {
  path: "/test-raw-tcp",
};

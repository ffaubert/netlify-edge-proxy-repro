export default async () => {
  try {
    // This works in Netlify CLI but fails in production with:
    // "Deno.createHttpClient is not a function"
    const client = Deno.createHttpClient({
      proxy: {
        url: "http://example.com",
        basicAuth: {
          username: "test",
          password: "test",
        },
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Deno.createHttpClient works!",
        clientType: typeof client,
      }),
      {
        headers: { "content-type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack,
      }),
      {
        status: 500,
        headers: { "content-type": "application/json" },
      }
    );
  }
};

export const config = {
  path: "/test-proxy",
};

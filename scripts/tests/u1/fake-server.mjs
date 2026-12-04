// A throwaway HTTP server on the loopback interface for the script tests.
import { createServer } from 'node:http';

export async function startServer(handler) {
  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) {
      chunks.push(chunk);
    }
    const url = new URL(request.url, 'http://127.0.0.1');
    const result = handler({
      method: request.method,
      url,
      headers: request.headers,
      body: Buffer.concat(chunks).toString('utf8'),
    });
    const body =
      typeof result.body === 'string' ? result.body : JSON.stringify(result.body ?? null);
    response.writeHead(result.status ?? 200, result.headers ?? {});
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => {
      server.closeAllConnections();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}

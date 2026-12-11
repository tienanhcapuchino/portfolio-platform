import { HttpResponse, http } from 'msw';
import {
  MESSAGES_URL,
  SESSION_URL,
  SESSION_BODY,
  UNREAD_COUNT_URL,
  problem,
  server,
} from '../support/server';

const ONE_URL = `${MESSAGES_URL}/:id`;

export interface FakeMessage {
  id: string;
  name: string;
  email: string;
  body: string;
  receivedAt: string;
  read: boolean;
}

export const idOf = (index: number) => `00000000-0000-7000-8000-${String(index).padStart(12, '0')}`;

/** Made up messages, newest first; message 1 is unread unless said otherwise. */
export function messages(count: number, unread: number[] = [1]): FakeMessage[] {
  return Array.from({ length: count }, (_, position) => {
    const index = position + 1;
    return {
      id: idOf(index),
      name: `Sender ${index}`,
      email: `sender-${index}@example.test`,
      body: `Body of message ${index}`,
      receivedAt: new Date(Date.UTC(2026, 11, 9, 12) - index * 3_600_000).toISOString(),
      read: !unread.includes(index),
    };
  });
}

/** A signed in API with an inbox kept in memory; `calls` names every request in order. */
export function fakeInbox(initial: FakeMessage[]) {
  const state = { items: initial, calls: [] as string[] };
  const find = (id: unknown) => state.items.find((item) => item.id === id);
  const gone = () => problem(404, 'not_found');

  const mark = (read: boolean) =>
    http.post(`${ONE_URL}/${read ? 'read' : 'unread'}`, ({ params, request }) => {
      state.calls.push(`${read ? 'read' : 'unread'} ${String(params.id)}`);
      const message = find(params.id);
      if (!message || request.headers.get('x-portfolio-admin') !== '1') {
        return gone();
      }
      message.read = read;
      return new HttpResponse(null, { status: 204 });
    });

  server.use(
    http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)),
    http.get(UNREAD_COUNT_URL, () => {
      state.calls.push('count');
      return HttpResponse.json({ count: state.items.filter((item) => !item.read).length });
    }),
    http.get(MESSAGES_URL, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page') ?? '1');
      state.calls.push(`list ${page}`);
      return HttpResponse.json({
        items: state.items.slice((page - 1) * 20, page * 20).map((item) => ({
          id: item.id,
          name: item.name,
          excerpt: item.body.replace(/\s+/g, ' ').slice(0, 120),
          receivedAt: item.receivedAt,
          read: item.read,
        })),
        page,
        pageSize: 20,
        total: state.items.length,
      });
    }),
    http.get(ONE_URL, ({ params }) => {
      state.calls.push(`get ${String(params.id)}`);
      const message = find(params.id);
      return message ? HttpResponse.json(message) : gone();
    }),
    mark(true),
    mark(false),
    http.delete(ONE_URL, ({ params }) => {
      state.calls.push(`delete ${String(params.id)}`);
      if (!find(params.id)) {
        return gone();
      }
      state.items = state.items.filter((item) => item.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return state;
}

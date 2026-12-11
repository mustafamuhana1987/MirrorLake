import reservationInquiry from '../../lib/reservation-inquiry.cjs';

export async function onRequest({ request, env }) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  let status = 200;
  let body;
  if (request.method === 'POST') {
    try {
      body = await request.json();
    } catch {
      // The shared handler returns a validation error for malformed JSON.
    }
  }
  return reservationInquiry(
    { method: request.method, headers: Object.fromEntries(request.headers), body },
    {
      setHeader(name, value) { headers.set(name, value); },
      status(code) { status = code; return this; },
      json(data) { return new Response(JSON.stringify(data), { status, headers }); },
    },
    env,
  );
}

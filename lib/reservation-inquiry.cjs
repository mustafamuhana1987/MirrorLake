const recipient = 'ashley.bolde@mirrorlakeretreat.net';
const fields = {
  firstName: 80,
  lastName: 80,
  email: 254,
  phone: 40,
  arrival: 10,
  departure: 10,
  groupSize: 12,
  message: 2000,
};

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

module.exports = async function reservationInquiry(req, res, env) {
  res.setHeader('Cache-Control', 'no-store');
  const { RESEND_API_KEY, RESERVATION_FROM_EMAIL } = env;
  if (req.method === 'GET') {
    return res.status(200).json({ enabled: Boolean(RESEND_API_KEY && RESERVATION_FROM_EMAIL) });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ sent: false });
  }

  if (!RESEND_API_KEY || !RESERVATION_FROM_EMAIL) {
    return res.status(503).json({ sent: false });
  }

  const body = req.body;
  if (!body || typeof body !== 'object' || !/^application\/json\b/i.test(req.headers['content-type'] || '')) {
    return res.status(400).json({ sent: false });
  }
  const values = {};
  for (const [name, maxLength] of Object.entries(fields)) {
    const value = typeof body[name] === 'string' ? body[name].trim() : '';
    if (!value || value.length > maxLength) return res.status(400).json({ sent: false });
    values[name] = value;
  }

  const { firstName, lastName, email, phone, arrival, departure, groupSize, message } = values;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !validDate(arrival) || !validDate(departure) || departure < arrival ||
      !/^[1-9]\d*$/.test(groupSize) ||
      typeof body.submissionId !== 'string' || !/^[a-f\d-]{36}$/i.test(body.submissionId)) {
    return res.status(400).json({ sent: false });
  }

  try {
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + RESEND_API_KEY,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'reservation/' + body.submissionId,
      },
      body: JSON.stringify({
        from: RESERVATION_FROM_EMAIL,
        to: [recipient],
        reply_to: email,
        subject: 'Mirror Lake Retreat reservation inquiry',
        text: [
          'First name: ' + firstName,
          'Last name: ' + lastName,
          'Email: ' + email,
          'Phone: ' + phone,
          'Arrival: ' + arrival,
          'Departure: ' + departure,
          'Group size: ' + groupSize,
          '',
          'About our group:',
          message,
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (result.ok) return res.status(200).json({ sent: true });
  } catch {
    // Keep the form available for retry after a network failure.
  }
  return res.status(502).json({ sent: false });
};

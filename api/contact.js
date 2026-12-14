// Contact form handler: emails website inquiries via Resend.
// Needs RESEND_API_KEY in the Vercel project's environment variables.
const TO = process.env.CONTACT_TO || 'michaelw.97burns@gmail.com';
const FROM = process.env.CONTACT_FROM || 'South Magnolia Website <onboarding@resend.dev>';

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ success: false, message: 'Method not allowed' }); }
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const name = String(b.name || '').trim().slice(0, 200);
  const email = String(b.email || '').trim().slice(0, 200);
  const message = String(b.message || '').trim().slice(0, 5000);
  if (b.botcheck) return res.status(200).json({ success: true });
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) return res.status(400).json({ success: false, message: 'Missing or invalid fields' });
  if (!process.env.RESEND_API_KEY) return res.status(500).json({ success: false, message: 'Email is not configured' });
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM, to: [TO], reply_to: email,
        subject: `New inquiry from southmagnoliacompanies.com: ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `<p><b>Name:</b> ${esc(name)}<br><b>Email:</b> ${esc(email)}</p><p>${esc(message).replace(/\n/g, '<br>')}</p>`
      })
    });
    if (!r.ok) { console.error('Resend error', r.status, await r.text()); return res.status(502).json({ success: false, message: 'Send failed' }); }
    return res.status(200).json({ success: true });
  } catch (e) { console.error(e); return res.status(502).json({ success: false, message: 'Send failed' }); }
};

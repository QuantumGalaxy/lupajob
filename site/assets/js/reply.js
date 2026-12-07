// Reads an employer reply and works out what it is and what to do next. Pure (browser + Node). English + Spanish.
import { analyze as ghostAnalyze } from './ghost.js';
import { parseSalary } from './salary.js';

const KINDS = {
  rejection: { label: 'Rejection', status: 'closed', color: 'red',
    re: [/unfortunately/i, /not (be )?(moving|proceed)\w* (forward )?with your/i, /decided to (move|go) forward with (other|another)/i, /(pursue|proceed with) other candidates/i, /not (been )?selected/i, /position has been filled/i, /no longer (being )?consider/i, /regret to inform/i, /will not be (moving|progressing)/i, /lamentablemente/i, /no (has sido|fue) seleccionad/i, /otros candidatos/i, /no continuar(á|a)s? en el proceso/i] },
  offer: { label: 'Job offer', status: 'offer', color: 'green',
    re: [/pleased to (extend|offer)/i, /offer (letter|of employment)/i, /extend(ing)? (you )?an offer/i, /we('d| would) like to offer you/i, /congratulations[^.]{0,60}(offer|position|role)/i, /carta oferta/i, /oferta (laboral|de trabajo)/i, /nos complace ofrecerte/i] },
  interview: { label: 'Interview invite', status: 'interview', color: 'green',
    re: [/schedule (an? |the )?(call|interview|chat|conversation)/i, /(invite|like) you (to|for) (an? )?(interview|call|chat)/i, /next (round|step|stage)/i, /phone screen/i, /availability/i, /calendly\.com|zoom\.us|meet\.google|teams\.microsoft/i, /are you available/i, /time slots?/i, /entrevista/i, /disponibilidad/i, /agendar/i] },
  assessment: { label: 'Test / assignment', status: 'interview', color: 'blue',
    re: [/assessment/i, /take-home|take home/i, /coding (test|challenge)/i, /hackerrank|codility|testgorilla|hirevue/i, /assignment/i, /prueba t(é|e)cnica/i, /evaluaci(ó|o)n/i] },
  info: { label: 'They need something from you', status: null, color: 'amber',
    re: [/could you (please )?(send|share|provide|confirm)/i, /please (send|share|provide|confirm|complete|fill)/i, /(expected|current) (ctc|salary|compensation)/i, /notice period/i, /references?/i, /work authori[sz]ation|visa status/i, /pretensi(ó|o)n salarial/i, /env(í|i)a(me|nos)/i] },
  ack: { label: 'Application received (automatic)', status: 'applied', color: 'gray',
    re: [/(received|receipt of) your application/i, /thank you for (applying|your application|your interest)/i, /we (will|'ll) (review|be in touch)/i, /do not reply/i, /no-?reply/i, /hemos recibido tu (postulaci|solicitud)/i, /gracias por postularte/i] },
};

const NEXT = {
  rejection: ['Close it in your tracker — your reply rate stays accurate.', 'Optional: a one-line thank-you asking to be considered for future roles.', 'If you got far (final round), ask politely for one piece of feedback.'],
  offer: ['Don\'t accept on the spot. Ask for the full offer in writing.', 'Compare it with your other options and the typical range for the role.', 'If it\'s below market, negotiate once, politely, with a number.'],
  interview: ['Reply within 24 hours with 2–3 time options (include your time zone).', 'Research the company and re-read the job post.', 'After the interview, send a thank-you note within 24 hours.'],
  assessment: ['Check the deadline and ask for more time now if you need it.', 'Read every instruction twice — many people miss one.', 'Never pay to take a test. Real employers don\'t charge.'],
  info: ['Send exactly what they asked for, in one reply.', 'For salary questions, give a researched range rather than one number.', 'Keep your answers in the Answer Bank so next time is one click.'],
  ack: ['Nothing to do yet — this is automatic.', 'If you hear nothing in 7 days, send a short follow-up.'],
  scam: ['Do not send money, ID documents or bank details.', 'Do not move the chat to WhatsApp/Telegram or install apps they send.', 'Report the message on the job site where you found it.'],
};
const FOLLOW = { rejection: null, offer: 'negotiate', interview: 'thanks', assessment: null, info: null, ack: 'nudge', scam: null };

const MONTHS = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const DAYS = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today|lunes|martes|mi(?:é|e)rcoles|jueves|viernes|s(?:á|a)bado|domingo|mañana';

export function findWhen(text) {
  const t = String(text || '');
  const out = [];
  const pats = [
    new RegExp(`\\b(?:(?:${DAYS}),?\\s+)?(?:(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:\\s+de)?\\s+(?:${MONTHS}))(?:,?\\s+\\d{4})?(?:,?\\s+(?:at|a las)\\s+\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?(?:\\s*[A-Z]{2,4}T?)?)?`, 'gi'),
    new RegExp(`\\b(?:${DAYS})\\b(?:,?\\s+(?:at|a las)\\s+\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?(?:\\s*[A-Z]{2,4}T?)?)?`, 'gi'),
    /\b\d{1,2}(?::\d{2})\s*(?:am|pm|hrs)?(?:\s*[A-Z]{2,4}T?)?\b|\b\d{1,2}\s*(?:am|pm)\b/gi,
  ];
  for (const re of pats) { let m; while ((m = re.exec(t))) { const s = m[0].trim(); if (s.length > 2 && !out.some(o => o.includes(s))) out.push(s); } }
  return out.slice(0, 5);
}

export function readReply(text, { country = 'US' } = {}) {
  const t = String(text || '');
  const scores = {};
  for (const [k, def] of Object.entries(KINDS)) scores[k] = def.re.reduce((a, r) => a + (r.test(t) ? 1 : 0), 0);
  // rejections often say "thank you for your interest" — let rejection win over ack
  if (scores.rejection) scores.ack = 0;
  if (scores.offer) scores.interview = Math.max(0, scores.interview - 1);
  const g = ghostAnalyze(t, { country });
  const scamFlags = g.flags.filter(f => f.kind === 'scam' && f.w > 0 && f.id !== 'no-company');
  const scam = Math.min(99, scamFlags.reduce((a, f) => a + f.w, 0));
  let kind = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  kind = kind[1] > 0 ? kind[0] : 'unknown';
  if (scam >= 45 || (scam >= 30 && kind === 'unknown')) kind = 'scam';
  const sal = parseSalary(t, country);
  const links = (t.match(/https?:\/\/[^\s)>\]]+/g) || []).slice(0, 5);
  const when = kind === 'interview' || kind === 'assessment' || kind === 'offer' ? findWhen(t) : [];
  const deadline = (t.match(new RegExp(`\\b(?:by|before|deadline:?|no later than|antes del?)\\s+(?:the\\s+)?(?:end of (?:the )?(?:day|week)|eod|(?:${DAYS})|(?:${MONTHS})|\\d{1,2})[^.\\n]{0,30}`, 'i')) || [])[0] || null;
  const def = KINDS[kind];
  return {
    kind,
    label: kind === 'scam' ? 'Possible scam' : kind === 'unknown' ? 'Not sure' : def.label,
    color: kind === 'scam' ? 'red' : kind === 'unknown' ? 'gray' : def.color,
    status: kind === 'scam' || kind === 'unknown' ? null : def.status,
    scores, scam, scamFlags,
    when, salary: sal, links, deadline,
    next: NEXT[kind] || ['Read it carefully and reply within a day or two if a response is expected.'],
    followType: FOLLOW[kind] || null,
    also: Object.entries(scores).filter(([k, v]) => v > 0 && k !== kind).map(([k]) => KINDS[k].label),
  };
}

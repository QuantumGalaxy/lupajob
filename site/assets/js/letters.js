// Cover letter and follow-up email templates. Pure functions (browser + Node). No AI — the user fills the specifics.

const list = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const or = (v, ph) => (v && String(v).trim()) || `[${ph}]`;
const greet = n => n && n.trim() ? `Dear ${n.trim()},` : 'Dear Hiring Manager,';

export const COVER_TEMPLATES = {
  concise: { name: 'Concise', desc: 'Three short paragraphs. Best for most online applications.' },
  story: { name: 'Story', desc: 'Opens with one result you are proud of. Good for roles you really want.' },
  change: { name: 'Career change', desc: 'Connects your past field to the new one. For switching careers.' },
};

/**
 * d: { name, email, phone, company, role, manager, skills[], achievement, why, years, current, fromField }
 * returns paragraphs (array of strings). First item is the greeting, last is the sign-off.
 */
export function coverLetter(tpl, d) {
  const skills = (d.skills || []).filter(Boolean).slice(0, 3);
  const role = or(d.role, 'Job title'), company = or(d.company, 'Company');
  const sk = skills.length ? list(skills) : '[two or three skills from the job post]';
  const yrs = d.years ? `${d.years} years` : '[X years]';
  const ach = or(d.achievement, 'One result with a number, e.g. "cut report time from 3 days to 4 hours"');
  const why = or(d.why, 'Something specific about the company: a product, a mission, a recent launch');
  const sign = ['Sincerely,\n' + or(d.name, 'Your name') + (d.email || d.phone ? '\n' + [d.email, d.phone].filter(Boolean).join(' · ') : '')];
  let body;
  if (tpl === 'story') body = [
    `${ach.replace(/\.$/, '')}. That is the kind of work I want to keep doing as ${/^[aeiou]/i.test(role) ? 'an' : 'a'} ${role} at ${company}.`,
    `Over ${yrs}${d.current ? ` as ${d.current}` : ''}, I have built my work around ${sk}. I learn a new system fast, I write things down so others can pick them up, and I measure whether a change actually helped.`,
    `What draws me to ${company} is ${why.replace(/\.$/, '')}. I would like to bring the same focus on results to your team.`,
    `I would welcome a short call to talk about how I could help. Thank you for your time.`,
  ];
  else if (tpl === 'change') body = [
    `I am applying for the ${role} role at ${company}. After ${yrs} in ${or(d.fromField, 'your previous field')}, I am moving into this field on purpose, and I am bringing skills that transfer directly.`,
    `In my current work I have used ${sk}. For example: ${ach.replace(/\.$/, '')}. The problems are the same — only the setting is new.`,
    `I have been preparing for this move${skills.length ? ` by building on ${skills[0]}` : ' through [course, certificate or project]'}, and ${company} stands out to me because of ${why.replace(/\.$/, '')}.`,
    `I would be glad to show what I can do in a short conversation. Thank you for considering my application.`,
  ];
  else body = [
    `I am applying for the ${role} position at ${company}. I have ${yrs} of experience${d.current ? ` as ${d.current}` : ''}, with strong skills in ${sk}.`,
    `A recent example: ${ach.replace(/\.$/, '')}. I would bring the same approach to ${company}, where ${why.replace(/\.$/, '')}.`,
    `Thank you for your time. I would welcome the chance to discuss how I can contribute.`,
  ];
  return [greet(d.manager), ...body, ...sign];
}

export const FOLLOW_TYPES = {
  nudge: { name: 'After applying (7 days)', when: 'About a week after you applied with no reply.' },
  nudge2: { name: 'Second nudge (14 days)', when: 'One more short note, a week after the first. Then move on.' },
  thanks: { name: 'Thank you after interview', when: 'Within 24 hours of an interview.' },
  silence: { name: 'After interview silence', when: 'When they said "we\'ll get back to you" and the date has passed.' },
  negotiate: { name: 'Negotiate an offer', when: 'Before you accept. Be polite and specific.' },
  accept: { name: 'Accept an offer', when: 'Once the final terms are in writing.' },
  decline: { name: 'Decline an offer', when: 'Keep the door open for later.' },
  withdraw: { name: 'Withdraw application', when: 'When you have accepted elsewhere or lost interest.' },
};

/** d: { name, company, role, contact, interviewer, topic, appliedOn, interviewOn, offer, counter, reason, start } → { subject, body } */
export function followUp(type, d) {
  const role = or(d.role, 'Job title'), company = or(d.company, 'Company'), me = or(d.name, 'Your name');
  const who = (type === 'thanks' || type === 'silence') ? (d.interviewer || d.contact) : d.contact;
  const hi = who && who.trim() ? `Hi ${who.trim()},` : 'Hello,';
  const T = {
    nudge: [`Following up: ${role} application`, [hi,
      `I applied for the ${role} role${d.appliedOn ? ` on ${d.appliedOn}` : ''} and wanted to check in. I am still very interested in the position and in ${company}.`,
      `If it helps, I am happy to share more about my experience or answer any questions. Is there an update on the timeline?`,
      `Thank you,\n${me}`]],
    nudge2: [`Re: ${role} application`, [hi,
      `I wanted to follow up once more on my application for the ${role} role. I understand you are busy — even a short note on whether the role is still open would be very helpful.`,
      `Thank you for your time,\n${me}`]],
    thanks: [`Thank you — ${role} interview`, [hi,
      `Thank you for taking the time to speak with me${d.interviewOn ? ` on ${d.interviewOn}` : ' today'} about the ${role} role. I enjoyed learning about ${or(d.topic, 'something specific you discussed')}.`,
      `Our conversation made me even more interested in joining ${company}. Please let me know if you need anything else from me.`,
      `Best regards,\n${me}`]],
    silence: [`Checking in: ${role} interview`, [hi,
      `I hope you are well. I interviewed for the ${role} role${d.interviewOn ? ` on ${d.interviewOn}` : ''} and wanted to check on the next steps.`,
      `I remain very interested in the role. If the timeline has changed, I would appreciate a quick update.`,
      `Thank you,\n${me}`]],
    negotiate: [`${role} offer — a question on compensation`, [hi,
      `Thank you for the offer for the ${role} role. I am excited about joining ${company}.`,
      `Before I accept, I would like to discuss the compensation. Based on the scope of the role and market data for similar positions, I was hoping for ${or(d.counter, 'your target number')}${d.offer ? ` rather than ${d.offer}` : ''}. Is there flexibility there?`,
      `If base pay is fixed, I am also open to discussing a joining bonus, an earlier review, or other parts of the package.`,
      `Thank you,\n${me}`]],
    accept: [`Accepting the ${role} offer`, [hi,
      `I am happy to formally accept the offer for the ${role} position at ${company}${d.offer ? ` at ${d.offer}` : ''}.`,
      `${d.start ? `I confirm my start date of ${d.start}. ` : ''}Please let me know what you need from me before my first day.`,
      `Thank you again — I am looking forward to working with the team.\n${me}`]],
    decline: [`${role} offer`, [hi,
      `Thank you very much for the offer for the ${role} role. After careful thought, I have decided to decline${d.reason ? ` — ${d.reason}` : ''}.`,
      `I really appreciated getting to know the team, and I hope our paths cross again.`,
      `Best wishes,\n${me}`]],
    withdraw: [`Withdrawing my application — ${role}`, [hi,
      `I would like to withdraw my application for the ${role} role${d.reason ? ` as ${d.reason}` : ''}.`,
      `Thank you for your time and consideration. I wish you and the team all the best.`,
      `Best regards,\n${me}`]],
  };
  const [subject, paras] = T[type] || T.nudge;
  return { subject, body: paras.join('\n\n') };
}

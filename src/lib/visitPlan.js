// The personal visit plan: its timeline and the pass drawn for it.
import { wrapText } from "./shareCard.js";

const longDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long" });
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });

export const visitDate = (value) => longDate.format(new Date(value));
export const visitTime = (value) => clock.format(new Date(value));

export function visitTimeline(plan) {
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
  const steps = [];
  if (plan.start) {
    const start = Date.parse(plan.start);
    steps.push({ time: time.format(new Date(start - 15 * 60000)), title: 'Arrive and say hello', text: 'Coming a few minutes early helps. Our welcome team can help with seating, children and questions about the service.' });
    steps.push({ time: time.format(new Date(start)), title: plan.title + ' begins', text: 'Expect worship, Bible teaching, prayer and ministry time, with a welcome for all ages.' });
  } else {
    steps.push({ time: '', title: 'Confirm the service time', text: 'No dated service is published for this church yet. The church office can confirm when to come.' });
  }
  if (plan.children > 0) steps.push({ time: '', title: 'For your children', text: 'Families are welcome. Sunday School and youth connections are available across our branches; check with your chosen church for the local arrangements.' });
  if (plan.start && plan.end) steps.push({ time: time.format(new Date(Date.parse(plan.end))), title: 'Service ends', text: 'Stay and meet people if you can. We would love to get to know you.' });
  return steps;
}

export function partyLabel(adults, children) {
  return [adults + (adults === 1 ? ' adult' : ' adults'), ...(children ? [children + (children === 1 ? ' child' : ' children')] : [])].join(' · ');
}

/** Paints the visit pass (1080 × 1350) on a canvas. */
export function drawVisitPass(canvas, plan, branch, logo) {
  const context = canvas.getContext('2d'), width = canvas.width, height = canvas.height, pad = 96, inner = width - pad * 2;
  const font = (weight, size) => `${weight} ${size}px Inter, "Segoe UI", Arial, sans-serif`;
  const accent = /^#[0-9a-f]{6}$/i.test(branch.color || '') ? branch.color : '#8f0f14';
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, '#071a3e');
  background.addColorStop(1, '#0f3a57');
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  const glow = context.createRadialGradient(width * 0.85, height * 0.12, 0, width * 0.85, height * 0.12, width * 0.75);
  glow.addColorStop(0, accent + 'aa');
  glow.addColorStop(1, accent + '00');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.roundRect(pad - 36, 300, inner + 72, 720, 40);
  context.fill();
  context.textBaseline = 'top';
  context.fillStyle = '#efc45b';
  context.font = font(800, 30);
  if ('letterSpacing' in context) context.letterSpacing = '8px';
  context.fillText('VISIT PASS', pad, 104);
  if ('letterSpacing' in context) context.letterSpacing = '0px';
  context.fillStyle = '#ffffff';
  context.font = font(800, 70);
  wrapText(context, plan.name ? 'Welcome, ' + plan.name + '.' : 'You belong here.', inner).slice(0, 2).forEach((line, index) => context.fillText(line, pad, 158 + index * 80));
  let y = 350;
  const row = (label, value, size = 44) => {
    if (!value) return;
    context.fillStyle = '#007c83';
    context.font = font(800, 24);
    if ('letterSpacing' in context) context.letterSpacing = '4px';
    context.fillText(label.toUpperCase(), pad, y);
    if ('letterSpacing' in context) context.letterSpacing = '0px';
    y += 40;
    context.fillStyle = '#102539';
    context.font = font(800, size);
    for (const line of wrapText(context, value, inner).slice(0, 2)) { context.fillText(line, pad, y); y += size * 1.22; }
    y += 30;
  };
  row('Church', branch.churchName || branch.name, 50);
  row('Service', plan.title || 'To be confirmed with the church');
  row('When', plan.start ? longDate.format(new Date(plan.start)) + ' · ' + clock.format(new Date(plan.start)) : '');
  row('Where', String(branch.address || '').trim(), 34);
  row('Coming', partyLabel(plan.adults, plan.children), 34);
  context.fillStyle = accent;
  context.fillRect(pad - 36, 300, 14, 720);
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(pad + 48, height - 220, 48, 0, Math.PI * 2);
  context.fill();
  if (logo?.naturalWidth) {
    const scale = Math.min(68 / logo.naturalWidth, 68 / logo.naturalHeight), w = logo.naturalWidth * scale, h = logo.naturalHeight * scale;
    context.drawImage(logo, pad + 48 - w / 2, height - 220 - h / 2, w, h);
  }
  context.fillStyle = '#ffffff';
  context.font = font(800, 34);
  context.fillText('London Pentecostal Church', pad + 120, height - 262);
  context.fillStyle = '#c3d3e4';
  context.font = font(500, 26);
  context.fillText('Show this to our welcome team. We are glad you are coming.', pad + 120, height - 212);
}

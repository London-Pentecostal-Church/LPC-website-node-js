// Draws the shareable news card (1080 × 1350) on a canvas.

export const CARD_STYLES = {
  midnight: { label: 'Midnight', from: '#071a3e', to: '#0f3a57', ink: '#ffffff', soft: '#c3d3e4', accent: '#efc45b' },
  dawn: { label: 'Dawn', from: '#fffaf0', to: '#f4dfa4', ink: '#102539', soft: '#52606c', accent: '#8f0f14' },
  crimson: { label: 'Crimson', from: '#8f0f14', to: '#3a0609', ink: '#ffffff', soft: '#f3cfd1', accent: '#f7d98a' },
};
export function wrapText(context, text, width) {
  const lines = [];
  for (const paragraph of String(text || '').split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (line && context.measureText(next).width > width) { lines.push(line); line = word; }
      else line = next;
    }
    if (line) lines.push(line);
    else if (lines.length && lines[lines.length - 1] !== '') lines.push('');
  }
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}
/** Paints the newsletter in one of the CARD_STYLES. */
export function drawShareCard(canvas, news, styleName, logo) {
  const style = CARD_STYLES[styleName] || CARD_STYLES.midnight;
  const context = canvas.getContext('2d'), width = canvas.width, height = canvas.height, pad = 96, inner = width - pad * 2;
  const font = (weight, size) => `${weight} ${size}px Inter, "Segoe UI", Arial, sans-serif`;
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, style.from);
  background.addColorStop(1, style.to);
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  const glow = context.createRadialGradient(width * 0.86, height * 0.1, 0, width * 0.86, height * 0.1, width * 0.7);
  glow.addColorStop(0, style.accent + '55');
  glow.addColorStop(1, style.accent + '00');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
  // Echo the site's gold sweep along the foot of the card.
  context.fillStyle = style.accent;
  context.beginPath();
  context.moveTo(0, height - 96);
  context.bezierCurveTo(width * 0.28, height + 10, width * 0.52, height - 190, width * 0.78, height - 150);
  context.bezierCurveTo(width * 0.9, height - 132, width * 0.96, height - 110, width, height - 190);
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();
  context.textBaseline = 'top';
  context.globalAlpha = 0.22;
  context.fillStyle = style.accent;
  context.font = font(900, 300);
  context.fillText('“', width - pad - 150, 60);
  context.globalAlpha = 1;
  context.font = font(800, 30);
  if ('letterSpacing' in context) context.letterSpacing = '6px';
  context.fillText(String(news.kicker || 'Newsletter').toUpperCase(), pad, 110);
  if ('letterSpacing' in context) context.letterSpacing = '0px';
  let y = 190;
  context.fillStyle = style.ink;
  context.font = font(800, 64);
  for (const line of wrapText(context, news.title, inner).slice(0, 3)) { context.fillText(line, pad, y); y += 78; }
  y += 30;
  const meta = [news.author, news.date].filter(Boolean).join(' · '), bodyBottom = height - 340 - (meta ? 90 : 0);
  let size = 46, lines = [];
  for (; size >= 30; size -= 2) {
    context.font = font(500, size);
    lines = wrapText(context, news.body, inner);
    if (y + lines.length * size * 1.42 <= bodyBottom) break;
  }
  size = Math.max(size, 30);
  context.font = font(500, size);
  const room = Math.max(1, Math.floor((bodyBottom - y) / (size * 1.42)));
  if (lines.length > room) {
    lines = lines.slice(0, room);
    let last = lines[room - 1].replace(/[\s.,;:!?]+$/, '');
    while (last && context.measureText(last + '…').width > inner) last = last.slice(0, -1).trimEnd();
    lines[room - 1] = last + '…';
  }
  context.globalAlpha = 0.94;
  for (const line of lines) { context.fillText(line, pad, y); y += size * 1.42; }
  context.globalAlpha = 1;
  if (meta) {
    context.fillStyle = style.accent;
    context.fillRect(pad, y + 22, 64, 5);
    context.fillStyle = style.soft;
    context.font = font(600, 30);
    context.fillText(wrapText(context, meta, inner)[0] || '', pad, y + 46);
  }
  const footer = height - 310;
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(pad + 48, footer + 48, 48, 0, Math.PI * 2);
  context.fill();
  if (logo?.naturalWidth) {
    const scale = Math.min(68 / logo.naturalWidth, 68 / logo.naturalHeight), w = logo.naturalWidth * scale, h = logo.naturalHeight * scale;
    context.drawImage(logo, pad + 48 - w / 2, footer + 48 - h / 2, w, h);
  }
  context.fillStyle = style.ink;
  context.font = font(800, 34);
  context.fillText('London Pentecostal Church', pad + 120, footer + 8);
  context.fillStyle = style.soft;
  context.font = font(500, 26);
  context.fillText(window.location.host, pad + 120, footer + 56);
}

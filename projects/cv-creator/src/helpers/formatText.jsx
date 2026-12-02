// Turns the plain text people type into simple formatting, without ever
// using HTML. Everything is built as React elements, so text like
// "<b>hi</b>" is shown as text and can't inject anything into the page.

// Bullet markers people often type or paste: "- ", "* ", "• ", "– ", "· ".
// A line starting with "**" is bold text, not a "*" bullet, so it's left alone.
const BULLET_PREFIX = /^\s*(?:[-•–·](?:\s+|(?=\S))|\*(?:\s+|(?=[^\s*])))/;

// One bullet per non-empty line, with any typed bullet marker removed.
export function parseBullets(text = "") {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(BULLET_PREFIX, "").trim())
    .filter(Boolean);
}

// **bold** → <strong>bold</strong>. A lone "**" with no partner is left as typed.
export function renderInline(text = "") {
  const parts = [];
  const pattern = /\*\*(.+?)\*\*/g;
  let last = 0;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(<strong key={match.index}>{match[1]}</strong>);
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

// A description shown as bullet points when it has two or more lines,
// or as a single paragraph when it's just one line.
export function FormattedText({ text, listClassName, paragraphClassName }) {
  const lines = parseBullets(text);
  if (!lines.length) return null;
  if (lines.length === 1) return <p className={paragraphClassName}>{renderInline(lines[0])}</p>;
  return (
    <ul className={listClassName}>
      {lines.map((line, i) => (
        <li key={i}>{renderInline(line)}</li>
      ))}
    </ul>
  );
}

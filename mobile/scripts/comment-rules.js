// Finds code comments and counts their sentences for `npm run comments:check` (decision 0041).
// Plain JavaScript with no packages, so Node runs it directly and Jest can test it.

const MAX_SENTENCES = 2;
const ABBREVIATIONS = /\b(e\.g|i\.e|etc|vs|cf|approx|incl)\./gi;
// A sentence ends with . ! or ? straight after a word, then a space or the end.
const SENTENCE_END = /(?<=[^\s.!?])[.!?]+['")\]]*(?=\s|$)/g;

/** Counts sentences, ignoring dots that do not end one (numbers, file names, e.g., code). */
function countSentences(text) {
  const prose = text
    .replace(/`[^`]*`/g, 'code')
    .replace(/\bhttps?:\/\/\S+/g, 'link')
    .replace(ABBREVIATIONS, 'abbr')
    .replace(/(\S)\.(?=\w)/g, '$1') // dots inside x.ts, 1.5, foo.bar
    .replace(/(^|\s)\d+\.(?=\s)/g, '$1') // list numbers like "1. "
    .replace(/\.{2,}/g, '');
  const ends = prose.match(SENTENCE_END) ?? [];
  const tail = prose.split(SENTENCE_END).pop() ?? '';
  return ends.length + (/[a-z0-9]/i.test(tail) ? 1 : 0);
}

/** Skips a quoted string and returns the index just after its closing quote. */
function skipString(source, start) {
  const quote = source[start];
  let i = start + 1;
  while (i < source.length && source[i] !== quote) {
    if (source[i] === '\\') i += 1;
    if (quote !== '`' && source[i] === '\n') break;
    i += 1;
  }
  return i + 1;
}

/** Strips the comment markers so only the words are left. */
function cleanBlock(body) {
  return body
    .split('\n')
    .map((line) => line.replace(/^\s*\*+\s?/, '').trim())
    .join(' ')
    .trim();
}

/** Lists every comment as { line, text }, joining back-to-back `//` lines into one comment. */
function findComments(source) {
  const comments = [];
  let line = 1;
  let i = 0;
  let lastLineComment = null;
  while (i < source.length) {
    const two = source.slice(i, i + 2);
    if (two === '//' || two === '/*') {
      const isLine = two === '//';
      const end = isLine ? source.indexOf('\n', i) : source.indexOf('*/', i + 2);
      const stop = end === -1 ? source.length : end;
      const body = source.slice(i + 2, stop);
      const ownLine = /^\s*$/.test(source.slice(source.lastIndexOf('\n', i - 1) + 1, i));
      if (isLine && ownLine && lastLineComment && lastLineComment.endLine === line - 1) {
        lastLineComment.text += ` ${body.trim()}`;
        lastLineComment.endLine = line;
      } else {
        const comment = { line, text: isLine ? body.trim() : cleanBlock(body), endLine: line };
        comments.push(comment);
        lastLineComment = isLine && ownLine ? comment : null;
      }
      line += (body.match(/\n/g) ?? []).length;
      i = isLine ? stop : stop + 2;
    } else if (source[i] === '"' || source[i] === "'" || source[i] === '`') {
      const next = skipString(source, i);
      line += (source.slice(i, next).match(/\n/g) ?? []).length;
      i = next;
    } else {
      if (source[i] === '\n') line += 1;
      i += 1;
    }
  }
  return comments.map(({ line: at, text }) => ({ line: at, text }));
}

/** Returns the comments in a file that have more than the allowed number of sentences. */
function longComments(source) {
  return findComments(source)
    .map((comment) => ({ ...comment, sentences: countSentences(comment.text) }))
    .filter((comment) => comment.sentences > MAX_SENTENCES);
}

module.exports = { MAX_SENTENCES, countSentences, findComments, longComments };

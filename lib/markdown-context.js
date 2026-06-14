function offsetFromPos(text, pos) {
  const lines = text.split("\n");
  let offset = 0;
  for (let index = 0; index < pos.line; index += 1) {
    offset += lines[index].length + 1;
  }
  return offset + pos.ch;
}

function isInsideFence(text, offset) {
  const before = text.slice(0, offset).split("\n");
  let insideFence = false;

  for (const line of before) {
    if (/^\s*```/.test(line)) {
      insideFence = !insideFence;
    }
  }

  return insideFence;
}

function rangeIntersects(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function collectLineRanges(lineText) {
  const patterns = [
    /`[^`]*`/g,
    /\[\[[^\]]+\]\]/g,
    /\[[^\]]+\]\([^)]+\)/g
  ];

  const ranges = [];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(lineText)) !== null) {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length
      });
    }
  }
  return ranges;
}

function isProtectedMarkdownContext(editor, from, to) {
  try {
    const text = editor.getValue();
    const startOffset = offsetFromPos(text, from);
    const endOffset = offsetFromPos(text, to);

    if (isInsideFence(text, startOffset) || isInsideFence(text, endOffset)) {
      return true;
    }

    if (from.line !== to.line) {
      return true;
    }

    const lineText = editor.getLine(from.line);
    const lineStartOffset = startOffset - from.ch;
    const relativeStart = startOffset - lineStartOffset;
    const relativeEnd = endOffset - lineStartOffset;

    for (const range of collectLineRanges(lineText)) {
      if (rangeIntersects(relativeStart, relativeEnd, range.start, range.end)) {
        return true;
      }
    }

    return false;
  } catch (error) {
    return true;
  }
}

module.exports = {
  isProtectedMarkdownContext
};

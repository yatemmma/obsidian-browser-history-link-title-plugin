function getCodeMirrorView(editor) {
  if (!editor || !editor.cm) {
    return null;
  }

  const view = editor.cm;
  if (!view.state || !view.state.doc || typeof view.dispatch !== "function") {
    return null;
  }

  return view;
}

function offsetFromPos(editor, pos) {
  const text = editor.getValue();
  const lines = text.split("\n");
  let offset = 0;

  for (let index = 0; index < pos.line; index += 1) {
    offset += lines[index].length + 1;
  }

  return offset + pos.ch;
}

function replaceRangeWithOrigin(editor, text, from, to, origin) {
  const view = getCodeMirrorView(editor);
  if (view) {
    const fromOffset = offsetFromPos(editor, from);
    const toOffset = offsetFromPos(editor, to);
    const cursor = fromOffset + text.length;
    view.dispatch({
      changes: { from: fromOffset, to: toOffset, insert: text },
      selection: { anchor: cursor, head: cursor },
      userEvent: origin || "browser-history-link-title"
    });
    return;
  }

  editor.replaceRange(text, from, to);
}

function replaceSelectionWithOrigin(editor, text, origin) {
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  replaceRangeWithOrigin(editor, text, from, to, origin);
}

module.exports = {
  getCodeMirrorView,
  replaceRangeWithOrigin,
  replaceSelectionWithOrigin,
};

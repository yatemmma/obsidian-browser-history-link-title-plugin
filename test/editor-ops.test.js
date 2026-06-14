const test = require("node:test");
const assert = require("node:assert/strict");

const {
  getCodeMirrorView,
  replaceRangeWithOrigin,
  replaceSelectionWithOrigin
} = require("../lib/editor-ops");

test("getCodeMirrorView returns the CM6 view when available", () => {
  const editor = {
    cm: {
      state: { doc: {} },
      dispatch() {}
    }
  };

  assert.equal(getCodeMirrorView(editor), editor.cm);
});

test("replaceRangeWithOrigin dispatches through the CM6 view when available", () => {
  const calls = [];
  const editor = {
    getValue() {
      return "abc";
    },
    cm: {
      state: { doc: {} },
      dispatch(spec) {
        calls.push(spec);
      }
    },
    replaceRange() {
      throw new Error("fallback should not be used");
    }
  };

  replaceRangeWithOrigin(editor, "value", { line: 0, ch: 1 }, { line: 0, ch: 2 }, "title-rewrite");

  assert.deepEqual(calls, [
    {
      changes: { from: 1, to: 2, insert: "value" },
      selection: { anchor: 6, head: 6 },
      userEvent: "title-rewrite"
    }
  ]);
});

test("replaceRangeWithOrigin falls back to editor.replaceRange", () => {
  const calls = [];
  const editor = {
    replaceRange(text, from, to) {
      calls.push({ text, from, to });
    }
  };

  replaceRangeWithOrigin(editor, "value", { line: 0, ch: 0 }, { line: 0, ch: 0 }, "ignored");

  assert.deepEqual(calls, [
    {
      text: "value",
      from: { line: 0, ch: 0 },
      to: { line: 0, ch: 0 }
    }
  ]);
});

test("replaceSelectionWithOrigin replaces the current selection with origin", () => {
  const calls = [];
  const editor = {
    getValue() {
      return "0\n1\n23456789";
    },
    getCursor(which) {
      return which === "from" ? { line: 2, ch: 1 } : { line: 2, ch: 4 };
    },
    cm: {
      state: { doc: {} },
      dispatch(spec) {
        calls.push(spec);
      }
    }
  };

  replaceSelectionWithOrigin(editor, "label", "paste-url");

  assert.deepEqual(calls, [
    {
      changes: { from: 5, to: 8, insert: "label" },
      selection: { anchor: 10, head: 10 },
      userEvent: "paste-url"
    }
  ]);
});

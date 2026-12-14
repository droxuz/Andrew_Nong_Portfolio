import { useEffect, useState } from "react";

const HINT = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

// Shows `text` as a link-styled button that copies it to the clipboard.
export default function CopyText({ text }) {
  const [state, setState] = useState("idle");

  useEffect(() => {
    if (state === "idle") return;
    const reset = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(reset);
  }, [state]);

  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setState("copied"),
      () => setState("failed")
    );

  return (
    <button type="button" className="copy" onClick={copy}>
      <span className="copy__text">{text}</span>
      <span className="copy__hint" aria-live="polite">{HINT[state]}</span>
    </button>
  );
}

export function isTextEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === "textarea" || tag === "select" || target.isContentEditable) {
    return true;
  }
  if (tag === "input") {
    const inputType = (target as HTMLInputElement).type?.toLowerCase() || "text";
    return !["checkbox", "radio", "button", "submit", "reset"].includes(
      inputType
    );
  }
  return false;
}

export function hasOpenDialog(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(document.querySelector('[role="dialog"]'));
}

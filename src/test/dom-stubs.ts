// jsdom has no native <dialog> modal behaviour and no popover API. These minimal stubs let the
// Dialog, the command palette and the user menu run under test. Every stub is guarded so a
// jsdom that already implements the method keeps its own.
const INSTALLED = Symbol.for("geosint.dom-stubs");

type Stubbable = Record<string, unknown>;

function defineIfMissing(target: object, name: string, value: unknown): void {
  if (typeof (target as Stubbable)[name] === "function") return;
  Object.defineProperty(target, name, { configurable: true, writable: true, value });
}

export function installDomStubs(): void {
  const dialog = window.HTMLDialogElement.prototype;

  defineIfMissing(dialog, "show", function show(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  defineIfMissing(dialog, "showModal", function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  defineIfMissing(dialog, "close", function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });

  // The popover API: the user menu only calls hidePopover().
  for (const name of ["showPopover", "hidePopover", "togglePopover"]) {
    defineIfMissing(window.HTMLElement.prototype, name, () => {});
  }

  // Esc on an open modal fires "cancel", then closes it. jsdom does neither.
  const doc = document as unknown as Record<symbol, boolean>;
  if (doc[INSTALLED]) return;
  doc[INSTALLED] = true;
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = [...document.querySelectorAll("dialog[open]")].at(-1) as
      | HTMLDialogElement
      | undefined;
    if (!open) return;
    const cancel = new Event("cancel", { cancelable: true });
    open.dispatchEvent(cancel);
    if (!cancel.defaultPrevented) open.close();
  });
}

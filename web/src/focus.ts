// Whether the reader last used the keyboard, rather than a finger or the mouse.
let keyboard = false;
const note = (event: Event) => {
  keyboard = event.type === 'keydown';
};
document.addEventListener('keydown', note, { capture: true, passive: true });
document.addEventListener('pointerdown', note, { capture: true, passive: true });

/**
 * Takes the focus to an element. Safari frames whatever a script focuses, even after a tap, but
 * the frame is for those who came by keyboard.
 */
export function takeFocus(element: Element | null | undefined, options?: FocusOptions) {
  if (!(element instanceof HTMLElement)) return;
  // A dialog that opens has focused it by now, frame and all.
  if (element === document.activeElement) element.blur();
  element.focus({ ...options, focusVisible: keyboard } as FocusOptions);
}

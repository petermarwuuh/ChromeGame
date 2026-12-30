/** Short vibration on phones that support it; does nothing elsewhere. */
export function vibrate(milliseconds: number): void {
  if (navigator.maxTouchPoints > 0) navigator.vibrate?.(milliseconds);
}

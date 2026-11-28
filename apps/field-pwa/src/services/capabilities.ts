export const speech = {
  supported: 'speechSynthesis' in window,
  announce(text: string) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  },
};
export function haptic() {
  navigator.vibrate?.(35);
}

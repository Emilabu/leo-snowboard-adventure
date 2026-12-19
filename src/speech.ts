export class Speech {
  enabled = true;

  speak(text: string): void {
    if (!this.enabled || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-GB";
      utter.rate = 0.92;
      utter.pitch = 1.12;
      utter.volume = 1;
      speechSynthesis.speak(utter);
    } catch {
      /* ignore */
    }
  }

  stop(): void {
    try {
      speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}

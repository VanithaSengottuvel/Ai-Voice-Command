// src/global.d.ts
export {}; // keep module scope

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }

  var webkitSpeechRecognition: any;
  var SpeechRecognition: any;

  type SpeechRecognition = any;
  type SpeechRecognitionEvent = any;
  type SpeechSynthesis = any;
}

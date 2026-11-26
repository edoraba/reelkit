import { geminiTts } from './gemini';
import { kokoroTts, piperTts } from './local';
import type { TtsProvider, TtsProviderName } from './types';

/**
 * House voice (D-030): Gemini 3.8 Flash TTS, voice Puck, chosen by Edoardo after the
 * listening test (D-029). Overridable from the environment for experiments, never silently replaced.
 */
// Pace (D-038): the Gemini TTS prompting guide puts sustained pace in the turn style, with
// "speaking rapidly" as its phrasing for a fast delivery (checked 2026-11-23).
export const VOICE_STYLE =
  'Speaking rapidly and with energy, like a friendly creator explaining something useful ' +
  'in a short social video. Lightly ironic, smiling while speaking, clear diction, ' +
  'very short pauses at full stops.';

export interface VoiceConfig {
  provider: TtsProviderName;
  model: string;
  voice: string;
  style: string;
}

export function houseVoice(): VoiceConfig {
  const provider = (process.env.TTS_PROVIDER ?? 'gemini') as TtsProviderName;
  return {
    provider,
    model: process.env.GEMINI_TTS_MODEL ?? 'gemini-3.8-flash-tts',
    voice: process.env.GEMINI_TTS_VOICE ?? 'Puck',
    style: VOICE_STYLE,
  };
}

export function providerOf(config: VoiceConfig): TtsProvider {
  if (config.provider === 'kokoro') return kokoroTts();
  if (config.provider === 'piper') return piperTts();
  return geminiTts(config.model);
}

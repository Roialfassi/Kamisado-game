import type { BotLevel } from '../ai/botClient.js';

/** A hanko (name seal) identity: one kanji stamped in a coloured ink. */
export interface Seal {
  kanji: string;
  ink: string;
  /** Kanji colour; defaults to paper. */
  glyph?: string;
}

/** Bot seals escalate from green (gentle) to a black-and-gold Dragon. */
export const BOT_SEAL: Record<BotLevel, Seal> = {
  APPRENTICE: { kanji: '弟', ink: '#2f7d55' },
  STUDENT: { kanji: '生', ink: '#2b5f8f' },
  RONIN: { kanji: '浪', ink: '#6a3f86' },
  SAMURAI: { kanji: '侍', ink: '#b8352a' },
  DRAGON_MASTER: { kanji: '龍', ink: '#151210', glyph: '#f0b43c' },
};

/** Campaign opponents: the kanji of their name, in their bot level's ink. */
export const STAGE_KANJI: Record<string, string> = {
  hikari: '光',
  daichi: '門',
  sora: '空',
  akira: '疾',
  ren: '蓮',
  yuki: '雪',
  takeshi: '武',
  hana: '花',
  ryu: '竜',
  dragon: '龍',
};

export function stageSeal(stageId: string, level: BotLevel): Seal {
  return { ...BOT_SEAL[level], kanji: STAGE_KANJI[stageId] ?? BOT_SEAL[level].kanji };
}

/** A person's seal: their initial in the house vermilion. */
export function personSeal(name: string): Seal {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return { kanji: initial, ink: '#c63a2b' };
}

import { create } from 'zustand';
import { readDeviceJson, writeDeviceJson } from '../adapters/deviceStorageAdapter';

const KEY = 'useguide.tripAnswers';

/** Resposta de "Quando você vem a {destino}?" (D37 item 16). Datas do calendário, AAAA-MM-DD. */
export type TripAnswer =
  | { kind: 'dates'; from: string; to: string }
  | { kind: 'here' }
  | { kind: 'looking' };

interface TripAnswerState {
  answers: Record<string, TripAnswer>;
  answer: (slug: string, answer: TripAnswer) => void;
}

/**
 * As respostas ficam só no aparelho (D37 item 16; v3 §8: datas da viagem são Confidenciais e não vão
 * para log, analytics nem servidor). A fase B passa a usá-las na vitrine.
 */
export const useTripAnswerStore = create<TripAnswerState>((set, get) => ({
  answers: readDeviceJson<Record<string, TripAnswer>>(KEY) ?? {},
  answer: (slug, answer) => {
    const answers = { ...get().answers, [slug]: answer };
    writeDeviceJson(KEY, answers);
    set({ answers });
  },
}));

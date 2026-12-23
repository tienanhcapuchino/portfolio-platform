import type { FlowLocale } from './model';

/** The words of the player itself; the words of a scenario come from the scenario. */
export interface FlowText {
  readonly step: (n: number, total: number) => string;
  readonly back: string;
  readonly next: string;
  readonly again: string;
  readonly play: string;
  readonly pause: string;
  readonly log: string;
  readonly illustration: string;
  readonly stage: (title: string) => string;
  readonly stalledTitle: (actor: string) => string;
  readonly stalledText: (held: number) => string;
  readonly heldLine: string;
  readonly recoveredLine: (held: number) => string;
  readonly waiting: (held: number) => string;
  readonly before: string;
  readonly now: string;
  readonly faults: string;
  readonly loanNote: string;
}

export const FLOW_TEXT: Readonly<Record<FlowLocale, FlowText>> = {
  en: {
    step: (n, total) => `Step ${n} / ${total}`,
    back: 'Back',
    next: 'Next step',
    again: 'Run it again',
    play: 'Play it all',
    pause: 'Pause',
    log: 'Message log',
    illustration: 'illustration, example IDs',
    stage: (title) => `Diagram: ${title}`,
    stalledTitle: (actor) => `${actor} is down`,
    stalledText: (held) =>
      `The event cannot go on, so it waits. ${held} waiting, none lost. Switch the fault off and press Next step.`,
    heldLine: 'failed, the event is kept to retry',
    recoveredLine: (held) => `back up, ${held} waiting events handled once each`,
    waiting: (held) => `${held} waiting`,
    before: 'Before:',
    now: 'Now:',
    faults: 'Faults to try',
    loanNote: 'A simplified drawing. The real cabinets hold about 30 tools each.',
  },
  vi: {
    step: (n, total) => `Bước ${n} / ${total}`,
    back: 'Lùi',
    next: 'Bước tiếp',
    again: 'Chạy lại',
    play: 'Chạy hết',
    pause: 'Dừng',
    log: 'Log message',
    illustration: 'minh họa, mã là ví dụ',
    stage: (title) => `Sơ đồ: ${title}`,
    stalledTitle: (actor) => `${actor} đang sập`,
    stalledText: (held) =>
      `Sự kiện không đi tiếp được nên nằm chờ. ${held} đang chờ, không mất cái nào. Tắt lỗi rồi bấm Bước tiếp.`,
    heldLine: 'lỗi, sự kiện được giữ lại để thử lại',
    recoveredLine: (held) => `đã chạy lại, ${held} sự kiện đang chờ được xử lý, mỗi cái một lần`,
    waiting: (held) => `${held} đang chờ`,
    before: 'Trước:',
    now: 'Giờ:',
    faults: 'Thử lỗi',
    loanNote: 'Hình vẽ đơn giản. Tủ thật chứa khoảng 30 món mỗi tủ.',
  },
};

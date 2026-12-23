import type { FlowScenario } from '@portfolio/api-client';
import { RENDERER_LIST } from '@portfolio/flow-sim';

const T = (en: string, vi: string) => ({ en, vi });

/** A scenario that walks every actor of the renderer once, with every fault switch the renderer has. */
export function scenarioFor(renderer: keyof typeof RENDERER_LIST.renderers): FlowScenario {
  const rule = RENDERER_LIST.renderers[renderer];
  return {
    version: 1,
    renderer,
    title: T(`Flow of ${renderer}`, `Luồng ${renderer}`),
    actors: rule.actors.map((key) => ({ key, label: T(`Name ${key}`, `Tên ${key}`) })),
    steps: rule.actors.map((actor, index) => ({
      actor,
      title: T(`Step ${index} ${actor}`, `Bước ${index} ${actor}`),
      text: T(`Text ${actor}`, `Chữ ${actor}`),
      log: [
        {
          source: actor,
          message: `event ${index} <b>x</b>`,
          status: index === 0 ? 'ok' : null,
          ms: index * 10,
        },
      ],
    })),
    toggles: rule.toggles.map((key) => ({
      key,
      label: T(`Fault ${key}`, `Lỗi ${key}`),
      affects: [rule.actors[2]!],
    })),
    beforeAfter: [
      { label: T('Speed', 'Tốc độ'), before: T('24 h', '24 giờ'), after: T('60 min', '60 phút') },
    ],
    staticCaption: T('Caption en', 'Chú thích vi'),
  };
}

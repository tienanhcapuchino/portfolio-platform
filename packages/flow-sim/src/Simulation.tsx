import { SimulationHost } from './SimulationHost';
import { configure, flowBlock, loanBlock } from './proto-stage';
import type { FlowLocale, ProtoFlow } from './scenario';
import { stageOptions } from './stage-options';

export interface SimulationProps {
  /** The project: the simulation of a case study is told apart by it (the id of the markup of the prototype). */
  readonly slug: string;
  readonly flow: ProtoFlow;
  readonly locale: FlowLocale;
}

/**
 * One simulation: the pictures, the words of the step, the buttons and the message log. The drawing and the timing are the
 * code of the prototype (`proto-stage.ts`). This server component draws the first picture; `SimulationHost` starts it once the
 * page is there. Without script the first picture and the first words stay as the server wrote them.
 */
export function Simulation(props: SimulationProps) {
  configure(stageOptions(props, false));
  const html = props.flow.renderer === 'cabinet-stepper' ? loanBlock() : flowBlock(props.slug);
  return <SimulationHost {...props} html={html} />;
}

import type { ReactNode } from 'react';
import type { FlowLocale } from './model';
import type { RendererId } from './renderers';

/** What a scene needs to know to draw one moment of the flow. */
export interface SceneState {
  readonly locale: FlowLocale;
  /** The name of an actor, or its key when the scenario gave none. */
  readonly label: (key: string) => string;
  /** The actor the token is on, or null for the still picture. */
  readonly active: string | null;
  /** True for an actor the token has already reached. */
  readonly seen: (key: string) => boolean;
  /** True for an actor that a fault switch has taken down. */
  readonly down: (key: string) => boolean;
  /** How far the flow has got, 0 to 1. */
  readonly progress: number;
  /** The index of the step, and the number of steps. The still picture stands on the last one. */
  readonly step: number;
  readonly steps: number;
  /** How many earlier steps are on the same actor as this one. */
  readonly visit: number;
  /** True when the picture does not move. */
  readonly still: boolean;
}

export type Point = readonly [number, number];

/** Where the token stands for each actor: the same list that the scenes draw their parts at. */
export const POSITIONS: Readonly<Record<RendererId, Readonly<Record<string, Point>>>> = {
  'cabinet-stepper': {
    card: [70, 125],
    reader: [185, 125],
    cabinet: [330, 125],
    door: [440, 125],
    log: [570, 125],
  },
  'camera-db': {
    recorder: [86, 98],
    gateway: [212, 76],
    rabbitmq: [336, 112],
    processor: [420, 76],
    postgres: [420, 196],
    signalr: [520, 76],
    bell: [604, 140],
  },
  conveyor: {
    erp: [70, 199],
    server: [224, 199],
    mes: [360, 199],
    wms: [481, 199],
    screen: [589, 199],
  },
  'pc-grid': { checklist: [304, 30], grid: [106, 89], chart: [106, 89], excel: [461, 116] },
  'two-tanks': {
    legacy: [84, 60],
    export: [220, 118],
    mapping: [320, 118],
    reconcile: [420, 118],
    target: [556, 150],
  },
  lanes: {
    tenant: [64, 35],
    gateway: [173, 35],
    service: [290, 44],
    rabbitmq: [290, 176],
    meeting: [430, 150],
    analytics: [500, 65],
  },
  envelope: {
    visitor: [55, 70],
    cloudflare: [155, 36],
    nextjs: [255, 70],
    api: [355, 70],
    postgres: [460, 92],
    admin: [582, 140],
  },
};

/** Where the token stands on a step: the place of its actor, except the new system when the move has finished. */
export function tokenPoint(
  renderer: RendererId,
  actor: string,
  step: number,
  steps: number,
): Point {
  if (renderer === 'two-tanks' && actor === 'target' && step === steps - 1 && step > 0) {
    return [556, 60];
  }
  return POSITIONS[renderer][actor] ?? [0, 0];
}

/** The small pictures inside the parts of the stage. */
const ICONS: Readonly<Record<string, string>> = {
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7',
  web: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 9h18M7 6.5h.01M10 6.5h.01',
  server:
    'M5.5 3h13A1.5 1.5 0 0 1 20 4.5v4A1.5 1.5 0 0 1 18.5 10h-13A1.5 1.5 0 0 1 4 8.5v-4A1.5 1.5 0 0 1 5.5 3zM5.5 14h13a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-4A1.5 1.5 0 0 1 5.5 14zM8 6.5h.01M8 17.5h.01',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  gear: 'M15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
};

function Icon({ name, x, y, scale = 1 }: { name: string; x: number; y: number; scale?: number }) {
  return (
    <g
      className="sg-ic"
      transform={`translate(${x - 12 * scale} ${y - 12 * scale}) scale(${scale})`}
    >
      <g
        fill="none"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="currentColor"
      >
        <path d={ICONS[name]} />
      </g>
    </g>
  );
}

function actorClass(state: SceneState, key: string, extra = ''): string {
  return [
    'sg-n',
    extra,
    state.active === key ? 'on lit' : '',
    state.seen(key) ? 'seen' : '',
    state.down(key) ? 'down' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function Cross({ x, y, r = 14 }: { x: number; y: number; r?: number }) {
  return (
    <path
      className="sg-x on"
      d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`}
    />
  );
}

/** A rounded square with a small picture in it, the name under it, and a cross when a fault has taken it down. */
function Box({
  s,
  k,
  x,
  y,
  w = 62,
  h = 62,
  icon,
  label = true,
}: {
  s: SceneState;
  k: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  icon?: string;
  label?: boolean;
}) {
  return (
    <g className={actorClass(s, k)} data-actor={k}>
      <rect className="sg-box" x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} />
      {icon ? <Icon name={icon} x={x} y={y} /> : null}
      {label ? (
        <text className="sg-t" x={x} y={y + h / 2 + 18} textAnchor="middle">
          {s.label(k)}
        </text>
      ) : null}
      {s.down(k) ? <Cross x={x} y={y} /> : null}
    </g>
  );
}

function Cylinder({
  s,
  k,
  x,
  y,
  label,
  anchor = 'middle',
}: {
  s: SceneState;
  k: string;
  x: number;
  y: number;
  label: { x: number; y: number };
  anchor?: 'middle' | 'start';
}) {
  return (
    <g className={actorClass(s, k, 'sg-db')} data-actor={k}>
      <path className="sg-box" d={`M${x - 24} ${y - 20}v40c0 5 10.7 9 24 9s24-4 24-9v-40`} />
      <ellipse className="sg-box" cx={x} cy={y - 20} rx={24} ry={8} />
      {s.down(k) ? <Cross x={x} y={y} r={12} /> : null}
      <text className="sg-t" x={label.x} y={label.y} textAnchor={anchor}>
        {s.label(k)}
      </text>
    </g>
  );
}

const tr = (s: SceneState, en: string, vi: string) => (s.locale === 'vi' ? vi : en);

function Badge({
  x,
  y,
  w,
  h = 24,
  text,
  show,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  text: string;
  show: boolean;
}) {
  return (
    <g className={`sg-badge${show ? ' vis' : ''}`}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

function Cabinet(s: SceneState) {
  const P = POSITIONS['cabinet-stepper'];
  return (
    <>
      <path className="sg-line dash" d="M100 125H282M378 125H415M465 125H535" />
      <Box s={s} k="card" x={P.card![0]} y={P.card![1]} w={62} h={42} icon="user" />
      <Box s={s} k="reader" x={P.reader![0]} y={P.reader![1]} w={52} h={66} icon="link" />
      <g className={actorClass(s, 'cabinet')} data-actor="cabinet">
        <rect className="sg-cab" x={282} y={62} width={96} height={126} rx={10} />
        <rect className="sg-cab-in" x={290} y={70} width={80} height={110} rx={5} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect
            key={i}
            className="sg-slot"
            x={298 + (i % 2) * 34}
            y={78 + Math.floor(i / 2) * 34}
            width={30}
            height={28}
            rx={3}
          />
        ))}
        <text className="sg-t" x={330} y={212} textAnchor="middle">
          {s.label('cabinet')}
        </text>
      </g>
      <g className={`${actorClass(s, 'door')}${s.seen('door') ? ' open' : ''}`} data-actor="door">
        <rect className="sg-box" x={415} y={100} width={50} height={50} rx={6} />
        <path className="sg-line" d="M455 118v14" />
        <text className="sg-t" x={440} y={172} textAnchor="middle">
          {s.label('door')}
        </text>
      </g>
      <g className={actorClass(s, 'log')} data-actor="log">
        <rect className="sg-box" x={535} y={98} width={70} height={54} rx={8} />
        <path className="sg-line" d="M547 114h46M547 126h46M547 138h30" />
        <text className="sg-t" x={570} y={170} textAnchor="middle">
          {s.label('log')}
        </text>
      </g>
    </>
  );
}

function CameraDb(s: SceneState) {
  const down = s.down('postgres');
  return (
    <>
      <path className="sg-line dash" d="M160 112H600M420 166V176" />
      <g className={actorClass(s, 'recorder')} data-actor="recorder">
        <rect className="sg-cam" x={16} y={38} width={140} height={148} rx={10} />
        <circle className="sg-face" cx={86} cy={98} r={20} />
        <path className="sg-face" d="M50 168c4-24 18-36 36-36s32 12 36 36" />
        <g className={`sg-scan${s.active === 'recorder' ? ' vis' : ''}`}>
          <rect x={58} y={70} width={56} height={58} rx={4} />
        </g>
        <text className="sg-t" x={86} y={208} textAnchor="middle">
          {s.label('recorder')}
        </text>
      </g>
      <Box s={s} k="gateway" x={212} y={112} w={56} h={56} icon="link" />
      <g className={actorClass(s, 'rabbitmq')} data-actor="rabbitmq">
        <rect className="sg-box" x={270} y={92} width={96} height={40} rx={20} />
        <g className={`sg-q${down ? ' held' : ''}`}>
          <rect x={282} y={104} width={14} height={16} rx={2} />
          <rect x={300} y={104} width={14} height={16} rx={2} />
        </g>
        <text className="sg-t" x={318} y={158} textAnchor="middle">
          {s.label('rabbitmq')}
        </text>
      </g>
      <Box s={s} k="processor" x={420} y={112} w={56} h={56} icon="server" />
      <Cylinder s={s} k="postgres" x={420} y={198} label={{ x: 470, y: 208 }} anchor="start" />
      <Box s={s} k="signalr" x={520} y={112} w={56} h={56} icon="link" />
      <g className={actorClass(s, 'bell')} data-actor="bell">
        <Icon name="bell" x={604} y={112} scale={1.6} />
      </g>
      <Badge x={606} y={80} w={28} h={20} text="+1" show={s.seen('bell')} />
    </>
  );
}

function Conveyor(s: SceneState) {
  return (
    <>
      <rect className="sg-belt" x={16} y={214} width={608} height={22} rx={11} />
      <path className="sg-run" d="M30 225H610" />
      <Box s={s} k="erp" x={70} y={96} w={66} h={62} icon="server" />
      <g className={actorClass(s, 'server')} data-actor="server">
        <rect className="sg-box" x={160} y={56} width={128} height={86} rx={12} />
        <text className="sg-tb" x={224} y={78} textAnchor="middle">
          {s.label('server')}
        </text>
        {[
          [tr(s, 'Received', 'Đã nhận'), 1],
          [tr(s, 'Production', 'Sản xuất'), 2],
          [tr(s, 'Warehouse', 'Kho'), 3],
        ].map(([text, from], i) => (
          <g key={String(text)}>
            <g className={`sg-led${s.step >= Number(from) ? ' vis' : ''}`}>
              <circle cx={178} cy={96 + i * 16} r={5} />
            </g>
            <text className="sg-t sm" x={190} y={100 + i * 16}>
              {text}
            </text>
          </g>
        ))}
        {s.down('server') ? <Cross x={224} y={99} r={18} /> : null}
      </g>
      <g className={actorClass(s, 'mes', 'sg-mes')} data-actor="mes">
        <rect className="sg-box" x={324} y={64} width={72} height={72} rx={12} />
        <g className="sg-spin">
          <Icon name="gear" x={360} y={100} scale={1.5} />
        </g>
        <text className="sg-t" x={360} y={158} textAnchor="middle">
          {s.label('mes')}
        </text>
      </g>
      <g className={actorClass(s, 'wms')} data-actor="wms">
        <rect className="sg-box" x={436} y={60} width={90} height={80} rx={10} />
        <path className="sg-line" d="M446 88h70M446 114h70" />
        <g className={`sg-crate${s.step >= 3 ? ' vis' : ''}`}>
          <rect x={452} y={96} width={18} height={16} rx={2} />
        </g>
        <text className="sg-t" x={481} y={158} textAnchor="middle">
          {s.label('wms')}
        </text>
      </g>
      <g className={actorClass(s, 'screen')} data-actor="screen">
        <rect className="sg-screen" x={550} y={66} width={78} height={54} rx={6} />
        <text className="sg-scr" x={589} y={90} textAnchor="middle">
          ORD-1042
        </text>
        <text className="sg-scr sm" x={589} y={106} textAnchor="middle">
          {s.step >= 3
            ? tr(s, 'in warehouse', 'đã vào kho')
            : s.step >= 1
              ? tr(s, 'in production', 'đang sản xuất')
              : ''}
        </text>
        <text className="sg-t" x={589} y={158} textAnchor="middle">
          {s.label('screen')}
        </text>
      </g>
    </>
  );
}

const BAD_PCS: readonly number[] = [23, 41];
const CHECKS = ['Disk health', 'Memory', 'Battery', 'Drivers'] as const;

/** Which page of the card is open: 0 the checklist, 1 the count, 2 the result sent, 3 the history, 4 the spreadsheet. */
function pcView(s: SceneState): number {
  switch (s.active) {
    case 'checklist':
      return 0;
    case 'grid':
      return Math.min(3, 1 + s.visit);
    case 'chart':
      return 3;
    case 'excel':
      return 4;
    default:
      return 4;
  }
}

function PcGrid(s: SceneState) {
  const view = pcView(s);
  const filled = view >= 1;
  const shown = (n: number) => (view === n ? ' vis' : '');
  return (
    <>
      <g className={actorClass(s, 'grid')} data-actor="grid">
        {Array.from({ length: 60 }, (_, i) => (
          <rect
            key={i}
            className="sg-pc"
            data-s={filled ? (BAD_PCS.includes(i) ? 'bad' : 'ok') : undefined}
            style={{ transitionDelay: `${i * 22}ms` }}
            x={18 + (i % 10) * 26}
            y={30 + Math.floor(i / 10) * 26}
            width={20}
            height={15}
            rx={3}
          />
        ))}
        <text className="sg-t sm" x={18} y={200}>
          {tr(s, 'Each square stands for about', 'Mỗi ô là khoảng')}
        </text>
        <text className="sg-t sm" x={18} y={216}>
          {tr(s, '85 of the 5,070 computers', '85 trong 5.070 máy')}
        </text>
      </g>
      <rect className="sg-card" x={300} y={22} width={322} height={200} rx={14} />
      <g className={`sg-view${shown(0)} ${actorClass(s, 'checklist')}`} data-actor="checklist">
        <text className="sg-t" x={324} y={44}>
          {tr(s, 'Checklist: office laptop, v3', 'Checklist: laptop văn phòng, v3')}
        </text>
        {CHECKS.map((x, i) => (
          <g key={x}>
            <rect className="sg-chk" x={324} y={56 + i * 34} width={16} height={16} rx={4} />
            <text className="sg-tb" x={352} y={69 + i * 34}>
              {x}
            </text>
          </g>
        ))}
      </g>
      <g className={`sg-view${shown(1)}`}>
        <text className="sg-big" x={461} y={118} textAnchor="middle">
          5,070
        </text>
        <text className="sg-t" x={461} y={146} textAnchor="middle">
          {tr(s, 'computers checked', 'máy đã kiểm')}
        </text>
      </g>
      <g className={`sg-view${shown(2)}`}>
        <text className="sg-big" x={461} y={118} textAnchor="middle">
          201
        </text>
        <text className="sg-t" x={461} y={146} textAnchor="middle">
          POST /results, PC-0412
        </text>
      </g>
      <g className={`sg-view${shown(3)} ${actorClass(s, 'chart')}`} data-actor="chart">
        <text className="sg-t" x={324} y={44}>
          {tr(s, 'PC-0412, last 7 runs', 'PC-0412, 7 lần gần nhất')}
        </text>
        {[60, 64, 58, 70, 66, 72, 40].map((h, i) => (
          <rect
            key={i}
            className={`sg-bar${i === 6 ? ' bad' : ''}`}
            x={340 + i * 38}
            y={196 - h * 1.8}
            width={22}
            height={h * 1.8}
            rx={3}
          />
        ))}
      </g>
      <g className={`sg-view${shown(4)} ${actorClass(s, 'excel')}`} data-actor="excel">
        <rect className="sg-xl" x={410} y={58} width={102} height={118} rx={8} />
        <path className="sg-xlg" d="M410 96h102M410 124h102M410 152h102M444 58v118M478 58v118" />
        <text className="sg-t" x={461} y={200} textAnchor="middle">
          {`qc-report.xlsx, 5,070 ${tr(s, 'rows', 'dòng')}`}
        </text>
      </g>
    </>
  );
}

/** How full each tank is on a step, 0 to 1: the old one empties as the new one fills. */
function levels(s: SceneState): { readonly a: number; readonly b: number } {
  const last = s.steps - 1;
  if (s.step === 0) {
    return { a: 1, b: 0 };
  }
  if (s.step >= last) {
    return { a: 0.02, b: 1 };
  }
  const t = (s.step - 1) / Math.max(1, last - 2);
  return { a: 0.88, b: 0.12 * Math.min(1, t + 0.2) };
}

function TwoTanks(s: SceneState) {
  const { a, b } = levels(s);
  const people = s.step === s.steps - 1 && s.steps > 1;
  return (
    <>
      <g className={actorClass(s, 'legacy')} data-actor="legacy">
        <rect className="sg-tank" x={28} y={36} width={112} height={164} rx={14} />
        <rect
          className="sg-lv"
          x={34}
          y={42}
          width={100}
          height={152}
          rx={10}
          style={{ transform: `scaleY(${a})` }}
        />
        <text className="sg-t" x={84} y={224} textAnchor="middle">
          {s.label('legacy')}
        </text>
      </g>
      <path className="sg-pipe" d="M140 118H500" />
      {(
        [
          ['export', 220],
          ['mapping', 320],
          ['reconcile', 420],
        ] as const
      ).map(([key, x]) => (
        <g key={key} className={actorClass(s, key)} data-actor={key}>
          <circle className="sg-box" cx={x} cy={118} r={18} />
          <text className="sg-t" x={x} y={160} textAnchor="middle">
            {s.label(key)}
          </text>
          {s.down(key) ? <Cross x={x} y={118} r={10} /> : null}
        </g>
      ))}
      <g className={actorClass(s, 'target')} data-actor="target">
        <rect className="sg-tank" x={500} y={36} width={112} height={164} rx={14} />
        <rect
          className="sg-lv"
          x={506}
          y={42}
          width={100}
          height={152}
          rx={10}
          style={{ transform: `scaleY(${b})` }}
        />
        <text className="sg-t" x={556} y={224} textAnchor="middle">
          {s.label('target')}
        </text>
      </g>
      <Badge x={372} y={62} w={96} text="1,000 = 1,000" show={s.seen('reconcile')} />
      <g className={`sg-ppl${people ? ' vis' : ''}`}>
        {[0, 1, 2, 3].map((i) => (
          <Icon key={i} name="user" x={526 + i * 20} y={22} scale={0.8} />
        ))}
      </g>
    </>
  );
}

const TENANTS = ['SG', 'JP', 'VN', 'AU', 'US', 'UK'] as const;
const SEGMENTS = [60, 140, 96, 120, 80, 150] as const;

function Lanes(s: SceneState) {
  return (
    <>
      <g className={actorClass(s, 'tenant')} data-actor="tenant">
        {TENANTS.map((code, i) => (
          <g key={code} className={`sg-ten t${i}${i === 0 ? ' me' : ''}`}>
            <rect x={18} y={22 + i * 34} width={92} height={26} rx={13} />
            <text x={64} y={39 + i * 34} textAnchor="middle">
              {`${tr(s, 'Client', 'Khách')} ${code}`}
            </text>
          </g>
        ))}
      </g>
      <g className={actorClass(s, 'gateway')} data-actor="gateway">
        <rect className="sg-gate" x={160} y={22} width={26} height={196} rx={8} />
        <text className="sg-t" x={173} y={238} textAnchor="middle">
          {s.label('gateway')}
        </text>
      </g>
      <g className={actorClass(s, 'service')} data-actor="service">
        <rect className="sg-box" x={238} y={44} width={104} height={56} rx={12} />
        <text className="sg-tb" x={290} y={77} textAnchor="middle">
          {s.label('service')}
        </text>
        {s.down('service') ? <Cross x={290} y={72} r={12} /> : null}
      </g>
      <g className={actorClass(s, 'rabbitmq')} data-actor="rabbitmq">
        <rect className="sg-box" x={244} y={156} width={92} height={40} rx={20} />
        <text className="sg-tb" x={290} y={181} textAnchor="middle">
          {s.label('rabbitmq')}
        </text>
        {s.down('rabbitmq') ? <Cross x={290} y={176} r={12} /> : null}
      </g>
      <g className={actorClass(s, 'meeting')} data-actor="meeting">
        <rect className="sg-box" x={376} y={151} width={108} height={50} rx={12} />
        <text className="sg-tb" x={430} y={181} textAnchor="middle">
          {s.label('meeting')}
        </text>
      </g>
      <g className={actorClass(s, 'analytics')} data-actor="analytics">
        <rect className="sg-card" x={392} y={26} width={230} height={102} rx={12} />
        <text className="sg-t" x={408} y={50}>
          {s.label('analytics')}
        </text>
        {SEGMENTS.map((w, i) => (
          <rect
            key={i}
            className={`sg-seg t${i}${i === 0 ? ' me' : ''}`}
            x={408}
            y={62 + i * 9.5}
            width={w}
            height={6}
            rx={3}
          />
        ))}
      </g>
      <path
        className="sg-line dash"
        d="M110 35H160M186 72H238M290 100V156M336 176H376M484 176H560V128"
      />
    </>
  );
}

function Envelope(s: SceneState) {
  return (
    <>
      <path className="sg-line dash" d="M60 120H580" />
      <Box s={s} k="visitor" x={55} y={120} icon="user" />
      <g className={actorClass(s, 'cloudflare')} data-actor="cloudflare">
        <rect className="sg-wall" x={138} y={50} width={34} height={140} rx={6} />
        <text className="sg-t" x={155} y={214} textAnchor="middle">
          {s.label('cloudflare')}
        </text>
      </g>
      <g className={`sg-bot${s.active === 'cloudflare' ? ' vis' : ''}`}>
        <rect x={98} y={66} width={22} height={15} rx={2} />
        <path d="M98 66l11 8 11-8" />
        <text x={109} y={60} textAnchor="middle">
          bot
        </text>
      </g>
      <Box s={s} k="nextjs" x={255} y={120} icon="web" />
      <Box s={s} k="api" x={355} y={120} icon="server" />
      <Cylinder s={s} k="postgres" x={460} y={144} label={{ x: 460, y: 194 }} />
      <Badge
        x={408}
        y={44}
        w={104}
        text={tr(s, 'deletes in 6 months', 'tự xóa sau 6 tháng')}
        show={s.seen('postgres')}
      />
      <g className={actorClass(s, 'admin')} data-actor="admin">
        <rect className="sg-box" x={556} y={78} width={52} height={88} rx={10} />
        <path className="sg-line" d="M574 154h16" />
        <text className="sg-t" x={582} y={190} textAnchor="middle">
          {s.label('admin')}
        </text>
      </g>
      <Badge x={550} y={96} w={64} h={22} text="2FA ✓" show={s.seen('admin')} />
    </>
  );
}

const SCENES: Readonly<Record<RendererId, (state: SceneState) => ReactNode>> = {
  'cabinet-stepper': Cabinet,
  'camera-db': CameraDb,
  conveyor: Conveyor,
  'pc-grid': PcGrid,
  'two-tanks': TwoTanks,
  lanes: Lanes,
  envelope: Envelope,
};

export function Scene({
  renderer,
  state,
}: {
  readonly renderer: RendererId;
  readonly state: SceneState;
}) {
  return <>{SCENES[renderer](state)}</>;
}

/** The token is a crate on the conveyor, a letter for the envelope, a ring on the grid, a block in the tanks, a dot elsewhere. */
export function TokenShape({ renderer }: { readonly renderer: RendererId }) {
  switch (renderer) {
    case 'conveyor':
      return (
        <g className="crate">
          <rect x={-15} y={-13} width={30} height={26} rx={3} />
          <path d="M-15 -4h30" />
          <text x={0} y={9} textAnchor="middle">
            1042
          </text>
        </g>
      );
    case 'envelope':
      return <path d="M-13 -9h26v18h-26zM-13 -9l13 10 13-10" />;
    case 'pc-grid':
      return <rect className="ring" x={-14} y={-11} width={28} height={22} rx={5} />;
    case 'two-tanks':
      return <rect className="blk" x={-17} y={-10} width={34} height={20} rx={4} />;
    case 'lanes':
      return <circle className="ten" r={10} />;
    default:
      return <circle r={8} />;
  }
}

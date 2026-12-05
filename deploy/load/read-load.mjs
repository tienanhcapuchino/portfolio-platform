// Load generator of the read latency measurement (scripts/measure-read-latency.ps1). It runs in a
// container of the Compose network and calls the api directly. It sends a fixed rate of requests,
// spread evenly over the six public read endpoints, first a warm up that is not measured and then
// the measured window. It prints one JSON document with what it saw; the percentiles that count
// are taken by the script from the api's own request log.
const settings = {
  target: required('TARGET_URL'),
  rate: positive('RATE_PER_SECOND'),
  warmup: positive('WARMUP_SECONDS'),
  duration: positive('DURATION_SECONDS'),
  projects: positive('PROJECT_COUNT'),
  posts: positive('POST_COUNT'),
};

const pad = (n) => String(n).padStart(3, '0');

const groups = [
  { name: 'profile', path: () => '/api/public/profile' },
  { name: 'projects', path: () => '/api/public/projects' },
  {
    name: 'project',
    path: (n) => `/api/public/projects/sample-scale-project-${pad((n % settings.projects) + 1)}`,
  },
  { name: 'posts', path: () => '/api/public/posts' },
  {
    name: 'post',
    path: (n) => `/api/public/posts/sample-scale-post-${pad((n % settings.posts) + 1)}`,
  },
  { name: 'page', path: () => '/api/public/pages/privacy' },
];

const samples = [];
const warmupRequests = settings.warmup * settings.rate;
const totalRequests = (settings.warmup + settings.duration) * settings.rate;
let measuredStart = null;
let measuredEnd = null;

async function fire(group, n, measured) {
  const started = performance.now();
  const sentAt = Date.now();
  let status = 0;
  let bytes = 0;
  try {
    const response = await fetch(settings.target + group.path(n), {
      headers: { accept: 'application/json' },
    });
    bytes = (await response.arrayBuffer()).byteLength;
    status = response.status;
  } catch {
    status = 0;
  }
  const finished = Date.now();
  if (measured) {
    measuredStart = measuredStart === null ? sentAt : Math.min(measuredStart, sentAt);
    measuredEnd = measuredEnd === null ? finished : Math.max(measuredEnd, finished);
    samples.push({ group: group.name, status, bytes, ms: performance.now() - started });
  }
}

const begin = performance.now();
const pending = [];
for (let i = 0; i < totalRequests; i++) {
  const wait = begin + (i * 1000) / settings.rate - performance.now();
  if (wait > 1) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  pending.push(fire(groups[i % groups.length], Math.floor(i / groups.length), i >= warmupRequests));
}
await Promise.all(pending);

const report = {
  windowStart: new Date(measuredStart).toISOString(),
  windowEnd: new Date(measuredEnd).toISOString(),
  groups: {},
};
for (const group of groups) {
  const own = samples.filter((sample) => sample.group === group.name);
  const times = own.map((sample) => sample.ms).sort((a, b) => a - b);
  const statuses = {};
  for (const sample of own) {
    statuses[sample.status] = (statuses[sample.status] ?? 0) + 1;
  }
  report.groups[group.name] = {
    count: own.length,
    statuses,
    maxBytes: own.reduce((max, sample) => Math.max(max, sample.bytes), 0),
    clientP95Ms:
      times.length === 0 ? null : Math.round(times[Math.ceil(0.95 * times.length) - 1] * 10) / 10,
  };
}
console.log(JSON.stringify(report));

function required(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`missing variable ${name}`);
    process.exit(2);
  }
  return value;
}

function positive(name) {
  const value = Number(required(name));
  if (!Number.isInteger(value) || value < 1) {
    console.error(`variable ${name} must be a positive integer`);
    process.exit(2);
  }
  return value;
}

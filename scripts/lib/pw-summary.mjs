// Turns the JSON report of a Playwright run into a short Markdown summary that Claude Code can read instead of a log:
// counts, then for each failed test its file and line, its title, the first lines of its error and the text
// attachments it left (the *-diff.txt of the parity run). Usage: node scripts/lib/pw-summary.mjs <results.json> <summary.md> [title]
import fs from 'node:fs';
import path from 'node:path';

const [input, output, title = 'Playwright'] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: node scripts/lib/pw-summary.mjs <results.json> <summary.md> [title]');
  process.exit(2);
}
const ansi = new RegExp(String.fromCharCode(27) + '\\[[0-9;]*m', 'g');
const clean = (s) => String(s ?? '').replace(ansi, '');
const md = [];

if (!fs.existsSync(input)) {
  md.push(
    `# ${title}: no report`,
    '',
    `\`${input}\` was not written: the run stopped before the tests (see the console).`,
  );
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, md.join('\n') + '\n');
  process.exit(0);
}

const report = JSON.parse(fs.readFileSync(input, 'utf8'));
const failed = [];
const notRun = [];
// Pictures the parity run could not compare (annotation "not compared"): never left out in silence.
const notCompared = [];
const walk = (suite, trail) => {
  const here = suite.title ? [...trail, suite.title] : trail;
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const last = test.results?.at(-1);
      const name = [...here.slice(1), spec.title].join(' › ');
      for (const a of test.annotations ?? []) {
        if (a.type === 'not compared') notCompared.push(a.description);
      }
      const where = `${spec.file}:${spec.line}`;
      if (test.status === 'unexpected' || test.status === 'flaky') {
        failed.push({
          name,
          where,
          project: test.projectName,
          flaky: test.status === 'flaky',
          result: last,
        });
      } else if (
        test.status === 'skipped' &&
        !(test.annotations ?? []).some((a) => a.type === 'skip')
      ) {
        notRun.push({ name, where, project: test.projectName });
      }
    }
  }
  for (const child of suite.suites ?? []) walk(child, here);
};
for (const suite of report.suites ?? []) walk(suite, []);

const s = report.stats ?? {};
const minutes = s.duration ? (s.duration / 60000).toFixed(1) : '?';
md.push(
  `# ${title}: ${s.unexpected ? `${s.unexpected} failed` : 'passed'}`,
  '',
  `${s.expected ?? 0} passed, ${s.unexpected ?? 0} failed, ${s.flaky ?? 0} flaky, ${s.skipped ?? 0} skipped or not run, ${minutes} min.`,
);
if (notCompared.length) {
  md.push('', `${notCompared.length} pictures not compared (listed at the end).`);
}
if (failed.length) {
  md.push('', 'Run only the failed tests again: add `-LastFailed` (Playwright `--last-failed`).');
}
for (const f of failed) {
  md.push(
    '',
    `## ${f.flaky ? 'FLAKY' : 'FAILED'}: ${f.name}`,
    '',
    `\`${f.where}\`, project \`${f.project}\``,
    '',
  );
  const errors = f.result?.errors?.length
    ? f.result.errors
    : f.result?.error
      ? [f.result.error]
      : [];
  for (const e of errors.slice(0, 3)) {
    const text = clean(e.message ?? e.value ?? '')
      .split('\n')
      .slice(0, 25)
      .join('\n');
    md.push('```text', text, '```');
    if (e.location) md.push(`at \`${e.location.file}:${e.location.line}\``);
  }
  for (const a of f.result?.attachments ?? []) {
    if (!a.contentType?.startsWith('text/')) continue;
    const body = a.body
      ? Buffer.from(a.body, 'base64').toString('utf8')
      : a.path && fs.existsSync(a.path)
        ? fs.readFileSync(a.path, 'utf8')
        : '';
    if (!body || body.trim() === 'Khớp') continue;
    md.push(
      '',
      `Attachment \`${a.name}\` (first 40 lines):`,
      '```text',
      clean(body).split('\n').slice(0, 40).join('\n'),
      '```',
    );
  }
}
if (notRun.length) {
  md.push('', `## Did not run (${notRun.length})`, '');
  for (const n of notRun.slice(0, 40)) md.push(`- \`${n.where}\` ${n.name}`);
}
if (notCompared.length) {
  md.push('', `## Pictures not compared (${notCompared.length})`, '');
  for (const picture of notCompared) md.push(`- ${picture}`);
}
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, md.join('\n') + '\n');
console.log(`Summary for Claude Code: ${output}`);

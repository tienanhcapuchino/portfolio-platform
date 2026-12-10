// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const cwd = fileURLToPath(new URL('../../../', import.meta.url));

async function messagesFor(code: string): Promise<string[]> {
  const eslint = new ESLint({ cwd });
  const [result] = await eslint.lintText(code, { filePath: 'src/features/sample/Sample.tsx' });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId === 'no-restricted-syntax')
    .map((message) => message.message);
}

describe('admin lint rules (NFR1.36, NFR6.21)', () => {
  it('rejects dangerouslySetInnerHTML', { timeout: 120000 }, async () => {
    const found = await messagesFor(
      'export function Sample({ html }: { html: string }) { return <div dangerouslySetInnerHTML={{ __html: html }} />; }\n',
    );

    expect(found).toEqual(['dangerouslySetInnerHTML is not allowed in the admin.']);
  });

  it('accepts plain JSX', { timeout: 120000 }, async () => {
    const found = await messagesFor('export function Sample() { return <div>text</div>; }\n');

    expect(found).toEqual([]);
  });
});

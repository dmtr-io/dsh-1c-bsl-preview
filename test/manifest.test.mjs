import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('package manifest describes the published bundle', () => {
  assert.equal(pkg.name, 'dsh-1c-bsl-preview');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.private, undefined);
  assert.ok(typeof pkg.engines?.dsh === 'string' && pkg.engines.dsh.length > 0);
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh?.client?.platform, 'web');
  assert.deepEqual(pkg.dsh.client.inject, [
    '@deepseek-ai/dsh-client-ui-sidebar-documentpreview',
    '@deepseek-ai/dsh-client-ui-sidebar-right',
  ]);
  assert.equal(pkg.exports['.'], './index.js');
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.exports['./package.json'], './package.json');
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
  assert.equal(pkg.exports['./icon'], './icon.svg');
  for (const entry of pkg.files) {
    if (entry.includes('*')) continue;
    assert.ok(fs.existsSync(path.join(root, entry)), 'missing packaged file: ' + entry);
  }
  assert.ok(fs.readdirSync(path.join(root, 'locale')).includes('ru.json'));
});

test('patch row and client registration use the package name', () => {
  const patch = read('cordis.patch.yml');
  assert.match(patch, new RegExp("name:\\s*['\"]" + pkg.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "['\"]"));
  const client = read('client.js');
  assert.match(client, new RegExp("id:\\s*'" + pkg.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "'"));
  assert.match(client, new RegExp("const ID = '" + pkg.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "/bsl'"));
});

test('locale metadata has titles, descriptions, and existing detail documents', () => {
  for (const lang of ['ru', 'en', 'zh']) {
    const locale = JSON.parse(read('locale/' + lang + '.json'));
    assert.ok(locale.meta?.title, lang + ': meta.title');
    assert.ok(locale.meta?.description, lang + ': meta.description');
    if (locale.meta.detail !== undefined) {
      const file = path.join(root, locale.meta.detail);
      assert.ok(fs.existsSync(file), lang + ': missing detail ' + locale.meta.detail);
    }
  }
});

test('icon and repository documents are present', () => {
  const icon = path.join(root, 'icon.svg');
  assert.ok(fs.existsSync(icon));
  assert.ok(fs.statSync(icon).size <= 256 * 1024);
  for (const file of ['README.md', 'README.en.md', 'LICENSE', '.gitignore', '.gitattributes', 'CONTRIBUTING.md', 'CONTRIBUTING.en.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md', '.github/workflows/ci.yml', '.github/workflows/release.yml', '.github/PULL_REQUEST_TEMPLATE.md', '.github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/feature_request.yml', '.github/ISSUE_TEMPLATE/config.yml', 'docs/DETAIL.md', 'docs/DETAIL.en.md', 'docs/code-of-conduct.ru.md', 'AGENTS.md', 'docs/images/preview.png']) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
});

test('preview image is a 16:9 PNG screenshot', () => {
  const bytes = fs.readFileSync(path.join(root, 'docs/images/preview.png'));
  assert.ok(bytes.length <= 5 * 1024 * 1024);
  assert.deepEqual(Array.from(bytes.subarray(0, 8)), [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  assert.equal(width, 1084);
  assert.equal(height, 610);
  assert.ok(Math.abs(width / height - 16 / 9) < 0.01);
  assert.ok(read('README.md').includes('docs/images/preview.png'));
  assert.ok(read('README.en.md').includes('docs/images/preview.png'));
  assert.ok(read('docs/DETAIL.md').includes('images/preview.png'));
  assert.ok(read('docs/DETAIL.en.md').includes('images/preview.png'));
  assert.ok(!fs.existsSync(path.join(root, 'docs/preview.svg')));
});
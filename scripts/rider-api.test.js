import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { riderApi, validateDocument, validateItems } from '../server/rider-api.js';

const pdf = { name: 'rider.pdf', file: `data:application/pdf;base64,${Buffer.from('%PDF-1.4 test').toString('base64')}` };
const item = { name: '2 monitoare', category: 'Technical & Stage', tech: true, notes: '', page: 1, quote: '2 monitors' };
const wordFiles = [
  { name: 'rider.doc', mime: 'application/msword', bytes: Buffer.from([208,207,17,224,161,177,26,225]) },
  { name: 'rider.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', bytes: Buffer.concat([Buffer.from([80,75,3,4]), Buffer.from('[Content_Types].xml word/document.xml')]) },
];
test('Word signatures and MIME must match; generic ZIP is rejected', () => {
  for (const file of wordFiles) validateDocument({ name: file.name, file: `data:${file.mime};base64,${file.bytes.toString('base64')}` });
  assert.throws(() => validateDocument({ ...pdf, name: 'renamed.docx' }));
  assert.throws(() => validateDocument({ name: 'not-word.docx', file: `data:${wordFiles[1].mime};base64,${Buffer.from('PK\u0003\u0004random.zip').toString('base64')}` }));
  assert.deepEqual(validateItems({ items: [{ ...item, page: null }] }), [{ ...item, page: null }]);
});
test('Rejects disguised files and invalid AI results', () => {
  validateDocument(pdf);
  assert.throws(() => validateDocument({ ...pdf, file: 'data:application/pdf;base64,aGVsbG8=' }));
  assert.throws(() => validateItems({ items: [{ ...item, page: 0 }] }));
  assert.throws(() => validateItems({ items: [{ ...item, quote: '' }] }));
  assert.deepEqual(validateItems({ items: [item] }), [item]);
});
async function serve(t, env, upstream) {
  const handler = riderApi(env, upstream);
  const server = createServer((req, res) => handler(req, res, () => { res.writeHead(404); res.end(); }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }));
  return `http://127.0.0.1:${server.address().port}/api/rider`;
}
test('Missing key is explicit and cross-origin requests are blocked', async (t) => {
  const url = await serve(t, {}, () => { throw new Error('must not call AI'); });
  assert.deepEqual(await (await fetch(`${url}/status`)).json(), { configured: false });
  assert.equal((await fetch(`${url}/extract`, { method: 'POST' })).status, 503);
  assert.equal((await fetch(`${url}/status`, { headers: { origin: 'https://other.example' } })).status, 403);
});
test('Valid PDF uses server key and returns reviewable items', async (t) => {
  const url = await serve(t, { OPENAI_API_KEY: 'test-secret' }, async (_url, request) => {
    assert.equal(request.headers.Authorization, 'Bearer test-secret');
    const body = JSON.parse(request.body);
    assert.equal(body.store, false);
    assert.equal(body.input[0].content[0].file_data, pdf.file);
    return Response.json({ status: 'completed', output: [{ content: [{ type: 'output_text', text: JSON.stringify({ items: [item] }) }] }] });
  });
  const result = await fetch(`${url}/extract`, { method: 'POST', body: JSON.stringify(pdf) });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { items: [item] });
});
test('Incomplete output is never silently imported', async (t) => {
  const url = await serve(t, { OPENAI_API_KEY: 'test' }, async () => Response.json({ status: 'incomplete', output: [] }));
  assert.equal((await fetch(`${url}/extract`, { method: 'POST', body: JSON.stringify(pdf) })).status, 422);
});
test('DOC and DOCX reach the AI unchanged; Word pagination is omitted', async (t) => {
  for (const file of wordFiles) {
    const data = { name: file.name, file: `data:${file.mime};base64,${file.bytes.toString('base64')}` };
    const url = await serve(t, { OPENAI_API_KEY: 'test' }, async (_url, request) => {
      assert.equal(JSON.parse(request.body).input[0].content[0].file_data, data.file);
      return Response.json({ status: 'completed', output: [{ content: [{ type: 'output_text', text: JSON.stringify({ items: [item] }) }] }] });
    });
    const result = await fetch(`${url}/extract`, { method: 'POST', body: JSON.stringify(data) });
    assert.equal(result.status, 200);
    assert.equal((await result.json()).items[0].page, null);
  }
});

const assert = require('node:assert/strict');
const { after, afterEach, before, test } = require('node:test');
const nock = require('nock');
const zapier = require('zapier-platform-core');
const app = require('../index');
const run = zapier.createAppTester(app);
const api = 'https://api.acedata.cloud';
const authData = { api_key: 'offline-product-fixture', connection_name: 'Fixture only' };
const reference = 'https://example.test/first.png';
const finalVideo = 'https://example.test/final.mp4';
const finalImage = 'https://example.test/final.png';
const cases = [
  { key: 'veo_video', submit: '/veo/videos', lookup: '/veo/tasks',
    input: { action: 'image2video', model: 'veo31', prompt: 'Animate the scene.', image_urls: [reference] },
    body: { action: 'image2video', model: 'veo31', prompt: 'Animate the scene.', image_urls: [reference] },
    response: { data: [{ state: 'succeeded', video_url: finalVideo }] }, url: finalVideo },
  { key: 'seedream_image', submit: '/seedream/images', lookup: '/seedream/tasks',
    input: { model: 'doubao-seedream-5-5-261028', prompt: 'Make the background blue.', image: [reference] },
    body: { model: 'doubao-seedream-5-5-261028', prompt: 'Make the background blue.', response_format: 'url', image: [reference] },
    response: { data: [{ image_url: finalImage }] }, url: finalImage },
  { key: 'wan_video', submit: '/wan/videos', lookup: '/wan/tasks',
    input: { action: 'image2video', model: 'wan2.6-i2v', prompt: 'Animate the scene.', image_url: reference },
    body: { action: 'image2video', model: 'wan2.6-i2v', prompt: 'Animate the scene.', image_url: reference },
    response: { state: 'completed', video_url: finalVideo }, url: finalVideo },
];

before(() => nock.disableNetConnect());
after(() => nock.enableNetConnect());
afterEach(() => {
  const pending = nock.pendingMocks();
  nock.cleanAll();
  assert.deepEqual(pending, []);
});

for (const item of cases) {
  const id = `fixture-${item.key}`;
  const task = { id, finished_at: 1760000000, response: { success: true, task_id: id, ...item.response } };
  const submit = app.creates[`generate_${item.key}`].operation;
  const lookup = app.creates[`retrieve_${item.key}_task`].operation.perform;
  test(`${item.key} submits once and reads completed output from the original authenticated task`, async () => {
    nock(api).post(item.submit, (body) => {
      const { async, callback_url: callback, ...fields } = body;
      assert.equal(async, true);
      assert.match(callback, /^https:/);
      assert.deepEqual(fields, item.body);
      return true;
    }).matchHeader('authorization', 'Bearer offline-product-fixture').reply(200, { task_id: id });
    const queued = await run(submit.perform, { authData, inputData: item.input });
    assert.deepEqual(queued, { id, task_id: id, status: 'pending', success: false });
    nock(api).post(item.lookup, { action: 'retrieve', id })
      .matchHeader('authorization', 'Bearer offline-product-fixture').reply(200, task);
    const completed = await run(submit.performResume, {
      authData, outputData: { task_id: id }, cleanedRequest: { task_id: id, video_url: 'https://example.test/callback.mp4' },
    });
    assert.equal(completed.id, id);
    assert.deepEqual(completed.media_urls, [item.url]);
    assert.equal(completed.status, 'succeeded');
  });
  test(`${item.key} keeps a preview out of an unfinished result and rejects a different task`, async () => {
    nock(api).post(item.lookup, { action: 'retrieve', id }).reply(200, { ...task, finished_at: null, state: 'running' });
    const waiting = await run(lookup, { authData, inputData: { task_id: id } });
    assert.equal(waiting.status, 'pending');
    assert.deepEqual(waiting.media_urls, []);
    nock(api).post(item.lookup, { action: 'retrieve', id }).reply(200, { ...task, id: 'another-task' });
    await assert.rejects(run(lookup, { authData, inputData: { task_id: id } }), /task ID does not match/);
  });
}

test('video form validates models and the media required by their selected mode before a call', async () => {
  for (const [action, inputData] of [
    ['generate_veo_video', { action: 'text2video', model: 'veo31', prompt: 'Fixture', image_urls: [reference] }],
    ['generate_veo_video', { action: 'ingredients2video', model: 'veo31', prompt: 'Fixture', image_urls: [reference] }],
    ['generate_wan_video', { action: 'image2video', model: 'wan2.6-t2v', prompt: 'Fixture', image_url: reference }],
    ['generate_wan_video', { action: 'image2video', model: 'wan2.6-i2v', prompt: 'Fixture' }],
    ['generate_seedream_image', { model: 'doubao-seedream-5-5-261028', prompt: 'Fixture', image: Array(15).fill(reference) }],
  ]) {
    await assert.rejects(run(app.creates[action].operation.perform, { authData, inputData }));
  }
});

test('Google Search passes all six native search types and pagination to the exact endpoint', async () => {
  const search = app.creates.search_google_serp.operation;
  for (const [type, field] of [['search', 'organic'], ['images', 'images'], ['news', 'news'],
    ['maps', 'maps'], ['places', 'places'], ['videos', 'videos']]) {
    const sample = { [field]: [{ title: 'Result' }], unexpected: 'fixture only' };
    nock(api).post('/serp/google', { query: 'example', type, page: 2, number: 5 })
      .matchHeader('authorization', 'Bearer offline-product-fixture').reply(200, sample);
    const result = await run(search.perform, { authData, inputData: { query: 'example', type, page: 2, number: 5 } });
    assert.deepEqual(result, { [field]: sample[field] });
  }
  await assert.rejects(run(search.perform, { authData, inputData: { query: 'example', page: 101 } }), /whole number/);
});

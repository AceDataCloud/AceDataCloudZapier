const { actions, invalid } = require('../lib/media-task');
const input = require('../lib/media-inputs');

const models = {
  text2video: ['wan2.6-t2v', 'wan3.0-video'],
  image2video: ['wan2.6-i2v', 'wan2.6-i2v-flash', 'wan3.0-video'],
};
const config = {
  key: 'wan_video', label: 'Wan Video', actionLabel: 'Generate Wan Video', video: true,
  generate: '/wan/videos', tasks: '/wan/tasks',
  resultData: (response) => response.data ?? (response.video_url ? response : undefined),
  fields: [
    { key: 'action', label: 'Input Mode', type: 'string', required: true,
      choices: { text2video: 'Text to Video', image2video: 'Image to Video' } },
    { key: 'model', label: 'Wan Model', type: 'string', required: true,
      choices: [...new Set(Object.values(models).flat())] },
    { key: 'prompt', label: 'Prompt', type: 'text', required: true },
    { key: 'image_url', label: 'Reference Image URL', type: 'string',
      helpText: 'Required for image input. Leave empty for text input.' },
  ],
  build(z, data) {
    const action = input.choice(z, 'Wan input mode', data.action, Object.keys(models));
    const model = input.choice(z, 'Wan model for this mode', data.model, models[action]);
    const body = { action, model, prompt: input.prompt(z, data.prompt) };
    if (action === 'image2video') body.image_url = input.url(z, 'Reference image', data.image_url);
    else if (input.present(data.image_url)) invalid(z, 'Leave the reference image empty for text input.');
    return body;
  },
};
module.exports = { actions: actions(config) };

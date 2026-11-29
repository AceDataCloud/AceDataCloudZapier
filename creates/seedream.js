const { actions, invalid } = require('../lib/media-task');
const input = require('../lib/media-inputs');

const models = [
  'doubao-seedream-5-0-pro-260628', 'doubao-seedream-5-0-lite-260128',
  'doubao-seedream-5-5-261028', 'doubao-seedream-5-0-flash-260915',
  'doubao-seedream-4-0-250828', 'doubao-seedream-4-5-251128',
];
const config = {
  key: 'seedream_image', label: 'Seedream Image', actionLabel: 'Generate or Edit Seedream Image',
  generate: '/seedream/images', tasks: '/seedream/tasks',
  fields: [
    { key: 'model', label: 'Seedream Model', type: 'string', required: true, choices: models },
    { key: 'prompt', label: 'Prompt', type: 'text', required: true },
    { key: 'image', label: 'Reference Image URLs', type: 'string', list: true,
      helpText: 'Provide up to 14 public HTTPS reference images for editing, or leave empty for text-to-image.' },
  ],
  build(z, data) {
    const body = {
      model: input.choice(z, 'Seedream model', data.model, models),
      prompt: input.prompt(z, data.prompt),
      response_format: 'url',
    };
    const images = data.image ?? [];
    if (!Array.isArray(images) || images.length > 14) invalid(z, 'Use up to 14 reference image URLs.');
    if (images.length) body.image = images.map((url) => input.url(z, 'Reference image', url));
    return body;
  },
};
module.exports = { actions: actions(config) };

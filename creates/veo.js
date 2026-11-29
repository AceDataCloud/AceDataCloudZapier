const { actions, invalid } = require('../lib/media-task');
const input = require('../lib/media-inputs');

const textAndFrameModels = ['veo3', 'veo3-fast', 'veo31-fast', 'veo31'];
const ingredientsModel = 'veo31-fast-ingredients';
const modes = { text2video: 'Text to Video', image2video: 'Image to Video', ingredients2video: 'Reference Images to Video' };
const config = {
  key: 'veo_video', label: 'Veo Video', actionLabel: 'Generate Veo Video', video: true,
  generate: '/veo/videos', tasks: '/veo/tasks',
  fields: [
    { key: 'action', label: 'Input Mode', type: 'string', required: true, choices: modes },
    { key: 'model', label: 'Veo Model', type: 'string', required: true, choices: [...textAndFrameModels, ingredientsModel] },
    { key: 'prompt', label: 'Prompt', type: 'text', required: true },
    { key: 'image_urls', label: 'Reference Image URLs', type: 'string', list: true,
      helpText: 'Leave empty for text. Supply one or two ordered frames for image input, or up to three ingredient images.' },
  ],
  build(z, data) {
    const action = input.choice(z, 'Veo input mode', data.action, Object.keys(modes));
    const model = input.choice(z, 'Veo model for this mode', data.model,
      action === 'ingredients2video' ? [ingredientsModel] : textAndFrameModels);
    const body = { action, model, prompt: input.prompt(z, data.prompt) };
    const urls = data.image_urls ?? [];
    const min = action === 'text2video' ? 0 : 1;
    const max = action === 'ingredients2video' ? 3 : action === 'image2video' ? 2 : 0;
    if (!Array.isArray(urls) || urls.length < min || urls.length > max) {
      invalid(z, `Use ${min === max ? min : `${min} to ${max}`} reference image URLs for this mode.`);
    }
    if (urls.length) body.image_urls = urls.map((url) => input.url(z, 'Reference image', url));
    return body;
  },
};
module.exports = { actions: actions(config) };

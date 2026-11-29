const { request } = require('../lib/media-task');
const input = require('../lib/media-inputs');

const categories = {
  search: 'Web', images: 'Images', news: 'News', maps: 'Maps', places: 'Places', videos: 'Videos',
};
const config = { label: 'Google Search' };
module.exports = {
  key: 'search_google_serp', noun: 'Google Search',
  display: { label: 'Search Google', description: 'Returns Google search results through Ace Data Cloud. A search consumes Ace balance.' },
  operation: {
    cleanInputData: false,
    inputFields: [
      { key: 'query', label: 'Query', type: 'string', required: true },
      { key: 'type', label: 'Search Type', type: 'string', choices: categories, default: 'search' },
      { key: 'page', label: 'Page', type: 'integer' },
      { key: 'number', label: 'Number of Results', type: 'integer' },
    ],
    sample: { organic: [{ title: 'Example', link: 'https://example.com/', snippet: 'Example result', position: 1 }] },
    outputFields: [
      { key: 'organic[]title', label: 'Web Result Title' }, { key: 'organic[]link', label: 'Web Result Link' },
      { key: 'images[]title', label: 'Image Result Title' }, { key: 'news[]title', label: 'News Result Title' },
      { key: 'maps[]title', label: 'Map Result Title' }, { key: 'places[]title', label: 'Place Result Title' },
      { key: 'videos[]title', label: 'Video Result Title' },
    ],
    async perform(z, bundle) {
      const data = bundle.inputData;
      const body = {
        query: input.prompt(z, data.query),
        type: input.choice(z, 'Google search type', data.type || 'search', Object.keys(categories)),
      };
      for (const field of ['page', 'number']) {
        if (input.present(data[field])) body[field] = input.integer(z, field, data[field], 1, 100);
      }
      const result = await request(z, bundle, config, '/serp/google', body);
      const fields = ['organic', 'images', 'news', 'maps', 'places', 'videos', 'people_also_ask',
        'related_searches', 'answer_box', 'knowledge_graph', 'cost'];
      return Object.fromEntries(fields.filter((key) => Object.hasOwn(result, key)).map((key) => [key, result[key]]));
    },
  },
};

const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  type: { type: 'string', short: 't' },
  name: { type: 'string', short: 'n' },
  tags: { type: 'string', short: 'g' },
  content: { type: 'boolean', short: 'c' },
  folder: { type: 'string', short: 'd' },
  start: { type: 'string', short: 's' },
  end: { type: 'string', short: 'e' },
  query: { type: 'positional' }
});

const repo = new Repository(path);
const index = new SearchIndex(path, repo);

function cluster(ls, words) {
  let item = [];

  for (let i = 0; i < ls.length; i++) {
    let it = ls[i];
    console.log(it);
  }
}

async function main() {
  let filter = {};
  let query = args.query[0];

  if (args.values.type) filter.type = args.values.type;
  if (args.values.name) filter.name = args.values.name;
  if (args.values.tags) filter.tags = args.values.tags;
  if (args.values.content) filter.content = args.values.content;

  let ls = await index.search(query, filter)
  for (let i = 0; i < ls.length; i++) {
    let it = ls[i];
    //console.log(it);
  }
  cluster(ls);
}

main();

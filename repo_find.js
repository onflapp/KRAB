const Repository = require('./Repository');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  type: { type: 'string', short: 't' },
  name: { type: 'string', short: 'n' },
  tags: { type: 'string', short: 'g' },
  content: { type: 'boolean', short: 'c' },
  depth: { type: 'string', short: 'd' },  
  start: { type: 'string', short: 's' },
  end: { type: 'string', short: 'e' },
  folder: { type: 'positional' }
});

const repo = new Repository(path);

async function main() {
  let filter = {};

  if (args.values.type) filter.type = args.values.type;
  if (args.values.name) filter.name = args.values.name;
  if (args.values.tags) filter.tags = args.values.tags;
  if (args.values.content) filter.content = args.values.content;

  let ls = await repo.find(args.folder[0], filter);
  for (let i = 0; i < ls.length; i++) {
    let it = ls[i];
    console.log(ls);
  }
}

main();

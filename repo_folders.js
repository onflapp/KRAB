const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  depth: { type: 'string', short: 'n' },
  folder: { type: 'positional' }
});

const repo = new Repository(path);
const index = new SearchIndex(path, repo);

async function main() {
  let d = Number.parseInt(args.values.depth);
  let ls = await repo.folders(args.folder[0], d);

  for (let i = 0; i < ls.length; i++) {
    let it = ls[i];
    console.log(it);
  }
}

main();

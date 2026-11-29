const Repository = require('./Repository');
const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  folder: { type: 'string', short: 'd' },
  depth: { type: 'string', short: 'n' }
});

const repo = new Repository('./system', path);

async function main() {
  let d = Number.parseInt(args.values.depth);
  let ls = await repo.folders(args.values.folder, d);
  console.log(ls);
}

main();

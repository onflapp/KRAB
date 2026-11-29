const Repository = require('./Repository');
const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  folder: { type: 'string', short: 'd' }
});

const repo = new Repository('./system', './_repository');

async function main() {
  let ls = await repo.list(args.values.folder);
  for (let i = 0; i < ls.length; i++) {
    let it = ls[i];
    console.log(it);
  }
}

main();

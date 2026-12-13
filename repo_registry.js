const Repository = require('./Repository');
const Registry = require('./Registry');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
});

const repo = new Repository(path);
const reg = new Registry(repo);

async function main() {
  await reg.load('Transformation Script');
  console.log(reg.registry);
}

main();

const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
});

const repo = new Repository(path);
const index = new SearchIndex(path, repo);

async function main() {
  let tags = await index.types();
  console.log(tags);
}

main();

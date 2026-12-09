const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
});

const repo = new Repository(path);
const index = new SearchIndex(path, repo);

async function index_records() {
  let ls = await repo.find('/', { content:true} );
  for (let i = 0; i < ls.length; i++) {
    let rec = ls[i];
    
    index.update(rec);
  }
}

async function main() {
  await index_records();
  await index.cleanUpIndex();
}

main();

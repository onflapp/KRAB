const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  path: { type: 'string', short:'p' }
});

const repo = new Repository(path);
const index = new SearchIndex(path, repo);

async function index_records() {
  let ls = await repo.find('/', { content:true} );
  for (let i = 0; i < ls.length; i++) {
    let rec = ls[i];
    
    await index.update(rec);
  }
}

async function main() {
  if (args.values.path) {
    let rec = await repo.read(args.values.path);
    if (rec) {
      await index.update(rec);
    }
  }
  else {
    await index_records();
    await index.cleanUpIndex();
  }
}

main();

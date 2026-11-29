const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
});

const repo = new Repository('./system', './_repository');
const index = new SearchIndex('./_repository', repo);

async function index_records() {
  let ls = await repo.find('/');
  for (let i = 0; i < ls.length; i++) {
    let rec = ls[i];
    let text = null;

    if (rec) text = rec.text;

    index.updateRecord(rec, text);
  }
}

async function main() {
  await index_records();
  await index.cleanUpIndex();
}

main();

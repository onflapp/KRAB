const Repository = require('./Repository');
const Executor = require('./Executor');
const Transformer = require('./Transformer');

const repo = new Repository('./system', './_repository');
const exec = new Executor(repo);
const trans = new Transformer(exec);

async function main() {
  let filter = function(it) {
    if (it.name.endsWith('.md')) return false;
    if (it.name.endsWith('.json')) return false;
    if (it.path.startsWith('apps/')) return false;
    if (it.path.startsWith('bins/')) return false;
    return true;
  };

  let ls = (await repo.find()).filter(filter);

  for (let i = 0; i < ls.length; i++) {
    let it = ls[i];
    await trans.transform('md', it.path);
  }
}

main();

const Repository = require('./Repository');
const Executor = require('./Executor');
const Transformer = require('./Transformer');
const Registry = require('./Registry');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  path: { type: 'string', short: 'p' } 
});

const repo = new Repository(path);
const exec = new Executor(repo);
const reg = new Registry(repo);
const trans = new Transformer(exec, reg);

async function process_all() {

  let filter = function(it) {
    if (it.path.endsWith('.md')) return false;
    if (it.path.endsWith('.json')) return false;
    if (it.folder.startsWith('bins')) return false;
    if (it.folder.startsWith('apps')) return false;
    if (it.folder.startsWith('.')) return false;
    if (it.type == 'Folder') return false;

    return true;
  };

  let ls = (await repo.find('/', {includeAll:true})).filter(filter);

  for (let i = 0; i < ls.length; i++) {
    let it = ls[i];
    //console.log(it);
    
    await trans.transform('md', it.path);
  }
}

async function process_one(path) {
  await trans.transform('md', path);
}

async function main() {
  await reg.load('Transformation Script');

  if (args.values.path) {
    await process_one(args.values.path);
   }
  else {
    await process_all();
  }
}

main();

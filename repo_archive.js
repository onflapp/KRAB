const Repository = require('./Repository');
const Archive = require('./Archive');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  archive: { type: 'string', short: 'a' },
  diff: { type: 'string', short: 'd' }
});

const repo = new Repository(path);
const arch = new Archive(repo);

async function main() {
  if (args.values.archive) {
    arch.commit(args.values.archive, 'repo_archive');
  }
  else if (args.values.diff) {
    let changes = await arch.changes(args.values.diff);
    console.log(changes);
  }
  else {
    let changes = await arch.changes();
    console.log(changes);
  }
}

main();

const Repository = require('./Repository');
const Archive = require('./Archive');
const Tasks = require('./Tasks');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
});

const repo = new Repository(path);
const arch = new Archive(repo);
const tasks = new Tasks(repo);

async function main() {
  let p = await tasks.start('process.md', 'hello');
  console.log(p);
}

main();

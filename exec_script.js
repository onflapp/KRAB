const Repository = require('./Repository');
const Executor = require('./Executor');

const repo = new Repository('./system', './_repository');
const exec = new Executor(repo);

async function main() {
  let ls = await exec.scripts();
  let task = await exec.prepareTask('pdf2md', 'documents/preview.pdf');
  let rv = await task.execute();

  console.log(rv);
}

main();

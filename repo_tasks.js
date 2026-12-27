const Repository = require('./Repository');
const Archive = require('./Archive');
const Tasks = require('./Tasks');

const utils = require('./utils.js');
const config = utils.read_json('./config.json');

const path = config.repositoryBase || './_repository';
const args = utils.parse_args({
  create: { type: 'string', short: 'c' },
  update: { type: 'string', short: 'u' },
  progress: { type: 'boolean', short: 'r' },
  print: { type: 'boolean', short: 'p' },
  list: { type: 'boolean', short: 'l' },
  value: { type: 'positional' }
});

const repo = new Repository(path);
const arch = new Archive(repo);
const tasks = new Tasks(repo);

async function main() {
  if (args.values.create && args.value.length == 1) {
    let c = args.value[0];
    let p = await tasks.start(args.values.create, c);
    console.log(p);
  }
  else if (args.values.update && args.value.length == 1) {
    let v = args.value[0];
    await tasks.update(args.values.update, v);
  }
  else if (args.values.list) {
    let ls = await tasks.list();
    console.log(ls);
  }
  else if (args.values.print && args.value.length == 1) {
    let v = args.value[0];
    let r = await tasks.status(v);
    if (r) {
      let c = r._content || '';
      let s = r.status;
      
      console.log('status: ' + s + '\n');
      console.log(c);
    }
  }
  else if (args.values.progress && args.value.length == 3) {
    let v = args.value[0];
    let t = args.value[1];
    let d = args.value[2];
    let r = await tasks.progress(v, t, d);
  }
}

main();

const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');
const Transformer = require('./Transformer');
const Executor = require('./Executor');
const Registry = require('./Registry');

const express = require('express');
const cors = require('cors');
const paths = require('node:path');
const fs = require('fs-extra');
const utils = require('./utils.js');

const config = utils.read_json('./config.json');
const PORT = config.port || 3000;
const BASE = config.repositoryBase || './_repository';

const repo = new Repository(BASE);
const index = new SearchIndex(BASE, repo);
const exec = new Executor(repo);
const reg = new Registry(repo);
const trans = new Transformer(exec, reg);

const app = express();

function start_api() {
  console.log('- REST end-point');
  const api = require('./api.js');
  api.init_server_api(app, repo, index);
}

function start_http() {
  app.use(cors());

  app.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
  });
}

function start_monitor() {
  reg.load('Transformation Script');

  let proc = async function(path) {
    let ext = paths.extname(path);

    if (ext != '.md') {
      await proc_trans(path);
    }
    else {
      await proc_index(path);
    }
  };

  repo.on('change', function(p) {
    utils.queue_exec_func('content_trans_queue', proc, p);
  });

  repo.on('import', function(p) {
    utils.queue_exec_func('content_trans_queue', proc, p);
  });

}

async function proc_index(path) {
  console.log('index:'+path);
  
  let rec = await repo.read(path);
  if (rec) {
    await index.update(rec);
  }

  await index.cleanUpIndex();
}

async function proc_trans(path) {
  console.log('trans:'+path);

  let rv = await trans.transform('md', path);
  return rv;

}

async function main() {
  start_api();
  start_monitor();
  start_http();
}

main();

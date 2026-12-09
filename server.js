const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');
const Transformer = require('./Transformer');
const Executor = require('./Executor');

const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const utils = require('./utils.js');

const config = utils.read_json('./config.json');
const PORT = config.port || 3000;
const BASE = config.repositoryBase || './_repository';

const repo = new Repository(BASE);
const index = new SearchIndex(BASE, repo);
const exec = new Executor(repo);
const trans = new Transformer(exec);

const app = express();

function start_api() {
  console.log('- REST end-point');
  const api = require('./api.js');
  api.init_server_api(app);
}

function start_http() {
  app.use(cors());

  app.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
  });
}

function start_index() {
  console.log('- search index');
  
  let index_proc = async function() {
    console.log('indexing...');

    let ls = await repo.find('/');
    for (let i = 0; i < ls.length; i++) {
      let rec = ls[i];
      let text = null;

      if (rec) text = rec.text;

      index.update(rec, text);
    }

    await index.cleanUpIndex();
  };

  utils.queue_exec_func('content_index_queue', index_proc);
}

function start_trans() {
  console.log('- transformer');

  let trans_proc = async function() {
    let filter = function(it) {
      if (it.name.endsWith('.md')) return false;
      if (it.name.endsWith('.json')) return false;
      if (it.path.startsWith('apps/')) return false;
      if (it.path.startsWith('bins/')) return false;
      return true;
    };

    let ls = (await repo.find('/')).filter(filter);
    for (let i = 0; i < ls.length; i++) {
      let it = ls[i];
      console.log('X:'+it.path);
      await trans.transform('md', it.path);
    }
  }

  utils.queue_exec_func('content_trans_queue', trans_proc);
}

async function main() {
  start_api();
  //start_index();
  //start_trans();
  start_http();
}

main();

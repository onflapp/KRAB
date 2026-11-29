const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const utils = require('./utils.js');

const config = utils.read_json('./config.json');
const PORT = 3000;

const repo = new Repository('./system', './_repository');
const index = new SearchIndex('./_repository', repo);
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

      index.updateRecord(rec, text);
    }

    await index.cleanUpIndex();
  };

  index_proc();
}

async function main() {
  start_api();
  start_index();
  start_http();
}

main();

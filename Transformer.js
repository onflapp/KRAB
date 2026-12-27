const utils = require('./utils');
const paths = require('path');
const fs = require('fs-extra');
const matter = require('gray-matter');
const mime = require('mime-types');

class Transformer {
  constructor(exec, reg) {
    this.executor = exec;
    this.registry = reg;
  }

  async _writeFileMD(content, input) {
    if (!content) {
      console.error('no content for ' + input);
      return null;
    }

    let repo = this.executor.repository;
    let output = input+'.md';
    let file = await repo.resolvePath(input);
    let rec = {
      _content:content,
      resource:'file://'+escape(file)
    };

    let info = matter(content);

    if (info && info.data) {
      for (let k in info.data) {
        let v = info.data[k].trim();
        if (v) rec[k] = v;
      }
    }

    repo.write(output, rec);

    return output;
  }

  async _transMD(input) {
    let ext = paths.extname(input).substr(1);
    if (!ext) {
      console.error('no extension for file ' + input);
      return;
    }

    let script = null;
    let item = null;

    let type = mime.lookup(input);
    if (type) {
      item = this.registry.lookup(type);
      if (item) script = item.script;
    }

    if (!script) {
      type = paths.extname(input);
      item = this.registry.lookup(type);
      if (item) script = item.script;
    }

    if (!script) {
      console.error('unable to find script in registry for '+input);
      return;
    }

    let task = await this.executor.prepareTask(script, input);

    if (task) {
      let content = await task.execute();
      if (!content) content = '<!-- empty -->';

      let rv = await this._writeFileMD(content, input);
      return rv;
    }
    else {
      console.error('no hander found for ' + ext);
    }
  }

  async transform(type, input) {
    return await this._transMD(input);
  }
}

module.exports = Transformer;

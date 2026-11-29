const utils = require('./utils');
const paths = require('path');
const fs = require('fs-extra');
const matter = require('gray-matter');

class Transformer {
  constructor(exec) {
    this.executor = exec;
  }

  async _writeFileMD(content, input) {
    if (!content) {
      console.error('no content for ' + input);
      return null;
    }

    let repo = this.executor.repository;
    let output = input+'.md';
    let outf = await repo.preparePath(output);
    let rec = await repo.makeRecordFromPath(input);
    let info = matter(content);

    if (info && info.data) {
      for (let k in info.data) {
        let v = info.data[k].trim();
        if (v) rec[k] = v;
      }
    }

    delete rec['_toi'];
    delete rec['_file'];
    delete rec['path'];
    delete rec['folder'];
    delete rec['name'];

    let data = matter.stringify(info.content || '', rec);
    await fs.writeFile(outf, data);

    return output;
  }

  async _transMD(input) {
    let ext = paths.extname(input).substr(1);
    if (!ext) {
      console.error('no extension for file ' + input);
      return;
    }

    let name = ext+'2md';
    let task = await this.executor.prepareTask(name, input);

    if (task) {
      let content = await task.execute();
      let rv = await this._writeFileMD(content, input);
      console.log(rv);
    }
    else {
      console.error('no hander found for ' + ext);
    }
  }

  async transform(type, input) {
    await this._transMD(input);
  }
}

module.exports = Transformer;

const utils = require('./utils.js');
const paths = require('node:path');

class Tasks {
  constructor(repo) {
    this.repository = repo;
  }

  _statusPath(path) {
    return paths.join(path, 'status.md');
  }

  _procPath(path) {
    return paths.join(path, 'process.md');
  }

  async start(blueprint, desc) {
    let rec = await this.repository.read(blueprint);
    if (!rec) {
      console.error('blueprint '+blueprint+" doesn't exist");
      return null;
    }

    let base = 'tasks';
    let ts = ''+(new Date().toISOString());

    let sp = base+'/'+ts;
    let srec = {};

    if (desc) {
      srec.title = desc;
    }

    srec.source = 'process.md';
    srec.type = 'Process Task';
    srec.status = 'started';

    await this.repository.write(this._statusPath(sp), srec);
    await this.repository.write(this._procPath(sp), rec);

    return {
      folder:sp,
      process:rec._content
    }
  }

  async stop(path, reason) {

  }

  async update(path, status) {
    let sp = this._statusPath(path);
    let rec = await this.repository.read(sp);
    if (!rec) {
      console.error('path '+path+" doesn't exist");
      return false;
    }

    rec.status = status;

    await this.repository.write(sp, rec);
    return true;
  }

  async progress(path, title, desc) {
    let sp = this._statusPath(path);
    let rec = await this.repository.read(sp);
    if (!rec) {
      console.error('path '+path+" doesn't exist");
      return false;
    }

    let txt = rec._content || '';
    let ts = (new Date().toISOString());
    txt += '\n# step ' + title + ' - ' + ts + '\n\n' + desc + '\n---\n';

    rec._content = txt;

    await this.repository.write(sp, rec);
    return true;
  }

  async status(path) {
    let rec = await this.repository.read(this._statusPath(path));
    return rec;
  }

  async list() {
    let p = 'tasks';
    let f = {
      type:'Process Task',
      name:'status.md'
    };

    let ls = await this.repository.find(p, f);
    return ls.map((it) => {
      let rec = {
        folder:it.folder,
        title:it.title,
        status:it.status
      };
      return rec;
    });
  }

  async notify(path, message) {
  }
}

module.exports = Tasks;

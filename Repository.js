const fs = require('fs-extra');
const paths = require('node:path');
const utils = require('./utils.js');

class Repository {
  constructor(systemPath, userPath) {
    this.userPath = utils.resolve_path(userPath);
    this.systemPath = utils.resolve_path(systemPath);

    fs.ensureDirSync(this.userPath);
  }

  _matchQuery(path, query) {
    if (path.match(query)) return true;
    else return false;
  }

  async _readDir(path, tree, depth) {
    try {
      if (depth == 0) tree = false;

      let ls = await fs.readdir(path, { recursive: tree, withFileTypes: true });
      if (tree && depth) {
        ls = ls.filter((it) => {
          let p = it.parentPath.substr(path.length);
          let n = p.split('/').length - 1;

          if (n <= depth) return true;
          else return false;
        });
      }
      return ls;
    }
    catch(ex) {
      return [];
    }
  }

  async _listDir(folder, tree, query) {
    let self = this;
    let udir = paths.join(this.userPath, (folder || ''));
    let sdir = paths.join(this.systemPath, (folder || ''));

    let uls = await self._readDir(udir, tree);
    let sls = await self._readDir(sdir, tree);

    let done = {};
  
    let filter = function(it) {
      if (it.name.charAt(0) == '.') return false;
      if (!it.isFile()) return false;
      if (query && self._matchQuery(it.name, query) == false) return false;

      let p = paths.join(it.parentPath, it.name);

      if (p.indexOf(self.userPath) == 0) it.path = p.substr(self.userPath.length+1);
      if (p.indexOf(self.systemPath) == 0) it.path = p.substr(self.systemPath.length+1);

      return true;
    };

    uls = uls.filter(filter);
    sls = sls.filter(filter);

    let rv = [];
    let ls = uls.concat(sls);

		for (let i = 0; i < ls.length; i++) {
			let item = ls[i];
      if (done[item.path]) continue;

			let rec = await this.makeRecordFromPath(item.path);
      if (rec) {
        rv.push(rec);
        done[item.path] = item.path;
      }
		}

    return rv;
  }

  async resolvePath(path) {
    let up = paths.join(this.userPath, path);
    let sp = paths.join(this.systemPath, path);

    if (fs.existsSync(up)) {
      return up;
    }
    else if (fs.existsSync(sp)) {
      return sp;
    }
    else {
      return null;
    }
  }

  async preparePath(path) {
    let fp = paths.join(this.userPath, path);
    let dir = paths.dirname(fp);

    await fs.ensureDir(dir);

    return fp;
  }

  async makeRecordFromPath(path) {
    let p = await this.resolvePath(path);
    if (p) {
      let g = paths.dirname(path);
      let n = paths.basename(path);
      let r = utils.read_rec(p);

      if (g == '.') g = '';
      else if (g.charAt(0) == '/') g = g.substr(1);

      r.folder = g;
      r.name = n;
      r.path = path;

       return r;
    }
    else {
      console.error(`path ${path} not found`);
      return null;
    }
  }

  async folders(folder, depth) {
    let self = this;
    let udir = paths.join(this.userPath, (folder || ''));
    let sdir = paths.join(this.systemPath, (folder || ''));

    let uls = await self._readDir(udir, true, depth);
    let sls = await self._readDir(sdir, true, depth);

    let done = {};

    let filter = function(it) {
      if (it.name.charAt(0) == '.') return false;
      if (!it.isDirectory()) return false;

      let p = paths.join(it.parentPath, it.name);

      if (p.indexOf(self.userPath) == 0) it._folder = p.substr(self.userPath.length+1);
      if (p.indexOf(self.systemPath) == 0) it._folder = p.substr(self.systemPath.length+1);

      if (done[it._folder]) return false;

      done[it._folder] = it._folder;
      return true;
    };

    uls = uls.filter(filter);
    sls = sls.filter(filter);

    let ls = uls.concat(sls);

    /* used to filter out emptry folders
    ls = ls.filter((it) => {
      let n = it._folder+'/';
      for (let x of ls) {
        if (x._folder.startsWith(n)) return false;
      }
      return true;
    });
    */
    
    return ls.map((it) => {
      return it._folder;
    });
  }

  async list(folder, query) {
    return this._listDir(folder, false, query);
  }

  async find(folder, query) {
    return this._listDir(folder, true, query);
  }

  async importFromFile(source, path) {
    let fp = await this.preparePath(path);
    console.log('move:' + source + ' to ' + fp);
    await fs.move(source, fp, {overwrite:true});
  }
}

module.exports = Repository;

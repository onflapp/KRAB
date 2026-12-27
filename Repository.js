const fs = require('fs-extra');
const paths = require('node:path');
const utils = require('./utils.js');
const matter = require('gray-matter');

class Repository {
  constructor(repoPath) {
    const EventEmmiter = require('node:events');

    this.emitter = new EventEmmiter();
    this.repoPath = utils.resolve_path(repoPath);
    fs.ensureDirSync(this.repoPath);
  }

  _matchName(name) {
    return true;
  }

  _matchFilter(rec, filter) {
    if (!filter) return rec;

    if (filter.type) {
      if (rec.type != filter.type) return null;
    }

    if (filter.name) {
      if (rec.name != filter.name) return null;
    }

    return rec;
  }

  async _preparePath(path) {
    let fp = paths.join(this.repoPath, path);
    let dir = paths.dirname(fp);

    await fs.ensureDir(dir);

    return fp;
  }

  async _readRecordMD(path) {
    let txt = await fs.readFile(path, 'utf8');
    let minfo = matter(txt);
    let mdata = minfo.data;

    if (mdata) {
      mdata._content = minfo.content.trim();
    }

    return mdata;
  }

  async _makeItemFromFile(file) {
    file = paths.resolve(file);
    let item = await fs.stat(file);

    item._file = file;
    item.path = file.substr(this.repoPath.length+1);

    return item;
  }

  async _makeRecordDir(item) {
    let p = item.path;
    let rec = {};

    rec.path = p;
    rec.name = paths.parse(p).name;
    rec.type = 'Folder';
    rec.folder = paths.dirname(p);

    if (rec.folder == '.') {
      rec.folder = '';
    }

    return rec;
  }

  async _makeRecordFile(item) {
    if (typeof item == 'string') {
      item = await this._makeItemFromFile(item);
    }

    let p = item.path;
    let f = item._file;
    let stat = fs.statSync(f);
    let rec = {};

    rec._toi = Math.trunc(stat.mtimeMs);
    rec._file = f;
    rec.title = paths.parse(p).name;
    rec.name = rec.title;
    rec.folder = paths.dirname(p);
    rec.resource = 'file://'+escape(f);
    rec.path = p;
    rec.timestamp = new Date(rec._toi);
  
    let ext = paths.extname(p);
    if (ext) {
      rec.type = ext.substr(1).toUpperCase() + ' Document';
    }
    else {
      rec.type = 'File';
    }

    if (rec.folder == '.') {
      rec.folder = '';
    }

    return rec;
  }

  async _makeRecordMD(item, filter) {
    if (typeof item == 'string') {
      item = await this._makeItemFromFile(item);
    }

    let p = item.path;
    let f = item._file;
    let rec = {};

    let txt = await fs.readFile(f, 'utf8');
    let minfo = matter(txt);
    let mdata = minfo.data;

    if (filter && filter.content) {
      rec._content= minfo.content.trim();
    }

    for (let k in mdata) {
      if (k.charAt(0) == '_') continue;
      if (k == 'timestamp') {
        rec[k] = mdata[k];
      }
      else { //make sure we convert to string
        rec[k] = ''+mdata[k];
      }
    }

    let stat = fs.statSync(f);
    rec._toi = Math.trunc(stat.mtimeMs);
    rec._file = f;
    rec.path = p;
    rec.folder = paths.dirname(p);
    rec.name = paths.basename(p);

    if (typeof mdata.timestamp == 'string') {
      let dt = new Date(mdata.timestamp);
      if (dt && !isNaN(dt)) {
        rec.timestamp = dt;
      }
    }

    if (rec.folder == '.') {
      rec.folder = '';
    }

    if (!rec.timestamp) {
      rec.timestamp = new Date(rec._toi);
    }
    
    if (!rec.type) {
      rec.type = 'Markdown Document';
    }

    return rec;
  }

  async _readDir(path, tree, depth) {
    let self = this;
    try {
      if (depth == 0) tree = false;

      let ls = await fs.readdir(path, { recursive: tree, withFileTypes: true });
      if (tree && depth) {
        ls = ls.filter((it) => {
          if (it.name.charAt(0) == '.') return false;
          if (it.parentPath.match(/\/\./)) return false;
          if (it.isFile() && self._matchName(it.name) == false) return false;

          let p = it.parentPath.substr(path.length);
          let n = p.split('/').length - 1;

          if (n <= depth) {
            return true;
          }
          else return false;
        });
      }
      else {
        ls = ls.filter((it) => {
          if (it.name.charAt(0) == '.') return false;
          if (it.parentPath.match(/\/\./)) return false;
          if (it.isFile() && self._matchName(it.name) == false) return false;
          return true;
        });
      }

      return ls;
    }
    catch(ex) {
      return [];
    }
  }

  async _listRecords(folder, tree, filter) {
    let self = this;
    let md_only = true;
    let dir = paths.join(this.repoPath, (folder || ''));
    let ls = await self._readDir(dir, tree);
    let rv = [];

    if (filter && filter.includeAll) {
      md_only = false;
    }

    let match = function(it) {
      let p = paths.join(it.parentPath, it.name);
      let f = p;

      it.path = p.substr(self.repoPath.length+1);
      it._file = f;
      return true;
    };

    ls = ls.filter(match);

    for (let i = 0; i < ls.length; i++) {
      let item = ls[i];
      let rec = null;
      let ext = paths.extname(item.name);

      if (item.isFile() && ext == '.md') {
        rec = await this._makeRecordMD(item, filter);
      }
      else if (item.isFile() && md_only == false) {
        rec = await this._makeRecordFile(item);
      }
      else if (item.isDirectory()) {
        rec = await this._makeRecordDir(item);
      }

      if (!rec) continue;

      rec = self._matchFilter(rec, filter);

      if (rec) rv.push(rec);
    }

    return rv;
  }

  on(name, fn) {
    this.emitter.on(name, fn);
  }

  off(name, fn) {
    this.emitter.off(name, fn);
  }

  async resolvePath(path) {
    let p = paths.join(this.repoPath, path);

    if (fs.existsSync(p)) {
      return p;
    }
    else {
      return null;
    }
  }

  async list(folder, filter) {
    return this._listRecords(folder, false, filter);
  }

  async find(folder, filter) {
    return this._listRecords(folder, true, filter);
  }

  async folders(folder, depth=99) {
    let p = await this.resolvePath(folder);
    let ls = await this._readDir(p, true, depth);
    let dirs = {};
    let rv = [];

    for (let it of ls) {
      if (it.isDirectory()) {
        let d = paths.join(it.parentPath, it.name);

        let rec = dirs[d];
        if (!rec) {
          rec = {
            folder:(d.substr(this.repoPath.length+1)),
            count:0
          }
          rv.push(rec);
          dirs[d] = rec;
        }
      }
    }

    for (let it of ls) {
      let rec = dirs[it.parentPath];
      if (rec) {
        rec.count++;
      }
    }

    return rv;
  }

  async writeContent(path, content) {
    let p = await this._preparePath(path);
    await fs.writeFile(p, content);
    this.emitter.emit('change', path);
  }

  async importContent(source, path, move) {
    let p = await this._preparePath(path);
    if (move) {
      console.log('move:' + source + ' to ' + p);
      await fs.move(source, p, {overwrite:true});
      this.emitter.emit('import', path);
    }
    else {
      console.log('copy:' + source + ' to ' + p);
      await fs.copy(source, p, {overwrite:true});
      this.emitter.emit('import', path);
    }

    let ext = paths.extname(path);
    if (ext != '.md') {
      let rec = await this._makeRecordFile(p);    
      await this.write(path+'.md', rec);
    }
  }

  async write(path, rec) {
    let p = await this.resolvePath(path);
    let content = '';
    let nrec = null;

    if (p) { //file exits already
      nrec = await this._readRecordMD(p);
    }
    else {
      p = await this._preparePath(path);
    }

    if (!nrec) {
      nrec = {
        type:'Markdown Document',
        timestamp: new Date()
      };
    }

    if (rec) { //is rec, merge it
      for (let k in rec) {
        if (k.charAt(0) == '_') continue;
        
        if (!rec[k]) delete nrec[k];
        else nrec[k] = rec[k];
      }
    }


    if (rec && typeof rec._content != 'undefined') {
      content = rec._content;
    }
    else {
      content = nrec._content;
    }

    delete nrec._content;
    delete nrec.name;
    delete nrec.path;
    delete nrec.folder;

    let data = matter.stringify(content || '', nrec);
    await fs.writeFile(p, data);
    this.emitter.emit('change', path);
  }

  async read(path) {
    let p = await this.resolvePath(path);
    let x = paths.extname(path);
    if (p) {
      let item = { _file:p, path:path };
      if (x == '.md') {
        return await this._makeRecordMD(item, {content:true});
      }
      else {
        return await this._makeRecordFile(item);
      }
    }
    else {
      return null;
    }
  }

  async readMarkdown(path, inc_metadata) {
    let rec = await this.read(path);
    if (!rec) return '';

    if (inc_metadata) {
      let nrec = {};
      for (let k in rec) {
        if (k.charAt(0) == '_') continue;
          
        nrec[k] = rec[k];
      }

      let content = rec._content || '';
      delete nrec._content;

      let text = matter.stringify(content, nrec);
      return text;
    }
    else {
      let text = rec._content;
      return text;
    }
  }

  async readContent(path) {
    let p = await this.resolvePath(path);
    return await fs.readFile(p, 'utf8');
  }
}

module.exports = Repository;

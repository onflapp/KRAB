const fs = require('fs-extra');
const paths = require('node:path');
const sqlite = require('node:sqlite');
const utils = require('./utils.js');

class SearchIndex {
  constructor(filePath, repo) {
    this.filePath = utils.resolve_path(filePath);
    this.repository = repo;

    fs.mkdirSync(this.filePath, { recursive: true });
  
    let dpath = paths.join(this.filePath, '.index.db');
    this.database = new sqlite.DatabaseSync(dpath);
    this._prepare();

  }

  _prepare() {
    let sql = utils.read_text('./SearchIndex.sql');
    this.database.exec(sql);

    this.selectSQL = this.database.prepare('SELECT rec_toi FROM SearchIndex WHERE rec_id =?');    
    this.updateSQL = this.database.prepare('UPDATE SearchIndex SET rec_toi =?, rec_timestamp =?, rec_folder =?, rec_name =?, rec_type =?, rec_title =?, rec_tags =?, rec_body =? WHERE rec_id =?');
    this.insertSQL = this.database.prepare('INSERT INTO SearchIndex (rec_id, rec_toi, rec_timestamp, rec_folder, rec_name, rec_type, rec_title, rec_tags, rec_body) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    this.folderSQL = this.database.prepare('SELECT rec_folder, COUNT(*) AS records, MIN(rec_timestamp) AS start, MAX(rec_timestamp) AS end FROM SearchIndex GROUP BY rec_folder ORDER BY rec_folder');
    this.tagsSQL = this.database.prepare('SELECT rec_tags FROM SearchIndex GROUP BY rec_tags');
    this.typesSQL = this.database.prepare('SELECT rec_type FROM SearchIndex GROUP BY rec_type');
  }

  _scoreRecords(ls) {
    let max = 0;
    for (let it of ls) {
      if (it._words) {
        let s = 0;
        for (let w in it._words) {
          let c = it._words[w];
          s += (100 + c.count);
        }
        it._score = s;
        if (s > max) max = s;
      }
    }

    let m = (Math.floor(max / 100)* 100);

    ls  = ls.filter((a) => {
      return a._score > m;
    });

    /*
    ls  = ls.sort((a, b) => {
      return a._score - b._score;
    });
    */
    
    return ls;

  }

  async _extractRecord(rec, query, inc_text) {
    const tools = require('./TextTools');
    let rv = {};

    if (this.repository) {
      rv = await this.repository.read(rec.rec_id);
      if (rv == null) return null;
    }

    rv.timestamp = (new Date(rec.rec_timestamp));
    rv.path = rec.rec_id;

    if (rec.rec_folder) rv.folder= rec.rec_folder;
    if (rec.rec_name) rv.name = rec.rec_name;
    if (rec.rec_type) rv.type = rec.rec_type;
    if (rec.rec_title) rv.title = rec.rec_title;
    if (rec.rec_tags) {
      let t = rec.rec_tags.split(',');
      if (t.length) rv.tags = t;
    }

    if (query) {
      rv._matches = tools.extract_context(rec.rec_body, query, 10);
      rv._words = tools.count_words(rv._matches, tools.extract_words(query));
    }
    
    if (!inc_text) delete rv._content;
    return rv;
  }

  _escape_sql(sql) {
    const sql_esc = require('sqlstring-sqlite').escape;
    return sql_esc(sql);
  }

  _escape_name(sql) {
    const sql_esc = require('sqlstring-sqlite').escape;
    let s = sql_esc(sql);
    s = s.replace(/\*/g, '%');

    return s;
  }

  _escape_match(sql) {
    let r = [];
    let w = sql.split(/\s+/);
    
		for (let i = 0; i < w.length; i++) {
			let item = w[i].replace(/[^a-zA-Z_\*]/g,' ');
      if (item.length) {
        r.push(''+item+'');
      }
		}

    return r.join(' OR ');
  }

  _make_attr_text(rec) {
    let text = [];
    for (let k in rec) {
      if (k.charAt(0) == '_') continue;
      if (k == 'path' || k == 'folder' || k == 'name') continue;

      let v = rec[k];
      if (v && typeof v == 'string') {
        v = v.replace(/_/g, '-');
        text.push(''+v);
      }
    }

    return text.join('\n');
  }

  async _update_dependent(toi, id) {
    let q = 'SELECT rec_id FROM SearchIndex WHERE rec_body MATCH \'"'+id+'"\'';
    let depSQL = this.database.prepare(q);
    let rv = depSQL.all();

    for (let i = 0; i < rv.length; i++) {
      let row = rv[i];
      let rec = await this.repository.read(row.rec_id);
      if (rec) {
        rec._toi = toi;
        await this.update(rec);
      }
    }
  }

  _make_text(rec) {
    if (!rec) return null;
    else return rec._content;
  }

  async update(rec) {
    if (!rec) return;
    if (!rec.name || !rec.path) return;

    let text = rec._content;
    let id = rec.path;
    let toi = rec._toi;
    let rv = this.selectSQL.get(id);
    let ts = rec.timestamp || (new Date(toi));
    let title = rec.title || rec.name || 'Unknown';
    let type = rec.type || 'Document';
    let folder = rec.folder || '';
    let name = rec.name;
    let tags = '';

    if (rec.tags) {
      if (Array.isArray(rec.tags) && rec.tags.length) rec.tags = rec.tags.join(',');
      tags = rec.tags;
    }
    
    if (text) {
      text += '\n' + this._make_attr_text(rec);
    }
    else {
      text = this._make_attr_text(rec);
    }

    if (rec.content) {
      let cp = paths.join(rec.folder, rec.content);
      let cr = await this.repository.read(cp);
      if (cr) {
        text += '\n' + cp + '\n';
        let ct = this._make_text(cr);
        if (ct) {
          text += ct;
        }
      }
    }

    if (rv) {
      if (toi && rv.rec_toi != toi) {
        console.log('U:'+id);
        this.updateSQL.run(''+toi, ts.getTime(), folder, name, type, title, tags, text, id);
        await this._update_dependent(toi, id);
      }
      else {
        console.log('no change '+id);
      }
    }
    else {
      console.log('I:'+id);
      this.insertSQL.run(id, ''+toi, ts.getTime(), folder, name, type, title, tags, text);
      await this._update_dependent(id);
    } 
  }

  async cleanUpIndex() {
    let st = this.database.prepare('SELECT rec_id FROM SearchIndex');  
    
    let rv = st.all();
    let todelete = [];

    for (let i = 0; i < rv.length; i++) {
      let row = rv[i];
      let path = row.rec_id;
      
      let p = await this.repository.resolvePath(path);
      if (!p) {
        todelete.push(path);
      }
    }
    
    st = this.database.prepare('DELETE FROM SearchIndex WHERE rec_id =?');  
    for (let i = 0; i < todelete.length; i++) {
      let path = todelete[i];
      console.log('D:'+path);
      st.run(path);
    }
  }

  async tags() {
    return new Promise((done, error) => {
      let tags = {};
      let rv = this.tagsSQL.all();
      for (let i = 0; i < rv.length; i++) {
        let row = rv[i];
        let ls = row.rec_tags.split(',');
       
        for (let z = 0; z < ls.length; z++) {
          let n = ls[z].trim().toLowerCase();
          if (n && !tags[n]) {
            tags[n] = n;
          }
        }
      }
      done(Object.keys(tags));
    });
  }

  async types() {
    return new Promise((done, error) => {
      let types = {};
      let rv = this.typesSQL.all();
      for (let i = 0; i < rv.length; i++) {
        let row = rv[i];
        types[row.rec_type] = row.rec_type;
      }
      done(Object.keys(types));
    });
  }

  async folders(folder, depth = 99) {
    return new Promise((done, error) => {
      let results = [];
      let rv = this.folderSQL.all();
      for (let i = 0; i < rv.length; i++) {
        let row = rv[i];
        let n = row.rec_folder.split('/').length - 1;

        if (n <= depth) {
          results.push({
            folder: row.rec_folder,
            count: row.records
          });
        }
      }
      done(results);
    });
  }

  async search(query, filter) {
    let self = this;

    return new Promise((done, error) => {
      let results = [];
      let rv = [];
      let sql = [];
      let q = '';
      let inc_text = false;

      if (filter) {
        if (filter.start) sql.push('rec_timestamp >= '+filter.start.getTime());
        if (filter.end)   sql.push('rec_timestamp <= '+filter.end.getTime());
        if (filter.folder) sql.push('rec_folder LIKE '+self._escape_name(filter.folder));
        if (filter.name)  sql.push('rec_name LIKE '+self._escape_name(filter.name)+'');
        if (filter.type)  sql.push('rec_type MATCH \''+self._escape_match(filter.type)+'\'');
        if (filter.tags)  sql.push('rec_tags MATCH \''+self._escape_match(filter.tags)+'\'');
        if (filter.content) inc_text = true;
      }
      
      if (query) {
        //sql.push('rec_body MATCH \''+self._escape_match(query)+'\' OR rec_title MATCH \''+self._escape_match(query)+'\'');
        sql.push('rec_body MATCH \''+self._escape_match(query)+'\'');
      }

      if (sql.length) {
        q = ' WHERE ' + sql.join(' AND ');
      }

      let sv = 'SELECT rec_id, rec_folder, rec_name, rec_type, rec_timestamp, rec_title, rec_tags, rec_body FROM SearchIndex '+q+' ORDER BY CAST(rec_timestamp AS INTEGER) DESC';
      console.log(sv);
      
      let st = this.database.prepare(sv);
      rv = st.all();

      if (rv.length == 0) done([]);

      let rn = 0;
      for (let i = 0; i < rv.length; i++) {
        let row = rv[i];

        this._extractRecord(row, query, inc_text).then((info) => {
          if (info) results.push(info);

          rn++;
          if (rn == rv.length) {
            if (query) done(self._scoreRecords(results));
            else done(results);
          }
        });
      }
    });
  }

  close() {
    this.database.close();
  }
}

module.exports = SearchIndex;

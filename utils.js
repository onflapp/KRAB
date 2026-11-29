const paths = require('node:path');
const hash = require('node:crypto');
const fs = require('fs-extra');
const matter = require('gray-matter');

function queue_exec_func(name, func) {
  if (!name) return false;
  if (!func) return false;

  let queue = this['_queue_'+name];
  if (!queue) {
    queue = {
      actions: [],
      executing: false
    };
    this['_queue_'+name] = queue;
  }

  let exec_fn = function() {
    let f = queue.actions.shift();

    if (f && f.constructor.name == 'AsyncFunction') {
      f().then(function() {
        exec_fn();
      });
    }
    else if (f && f instanceof Function) {
      f();
      exec_fn();
    }
    else {
      queue.executing = false;
    }
  };

  if (!queue.executing) {
    queue.executing = true;
    queue.actions.push(func);
    exec_fn();
  }
  else {
    queue.actions.pop();
    queue.actions.push(func);
  }
}

function resolve_path(p) {
  if (p.indexOf('./') == 0) {
    let n = paths.join(__dirname, p);
    return paths.resolve(n);
  }
  else {
    return paths.resolve(p);
  }
}

function read_json(p) {
  let n = resolve_path(p);
  return fs.readJsonSync(n);
}

function read_text(p) {
  let n = resolve_path(p);
  return fs.readFileSync(n, 'utf8');
}

function read_lines(p, n) {
  let f = resolve_path(p);
  let s = fs.readFileSync(f, 'utf8');

  if (!s) return null;
  let lines = s.split('\n');
  
  let txt = [];
	for (let i = 0; i < n; i++) {
		let line = lines[i].trim();
    txt.push(line);
	}
  return txt.join('');
}

function read_rec(p) {
  let x = paths.extname(p);

  if (x == '.md') return read_rec_md(p, true);
  else return read_rec_file(p);
}

function read_rec_file(p) {
  let rec = {};
  let stat = fs.statSync(p);

  rec._toi = Math.trunc(stat.mtimeMs);
  rec._file = p;
  rec.title = paths.parse(p).name;
  rec.resource = 'file://'+escape(p);
  rec.timestamp = new Date(rec._toi);
  
  let ext = paths.extname(p);
  if (ext) {
    rec.type = ext.substr(1).toUpperCase() + ' Document';
  }
  else {
    rec.type = 'File';
  }

  return rec;
}

function read_rec_md(p, include_text) {
  let txt = read_text(p);
  let minfo = matter(txt);
  let mdata = minfo.data;

  let rec = {};
  if (include_text) {
    rec.text = minfo.content;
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

  let stat = fs.statSync(p);
  rec._toi = Math.trunc(stat.mtimeMs);
  rec._file = p;

  if (typeof mdata.timestamp == 'string') {
    let dt = new Date(mdata.timestamp);
    if (dt && !isNaN(dt)) {
      rec.timestamp = dt;
    }
  }

  if (!rec.title) {
    let tt = paths.parse(p).name;
    rec.title = tt;
  }

  if (!rec.timestamp) {
    rec.timestamp = new Date(rec._toi);
  }
  
  if (!rec.type) {
    rec.type = 'Markdown Document';
  }

  if (!rec.resource) {
    rec.resource = 'file://'+escape(p);
  }

  return rec;
}

function make_sha256(buf) {
  return 'sha256:' + hash.createHash('sha256').update(buf).digest('hex');
}

function parse_args(options) {
  const parseArgs = require('node:util').parseArgs;
  try {
    let opts = {};
    let pos = null;

    for (let k in options) {
      let v = options[k];
      if (v.type == 'positional') pos = k;
      else opts[k] = v;
    }

    opts.help = { type: 'boolean', short: 'h' };

    let args = parseArgs({options:opts, allowPositionals:(pos?true:false)});
    let rv = {values:args.values};

    if (args.values.help) {
      let help = '';
      for (let k in options) {
        let v = options[k];

        if (v.type == 'positional') help += ' <'+k+'>';
        else help += ` -${v.short}, --${k} <value>`;
      }

      console.log('Options: ' + help);
      process.exit(2);
    }

    if (pos) {
      if (args.positionals && args.positionals.length) {
        rv[pos] = args.positionals;
      }
      else {
        console.log('invalid argument <'+pos+'>');
        process.exit(1);
      }
    }
    return rv;
  }
  catch(ex) {
    console.log(ex.message);
    process.exit(1);
  }
}

function escape_md(str) {
  if (!str) return str;

  return str.replace(/\|/g, '\\|');
}

function track_stats(file) {
  let q = global[file];
  if (q) return;

  q = {
    _items: {},
    start: function(item, msg) {
      this._items[item] = item;
    },
    end: function(item) {
      delete this._items[item];

      let txt = [];
      for (let k in this._items) {
        let v = this._items[k];
        txt.push(v);
      }

      fs.writeFileSync(file, txt.join('\n'));
    }
  };
  global[file] = q;
  return q;
}

module.exports = {
  make_sha256: make_sha256,
  track_stats: track_stats,
  parse_args: parse_args,
  read_json: read_json,
  read_text: read_text,
  read_lines: read_lines,
  read_rec_file: read_rec_file,
  read_rec_md: read_rec_md,
  read_rec: read_rec,
  escape_md: escape_md,
  queue_exec_func: queue_exec_func,
  resolve_path: resolve_path
};

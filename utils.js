const paths = require('node:path');
const hash = require('node:crypto');
const fs = require('fs-extra');
const matter = require('gray-matter');
const proc = require('child_process');

const _queues = new Map();

function queue_exec_func(name, func, arg) {
  if (!name || typeof func !== 'function') return false;

  let queue = _queues.get(name);
  if (!queue) {
    queue = { actions: [], executing: false };
    _queues.set(name, queue);
  }

  queue.actions.push({ func, arg });
  if (queue.executing) return true;

  queue.executing = true;
  setTimeout(async () => {
    while (queue.actions.length) {
      const { func, arg } = queue.actions.shift();
      try {
        await func(arg);          // handles sync, async and promise-returning functions
      } 
      catch (e) {
        console.error(`queue "${name}" action failed:`, e);
      }
    }
    queue.executing = false;
    _queues.delete(name);         // clean up; recreated on the next call
  }, 0);

  return true;
}

async function sleep(tm) {
  return new Promise(function(done, err) {
    setTimeout(function() {
      done();
    }, tm);
  });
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

function touch(p, ts) {
  let now =  new Date();
  if (ts) now = new Date(ts);

  try {
    fs.utimesSync(p, now, now);
    return true;
  } 
  catch (err) {
    if (err.code === 'ENOENT') {
      closeSync(openSync(p, 'a'));
      return true;
    } 
    else {
      return false;
    }
  }
}

function format_md(txt, rec) {
  if (!rec) return txt;
  else {
    return matter.stringify(txt || '', rec);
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

function str_to_list(str) {
  if (!str) return [];
  if (Array.isArray(str)) return str;
  else if (typeof str == 'string') {
    let a = str.split(/\,/);
    let rv = [];
    for (it of a) {
      it = it.trim();
      if (it) rv.push(it);
    }
    return rv;
  }
  else return [];
}

function escape_md(str) {
  if (!str) return str;

  return str.replace(/\|/g, '\\|');
}

function open_external(url) {
  proc.spawnSync('/usr/bin/open', [url]);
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
  escape_md: escape_md,
  queue_exec_func: queue_exec_func,
  format_md: format_md,
  str_to_list: str_to_list,
  open_external: open_external,
  resolve_path: resolve_path
};

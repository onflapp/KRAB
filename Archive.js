const proc = require('child_process');
const paths = require('node:path');
const utils = require('./utils');
const fs = require('fs-extra');

class Archive {
  constructor(repo, user) {
    let ap = utils.resolve_path(repo.repoPath);
    ap = paths.join('.archive');

    this.repoPath = repo.repoPath;
    this.archivePath = ap;
    this.repository = repo;
    this.user = (user || 'api');

    this.DEBUG = false;

    this._init();
  }

  _init() {
    let h = paths.join(this.repoPath, this.archivePath, 'HEAD');
    if (fs.existsSync(h)) {
      return;
    }
    else {
      console.log('init archive');
      this._execGIT(['init']);
    }
  }

  async _execGIT(args) {
    let self = this;
    let opts = {};
    let out = [];
    let err = [];
    let cmd = 'git';

    opts.env = {
      GIT_DIR:'.archive',
      GIT_WORK_TREE:this.repoPath
    };

    opts.cwd = this.repoPath;

    return new Promise(function(done, error) {
      let child = proc.spawn(cmd, args, opts);

      child.stdout.on('data', (chunk) => {
        out.push(chunk);
      });

      child.stderr.on('data', (chunk) => {
        err.push(chunk);
      });

      child.on('close', (code) => {
        if (err.length) {
          let s = err.join('');
          console.error(s);
        }

        let s = out.join('');

        if (self.DEBUG) console.log(s);
        done(s);
      });
    });
  }

  async commit(path, comments) {
    let p = await this.repository.resolvePath(path);
    if (!p) {
      //console.error("path " + path + " doesn't exist");
      await this.repository.writeContent(path, '');
    }

    try {
      let at = `${this.user} <${this.user}@krab>`;
      let tx = comments || '-';

      await this._execGIT(['add', '--no-verbose', path]);
      await this._execGIT(['commit', '--author', at, '--untracked-files=no', '-m', tx]);
    }
    catch(ex) {
      console.error(ex);
    }
  }

  async changes(path) {
    let args = ['log', '-p', '--'];
    if (path) args.push(path);

    let out = await this._execGIT(args);
    let lines = out.split('\n');

    let records = [];
    let rec = null;

    for (let line of lines) {
      let a = line.match(/^commit (.*?)$/);
      if (a) {
        rec = {
          id:a[1],
          diff:''
        };
        records.push(rec);
        continue;
      }
      a = line.match(/^new file mode /);
      if (a) {
        records.pop();
        continue;
      }

      a = line.match(/^Author:\s+(.*?)$/);
      if (a) {
        rec.author = a[1];
        continue;
      }

      a = line.match(/^Date:\s+(.*?)$/);
      if (a) {
        rec.timestamp = new Date(a[1]);
        continue;
      }


      if (rec) {
        if (line.indexOf('--- ') == 0) continue;
        else if (line.indexOf('+++ ') == 0) {
          rec.path = line.substr(6);
        }
        else if (line.charAt(0) == '+' || line.charAt(0) == '-') {
          rec.diff += line + '\n';
        }
      }
    }

    return records;
  }
}

module.exports = Archive;

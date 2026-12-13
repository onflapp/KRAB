const proc = require('child_process');
const paths = require('node:path');

class Archive {
  constructor(repoPath) {
    let ap = utils.resolve_path(repoPath);
    ap = paths.join('.archive');

    this.archivePath = ap;
  }

  async _execGIT() {
    let self = this;
    let args = [];
    let opts = {};
    let out = [];
    let err = [];
    let cmd = this.command;

    if (cmd) {
      args = [this.script, this.input];
    }
    else {
      cmd = this.script;
      args = [this.input];
    }

    opts.env = {
      GIT_DIR:".archive",
      GIT_WORK_TREE="$REPO"
    };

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

        if (out.length && self.output) {
          let s = out.join('');
          fs.writeFileSync(self.output, s);

          done(self.output);
        }
        else {
          let s = out.join('');

          done(s);
        }
      });
    });
  }

  async archive(path, author) {
  }
}

module.exports = Archive;

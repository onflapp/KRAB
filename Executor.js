const proc = require('child_process');
const fs = require('fs-extra');
const utils = require('./utils');

class ExecutorTask {
  constructor(cmd, script, input, output) {
    this.command = cmd;
    this.script = script;
    this.input = input;
    this.output = output;
  }

  async execute() {
    let self = this;
    let args = [];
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

    if (!this.output) args.push('/dev/stdout');

    return new Promise(function(done, error) {
      let child = proc.spawn(cmd, args);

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
}

class Executor {
  constructor(repo) {
    this.repository = repo;
    this.commands = {
      'python3': '/opt/local/bin/python3',
      'python': '/opt/local/bin/python3'
    };
  }

  _findCommandForScript(script) {
    let fl = utils.read_lines(script, 1);
    if (fl) {
      let a = fl.match(/^#\!.*\/bin\/env\s+(.*)$/);
      if (a) {
        return this.commands[a[1]];
      }
      a = fl.match(/\/([^\/]*?)$/);
      if (a) {
        return this.commands[a[1]];
      }
    }
    return '';
  }

  async prepareTask(script, input, output) {
    let spath = await this.repository.resolvePath(script);
    let inf = await this.repository.resolvePath(input);
    let outf = null;
    
    if (output) outf = await this.repository.preparePath(output);

    if (!inf) {
      console.error('missing input');
      return null;
    }

    if (!spath) {
      console.error('script '+script+' cannot be resolved');
      return null;
    }

    if (spath) {
      let cmd = this._findCommandForScript(spath);
      let task = new ExecutorTask(cmd, spath, inf, outf);
      return task;
    }
    else {
      return null;
    }
  }
}

module.exports = Executor;

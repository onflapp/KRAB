const utils = require('./utils.js');

class Registry {
  constructor(repo) {
    this.repository = repo;
    this.registry = {};
    this.loaded = false;
  }

  async load(type) {
    if (this.loaded) return;

    let path = '/bins';
    let filter = {
      type: type
    };

    let ls = await this.repository.find(path, filter);
    for (let i = 0; i < ls.length; i++) {
      let it = ls[i];
      let n = it.name.replace(/\.md$/, '');

      this.registry[n] = it;

      let ms = utils.str_to_list(it.match);
      for (let m of ms) {
        this.registry[m] = it;
      }
    }

    this.loaded = true;
  }

  lookup(name) {
    let it = this.registry[name];
    return it;
  }
}

module.exports = Registry;

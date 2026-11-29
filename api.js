const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const fs = require('fs-extra');
const paths = require('path');
const multer  = require('multer');
const utils = require('./utils.js');

const config = utils.read_json('./config.json');
const BASE = utils.resolve_path(config.repositoryBase || './_repository');

const repo = new Repository('./system', BASE);
const index= new SearchIndex(BASE, repo);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, '/tmp');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + paths.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

function init_server_api(app) {

  app.get('/', (req, res) => {
    res.redirect('/static/index.html');
  });

  app.get('/api/info', (req, res) => {
    let rv = {
      system_directory:__dirname
    };
    
    res.send(rv);
  });

  app.get('/api/list', (req, res) => {
    let folder = req.query.folder;
    
    repo.list(folder).then((rv) => {
      res.send(rv);
    });
  });

  app.get('/api/find', (req, res) => {
    let folder = req.query.folder;
    let name = req.query.name;
    let type = req.query.type;
    let since = req.query.since;
    let until = req.query.until;
    let filter = {};

    if (folder) filter.folder = folder;
    if (name) filter.name = name;
    if (type) filter.type = type;
    if (since) filter.start = new Date(since).getTime();
    if (until) filter.end = new Date(until).getTime();

    index.search(null, filter).then((rv) => {
      res.send(rv);
    });
  });

  app.get('/api/search', (req, res) => {
    let query = req.query.query;
    let folder = req.query.folder;
    let name = req.query.name;
    let type = req.query.type;
    let since = req.query.since;
    let until = req.query.until;
    let filter = {};

    if (folder) filter.folder = folder;
    if (name) filter.name = name;
    if (type) filter.type = type;
    if (since) filter.start = new Date(since).getTime();
    if (until) filter.end = new Date(until).getTime();

    index.search(query, filter).then((rv) => {
      res.send(rv);
    });
  });

  app.get('/api/folders', (req, res) => {
    let folder = req.query.folder;
    let depth = req.query.depth;
    
    repo.folders(folder, depth).then((rv) => {
      res.send(rv);
    });
  });

  app.get('/api/tags', (req, res) => {
    index.tags().then((rv) => {
      res.send(rv);
    });
  });

  app.get('/api/open', (req, res) => {
    let path = req.query.path;
    let url = req.query.url;

    const proc = require('child_process');
    
    if (path) {
      repo.resolvePath(path).then((rv) => {
        if (rv) {
          console.log('open file ' + rv);
          proc.spawnSync('/usr/bin/open', [rv]);
        }
        else {
          console.error('unable to open path ' + path);
        }
      });
    }
    else if (url) {
      console.log('open URL ' + url);
      proc.spawnSync('/usr/bin/open', [url]);
    }

    res.send('done');
  });

  app.get('/api/exec', (req, res) => {
    let path = req.query.path;
    const proc = require('child_process');
    
    if (path) {
      repo.resolvePath(path).then((rv) => {
        if (rv) {
          proc.spawnSync('/usr/bin/open', [rv]);
        }
      });
    }
    res.send('done');
  });

  app.post('/api/store', upload.single('datafile'), (req, res) => { 
    let dir = req.body.path;
    let name = req.body.name;
    let forward = '/static/index.html';
    
    if (req.file) {
      let fp = dir+'/'+(name || req.file.filename || 'untitled');
      repo.importFromPath(req.file.path, fp).then((rv) => {
        res.redirect(forward);
      });
    }
    else if (req.body.textcontent) {
      let fp = dir+'/'+(name || 'untitled.txt');
      repo.preparePath(fp).then((rv) => {
        fs.writeFile(rv, req.body.textcontent).then(() => {
          res.redirect(forward);
        });
      });
    }
    else {
      res.redirect(forward);
    }

  });

  app.get('/content*filepath', (req, res) => {
    let path = req.params.filepath.join('/');
    
    repo.resolvePath(path).then((fp) => {
      if (fp) {
        console.log(fp);
        res.sendFile(fp);
      }
      else {
        res.status(404).send('invalid path');
      }
    });

  });

  app.get('/static*filepath', (req, res) => {
    let name = req.params.filepath.join('/');
    let fp = paths.join(__dirname, '/static/'+name);

    res.sendFile(fp);
  });
}

module.exports = {
  init_server_api:init_server_api
};

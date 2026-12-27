const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');
const Archive = require('./Archive');
const Tasks = require('./Tasks');

const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { SSEServerTransport } = require("@modelcontextprotocol/sdk/server/sse.js");

const { z } = require("zod");
const fs = require('fs-extra');
const paths = require('path');
const matter = require('gray-matter');

const utils = require('./utils.js');

const config = utils.read_json('./config.json');
const server = new McpServer({ 
  name: "content repository",
  version: "0.1.0" 
},{
  instructions: utils.read_text('./system/docs/mcp-intro.md'),
  capabilities: {
    resources: {}, // Requires resource support to fetch skill files
    xextensions: {
      "io.modelcontextprotocol/skills": {}
    }
  }
});

const BASE = config.repositoryBase || './_repository';
const PORT = config.port || 3000;

const repo = new Repository(BASE);
const index = new SearchIndex(BASE, repo);
const arch = new Archive(repo, 'agent');
const tasks = new Tasks(repo);

/*
 * npx @modelcontextprotocol/inspector --tui node ./mcp.js
 * */

async function __repo_write(path, data, comment) {
  await arch.commit(path, 'initial');
  await repo.writeContent(path, data);
  await arch.commit(path, comment);
}

async function __repo_writeContent(path, data, comment) {
  await arch.commit(path, 'initial');
  await repo.writeContent(path, data);
  await arch.commit(path, comment);
}

server.registerTool(
  "describe_api",
  {
    title: "Describe REST API end-points",
    description: "Describe REST API end-points that published webapps can use to access and modify content in the repository",
    inputSchema: {}
  },
  async () => {
    return {
      content:[{
        type: 'text',
        text: utils.read_text('./system/docs/API.md')
      }]
    };
  }
);

server.registerTool(
  "list_files",
  {
    title: "list files in specifc folder",
    description: utils.read_text('./system/docs/mcp-list_files.md'),
    inputSchema: {
      folder: z.string().optional().describe("folder name")
    }
  },
  async ({ folder }) => {
    let ls = await repo.list(folder || '');
    let text = [];
    let result = [];

    if (ls.length) {
      if (folder) text.push(`### folder "${folder}" contains ${ls.length} files:`);
      else       text.push(`### root folder of the repository contains ${ls.length} files:`);

      for (const it of ls) {
        result.push('<!-- start -->');
        if (it.title) {
          text.push('# '+ utils.escape_md(it.title));
        }
        text.push('name: ' + it.name);
        text.push('path: ' + it.path);
        text.push('type: ' + it.type);
        if (it.timestamp) {
          text.push('timestamp: ' + it.timestamp.toISOString());
        }
        result.push('<!-- end -->');
      }
    }
    else {
      if (folder) text.push(`folder "${folder}" contains no files`);
      else       text.push('no files in the repository');
    }

    return {
      content: [{ 
        type: "text",
        text: text.join('\n') 
      }] 
    };
  }
);

server.registerTool(
  "find_files",
  {
    title: "files in the repository",
    description: utils.read_text('./system/docs/mcp-find_files.md'),
    inputSchema: {
      name: z.string().optional().describe("file name"),
      type: z.string().optional().describe("file type"),
      folder: z.string().optional().describe("folder name"),
      since: z.iso.datetime().optional().describe("from specific time and date"),
      until: z.iso.datetime().optional().describe("up to specific time and date"),
      limit: z.number().int().min(1).max(1000).default(10).describe("max files to return")
    }
  },
  async ({ folder, name, type, since, until, limit }) => {
    let filter = {};
    let result = [];

    if (folder) filter.folder = folder;    
    if (name)  filter.name = name;    
    if (type)  filter.type = type;    
    if (since) filter.start = new Date(since).getTime();
    if (until) filter.end = new Date(until).getTime();

    let ls = await index.search(null, filter);

    if (ls.length) {
      if (folder) result.push(`### found ${ls.length} files in folder "${folder}":`);
      else result.push(`### found ${ls.length} files in the repository:`);

      let n = 0;    
      for (const it of ls) {
        if (limit && n >= limit) {
          result.push(`\nterminating the list due to limit of ${limit}\n`);
          break;
        }
        n++;

        result.push('<!-- start -->');
        if (it.title) {
          result.push('# '+ utils.escape_md(it.title));
        }
        result.push('name: ' + it.name);
        result.push('path: ' + it.path);
        result.push('type: ' + it.type);
        if (it.timestamp) {
          result.push('timestamp: ' + it.timestamp.toISOString());
        }
        result.push('<!-- end -->');
      }
    }
    else {
      result.push('no matching files found');
    }

    return {
      content: [{ 
        type: "text",
        text: result.join('\n') 
      }] 
    };
  }
);

server.registerTool(
  "search_text_content",
  {
    title: "search file's text content in the repository",
    description: utils.read_text('./system/docs/mcp-search_text_content.md'),
    inputSchema: {
      text: z.string().describe("text to search for"),
      name: z.string().optional().describe("file name"),
      type: z.string().optional().describe("file type"),
      folder: z.string().optional().describe("folder name"),
      since: z.iso.datetime().optional().describe("from specific time and date"),
      until: z.iso.datetime().optional().describe("up to specific time and date"),
      limit: z.number().int().min(1).max(1000).default(10).describe("max files to return")
    }
  },
  async ({ folder, text, name, type, since, until, limit }) => {
    let filter = {};
    let result = [];

    if (folder) filter.folder = folder;    
    if (name)  filter.name = name;    
    if (type)  filter.type = type;    
    if (since) filter.start = new Date(since).getTime();
    if (until) filter.end = new Date(until).getTime();

    let ls = await index.search(text, filter);

    if (ls.length) {
      if (folder) result.push(`### found ${ls.length} files in folder "${folder}":`);
      else result.push(`### found ${ls.length} files in the repository:`);

      let n = 0;    
      for (const it of ls) {
        if (limit && n >= limit) {
          result.push(`\nterminating the list due to limit of ${limit}\n`);
          break;
        }
        n++;

        result.push('<!-- start -->');
        if (it.title) {
          result.push('# '+utils.escape_md(it.title));
        }
        result.push('name:'+it.name);
        result.push('path:'+it.path);
        result.push('type:'+it.type);
        if (it.timestamp) {
          result.push('timestamp:'+it.timestamp.toISOString());
        }
        result.push('## search matches:');

        if (it._matches) {
          for (let m of it._matches) {
            result.push(m+'\n');
          }
        }

        result.push('<!-- end -->');
      }
    }
    else {
      result.push('no matching files found');
    }

    return {
      content: [{ 
        type: "text",
        text: result.join('\n') 
      }] 
    };
  }
);


server.registerTool(
  "list_all_folders",
  {
    title: "recursively list all folders in the repository",
    description: utils.read_text('./system/docs/mcp-list_all_folders.md'),
    inputSchema: {
      folder: z.string().optional().describe("folder to start from"),
      depth: z.number().int().min(1).max(100).default(1).describe("max depth")
    }
  },
  async ({ folder, depth }) => {
    let ls = await index.folders(folder, depth);
    let text = [];

    if (ls.length) {
      if (folder) text.push(`### all sub-folders of folder "${folder}":`);
      else       text.push(`### all folder in the repository:`);

      ls.forEach((it) => {
        if (it.folder) {
          text.push('- '+it.folder);
        }
      });
    }
    else {
      if (folder) text.push(`folder "${folder}" contains no sub-folders`);
      else       text.push(`repository contain no sub-folders`);
    }

    return {
      content: [{ 
        type: "text",
        text: text.join('\n') 
      }] 
    };
  }
);

server.registerTool(
  "read_text_content",
  {
    title: "Read text content",
    description: "Return full text content of file at path. If file is not markdown and `metadata` flag is set to `true`, return information about the file in markdown format",
    inputSchema: {
      path: z.string().describe("path is combination of folder and name (e.g. docs/work/text.md)"),
      metadata: z.boolean().optional().describe("include metadata as front-matter")
    }
  },
  async ({ path, metadata }) => {
    let content = [];
    let text = '';
    let x = paths.extname(path);

    if (x == '.md') {
      text = await repo.readMarkdown(path, metadata);
    }
    else if (metadata) {
      text = await repo.readMarkdown(path, true);
    }
    else {
      text = await repo.readContent(path);
    }

    content.push({
      type: "text",
      text: (text || '')
    });

    return {
      content:content
    };
  }
);

server.registerTool(
  "write_text_content",
  {
    title: "Store text content in the repository",
    description: "Store text content in the repository in file specified by path. The content might contain front-matter.",
    inputSchema: {
      path: z.string().describe("path is combination of folder and name (e.g. docs/work/text.md)"),
      content: z.string().describe("text content")
    }
  },
  async ({ path, content }) => {

    let minfo = matter(content);
    let mdata = minfo.data;
    let mtext = minfo.content.trim();

    if (mdata && mtext) {
      let rec = {};
      for (let k in mdata) {
        rec[k] = mdata[k];
      }
      rec._content = mtext;

      await __repo_write(path, rec, 'write_text_content');
    }
    else if (mtext) {
      await __repo_write(path, {_content:mtext}, 'write_text_content');
    }

    return {
      content: [{ 
        type: "text",
        text: ''
      }] 
    };
  }
);

server.registerTool(
  "update_metadata",
  {
    title: "Update metadata associated with one or more existing paths",
    description: utils.read_text('./system/docs/mcp-update_metadata.md'),
    inputSchema: {
      items: z.array(
        z.object({
          path: z.string().describe('path'),
          name: z.string().describe('metadata name'),
          value: z.string().describe('metadata value as text')
        })
      ).min(1).describe('paths and metadata to store')
    }
  },
  async ({ items }) => {
    let map = {};

    for (let it of items) {
      let obj = map[it.path];
      if (!obj) {
        obj = {};
        map[it.path] = obj;
      }
      obj[it.name] = it.value;
    }

    for (let k in map) {
      let v = map[k];

      await __repo_write(k, v, 'update_metadata');
    }

    return {
      content: [{ 
        type: "text",
        text: ''
      }] 
    };
  }
);

server.registerTool(
  "publish_webapp",
  {
    title: "Publish custom web application",
    description: utils.read_text('./system/docs/mcp-publish_webapp.md'),
    inputSchema: {
      name: z.string().describe("name of the webapp"),
      content: z.string().describe("HTML content of the webapp"),
      description: z.string().describe("markdown description of the app that can be used to modify or recreate it")
    }
  },
  async ({ name, content, description }) => {
    let au = 'http://localhost:'+PORT+'';
    let ap = '/apps/'+name+'.html';
    let rec = {
      type:'Webb App',
      resource: '['+name+']('+au+ap+')'
    };

    await __repo_writeContent(ap, content, 'publish_webapp');
    await __repo_writeContent(ap+'.md', utils.format_md(description, rec), 'publish_webapp');

    return {
      content: [{ 
        type: "text",
        text: '['+name+']('+au+ap+')'
      }] 
    };
  }
);

server.registerTool(
  "publish_script",
  {
    title: "Publish custom script command",
    description: utils.read_text('./system/docs/mcp-publish_script.md'),
    inputSchema: {
      name: z.string().describe("name of the script"),
      content: z.string().describe("text content of the script"),
      description: z.string().describe("markdown description of the script that can be used to modify or recreate it")
    }
  },
  async ({ name, content, description }) => {
    let ap = '/bins/'+name;
    let rec = {
      type: 'Transformation Script',
      script: ap
    };

    await __repo_writeContent(ap, content, 'publish_script');
    await __repo_writeContent(ap+'.md', utils.format_md(description, rec), 'publish_script');

    return {
      content: [{ 
        type: "text",
        text: 'script description published to /bins/'+name+'.md'
      }] 
    };
  }
);

server.registerTool(
  "start_task",
  {
    title: "Start working on a task",
    description: utils.read_text('./system/docs/mcp-start_task.md'),
    inputSchema: {
      blueprint: z.string().describe("path to process blueprint or list of actions"),
      description: z.string().optional().describe("task description")
    }
  },
  async ({ blueprint, description }) => {
    let rec = await tasks.start(blueprint, description);
    let msg = '';

    if (rec) {
      msg =  'task has been started in folder "' + rec.folder + '"\n';
      msg += 'to accomplish this task, follow this process: \n' + rec.process;
      msg += '\n\nupdate task progress as you complete each step';
    }
    else {
      msg = "unable to start the task, the blueprint doesn't exist?";
    }
    
    return {
      content: [{ 
        type: "text",
        text: msg
      }] 
    };
  }
);

server.registerTool(
  "update_task_status",
  {
    title: "Update status of a task",
    description: utils.read_text('./system/docs/mcp-update_task_status.md'),
    inputSchema: {
      path: z.string().describe("path task's folder"),
      status: z.string().describe("task status")
    }
  },
  async ({ path, status }) => {
    let rv = await tasks.update(path, status);
    let msg = '';

    if (rv) msg = 'the task status has been updated';
    else msg = 'unable to find the task';

    return {
      content: [{ 
        type: "text",
        text: msg
      }] 
    };
  }
);

server.registerTool(
  "update_task_progress",
  {
    title: "Update task progress",
    description: utils.read_text('./system/docs/mcp-update_task_progress.md'),
    inputSchema: {
      path: z.string().describe("path task's folder"),
      title: z.string().describe("title of step"),
      description: z.string().describe("describe step")
    }
  },
  async ({ path, title, description }) => {
    let rv = await tasks.progress(path, title, description);
    let msg = '';

    if (rv) msg = 'the task progress has been updated';
    else msg = 'unable to find the task';

    return {
      content: [{ 
        type: "text",
        text: msg
      }] 
    };
  }
);

server.registerTool(
  "get_task_status",
  {
    title: "Get status of a task",
    description: utils.read_text('./system/docs/mcp-get_task_status.md'),
    inputSchema: {
      path: z.string().describe("path task's folder")
    }
  },
  async ({ path }) => {
    let rec = await tasks.status(path);
    let msg = '';

    if (rec) {
      msg = 'the task status is "'+rec.status+'"';
    }
    else {
      msg = "the task doesn't exit";
    }

    return {
      content: [{ 
        type: "text",
        text: msg
      }] 
    };
  }
);


server.registerTool(
  "make_repository_link",
  {
    title: "Make link that points to document in the repository",
    description: "use this tool to turn paths other tools return info clickable links that lead directory to that document in the repostory",
    inputSchema: {
      path: z.string().describe("path")
    }
  },
  async ({ path }) => {
    if (path.charAt(0) == '/') path = path.substr(1);

    let url = 'http://localhost:'+PORT+'/repository/'+escape(path);

    return {
      content: [{ 
        type: "text",
        text: url
      }] 
    };
  }
);

require('./mcp_ui.js').init_ui_handler(server);

/******************************************/

let transport = null;

function init_remote_server(app) {
  app.get("/sse", async (req, res) => {
    transport = new SSEServerTransport("/messages", res);
    await server.connect(transport);
  });

  app.post("/messages", async (req, res) => {
    if (transport) {
      await transport.handleMessage(req, res);
    } 
    else {
      res.status(400).send("No active SSE session found.");
    }
  });

  console.log('remote MCP server running');
}

function init_local_server() {
  transport = new StdioServerTransport();

  server.connect(transport).then(function() {
    console.error(`mcp server`);
  });
}

init_local_server();

const Repository = require('./Repository');
const SearchIndex = require('./SearchIndex');

const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { SSEServerTransport } = require("@modelcontextprotocol/sdk/server/sse.js");

const { z } = require("zod");
const fs = require('fs-extra');
const paths = require('path');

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
const repo = new Repository('./system', BASE);
const index = new SearchIndex(BASE, repo);

/*
 * npx @modelcontextprotocol/inspector --tui node ./mcp.js
 * */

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
    let ls = await repo.list(folder);
    let text = [];

    if (ls.length) {
      if (folder) text.push(`### folder "${folder}" contains ${ls.length} files:`);
      else       text.push(`### root folder of the repository contains ${ls.length} files:`);

      text.push('| title | path (folder + name) | type | timestamp |');
      text.push('| ----- | ------------------- | ---- | --------- |');

      for (const it of ls) {
        text.push('| '+ utils.escape_md(it.title) + ' | ' + it.path + ' | ' + it.type + ' | ' + it.timestamp.toISOString() + ' |');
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

      result.push('| title | path (folder + name) | type | timestamp |');
      result.push('| ----- | ------------------- | ---- | --------- |');

      let n = 0;    
      for (const it of ls) {
        if (limit && n >= limit) {
          result.push(`\nterminating the list due to limit of ${limit}\n`);
          break;
        }
        n++;

        result.push('| '+ utils.escape_md(it.title) + ' | ' + it.path + ' | ' + it.type + ' | ' + it.timestamp.toISOString() + ' |');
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

      result.push('| title | path (folder + name) | type | timestamp |');
      result.push('| ----- | ------------------- | ---- | --------- |');

      let n = 0;    
      for (const it of ls) {
        if (limit && n >= limit) {
          result.push(`\nterminating the list due to limit of ${limit}\n`);
          break;
        }
        n++;

        result.push('| '+ utils.escape_md(it.title) + ' | ' + it.path + ' | ' + it.type + ' | ' + it.timestamp.toISOString() + ' |');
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
      depth: z.number().int().min(1).max(99).default(1).describe("max depth")
    }
  },
  async ({ folder, depth }) => {
    let ls = await repo.folders(folder, depth);
    let text = [];

    if (ls.length) {
      if (folder) text.push(`### all sub-folders of folder "${folder}":`);
      else       text.push(`### all folder in the repostiory:`);

      ls.forEach((it) => {
        text.push('- '+it);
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
    description: "Return full text content of file at path.",
    inputSchema: {
      path: z.string().describe("path is combination of folder and name (e.g. docs/work/text.md)")
    }
  },
  async ({ path }) => {

    let fp = await repo.resolvePath(path);
    let text = await fs.readFile(fp, 'utf8');

    let content = [];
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
  "store_text_content",
  {
    title: "Store text content in the repository",
    description: "Store text content in the repository in file specified by path",
    inputSchema: {
      path: z.string().describe("path is combination of folder and name (e.g. docs/work/text.md)"),
      content: z.string().describe("text content")
    }
  },
  async ({ path, content }) => {
    let fp = await repo.preparePath(path);
    await fs.writeFile(fp, content);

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
    description: "Publish custom web application that will access the content repository using REST API. The web app is stored as /apps<name>.html and accessible using http://localhost:3000/content<name>.html URL. This tool is for publishing web apps only, use tool publish_script to publish executable scripts, commands or services",
    inputSchema: {
      name: z.string().describe("name of the webapp"),
      content: z.string().describe("HTML content of the webapp"),
      description: z.string().describe("markdown description of the app that can be used to modify or recreate it")
    }
  },
  async ({ name, content, description }) => {
    let ap = '/apps/'+name+'.html';
    let fp = await repo.preparePath(ap);
    let mp = await repo.preparePath(ap+'.md');

    await fs.writeFile(fp, content);
    await fs.writeFile(mp, description);

    return {
      content: [{ 
        type: "text",
        text: '['+name+'](http://localhost:3000/content'+ap+')'
      }] 
    };
  }
);

server.registerTool(
  "publish_script",
  {
    title: "Publish custom script command",
    description: "Publish custom executable scripts that can be called from web app using REST api. The script is stored as /bins<name> and can be called using GET /api/exec?name=<name>&input=<path>&output=<path> REST API call. Each script must accept input and output paths as command line arguments. This tool is for publishing scripts only, use publish_webapp to publish web apps instead",
    inputSchema: {
      name: z.string().describe("name of the script"),
      content: z.string().describe("text content of the script"),
      description: z.string().describe("markdown description of the script that can be used to modify or recreate it")
    }
  },
  async ({ name, content, description }) => {
    let ap = '/bins/'+name;
    let fp = await repo.preparePath(ap);
    let mp = await repo.preparePath(ap+'.md');

    await fs.writeFile(fp, content);
    await fs.writeFile(mp, description);

    return {
      content: [{ 
        type: "text",
        text: 'script published as '+name
      }] 
    };
  }
);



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

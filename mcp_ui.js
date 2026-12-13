const { z } = require("zod");
const utils = require('./utils.js');

//npx @mcpjam/inspector@latest

function init_ui_handler(mcp) {
  const UI_URI = 'ui://krab/show-dialog';
  const RESOURCE_MIME_TYPE = 'text/html;profile=mcp-app';

  mcp.registerTool(
    'display_dialog',
    {
      title: 'Display Dialog',
      description: 'display dialog or ask user an question',
      inputSchema: { 
        message: z.string().describe('message to display')
      },
      _meta: { 
        ui: { 
          resourceUri: UI_URI
        }
      },
    },
    async ({ message}) => {
      return {
        content: [
          {
            type:'text',
            text: 'dialog loaded' 
          }
        ]
      };
    },
  );

/*
  mcp.registerTool(
    'reply_from_dialog',
    {
      title: 'Reply from dialog',
      description: 'reply from dialog',
      inputSchema: { 
        value: z.string().describe('reply value')
      },
      _meta: { 
        ui: { 
          visibility: ['app']
        }
      },
    },
    async ({ value}) => {
      return {
        content: [
          {
            type:'text',
            text: value
          }
        ]
      };
    },
  );
*/

  mcp.registerResource('Dialog View', UI_URI, { mimeType: RESOURCE_MIME_TYPE },
    async () => ({
      contents: [{
        uri: UI_URI,
        mimeType: RESOURCE_MIME_TYPE,
        text: utils.read_text('./system/ui/dialog-view.html'),
        _meta: { 
          ui: { 
            csp: { resourceDomains: ['http://localhost', 'http://localhost:3000'] }
          } 
        }
      }],
    }),
  );
}

module.exports = {
  init_ui_handler: init_ui_handler
};

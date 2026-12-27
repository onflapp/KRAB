Publish custom web application that will access the content repository using REST API. The web app is stored as /apps/<name>.html and accessible using link this command returns. This tool is for publishing web apps only, use tool `publish_script` to publish executable scripts, commands or services.

You can retrieve description for a webapp using `read_text_content` + name of a webapp with md extension (e.g. /apps/mybrowser.html.md). Reading the webapp path directly (e.g. /apps/mybrowser.html) will return its source code.

Use `update_metadata` to add or update metadata of a webapp.

## Parameter descriptions

  - `name` : name of the webapp
  - `content` : HTML content of the webapp
  - `description` : Markdown description of the app that can be used to modify or recreate it. The description should not include front-matter. Use `update_metadata` to update metadata separately.

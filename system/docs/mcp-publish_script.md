Publish custom script command

Publish custom executable scripts that can be called from web app using REST api. The script is stored as /bins/<name> and can be called by the background process (e.g. when converting files) or directly GET /api/exec?name=<name>&input=<path>&output=<path> REST API call. Each script must accept input and output paths as command line arguments. This tool is for publishing scripts only, use `publish_webapp` to publish web apps instead.

You can retrieve description for a script using `read_text_content` + name of a script with md extension (e.g. /bins/myscript.md). Reading the direct script path (e.g. /bins/myscript) will return its source code.

Use `update_metadata` to add or update metadata of a script.

## Parameter descriptions

  - `name` : name of the script
  - `content` : script content of the script (prefer python)
  - `description` : description of what script does and information about any dependencies it needs. The description should not include front-matter. Use `update_metadata` to update metadata separately.

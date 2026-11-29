Finds files based on name, type or timestamp.

Results are sorted by file timestamp, newest first, not by relevance. At most `limit` files are returned (default 10), and the result says when more matches exist.

Use `folder` to restrict the search to one folder and its sub-folders. 
Omitting `folder` will search entire repository.
Use `since` and `until` to restrict by file timestamp. Open a result with `read_text_content` to see the match in context.
To search for text content use `search_text_content` tool.

## Parameter descriptions

- `folder` (optional): Slash-separated folder path, e.g. `documents/work/ProjectX`. Limits the search to this folder. You can use wild-card (e.g `documents/work/ProjectX/* will search everything below this folder).
- `type` (optional): file type, (e.g. Makrdown, Powerpoint).
- `name` (optional): file name, you might use wild-card to match file extensions (e.g. *.docx or prefix-*.txt).
- `limit` (optional): Maximum number of files to return. Default 10, maximum 1000.
- `since` / `until` (optional): ISO 8601 UTC timestamps, e.g. `2026-09-01T00:00:00Z`. Filter on the file's timestamp, inclusive.

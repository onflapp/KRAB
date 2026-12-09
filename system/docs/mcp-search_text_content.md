Finds files whose text content contains the given string.

It will return markdown. Each section is delimited by `<!-- start -->` and `<!-- end -->` comments.
The first line is title and then following information, type, path (folder + name), timestamp and list of text matches extracted from the text content.

Results are sorted by file timestamp, newest first, not by relevance. At most `limit` files are returned (default 10), and the result says when more matches exist.

Use `folder` to restrict the search to one folder and its sub-folders.
Omitting `folder` will search entire repository.
Use `since` and `until` to restrict by file timestamp. Open a result with `read_text_content` to see the match in context.

## Parameter descriptions

- `text`: String to search for. Multiple words are assumed to be multiple terms. `word*` can be used for prefix search.
- `folder` (optional): Slash-separated folder path, e.g. `documents/work/ProjectX`. Limits the search to this folder. You can use wild-card (e.g `documents/work/ProjectX/* will search everything below this folder).
- `type` (optional): file type, (e.g. Makrdown, Powerpoint).
- `name` (optional): file name, you might use wild-card to match file extensions (e.g. *.docx or prefix-*.txt).
- `limit` (optional): Maximum number of files to return. Default 10, maximum 1000.
- `since` / `until` (optional): ISO 8601 UTC timestamps, e.g. `2026-09-01T00:00:00Z`. Filter on the file's timestamp, inclusive.

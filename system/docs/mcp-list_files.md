Lists the files directly inside a folder including their metadata. Does not include files in sub-folders. Use `list_all_folders` to discover sub-folders first, then call this once per folder.

Returns a table with one row per file: `title`, `path` (full path, usable with `read_text_content`), `type` (e.g. "EML Document", "Text Comment", "Document File"), and `timestamp` (ISO 8601, UTC).

If `folder` is omitted, lists the files at the repository root.

## Parameter description

`folder` (optional): Slash-separated path of the folder to list, e.g. `documents/work/ProjectX`. Case-sensitive. No leading or trailing slash. Omit for the repository root.

Lists all sub-folders (folders) below a starting folder, at every depth, as a flat list of full paths. Does not list files and does not include the starting folder itself. Use `list_files` on any returned path to see the files directly inside it.

In large repositories the output can be long, since every nested level is included.

If `folder` is omitted, starts at the repository root. The result will only include folders that contain files.
Setting `depth` to 0 will list direct sub-folders only (no recursion)

## Parameter description

`folder` (optional): Slash-separated path of the folder to start from, e.g. `documents/work`. Case-sensitive. No leading or trailing slash. Omit to start at the repository root.

`depth` (optional): Maximum depth, default is 1. Depth 0 means no recursion

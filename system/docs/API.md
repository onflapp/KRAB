# Repository REST API


Base URL: `http://localhost:3000`

Use absolute URLs for REST calls. Encode spaces and other reserved characters in query parameter values and paths as required by URL syntax.

### Folders, names and path terms

- **Folder**: a folder (directory), optionally nested, such as `documents/work/ProjectX`. Empty folder name indicates root folder. Do not include a leading or trailing slash.
- **Name**: the name of a file or other content item, such as `meeting notes.md`.
- **Path**: the folder and name joined with a slash, such as `documents/work/ProjectX/meeting notes.md`.

### Type of files

There are two different types of records (files) that API can return:

- **Folder**: a folder (directory) can possibly contains folders or other file types
- **Markdown Document**: file will contain front-matter + markdown content. `type` metadata field might contain more specific type (e.g. PDF Document Markdown Content)

The repository does not work with binary files directly. All files are treated as markdown files, binary files might be referred using `resource` metadata field.

## List files


Lists files directly inside a folder and returns their metadata. It does not include files in subfolders. Use [List folders](#list-folders) to discover subfolders first or [Find files](#find-files) to list files across folders.

```http
GET http://localhost:3000/api/list?folder=<folder>
```

Omit `folder` to list files at the repository root.

### Parameters

- `folder`: Case-sensitive, slash-separated folder path.

### Example response


```json
[
  {
    "title": "notes",
    "timestamp": "2026-11-23T10:47:04.847Z",
    "type": "Markdown Document",
    "folder": "docs",
    "name": "notes.md",
    "path": "docs/notes.md"
  }
]
```


## Find files


Finds files based on name, type or timestamp.

Results are sorted by file timestamp, newest first, not by relevance. If you only specify `folder`, you will get list of all files in that folder and its sub-folders recursively.
Omitting `folder` will search entire repository.

```http
GET http://localhost:3000/api/find?folder=<folder>&name=<name>&type=<type>&since=<since>&until=<until>
```

Use `folder` to restrict the search to one folder and its sub-folders. Use `since` and `until` to restrict by file timestamp. Open a result with `read_text_content` to see the match in context.
To search for text content use `search_text_content` tool.

### Parameter descriptions

- `folder` (optional): Slash-separated folder path, e.g. `documents/work/ProjectX`. Limits the search to this folder. You can use wild-cards (e.g `documents/work/ProjectX/*` will search everything below this folder).
- `name` (optional): file name, you might use wild-card to match file extensions (e.g. `*.docx` or `prefix-*.txt`).

### Optional filters

The listing tool supports these optional filters:

- `type` (optional): file type, (e.g. Makrdown, Powerpoint).
- `since` and `until` (optional): ISO 8601 UTC timestamps, e.g. `2026-09-01T00:00:00Z`. Filter on the file's timestamp.

### Example response

```json
[
  {
    "title": "notes",
    "timestamp": "2026-11-23T10:47:04.847Z",
    "type": "Markdown Document",
    "folder": "docs",
    "name": "notes.md",
    "path": "docs/notes.md"
  }
]
```


## Search file contents


Searches file text for the supplied query. Results are sorted by timestamp, newest first, rather than by relevance. Use `folder` to limit search to a folder and its subfolders. Use the returned `path` with [Retrieve content](#retrieve-content) to inspect a result.
Omitting `folder` will search entire repository.

```http
GET http://localhost:3000/api/search?query=<text>&folder=<folder>&name=<name>&type=<type>&since=<since>&until=<until>
```

### Parameters

- `query` (required): Text to search for.
- `folder` (optional): Slash-separated folder path, e.g. `documents/work/ProjectX`. Limits the search to this folder. You can use wild-cards (e.g `documents/work/ProjectX/* will search everything below this folder).
- `type` (optional): File type, such as `Markdown` or `PowerPoint`.
- `name` (optional): File name; supports wildcards such as `*.pdf`.
- `since` and `until` (optional): Inclusive ISO 8601 UTC timestamp bounds.

### Example

```http
GET http://localhost:3000/api/search?folder=documents/work/ProjectX&query=roadmap
```

The response is an array of matching file records, using the same metadata fields shown in the List and Find files example.

### Example response

```json
[
  {
    "title": "notes",
    "timestamp": "2026-11-23T10:47:04.847Z",
    "type": "Markdown Document",
    "folder": "docs",
    "name": "notes.md",
    "path": "docs/notes.md"
  }
]
```


## List folders


Lists subfolder paths beneath a starting folder. The result is list of paths and count of other files/folders it might contain; it does not include files or the starting folder itself

```http
GET http://localhost:3000/api/folders?folder=<folder>&depth=<depth>
```

Omit `folder` to start at the repository root. Set `depth=0` to list direct subfolders only.

### Parameters

- `folder` (optional): Case-sensitive, slash-separated starting folder. Do not include a leading or trailing slash.
- `depth` (optional): Maximum subfolder depth. Defaults to `1`; `0` means direct subfolders only.

### Example response

```json
[
  {
      "folder":"documents/test",
      "count":3
  },
  {
      "folder":"documents/work",
      "count":1
  },
  {
      "folder":"documents/work/ProjectX",
      "count":0
  }
]
```

To list files in a returned subfolder, call `/api/list?folder=<subfolder-path>`.


## Retrieve content


Returns content of a file at the given repository path.

```http
GET http://localhost:3000/repository/<path>
```

`path` is the folder and name joined with a slash, for example `documents/work/ProjectX/meeting%20notes.md`.


## Store content


Creates or overwrites repository content. The parent directory is created if it does not already exist. Send a multipart form request to:

```http
POST http://localhost:3000/api/store
Content-Type: multipart/form-data
```

Provide the destination `path` and `name`, plus one of the following content fields:

- **Upload a file**: `datafile` contains the binary file data.
- **Store text**: `textcontent` contains the text.


## Open a repository path or URL


Open a repository path in its associated system application:

```http
GET http://localhost:3000/api/open?path=<path>
```

Open a URL in its associated system application:

```http
GET http://localhost:3000/api/open?url=<url>
```


## Execute a script


Runs a published script with input and output paths:

```http
GET http://localhost:3000/api/exec?name=<name>&input=<path>&output=<path>
```

### Parameters

- `name`: Script name.
- `input`: Repository path to the input file.
- `output`: Repository path for the output file.

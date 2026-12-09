# app_repository MCP

**app_repository** gives read and write access to a markdown-based document repository, and lets you publish small web apps and scripts that use the same repository through a REST API.

## Data model

Content is organized in *folders* (folders, addressed by slash-separated paths such as `documents/work/ProjetX`) containing markdown *files*. A file's path is its folder plus its name. Each file has a title, a type (for example "EML Document", "Text Comment") and a timestamp. Content is text; binary originals are available as converted `.md` copies.

## Typical workflow

1. `list_all_folders` to see the folder structure (all levels, folders only).
2. `list_files` to see the files directly inside one folder (not recursive).
3. `search_file` to find files by text, name, type and timestamp
4. `read_text_content` to read a file.
5. `store_text_content` to create or update a text file, overwriting existing file. 
6. `update_metadata` to update metadata associated with one or more existing paths.

## Web apps and scripts

`publish_webapp` and `publish_script` publish apps that read and write the repository through a REST API. Use `describe_api` for the endpoints.

## Limits

Text only. There is no tool to move, rename or delete files.

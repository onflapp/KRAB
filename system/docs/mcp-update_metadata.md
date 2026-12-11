Update Custom Attributes

Update attributes per path. The attribute can override default attribute such as `tags`, `title` or can be used to associate custom attribute with a path. 

Changes are batched, the `items` parameter allows you to update multiple attributes associated with the same path.

Other tools that return attributes (`search_text_content`, `find_files`, `list_files`) will take these attributes into consideration when returning their results.

## Parameter descriptions

- `items` : array of attributes to be updated. Each item in the array contains:
  - `path` : path to apply attribute to
  - `name` : name of custom attribute or attribute you want to override
  - `value` : value of the attribute, if set to empty value, attribute will be removed

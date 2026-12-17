Start working on a task

Task is associated with a `blueprint` which is md file containing process description or outline of what work is expected to be done. When task is started, it will create new folder. It will return the folder along with the process description. The folder can be used to store work in progress and/our output documents. 

Use `update_task_status` to update task's status and `get_task_status` to get the current status.

`ask_user_input` tool can be used to ask user for additional input as specified in the process blueprint

## Parameter descriptions

- `blueprint` : path to the blueprint document
- `description` : task description

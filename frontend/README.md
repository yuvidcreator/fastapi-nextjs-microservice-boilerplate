

-- next js issue

**at `<unknown>` (TurbopackInternalError: OS file watch limit reached. about. So run below command.**

**Temporarily increase the limit** : Open your terminal and run the following command. The number `524288` is a common high limit, but you can use a smaller value like `100000` if memory is a concern.

```
sudo sysctl -w fs.inotify.max_user_watches=524288
```

# /ov 命令（DSH 插件）

给 DeepSeek Harness 加一个 `/ov` 斜杠命令：把当前会话上传到 OpenViking，然后删除本地会话。

- `/ov` — 上传 + 删除本地会话
- `/ov keep` — 只上传，保留本地会话

Host-only bundle：没有客户端代码，不需要构建。

## 安装

用插件管理器安装本目录（`plugin_manager install_bundle`），或在 profile 的 bundle 列表里启用 `@local/dsh-ov-command`。

## 依赖

- 可访问的 OpenViking 服务（环境变量或 `~/.openviking/ovcli.conf` / `ov.conf`）
- `@michengai/dsh-archive-manager`（删除一步用到它打在 `workspaceRegistry` 上的 `deleteSession()`）

细节见 [docs/DETAIL.md](docs/DETAIL.md)。
# OpenViking for DeepSeek Harness

一个插件包，为 DSH 提供 OpenViking 的连接状态、记忆与后台任务概览、可重放的失败任务修复，以及按会话同步和归档。

[English](./README_EN.md) · [原设置说明](./settings/README.md) · [命令细节](./command/docs/DETAIL.md)

## 安装

需要在 DSH 插件管理器中安装；升级或从旧两个包迁移时，请先停用旧的两个 OpenViking 设置/命令包，不能同时启用。不随包安装 OpenViking 服务、记忆运行时或归档管理器。

```sh
dsh plugin --profile desktop add "@openviking/dsh-plugin"
```

若从本机开发目录安装，可使用该目录的绝对路径。重新启动 DSH 后刷新界面，在设置中查看 OpenViking，在原生会话输入区使用 /ov，在侧栏使用状态与操作面板。

## 使用

- 设置页：配置连接、检查健康和只读服务端配置，测试连接、查看任务及修复可重放失败任务。
- 会话：右栏处理当前会话，标题栏可压缩并同步；快捷操作需要 OpenViking 服务。
- `/ov`：上传并删除本次本地会话；`/ov keep` 只上传。上传失败不能把成功删除当作回退，抽取失败或超时仍会按原规则删除本地会话（先保留确认）；本地删除需要归档管理器，否则保留会话并给出提示。**不会删除 OpenViking 服务端归档或记忆。**

连接读取 OPENVIKING_URL/OPENVIKING_BASE_URL 与 OPENVIKING_API_KEY/OPENVIKING_BEARER_TOKEN，也可读取本机 OpenViking CLI/server 配置。密钥保留在宿主；不要把凭据写入此仓库。源仓库的设置与命令历史保留在合并树的子目录中。

## 开发与验证

仓库根的 client.js 和 index.js 是生成物。源码在 settings/src 和 command 下；设置页与 /ov 按钮共用单个客户端入口，两段宿主共用单个服务端入口。

```sh
node settings/tools/build-unified-host.mjs
cd settings && node tools/unified-host-check.mjs && node tools/unified-client-check.mjs
cd .. && npm pack --dry-run
```

检查脚本以 `settings/` 为工作目录解析相对路径；请在 `settings/` 下运行 `tools/*.mjs`。

前两项的 jsdom、React 等工具依赖仅在开发时使用，不属于运行时依赖。打包白名单不包含工具、源码映射和历史资料。

## 行为边界与许可

支持 DSH 原生客户端。连接配置和 /ov 的语义以 [命令说明](./command/docs/DETAIL.md) 为准；不能把网络请求失败视作删除可执行条件。本整合没有对游戏、旧社区客户端提供入口。

MIT © TerebiSAMA。完整文本见 [LICENSE](./LICENSE)。第三方依赖保留各自许可。

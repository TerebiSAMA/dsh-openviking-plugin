# /ov — 上传当前会话到 OpenViking 并删除本地会话

`/ov` 是一个宿主侧斜杠命令（Host-only bundle，不含客户端代码）。输入后：

1. 把当前会话作为一次归档提交到 OpenViking（`POST /api/v1/sessions/{ovSessionId}/commit`）；
2. 删除这个 DSH 本地会话（含转录文件、投影缓存、子孙会话）。

命令处理器不向模型发消息，结果直接渲染在对话之外。

## 用法

| 输入 | 行为 |
| --- | --- |
| `/ov` | 上传 + 删除本地会话 |
| `/ov keep` | 只上传，保留本地会话 |

## 前置条件

- OpenViking 可访问。连接按以下顺序解析，取第一个非空值：
  1. 环境变量 `OPENVIKING_URL` / `OPENVIKING_BASE_URL`，`OPENVIKING_API_KEY` / `OPENVIKING_BEARER_TOKEN`
  2. `~/.openviking/ovcli.conf`（`.url`、`.api_key`、`.plugin.url`、`.plugin.apiKey`）
  3. `~/.openviking/ov.conf`（`.server.url`、`.server.root_api_key`）
- 删除一步依赖 `@michengai/dsh-archive-manager` 给 `ctx.workspaceRegistry` 打的 `deleteSession()`。该插件未启用时，命令仍然上传，只删除失败并在日志里记 `warn`。

## 会话 ID 映射

DSH 会话 ID → OpenViking 会话 ID 为 `dsh-session-<裸 UUID>`。命令先直查 `dsh-session-<bare>`，再查 `dsh-session-<dshSessionId>`，都失败才回退到「最近 mod_time 的会话」。

## 删除为什么延迟 1.5 秒

命令结算时宿主会追加一条 `command/done`（log-only）。如果 handler 里立刻删掉转录目录，这条事件会把目录重新建出来，留下孤儿目录。因此删除放在 `setTimeout(…, 1500)` 里，等结算落盘后再连目录一起删。

## 删除的边界

- 只删 DSH 本地数据：转录目录、投影缓存、工作区账户项、索引。
- **不动** OpenViking 服务端的数据：已提交的归档和抽取出的记忆保留。
- 未提交的 pending 消息会随本地删除永久丢失——所以命令先提交、再删除。
- 删除通过 `ctx.emit("api-session/removed", sessionId)` 通知 UI，会话从列表消失。

## 失败时的表现

| 情况 | 结果 |
| --- | --- |
| 未配置 OpenViking 地址 | 红色错误：`OpenViking 地址未配置…`，不删除 |
| 找不到 `dsh-session-<id>` | 红色错误：`OpenViking 上没有会话 …`，不删除 |
| commit 接口报错 | 红色错误：`上传失败：<服务端消息>`，不删除 |
| 抽取任务失败/超时 | 仍然删除，但文案里带上任务状态与失败原因 |
| 删除失败 | 会话保留，日志里有 `warn` |

## 实现位置

- 宿主半：`index.js`（`name = 'ov-command'`，`inject = ['commands']`）
- 装载：`cordis.patch.yml` 插入 entry `ov-command`
- 文案：`locale/en.json`、`locale/zh.json` 的 `meta.*`
# OpenViking 状态（DSH 插件）

在 DeepSeek Harness（DSH）的【设置】里增加一个 **OpenViking 状态** 页面：连接状态、服务健康、记忆与会话计数、后台**任务中心**（含失败任务的一键修复）、自动记忆开关，以及脱敏后的服务端配置。

English: [README_EN.md](./README_EN.md)

> ## ⚠️ 前置条件：必须先部署 OpenViking 服务
>
> **本插件不包含 OpenViking 服务本身**，它只负责把一个**已经运行并配置好**的 OpenViking
> 实例的状态呈现在 DSH 设置界面里。
>
> - 没有可访问的 OpenViking 实例 → 页面显示「未连接」，其余指标为空；
> - OpenViking 已运行但没配连接信息 → 同样显示「未连接」；
> - OpenViking 已运行且连接信息正确 → 页面显示实时数据（版本、记忆条数、会话数、队列、组件就绪情况）。
>
> 也就是说：**先部署好 OpenViking，再安装本插件**，才看得到有意义的内容。

## 部署 OpenViking（前置条件）

1. 部署 OpenViking 服务，确保当前机能访问它（例如 `http://<host>:<port>`）。
2. 配置连接信息（与 OpenViking 记忆插件 `@openviking/dsh-memory-plugin` 共用同一份配置）：

   | 优先级 | 来源 | 字段 |
   | --- | --- | --- |
   | 1 | 环境变量 | `OPENVIKING_URL`（或 `OPENVIKING_BASE_URL`）、`OPENVIKING_API_KEY`（或 `OPENVIKING_BEARER_TOKEN`） |
   | 2 | `~/.openviking/ovcli.conf` | `url`、`api_key` |
   | 3 | `~/.openviking/ov.conf` | `server.url`、`server.root_api_key` |

3. 服务端需要可访问 `/health` 与 `/ready`；带鉴权的 `/api/v1/*` 用于记忆、会话与队列统计。

## 安装

**方式一：插件市场（推荐）**

在 DSH 的【插件 → 发现】里搜索「OpenViking 状态」并安装；若用的是自定义市场索引，
把本仓库的索引地址加进【发现】即可（见 [PACKAGING.md](./PACKAGING.md)）。

**方式二：直接从仓库安装**

```sh
dsh plugin --profile desktop add "git+https://github.com/TerebiSAMA/dsh-openviking-settings.git"
```

**方式三：先 clone 再装**

```sh
git clone https://github.com/TerebiSAMA/dsh-openviking-settings.git
dsh plugin --profile desktop add "<clone 路径>"
```

装好后 **刷新一下 DSH 窗口**（或重启应用），【设置】侧栏会多出「OpenViking」入口。

## 页面上的数据来自哪里

| 面板项 | 来源 | 备注 |
| --- | --- | --- |
| 已连接 / 版本 | `GET /health` | 免鉴权；返回 `healthy` 与 `version` |
| 服务就绪 | `GET /ready` | agfs / vectordb / api_key_manager / embedding / ollama |
| 记忆条目 | `GET /api/v1/stats/memories` | 记忆库口径，与向量条数不同 |
| 会话 | `GET /api/v1/sessions` | 总数、近一小时有变更的数量、最近修改时间 |
| 队列 | `GET /api/v1/observer/queue` | Pending / In Progress / Processed |
| 任务中心 | `GET /api/v1/tasks?limit=100` | 任务总数、按状态与类型的分布、最近活动时间 |
| 一键修复 | `POST /api/openviking/tasks/repair` → `GET /api/v1/sessions/{id}` + `POST /api/v1/sessions/{id}/commit` | 只重放可重放的失败任务；见下文 |
| 本机待写回 | `~/.openviking/pending/*.json` | 写入失败时的补偿队列条数 |
| 自动记忆开关 | `OPENVIKING_AUTO_CAPTURE` → `ovcli.conf` 的 `plugin` 段 → 默认开 | 与记忆插件同一套配置键 |

服务端内存占用没有可用的公开端点，因此页面不展示该项。

## 任务中心与一键修复

「任务中心」标签展示 OpenViking 后台任务（`session_commit`、`content_write` 等）的概况：
任务总数、进行中、失败、待处理、最近活动时间，以及按状态与按类型的分布。状态与类型并排一行，
【一键修复】单独占满一行，用于处理失败任务。

「按状态」里的两个失败口径不同：

- **失败**：服务端记录的历史失败任务总数（累计值，修复不会删除这些记录）；
- **待处理**：其中仍需修复或手动处理的条数。已被后续提交覆盖（`last_commit_at` 晚于任务时间）
  或没有待提交内容（`pending_tokens = 0`）的失败不再计入。

因此该数字在一键修复前后都可能不变——那说明失败任务本来就已经被后续提交消化掉了。

**一键修复**只做安全、可重放的动作：

1. 该会话在失败任务之后已有成功提交（`last_commit_at` 晚于任务的 `updated_at`）→
   标记「已由后续提交覆盖」，不重跑；
2. 该会话当前没有待提交内容（`pending_tokens = 0`）→ 标记「没有待提交内容」，不重跑；
3. 其余 `session_commit` 任务 → 重新提交一次会话（`POST /api/v1/sessions/{id}/commit`），
   并回显新任务号；
4. 其他任务类型、或没有可重放会话标识的任务 → 标记「不支持自动修复」。

修复只由宿主进程发起，API Key 不会下发到渲染进程；修复完成后页面会自动刷新。

## 隐私

- OpenViking 的 API Key 只在 **宿主进程** 内使用，页面拿到的是脱敏后的字符串（首尾各 4 位）。
- 页面不读取会话正文，也不把任何记忆内容回传到渲染进程；只读取聚合计数与健康状态。
- 所有请求都由宿主进程发起，浏览器侧只访问本机的 DSH 路由。

## 目录结构

```
index.js            宿主半：连接配置解析、端点探测、POST /api/openviking/status 与
                    POST /api/openviking/tasks/repair 路由
client.js           浏览器半（构建产物，由 src/client.tsx 生成）
src/                浏览器半源码
locale/             中英文展示元数据
cordis.patch.yml    组合包补丁：插入宿主行
icon.svg            图标
tools/              构建与自检脚本（不参与安装）
```

## 开发

```sh
cd tools && npm install
node build-client.mjs      # 重新打包浏览器半 → client.js
node render-check.mjs      # jsdom 离线自检：插槽注册 + 页面渲染
```

## License

MIT

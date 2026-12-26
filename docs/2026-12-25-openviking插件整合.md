# 2026-12-25 OpenViking DSH 插件整合

## 文档填写规则
本文件是本次整合的唯一主工作文档；接手或推进阶段时即时更新。仓库内 `docs/2026-12-25-openviking插件整合.md` 为同步副本，以本文件为准。无凭据入库、不打印令牌。

## 项目目的
用户要求“把仓库里dsh插件openviking都合并起来，现在分成了好几个”，随后收紧为“本地的一套打包上去，把原本的删掉”，并补充“记得dsh里面也合并”。

## 项目所需结果
把本地自维护的 `dsh-openviking-settings` 与 `dsh-ov-command` 合并为单一插件包 `@openviking/dsh-plugin`（0.3.0），替换本机 DSH desktop profile 的两个旧安装，保留备份可回退；发布到新的私有 GitHub 仓库 `TerebiSAMA/dsh-openviking-plugin` 并保留两套旧提交历史；官方 `@openviking/dsh-memory-plugin` 与其他第三方插件不动；按用户要求处理两个旧仓库。

## 当前状态
发现并定位运行态缺陷：单包构建、本机 profile 迁移、新私有仓库全量历史推送与两个旧仓库删除均已完成；但 2026-12-26 用户反馈「对话框下面那个 ov 的按钮没了」，经排查确认统一 `client.js` 的 Cordis `inject` 误填了 npm 模块 ID，导致整个客户端 half 永不激活（设置页与 `/ov` 按钮同时消失）。正在修复并重建 bundle。

## 环境与前置条件
- 整合工作树：`<本地工作树>`（双父合并提交 `0739fd2`，保留设置仓库 `31dbcd8` 与命令仓库 `21ba64d` 两条完整历史）。
- 本机 DSH profile：`~/.dsh/profiles/desktop/`。
- GitHub 凭据：`<本地凭据文件>`（仅当次 API/git 使用，不写入仓库、文档或 `.git/config`）。
- 前置：Node.js 可用；`npm` 不在当前 PATH，打包使用系统 `tar -czf`；远端仅 `api.github.com` / `codeload.github.com` 可达。

## 已完成
- 盘点三个本地 Git 仓库与 DSH 安装形态；确认 `@openviking/dsh-memory-plugin` 是官方包，不在合并范围。
- 以双父提交 `0739fd2` 在统一仓库连接设置与命令两条历史，未改动两个来源仓库。
- 实现单包：根 `package.json`、`cordis.patch.yml`（唯一 `openviking-settings` 插件行）、`index.js`（设置宿主 + `/ov` 命令宿主合并）、`client.js`（单入口同时注册设置 UI 与 `/ov` 按钮）、`locale/`、`icon.svg`、`README.md`、`README_EN.md`、`LICENSE`。
- 新增可复现构建脚本 `settings/tools/build-unified-host.mjs` 与验收脚本 `settings/tools/unified-host-check.mjs`、`settings/tools/unified-client-check.mjs`，并改造 `settings/tools/integration-check.mjs` 为单包契约。
- 7 套离线检查全绿：`unit-check`、`tasks-check`、`progress-check`、`ov-store-check`、`integration-check`（5 项）、`unified-host-check`（两遍 apply、三路由、/ov 缺会话早退与清理）、`unified-client-check`（28/28 界面检查与按钮二次确认）。
- 生成 `dist/openviking-dsh-plugin-0.3.0.tgz`（55320 B，10 个文件，`package/` 前缀）。
- 备份 DSH profile 到 `<本地备份目录>`（`package.json`、`pnpm-lock.yaml`、`cordis.patch.yml`、`@local\dsh-ov-command` 副本、links.txt，以及移出的旧安装目录 `dsh-ov-command-installed`）。
- 修改 desktop profile：`dependencies` 与 `bundles` 移除 `@local/dsh-ov-command`、`@openviking/dsh-openviking-settings`，加入 `"@openviking/dsh-plugin": "link:<本地工作树>"`；同步 `pnpm-lock.yaml`；`node_modules` 中 `@openviking\dsh-plugin` junction 指向统一仓库，旧设置 junction 已删除、旧命令目录已移出备份。
- `plugin_manager list_bundles` 验证：总数 40→39，`@openviking/dsh-plugin` 0.3.0 为 `enabled=true, installed=true`，单插件行 `openviking-settings`；两个旧 bundle 消失，`@openviking/dsh-memory-plugin` 1.0.12 保持启用。
- 凭据扫描：工作树与全量提交历史均无 token 模式命中。
- 统一仓库提交 `2afcece`（20 文件，8314 insertions），共 11 个提交，父链 `31dbcd8`（设置 8 提交）与 `21ba64d`（命令 1 提交）经 `0739fd2` 双父合并完整保留；根 `package.json` 指向 `TerebiSAMA/dsh-openviking-plugin`。
- 通过 GitHub API 创建私有仓库 `TerebiSAMA/dsh-openviking-plugin`（private=true，main），并以 `<临时上传脚本>` 经 Git Data API 上传全量历史（token 仅当次读取，不打印、不入库）：11/11 提交 SHA 本地与远端一致、tree 一致、mismatches=0；远端 HEAD = 本地 HEAD = `2afcece054671d74c87a133ec77d943a2d4742e3`（blobs=116，trees=11）。
- 关键排障：空仓库首次 `POST /git/blobs` 返回 HTTP 409（Git Repository is empty），先以 Contents API 建一次性 `.bootstrap` 空提交初始化再更新 ref；PowerShell 5.1 `[regex]::Split($raw, '\r?\n\r?\n', 2)` 实际命中 `(input, pattern, RegexOptions)` 重载导致提交正文截断、commit SHA 不一致，改为定位 `\n\n` 取子串后全部 SHA 复现；脚本改用 `$PSScriptRoot` 推导中文路径以规避 PS5.1 ANSI 读取 UTF-8 脚本的路径乱码。
- 按用户“把原本的删掉”经 GitHub API 删除 `TerebiSAMA/dsh-openviking-settings` 与 `TerebiSAMA/dsh-ov-command`；`/user/repos?affiliation=owner` 复核共 12 个仓库，两旧仓已不存在，`TerebiSAMA/dsh-openviking-plugin` 为 private、未归档，HEAD 仍为 `2afcece054671d74c87a133ec77d943a2d4742e3`。

## 项目拐点
- **16:34 用户收紧范围**：“本地的一套打包上去，把原本的删掉”。停止新增统一入口抽象和实例隔离，不再把旧生产连通性当发布前置；直接打包现有工作插件，部署时备份并移走旧安装。
- 复核本机 DSH 客户端清单：同一包只接受声明一个 `./client` 入口，不能按插件子路径各装一份。早期“同包多入口、保留兼容、不删旧仓库”方案作废，改为单一客户端 bundle 同时注册设置 UI 与 `/ov` 按钮，宿主保留独立设置和命令成员。
- 重建根 `index.js`：旧文件来自过时的 instrumented `settings/src/host-entry.js`，运行报 `CAUSE_UNKNOWN is not defined`（`settings/index.js:135` 定义常量，旧包缺失）。改为由 `settings/tools/build-unified-host.mjs` 从当前 `settings/index.js` 与 `/ov` 命令段生成，修复该缺陷。
- 旧仓库最终处理按用户原话执行“删掉”：待新私有仓库推送、历史和包内容验证通过后删除 `TerebiSAMA/dsh-openviking-settings` 与 `TerebiSAMA/dsh-ov-command`；此前“归档保留远端”的写法作废（本地来源仓库与历史仍在，新仓库含双父历史）。

## 未闭环 / 待办
- 修正 `settings/tools/build-client.mjs` 第 62 行与 `settings/src/host-entry.js` 第 2/1787 行的 `inject`（Cordis 服务名，不是 npm 模块 ID），重建根 `client.js` 并跑离线检查。
- 重启本机 DSH 后验证新包运行态（设置页、`/ov` 按钮、任务中心与命令），若异常按 `<本地备份目录>` 回滚；将修复提交推送到 `TerebiSAMA/dsh-openviking-plugin`。
- 更新 OpenViking 笔记同步主文档状态。
- 可选清理临时上传脚本 `<临时上传脚本>`。

## 下一步
按上述根因修复构建脚本并重建 `client.js`，离线检查通过后重启 DSH 完成运行态验证；异常时按备份回滚。

## 变更记录
- 2026-12-25 16:34：按用户收紧范围建立主文档，记录盘点与拐点。
- 2026-12-25 17:30：同步单包构建、7 套检查、tarball、DSH profile 备份迁移与 `plugin_manager` 验证结果；明确旧远端仓库按“删掉”处理。
- 2026-12-25 17:41：同步全量历史 API 推送与 11/11 commit SHA 校验结果；记录空仓库 409 与 PowerShell 正则重载两处排障结论。
- 2026-12-25 17:42：同步两个旧仓库删除与仓库列表复核结果。
- 2026-12-26 17:20：记录用户反馈的 `/ov` 按钮消失缺陷与根因（Cordis `inject` 填了 npm 模块 ID 而非服务名），更新状态、待办与下一步。

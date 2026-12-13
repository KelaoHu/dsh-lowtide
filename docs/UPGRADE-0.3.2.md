# Upgrading to dsh-lowtide 0.3.2 / 升级到 dsh-lowtide 0.3.2

English first, 中文在后。

## English

### Who needs this release

Everyone on DSH **0.3.x** (including **0.3.0-rc.1**): earlier releases declared
`>=0.1.0-rc.7 <0.2.3-0`, so the loader skipped the whole bundle. Users on the
**0.2.2** line can upgrade too — one artifact now serves both.

### Install / upgrade

```powershell
dsh plugin --profile <your-profile> add "https://github.com/KelaoHu/dsh-lowtide/releases/download/v0.3.2/dsh-lowtide.tgz"
```

Restart after installing. On a profile that already has an older dsh-lowtide,
bump the version rather than reinstalling the same one — pnpm does not refresh a
package whose version did not change.

### What changed for you

- **Nothing in your data.** `lowtide.json` (tasks, reports, ledger, pricing
  overrides, batch windows) needs no migration, and the permission-preset table
  this bundle appends to `dsh-base`'s `permission` row is unchanged.
- **The host half probes instead of assuming.** On 0.3.x the plugin reads
  configured preset names from `catalog().options` (the `names` accessor was
  removed), passes the batch model through `agentOptions` (the second argument of
  `installModelSelection` was removed), mounts agent presets through the service
  even though the package that used to declare it no longer exists, tries both
  the structured and legacy `Agent.cancel` cause forms, and skips
  `Workspace.attachSession` when the host no longer offers it — a session then
  groups by its recorded working directory.
- **The browser half still fits every shell.** It keeps using the module words
  every shell generation seeds statically and now compiles against React 19
  types; it runs unchanged on the React 18 shells of the 0.2.2 line.

### Compatibility matrix

| DSH | Status |
|---|---|
| `0.2.2-rc.3` … `0.2.2` | supported, verified (isolated web profile) |
| `0.3.0-rc.1` … `0.3.x` | supported, verified (Desktop runtime) |
| `< 0.2.2-rc.3` | refused (stay on dsh-lowtide 0.3.1) |
| `>= 0.4.0-0` | refused by the declared upper bound |

The declared range `>=0.2.2-rc.3 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0` is carried by
both `engines.dsh` and the five host peer dependencies: the loader reads the
former, the plugin market's compatibility filter reads the latter.

## 中文

### 谁会需要这个版本

所有 **DSH 0.3.x**（含 **0.3.0-rc.1**）的用户：此前版本声明 `>=0.1.0-rc.7 <0.2.3-0`，
加载器会整包跳过。**0.2.2** 线用户同样可以升——现在一份产物同时服务两代。

### 安装 / 升级

```powershell
dsh plugin --profile <你的 profile> add "https://github.com/KelaoHu/dsh-lowtide/releases/download/v0.3.2/dsh-lowtide.tgz"
```

装完重启。若该 profile 里已有旧版 dsh-lowtide，请**升版本号**而不是重装同一个版本——版本号没变时
pnpm 不会刷新内容。

### 对你意味着什么

- **数据零迁移。** `lowtide.json`（任务、报告、账本、价目覆盖、运行窗口）不需要迁移；本 bundle
  追加到 `dsh-base` `permission` 行的权限档表也没有变化。
- **宿主半包改为结构探测。** 0.3.x 上：预设名改从 `catalog().options` 读取（`names` 访问器已删除）、
  批次模型改由 `agentOptions` 下达（`installModelSelection` 的第二参数已删除）、agent 预设通过服务挂载
  （声明该服务的包已不存在）、`Agent.cancel` 先试结构化 cause 再退回旧形态、
  `Workspace.attachSession` 不存在时跳过（会话按记录的 cwd 归组）。
- **浏览器半包仍兼容各代外壳。** 继续只用各代外壳都静态播种的模块词，并按 React 19 类型编译；
  在 0.2.2 线的 React 18 外壳上照常运行。

### 兼容矩阵

| DSH | 状态 |
|---|---|
| `0.2.2-rc.3` … `0.2.2` | 支持，已实测（隔离 web 分身） |
| `0.3.0-rc.1` … `0.3.x` | 支持，已实测（桌面端运行时） |
| `< 0.2.2-rc.3` | 拒绝（请留在 dsh-lowtide 0.3.1） |
| `>= 0.4.0-0` | 被声明上界拒绝 |

声明区间 `>=0.2.2-rc.3 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0` **同时**写进 `engines.dsh` 与五个宿主 peer：
加载器读前者，插件市场的兼容过滤读后者。

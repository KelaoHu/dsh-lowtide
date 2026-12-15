# Upgrading to dsh-lowtide 0.3.3 / 升级到 dsh-lowtide 0.3.3

English first, 中文在后。

## English

### Who needs this release

Everyone on DSH **0.3.x** (0.3.0-rc.1 and 0.3.0-rc.2 are the verified builds).
0.3.2 already fixed the ranges but was only published as a GitHub Release; npm
still pointed `latest` at 0.3.1, whose peers exclude 0.3.x. DSH's plugin manager
resolves updates through the registry, so it kept fetching 0.3.1 and the
installed copy kept reporting:

> dsh-lowtide@0.3.1 is not compatible with DSH 0.3.0-rc.2 (requires
> `@deepseek-ai/dsh-agent >=0.1.0-rc.7 <0.2.3-0`, …).

0.3.3 is the same fix published to npm, rebuilt against the 0.3.0-rc.2
packages. If you are on 0.3.1, upgrade to 0.3.3 — do not reinstall 0.3.1.

### Install / upgrade

From npm (available after the 0.3.3 publish and the registry mirror sync):

```powershell
dsh plugin --profile <your-profile> add dsh-lowtide
```

From the GitHub Release asset (works immediately):

```powershell
dsh plugin --profile <your-profile> add "https://github.com/KelaoHu/dsh-lowtide/releases/download/v0.3.3/dsh-lowtide.tgz"
```

In DSH Desktop, Settings → Plugins → dsh-lowtide → update (or uninstall and
install again) reaches the same 0.3.3 once npm has synced. Restart if the
plugin manager reports that a restart is needed.

### What changed for you

- **Nothing in your data.** `lowtide.json` needs no migration and the permission
  presets this bundle appends to `dsh-base` are unchanged.
- **No functional change since 0.3.2.** All plugin code is identical; only the
  development dependencies (`@deepseek-ai/dsh-*` 0.3.0-rc.2) and the lockfile
  moved, and the package was published to npm.
- The declared range stays
  `>=0.2.2-rc.3 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0`: 0.2.2-rc.3+ and 0.3.x
  (including 0.3.0-rc.2) are accepted.

## 中文

### 谁会需要这个版本

所有 **DSH 0.3.x** 用户（已实测 0.3.0-rc.1 与 0.3.0-rc.2）。0.3.2 已经改好了区间，
但只发了 GitHub Release；npm 上的 `latest` 仍是 0.3.1，它的 peer 排除 0.3.x。DSH 自带
插件管理器的更新/安装走 registry 解析，所以它一直取到 0.3.1，已装副本一直报：

> dsh-lowtide@0.3.1 与 DSH 0.3.0-rc.2 不兼容（要求
> `@deepseek-ai/dsh-agent >=0.1.0-rc.7 <0.2.3-0`、……）。

0.3.3 是同一个修复发到 npm，并按 0.3.0-rc.2 的包重新构建。如果你还在 0.3.1，请升到
0.3.3，不要重装 0.3.1。

### 安装 / 升级

从 npm 安装（0.3.3 发布且镜像同步后可用）：

```powershell
dsh plugin --profile <你的 profile> add dsh-lowtide
```

从 GitHub Release 资产安装（立即可用）：

```powershell
dsh plugin --profile <你的 profile> add "https://github.com/KelaoHu/dsh-lowtide/releases/download/v0.3.3/dsh-lowtide.tgz"
```

在 DSH Desktop 里走「设置 → 插件 → dsh-lowtide → 更新」（或卸载后重装），npm 同步后同样
会拿到 0.3.3。插件管理器提示需要重启时请重启。

### 对你意味着什么

- **数据零迁移。** `lowtide.json` 不需要迁移；本 bundle 追加到 `dsh-base` 的权限档表也没变。
- **相对 0.3.2 无功能变化。** 插件代码完全一致，只有开发依赖（`@deepseek-ai/dsh-*` 0.3.0-rc.2）
  与 lockfile 变了，并把包发到了 npm。
- 声明区间保持 `>=0.2.2-rc.3 <0.2.3-0 || >=0.3.0-rc.1 <0.4.0`：0.2.2-rc.3+ 与 0.3.x
  （含 0.3.0-rc.2）都接受。

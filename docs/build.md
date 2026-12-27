# DeepSeek Harness for Linux 构建指南

## 自行构建

在 Linux amd64 或 arm64 环境准备构建依赖和对应版本的 Node.js、pnpm，然后将下方 `tag` 换成要构建的上游版本标签。脚本按宿主架构原生构建。 [构建环境](../.github/workflows/build-linux.yml) · [上游版本](https://github.com/deepseek-ai/deepseek-harness/releases)

```sh
git clone https://github.com/LeiSteins/deepseek-harness-linux.git
cd deepseek-harness-linux

tag=dsh-v0.4.0-rc.1
git clone --depth 1 --branch "$tag" https://github.com/deepseek-ai/deepseek-harness.git upstream
./scripts/build-linux.sh upstream "$tag" dist
```

构建完成后，在 `dist/` 中选择安装包，参照 [下载与安装](../README.zh.md#下载与安装) 操作。

## 维护 Linux 补丁

在干净的上游检出目录上运行兼容性检查，只需 Bash、Git 和 jq，无需安装 Node.js 依赖。

```sh
./scripts/prepare-linux.sh --check upstream "$tag"
```

检查与构建共用同一套逻辑。脚本按编号依次选择补丁，每个编号只取第一个匹配的文件。

1. 精确标签目录，如 `patches/dsh-v0.2.3-alpha.2/`。
2. 同一上游版本的系列目录，如 `patches/series/0.3.0/`，适用于 `0.3.0` 及其所有预发布版本。
3. 通用目录 `patches/`。
0.4.0 系列的 `0003` 补丁在上游标题栏控件上恢复旧版 SVG 按钮样式，同时适用于主窗口和欢迎窗口。该系列跳过 `0006` 和旧版标题栏附加文件，构建时运行 `linux-caption.client.spec.ts`。

修改上游已有文件时使用补丁。新增源码和测试按上游相对路径放在 `overlay/`，并登记到 [prepare-linux.sh](../scripts/prepare-linux.sh) 的 `overlay` 列表。脚本在临时 Git 索引中合并补丁、新增文件和打包配置，遇到同名文件时停止。只有 `--apply` 会写入上游工作区，完整构建已包含此步骤。

[兼容性检查](../.github/workflows/check-patches.yml) 在 PR、推送至 main 或手动触发时验证历史版本。适配新版本后请更新矩阵。发布流程还会在启动双架构构建前检查本次选定的上游提交。

## 发布

在 GitHub Actions 手动运行 **Build and publish DeepSeek Harness for Linux**。需要指定发布修订号时，填写 `release_revision`。

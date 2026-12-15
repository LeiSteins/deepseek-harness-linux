<p align="center">
  <img src="docs/icon.png" width="112" height="112" alt="DeepSeek Harness">
</p>

<h1 align="center">DeepSeek Harness</h1>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  Linux 桌面版 · 社区维护 · 支持 AMD64 和 ARM64
</p>

<p align="center">
  <a href="https://github.com/LeiSteins/deepseek-harness-linux/releases"><strong>下载安装包</strong></a> ·
  <a href="https://www.deepseek.com/harness/">产品官网</a> ·
  <a href="https://github.com/deepseek-ai/deepseek-harness">上游项目</a> ·
  <a href="https://github.com/LeiSteins/deepseek-harness-linux/issues">反馈问题</a>
</p>

## Linux 版特色

- **托盘快速唤回**　窗口最小化或隐藏后，点击系统托盘图标就能回到工作区。也可以从托盘菜单退出应用。
- **统一的窗口体验**　欢迎页和主窗口使用一致的标题栏。最大化时按钮切换为还原，全屏时自动隐藏窗口控件。
- **开箱即用**　桌面应用自带运行环境，无需另外安装 Node.js，也无需更改系统已有的 Node.js 版本。
- **按安装方式检查更新**　在应用菜单中选择「检查更新…」，应用会根据电脑架构和当前安装格式推荐新版安装包。下载后手动安装即可。
- **免安装运行**　想先试用，或没有管理员权限时，可以直接运行 AppImage。

## 下载与安装

打开 [发布页](https://github.com/LeiSteins/deepseek-harness-linux/releases)，在 **Assets** 中选择与你的电脑匹配的文件。Intel 或 AMD 的 64 位电脑选 `amd64`，64 位 ARM 设备选 `arm64`。

在下载目录打开终端，将示例中的 `文件名.deb` 等替换为下载文件的完整名称。

| 系统或使用方式 | 格式 | 安装或运行 |
| --- | --- | --- |
| Debian、Ubuntu | DEB | `sudo apt install ./文件名.deb` |
| Fedora | RPM | `sudo dnf install ./文件名.rpm` |
| Arch Linux | Arch 包 | `sudo pacman -U ./文件名.pkg.tar.zst` |
| 便携运行 | AppImage | `chmod +x ./文件名.AppImage && ./文件名.AppImage` |

安装后，在应用菜单中搜索 **DeepSeek Harness** 即可启动。社区安装包未签名，可使用发布页中的 `SHA256SUMS` 校验下载文件。

**从旧版升级**　旧版应用可能无法识别以 `DeepSeek-Harness-for-Linux-` 开头的安装包。如果之前下载的文件以 `dsh-linux-` 开头，请从[发布页](https://github.com/LeiSteins/deepseek-harness-linux/releases)手动下载安装一次新版。启动命令仍为 `dsh-linux`。

<details>
<summary>更新时如何使用下载镜像？</summary>

完全退出应用，然后在终端运行以下命令。使用 AppImage 时，将 `dsh-linux` 换成 AppImage 文件路径。

```sh
DSH_LINUX_UPDATE_MIRROR=https://gh-proxy.org/ dsh-linux
```

</details>

## 致谢

感谢 [DeepSeek](https://github.com/deepseek-ai/deepseek-harness) 开源 DeepSeek Harness，感谢 [LINUX DO 社区](https://linux.do/) 的支持。

[构建指南](docs/build.md) · [MIT 许可证](LICENSE)

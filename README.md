<p align="center">
  <img src="docs/icon.png" width="112" height="112" alt="DeepSeek Harness">
</p>

<h1 align="center">DeepSeek Harness</h1>

<p align="center">
  <strong>English</strong> · <a href="README.zh.md">简体中文</a>
</p>

<p align="center">
  Community-maintained Linux desktop builds for AMD64 and ARM64
</p>

<p align="center">
  <a href="https://github.com/LeiSteins/deepseek-harness-linux/releases"><strong>Download for Linux</strong></a> ·
  <a href="https://www.deepseek.com/harness/">Official website</a> ·
  <a href="https://github.com/deepseek-ai/deepseek-harness">Upstream project</a> ·
  <a href="https://github.com/LeiSteins/deepseek-harness-linux/issues">Report an issue</a>
</p>

## Linux features

- **System tray.** Click the tray icon to bring back a hidden or minimized window. You can also quit the app from the tray menu.
- **Consistent window controls.** The welcome screen and main window share the same title bar. The maximize button switches to restore when the window is maximized, and the controls hide in full screen.
- **Built-in runtime.** The app includes its own copy of Node.js. No separate installation or changes to your system’s Node.js version are needed.
- **Update checks.** Choose **Check for Updates…** from the app menu to find the latest package for your CPU architecture and installation format. Download and install the update manually.
- **Portable AppImage.** Try DeepSeek Harness without installing it or using administrator privileges.

## Download and install

Open [Releases](https://github.com/LeiSteins/deepseek-harness-linux/releases) and look under **Assets**. Choose `amd64` for 64-bit Intel or AMD computers, or `arm64` for 64-bit ARM devices.

Open a terminal in your download directory. Replace the example filename in the command below with the full name of your download.

| Distribution or use | Format | Install or run |
| --- | --- | --- |
| Debian, Ubuntu | DEB | `sudo apt install ./filename.deb` |
| Fedora | RPM | `sudo dnf install ./filename.rpm` |
| Arch Linux | Arch package | `sudo pacman -U ./filename.pkg.tar.zst` |
| Portable | AppImage | `chmod +x ./filename.AppImage && ./filename.AppImage` |

After installation, search for **DeepSeek Harness** in your desktop’s application menu. The community packages are unsigned. You can verify your download against the `SHA256SUMS` file on the release page.

**Upgrading from a `dsh-linux-…` download?** Older versions may not detect packages named `DeepSeek-Harness-for-Linux-…`. Download the new package from [Releases](https://github.com/LeiSteins/deepseek-harness-linux/releases) and install it manually once. The launch command remains `dsh-linux`.

<details>
<summary>How do I use a download mirror for updates?</summary>

Quit the app completely, then run the following command in a terminal. If you use the AppImage, replace `dsh-linux` with the path to your AppImage.

```sh
DSH_LINUX_UPDATE_MIRROR=https://gh-proxy.org/ dsh-linux
```

</details>

## Acknowledgments

Thanks to [DeepSeek](https://github.com/deepseek-ai/deepseek-harness) for open-sourcing DeepSeek Harness and to the [LINUX DO community](https://linux.do/) for its support.

[Build guide (Chinese)](docs/build.md) · [MIT license](LICENSE)

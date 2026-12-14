# 安装包

`GuandanSingle-v1.0.apk` —— 掼蛋单机版 v1.0 最终优化版，已签名，Android 5.0+ 可直接安装。

- 大小：282 KB
- SHA-256：`256f3b516acef3aa88a7f5c885e57e4cc034596ee0f014eda1fec8ca637bbe15`
- 对应源码：本仓库 v1.0 发布时的 `index.html`、`app.css`、`app.js`、`game/`、`voice/`（与 APK 内 `assets/` 逐字一致）。之后对 `game/` 的修复尚未打进这个文件，重新运行 `android/build_apk.sh` 即可带上
- 权限：仅 `android.permission.VIBRATE`，**没有网络权限**
- 签名：打包脚本 `android/build_apk.sh` 生成的调试证书，仅用于个人安装与学习

也可以到 [Releases](https://github.com/n44897162-eng/guandan-single-player/releases/latest) 下载同一个文件。

安装：下载 APK → 允许「安装未知来源应用」→ 安装 → 打开（横屏运行）。卸载即清除全部存档，无任何数据上传。

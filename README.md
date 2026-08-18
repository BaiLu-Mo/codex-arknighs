# Codex 众生行记 Skin

<p align="center">
  <strong>把 Codex Desktop 变成一册冷白与钴蓝交织的泰拉行动记录。</strong><br>
  macOS 本地主题 · 原生控件可用 · 一键安装与恢复
</p>

<p align="center">
  <img alt="macOS" src="https://img.shields.io/badge/macOS-26.3-black?logo=apple">
  <img alt="Codex compatibility" src="https://img.shields.io/badge/Codex-26.814.41407-tested-155eef">
  <img alt="Architecture" src="https://img.shields.io/badge/Apple%20Silicon-tested-687fa3">
  <img alt="License" src="https://img.shields.io/badge/code-MIT-fcfdff">
</p>

<p align="center">
  <img src="docs/images/arknights/home-main-view.png" alt="众生行记 Codex 首页主视图" width="1100"><br>
  <sub>首页主视图：万象构虚标题、四模块行动入口、全窗背景与原生 Composer。</sub>
</p>

> 非 OpenAI、Codex、鹰角网络或《明日方舟》官方产品，也不代表任何权利方背书。软件代码采用 MIT 许可；作品名称、角色、标识、视觉风格与主题图片不随 MIT 代码许可授权，公开再分发或商用前请自行完成权利审查。

## 当前兼容性

本仓库于 **2026-08-18** 在当前官方 Codex Desktop 上完成实机验证：

| 项目 | 已验证环境 |
| --- | --- |
| Codex Desktop | **26.814.41407** |
| App build | **6720** |
| Bundle ID | `com.openai.codex` |
| macOS | **26.3** |
| 架构 | Apple Silicon (`arm64`) |
| 主题引擎 | Codex Dream Skin Studio `1.2.0` |

Codex 的 DOM 结构可能随更新变化。版本高于 `26.814.41407` 时可以尝试使用，但在兼容表更新前应视为尚未验证。Intel Mac 继承上游引擎支持，本预设当前未做实机验收。Windows 目录来自上游项目，但 **众生行记仅发布并验证于 macOS**。

## 实机界面

### 会话与新版兼容

<p align="center">
  <img src="docs/images/arknights/overview-privacy-replaced.png" alt="众生行记 Codex 任务页实机效果" width="1000"><br>
  <sub>真实“众生行记部署方案”任务页；左栏项目与任务名仅在截图渲染层临时替换为泰拉世界观文案，未修改真实任务数据。</sub>
</p>

### 行动档案侧栏

<p align="center">
  <img src="docs/images/arknights/sidebar-operation-plates.png" alt="众生行记行动档案侧栏" width="310"><br>
  <sub>断口圆环、双层六边形、点阵底板、斜切线与钴蓝状态条组成项目行动牌；截图文字均为隐私替换文案。</sub>
</p>

### 原生任务输入区

<p align="center">
  <img src="docs/images/arknights/task-composer.png" alt="众生行记任务输入区" width="720"><br>
  <sub>附件、项目选择、模型、语音和发送仍使用 Codex 原生控件。</sub>
</p>

## 设计内容

- 冷白纸张、钴蓝信号与思源宋体组成的行动记录视觉系统
- 首页独立标题图、四模块建议入口和全窗背景
- 项目根目录行动牌、任务列表、会话页与 Composer 统一主题
- 原生项目选择、消息、代码块、差异卡片、预览与附件菜单保持可交互
- 兼容新版第二层 `main[class*="_MainContentSurface_"]` 主内容结构
- 支持主题热同步、状态检查、菜单栏切换与一键恢复官方外观
- CDP 仅绑定 `127.0.0.1`，不修改官方 `.app`、`app.asar` 或代码签名

## 安装

### 1. 准备

- 安装并至少启动过一次官方 Codex Desktop
- 首次安装前关闭 Codex
- 不需要额外安装 Node.js；脚本会验证并使用 Codex 自带的签名 Node 运行时

### 2. 克隆并安装

```bash
git clone https://github.com/BaiLu-Mo/codex-arknights-all-lives-journey.git
cd codex-arknights-all-lives-journey/macos
./scripts/install-dream-skin-macos.sh --no-launch
```

### 3. 启用众生行记

```bash
~/.codex/codex-dream-skin-studio/scripts/switch-theme-macos.sh \
  --id preset-arknights-all-lives-journey
```

安装器也会在桌面生成启动、验证、自定义和恢复入口。若 Codex 已打开，按终端提示关闭并重新启动一次即可。

## 常用命令

```bash
# 启动或重新应用主题
~/.codex/codex-dream-skin-studio/scripts/start-dream-skin-macos.sh

# 查看状态与兼容性诊断
~/.codex/codex-dream-skin-studio/scripts/status-dream-skin-macos.sh
~/.codex/codex-dream-skin-studio/scripts/doctor-macos.sh

# 恢复官方外观
~/.codex/codex-dream-skin-studio/scripts/restore-dream-skin-macos.sh \
  --restore-base-theme --restart-codex
```

## 更新后失效怎么办

Codex 更新可能替换界面结构，但本项目从不写入官方安装包。更新后若主题没有自动恢复：

1. 关闭 Codex。
2. 在仓库中运行 `macos/tests/run-tests.sh`。
3. 重新执行安装脚本，再运行 `doctor-macos.sh`。
4. 仍有问题时先执行 Restore，提交 Issue 时附上 Codex 版本号和脱敏截图。

## 安全边界

- 调试端口仅监听本机回环地址，但 CDP 权限较高；启用主题时不要运行不可信的本机程序。
- 主题不会读取或改写 API Key、Base URL、模型供应商或 Codex 账号设置。
- 恢复脚本会停止注入器并撤销主题配置，不删除你的主题源文件。
- 发布截图前请替换或遮挡人物栏、项目名、任务标题、账号头像及其他可识别信息。

## 测试

```bash
cd macos
./tests/run-tests.sh
```

测试覆盖注入器启动、主题载荷、DOM 选择器、样式约束、主题切换与恢复相关逻辑。

## 来源与致谢

本项目基于 [Fei-Away/Codex-Dream-Skin](https://github.com/Fei-Away/Codex-Dream-Skin) 的 MIT 代码继续开发，并保留原项目许可证与声明。感谢原项目贡献者提供 macOS / Windows 主题引擎、安全边界与恢复机制。

## 许可与声明

- 软件代码：[`macos/LICENSE`](macos/LICENSE)（MIT）
- 完整声明：[`macos/NOTICE.md`](macos/NOTICE.md)
- 众生行记主题素材说明：[`PUBLIC-NOTICE.md`](macos/presets/preset-arknights-all-lives-journey/PUBLIC-NOTICE.md)
- Codex 与 OpenAI 相关名称和标识归其权利人所有
- 《明日方舟》及相关名称、角色、标识和作品元素归其权利人所有

请把这个仓库当作个人界面定制与技术研究项目，不要把它包装成官方客户端或官方主题。

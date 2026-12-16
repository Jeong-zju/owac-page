# OWAC

**OWAC: Optimizing RAW Representations for Robot Manipulation Across Lighting Conditions**

[Open the project page](https://jeong-zju.github.io/owac-page/) · [Watch robot demos](https://jeong-zju.github.io/owac-page/#demos) · [Compare camera views](https://jeong-zju.github.io/owac-page/#vision) · [Hardware design](https://jeong-zju.github.io/owac-page/#camera)

OWAC explores how robots can use raw 10-bit camera signals directly for manipulation across changing, dim, and flashing lighting.
This standalone bilingual (EN / 中文) static site requires no build step and keeps all asset paths relative (`./`) so it deploys directly under `/owac-page/`.

## Highlights

- **3x3 full-bleed live video-wall cover (`#cover`)**: 9 non-flashing clips (6 real-robot scenes + 3 pure `40x30` PCA encoder maps) behind a pure-typographic `OWAC` wordmark, adaptive header reveal, and pause/resume control.
- **Paper overview & 3x2 live grid (`#overview`)**: Full paper title paired with a 6-panel live overview showing 4 lighting conditions (including a click-to-play strobe safety gate and inline dark-clip brighten toggle) plus 2 live draggable `Camera | OWAC` split panels.
- **3-step pipeline & optical signal-path schematic (`#how`)**: Horizon-aligned 3-step visual sequence, an inline 10-bit `BGGR10` vs 8-bit RGB ISP signal-path comparison, and the 8-bit vs 10-bit low-light frame proof.
- **Hardware monograph & Cycles renders (`#camera`)**: Borderless exploded camera stack on white, optical telemetry matrix, and Blender Cycles studio renders (`cam-overhead.webp`, `cam-wrist.webp`, `setup-cad.webp`).
- **Representation workbench, 3x3 demo wall & roadmap (`#vision`, `#demos`, `#next`)**: Interactive 4:3 paired raw-vs-encoder split viewer with live ratio readout, full-width 3x3 live real-robot matrix with shared darkroom lightbox, 30-second film with 5 chapter jumps, and multi-sensor roadmap.
- **Full EN / 中文 parity**: In-place bilingual localization for headings, telemetry, alt text, ARIA labels, and live tiles across desktop and mobile without interrupting video playback.

## Preview locally

Run a local static HTTP server from the repository root so video range seeking and chapter jumps work accurately:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000/](http://localhost:8000/).
Keep all asset paths relative (`./`) so the site continues to work when served from `/owac-page/`.

## Repository files

| File or directory | Contents |
| --- | --- |
| `index.html` | Page structure, optical schematic, English text, and Chinese translations (`data-zh`, `data-alt-zh`, `data-aria-zh`) |
| `app.js` | Cover 3x3 mosaic playback, Hero 3x2 live/split tiles, 4:3 canvas encoder wipe, 3x3 demo matrix, lightbox, film chapters, strobe gates, and in-place bilingual switching |
| `style.css` | Darkroom and light-table layout system, responsive desktop/mobile rules, and CJK typography |
| `images/` | Hardware studio renders including Blender Cycles plates (`cam-overhead.webp`, `cam-wrist.webp`, `setup-cad.webp`), `stack-cad.webp`, `handheld.webp`, and `dim-raw.webp` |
| `media/` | Matching H.264 MP4 clips and WebP posters for all real-robot tasks, paired vision clips, and the 30-second reel |
| `fonts/` | Local `Geist` and `IBM Plex Mono` web fonts and their licenses |

## Contribute

1. Fork the repository and work on a feature branch, keeping changes anonymous-review safe (no author names, unpublished metric tables, or external CDN dependencies).
2. Check English and Chinese on desktop and mobile, including the cover mosaic, Hero split tiles, `#vision` slider, `#demos` lightbox, and flashing-light safety gates.
3. Open a pull request against `main`. GitHub Pages publishes the repository root after merge.

---

## 中文说明

- **3x3 全屏动态视频墙开场（`#cover`）**：6 段非频闪真机视频与 3 段纯 `40x30` PCA 特征视频拼接，配合纯排版 `OWAC` 字标、自适应顶栏与背景暂停开关。
- **论文总览与 3x2 实拍网格（`#overview`）**：完整中英文论文标题下方以六宫格同时展示 4 种光照条件（含强闪光点击播放确认与暗光提亮开关）以及 2 个可实时拖动的“相机 | 编码器”分屏视窗。
- **三步链路与光学信号路径图（`#how`）**：三步全幅不裁切视图、10 位 `BGGR10` 直连路径与传统 8 位 RGB ISP 链路对比图，以及暗光同一帧 8 位 / 10 位实拍对比。
- **自研相机硬件图谱与 Cycles 渲染图（`#camera`）**：纯白底无边框相机内部爆炸图、光学参数矩阵，以及 Blender Cycles 渲染图（`cam-overhead.webp`、`cam-wrist.webp`、`setup-cad.webp`）。
- **特征对比工作台、3x3 真机视频墙与路线图（`#vision`、`#demos`、`#next`）**：4:3 实时分屏滑块与比例读数、全宽 3x3 真机视频矩阵及暗房放大灯箱、支持 5 章节跳转的 30 秒短片和多传感器路线图。
- **完整中英文双语体验**：桌面端与移动端实时就地切换中英文文案、`alt` 与无障碍标签，不中断正在播放的视频。

### 本地预览与协作

```bash
python3 -m http.server 8000
```

在浏览器打开 [http://localhost:8000/](http://localhost:8000/) 即可预览（无需构建；修改文案时请同步更新中英文，保持 `./` 相对路径以兼容 `/owac-page/` 部署）。
提交前请检查桌面和手机端布局、视频播放、对比滑块及强闪确认提示，在分支修改后向 `main` 提交 PR，合并后 GitHub Pages 自动更新网站。

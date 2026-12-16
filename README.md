# OWAC

[Open the project page](https://jeong-zju.github.io/owac-page/) · [Watch robot demos](https://jeong-zju.github.io/owac-page/#demos) · [Compare camera views](https://jeong-zju.github.io/owac-page/#vision)

OWAC explores how robots can use raw camera signals for manipulation. This bilingual site presents our camera designs, interactive visual comparisons and real robot videos.

## Edit the page

Open `index.html` in a browser to preview the site. It needs no build step. Keep asset paths relative so the page works under `/owac-page/`.

| File or directory | Contents |
| --- | --- |
| `index.html` | Page structure, English text and Chinese translations in `data-zh` attributes |
| `app.js` | Interactive controls, video selection and dynamically generated bilingual text |
| `style.css` | Layout, colors and mobile styles |
| `images/` | Camera renders, diagrams and the site icon |
| `media/` | MP4 clips and WebP posters with matching filenames |
| `fonts/` | Local fonts and their licenses |

## Contribute

1. Fork the repository and work on a branch.
2. Check English and Chinese on desktop and mobile. Try the comparison slider, video controls and flashing-light confirmation.
3. Open a pull request against `main`. GitHub Pages publishes the repository root after merge.

## 中文协作说明

直接打开根目录的 `index.html` 即可预览。修改文案时请同步更新中英文，媒体文件使用相对路径。提交前检查桌面和手机布局、视频播放、对比滑块及强闪确认提示。

请 Fork 本仓库，在自己的分支修改并向 `main` 提交 PR。合并后 GitHub Pages 自动更新网站。

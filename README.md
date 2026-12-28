# 算法手记 · Codeforces 年度报告

和戴着列车长帽的小猫头鹰，沿着海岸线翻完一年的提交记录。任何人都能输入公开 Handle 生成报告，无需账号授权、API 密钥或单独部署后端。

## 本地运行

使用 Node.js 22 或更新版本，无需安装依赖。

```powershell
cd D:\codeforces\codeforces-summary
npm start
```

打开 [首页](http://127.0.0.1:4175/) 或 [示例报告](http://127.0.0.1:4175/?demo=1)。请通过 HTTP 访问，直接双击 HTML 会受浏览器模块加载限制。使用 `npm test` 运行自动化测试。

## 部署到 GitHub Pages

1. 在 GitHub 创建一个空仓库，例如 `codeforces-summary`。无需初始化 README。
2. 打开仓库的 **Settings → Pages**，将 **Build and deployment → Source** 设为 **GitHub Actions**。如果空仓库还没有这个选项，可在首次推送后设置。
3. 在本地添加远端并推送。用实际用户名替换 YOUR_NAME。

```powershell
git remote add origin https://github.com/YOUR_NAME/codeforces-summary.git
git push -u origin main
```

4. 查看 **Actions → Publish Pages**。如果开启 Pages 前首次运行失败，在启用后重新运行。部署成功后访问 `https://YOUR_NAME.github.io/codeforces-summary/`。使用自己的 `YOUR_NAME.github.io` 仓库会发布到根路径，请先确认已有内容。

工作流只发布 `index.html`、`src` 和 `assets`，支持项目子路径。分享链接示例为 `?handle=tourist&year=2026`。分享时使用已部署站点的网址，本机预览链接仅在本机有效。

## 翻阅方式

- 在首页选择年份并输入 Handle。音乐默认关闭，右上角可开启或暂停。
- 左右滑动、点击箭头或用键盘方向键翻页。点页码打开目录，点左上角回到首页。
- 在对应章节展开刷题日历、语言分布、题目、算法标签、比赛记录和小时分布。末页可下载 PNG 海报或复制报告链接。
- 示例账号 OwlExpress 完全虚构，不会访问 Codeforces。真实查询失败时会提示重试，不会混入示例数据。

## 数据说明

- 浏览器通过 [Codeforces API](https://codeforces.com/apiHelp/methods) 获取公开数据。`user.info` 确认用户，`user.rating` 获取评分历史，`user.status` 每页最多 1000 条，从最近记录向前查到目标年份之前。请求间隔至少约 2.15 秒，早年的记录可能需要等待。若遇到限流、网络不可达或浏览器跨域策略变化，真实查询会受影响。
- 统一使用北京时间 UTC+8，按提交时间和评分更新时间筛选自然年。当年仅统计查询时已公开的记录。计分赛不包含未更新评分的比赛，年初分数取第一场评分更新的 oldRating。
- 通过题数按照年内 AC 的不同题目计算。重复 AC 计入提交通过率，同题只计一次通过。按题库、比赛与题号区分，标签允许重叠，难度取接口当前返回值。只有当年记录参与第一次 AC 和尝试次数统计。
- 查询结果仅缓存在浏览器本地，当年缓存 15 分钟，往年缓存 24 小时。可在关于窗口刷新或清除。公开链接包含 Handle 与年份，不是不可变的数据快照。本站不会请求密码或代码内容。

## 实现与素材

原生 HTML、CSS 和 ES 模块。`src/api.js` 负责请求与缓存，`src/data.js` 汇总数据，`src/story.js` 组织叙事，`src/app.js` 管理阅读交互，`src/poster.js` 绘制海报。

翻页日记的呈现方式受到 [海斗手记](https://github.com/ZZZZAN/haidou-diary) 启发，独立实现，未引入该仓库的源码、游戏素材或音乐。猫头鹰插画与器乐配乐为本项目生成。标题字体为 ZCOOL KuaiLe，授权文件见 [OFL](assets/OFL.txt)。本项目与 Codeforces 官方无隶属关系。

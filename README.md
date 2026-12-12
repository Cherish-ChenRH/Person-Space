# Seriously What?

奶牛猫主题技术博客。公开端沿用 seriouslywhat.cn 的 Cloudflare Pages，写作台与文章服务使用 Sites 和 D1。两者共用 web 目录的界面。

## 写作

从页脚进入站主写作台。使用创建站点时的 ChatGPT 账号登录。Markdown 支持标题、列表、代码块、图片链接和表格。按 Ctrl+S 保存草稿。只有点击发布并确认，读者才能看到新版本。撤回会保留草稿。

## 分类、相册和音乐

公开端 /categories 按分类筛选，/tags 独立列出标签。写作台右上角“站点管理”里的“分类与歌单”管理常驻分类和播放顺序。已发布文章的分类自动补充进列表，草稿不会出现在访客端。删掉常驻分类不会修改文章。

左下角音乐盒只在点播放后加载音频。三首内置器乐由程序合成，MP3 文件在 web/assets 下，由 seriouslywhat.cn 提供。添加其他音乐时填写已获使用许可的公开 HTTPS 音频直链，分享页或带鉴权的临时链接无法保证播放。歌单保存后公开显示，请勿填入私密链接。清空全部曲目可隐藏播放器。“补回内置曲目”可以恢复预设。

访客可在 /album 选一张插画作为壁纸，也可以在外观设置里开启樱花。壁纸、播放音量和循环模式只保存在当前设备。站内导航保持播放，刷新后需要重新点播放。

GET /api/feed 一次返回公开文章和分类、歌单配置。GET /api/desk/settings 和 POST /api/desk/settings 要求站主身份，更新时校验来源、请求头和 revision。设置表使用独立迁移 drizzle/0001_preferences.sql。

## 友链、时间轴与互动

站点管理还提供友链、时间轴和近七天访问统计。只添加你愿意公开的网站和生活记录，点“保存设置”后更新。公开的 /friends 和 /timeline 会读取这些数据，时间轴也会按发布时间穿插文章。文章撤回后自动从时间轴移除。正文里的一至四级 Markdown 标题会生成可跳转的目录。

右下角的白发看板娘是独立的 SVG 分层动画，支持眨眼、跟随、招手和收起。它没有使用 Live2D Cubism SDK 或模型。外观菜单中可以分别关闭看板娘、猫爪、樱花、动态壁纸和场景轮换。手动选择壁纸将暂停轮换。

POST /api/visit 只接受用于计数的日期或 new，按北京时间保存每日浏览量和估算访客数。浏览器在本地记录最近访问日期，服务端统计表只含汇总。跨设备、清除浏览数据、网络拦截和自动请求都会影响估算。GET /api/desk/statistics 只供站主查看。数据库按顺序应用 drizzle 目录下全部迁移。

## 本地检查

Node.js 22.13+ 或 24。运行 npm ci、npm test、npm run build、npm run preview。预览仅监听 127.0.0.1，默认只读。测试写作流程时在本机将 LOCAL_WRITER 设为 1，再运行预览。数据独立存放在 .state 目录。不要将本地预览服务器对外开放。

## 服务

公开站点使用 backend.txt 内的 HTTPS 地址，转发公开内容读取和单独的浏览计数，/write 跳转至写作台。站点服务运行于受信任的 Sites 身份网关之后，网关注入已登录用户身份。生产环境必须在 Sites 里设置 OWNER_EMAIL 秘密变量和 DB 绑定。不能把信任身份请求头的服务直接暴露到公网。不要提交凭据。SQL 迁移位于 drizzle 目录中。

GET /api/posts 返回公开文章列表，GET /api/posts/{id} 返回单篇公开文章。GET /api/desk 和 POST /api/desk 仅限站主，采用同源请求，写操作需 application/json 和 X-Writing 请求头值 1。op 支持 save、publish 和 withdraw。修改已有文章必须带 id 和 revision。

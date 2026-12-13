# Seriously What?

奶牛猫主题技术博客。首页、写作台和文章接口都由 seriouslywhat.cn 的 Cloudflare Pages 提供，数据保存在同一账户下的 D1。

## 写作

打开 https://seriouslywhat.cn/write 或从页脚进入写作台，粘贴站主密钥。没有注册入口。登录有效期为 14 天，使用公用设备时请点击右上角「退出」。Markdown 支持标题、列表、代码块、图片链接和表格。按 Ctrl+S 保存草稿。只有点击发布并确认，读者才能看到新版本。撤回会保留草稿。

## 第一篇 Go 笔记

进入写作台，点击「Golang 入门」可以载入一篇可编辑的练习。模板本身不会创建文章。保存草稿后只有站主能看见草稿，确认发布后文章才出现在博客上。初始分类有 Golang 和 LeetCode，新文章默认使用第一项。分类也可以手动填写。在 Go、Golang 或 LeetCode 分类下，代码块按钮会插入 Go 代码块。

## 分类和外观

公开端 /categories 按分类筛选。写作台右上角“站点管理”里的“文章分类”可以管理常驻分类。已发布文章的分类自动补充进列表，草稿不会出现在访客端。删掉常驻分类不会修改文章。

访客可在外观设置中选择设备壁纸。首页和头像采用樱岛麻衣与奶牛猫的静态插画。前台和后台已移除音乐功能，旧设置中的歌单单独保留在数据库里，接口仅返回空数组以兼容旧客户端。

GET /api/feed 返回公开文章、分类和友链。GET /api/desk/settings 和 POST /api/desk/settings 要求站主身份，更新时校验来源、请求头和 revision。设置表使用独立迁移 drizzle/0001_preferences.sql。

## 友链、时间轴与互动

站点管理提供友链、时间轴说明和近七天访问统计。时间轴 /timeline 只显示已发布文章，以首次发布时间从新到旧排列，使用北京时间。更新发布时原时间不变。撤回后，文章从时间轴隐藏，重新发布会回到原来的位置。旧归档链接会跳到时间轴，旧标签和相册链接分别转到分类和首页。

正文里的一至四级 Markdown 标题会生成可跳转的目录。

右下角的奶牛猫是独立的 SVG 分层动画，支持眨眼、跟随、招手和收起。它没有使用 Live2D Cubism SDK 或模型。外观菜单中可以分别关闭互动奶牛猫、猫爪、樱花、动态壁纸和场景轮换。手动选择壁纸将暂停轮换。

POST /api/visit 只接受用于计数的日期或 new，按北京时间保存每日浏览量和估算访客数。浏览器在本地记录最近访问日期，服务端统计表只含汇总。跨设备、清除浏览数据、网络拦截和自动请求都会影响估算。GET /api/desk/statistics 只供站主查看。数据库按顺序应用 drizzle 目录下全部迁移。

## 本地检查

Node.js 22.13+ 或 24。运行 npm ci、npm test、npm run build、npm run preview。预览仅监听 127.0.0.1，本地专用密钥保存在 .state/preview-key.txt，与正式站独立。数据独立存放在 .state 目录。不要将本地预览服务器对外开放。

## 服务

Cloudflare Pages 项目 person-space 的生产环境需绑定 D1 数据库 seriouslywhat-blog，变量名 BLOG_DB。不要给预览环境绑定正式库。构建命令为 npm run build，输出目录为 public。生产 Worker 只在 https://seriouslywhat.cn 处理站主请求。首次访问时会执行 drizzle 目录中的幂等建表语句。

站主密钥在站主自己的电脑上生成，只有随机密钥的 SHA-256 校验值进入 server/owner-key.mjs。密钥相当于密码，请存入密码管理器。密钥丢失或泄露时，在站主电脑运行 node scripts/create-owner-key.mjs，确认新的密钥文件保管妥当，再提交并部署更新的 server/owner-key.mjs。新版生效后，旧密钥和原来的会话都将失效。请勿回滚到含泄露密钥校验值的部署。

POST /api/auth/login 校验站主密钥，GET /api/auth/session 查看当前状态，POST /api/auth/logout 注销当前会话。站主会话使用限本站的安全 Cookie，数据库只保存会话摘要、密钥版本和过期时间。不要在 URL、日志或仓库中放入密钥或 Cookie。

GET /api/posts 返回公开文章列表，GET /api/posts/{id} 返回单篇公开文章。GET /api/desk 和 POST /api/desk 仅限站主，采用同源请求，写操作需 application/json 和 X-Writing 请求头值 1。op 支持 save、publish 和 withdraw。修改已有文章必须带 id 和 revision。

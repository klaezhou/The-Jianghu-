# 见招拆招试玩场实施计划

目标是单独验证铁面判官的三手交锋。只把新场挂到 /arena，旧版七轮逻辑不动。复用原生 Node HTTP 和轮询，规则演算与视图分离，浏览器只提交服务器提供的合法动作编号。

- [x] 规则与测试。在 jianghu-demo/arena.test.mjs 先列明两派两种起手、撞救、连招附效、资源、双退和多人分配断言。运行 node arena.test.mjs 确认缺模块。用 arena.mjs 实现选择生成、同时揭晓与按座位过滤的视图，复测。
- [x] 联机与陪练。在 arena-http.test.mjs 验证同房私密性、旧步骤、满员、重开、不同人数的完整流程。在 arena-room.mjs 管理令牌、房间、预锁陪练，server.mjs 仅新增独立路由和静态白名单。
- [x] 交互。arena.html、arena-ui.mjs、arena.css、arena-art.mjs 实现选派、起手、应变时手动追加及撤回、背面救场、追击和战果。复盘公开各手，不显示未出的牌。
- [x] 验收。Node 24 运行全部 *.test.mjs 和 smoke.mjs，浏览器实测手机与桌面出招及多席同步。更新试玩约定和建议稿，在独立端口启动并检查本机和局域网，提交本地分支。

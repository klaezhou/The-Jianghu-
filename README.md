# 武林 · 六派争盟

**当前短局 · 六派夺镖**　[选派试招](http://127.0.0.1:3555/escort) · [查看六派 18 条连招](jianghu-demo/README.md#六派夺镖)。每人一派，三趟一次后招。

**短局试玩 · 夺镖**　[打开武功局](http://127.0.0.1:3554/escort) · [玩法与启动](jianghu-demo/README.md#夺镖--三趟短局)。每趟一张暗牌，三趟争银。可切换纯夺镖。

**七轮十四战**　[打开融合版](http://127.0.0.1:3553/campaign) · [玩法与启动](jianghu-demo/README.md#七轮十四战) · [设计取舍](docs/proposals/2027-01-02-codex-seven-exchange.md)。单人默认快速入门，选派就能打。

**三战历练**　打开 [试招场](http://127.0.0.1:3551/arena) 选派即战，也可同桌联机。下列七轮模式独立运行。

**七轮单人试局**　首页直接点「单人开局」，名字可留空。你先选门派，可选 1～3 名陪练，陪练按公开信息和各自的手牌自动行动。单人局战果收在下一地或黑市上方，可展开回看。原标签页刷新可恢复，终局可重新拜师。陪练用于流程测试，不能代表真人策略。多人房仍需 2～4 名真人。

2～4 名玩家在局域网里共同迎敌，秘密决定出牌和去留。七轮后，凭人脉、战利品、姻缘与声望争夺武林盟主。

## 从这里开始

- [见招拆招 · 独立试招场](jianghu-demo/README.md#见招拆招独立试招场)支持六派、三名敌人和两次修习。[玩家规则与牌谱](docs/six-schools/three-encounters.md) · [设计想法](docs/proposals/2027-01-02-codex-three-encounters.md) · [本机开局](http://127.0.0.1:3551/arena)。

- [本局常备牌、十二流心诀与成长难度](docs/proposals/2027-01-02-codex-lasting-deck.md)记录组牌、调息、修炼、本命牌和七轮陪练对照。

- [个人属性栏](docs/proposals/2027-01-02-codex-player-sheet.md)把属性、门派资源和出力合计放回牌桌。

- [六派十二流与牌面重制](docs/proposals/2027-01-02-codex-lineage-decks.md)新增二十四张流派牌和出力计算明细。

- [六派奇招](docs/proposals/2027-01-02-codex-signature-cards.md)和[战斗模拟](docs/proposals/2027-01-02-codex-playtest.md)记录最新试玩内容。

- [联招、精进与随身宝藏](docs/proposals/2027-01-01-codex-martial-builds.md)已加入独立试玩版。

- [临场指引与战术牌](docs/proposals/2027-01-01-codex-field-guide.md)解释出招和去留时机。

- [江湖牌桌](docs/proposals/2027-01-01-codex-card-table.md)支持双人对阵与三四人争盟。

- [六派十八路](docs/proposals/2027-01-01-codex-sect-paths.md)新增流派修习和首页单人试招台。

- [试玩规则、启动与测试](jianghu-demo/README.md)记录当前可玩版本。
- [六派新徒](docs/proposals/2027-01-01-codex-disciples.md)记录本次试玩改动。
- [旧版设计纪要](docs/proposals/2027-01-01-codex-jianghu-contest.md)记录玩法构想和最初的开放问题。
- [旧版交接评审](docs/proposals/2027-01-01-codex-contest-review.md)记录实际裁定、已知差异与待验证的问题。
- [协作指南](CONTRIBUTING.md)说明分支、工作目录与评审流程。

## 本机运行

在当前工作树根目录执行以下命令，无需安装第三方依赖。启动前先确认 3549 端口未被占用，重启会清空内存中的房间。

```sh
PORT=3549 /Users/klae/.local/wulin-node/bin/node jianghu-demo/server.mjs
```

打开 http://127.0.0.1:3549/ 创建房间。自动测试可独立运行，使用临时端口。

```sh
/Users/klae/.local/wulin-node/bin/node jianghu-demo/smoke.mjs
```

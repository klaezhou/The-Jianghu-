# 两人协作指南

[世界与规则](docs/jianghu-v4/世界与规则.md) 是当前游戏雏形的共同基线。每人可以独立提案，另一人可以直接在对应的 Pull Request（PR）里讨论。建议稿和正式规则分开保存，方便比较不同想法。

## 文件放在哪里

| 内容 | 位置 |
|---|---|
| 每次独立的玩法或实现建议 | `docs/proposals/YYYY-MM-DD-作者-主题.md` |
| 建议稿模板 | [docs/proposals/TEMPLATE.md](docs/proposals/TEMPLATE.md) |
| 评审通过的规则 | [docs/jianghu-v4/世界与规则.md](docs/jianghu-v4/世界与规则.md) |
| 新版试玩代码与启动说明 | `jianghu-demo/` |
| 给开发代理的约定 | [AGENTS.md](AGENTS.md) |

同一个议题反复讨论时，继续修改原文件。另一个议题另建文件。文件名用日期、GitHub 用户名和简短主题区分作者与内容。两人同时提出不同方案时，各写自己的文件。即使最后放弃，也可在提案里留下理由。

## 第一次下载

已有本地仓库就直接进入它的根目录。首次下载时运行以下命令。

```bash
git clone https://github.com/klaezhou/The-Jianghu-.git
cd The-Jianghu-
```

## 每项工作单独开一个 worktree

一个 worktree 是同一个 Git 仓库的另一份工作目录。分支和提交历史共享，未提交的文件各自独立。两人各自在自己的电脑上创建，GitHub 同步的是分支和提交。

例如开发者 alice 想讨论「护送能否保护两名侠客」。在主仓库根目录运行以下命令。实际使用时把 alice、日期和主题换成自己的。先确认分支名和目录没有被占用。

```bash
git status -sb
git worktree list
git fetch origin
git worktree add -b proposal/alice/escort ../jianghu-alice-escort origin/main
cd ../jianghu-alice-escort
cp -n docs/proposals/TEMPLATE.md docs/proposals/2027-01-01-alice-escort.md
```

在新目录编辑建议。若同时做地图原型，可从同一主仓库再建一个 `feat/alice/map` 分支，对应 `../jianghu-alice-map`。每个分支只在一个 worktree 中签出。请把具体的工作目录告诉使用的开发代理。

## 提交与评审

在建议稿所在的 worktree 中执行。

```bash
git status -sb
git add -- docs/proposals/2027-01-01-alice-escort.md
git diff --cached --check
git commit -m "提议调整护送范围"
git push -u origin proposal/alice/escort
```

在 GitHub 从该分支向 `main` 创建 PR。贴上建议稿链接，说明现状、改动、试玩方法和需要对方判断的地方。若没有仓库写权限，可先 fork，再从自己的 fork 发 PR。

讨论后更新建议稿的状态与理由。若只想讨论，到这里即可。若确定采用，按结论修改正式规则和相关代码，链接原建议并附验证结果。另一位开发者评审后再合并。若规则冲突，先协商采用哪个版本。

## 合并后收尾

回到主仓库。确认自己的工作已合并、该目录没有未提交的改动，再移除对应 worktree。若 Git 提示有未保存内容，先保留目录并检查。

```bash
git -C ../jianghu-alice-escort status -sb
git switch main
git pull --ff-only origin main
git worktree remove ../jianghu-alice-escort
git worktree list
```

# 两人协作指南

当前项目为《武林 · 六派争盟》。以[试玩约定](jianghu-demo/README.md)与实际代码为基线。每人可以独立提案，另一人可以直接在对应的 Pull Request（PR）里讨论。建议稿和正式规则分开保存，方便比较不同想法。

## 文件放在哪里

| 内容 | 位置 |
|---|---|
| 每次独立的玩法或实现建议 | `docs/proposals/YYYY-MM-DD-作者-主题.md` |
| 建议稿模板 | [docs/proposals/TEMPLATE.md](docs/proposals/TEMPLATE.md) |
| 当前试玩规则 | [jianghu-demo/README.md](jianghu-demo/README.md) |
| 新版试玩代码与启动说明 | `jianghu-demo/` |
| 给开发代理的约定 | [AGENTS.md](AGENTS.md) |

同一个议题反复讨论时，继续修改原文件。另一个议题另建文件。文件名用日期、GitHub 用户名和简短主题区分作者与内容。两人同时提出不同方案时，各写自己的文件。即使最后放弃，也可在提案里留下理由。

## 每项工作单独开一个 worktree

在 wulin 根目录操作。先确认当前提交包含最新《六派争盟》代码，检查工作树和分支，避免从仍保留旧版的 main 误开分支。以下示例假定当前 HEAD 已经是所需基线。工作树统一放在 wulin/worktrees/ 下。

```sh
git status -sb
git worktree list
git log -1 --oneline
git worktree add -b proposal/alice/retreat worktrees/alice-retreat HEAD
cd worktrees/alice-retreat
cp -n docs/proposals/TEMPLATE.md docs/proposals/2027-01-01-alice-retreat.md
```

每个分支只在一个 worktree 中签出。将实际工作目录告诉开发代理。

## 提交与评审

在建议稿所在的 worktree 中执行。

```bash
git status -sb
git add -- docs/proposals/2027-01-01-alice-retreat.md
git diff --cached --check
git commit -m "提议调整撤退提示"
git push -u origin proposal/alice/retreat
```

在 GitHub 从该分支向已确认的目标分支创建 PR。贴上建议稿链接，说明现状、改动、试玩方法和需要对方判断的地方。若没有仓库写权限，可先 fork，再从自己的 fork 发 PR。

讨论后更新建议稿的状态与理由。若只想讨论，到这里即可。若确定采用，按结论修改试玩约定和相关代码，链接原建议并附验证结果。另一位开发者评审后再合并。若规则冲突，先协商采用哪个版本。

## 合并后收尾

回到 wulin 根目录。确认改动已合入目标分支，并检查未跟踪和忽略的文件。保留其他人的工作，不强制移除。

```sh
git -C worktrees/alice-retreat status -sb --ignored
git worktree remove worktrees/alice-retreat
git worktree list
```

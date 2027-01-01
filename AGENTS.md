# 《武林》协作约定

人和开发代理都按 [协作指南](CONTRIBUTING.md) 工作。当前版本为《武林 · 六派争盟》，以[试玩约定](jianghu-demo/README.md)和实际代码为基线。旧版规则不自动沿用。

- 每项独立改动使用自己的分支和独立的 worktree，统一放在 wulin 根目录的 `worktrees/` 下。开始前检查 `git status -sb` 和 `git worktree list`，保留其他人的工作。
- 每次修改建议单独放在 `docs/proposals/YYYY-MM-DD-作者-主题.md`，用 [建议模板](docs/proposals/TEMPLATE.md) 起草。只讨论时提交建议稿即可。
- 提案获认可后，按评审结论更新试玩约定和相关实现。新试玩代码放在 `jianghu-demo/`。在 PR 中链接建议稿，写明验证结果和未解决的问题。
- 不直接推送到 main。遇到规则歧义，先在建议稿里说明选择及影响。

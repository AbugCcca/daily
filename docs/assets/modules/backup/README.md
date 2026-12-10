# 备份模块

- `tarot-fortune.js`：原来的塔罗「每日运势」模块（2026-12 换成梅花易数前的版本）。
  对应的生成 prompt 在 `prompts/backup/10-fortune-tarot.md`，牌组数据还在 `docs/assets/tarot/`。

想换回塔罗：把 `modules/registry.js` 里的 `meihua` 换成 `import fortune from "./backup/tarot-fortune.js"`，
再把 `prompts/backup/10-fortune-tarot.md` 移回 `prompts/` 并加回 `00-daily.md` 的模块表。

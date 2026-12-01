# FGO 第二面随缘补刀计算器（网页版）

GitHub Pages 静态网页，纯 HTML/CSS/JavaScript，无需 MATLAB、无需服务器或数据库。

## 发布

将 `index.html`、`style.css`、`app.js` 上传到 GitHub 仓库 **main 分支根目录**。Settings → Pages → Deploy from a branch → main / (root)。

## 计算模型

直接移植 `FGO_Wave2_Calculator.m` v1.4：15 张牌中随机抽 5 张（3003 种），其中 2751 种含主手牌视为直接成功；余下 252 种枚举两张辅助有序出牌，取最大伤害。考虑必暴击、固定 Buff、满树和附加被动、职阶和副属性相性、NP 首位及三色连携等。保持 MATLAB v1.4 的**整张卡取整近似**和相性表，实现的是对原计算器的移植，而非对游戏内伤害算法的独立权威校验。请先与 Mooncell 和 MATLAB 数值对照，再公开为精确伤害工具。

## 运行

直接双击本地 `index.html` 即可打开并计算。网站部署后可从浏览器分享参数 URL，并导出 252 种组合 CSV。

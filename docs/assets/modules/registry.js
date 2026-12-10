import meihua from "./meihua.js"; // 梅花易数；原塔罗模块在 ./backup/tarot-fortune.js
import weather from "./weather.js";
import fx from "./fx.js";
import tasks from "./tasks.js";
import frontier from "./frontier.js";
import talks from "./talks.js";
import gaps from "./gaps.js";
import cheer from "./cheer.js";
import keywords from "./keywords.js";
import papers from "./papers.js";
import topic from "./topic.js";

/**
 * 模块注册表：
 * 调整顺序、切换位置（header-left / header-right / grid）、增删模块，只需修改此文件。
 */
export default [
  meihua,
  weather,
  fx,
  tasks,
  frontier,
  talks,
  gaps,
  cheer,
  keywords,
  papers,
  topic,
];

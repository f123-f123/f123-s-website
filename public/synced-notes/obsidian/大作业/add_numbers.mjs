import { readFileSync, writeFileSync } from "fs";

let t = readFileSync("大作业介绍.typ", "utf-8");

// Map of exact old heading → new heading with number
// Using "=== HeadingName" as key to be precise
const map = new Map();

// == level
map.set("== 核心模块说明与仿真", "== 2. 核心模块说明与仿真");
map.set("== 调试过程分析", "== 3. 调试过程分析");
map.set("== 小组主要工作说明", "== 4. 小组主要工作说明");
map.set("== 各成员贡献比例。", "== 5. 各成员贡献比例。");
map.set("== 附录", "== 6. 附录");

// === level (section 1)
map.set("=== 项目介绍：", "=== 1.1 项目介绍：");
map.set("=== 系统架构", "=== 1.2 系统架构");
map.set("=== 游戏说明", "=== 1.3 游戏说明");

// ==== level (section 1)
map.set("==== 模块层次结构", "==== 1.2.1 模块层次结构");
map.set("==== 状态机流转", "==== 1.2.2 状态机流转");
map.set("==== 游戏玩法规则", "==== 1.3.1 游戏玩法规则");
map.set("==== 地图设计", "==== 1.3.2 地图设计");

// === level (section 2)
map.set("=== PS2_Decoder", "=== 2.1 PS2_Decoder");
map.set("=== Player_ctrl", "=== 2.2 Player_ctrl");
map.set("=== Bullet_Manager", "=== 2.3 Bullet_Manager");
map.set("=== Collision_Detector", "=== 2.4 Collision_Detector");
map.set("=== Enemy_AI", "=== 2.5 Enemy_AI");
map.set("=== Game_FSM", "=== 2.6 Game_FSM");
map.set("=== Map_manager", "=== 2.7 Map_manager");

// === level (section 3)
map.set("=== VGA 流水线延迟对齐问题", "=== 3.1 VGA 流水线延迟对齐问题");
map.set("=== BRAM 多驱动与读写竞争（Map_Manager）", "=== 3.2 BRAM 多驱动与读写竞争（Map_Manager）");
map.set("=== 碰撞检测误触发", "=== 3.3 碰撞检测误触发");
map.set("=== PS/2 亚稳态", "=== 3.4 PS/2 亚稳态");
map.set("=== 敌军 AI 演进——从随机徘徊到曼哈顿寻路", "=== 3.5 敌军 AI 演进——从随机徘徊到曼哈顿寻路");
map.set("=== 数码管驱动链排障——P2S 重写与边沿防抖", "=== 3.6 数码管驱动链排障——P2S 重写与边沿防抖");
map.set("=== PS/2 移位计数器差一错误", "=== 3.7 PS/2 移位计数器差一错误");
map.set("=== 全局时钟域统一（废弃子时钟）", "=== 3.8 全局时钟域统一（废弃子时钟）");

// === level (section 6)
map.set("=== 详细层内结构", "=== 6.1 详细层内结构");

// ==== level (section 6)
map.set("==== 输入层", "==== 6.1.1 输入层");
map.set("==== 核心逻辑层 — 游戏引擎", "==== 6.1.2 核心逻辑层 — 游戏引擎");
map.set("==== 输出层 — 视听反馈", "==== 6.1.3 输出层 — 视听反馈");

// Now for the tricky duplicate headings (实现逻辑, 仿真分析) —
// we use context-aware replacement by looking at the surrounding section header

// For each section that has "实现逻辑" and "仿真分析", enumerate them
const dupSections = [
    // section marker → { old heading → new heading }
    // 2.1 has no duplicate sub-headings
    { marker: "=== 2.2 Player_ctrl", old4: "==== 实现逻辑", new4: "==== 2.2.1 实现逻辑",
                                 old4b: "==== 仿真分析", new4b: "==== 2.2.2 仿真分析" },
    { marker: "=== 2.3 Bullet_Manager", old4: "==== 实现逻辑", new4: "==== 2.3.1 实现逻辑",
                                     old4b: "==== 仿真分析", new4b: "==== 2.3.2 仿真分析" },
    { marker: "=== 2.4 Collision_Detector", old4: "==== 实现逻辑", new4: "==== 2.4.1 实现逻辑",
                                         old4b: "==== 仿真分析", new4b: "==== 2.4.2 仿真分析" },
    { marker: "=== 2.5 Enemy_AI", old4: "==== 实现逻辑", new4: "==== 2.5.1 实现逻辑",
                               old4b: "==== 仿真分析", new4b: "==== 2.5.2 仿真分析" },
    { marker: "=== 2.7 Map_manager", old4: "==== 实现逻辑", new4: "==== 2.7.1 实现逻辑",
                                  old4b: "==== 仿真分析", new4b: "==== 2.7.2 仿真分析" },
    { marker: "=== 2.8 显示模块", old4b: "==== 数码管显示", new4b: "==== 2.8.1 数码管显示" },
];

// First pass: unique headings (simple replace per line)
let lines = t.split("\n");
for (let i = 0; i < lines.length; i++) {
    let trimmed = lines[i].trim();
    if (map.has(trimmed)) {
        let newText = map.get(trimmed);
        let indent = lines[i].match(/^(\s*)/)[0];
        lines[i] = indent + newText;
    }
}
t = lines.join("\n");

// Second pass: context-dependent duplicate headings
// Add the old names also to the general map so first-occurrence gets picked up
map.set("==== 核心逻辑分析", "==== 2.1.1 核心逻辑分析");
map.set("==== 仿真波形及分析", "==== 2.1.2 仿真波形及分析");

// For sections with duplicate "实现逻辑" / "仿真分析", replace within section context
for (let sec of dupSections) {
    // Find the section start
    let secRegex = new RegExp("(=== " + escapeRegex(sec.marker) + "[\\s\\S]*?)$");
    // Actually, let's use a different approach: find the section header, then the next same-or-higher level header
    // Find the marker, then replace first occurrence of the old heading after it

    let idx = t.indexOf(sec.marker);
    if (idx < 0) { console.log("NOT FOUND: " + sec.marker); continue; }
    // Find end of this section (next === or == heading)
    let afterSection = t.substring(idx);
    let nextMajor = afterSection.search(/\n(=== |== )/);
    let sectionContent;
    if (nextMajor > 1) {
        sectionContent = afterSection.substring(0, nextMajor);
    } else {
        sectionContent = afterSection;
    }

    if (sec.old4) {
        sectionContent = sectionContent.replace(sec.old4, sec.new4);
    }
    if (sec.old4b) {
        sectionContent = sectionContent.replace(sec.old4b, sec.new4b);
    }

    t = t.substring(0, idx) + sectionContent + t.substring(idx + sectionContent.length);
}

// Handle 2.8.x extra headings
let idx28 = t.indexOf("=== 2.8 显示模块");
if (idx28 >= 0) {
    let after = t.substring(idx28);
    let endIdx = after.search(/\n== /);
    let section = (endIdx > 1) ? after.substring(0, endIdx) : after;
    section = section.replace("==== LED显示", "==== 2.8.2 LED显示");
    section = section.replace("==== VGA显示", "==== 2.8.3 VGA显示");
    t = t.substring(0, idx28) + section + t.substring(idx28 + section.length);
}

// Second pass for the simple non-duplicate headings that didn't get caught
// (the text might have changed slightly between my map and the file)
lines = t.split("\n");
for (let i = 0; i < lines.length; i++) {
    let trimmed = lines[i].trim();
    if (map.has(trimmed)) {
        let newText = map.get(trimmed);
        let indent = lines[i].match(/^(\s*)/)[0];
        lines[i] = indent + newText;
    }
}
t = lines.join("\n");

function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

writeFileSync("大作业介绍.typ", t, "utf-8");
console.log("Done!");

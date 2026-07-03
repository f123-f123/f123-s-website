// Clean rebuild: md → typst with minimal fixes
import { readFileSync, writeFileSync } from "fs";

let md = readFileSync("大作业介绍_for_pandoc.md", "utf-8");

// ===== 0. Protect code blocks and inline code =====
let cbs = [], ics = [], cbId = 0, icId = 0;
md = md.replace(/```(\w*)\s*\n([\s\S]*?)```/g, (m, lang, code) => {
    const id = '\x00CB' + (cbId++) + '\x00';
    cbs.push({ id, lang, code: code.trimEnd() });
    return id + '\n';
});
md = md.replace(/`([^`]+)`/g, (m, code) => {
    const id = '\x00IC' + (icId++) + '\x00';
    ics.push({ id, code });
    return id;
});

// ===== 1. Bold: **...** → #strong[...] =====
md = md.replace(/\*\*(.+?)\*\*/g, (m, text) => '#strong[' + text + ']');

// ===== 2. Images: ![...](path) → #figure(image(...)) =====
md = md.replace(/!\[(.*?)\]\((.+?)\)/g, (m, alt, path) => {
    return '#figure(\n  image("' + path + '"),\n  caption: [\n    ' + alt + '\n  ]\n)';
});

// ===== 3. Pipe tables → Typst #table =====
md = md.replace(/(\|.+\|\n\|[-:\s|]+\|\n(?:\|.+\|\n?)+)/g, (match) => {
    let lines = match.trim().split(/\n/).filter(l => l.startsWith("|"));
    let header = lines[0].split("|").filter(c => c.trim()).map(c => "[" + c.trim() + "]");
    // skip separator at lines[1]
    let body = [];
    for (let i = 2; i < lines.length; i++) {
        let cells = lines[i].split("|").filter(c => c.trim()).map(c => "[" + c.trim() + "]");
        body.push(cells.join(", "));
    }
    let cols = header.length;
    return "#figure(\n  align(center)[#table(\n  columns: " + cols + ",\n  table.header(" + header.join(", ") + "),\n  table.hline(),\n  " + body.join(",\n  ") + ",\n)],\n  kind: table\n)\n\n";
});

// ===== 4. Headings: strip leading numbers =====
md = md.replace(/^## \d+\.\s*/gm, '== ');
md = md.replace(/^### \d+\.\d+\s*/gm, '=== ');
md = md.replace(/^#### \d+\.\d+\.\d+\s*/gm, '==== ');

// ===== 5. Escape special chars =====
md = md.replace(/@/g, '\\@');

// ===== 6. Restore inline code and code blocks =====
ics.forEach(ic => { md = md.replace(ic.id, '`' + ic.code + '`'); });
cbs.forEach(cb => {
    const lang = cb.lang || 'text';
    md = md.replace(cb.id, '```' + lang + '\n' + cb.code + '\n```\n');
});

// ===== 7. Clean up and wrap =====
md = md.replace(/\n{4,}/g, '\n\n\n');

const wrapper = '// 浙江大学 数字逻辑课程实验报告\n' +
'#import "bubble-zju/lib.typ": bubble, blockquote\n' +
'\n' +
'#show: bubble.with(\n' +
'  title: "坦克大战 FPGA 游戏设计",\n' +
'  subtitle: [数字逻辑设计课程实验报告],\n' +
'  author: "HP",\n' +
'  date: "2026 年 6 月 24 日",\n' +
'  affiliation: [计算机学院],\n' +
'  class: [计算机科学与技术],\n' +
')\n' +
'\n' +
md;

writeFileSync("大作业介绍.typ", wrapper, "utf-8");
console.log("Done. Length:", wrapper.length, "tables:", cbs.length);

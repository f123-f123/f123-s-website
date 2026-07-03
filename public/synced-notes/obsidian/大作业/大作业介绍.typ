// 浙江大学 数字逻辑课程实验报告
#import "/bubble-zju/lib.typ": bubble, blockquote

#show: bubble.with(
  title: "坦克大战 FPGA 游戏设计",
  subtitle: [数字逻辑设计课程实验报告],
  author: "付钰禄_3250106566",
  date: "2026 年 6 月 24 日",
  affiliation: [计算机学院],
  class: [计算机科学与技术],
)

// 关闭模板自带编号，使用标题文本中的数字
#set heading(numbering: none)

// 调大各级标题字号
#show heading.where(level: 1): it => text(size: 22pt, weight: "bold", it)
#show heading.where(level: 2): it => text(size: 17pt, weight: "bold", it)
#show heading.where(level: 3): it => text(size: 14pt, weight: "bold", it)
#show heading.where(level: 4): it => text(size: 13pt, weight: "bold", it)

== 1. 设计说明

=== 1.1 项目介绍：

在FPGA上实现了<坦克大战>游戏，具备两个关卡，同时在原有基础上增加了成长系统和道具系统。器件使用上，我使用了VGA显示游戏画面，`SWORD`板上的数码管显示`{0,{关卡}，0，{等级}，0,{血量}{分数}}`显示游戏状态，同时LED显示游戏进程，在`S_PALY`状态水波形状变化，特殊状态下一起闪烁增强游戏体验；

=== 1.2 系统架构

==== 1.2.1 模块层次结构

具体层次展开我放在附录中，不去挤占正文内容了；

#figure(
  image("./mermaid_output/mermaid_1.png",width :75%),
  caption: [
    Mermaid 图表 1
  ]
)

==== 1.2.2 状态机流转

#figure(
  image("./mermaid_output/mermaid_2.png"),
  caption: [
    Mermaid 图表 2
  ]
)


=== 1.3 游戏说明

==== 1.3.1 游戏玩法规则

（坦克大战懂的都懂）

#figure(
  align(center)[#table(
  columns: 2,
  table.header([功能], [说明]),
  table.hline(),
  [移动控制], [WASD 控制方向，转向优先；Level 0 100ms/格，成长后加速至 60ms],
  [开火], [空格键，500ms 冷却，每次一枚子弹],
  [关卡], [普通：Level 1 (8 杀) → Level 2 (10 杀)；彩蛋开关可解锁隐藏 Level 3],
  [生命], [初始 3 条，道具可扩展至 5 条；连杀 4 敌回 1 血],
  [道具], [绿色回血格（直接加血），黄色经验格（积攒升级）],
  [敌军复活], [击杀后 3 秒（300M 周期）自动复活],
  [无敌帧], [被击中后 1 秒无敌（100M 周期）],
  [音效], [开火 1kHz/100ms，死亡 250Hz/500ms，游戏结束 100Hz/2s],
)],
  kind: table
)


==== 1.3.2 地图设计

游戏采用 40×30 格网格，每格 16×16 像素，共 1200 个单元，以双端口 BRAM 存储，3-bit 单元类型：

#figure(
  align(center)[#table(
  columns: 5,
  table.header([编码], [类型], [可被子弹摧毁], [可通行], [颜色]),
  table.hline(),
  [000], [空地 EMPTY], [`yes`], [黑色],
  [001], [砖墙 BRICK], [`yes`], [`No`], [棕色],
  [010], [铁墙 STEEL], [`No`], [`No`], [灰色],
  [011], [水域 WATER], [`No`], [`No`], [蓝色],
  [100], [回血道具 HEAL], [`yes`], [`yes`], [绿色],
  [101], [经验道具 EXP], [`yes`], [`yes`], [黄色],
)],
  kind: table
)


== 2. 核心模块说明与仿真

=== 2.1 PS2_Decoder

==== 2.1.1 核心逻辑分析

1. 信号稳定装置，实现类似于`D flip-flops`但却不同,ps2_clk_s1只在正边沿采样，从而避免时钟周期内信号不稳定导致的亚稳态；

2. 输入信号

核心是使用cnt计数，每当传输完成11为之后，标记`done`并重置计数

3. 信号合法检测，检测输入是否`valid`，检测初始是否为0，终止是否为1，校验是否正常

4. 信号解码

根据第二部分输入信号使用`case`语句对信号进行解码，如果传入的是#strong[通码]，则将对应`key=1`，如果检测到`F0`则标记`is_break`,然后根据接下来的输入判断释放对应`key`

==== 2.1.2 仿真波形及分析

#figure(
  image("./PS2仿真.png"),
  caption: [
    图：PS2仿真
  ]
)

#strong[解释：] 我的PS2_decoder代码中是在ps2_clk的下降沿进行移动操作，我的仿真代码是在时钟下降沿之前一段时间发送信息的。

#strong[波形分析：]（以`W`的按下和释放为例）

1. 模拟按下`W`

此时黄线指示第一个下降沿，此时读入第一个数据起始位`1'b0`,之后每个下降沿读取1位，直到读取完十一位之后，scan_ready瞬时为1，且对应的键`key_w`也变成1；

2. 松开`W`

此时输入code 为`w`的断码`{{F0},{1D}}`，当先输入为`F0`之后，PS2检测到要松开某个按键，之后等待下一次传输，当`1D`也传输完之后，明确释放`W`，`key_w`瞬间置为0；

=== 2.2 Player_ctrl
==== 2.2.1 实现逻辑

1. 使用计数器获得`move_tick`和`fire_ready`，只有高电平时才对坐标进行修改或者开火，从而控制移动和开火间隔；
2. 开火需要在`key_space`的上升沿发生，直接令`fire_pluse=1`即可完成该过程，但是`move`需要先对方向进行检测，如何键盘方向和面向不同则优先转向，即`player_dir <= desired_dir`操作，否则需要进行移动，也就是根据方向进行坐标的递增或者递减；

==== 2.2.2 仿真分析

#figure(
  image("./Player_ctrl仿真.png"),
  caption: [
    图：Player_ctrl仿真
  ]
)

player\_是在`clk`时钟上升沿对`move_tick`等进行更新

波形分析：
1. #strong[移动测试]

在`move_tick`高电平后的下一个上升沿，进行移动操作；波形上可以看出，第一个`tick`由于方向不同所以优先对方向进行变化`player_dir`由`0`变为`2`；下一个`tick`方向相同，所以坐标变化（`player_y+1`);而当`move_en=0||越界`时坐标保持；

2. #strong[开火测试]

在`fire_ready`之后的`key_space`高电平期间的第一个时钟上升沿`fire_pluse`，并且`fire_ready`重新准备；而在`fire_ready`后的第一个上升沿到来之前，即便`key_space`按下也不会触发`fire_pluse`（如图中第二个`key_space`高电平期间）
=== 2.3 Bullet_Manager

==== 2.3.1 实现逻辑

1. 用计数器获取`bullet_tick`；

2. 根据当前子弹坐标和方向确定下一位置坐标；

3. 如果检测位置`valid`则更新坐标，否则清除坐标；（`Tick`高电平时的时钟上升沿触发)

4. 当场上没有自己发出的子弹时如果检测到开火则将子弹位置更新为`tank`位置；（`fire`高电平期间的`clk`上升沿触发）
==== 2.3.2 仿真分析

#figure(
  image("./Buller_Managerf仿真.png"),
  caption: [
    图：Buller_Managerf仿真
  ]
)

#strong[波形分析：]

1. #strong[非游戏状态开火无用]

图中第一个周期，由于`game_state=0`,不处于`s_play`状态，因而开火无用，`bullet_en`没有变化，子弹也没有产生

2. #strong[玩家子弹检测]

切换`game_state=1`为`s_play`状态，开火后的时钟上升沿`bullet`坐标迅速切换到玩家位置，之后在`bullet_tick`高电平后的上升沿，坐标坐标进行变化,此处由于玩家方向向右，所以子弹x坐标不断递增；（关于具体变化时刻可以参考图中鼠标位置的上升沿信号变化)

3. #strong[子弹存活期间开火失效]

子弹尚未清除时，继续开火，可见子弹仍然按照原有路线（`X`坐标递增）变化(敌人开火分析与上面相同，因此省略)

4. #strong[子弹越界自动清除]

#figure(
  image("./子弹越界清除.png"),
  caption: [
    图：子弹越界清除
  ]
)

此时鼠标黄线指示位置子弹`X`坐标为16进制27，即10进制下的39，`tick`高电平后的上升沿，`x`应该继续递增为40，但是已经达到边界，因而直接清除，`active`恢复为0，坐标不再变化；
=== 2.4 Collision_Detector

==== 2.4.1 实现逻辑

1. `hits`变量直接用组合逻辑判断子弹坐标和坦克坐标的关系从而判断是否命中坦克，从而清除坦克和清除子弹

2. 地图碰撞逻辑需要读取`BRAM`
	1. 先读取`check`坐标，直接检测当前位置，`tank`需要根据方向检测下一坐标来判断`move_en`
	2. 确立坐标之后传入`Map_add`经历`FSM_WAIT1`等待一拍接受传回的地图数据，之后再根据方块性质进行对应操作（`Move_en`，`map_we`,子弹摧毁，空格覆盖等操作）
	3. 循环检测各个目标（3个子弹+3个坦克）

==== 2.4.2 仿真分析

#figure(
  image("./碰撞检测仿真.png"),
  caption: [
    图：碰撞检测仿真
  ]
)

#strong[波形分析]

1. #strong[子弹和坦克`hit`检验]（组合逻辑）

初始时敌人两个子弹位置与`player`重合，`player`子弹先集中敌人1，之后集中敌人2，此时由于子弹都生效，所以`bullet_destroy`全为1，`tank_hit`为`{e2,e1,player}`所以先为011，后变成101；

2. #strong[地图碰撞检测]：

每次检验需要#strong[三拍]，第一排读取检测地址，传给BRAM，第二排等待BRAM结果，第三拍检测；检测依次为{三颗子弹，三个坦克}，每拍 10ns，所以每轮检测需要 $6 times 3 times 10 = 180 "ns"$

reset置为1时为 20ns，当前指示时刻为 855ns，$(855-20) mod 180 = 115$；115 = 3×30（三颗子弹检验）+ 20（前两拍）+ 5（低电平），符合我们的检测顺序；
其他信号分析过程完全相同，因此省略分析过程；

3. #strong[pause_tdm信号检测]

当pause_tdm变为1之后，意味着此时处于地图加载阶段或者道具写入阶段，此时碰撞检测暂停，所有信号复位，特别是`map_we`信号必须复位为0；

4.  #strong[道具检测]

当`map_out=4||map_out=5`时，经过血包或经验，此时产生`prop_heal_pulse`和`prop_exp_plus`
=== 2.5 Enemy_AI

==== 2.5.1 实现逻辑

#strong[方向选择]

1. 先获取`move_tick`和`lfsr`随机数（用于随机转向）

2. 获取可能的前进方向
	1. 曼哈顿路径方向（`targer_dir`
	2. 曼哈顿正交方向（假如最短路径上存在墙体阻隔，走正交方向绕过障碍物）正交近侧和正交远侧
	3. 中心方向（`center_dir`)(避免敌人一直在地图边缘徘徊)
	4. 随机方向

3. 检测各个方向的合理性，检测是否可行（方向是否被锁死，是否反向，是否指向边界）

4. 按照上述优先级选择方向 

#strong[卡墙脱困]

1. 检测当前`tick`与前一次坐标是否相同

2. 如果连续10次相同，则说明卡住了(`is_stuck=1`)

3. 卡墙之后强制锁定一个当前方向（`smart_dir`)走四拍,强制走一个较长路径尝试走出困境（如果撞墙提前解封）

#strong[开火射击]

1. 普通开火：如果和玩家同行/列，且面向玩家，`fire_ready`之后开火

2. 破墙开火：`move_en=0`之后且当前方向是`target`（曼哈顿寻敌方向）则尝试开火，如果两次还是没有破开墙壁则不可破坏，绕路；

#strong[敌人难度变化]

`move_tick`和`fire_ready`所需参数均根据参数调整

```verilog
    wire [MOVE_CNT_W-1:0] eff_move = (current_level >= 2'd1)? (MOVE_INTERVAL >> 1) : MOVE_INTERVAL;
    wire [FIRE_CD_W-1:0]  eff_fire = (current_level >= 2'd1)? (FIRE_COOLDOWN >> 1) : FIRE_COOLDOWN;
```


==== 2.5.2 仿真分析

#figure(
  image("./Enemy_AI仿真.png"),
  caption: [
    图：Enemy_AI仿真
  ]
)

#strong[`smart_dir`选择是组合逻辑不依靠时钟，`eneny_dir`需要在`tick`后的时钟正边沿来变更]

接下来我重点分析`cand,smart_dir,enemy_dir`的变化

```verilog
	    parameter DIR_UP             = 2'b00,
	    parameter DIR_RIGHT          = 2'b01,
	    parameter DIR_DOWN           = 2'b10,
	    parameter DIR_LEFT           = 2'b11,
```


#strong[方向选择]

1. 初始方向向下在`move_en=0`后瞬间，cand瞬间变化，最高优先级从指向目标变成正交近侧（撞墙绕路），因而看到`cand[0]和smart_dir`瞬间变成1，但是由于此时`tick`尚未到来所以`enemy_dir`没有变化；
2. `tick`之后，检测到撞墙，锁死当前方向也就是向下的方向，并且切换方向为`smart_dir`
3. 下一个`tick`也就是黄色竖线之前，先锁死向右的方向，但是由于此时`block`读取的仍然是前一次的值，所以选择方向没有变化，但是`smart_dir`会实时更新，此时可知 #strong[方向2，1]被锁，按照优先级读取`cand`{1，3，2，2，0}本来应该是3，但是由于3和此时的方向1相反还是被禁止，所以选择方向0；
4. 竖线指示位置的`tick`此时已经指导$1$被锁，所以切换方向为`smart_dir`，此时方向变化，方向3不是反向，所以`smart_dir`读取到3；但是由于`move_en=1`使得`cand`变化，所以3留存短暂；

#strong[升级验证]

波形图最后，`current_level=1`，关卡升级，因而见到`move_tick`频率升高，也就是敌方`tank`移速变快；

#strong[开火验证]

1. 破墙开火：第一个`fire_pulse`,地方坦克面向`target`方向，且`move_en=0`（寻敌路径上撞墙开火）
2. 击杀开火：后期调整敌我`tank`在同一列且地方坦克面向我方坦克，地方坦克开始周期性开火；

=== 2.6 Game_FSM

仿真：（状态机流转见[[#1.2.2状态机流转]]）
1.  #strong[正常关卡]流转

#figure(
  image("./正常通关进程.png"),
  caption: [
    图：正常通关进程
  ]
)

`game_state=0`开始界面，按下`enter`后的时钟上升沿（代码中写的是`key_enter_edge`因为实际过程中时钟周期相比`key_enter`极短，但是`key_enter_edge`在代码中仍然是需要`clk`来更新），进入第一个关卡，且每当`tank_hit=2`命中敌人1后，`score`递增；

当`Score=win_score-1`后的下一次命中即通过第一关，进入过场状态`game_state=2`，之后按下`enter`后时钟上升沿，进入第二关，`game_state=1`重新变成`S_play`状态，之后重复命中坦克过程；

当`score=easter_score-1`后的下一次命中敌方`tank`,可见`game_state=3`进入`S_win`状态；（此处为了仿真方便，参数均有缩减）

2.  #strong[受伤测试]

#figure(
  image("./game_FSM受伤测试.png"),
  caption: [
    图：game_FSM受伤测试
  ]
)

当`tank_hit=1`时，我方坦克被命中的时钟上升沿，`event_die`脉冲产生，`lives`减少，当`lives=1`后继续受到攻击，`lives=0`触发`game_over`事件，`game_state=4`即`game_over`状态；

3. #strong[回血/经验/升级]

#figure(
  image("./Game_FSM道具.png"),
  caption: [
    图：Game_FSM道具
  ]
)

`heal_pulse`中的时钟上升沿，`lives`递增，且血量满之后不在递增；

`exp_pulse`后时钟上升沿，exp_cnt递增，且当`exp_cent`为当前所需经验-1后的下一次`exp_pulse`升级，`player_level`递增且血量上限增加；（本仿真中为了测试手动触发`pulse`时间较长，出现了一个脉冲中递增多次的情形，但是在实际过程中`pulse`由`collision_Dector`产生，只能持续一个时钟周期不会产生多次增加的情况）

=== 2.7 Map_manager

==== 2.7.1 实现逻辑

1. 上电后通过 `load_state` FSM（`L_IDLE → L_LOAD → L_DONE`）将当前关卡对应的 ROM 数据逐格写入 BRAM Port A；写入完成后拉高 `load_done`，通知上层 FSM 可以进入 `S_PLAY`；
2. 道具刷新由独立的 `prop_fsm`（`P_IDLE → P_GEN → P_WRITE → P_IDLE`）管理：LFSR 持续自由运行产生随机坐标，`P_GEN` 阶段取快照并过滤非法格（墙/铁/水），`P_WRITE` 阶段向 BRAM Port B 写入道具类型；
3. BRAM 双端口仲裁：Port A 专属 VGA 只读访问；Port B 以三路优先级 MUX 仲裁（加载 FSM > 道具 FSM > Collision_Detector），`pause_tdm` 高电平期间 Collision 访问权被挂起；
4. 关卡切换时重新触发 `load_state` FSM，以新关卡 ROM 覆盖 BRAM，覆写完成后 `load_done` 重新拉高；

==== 2.7.2 仿真分析

#figure(
  image("./Map_manager仿真.png"),
  caption: [
    图：Map_manager仿真
  ]
)

#strong[波形分析：]（前两2000ns主要集中于地图加载为让波形更加清晰因此省略）

 1. #strong[道具 1 的生成] (约 2000ns - 2100ns)

在此阶段，`prop_fsm` 状态机经历了一次完整的 `0 -> 1 -> 2 -> 3 -> 0` 跃迁 。这对应了状态从 `P_IDLE` 到 `P_WRITE` 的完整执行周期 。

随着状态机写入完成，`prop_active` 信号被拉高至 1，表明当前场上存在活跃道具 。

`prop_x` 更新为十六进制的 `05`，`prop_y` 为 `02` 。

随后 `vga_addr` 设定为 `055`（即十进制 85，对应坐标 `(5,2)`），我们可以观察到 `vga_data` 从 `0`（空地）变为了 `4`（CELL_HEAL） 。

在状态机非空闲（`prop_fsm != 0`）期间，`pause_tdm` 产生了高电平脉冲，成功冻结了外部冲突访问 。

 2. #strong[道具 1 被玩家拾取] (约 2150ns)

波形中 `col_addr` 指向 `055`，并且 `col_we` 出现了一个单周期的高脉冲 。

这是模拟碰撞检测模块判定吃到了道具，并写入 `CELL_EMPTY` 的操作 。

`prop_active` 信号在检测到 `col_we` 写入对应地址为空地后，立即被清零 。

随后可以观察到 `vga_data` 恢复为 `0` 。

3. #strong[道具 2 生成与自然超时] (约 2300ns - 2500ns)

 #strong[生成阶段：] `prop_fsm` 再次运行 `0 -> 1 -> 2 -> 3 -> 0` 流程。这次 `prop_x` 更新为 `07`，`prop_active` 再次拉高 。当 `vga_addr` 变为 `057` 时，`vga_data` 再次读出 `4` 。

 #strong[超时消失阶段：] 与上一次不同，这次没有出现 `col_we` 脉冲介入 。随着 `alive_timer` 计满 15 个周期（`ALIVE_TIME` 参数值），状态机再次触发，主动执行了超时擦除逻辑 。

 状态机写入 `CELL_EMPTY` 完成后，`prop_active` 自动回落为 `0` 。

 读出的 `vga_data` 也自然随之回到 `0` 。

4. #strong[关卡动态切换] (约 2550ns 之后)

 在波形最右侧，输入信号 `current_level` 从 `0` 突变到了 `1` 。

系统捕获到关卡变化后，`load_state` 立即从 `2` (READY) 退回到了 `1` (LOAD) 状态 。

 同时，`game_state` 保持为 `1` 的情况下，输出标志 `map_ready` 迅速拉低，表明地图 BRAM 正在被重新初始化写入新关卡数据 。

=== 2.8 显示模块
#strong[数码管和LED]基本思路和`lab D`中基本重合，因此不多赘述；

==== 2.8.1 数码管显示

==== 2.8.2 LED显示

==== 2.8.3 VGA显示

1. 生成 VGA 时序

像 CRT 显示器扫描一样，生成两个计数器：

- `h_cnt`：水平方向 0→799（800 个时钟周期一行）
- `v_cnt`：垂直方向 0→524（525 行一帧）

只有当 `h_cnt < 640` 且 `v_cnt < 480` 时（即 `active_area=1`），才真正输出像素。其余时间用来产生 HS/VS 同步脉冲。

2. 像素坐标 → 网格坐标(640 × 480变成40 × 30 个16 × 16网格 )

```verilog
gx_comb = pixel_x[9:4];   // 除以16 → 第几列网格 (0~39)
gy_comb = pixel_y[8:4];   // 除以16 → 第几行网格 (0~29)
lx_comb = pixel_x[3:0];   // 网格内的局部X (0~15)
ly_comb = pixel_y[3:0];   // 网格内的局部Y (0~15)
```


3. #strong[三层延时同步]

因为从发出地图地址→读到数据需要时间，所以用 3 级延时让坐标、使能、地图数据对齐到同一拍：

#figure(
  align(center)[#table(
  columns: 2,
  table.header([状态], [做的事情]),
  table.hline(),
  [Stage 1], [发出地图地址 `map_addr`],
  [Stage 2], [等地图 RAM 返回数据，同时捕获开始界面 ROM 数据],
  [Stage 3], [所有数据（坐标+地图+ROM像素）对齐，准备绘制],
)],
  kind: table
)


4. #strong[判断当前像素]

针对流水线对齐后的像素 `(px_d1, py_d1)`，依次判断：地图，玩家坦克，敌军坦克，子弹；这些判定结果是一个个布尔量（`draw_p`, `draw_e1`, `draw_pb` 等），供下一步合成用。

5. #strong[图层优先级合成]

按从低到高的顺序覆盖：

```text
背景（黑） → 地图（砖/铁/水/道具）→ 坦克（玩家绿/敌军红）→ 子弹（白/黄）→ UI层（顶栏分数+生命）
```


后面的层如果命中，直接覆盖前面层的颜色。

显示结果：

#figure(
  image("./开始界面.jpg",width:70%),
  caption: [
    图：开始界面
  ]
)

== 3. 调试过程分析

=== 3.1 VGA 流水线延迟对齐问题
  
#strong[问题描述]：坦克和子弹渲染出现 2-3 格偏移，与地图格子不对齐。

#strong[原因分析]：BRAM 读取有 1-2 个时钟周期延迟，而坦克/子弹的像素坐标与地图数据未在同一流水线阶段使用，导致坐标错位。

#strong[解决方案]：引入三级寄存器（`px1/py1` → `px2/py2` → `px_d1/py_d1`），将像素坐标与 BRAM 读出的 `map_data` 对齐到同一 Stage 3 使用；同时为 `vga_en` 生成延迟副本 `vga_en_d1/d2` 分别控制各级流水。

=== 3.2 BRAM 多驱动与读写竞争（Map_Manager）

#strong[问题描述]：Map_Manager 早期版本中，地图加载 FSM、道具状态机、Collision 写入各自包含独立 always 块驱动 BRAM Port B，产生"多驱动"综合错误。修复多驱动后，仿真进一步发现：原 `pause_tdm` 仅在道具 FSM 非空闲时拉高，#strong[地图加载阶段（`load_state==L_LOAD`）未被覆盖]，导致 Collision_Detector 在加载期间仍持续访问 BRAM，与加载逻辑形成 199 次读写冲突（仿真验证计数）。

#strong[解决方案]：将 Port B 的 we/addr/din 提取为三路组合逻辑优先级 MUX（加载 FSM > 道具 FSM > Collision），并将 `pause_tdm` 从寄存器输出改为#strong[组合逻辑 assign]：

```verilog
assign pause_tdm = (load_state == L_LOAD) || (prop_fsm != P_IDLE);
```


同时在 Collision_Detector 中，于 `pause_tdm==1` 时清零 `map_we` 及所有写使能，防止残留高电平写入错误地址。

=== 3.3 碰撞检测误触发

#strong[问题描述]：玩家在非 PLAY 状态（如 TRANSITION）时，坦克坐标未重置，但碰撞检测仍上报命中，导致误扣血。

#strong[解决方案]：在 Collision_Detector 中将 `entity_tank_hit_raw` 通过 `pause_tdm` 门控：`entity_tank_hit = pause_tdm ? 3'd0 : entity_tank_hit_raw`。`pause_tdm` 在地图加载或道具 FSM 运行时均为高电平，一并屏蔽碰撞结果，使误触发窗口缩短至 40ns（道具 FSM 4 周期）以内。

=== 3.4 PS/2 亚稳态

#strong[问题描述]：直接使用 `ps2_clk` 下降沿作为 always 触发时钟，在 Quartus 综合时触发多时钟域告警，部分按键采样丢失。

#strong[解决方案]：采用全同步方案，将 `ps2_clk` 和 `ps2_data` 各自经过 2 级 DFF 同步到主时钟域，再用 `s1=0 && s2=1` 检测同步后的下降沿脉冲，彻底消除亚稳态。

=== 3.5 敌军 AI 演进——从随机徘徊到曼哈顿寻路

#strong[Stage 1 — 纯随机 AI 与边缘徘徊问题]：初始版 AI 使用 LFSR 纯随机选择方向，在地图边角反复转向，敌军长时间堆积在角落无法离开。

#strong[Stage 2 — v4.0 偏向随机 + 周期性转向]：引入 50% 索敌/50% 随机的偏向策略和 `turn_timer==31` 强制重评估，一定程度上改善了路径质量。但存在根本性缺陷——轴选择逻辑为：

```verilog
wire prioritize_x = (!aligned_x && aligned_y) ? 1 : (aligned_x && !aligned_y) ? 0 : lfsr[3];
// 两轴都未对齐时随机选轴 → 容易选到与边界平行的方向，继续沿墙走
```


实际场景：坦克在右边界、玩家在左下方时，`dx=35, dy=8`，但由于两轴都未对齐，`lfsr[3]` 可能选 Y 轴优先→坦克沿右边界向下走而非向左逼近玩家。

#strong[Stage 3 — 曼哈顿寻路重构]：
  
[A] #strong[曼哈顿优先轴选择]（根治沿墙走）：

```verilog
wire prioritize_x = ({1'b0, dx} > {2'b00, dy});
// 距离更大的轴优先 → 永远向"斜线最短路径"逼近
```


`dx=35, dy=8` → 先走 X 轴向左，不再沿右边界向下。

[B] #strong[主动破墙开火]：遇到障碍时，若当前方向正是索敌方向，则在移动受阻时自动开火破墙而非立即转向。使用独立冷却 `WALL_BREAK_CD`（~0.3s）避免连续乱射。

[C] #strong[近距离全力追击]（`RUSH_DIST=10`）：曼哈顿距离 ≤ 10 格时 `rushing=1`，随机转向和随机微调被禁止，100% 按索敌方向追击玩家。

[D] #strong[地图中心引力]：非追击状态下 1/8 概率选择朝地图中心方向移动，防止长期滞留边缘区域。优先级：索敌 > 中心引力 > 纯随机。

此外新增#strong[边界强制索敌]：到达地图边界时跳过中心引力和随机转向，直接使用索敌方向离开边界。

=== 3.6 数码管驱动链排障——P2S 重写与边沿防抖

#strong[问题描述]：使用 `Seg7_Wrapper → Sseg_Dev → HexsToSeg → P2S` 标准链路后，数码管前 5 位显示乱码，第 6 位疯狂闪烁，且积分偶尔疯狂飙升。

#strong[根因分析]：

#strong[第一层 — P2S 状态机架构缺陷]：最初的 `P2S.v` 使用 `SR_Latch`（异步锁存器）+ `ShiftReg8b`（generate 级联移位寄存器）控制并串转换。`SR_Latch` 是组合环路（`always @(*)` 内 `Q_reg = ...`），在 100MHz 高速时钟下产生毛刺，导致 `finish = &Q[BIT_WIDTH:1]` 检测信号不稳定，移位过程被随机中断/重启。同时 `start` 信号原为 `slow_cnt[20]` 直出的 ~48Hz 方波（高电平持续约 10ms），`start` 长时间维持高电平导致 P2S 在完成一次移位后立刻被重新触发，产生连续的错误帧。

#strong[第二层 — 74HC595 时钟速率超标（物理层）]：原 P2S 的 `sclk = finish | ~clk`，移位时 `sclk = ~clk_100m`，等效 50MHz 翻转，#strong[远超 74HC595 的 25MHz 物理极限]。经 8 片级联后时钟偏移（Clock Skew）累积，后级芯片采样到错误数据边沿。

#strong[第三层 — 积分飙升]：TDM 碰撞检测每轮约 180ns 产生一次命中判断，子弹在 30ms tick 内坐标不变，`tank_hit` 在连续多轮 TDM 扫描中重复拉高。Game_FSM 若用电平直接累加，一次命中触发数百次加分。

#strong[解决方案]：

#strong[P2S 重写]（替换 SR_Latch 架构）：
```verilog
// 新 P2S: 简洁的计数器驱动 FSM
always @(posedge clk) begin
    if (start && !busy) begin
        shift_reg <= par_in;  cnt <= BIT_WIDTH;  busy <= 1'b1;
    end else if (busy) begin
        shift_reg <= {1'b1, shift_reg[BIT_WIDTH-1:1]};
        cnt <= cnt - 1;
        if (cnt == 1) busy <= 1'b0;
    end
end
assign sclk = busy ? ~clk : 1'b1;
```


消除 SR_Latch 组合环路，用 `busy` 寄存器 + `cnt` 递减计数器精确控制 64 个移位周期。

#strong[start 信号改为单周期脉冲]：`assign start = slow_cnt[20] & ~slow_cnt_d`（上升沿检测），每个刷新周期仅产生一个 10ns 宽脉冲，P2S 完成 64-bit 移位后自动空闲，杜绝重触发。

#strong[Game_FSM 上升沿防抖]：所有 `tank_hit` 输入改为 `tank_hit && !tank_hit_d1` 提取上升沿，一次命中仅触发一次加分/扣血。

经过上述三层修复，数码管稳定显示游戏数据（关卡/等级/生命/分数），积分计数严格准确。`Seg7_Driver.v` 为调试探索阶段的备选方案，最终未被 Top_Module 采用。

=== 3.7 PS/2 移位计数器差一错误


#strong[问题描述]：PS2_Decoder 解析出的扫描码为错误值 `06`，与预期按键码不符。

#strong[原因分析]：PS/2 协议每帧 11 bits（1 起始 + 8 数据 + 1 校验 + 1 停止），需要 11 个 clk 下降沿采样。早期代码中当 `bit_count == 9` 时即判定帧结束并锁存数据，此时仅收到 10 bits（bit_count 从 0 开始），停止位尚未移入，导致移位寄存器中的数据整体错位 1 bit。

#strong[解决方案]：将帧结束判定条件从 `bit_count == 9` 修正为 `bit_count == 10`（即第 11 个下降沿），确保完整 11-bit 帧全部移入后再提取 `shift_reg[8:1]` 作为扫描码。同时将仿真 testbench 的 PS/2 发送速率从 500kHz 降至标准 20kHz，避免速率不匹配导致误码。

=== 3.8 全局时钟域统一（废弃子时钟）

#strong[问题描述]：早期架构中存在 `clk_100m`（主时钟）和 `clk_25m`（VGA 子时钟，由 100MHz 四分频产生）两个时钟域。跨时钟域导致多 bit 总线数据（坦克坐标、地图数据）在 VGA 采样时发生数据撕裂——不同 bit 在 VGA 时钟上升沿捕获到不同时刻的 100MHz 域值，导致坦克渲染位置随机错位。

#strong[原因分析]：内部寄存器分频产生的 `clk_25m` 并非真正的全局时钟——它没有经过 BUFG，到达各寄存器的时钟偏斜（skew）不可控。而多 bit 总线在 100MHz 域以 10ns 间隔更新，VGA 的 40ns 周期恰好可能在数据更新的中间时刻采样，导致部分 bit 是旧值、部分 bit 是新值。

#strong[解决方案]：彻底废弃 `clk_25m` 子时钟，确立"全局单时钟域"铁律——全系统唯一物理时钟为 `clk_100m`。对于 VGA 等需要 25MHz 运行的模块，采用#strong[时钟使能脉冲 `vga_en`]：`vga_en_cnt` 从 0 累加到 3，仅当 `vga_en_cnt == 3` 时产生一个周期的使能信号，所有 VGA 逻辑在 `vga_en` 有效时更新。这与全局时钟分频在功能上等价，但所有寄存器共享同一个时钟边沿，彻底消除了跨时钟域问题。

== 4. 小组主要工作说明

#figure(
  align(center)[#table(
  columns: 2,
  table.header([模块], [主要职能]),
  table.hline(),
  [`Game_FSM.v`], [RPG 等级成长、无敌帧、彩蛋关卡、连杀奖励、上升沿防抖],
  [`Player_Ctrl.v`], [转向优先逻辑、动态速度（基于 player_level）],
  [`Enemy_AI.v`], [曼哈顿优先轴寻路、主动破墙开火、近距离全力追击、中心引力、动态难度],
  [`Bullet_Manager.v`], [三子弹并行独立管理、共享 bullet_tick],
  [`Collision_Detector.v`], [TDM-FSM 时分复用、道具拾取、pause_tdm 协议],
  [`Map_Manager.v`], [三关 ROM、LFSR 道具刷新、单 always BRAM 仲裁],
  [`VGA_Controller.v`], [三级流水、8×8 点阵字体、多图层合成、过场动画],
  [`PS2_Decoder.v`], [全同步实现、断码/扩展码状态机、按键维持逻辑],
  [`Buzzer_PWM.v`], [三级优先级音效、编译期参数无运行时乘除],
  [`LED_Driver.v`], [跑马灯 + 闪烁双模式、取反适配共阳极硬件],
  [`Seg7_Wrapper.v`], [game_state 数据打包至 32-bit hexs、start 单周期脉冲生成],
  [`P2S.v`], [#strong[自主重写]：以计数器驱动 FSM 替换原始 SR_Latch 架构，彻底消除移位毛刺],
  [`Top_Module.v`], [全系统互连、信号域管理、sys_reset_n 子系统复位],
)],
  kind: table
)


#strong[代码书写，测试代码，视频拍摄，报告书写均由一人完成；]

==== 参考工程

本项目在以下公开工程的基础上进行开发：

1. #strong[DE1-SoC VGA 基础工程（Terasic 官方示例）]  

   来源：[https://www.terasic.com.tw/cgi-bin/page/archive.pl?Language=English&No=836](https://www.terasic.com.tw/cgi-bin/page/archive.pl?Language=English&No=836)  

   参考内容：VGA 640×480\@60Hz 标准时序参数（H_TOTAL=800，V_TOTAL=525，H_SYNC=96，V_SYNC=2），本项目 `VGA_Controller.v` 中的 parameter 定义直接采用该标准值。

2. #strong[PS/2 键盘控制器参考（FPGA4fun）]  

   来源：[https://www.fpga4fun.com/PS2keyboard.html](https://www.fpga4fun.com/PS2keyboard.html)  

   参考内容：PS/2 协议帧格式（11-bit：起始+8数据+校验+停止）和 Scan Code Set 2 通码/断码规范（通码直接收码、断码前缀 `F0`、扩展码前缀 `E0`），用于设计 `PS2_Decoder.v` 的状态机逻辑。

3. #strong[74HC595 串行移位寄存器驱动参考（课程实验 Lab P2S 模块）]  

   来源：课程提供的 `P2S.v`、`shift.v`、`Sseg_Dev.v`、`HexsToSeg.v`、`MyMC14495.v`（来自 Logisim-evolution 自动生成，见文件注释）  

   参考内容：并串转换基础逻辑（P2S/ShiftReg8b）和 MC14495 七段译码逻辑直接复用于数码管和 LED 驱动链路；`P2S.v` 因原始 SR_Latch 架构在 100MHz 下产生毛刺而被本项目完全重写（见 3.6 节）。

4. #strong[浙江大学 FPGA 坦克游戏参考工程（cxz66666/FPGA-TankGame）]  

   来源：[https://github.com/cxz66666/FPGA-TankGame](https://github.com/cxz66666/FPGA-TankGame)  

   参考内容：同为 ZJU 数字逻辑课程的 FPGA 坦克大战课设，采用相同的技术栈（Verilog + VGA 640×480 + PS/2 键盘 + BRAM 存储地图 + 网格坐标系）。本项目参考了其#strong[网格坐标系设计思路]（按格更新坦克坐标、用位运算替代乘除做像素-网格换算）和#strong[碰撞检测基本框架]（子弹与坦克的坐标比较逻辑）。本项目在此基础上独立设计了 TDM-FSM 时分复用碰撞检测、曼哈顿寻路 AI、RPG 成长系统、道具系统等功能。

5. #strong[PS/2 全同步实现参考（freecores/ps2）]  

   来源：[https://github.com/freecores/ps2/blob/master/rtl/verilog/ps2_keyboard.v](https://github.com/freecores/ps2/blob/master/rtl/verilog/ps2_keyboard.v)  

   参考内容：PS/2 接口的#strong[2级触发器同步链（2-FF CDC synchronizer）]防亚稳态方案——将 `ps2_clk` 和 `ps2_data` 各经过两级主时钟 DFF 后，用第三级寄存器检测下降沿（`s1=0 && s2=1`）。本项目 `PS2_Decoder.v` 采用完全相同的三级寄存器链结构（`ps2_clk_s0 → s1 → s2`，`ps2_data_s0 → s1 → s2`），彻底避免将外部低速异步时钟用作 always 触发源，消除亚稳态问题（详见调试记录 3.4 节）。

6. #strong[VGA 时钟使能脉冲驱动方案参考（BlagojeBlagojevic/vga_verilog）]  

   来源：[https://github.com/BlagojeBlagojevic/vga_verilog](https://github.com/BlagojeBlagojevic/vga_verilog)  

   参考内容：以 #strong[`p_tick`（像素时钟使能脉冲）]代替子时钟分频的方案——从 100MHz 主时钟产生 25MHz 等效的单周期使能脉冲（计数 0→3，仅 `cnt==3` 时置高），所有 VGA 逻辑在同一 100MHz 时钟下运行、仅由 `p_tick` 控制节拍，彻底消除双时钟域数据撕裂。本项目 `Top_Module.v` 中的 `vga_en` 信号（`vga_en_cnt` 4 计数，`vga_en_cnt==3` 时置高）与此方案完全等价（详见调试记录 3.9 节）。

7. #strong[LFSR 伪随机数生成参考（Xilinx XAPP210 / IEEE 最大长度多项式标准）]  

   来源：Xilinx Application Note XAPP210 "Linear Feedback Shift Registers in Virtex Devices"：[https://docs.xilinx.com/v/u/en-US/xapp210](https://docs.xilinx.com/v/u/en-US/xapp210)  

   参考内容：#strong[最大长度 LFSR 多项式]的选取规则与反馈位置。本项目使用了两处 LFSR：

   - `Enemy_AI.v`：16-bit LFSR，反馈多项式 `lfsr[15]^lfsr[13]^lfsr[4]^lfsr[0]`（对应 Fibonacci LFSR x¹⁶+x¹⁴+x⁵+x¹，最大周期 2¹⁶-1=65535），用于敌军移动方向的伪随机决策。

   - `Map_Manager.v`：11-bit LFSR，反馈多项式 `lfsr[10]^lfsr[8]`（对应 x¹¹+x⁹，最大周期 2¹¹-1=2047），用于道具刷新位置的随机坐标生成。

   两处多项式均参照 Xilinx XAPP210 附录 B 中的最大长度本原多项式表选取，保证了 LFSR 不会陷入全零状态且序列长度最大。

== 5. 各成员贡献比例。

此实验由我一人独自完成；

#figure(
  image("./签字.png",width:20%),
  caption: [
    图：签字
  ]
)

== 6. 附录

=== 6.1 详细层内结构

==== 6.1.1 输入层

输入层负责将物理外设的异步信号转化为核心逻辑层可用的同步数字信号。

#figure(
  image("./mermaid_output/mermaid_3.png",width:95%),
  caption: [
    Mermaid 图表 3
  ]
)

> #strong[PS/2 全同步方案]：`ps2_clk` 和 `ps2_data` 各自经过 2 级 DFF 同步到 100MHz 主时钟域后，再用组合逻辑检测同步后信号的下降沿，彻底避免多时钟域亚稳态问题。

==== 6.1.2 核心逻辑层 — 游戏引擎

核心逻辑层是游戏运行的中枢，包含状态机、实体控制、战斗系统和地图管理四大子系统。

#figure(
  image("./mermaid_output/mermaid_4.png",width:65%),
  caption: [
    Mermaid 图表 4
  ]
)

  

> #strong[数据流核心路径]：每帧从实体坐标 → 子弹管理 → 碰撞检测 → 地图查询 → 结果反馈到状态机，形成完整的#strong[感知-决策-执行]闭环。所有路径均为组合逻辑 + 时序打拍，单周期或固定延迟内完成。
  
==== 6.1.3 输出层 — 视听反馈

输出层将游戏状态转化为玩家可感知的视觉和听觉信号。


#figure(
  image("./mermaid_output/mermaid_5.png",width:65%),
  caption: [
    Mermaid 图表 5
  ]
)

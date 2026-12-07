# LIF 神经元进阶：噪声电流、脉冲统计与 f–I 曲线

## 目录

1. [为什么研究随机放电](#为什么研究随机放电)
2. [从恒流解到随机越阈](#从恒流解到随机越阈)
3. [怎样测发放率和间隔](#怎样测发放率和间隔)
4. [最小实验](#最小实验)
5. [踩坑与自测](#踩坑与自测)
6. [关联与延伸阅读](#关联与延伸阅读)

## 为什么研究随机放电

第一课把膜视为漏电的电容：输入在电容上累积，漏电又把电压拉回静息值。第二课不换模型，而是改问两个统计问题：同样的平均输入，为什么有时会放电、有时不会？两个细胞每秒都放约二十次，为什么一个几乎等间隔，另一个忽快忽慢？前者由输入与平均发放率的关系描述，后者需要脉冲间隔分布。它们分别回答「平均有多快」和「每次隔多久」，不能互相代替。

全篇用 mV 和 ms。$V$ 为膜电压，$E_L$ 为静息电压，$V_{th}$ 为阈值，$V_r<V_{th}$ 为重置电压，$\tau_m=R_m C_m$ 为膜时间常数。恒流 $I$ 的电压等效驱动记为 $D=R_m I$。例如在 MΩ 与 pA 的单位组合下，$D$ 的 mV 数值等于电阻读数乘电流读数再除以 1000。固定电阻时横轴扫 $D$ 与扫 $I$ 等价，但应如实标记单位。放电后立刻重置，接下来的绝对不应期 $t_{ref}$ 内不积分。这是在描述放电事件，不是在模拟动作电位的波形。

## 从恒流解到随机越阈

**先解无噪声。** 从上一课的膜方程 $C_m\dot V=-(V-E_L)/R_m+I$ 出发，乘上 $R_m$，把右边整理成 $V_\infty-V$，其中 $V_\infty=E_L+D$。设 $y=V-V_\infty$，有 $\dot y=-y/\tau_m$。从重置开始积分得到
$$
V(t)=V_\infty+(V_r-V_\infty)e^{-t/\tau_m}.
$$
若 $V_\infty\le V_{th}$，电压不会在有限时间内到达阈值；恰好相等时也只是渐近接近。否则令 $V(T_{rise})=V_{th}$，把指数项移到一边得到 $(V_\infty-V_{th})/(V_\infty-V_r)$，取对数便有
$$
T_{rise}=\tau_m\ln\frac{V_\infty-V_r}{V_\infty-V_{th}},
\qquad f_0=\frac{1000}{t_{ref}+T_{rise}}\ \mathrm{Hz}.
$$
分母加不应期是因为每轮要先等冷却，再从重置值充电。比如 $E_L=V_r=-65$、$V_{th}=-50$，驱动临界点是 15 mV。驱动取 16 mV 时，$T_{rise}=20\ln(16)$ ms，计入 2 ms 冷却得到约 17.4 Hz。驱动从 15 mV 上方逼近临界值时，充电时间发散，发放率连续趋于零，并非数学上的跳变。粗扫横轴或只观察很短一段时间，才容易看到貌似突跳的台阶。另一端，驱动很大时充电时间缩短，理论上限为 500 Hz。

**再加白噪声。** 用 $dV=(V_\infty-V)dt/\tau_m+\sigma\,dW$ 表示电压受高斯白噪声驱动。这里 $W$ 是布朗运动，长度为 $h$ 的独立增量方差为 $h$，因此 $\sigma$ 单位为 mV/√ms。电压本身并不是独立白噪声，它会保留上一时刻的偏差；用最简单的 Euler–Maruyama 法，每步随机电压增量应写成 $\sigma\sqrt h Z$，$Z\sim N(0,1)$，不能每步加固定方差，也不能把同一个 $\sigma$ 直接乘 $h$。若改为先采样电流再乘 $h$ 积分，那么表示同一连续白噪声的电流步内标准差按 $1/\sqrt h$ 缩放；这和电压增量的 $\sqrt h$ 没有矛盾。

本例在每一步内用指数解：起点偏差乘 $a=e^{-h/\tau_m}$，步内时刻 $s$ 引入的随机扰动到步末只剩 $e^{-(h-s)/\tau_m}$ 倍。把独立增量的方差相加，就是积分 $\sigma^2\int_0^h e^{-2(h-s)/\tau_m}\,ds$，得到 $\sigma^2\tau_m(1-a^2)/2$。这给出代码里的高斯步末转移；它只在未考虑阈值时是精确的。噪声让阈下平均输入也可能偶尔越阈，平滑的是平均发放曲线，不是把阈值本身改成随机数。

## 怎样测发放率和间隔

先固定驱动和噪声强度，丢掉预热段，对多条独立试验用总脉冲数除以总观测秒数。扫一组驱动值，就得到同一噪声水平下的 f–I 曲线；比较曲线时保持观测窗和重复数一致，接近阈值时尤其应延长观测并报告试验间波动。零次事件只说明观测内没看到，不等于随机模型的理论发放率为零。

同一条试验内才可对相邻脉冲时刻做差得到 ISI。把多条试验里的间隔汇总可以画直方图，但不要跨试验接线。平均 ISI 的倒数在长时、平稳且有足够脉冲时才与计数率吻合；短窗漏掉边缘和长间隔，零脉冲、单脉冲试验没有完整 ISI，也不能因而从计数率分母删掉。可再算间隔变异系数 $CV=\mathrm{std}(ISI)/\mathrm{mean}(ISI)$。周期放电接近 0，理想泊松序列为 1；含绝对不应期的 LIF 不能仅因 $CV$ 接近 1 就认定为泊松过程。

## 最小实验

将下面存成 `lif_noise.py`，运行 `python3 lif_noise.py`，无需第三方库。表的四列是驱动、无噪声解析率、无噪声仿真率、带噪仿真率；三列速率均为 Hz。实验中 14 mV 由无噪声的 0 变为约 14.9 Hz，20 mV 的无噪声解析和模拟均约 33.6 Hz。最后输出 10 ms 一格的 ISI 计数，另列 100 ms 以上尾部。

```python
from math import exp, expm1, log1p, sqrt
from random import Random

REST, RESET, TH = -65.0, -65.0, -50.0  # mV：静息、重置和阈值
TAU, REF = 20.0, 2.0                   # ms：膜时间常数、不应期
DT, T, BURN = 0.1, 3000.0, 500.0      # ms：步长、总时长、预热
A = exp(-DT / TAU)                     # 每步保留的电压偏差比例
Q = sqrt(-TAU / 2 * expm1(-2 * DT / TAU))  # 单位噪声的步内标准差因子
REF_STEPS = round(REF / DT)            # 此处 REF 恰好是 DT 的整数倍

def theory(drive):
    margin = REST + drive - TH        # 稳态比阈值高多少，单位 mV
    if margin <= 0:                   # 从 RESET 出发，有限时间内不越阈
        return 0.0
    rise = TAU * log1p((TH - RESET) / margin)  # 求到阈时间，避免比值接近 1
    return 1000.0 / (REF + rise)       # ms 的倒数乘 1000 得 Hz

def simulate(drive, sigma, seed):
    rng = Random(seed)                 # 每条试验单独设种子
    vinf = REST + drive                # 恒流下的稳态电压
    v, ready, spikes = RESET, 1, []    # 下一个允许积分的步号
    for k in range(1, round(T / DT) + 1):
        if k < ready:
            continue                   # 冻结：不积累输入和噪声
        z = rng.gauss(0, 1) if sigma else 0.0
        v = vinf + (v - vinf) * A + sigma * Q * z  # 无阈时精确的步末转移
        if v >= TH:                    # 只检查网格时刻是否越阈
            t = k * DT                 # 以 ms 记录脉冲时刻
            if t > BURN:
                spikes.append(t)       # 只统计预热结束后的观测窗
            v, ready = RESET, k + REF_STEPS + 1
    return spikes

def rate(drive, sigma, trials=8):
    total = sum(len(simulate(drive, sigma, s)) for s in range(trials))
    return 1000.0 * total / (trials * (T - BURN))

if __name__ == "__main__":
    for drive in (12, 14, 15, 16, 20):
        print(f"{drive:2} mV | {theory(drive):5.1f} | "
              f"{rate(drive, 0):5.1f} | {rate(drive, 0.7):5.1f} Hz")
    assert rate(14, 0) == 0 < rate(14, 0.7)
    assert abs(rate(20, 0) - theory(20)) < 1.0
    times = simulate(16, 0.7, 42)
    isi = [b - a for a, b in zip(times, times[1:])]
    assert isi and min(isi) >= REF - 1e-8
    bins = [sum(lo <= x < lo + 10 for x in isi)
            for lo in range(0, 100, 10)]  # 每格 10 ms，只报告 [0,100) ms
    print("ISI bins:", bins, ">=100 ms:", sum(x >= 100 for x in isi))
```

## 踩坑与自测

- **网格漏检。** 即便转移公式没有 Euler 衰减误差，步内越阈后回落仍可能漏检。减半步长并重复汇总，比较发放率和 ISI；不要拿逐个脉冲时刻是否一致当收敛工具。
- **噪声定义不能照抄数值。** 教程把噪声写在电流侧，本例写在电压随机微分方程内。先换算参数再比较；直接把两个示例中的 `sigma` 设成同一个数字不是同一次实验。
- **冷却规则必须显式。** 本例固定重置值且冻结输入；如果软件改成不应期内继续积分却不允许发放，下一次起点不同，结果也会不同。这里用网格实现且所选不应期可被步长整除。

1. **若稳态电压正好等于阈值，从重置开始多久会放电？** 无噪声且连续时间下，任何有限时间都不放电。剩余差值随指数衰减但始终大于零；可能出现跳变的只是数值或测量结果。
2. **把步长从 0.1 ms 改成 0.025 ms，Euler 随机电压增量的标准差如何变？** 变为一半。步数变四倍、每步方差变成四分之一，于是不考虑漏电的固定时长累积方差不变。
3. **2.5 秒内只观察到 1 个脉冲，计数率和 ISI 还能算吗？** 计数率为 0.4 Hz，但没有一对脉冲，不能从这条记录估计 ISI 均值或 CV。合并时保留它的观测时长，并延长实验。

## 关联与延伸阅读

- 回看 [LIF 神经元入门](https://f123-s-website.vercel.app/#/file?path=%2Fsynced-notes%2Ftech-digest%2F01-%E8%AE%A1%E7%AE%97%E7%A5%9E%E7%BB%8F%E7%A7%91%E5%AD%A6%E4%B8%8ELIF%2F01-LIF%E7%A5%9E%E7%BB%8F%E5%85%83%E5%85%A5%E9%97%A8%E4%B8%8E%E8%86%9C%E7%94%B5%E4%BD%8D%E5%BB%BA%E6%A8%A1.md)，用同一个膜方程推导充电时间，再把单条电压轨迹扩展成多试验统计。
- [Neuromatch 官方：LIF Neuron Part II](https://compneuro.neuromatch.io/tutorials/W0D2_PythonWorkshop2/student/W0D2_Tutorial1.html)：核对高斯输入、放电间隔与 f–I 的实验设计。
- [Neuromatch 官方：The LIF Neuron Model](https://compneuro.neuromatch.io/tutorials/W2D4_BiologicalNeuronModels/student/W2D4_Tutorial1.html)：重点看发放不规则性小节，再对照有时间相关性的 OU **输入电流**。这一扩展与本例「白噪声输入下的膜电压」是两种不同的随机量。

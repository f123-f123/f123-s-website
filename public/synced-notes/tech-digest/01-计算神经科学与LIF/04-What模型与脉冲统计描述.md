# “What” 模型：如何用统计分布刻画神经脉冲

## 目录

1. [先分清三种数据](#先分清三种数据)
2. [从恒定速率推到指数间隔](#从恒定速率推到指数间隔)
3. [十分钟实验同一张直方图两种序列](#十分钟实验同一张直方图两种序列)
4. [三道自测与解析](#三道自测与解析)
5. [关联与延伸](#关联与延伸)

## 先分清三种数据

假如两段记录的平均发放率都是 20 Hz，第一段可能短、长交替，第二段可能先密后疏。只报一个发放率，读者看不出这个差别。What 模型的任务是回答**数据有什么可复现的结构**，例如事件是否成簇、间隔分布有多宽、这种变化是否与刺激对齐；它不回答膜通道或突触为什么产生该结构。因此描述精确不是“解释了机制”，但能给机制模型列出必须通过的验收条件。

从同一分段内的已排序脉冲时刻 $t_1,\ldots,t_n$ 出发，三种读数各有用途：

| 表示 | 保留什么 | 容易丢掉什么 |
| --- | --- | --- |
| 栅格图 | 脉冲相对时刻、试次或神经元归属 | 直接比较整段平均率不方便 |
| 固定窗口计数 | 每窗 $N_\Delta$、均值和波动 | 窗内的顺序；时间尺度受窗口宽度 $\Delta$ 影响 |
| 相邻间隔（ISI） | $T_i=t_{i+1}-t_i$，逐个保留时还能研究序列顺序 | ISI 直方图丢掉顺序，也不含窗边第一个或最后一个未完整观察的间隔 |

固定观察窗长度为 $T_{\mathrm{obs}}$ 秒时，用计数 $n/T_{\mathrm{obs}}$ 估计平均发放率。长、稳定记录里，完整间隔均值的倒数常接近计数率；在短窗、变速或反复截段时不能互换。例如 20 个完整间隔有 21 个边界脉冲，不能把首尾跨度擅自当作原始观察窗。多个试次要先各自取差，不跨边界连线；估计计数率时，也别把没有脉冲的试次连同观察时间丢掉。

## 从恒定速率推到指数间隔

理想齐次泊松过程假定速率 $\lambda>0$ 固定、互不重叠的时间窗具有独立增量。在很小的 $h$ 秒里：恰有一次事件的概率约为 $\lambda h$，两次及以上是比 $h$ 更小的量。若每小段是否发生事件近似是一枚独立硬币，一个固定窗口内的计数可用二项分布近似；随着分段无限变细、保持整个窗口 $\Delta$ 不变，计数收敛到参数为 $\lambda\Delta$ 的泊松分布：
$$
P(N_\Delta=k)=e^{-\lambda\Delta}\frac{(\lambda\Delta)^k}{k!}.
$$
右侧的参数是**窗口内期望次数**，不是 Hz；同一神经元换窗口长度，计数参数也变。该分布的均值与方差同为 $\lambda\Delta$，可用许多等长、条件一致的窗口做初步核对；这不是独立性的充分证据。

设 $T$ 是从一次脉冲到下一次的等待时间。$T>t$ 等价于接下来 $t$ 秒中的计数为零，因此
$$
P(T>t)=e^{-\lambda t},\qquad p_T(t)=-\frac{d}{dt}P(T>t)=\lambda e^{-\lambda t}\quad(t\ge0).
$$
对生存概率积分，得 $E[T]=1/\lambda$；对 $2tP(T>t)$ 积分得 $E[T^2]=2/\lambda^2$，所以方差为 $1/\lambda^2$。变异系数 $CV=\mathrm{SD}(T)/E[T]$ 无量纲，基线真值为 1。代入 10 Hz 和 0.2 秒得到 $P(T>0.2)=e^{-2}\approx0.135$。样本尾部若远离 13.5%，先看样本量、观察窗和条件分层，再谈拒绝这个基线；不能凭一个百分比反推出神经机制。

指数等待还有无记忆性：$P(T>s+t\mid T>s)=e^{-\lambda(s+t)}/e^{-\lambda s}=e^{-\lambda t}$。也就是说已经等了多久，不会改变接下来一段时长无事件的概率。LIF 的绝对不应期立即给出反例：刚放电时短间隔不可能出现。慢速率漂移也能混出许多短与长间隔，即使在给定时变速率条件下增量独立。**CV 大不等于存在内在爆发，CV 接近 1 也不等于间隔独立。** 如果怀疑漂移，先画每试次的时间对齐计数并按条件分层；要检验独立性，还要保留顺序。

## 十分钟实验同一张直方图两种序列

准备两组完全相同的间隔值：A 组让 20 和 80 毫秒交替；B 组把同一批数据从短到长排序。均值都是 50 ms，标准差都是 30 ms，故倒数间隔率均为 20 Hz、CV 均为 0.60。两组直方图一致，唯一改变的是先后。把每组的前 19 个间隔与后 19 个一一相对，计算相邻配对的 Pearson 相关。A 的长间隔总挨着短间隔；B 的短段和长段各自连续。相关性可发现这里的顺序差别，不是检验所有依赖的万能统计量；两组都是人为造的序列，不能把 B 的过渡读成生理过程。若所有间隔相同，方差为零，相关本身就没有定义。

保存为 `spike_what.py`，用 Python 3.10+ 执行 `python3 spike_what.py`，无需网络或第三方库。应该打印 A 为 −1.00、B 为 +0.90；另用独立指数间隔模拟 10 Hz 基线，核对超过 200 ms 的比例是否接近理论值。实际实验上，先看单神经元的完整试次或连续分段，再用分段内打乱间隔作为对照；如果原序列存在速率漂移，打乱对照也会破坏漂移，因此先分层、再判断相关来自何处。

```python
from math import exp, isclose
from random import Random
from statistics import correlation, mean, pstdev

def describe(ms):
    avg = mean(ms)                      # 毫秒：相邻脉冲的平均间隔
    cv = pstdev(ms) / avg                # 这里描述给定序列，分母用 n
    lag1 = correlation(ms[:-1], ms[1:])  # 同序列相邻配对，不跨试次
    return 1000 / avg, cv, lag1          # 将每毫秒的倒数换成 Hz

a = [20, 80] * 10                         # 短长交替
b = sorted(a)                            # 相同样本，仅改变顺序
assert sorted(a) == b
for name, ms in (("A", a), ("B", b)):
    hz, cv, lag1 = describe(ms)
    assert isclose(hz, 20) and isclose(cv, 0.6)
    print(f"{name}: {hz:.1f} Hz, CV={cv:.2f}, lag1={lag1:+.2f}")
assert isclose(describe(a)[2], -1.0)
assert isclose(describe(b)[2], 0.90)

rng = Random(17)                          # 固定种子，便于重跑
null_ms = [1000 * rng.expovariate(10) for _ in range(20_000)]
tail = mean(t > 200 for t in null_ms)      # 与基线公式比较
assert abs(tail - exp(-2)) < 0.02
print(f"10 Hz 泊松基线：P(ISI > 200 ms) ≈ {tail:.3f}")
```

## 三道自测与解析

1. **5 Hz 的齐次泊松过程，200 ms 内没有脉冲的概率？** 把窗口换成 0.2 秒，期望次数是 $5\times0.2=1$，故零事件概率为 $e^{-1}$，约 36.8%。
2. **某神经元 ISI 的 CV 接近 1，且直方图拟合指数分布，是否可以认定齐次泊松？** 不可以。直方图只给边缘分布，不给相邻事件依赖；还要针对条件变化、序列顺序与计数的独立增量做检查。任何有限样本的检验都不等于证明生成机制。
3. **两个试次各有脉冲 10、40、70 ms，把它们按记录拼起来该算几个 ISI？** 各试次内部有两个 30 ms，合计四个；不要加上尾部到另一试次开头的间隔。另用完整观察时长估计计数率。

## 关联与延伸

- [LIF 进阶](https://f123-s-website.vercel.app/#/file?path=%2Fsynced-notes%2Ftech-digest%2F01-%E8%AE%A1%E7%AE%97%E7%A5%9E%E7%BB%8F%E7%A7%91%E5%AD%A6%E4%B8%8ELIF%2F02-LIF%E7%A5%9E%E7%BB%8F%E5%85%83%E8%BF%9B%E9%98%B6%E4%B8%8E%E5%99%AA%E5%A3%B0%E5%8F%91%E6%94%BE%E7%8E%87.md)用不应期解释缺少短间隔；[EEG/MEG](https://f123-s-website.vercel.app/#/file?path=%2Fsynced-notes%2Ftech-digest%2F01-%E8%AE%A1%E7%AE%97%E7%A5%9E%E7%BB%8F%E7%A7%91%E5%AD%A6%E4%B8%8ELIF%2F03-%E8%84%91%E4%BF%A1%E5%8F%B7%E5%85%A8%E6%99%AFEEG%E4%B8%8EMEG.md)提醒先对齐时间和分段。头皮 EEG 的任务标记不等于单神经元脉冲。
- [Neuromatch：“What” 模型教程](https://compneuro.neuromatch.io/tutorials/W1D1_ModelTypes/student/W1D1_Tutorial1.html)：先看真实数据的单元脉冲栅格，再做[单神经元 ISI 直方图练习](https://compneuro.neuromatch.io/tutorials/W1D1_ModelTypes/student/W1D1_Tutorial1.html#exercise-3-plot-the-distribution-of-isis-for-a-single-neuron)。先检查时刻单位，画分布、算 CV，再保留顺序补看相邻配对。真实数据结果不要拿这里的合成数值验收。

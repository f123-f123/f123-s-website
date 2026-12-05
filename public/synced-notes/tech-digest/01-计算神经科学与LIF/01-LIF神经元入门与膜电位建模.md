# LIF 神经元：从 RC 电路到可检验的脉冲仿真

本文从被动膜推导漏电积分发放模型，用解析解检查数值误差。发放是模型中的阈值事件，不等同于对真实动作电位波形的重建。

## 目录

1. [问题与前置基础](#问题与前置基础)
2. [一步步推导](#一步步推导)
3. [最小可运行示例](#最小可运行示例)
4. [关联与常见踩坑](#关联与常见踩坑)
5. [三个自测题](#三个自测题)
6. [来源与延伸阅读](#来源与延伸阅读)

## 问题与前置基础

给神经元一段恒定刺激，电位一定能累积到发放吗？纯电容只要持续充电，电压就会一直升；但细胞膜有漏电路径，电流越多不一定代表继续累积。LIF 的用处是把这个物理过程压缩成一个状态变量，以及一条何时发出脉冲的事件规则。它适合解释发放时刻和输入强弱如何影响发放频率，不适合拟合离子通道的开关动力学、脉冲形状或多隔室传播。

把胞外作为参考，定义 $V=V_{in}-V_{out}$。$C$ 是膜电容，越大则同样的电流带来越慢的电压变化；$R$ 是有效膜电阻，$E_L$ 是漏电流为零的电位。把所有漏电通道视作一个线性电阻，是这里的简化假设；$R$ 和 $C$ 取正常数。约定正的注入电流 $I$ 给膜电容充电，正的漏电流则从节点流出。两者不是一个量。用 mV 和 ms 算时，把 $RI$ 也写成 mV，例如 $100\,\mathrm{M\Omega}\times0.3\,\mathrm{nA}=30\,\mathrm{mV}$。阈值 $\theta$ 和重置电位 $V_r$ 是模型参数，通常取 $V_r<\theta$，并不要求 $V_r=E_L$。

## 一步步推导

**第一步：电流守恒。** 由 $Q=CV$，且 $C$ 不变，电容电流为 $C\,dV/dt$。漏电支路的电压差不是 $V$，而是 $V-E_L$，故其电流是 $(V-E_L)/R$。于是
$$I(t)=C\frac{dV}{dt}+\frac{V-E_L}{R}.$$
这也给出一个符号检查：撤掉刺激、且 $V>E_L$ 时，$dV/dt$ 必须为负。将等式乘 $R$，令 $\tau_m=RC$：
$$\tau_m\frac{dV}{dt}=E_L-V+RI(t).$$
时间常数 $\tau_m$ 的量纲是秒，决定差值衰减要多久，而不是多久必然发放。

**第二步：恒流响应。** 若 $I=I_0$，令 $V_\infty=E_L+RI_0$。在尚未发放的连续区间，定义 $x=V-V_\infty$，方程变成 $dx/dt=-x/\tau_m$。等价地，$d(e^{t/\tau_m}x)/dt=0$，利用 $V(0)=V_0$ 得
$$V(t)=V_\infty+(V_0-V_\infty)e^{-t/\tau_m}.$$
经过一个时间常数，初始差值剩约 37%；三个时间常数后剩约 5%。如果关掉电流，以上式中的稳态换回 $E_L$，初值用关电当时的电位，电压不会无故跳变。

**第三步：加入事件。** 从阈值下方出发，若 $V_\infty\le\theta$，连续系统不会在有限时间发放；即使恰好相等也只是从下方趋近。若 $V_\infty>\theta$，把 $V(t_*)=\theta$ 代入，移项得 $e^{-t_*/\tau_m}=(V_\infty-\theta)/(V_\infty-V_0)$，故
$$t_*=\tau_m\log\frac{V_\infty-V_0}{V_\infty-\theta}.$$
发放时记录事件再令 $V\leftarrow V_r$；放电后的下一周期使用 $V_r$，不是 $V_0$。若加入绝对不应期、在此期间将电位钳于 $V_r$，恒流下的稳态发放间隔还要加上这段时间。弱刺激示例 $E_L=-70$、$RI_0=15$、$\theta=-50$（均为 mV）中，稳态 $-55$ mV，差 5 mV，持续多久都无脉冲。

**第四步：离散化。** 前向欧拉把导数换成 $(V_{k+1}-V_k)/\Delta t$，用起点的状态和电流计算斜率。相对稳态的误差每步乘 $1-\Delta t/\tau_m$。当 $0<\Delta t\le\tau_m$ 时，逼近稳态不反向；当 $\tau_m<\Delta t<2\tau_m$ 时，误差会翻符号但仍衰减；当 $\Delta t=2\tau_m$ 时，误差保持幅度振荡；再大则发散。即便稳定，跨过稳态的第一步也可能制造真实系统不存在的脉冲。若每步输入恒定，可将欧拉乘子换为 $e^{-\Delta t/\tau_m}$ 精确推进被动段；阈值若仍只在网格点检查，事件时间仍有误差。若关心精确时刻，需要定位步内越阈并在剩余时间重新积分。

## 最小可运行示例

保存为 `lif.py`，用 `python3 lif.py` 运行，无第三方依赖。

```python
from math import exp, log  # 解析解和精确阈值时间需要指数、对数。

def simulate(ri_mv, dt, drive_ms=30.0, total_ms=60.0):
    e_l, threshold, reset, tau = -70.0, -50.0, -65.0, 10.0  # mV、ms。
    v = e_l  # 初始在静息电位。
    samples, spikes = [(0.0, v)], []  # 分别保存电压样本和脉冲时刻。
    for k in range(round(total_ms / dt)):  # 示例选取能整除观测窗口的步长。
        t = k * dt  # 以整数步计算时间，避免反复累加的舍入误差。
        drive = ri_mv if t < drive_ms else 0.0  # 脉冲结束后关闭外加电流。
        candidate = v + (dt / tau) * (e_l + drive - v)  # 前向欧拉的候选电压。
        if candidate >= threshold:  # 只在步末检测，不做区间内插值。
            spikes.append((k + 1) * dt)  # 将脉冲记在该步末。
            v = reset  # 发放后重置；此版本不加不应期。
        else:
            v = candidate  # 未发放，保留按方程推进的候选电压。
        samples.append(((k + 1) * dt, v))  # 保存重置之后的电压样本。
    return samples, spikes  # 电压轨迹和事件日志应分开阅读。

weak_trace, weak_spikes = simulate(15.0, 1.0)  # 稳态 -55 mV，低于阈值。
print("weak spike count:", len(weak_spikes))  # 应为 0。
print(f"weak at 30/60 ms: {weak_trace[30][1]:.2f}, {weak_trace[60][1]:.2f} mV")
exact = 10.0 * log(3.0)  # RI=30 mV 时，从 -70 到 -50 mV 的精确首脉冲时间。
for dt in (1.0, 0.1):  # 比较两种步长下的首次发放。
    _, strong_spikes = simulate(30.0, dt)  # 输入足以越过阈值。
    print(f"dt={dt:g} ms, first spike={strong_spikes[0]:.2f} ms")
print(f"exact first spike={exact:.2f} ms")  # 基准约 10.99 ms。
assert not weak_spikes and weak_trace[-1][1] < weak_trace[30][1]  # 弱刺激无脉冲，撤掉后回落。
assert abs(weak_trace[-1][1] - (-70 + (weak_trace[30][1] + 70) * exp(-3))) < 0.2  # 与解析衰减吻合。
```

已在云端用 Python 实跑并通过代码中的两条断言。实际结果：弱刺激 0 次发放，30 ms 时约 −55.64 mV，60 ms 时回落到约 −69.39 mV；两组步长的首脉冲都为 11.00 ms，解析值约 10.99 ms。这里两组碰巧落在同一报点，不说明粗步长总和细步长一样准。

## 关联与常见踩坑

- **与 R-C 低通滤波的联系**：把输入看成一串短脉冲，不加入阈值与重置时，过去刺激的贡献按指数衰减。相同电荷若分散到很久以后，旧电荷的贡献就不如短时间集中输入。加入重置后，整个模型不再是线性系统，不能把两个带发放的模拟轨迹直接相加。可进一步从 RC 低通的阶跃响应理解时间常数。
- **别把达阈值和波形混为一谈**：例程存的是重置后的电压，所以峰可能在电压图上不明显；判断有没有发放应读事件日志。也别把确定性阈值和神经元真实的波形、概率性混成一套可解释参数。
- **别只看电压曲线像不像**：撤流后的指数衰减、弱电流不发放、强电流的首发时间是三个独立检验。比较发放率前，把步长减半，并用同样的输入、重置和不应期约定重跑。接近阈值时，判定精度比单看电压均方误差重要。
- **别混用电流单位**：例程参数是 $RI$，单位 mV。直接把 nA 数字填进去会改变稳态。若给的是电导而非电流，输入往往还依赖膜电位，不能直接沿用恒流的稳态公式。

## 三个自测题

**1.** 初始 $V=-60$ mV，静息为 $-70$ mV，$\tau_m=10$ ms，撤掉电流后 10 ms 的电压是多少？  
**解析：** 超过静息的 10 mV 变成 $10e^{-1}$ mV，所以约 $-66.32$ mV；膜电位本身不是乘 $e^{-1}$。

**2.** 取弱刺激的稳态 $-55$ mV，从 $-70$ mV 出发，把欧拉步长设成 $1.5\tau_m$，第一步会不会误触发 $-50$ mV 阈值？  
**解析：** 第一步加 $1.5\times15=22.5$ mV，得到 $-47.5$ mV，会误报。乘子 $-0.5$ 仍稳定，但稳定不等于单调，更不等于正确检测阈值。

**3.** 强刺激稳态 $-40$ mV、阈值 $-50$ mV、重置 $-65$ mV、$\tau_m=10$ ms。不应期为 2 ms 时，稳态频率是多少？  
**解析：** 从重置到阈值需 $10\log(25/10)\approx9.16$ ms，加不应期后为 $11.16$ ms，约 $89.6$ Hz。用最初的 $-70$ mV 会算成首次等待，而不是稳态间隔。

## 来源与延伸阅读

- [Neuromatch 官方教程：LIF Neuron Part I](https://compneuro.neuromatch.io/tutorials/W0D1_PythonWorkshop1/student/W0D1_Tutorial1.html)
- [Neuromatch 官方进阶：生物神经元模型中的 LIF](https://compneuro.neuromatch.io/tutorials/W2D4_BiologicalNeuronModels/student/W2D4_Tutorial1.html)，下一步比较不同恒流输入的发放率，再加噪声。
- [EPFL《Neuronal Dynamics》§1.3](https://neuronaldynamics.epfl.ch/online/Ch1.S3.html) 与 [§1.4 模型局限](https://neuronaldynamics.epfl.ch/online/Ch1.S4.html)，适合对照被动膜和脉冲响应。

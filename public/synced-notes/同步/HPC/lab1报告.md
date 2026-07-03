# lab1实验报告
## 实验准备

AI Agent 使用情况

  - 平台：Claude Code +deepseek v4-pro

  - 职能：指引实验步骤,排查编译错误(我直接让AI搜索课程链接然后让其根据实验内容指导我来完成实验)
### 环境
- 宿主机：
	- 操作系统：Windows11
	- 处理器：Intel(R) Core(TM) i9-14900HX   2.20 GHz
- Vmware workstation pro 25.0
- 虚拟机：
	- 操作系统：Debian GNU/Linux 13 (trixie)
	- 内核：Linux 6.12.90+deb13.1-amd64
	- 网络模式：NAT，静态IP
### 集群概况

| 节点       | 角色   | IP 地址          | CPU / 内存             | 主要服务                               |
| -------- | ---- | -------------- | -------------------- | ---------------------------------- |
| `node01` | 控制节点 | `192.168.5.10` | 2 vCPU / 2 GiB  <br> | NFS server, Slurm controller  <br> |
| `node02` | 计算节点 | `192.168.5.11` | 2 vCPU / 2 GiB  <br> | NFS client, Slurm compute  <br>    |
| `node03` | 计算节点 | `192.168.5.12` | 2 vCPU / 2 GiB  <br> | NFS client, Slurm compute  <br>    |
| `node04` | 计算节点 | `192.168.5.13` | 2 vCPU / 2 GiB  <br> | NFS client, Slurm compute  <br>    |
  
  - 主机名解析：/etc/hosts
  - NFS 共享目录：/cluster/shared
  - Slurm 分区：debug: node[02-04]

## 实验过程

### 一、任务一

#### 实验过程及结果

  - OpenMPI 5.0.10：./configure → make → make install，安装至 /usr/local
		  ![[Pasted image 20260602165808.png|312]]
  - BLAS 3.12.0：make 生成 blas_LINUX.a
		![[Pasted image 20260602170222.png|316]]
  - CBLAS：修改 Makefile.in 中 BLLIB 路径 + -fallow-argument-mismatch，生成 cblas_LINUX.a
		![[Pasted image 20260602171352.png|322]]
  - HPL 2.3：修改 Make.Linux_PII_FBLAS 中 MPdir/LAdir/LAlib/LINKER，make arch=Linux_PII_FBLAS
#### 一些错误or困难

1. Dns-nameservers
	初始时我设置的Dns服务器是`114.114.114.114`以及`8.8.8.8`，但是完全没有生效/即便生效了速度也异常慢，所以根本无法从**镜像源**下载一些内容。
	所以我直接将dns-nameserver设置为网关，让虚拟机利用物理机来解析域名

2. 低效率操作
	实验一开始我就直接克隆出了四台虚拟机，但是那时基本什么都没有配置，所以在实验过程中我需要 **重复性** 的操作这四个虚拟机，效率及其低下，有其是输入命令时耗时显著增加。
	实验过程中我使用了SSH来操作虚拟机，这样便于直接复制和粘贴到不通的终端中，提高了一些效率，但本身还是重复。
	现在想来，如果我先去配置和各种文件，最后再去克隆和微调再加上SSH效率绝对可以提高


### 二、任务二 NFS 配置

#### 实验步骤和结果速览

  - node01 作为 NFS server，导出 /cluster/shared，网段 192.168.5.0/24
  - node02~04 作为 NFS client，挂载至本地 /cluster/shared
  - 验证：node02 写入测试文件 → node01 读取到同一内容
![[Pasted image 20260602173836.png|500]]
  ![[Pasted image 20260602173913.png|490]]
  
### 三、任务三 Slurm 配置

#### 实验步骤和过程

  - 所有节点安装 MUNGE + Slurm
  - node01 生成并分发 MUNGE key → 所有节点验证 munge -n | unmunge
  - 编写 slurm.conf：3 计算节点，debug 分区
  - node01 启动 slurmctld，node02~04 启动 slurmd
  - 验证：sinfo 显示 3 节点 idle
	  ![[Pasted image 20260602193724.png|447]]
  
#### 错误

1. MUNGE直接scp失败
	问了AI之后想起来lab0中介绍的权限相关内容，我不能直接写key到目标机器的/etc/munge,所以我先`sudo cp` munge key到tmp，之后修改tmp的权限，之后传到目标的tmp,再在目标上修改`owner`，修改权限，写入到munge key
2. DNS SRV解析失败
	SlurmctldHost改用IP（192.168.5.10）之后就解决了，但是我现在追溯到的可能的原因是我的/etc/hosts/文件存在错误，我在host文件开头写了`127.0.1.1 node0X`,导致slurm解析控制节点node01是会得到错误的ip地址。

### 四、任务四 HPL 作业提交

#### 实验步骤及结果

  - HPL 可执行文件放入 /cluster/shared
  - 编写 sbatch 脚本：2 节点 × 2 任务 = 4 MPI 进程
 ![[Pasted image 20260602220639.png]]
  - HPL.dat 参数：N=1000, NB=128, P=2, Q=2
  - 结果：1.2127 Gflops，残差检测 PASSED
	![[Pasted image 20260602220833.png|450]]

#### 错误：

1. sbatch脚本中最初没有写带slots的hostfile
因而出现以下报错信息
	![[Pasted image 20260602221742.png|427]]
	修改：
	`scontrol show hostnames $SLURM_NODELIST | while read host; do echo "$host slots=2"; done > /tmp/hostfile`
	为每个host设置slots=2，确保需要的进程和实际分配的进程数是相等的。

## 实验心得体会

关于AI的使用，其实本次实验很大程度上是基于AI agent完成的，如果没有CC的指导，我肯定不可能按时完成本次实验，因为这些内容我基本不了解，实验指导部分需要详细学习，掌握各种命令也需要很长时间。

但是AI给我的指导多时候并不一定是最优的，我必然需要一个整体的认知，才能更加高效的使用AI工具（否则就会一味听信AI指导导致我一开始在什么都没有配置的情况下就克隆了虚拟机）。

在具体实验内容上，我感觉收益还是很大的，例如lab 0中了解到的SSH，权限等相关知识第一次应用和复盘，基本明白了具体的应用过程。此外，在学习实验指导的过程中也促使我产生很多问题（如非对称加密），之后借助AI解决这些问题的过程中也让我真正了解了这一原理。
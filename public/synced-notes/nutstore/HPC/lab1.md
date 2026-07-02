```yaml 
--- 
title: "在 Obsidian 中使用 Pandoc" 
author: "你的名字" 
date: "2026-06-11" 
titlepage: true 
titlepage-color: "0B4C5F" 
titlepage-text-color: "FFFFFF" 
toc: true 
toc-own-page: true 
---
```
#### 错误1，运行时忘记加 with-no-install
导致angband总是会去其他地方找寻文件

	make clean //清除错误的编译文件
	./configure --with-no-install//重新编译运行
	make
	./src/angband

`sudo nano /etc/network/interface`之后修改dhcp为static并设置ip,netmask,gateway
dns-nameservers

| 节点       | 角色   | IP 地址          | CPU / 内存             | 主要服务                               |
| -------- | ---- | -------------- | -------------------- | ---------------------------------- |
| `node01` | 控制节点 | `192.168.5.10` | 2 vCPU / 2 GiB  <br> | NFS server, Slurm controller  <br> |
| `node02` | 计算节点 | `192.168.5.11` | 2 vCPU / 2 GiB  <br> | NFS client, Slurm compute  <br>    |
| `node03` | 计算节点 | `192.168.5.12` | 2 vCPU / 2 GiB  <br> | NFS client, Slurm compute  <br>    |
| `node04` | 计算节点 | `192.168.5.13` | 2 vCPU / 2 GiB  <br> | NFS client, Slurm compute  <br>    |

		错误：node02 ip配置成了1.11，导致ping不了
		
		
+ MPI安装成功
		
![[Pasted image 20260602165808.png]]

+ blas的.a文件

 ![[Pasted image 20260602170222.png]]

修改文件makefile 

	FFLAGS = -O3  -fallow-argument-mismatch
	BLLIB = /path/to/BLAS-3.12.0/blas_LINUX.a
编译文件![[Pasted image 20260602171352.png]]



---
![[Pasted image 20260602172348.png]]

## NFS 
- 写入
![[Pasted image 20260602173836.png]]
- 读取
![[Pasted image 20260602173913.png]]


### slurm

![[Pasted image 20260602193724.png]]

![[Pasted image 20260602195839.png]]
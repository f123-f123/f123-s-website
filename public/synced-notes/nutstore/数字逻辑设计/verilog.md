# 二
## 数据结构类型
### wire
wire 表示硬件单元之间的物理连线，由其连接的输出端连续驱动
### reg
reg寄存器表示存储单元，它会保持数据原有的值，直到被改写
> 在always块中，reg可能综合成边沿触发器，在组合逻辑中被综合成wire型变量

### 向量
位宽大于时，wire 和reg可以声明为向量形式
>reg [3:0] counter;
>wire[32-1:0] data;

1. **向量的某一位或若干相邻位置可以作为其他逻辑使用**

```verilog
wire [9:0] data_low = data[0:9];
addr_temp[3:2] = addr[8:7] + 1'b1;
```

2. **Verilog 支持可变的向量域选择**
```verilog
reg [31:0]     data1 ;
reg [7:0]      byte1 [3:0];
integer j ;
always@* begin
    for (j=0; j<=3;j=j+1) begin
        byte1[j] = data1[(j+1)*8-1 : j*8]; 
        //把data1[7:0]…data1[31:24]依次赋值给byte1[0][7:0]…byte[3][7:0]
    end
end
```

3. **Verillog 还支持指定 bit 位后固定位宽的向量域选择访问。**

- **[bit+: width]** : 从起始 bit 位开始递增，位宽为 width。
- **[bit-: width]** : 从起始 bit 位开始递减，位宽为 width。

```verilog
//下面 2 种赋值是等效的
A = data1[31-: 8] ;
A = data1[31:24] ;

//下面 2 种赋值是等效的
B = data1[0+ : 8] ;
B = data1[0:7] ;
```

4. **对信号重新进行组合成新的向量时，需要借助大括号。**
```verilog
wire [31:0]    temp1, temp2 ;
assign temp1 = {byte1[0][7:0], data1[31:8]};  //数据拼接
assign temp2 = {32{1'b0}};  //赋值32位的数值0
```

### 整数，实数，时间寄存器变量

整数(integer)，实数(real)，时间(time)等数据类型实际也属于寄存器类型。

## 表达式
[2.4 Verilog 表达式 | 菜鸟教程](https://www.runoob.com/w3cnote/verilog-expression.html)

## 编译
 ```verilog
 `timescale      time_unit / time_precision
 ```


# 三
## 赋值
**方式**：
- **连续赋值** assign 用于对wire类型的变量进行赋值
```verilog
assign     LHS_target = RHS_expression  ；
```
- **定义时赋值**
```verilog
wire      A, B ;
wire      Cout = A & B ;
```
**阻塞赋值(=)和非阻塞赋值（<=）**

### 时延
```verilog
//普通时延，A&B计算结果延时10个时间单位赋值给Z
wire Z, A, B ;
assign #10    Z = A & B ;
————————————
//隐式时延，声明一个wire型变量时对其进行包含一定时延的连续赋值。
wire A, B;
wire #10        Z = A & B;
————————————————
//声明时延，声明一个wire型变量是指定一个时延。因此对该变量所有的连续赋值都会被推迟到指定的时间。除非门级建模中，一般不推荐使用此类方法建模。
wire A, B;
wire #10 Z ;
assign           Z =A & B
>
```


# 四
## 4.1 过程结构

initial 和always代码块之间的代码都是 **顺序执行的**，非阻塞赋值除外
#### initial
 **initial**块内包含多个语句，需要使用关键字 **begin** 和 **end** 组成一个块语句。
 
 
#### always
always与initial语句相反，重复执行
// 多用于仿真时钟的产生，信号行为的检测
阻塞赋值与非阻塞赋值，通常always **组合逻辑块** 中使用 **阻塞赋值**， **时序逻辑块**中多用**非阻塞赋值**

阻塞赋值使用`=`而非阻塞赋值使用`<=`
## 4.4 Verilog 语句块
### 顺序块
**按照顺序执行**  _非阻塞赋值除外_
`begin`
`end`
### 并行块
**语句并行执行，即便是阻塞赋值也是并行执行**
``fork``
``join``

### 嵌套使用顺序和并行
``timescale      1ns/1ns
 
module test ;
```verilog 
    reg [3:0]   ai_sequen2, bi_sequen2 ;
    reg [3:0]   ai_paral2,  bi_paral2 ;
    initial begin
        ai_sequen2         = 4'd5 ;    //at 0ns
        fork
            #10 ai_paral2          = 4'd5 ;    //at 10ns
            #15 bi_paral2          = 4'd8 ;    //at 15ns
        join
        #20 bi_sequen2      = 4'd8 ;    //at 35ns
    end
 
endmodule
```

### 命令模块
```verilog
`timescale 1ns/1ns
 
module test;
 
    initial begin: runoob   //命名模块名字为runoob，分号不能少
        integer    i ;       //此变量可以通过test.runoob.i 被其他模块使用
        i = 0 ;
        forever begin
            #10 i = i + 10 ;       
        end
    end
 
    reg stop_flag ;
    initial stop_flag = 1'b0 ;
    always begin : detect_stop
        if ( test.runoob.i == 100) begin //i累加10次，即100ns时停止仿真
            $display("Now you can stop the simulation!!!");
            stop_flag = 1'b1 ;
        end
        #10 ;
    end
 
endmodule
```

### 4.5&&4.6分支语句
#### 条件语句
_if -else_
如果语句中只有一条语句可以不使用`begin` ,`end`
但有多条语句则必须使用`begin`,`end`
### 多路分支语句
_case_ _endcase_
```verilog
case(case_expr)
    condition1     :             true_statement1 ;
    condition2     :             true_statement2 ;
    ……
    default        :             default_statement ;
endcase
```

- case语句可以嵌套使用
- case 语句中的条件选项表单式不必都是常量，也可以是 x 值或 z 值。
- 当多个条件选项下需要执行相同的语句时，多个条件选项可以用逗号分开，放在同一个语句块的候选项中。
```verilog
case(sel)
    2'b00:   sout_t = p0 ;
    2'b01:   sout_t = p1 ;
    2'b10:   sout_t = p2 ;
    2'b11:     sout_t = p3 ;
    2'bx0, 2'bx1, 2'bxz, 2'bxx, 2'b0x, 2'b1x, 2'bzx :
        sout_t = 2'bxx ;
    2'bz0, 2'bz1, 2'bzz, 2'b0z, 2'b1z :
        sout_t = 2'bzz ;
    default:  $display("Unexpected input control!!!");
endcase
```

**_casex/casez_**
>casex、 casez 语句是 case 语句的变形，用来表示条件选项中的无关项。
>casex 用 "x" 来表示无关值，casez 用问号 "?" 来表示无关值。
>两者的实现的功能是完全一致的，语法与 case 语句也完全一致。
>但是 casex、casez 一般是不可综合的，多用于仿真。

### 4.7循环语句

`while` `for` `repeat` `forever`

**while**
```verilog
while (condition) begin
    …
end
```

**for**

```verilog
for(initial_assignment; condition ; step_assignment)  begin
    …
end
```

**repeat固定次数循环**
```verilog
repeat (loop_times) begin
    …
end
```

>	repeat 循环的次数必须是一个常量、变量或信号。如果循环次数是变量信号，则<font color="#245bdb">循环次数是开始执行 repeat</font> 循环时变量信号的值。

**forever永久循环**
```verilog
forever begin
    …
end
```

>	系统函数 $finish 可退出 forever。

### 过程连续赋值
`deassign` `force` `release`
#### assign-deassign
对象只能是 <font color="#00b050">reg</font>

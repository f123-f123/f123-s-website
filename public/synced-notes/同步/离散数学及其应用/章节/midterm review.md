Midterm Review

“关键词自检中*表示了解即可”

Chapter 1

**本章小结:** Sec1.1~Sec1.5概念繁多,判断题、填空题考频都很高,要注意概念间的区分;Sec1.6则有概率出大题,尤其要注意rules of inference的书写格式。作业情况反映出以下问题,1对consistent、satisfiable概念混淆,2 证明logically equivalent过于复杂,没有找到尽可能简单的切入口,3对量词的顺序,以及和→的使用分析不清,4 在rule of inference的书写格式上存在问题,以上问题需要留意一下。

**关键词自检:** Proposition, Logical Operators. Truth Table, Precedence of Logical Operators, Bitwise Operations, Consistent, Satisfiable, Tautology. Logical Equivalence, Predicate, Quantifiers, Bound Variable, Free Variable, De Morgan's Laws for Quantifiers, Nested Quantifiers, Functionally Complete, CNF/DNF, Full CNF/DNF, PNF, Valid Argument, Rules of Inference, Fallacies

**1.** The proposition $((p\rightarrow q)\wedge\neg p)\rightarrow\neg q$ is a tautology () True or False **Solution:** False Hence, it can't be tautology.

$$((p\rightarrow q)\wedge\neg p)\rightarrow\neg q$$

$$\equiv\neg((\neg p\vee q)\wedge\neg p)\vee\neg q$$

$$\equiv p\vee\neg q$$

**2.** The following system specifications are consistent. () True or False

- Whenever the system software is being upgraded, users cannot access the file system
    
- If users can access the file system, then they can save new files.
    
- If users cannot save new files, then the system software is not being upgraded.
    

**Solution:** True The easiest example is making every hypothesis false, then the three statement are all true.

**3.** The proposition p q is true when both p and q are false, and it is false otherwise. Then $p\oplus q$ can be represented as $[(p\perp p\perp q)\perp(q\perp q\perp p)]\perp[(p\perp p\perp q)\perp(q\perp q\perp p)]$ (0) True or False **Solution:** True We know that $p\vee q\equiv\neg p\wedge\neg q$ and $p\triangleleft p=-p$. So we can get

$$[(p\perp p\perp q)\perp(q\perp q\perp p)]\perp[(p\perp p\perp q)\perp(q\perp q\perp p)]$$

$$\equiv\neg[\neg(p\vee p\vee q)\wedge\neg(q\vee q\vee p)]$$
$$\equiv(p\vee p\vee q)\vee(q\vee q\vee p)$$
$$\equiv(\neg p+q)\vee(\neg q+p)$$
$$\equiv(p\wedge\neg q)\vee(q\wedge\neg p)$$
$$\equiv p\oplus q$$

**4.** The formulas $\forall xP(x)\wedge\exists xQ(x)$ and $\forall x\exists y(P(x)\wedge Q(y))$ are logically equivalent. () True or False **Solution:** True $\forall x\exists y(P(x)\wedge Q(y))$ is the prenex normal form of $\forall xP(x)\wedge\exists xQ(x)$. Definitely, they are logically equivalent.

**5.** Let $P(x)$ $Q(x)$ be two predicates, then $\forall x(P(x)\vee Q(x))\Leftrightarrow\forall xP(x)\vee\forall xQ(x)$ () True or False **Solution:** False Let $P(x)$ be the statement that x is an odd number. Let $Q(x)$ be the statement that x is an even number. Assume the domain is all integers. Then $\forall x(P(x)\vee Q(x))$ is always true, while $\forall xP(x)\vee\forall xQ(x)$ is always false. Hence, they are not logically equivalent.

**6.** Let $P(x)$ $Q(x)$ be two predicates, then $\forall xP(x)\rightarrow\exists yQ(y)\Leftrightarrow\forall x\exists y(P(x)\rightarrow Q(y))$ () True or False **Solution:** False

$$\forall xP(x)\rightarrow\exists yQ(y)$$
$$\equiv\neg\forall xP(x)\vee\exists yQ(y)$$
$$\equiv\exists x\neg P(x)\vee\exists yQ(y)$$
$$\equiv\exists x\exists y(\neg P(x)\vee Q(y))$$
$$\equiv\exists x\exists y(P(x)\rightarrow Q(y))$$

**7.** The full DNF of $(p\wedge q)\vee(r\wedge q)\vee\neg p$ is: **Solution:**

$$(\neg p\wedge\neg q\wedge\neg r)\vee(\neg p\wedge\neg q\wedge r)\vee(\neg p\wedge q\wedge\neg r)\vee(\neg p\wedge q\wedge r)\vee(p\wedge q\wedge\neg r)\vee(p\wedge q\wedge r)$$

I highly recommend that everyone remember a formula called simplification law: $(\neg p\wedge q)\vee p\equiv p\vee q$ and $(\neg p\vee q)\wedge p\equiv p\wedge q$(但由于这是一个二级结论,在考试的大题中直接用可能会被算作跳步骤,而这个公式的本质就是分配律,所以在大题里建议用分配律多写一步中间过程,$(\neg p\wedge q)\vee p\equiv(\neg p\vee p)\wedge(p\vee q)\equiv p\vee q)$ So using this formula, we'll get

$$(p\wedge q)\vee(r\wedge q)\vee\neg p$$

$$\equiv\neg p\vee(p\wedge q)\vee(r\wedge q)$$

$$\equiv\neg p\vee q\vee(r\wedge q)$$

$$\equiv\neg p\vee q(absorption~law)$$

$$\equiv(\neg p\wedge q\wedge r)\vee(\neg p\wedge\neg q\wedge r)\vee(\neg p\wedge q\wedge\neg r)$$

$$\vee(\neg p\wedge\neg q\wedge\neg r)\vee(p\wedge q\wedge r)\vee(p\wedge q\wedge\neg r)$$

In addition, the second step from the bottom can be also converted into $(\neg p\vee q\vee r)\wedge(\neg p\vee q\vee\neg r).$ (binary code: 100 and 101) Through the way of encoding in binary. we can easily find the DNF is since $(\neg p\wedge\neg q\wedge\neg r)\vee(\neg p\wedge\neg q\wedge r)\vee(\neg p\wedge q\wedge\neg r)\vee(\neg p\wedge q\wedge r)\vee(p\wedge q\wedge\neg r)\vee(p\wedge q\wedge r)$ the rest binary code is 000, 001,010,011,110,111(这个方法同样也只适用于小题,大题不能这样写)

**8.** Use quantifiers and predicates express the fact that $lim_{x\rightarrow a}f(x)=L$ **Solution:**

$$\forall\epsilon>0\exists\delta>0\forall x(0<|x-a|<\delta\rightarrow|f(x)-L|<\epsilon)$$

**9.** The Prenex Normal Form of $\forall x(\exists yR(x,y)\wedge\forall y\neg S(x,y)\rightarrow\neg(\exists yR(x,y)\wedge P))$ is: **Solution:** Step1: Eliminate and from the expression ( (yR(x, y)^vy-S(x,y)) (3yR(x, y)^P)) Step2: Move the negations inwards $\forall x(\forall y\neg R(x,y)\vee\exists yS(x,y)\vee\forall y\neg R(x,y)\vee\neg P)$ Step3: Rename the variables $\forall x(\forall y\neg R(x,y)\vee\exists zS(x,z)\vee\forall w\neg R(x,w)\vee\neg P)$ Step4: Move all quantifiers to the front $\forall x\forall y\exists z\forall w(\neg R(x,y)\vee S(x,z)\vee\neg R(x,w)\vee\neg P)$

**10.** Consider the following argument: a) She is a Math Major or a Computer Science Major b) If she does not know discrete math, she is not a Math Major. c) If she knows discrete math, she is smart. d) She is not a Computer Science Major. Therefore, she is smart. Let p:"She is a Math Major"; q:"She is a Computer Science Major": r:"She knows discrete math"; s:"She is smart" (1) Write the formal form of the above argument (2) Determine whether this argument is valid and justify your answer

**Solution:** (1)

$$p\vee q$$

$$\neg r\rightarrow\neg p$$

$$r\rightarrow s$$

$$\frac{\neg q}{\therefore s}$$

(2) valid. We can prove by rules of inference

|**Step**|**Justification**|
|---|---|
|1. $p\vee q$|premise|
|2. $\neg r\rightarrow\neg p$|premise|
|3. $r\rightarrow s$|premise|
|4. q|premise|
|5. p|by 1, 4|
|6. r|by 2, 5|
|7. S|by 3, 6|

**11.** Using rules of inference to show that if true, then $\forall x(R(x)\wedge S(x))$ is true. **Solution:** $\forall x(P(x)\rightarrow(Q(x)\wedge S(x)))$ and $\forall x(P(x)\wedge R(x))$ are

|**Step**|**Justification**|
|---|---|
|1. $\forall x(P(x)\rightarrow(Q(x)\wedge S(x)))$|premise|
|2. $\forall x(P(x)\wedge R(x))$|premise|
|3. $P(a)\wedge R(a)$|by 2|
|4. P(a)|by 3|
|5. $Q(a)\wedge S(a)$|by 1, 4|
|6. R(a)|by 3|
|7. S(a)|by 5|
|8. $R(a)\wedge S(a)$|by 6, 7|
|9. $\forall x(R(x)\wedge S(x))$|by 8|

**12.** Show that $((p\vee q)\wedge\neg p)\rightarrow q$ is a tautology. **Solution:**

$$((p\vee q)\wedge\neg p)\rightarrow q$$

$$\equiv(\neg p\wedge q)\rightarrow q$$

$$\equiv\neg(\neg p\wedge q)\vee q$$

$$\equiv p\vee\neg q\vee q$$

$$\equiv T$$

It confirms how powerful the simplification law is again.

---

Chapter 2

**本章小结:** 本章在判断题、填空题考察率极高,Sec2.5也有大概率会出大题。作业情况反映出以下问题,1不知道Cartesian Product的定义,2使用slide上没有提到过的,尚未证明的Set Identity, 3对Membership Table的定义不清楚,4对于1-1, onto, 1-1 correspondence这三个概念有所混淆,5在不确定逆函数是否存在的条件下就使用逆函数,6在不明确集合是否可数的情况下,就假设集合可以表示为${a_{1},a_{2},...}$.7不清楚如何去证明两个集合等势。这些易错点都需要注意一下,另外Cantor Diagonalization这个证明方法一定要掌握,它是证明一个集合不可数很好用的工具。

**关键词自检:** Set(无序性), Venn Diagram, Relations between Two Sets, Cardinality, Power Set, Cartesian Product, Set Operations, Set Identities, Membership Table, Computer Representation of Set, Function, Domain/Codomain, Image of S. Graph of Function, 1-1/Injection, Onto/Surjection, 1-1 Correspondence/Bijection, Monotonic, Inverse, Compositions of Functions, Floor/Ceiling Function, Countable/Uncountable, $\aleph_{0}$ Properties of Countable Sets, Cantor Diagonalization, $\aleph_{1}$, Schroder-Bernstein Theorem

**1.** There are two sets A and B, such that both $A\subseteq B$ and $A\in B$ () True or False

**Solution:** True Let A be and B be {0}. Then we have $A\subseteq B$ and $A\in B$

**2.** Let A, B, C and D be arbitrary sets, then False **Solution:** False $(A\cup B)\times(C\cup D)=(A\times C)\cup(B\times D)\emptyset$ True or Assume A, B, C and D are disjoint with each other. Consider ( , y) where $x\in A$ and $y\in D$, then $(x,y)\in(A\cup B)\times(C\cup D)$ while $(x,y)\notin(A\times C)\cup(B\times D)$

**3.** $A\oplus A=A$ ( is the symmetric difference of two sets.) () True or False **Solution:** False $A\oplus B=A\cup B-A\cap B$ so $A\oplus A=A-A=\emptyset$

**4.** Suppose $A=\{a,b,c\}$, then $\{\{a\}\}\subset P(A)$. $(P(S)$ is the power set of S) () True or False

**Solution:** True $\{\{a\}\}$ has only one element {a} and it is a subset of A, namely, $\{a\}\in P(A)$. So $\{\{a\}\}\subset P(A)$

**5.** Let A, B be any sets, and if $A\notin B$, then $P(A)\notin P(B)$. Where $P(S)$ is the power set of S. () True or False **Solution:** True Assume $P(A)\in P(B)$. It implies that $P(A)\subseteq B$ Because $A\in P(A)$, then we have $A\in B$ which contradicts hypothesis. Therefore, the statement is true.

**6.** Let A, B and C be arbitrary sets. If $P(A)\oplus P(C)=P(B)\oplus P(C)$, then $A=B$ where denotes symmetric difference. () True or False **Solution:** True If $x\in A$, then there are two cases. **Case 1:** $x\in C$ Then we have $\{x\}\in P(A)$ and $\{x\}\in P(C)$ So $\{x\}\notin P(A)\oplus P(C)$, as well as, $\{x\}\notin P(B)\oplus P(C)$. Hence, since $\{x\}\in P(C)$ we have $\{x\}\in P(B)$ which implies $x\in B$ **Case 2:** $x\notin C$ Then we have $\{x\}\in P(A)$ and $\{x\}\notin P(C)$. So $\{x\}\in P(A)\oplus P(C)$, as well as, $\{x\}\in P(B)\oplus P(C)$ Hence, since $\{x\}\notin P(C)$ we have $\{x\}\in P(B)$ which implies $x\in B$ Therefore, from $x\in A$ we can deduce that $x\in B$ And conversely, we can get a similar conclusion. $x\in A\Leftrightarrow x\in B$ follows that $A=B$

**7.** Let f be a function from the set A to the set B, let S and T be subsets of A, then $f(S\cap T)=f(S)\cap f(T)$ () True or False **Solution:** False Give a counter-example as $S=\{1,2\}$ and $T=\{1,3\}$ where $f(2)=f(3)\ne f(1).$ Then, $f(S\cap T)=f(1)$ while $f(S)\cap f(T)=\{f(1),f(2)\}$

**8.** Let R be the set of real numbers. Then | $|R|=|R\times R|0$ True or False

**Solution:** True We have known that $|R|=|(0,1)$ . So we only need to show that $|(0,1)|=|(0,1)|\times|(0,1)|$ (1) construct a 1-1 function from | (0,1) | to | (0,1) | | (0,1) | It is easy to construct that $f(x)=(x,x)$. (2) construct a 1-1 function from $|(0,1)|\times|(0,1)|$ to | (0,1) | For any real number pair ( , y), where $x,y\in(0,1)$. We can construct a real number r in the following way: e.g.

$$x=0.234...$$

$$r=0.253847...$$

$$y=0.587...$$

However, since $0.5=0.4\overline{9}$ may causes that the same pairs map into different real numbers, we have to regulate that finite decimal number must be represented as the infinite decimal form to avoid ambiguity.

**9.** The set of all sequences composed of non-negative integers is countable infinite.() True or False **Solution:** False If the set which denotes S is countable infinite, then there exists a bijection from $\mathbb{N}^{+}$ to S. Namely, we can list S as follows:

$$A_{1}:a_{1,1},a_{1,2},a_{1,3},a_{1,4},...$$

$$A_{2}:a_{2,1},a_{2,2},a_{2,3},a_{2,4},...$$

$$A_{3}:a_{3,1},a_{3,2},a_{3,3},a_{3,4},...$$

$$A_{4}:a_{4,1},a_{4,2},a_{4,3},a_{4,4},...$$

Considering a sequence $A^{\prime}$ with $a_{n}^{\prime}=a_{n,n}+1$ it belongs to S while it doesn't appear in such a list. The contradiction indicates S is uncountable infinite.

**10.** The set of all finite subsets of the set of positive integers is an uncountable set. () True or False **Solution:** False For a given finite subset, we can denote it as binary string(It's different from infinite subset). So in this way, we construct a bijection from the set to N

**11.** Let $A=\{2,3,4\}$, $B=\{1,2\}$, $C=\{4,5,6\}$. The result of $(A\oplus B)\oplus(B\oplus C)$ will be **Solution:** {2,3,5,6} Where is the symmetric difference of two sets. $A\oplus B=\{1,3,4\}$ and $B\oplus C=\{1,2,4,5,6\}$. So $(A\oplus B)\oplus(B\oplus C)=\{2,3,5,6\}$

**12.** The power set of {0, {0}} is **Solution:** $\{\emptyset,\{\emptyset\},\{\{\emptyset\}\},\{\emptyset,\{\emptyset\}\}\}$

**13.** Suppose $g:A\rightarrow B$ and $f:B\rightarrow C$ where $A=\{1,2,3,4\}$, $B=\{a,b,c\}$, $C=\{2,6,10\}$, and f and g are defined by $g=(1,b),(2,a),(3,a),(4,b)$ and $f=(a,10),(b,7),(c,2)$ $f\circ g=$ **Solution:** $\{(1,7),(2,10),(3,10),(4,7)\}$

**14.** Let A and B be sets in a finite universe set U. List the following in order of increasing size. a) $|A|.|A\cup B|.|A\cap B|.|U|.|\emptyset|$ b) $|A-B|.|A\oplus B|,|A|+|B|,|A\cup B|,|\emptyset|$ **Solution:** a) $|\emptyset|.|A\cap B|.|A|.|A\cup B|.|U|$ b) $|\emptyset|.|A-B|,|A\oplus B|,|A\cup B|,|A|+|B|$

**15.** Suppose that A, B, C, and D are sets. Prove or disprove that. a) $(A-B)-C=(A-C)-B$ b) $(A-B)-(C-D)=(A-C)-(B-D)$ **Solution:** a) It is true. **Method 1:**

$$(A-B)-C$$

$$=(A\cap\overline{B})\cap\overline{C}$$

$$=(A\cap\overline{C})\cap\overline{B}$$

$$=(A-C)-B$$

**Method 2:** If $x\in(A-B)-C$. then $x\in(A-B)$ and $x\notin C$ , namely, $x\in A$ and $x\notin B$ and $x\notin C.$ So $x\in(A-C)$ and $x\notin B$ that is, $x\in(A-C)-B$ Conversely, it still holds. Therefore, $(A-B)-C=(A-C)-B$ b) It's false. Let $A=B=\{a,b\}$, $C=\{a\}$. $D=\{b\}$. Then LHS is (0, while RHS is {b}, they are not equivalent.

**16.** Prove that if m is a positive integer and is a real number, then $\lfloor mx\rfloor=\lfloor x\rfloor+\lfloor x+\frac{1}{m}\rfloor+\lfloor x+\frac{2}{m}\rfloor+\cdot\cdot\cdot+\lfloor x+\frac{m-1}{m}\rfloor$ **Solution:** Let $x=n+\frac{r}{m}+\epsilon.$ where n is an integer, r is a nonnegative integer less than m, and e is a real number with $0\le\epsilon<\frac{1}{m}$ Then the LHS is $\lfloor nm+r+m\epsilon\rfloor=nm+r$ On the right hand side, the terms from $\lfloor x\rfloor$ to are all n, while the terms from $\lfloor x+\frac{m-r}{m}\rfloor$ to $\lfloor x+\frac{m-1}{m}\rfloor$ are all $n+1$ So the RHS is $(m-r)\times n+r\times(n+1)=mn+r.$ Therefore, $\lfloor x+\frac{m-r-1}{m}\rfloor$ LHS RHS.

**17.** Prove that the two sets of real numbers (0,1) and $[a,b)=\{x\in\mathbb{R}|a\le x<b\}$ have the same cardinality. **Solution:** a) Construct a 1-1 function from (0,1) to \[a, b) Construct $f(x)=a+x(b-a)$. Then, we can deduce that $|(0,1)|\le|[a,b)|$ b) Construct a $1-1$ function from  \[a,b) to (0,1) Construct $f(x)=\frac{0.5}{b-a}(x-a)+0.5.$ Then, we can deduce that $|(0,1)|\ge|[a,b)|$ Therefore, the two sets have the same cardinality.

---

Chapter 3

**本章小结:** 这章主要就是在判断题和填空题里简单考察一下复杂度的计算和比较,需要注意的就是复杂度排序时,是从简单到复杂还是从复杂到简单。另外还是建议简单过一下复杂度的证明,不然万一大题考到了,可能不知道怎么去写

**关键词自检:** Algorithm, Properties of Algorithms*, Computational Complexity, Comparison of Complexity

**1.** $G(n)=n^{2}log~log~n+n^{3}$ is $O(n^{2}log~log~n).$ () True or False **Solution:** False No matter how many layers of logn are nested, $n^{3}$ always dominates since it has higher degree.

**2.** $\Sigma_{j=1}^{n}(j^{3}+j)$ is $O(n^{3}).()$ True or False **Solution:** False We know that $\Sigma_{j=1}^{n}j^{3}=\frac{n^{2}(n+1)^{2}}{4}$ So the formula is $O(n^{4})$ not $O(n^{3})$.

**3.** Arrange the functions $e^{n}$, $n^{\pi}$, $(log~n)^{2}$, $\sqrt{n}log~log~n$, n!, $n^{n}$ and $n^{100}+n$ in a list so that each function is big-O of the next function. **Solution:** $(log~n)^{2}.\sqrt{n}log~log~n,n^{\pi},n^{100}+n,e^{n},n!,n^{n}$ A is big-O of B means A has lower complexity than B. Don't get it backwards!

---

Chapter 5

**本章小结:** 感觉这章考察频率不高,一般是作为证明工具配合其他章节进行证明,注意一下书写的规范性就好。另外有同学在作业里误认为简单多边形一定存在一条内对角线可以将这个多边形分成一个三角形和一个多边形,这是一个谬误,实际上定理只能确定存在一条内对角线,但不能确定它是如何分割多边形的。

**关键词自检:** Mathematical Induction, Well-Ordering Property, Strong Induction, Recursive Definition, Structural Induction

**1.** If $\forall k\ge n_{0}(P(n_{0})\wedge P(n_{0}+1)\wedge\cdot\cdot\cdot\wedge P(k)\rightarrow P(k+1)).$ then $\forall n\ge n_{0}(P(n)).()$ True or False **Solution:** False For strong induction, it lacks of basic step $P(n_{0})$.

**2.** if $A_{1},A_{2},...,A_{n}$ and B are sets, then (A1-B) U (A2-B) UU (AnB) = (A₁ U A₂ U.UA) B. () True or False **Solution:** True Let $P(n)$ denote $(A_{1}-B)\cup(A_{2}-B)\cup\cdot\cdot\cdot\cup(A_{n}-B)=(A_{1}\cup A_{2}\cup\cdot\cdot\cdot\cup A_{n})-B$ Basic step: For $P(1)$, it's obviously true. Inductive step: When $n=k$, assume $P(n)$ is true. Then when $n=k+1:$ The LHS of $P(n)$ is $(A_{1}-B)\cup(A_{2}-B)\cup\cdot\cdot\cdot\cup(A_{k}-B)\cup(A_{k+1}-B)=((A_{1}\cup A_{2}\cup\cdot\cdot\cdot\cup A_{k})-B)\cup(A_{k+1}-B)$ $$\begin{align}


&((A_{1}\cup A_{2}\cup\cdot\cdot\cdot\cup A_{k})\cap\overline{B})\cup(A_{k+1}\cap\overline{B})=(A_{1}\cup A_{2}\cup\cdot\cdot\cdot\cup A_{k+1})\cap\overline{B}(by~distributiwe~law)
 \\
&It's equvalent to the RHS of P(n)\end{align}
$$

**3.** Show that $[(p_{1}\rightarrow p_{2})\wedge(p_{2}\rightarrow p_{3})\wedge\cdot\cdot\cdot\wedge(p_{n-1}\rightarrow p_{n})]\rightarrow[(p_{1}\wedge p_{2}\wedge\cdot\cdot\cdot\wedge p_{n-1})\rightarrow p_{n}]$ is a tautology whenever $p_{1},p_{2},...,p_{n}$ are propositions, where $n\ge2()$ True or False **Solution:** True The method is similar to that of question 2.

**4.** Let $P(n)$ be the statement that a postage of n cents can be formed using just 4-cent stamps and 7-cent stamps. Show that $P(n)$ is true for all integers $n\ge18$ **Solution:** Basic Step: For $18=4+7*2$ $19=4*3+7$, $20=4*5$ $21=3*7$ P(18), P(19), P(20), $P(21)$ are all true. Inductive Step: Assume that $P(j)$ is true for all positive integers j with $18\le j\le k,$ where $k\ge21$ Show that $P(k+1)$ is true under the assumption. $P(k-3)$ holds since $18\le k-3<k$ So we can represent $k-3$ as $m*4+n*7$ Therefore, $k+1$ can be represented as $(m+1)*4+n*7$, which indicates $P(k+1)$ is true. In conclusion, $P(n)$ is true for all integers $n\ge18$.

**5.** Use strong induction to show that if a simple polygon with at least four sides is triangulated, then at least two of the triangles in the triangulation have two sides that border the exterior of the polygon. **Solution:** Let $P(n)$ be the statement that if a simple polygon with n sides is triangulated, then at least two of the triangles in the triangulation have two sides that border the exterior of the polygon. Basic Step: $P(4)$ holds since any interior diagonal can divide the polygon into two triangles whose two sides just border the exterior of the polygon. Inductive Step: Assume that $P(j)$ is true for all positive integer j with $4\le j\le k$, where $k\ge4$. Show that $P(k+1)$ is true under the assumption. We know there must be an interior diagonal in the polygon that divides the polygon into two polygon with sides and s sides, where $k+1=r+s-2$. Then there are two cases: **Case 1:** if $r=3$ ors $s=3$ In this case, the triangle naturally provides two sides that border the exterior of the original polygon. For the other polygon, using the hypothesis we know that there are at least two of the triangles in the triangulation have two sides that border the exterior of this polygon, and only one side doesn't belong to the original polygon. Hence, there is still a triangle meeting the requirement. It follows that $P(k+1)$ holds. **Case 2:** if $r>3$ and $s>3$ Similar to case1, the two polygons can separately provide a triangle meeting the requirement. It follows that $P(k+1)$ holds. Therefore, $P(n)$ is true for all integers $n\ge4$

**6.** Show that we can prove that $P(n,k)$ is true for all pairs of positive integers n and k if we show $P(1,1)$ is true and $P(n,k)\rightarrow[P(n+1,k)\wedge P(n,k+1)]$ is true for all positive integers n and k. **Solution:** Assume there exists a pair of n and k such that $P(n,k)$ is false. If $n>1$, then by $P(n,k)\rightarrow[P(n+1,k)\wedge P(n,k+1)]$, we can infer that $P(n-1,k)$ is false. Recursively, we finally know that $P(1,k)$ is false. Similarly, if $k>1$, then we can infer that $P(1,k-1)$ is false. Recursively, we finally know that $P(1,1)$ is false, which causes contradiction. Therefore, the statement is proven.

**7.** Let S be the set of positive integers defined by Basis step: $1\in S$ Recursive step: If $n\in S$ then $3n+2\in S$ and $n^{2}\in S$ a) Show that if $n\in S$, then $n=4k+1$, where k is an integer. b) Show that there exists an integer $m=4k+1$ that does not belong to S. where k is an integer. **Solution:** a) Basic Step: $1=4*0+1$ Inductive Step: Assume $r\in S$ and $r=4k+1$ where k is an integer. Then $3r+2=12k+5=4(3k+1)+1$ and $r^{2}=(4k+1)^{2}=16k^{2}+8k+1=4(4k^{2}+2k)+1$ . Therefore, for all $n\in S$ n can be represented as $4k+1$, where k is an integer. b) one counter-example is 9. It can be represented as $4*2+1$ but it doesn't belong to S.

---

Chapter 6

**本章小结:** 这章应该是期中考试乃至期末考试的重难点,尤其是Pigeonhole Principle这部分比较tricky,所以我也找了比较多这部分的题目来帮助大家练习。如果有想挑战压轴题或者bonus题目的同学,可以尝试一下下面的第7题。Double Counting Proof也极有可能会出一道大题考察,所以一定要掌握如何使用double counting证明有关组合数的等式。此外,讲到的各种题型的计数方法都需要熟练掌握,一定不要混淆了这些题 型;还要注意indistinguishable的同义词有identical, distinguishable的同义词有distinct, labeled。Generating Permutation和Generating Combination最简单的做法是从末尾往前遍历到第一个需要替换的数/元素,然后再替换这个数/元素后面的所有数/元素

**关键词自检:** Basic Counting Principles, The Inclusion-Exclusion Principle*, Tree Diagram*, Pigeonhole Principle, Ramsey Number, Permutation, Combination, Double Counting Proof, Bijective Proof, Binomial Theorem/Binomial Coefficient, Permutations with Repetition, Permutations with Indistinguishable Objects, r-Circle Permutation, Combinations with Repetition, Distributing Objects into boxes(four cases), Stirling number, Generating Permutations, Generating Combinations

**1.** There are 125 students in Discrete Mathematics class. If each student has 0 or more of the other students in this class as friends, then there are at least 2 students have the same number of friends.() True or False **Solution:** True Considering the number of friends of a certain person, it would be some number in {0,1,2,..., 124}, which constitutes pigeon-holes. For all 125 students, their numbers of friends constitute pigeons. So 125 pigeons with 125 pigeon-holes will lead to two cases. One is that some pigeon-hole has two or more pigeons inside. in this way, the conclusion has been proven. The other is that every pigeon-hole has only one pigeon, which follows that one student has no friends and one student has 124 friends (he is everone's friend), resulting in contradiction. Therefore, the problem has been proven.

**2.** Every sequence of $n^{2}+1$ distinct integers contains a subsequence of length $n+1$ that is either strictly increasing or strictly decreasing.() True or False **Solution:** True Let the sequence be $a_{1},a_{2},...,a_{n^{2}+1}$ Associate $(x_{k},y_{k})$ to the term $a_{k}$, where $x_{k}$ is the length of the longest increasing subsequence starting at $a_{k},$ and $y_{k}$ is the length of the longest decreasing subsequence starting at $a_{k}$ Suppose that there is no increasing or decreasing subsequence of length $n+1$ Then we have $1\le x_{k}\le n$ and $1\le y_{k}\le n$ Hence there are $n\times n=n^{2}$ pairs $(x_{k},y_{k})$ Since there are $n^{2}+1a_{k}$. By the pigeonhole principle, it follows that there exist terms $a_{i},a_{j}(1\le i<j\le n^{2}+1)$ such that $(x_{i},y_{i})=(x_{j},y_{j})$ Since $a_{i}\ne a_{j}$ It follows either $a_{i}<a_{j}$ or $a_{i}>a_{j}$. Both cases lead to contradiction.

**3.** An arm wrestler is the champion for a period of 75 hours. (Here, by an hour, we mean a period starting from an exact hour, such as 1 P.M., until the next hour.) The arm wrestler had at least one match an hour, but no more than 125 total matches. Show that there is a period of consecutive hours during which the arm wrestler had exactly 24 matches **Solution:** Use prefix sum to calculate sum of intervals: $\Sigma_{k=i}^{j}a_{k}=S_{j}-S_{i}$ where $a_{k}$ is term of original sequence while $S_{i}$ is sum of the first i terms of the sequence. Let $x_{i}$ be the number of matches arm wrestler had in the i-th hour. $a_{i}=\Sigma_{k=1}^{i}x_{k}$ So we have $1\le a_{1}<a_{2}...<a_{75}\le125$ Let $c_{i}=a_{i}+24$ Also, we have $25\le c_{1}<c_{2}...<c_{75}\le149$ Pigeon: $\{a_{1},a_{2},...,a_{75},c_{1},c_{2},...,c_{75}\}$ Pigeon-hole: {1,2,..., 149} Hence, we can deduce with monotonicity that there exist distinct i and j such that $a_{i}=c_{j}$, which indicates $a_{j}-a_{i}=24$

**Extend (a):** An arm wrestler is the champion for a period of 75 hours. (Here, by an hour, we mean a period starting from an exact hour, such as 1 P.M., until the next hour.) The arm wrestler had at least one match an hour, but no more than 125 total matches. Show that there is a period of consecutive hours during which the arm wrestler had exactly 26 matches **Solution:** If we use the same method as above, then we'll find that pigeon has 150 elements while pigeon-hole has 151 elements, which causes pigeonhole principle disabled. In that case, we will introduce a dummy node $a_{0}$. Then we'll get

$$0\le a_{0}<a_{1}<a_{2}\cdot\cdot\cdot<a_{75}\le125$$

$$26\le c_{0}<c_{1}<c_{2}\cdot\cdot\cdot<c_{75}\le151$$

Therefore, use pigeonhole principle and we'll draw a similar conclusion as above.

**Extend (b):** An arm wrestler is the champion for a period of 75 hours. (Here, by an hour, we mean a period starting from an exact hour, such as 1 P.M., until the next hour.) The arm wrestler had at least one match an hour, but no more than 125 total matches. Show that there is a period of consecutive hours during which the arm wrestler had exactly 30 matches **Solution:** Consider the first 31 terms of $\{a_{k}\}$. There must exist two terms $a_{i}$ and $a_{j}$ $1\le i<j\le31$ such that 30 | $|a_{j}-a_{i}$ where If $a_{j}-a_{i}=30$ then it actually verify that there is a period of consecutive hours during which the arm wrestler had exactly 30 matches. If $a_{j}-a_{i}\ge60$, then we can deduce that $a_{31}-a_{1}\ge a_{j}-a_{i}\ge60$ So $a_{31}\ge61$ For the next 31 terms starting at $a_{31}$, use the same way and we'll obtain $a_{61}\ge121.$ For $a_{66}$, it must be no less than 126, which causes contradiction. Hence, there must be a period of consecutive hours during which the arm wrestler had exactly 30 matches.

**4.** Show that in any set of $n+1$ positive integers not exceeding 2n there must be two that are relatively prime. **Solution:** We can list all positive integers as following way: $(1,2),(3,4),...,(2n-1,2n)$ Pigeon: $n+1$ positive integers not exceeding 2n. Pigeonhole: n pairs of adjacent positive integers like above. By pigeonhole principle, there must be two positive integers not exceeding 2n locating in the same pair. And we know that adjacent positive integers must be relatively prime. Therefore, the problem has been proven.

**5.** Let $n\ge2$ Consider the set S with $|S|=n$ and $n+1$ distinct nonempty subsets of S. Prove that there must be 2 of those subsets such that one is not subset of the other. **Solution:** Pigeon: $n+1$ distinct nonempty subsets of S Pigeonhole: the size of a nonempty subset of S, $\{1,2,...,n\}$ By pigeonhole principle, there must be two subsets with the same size. because they are distinct, the two subset can't be subset of each other.

**6.** Show that in the sequence of composed entirely of digit seven $(7,77,777,7777,...).$ there exists a term divisible by 2027. **Solution:** Let the sequence be a₁ = 7 $a=77$ az=177..... where $a_{n}=7\times\frac{10^{n}-1}{7}$ Then considering the first 2028 terms, there must exist integers i and where j 2028 such that ar and aj are congruent to 2027. So 20271ai-aj. Noticing that $|\alpha i-\alpha_{j}|$ $=717\cdot700\cdot\cdot\cdot0=77\cdot\cdot7\times/0^{k}$, while 10k can't divided by 2027, then the part composed by 7 is divisible by 2027.

**7.** Suppose that 21 girls and 21 boys enter a mathematics competition. Furthermore, suppose that each entrant solves at most six questions, and for every boy-girl pair, there is only one question that they both solved. Show that there is a question that was solved by at least three girls and at least three boys. **Solution:** Let Bi be the i-th boy where sisal Let Gj be the j-th girl where 1sj 21 B. B B B20 B21 G☑☑ ... 6. 6 Ge Gal 口 In this table every boy-girl pair corresponds with a box which contain a number. From the row direction, we color red all the boxes containing problem numbers that appear at least 3 times. Then for a given row, in the worst case, there are at least 21-2x5 = 11 boxes colored red since any row only contains at most kinds of numbers ( kinds of numbers only appear twice while the rest one dominates the others). So this table will contain at least 21 11=231 boxes colored red From the column direction, we color blue the boxes in the same way and we'll obtain 231 boxes colored blue. However, there are just 21x 21:441 boxes, so it follows that there exists a box colored both red and blue. The problem number in this box represents a problem solved by at least girls and boys.

**8.** Let be an irrational number. Show that for some positive integer j not exceeding the positive integer n, the absolute value of the difference between jx and the nearest integer to jx is less than $1/n$. **Solution:** Pigeon: decimal part of ja where $j=1,2,...,n+1$ Pigeonhole: intervals $I_{k}=(\frac{k-1}{n},\frac{k}{n})$ where $k=1,2,...,n$ By pigeonhole principle, we can deduce that there must exist two distinct integers i and j where $1\le i<j\le n+1$ such that decimal parts of iæ and jæ fall into the same interval. (The irrationality of guarantees that ix and ja won't fall on the endpoint of these intervals). So for $(j-i)x$ where $j-i\le n,$ its decimal part is either less than $1/n$ or more than $1-1/n$. In both cases, the absolute value of the difference between it and the nearest integer to it is less than $1/n$

**9.** Prove the hockeystick identity $\Sigma_{k=0}^{r}\binom{n+k}{k}=\binom{n+r+1}{r}$ by double counting proof whenever n and r are positive integers. **Solution:** According to property of combinatorial number, the equation can be transformed into $\Sigma_{k=0}^{r}\binom{n+k}{n}=\binom{n+r+1}{n+1}$ The right side can be viewed as choosing $n+1$ elements from a set with the size of $n+r+1$. Consider the position i of the rightmost element chosen from the original set, where $i=n+1,n+2,...,n+r+1$ So we should choose n elements from the first $i-1$ elements of the set, which counts $\binom{i-1}{n}$. Hence, the total number of cases is $\Sigma_{i=n+1}^{n+r+1}\binom{i-1}{n}$ It is equivalent to the left side, so the proof has been finished.

**10.** Suppose $|A|=5$ and $|B|=3$, the number of onto function (surjection) $f:A\rightarrow B$

**Solution:** 150 We can view the original problem as putting 5 distinct objects into 3 distinct boxes such that all boxes are non-empty. Step1: Partition (View boxes as identical boxes) With partitioning 5 distinct objects into 3 piles, we'll get 2 ways of grouping: 3,1.1 or 2,2,1. In the first case, there are $C(5,3)=10$ combinations $(\{\{A,B,C\},\{D\},\{E\}\}$ is equivalent to $\{\{A,B,C\},\{E\},\{D\}\})$. While in the second case, there are $C(5,2)C(3,2)/2=15$ combinations( $\{\{A,B\},\{C,D\},\{E\}\}$ is equivalent to $\{\{C,D\},\{A,B\},\{E\}\})$. Step2: Permutation(transfrom identical boxes into distinct boxes) Because the order is matter, we must permutate the piles. In the first case, there are totally $10\times P(3,3)=60$ cases. While in the second case, there are totally $15*P(3,3)=90$ cases. Hence, there are totally 150 cases.

**Another Solution:** (By Inclusion-Exclusion Principle) Let $B=\{y_{1},y_{2},y_{3}\}$ U: the set of all functions from A to B. $P_{1};$ the set of all functions from A to B such that $y_{1}\notin f(A)$ $P_{2}$ the set of all functions from A to B such that $y_{2}\notin f(A)$ $P_{3}$ the set of all functions from A to B such that $y_{3}\notin f(A)$ The total number of cases is

$$\begin{align}
&=|U|-|P_{1}\cup P_{2}\cup P_{3}| \\
&=|U|-(|P_{1}|+|P_{2}|+|P_{3}|-|P_{1}\cap P_{2}|-|P_{1}\cap P_{3}|-|P_{2}\cap P_{3}|+|P_{1}\cap P_{2}\cap P_{3}|) \\
&=3^{5}-(2^{5}+2^{5}+2^{5}-1^{5}-1^{5}-1^{5}+0) \\
&=150
\end{align}$$


**11.** You have 10 books and 4 boxes. In how many ways can you put the 10 books into the boxes if (a) the books are distinct, and boxes are distinct (b) the books are identical, and boxes are distinct (c) the books are distinct, and boxes are identical (d) the books are identical, and boxes are distinct without lefting empty **Solution:** (a) for every book, it has 4 choices. So there are $4^{10}$ cases. (b) use star-bar method, there are $C(10+4-1,10)=C(13,10)$ cases. (c) $S(10,4)+S(10,3)+S(10,2)+S(10,1)$ (In exam, you should calculate it. Typically, it would give a smaller number) (d) first to guarantee that there is just 1 book in every interval, then we use star-bar method to get the number of cases is $C(10-4+4-1,10-4)=C(9,6)$

**12.** The next larger permutation in lexicographic order after 3254761 is **Solution:** 3256147 Searching from the last digit backward, if the former digit is less than the latter digit, then change the former digit into the smallest digit available (here is 4,7.6.1) that is bigger than the present digit. After that, write down the rest digit in ascending order.

**13.** The next larger 4-combinations of the set {1, 2, 3, 4, 5, 6, 7,8} after {1,2,3,5} is **Solution:** {1, 2, 3, 6} Find the last element that is not enough "big", and replace it with larger element available, and replace the following elements with available elements larger than the element above in ascending order.

**14.** How many solutions are there to the equation $x_{1}+x_{2}+x_{3}=12.$ where $x_{1},$ $x_{2}.$ and $x_{3}$ are nonnegative integers with $x_{1}>1$, $x_{2}<3$, $x_{3}>4$ **Solution:** First consider just $x_{1}>1$ and $x_{3}>4$ There are $C(12-2-5+3-1,12-2-5)=C(7,5)=21$ cases. Then consider $x_{1}>1$, $x_{2}\ge3$ and $x_{3}>4$ There are $C(12-2-3-5+3-1,12-2-3-5)=C(4,2)=6$ cases. So with $x_{1}>1$ $x_{2}<3$ $x_{3}>4$ there are $21-6=15$ solutions. **Another Solution:** (By Chapter8) the generating function for this counting problem is

$$G(x)=(x^{2}+x^{3}+...)(1+x+x^{2})(x^{5}+x^{6}+...)=x^{7}\frac{1-x^{3}}{(1-x)^{3}}$$

and we know that $F(x)=\frac{1}{(1-x)^{3}}=(1-x)^{-3}=\Sigma_{k=0}^{\infty}\binom{3+k-1}{k}x^{k}$ So the answer is $\binom{7}{5}-\binom{4}{2}=15$ solutions.
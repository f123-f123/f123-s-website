# 📘 Discrete Mathematics and Its Applications (Rosen 8e) - Detailed Map

概念自检：membership table
## Chapter 1: The Foundations: Logic and Proofs
*Focus: Establishing the formal language of mathematics.*

- **1.1 Propositional Logic**: Atomic propositions, truth values, and logical operators ($\neg, \wedge, \vee, \oplus, \rightarrow, \leftrightarrow$).
- **1.2 Applications of Propositional Logic**: Translating natural language to logic; System specifications; Boolean searches.
- **1.3 Propositional Equivalences**: Tautologies, contradictions, and contingencies. De Morgan's Laws.
- **1.4 Predicates and Quantifiers**: The Universal ($\forall$) and Existential ($\exists$) quantifiers; Predicate logic.
- **1.5 Nested Quantifiers**: Understanding order ($\forall x \exists y$ vs $\exists y \forall x$).
- **1.6 Rules of Inference**: Valid arguments; Modus Ponens, Modus Tollens, Hypothetical Syllogism.
- **1.7 Introduction to Proofs**: 
    - *Direct Proof*: $p \rightarrow q$.
    - *Proof by Contraposition*: $\neg q \rightarrow \neg p$.
    - *Proof by Contradiction*: Assume $p \wedge \neg q$ leads to a contradiction.
- **1.8 Proof Methods and Strategy**: Proof by cases; Existence proofs; Uniqueness proofs.



[Image of logic gate symbols and truth tables]


---

## Chapter 2: Basic Structures: Sets, Functions, Sequences, Sums, and Matrices
*Focus: The building blocks of mathematical objects.*

- **2.1 Sets**: Notation, subsets, empty sets, power sets, and Cartesian products.
- **2.2 Set Operations**: Union, Intersection, Difference, and Complement. Venn Diagrams.
- **2.3 Functions**: 
    - *Injective (One-to-one)*: $f(a) = f(b) \implies a = b$.
    - *Surjective (Onto)*: Every element in codomain is mapped.
    - *Bijective*: Both injective and surjective.
- **2.4 Sequences and Summations**: Arithmetic/Geometric progressions; Sigma ($\sum$) and Pi ($\prod$) notation.
- **2.5 Cardinality of Sets**: Finite vs. Infinite; Countable (Integers, Rationals) vs. Uncountable (Reals).
- **2.6 Matrices**: Matrix addition, multiplication, and Transposes. Zero-one matrices (Join, Meet, Boolean product).



[Image of Venn diagrams showing set operations]


---

## Chapter 3: Algorithms
*Focus: The bridge between math and computer science.*

- **3.1 Algorithms**: Properties (Input, Output, Definiteness, Finiteness, Effectiveness). Pseudocode.
- **3.2 The Growth of Functions**: Big-$O$, Big-$\Omega$, and Big-$\Theta$ notation. 
- **3.3 Complexity of Algorithms**: Time vs. Space complexity. Polynomial vs. Exponential growth.

---

## Chapter 4: Number Theory and Cryptography
*Focus: Properties of integers and data security.*

- **4.1 Divisibility and Modular Arithmetic**: $a \mid b$ notation; $a \equiv b \pmod{m}$.
- **4.2 Integer Representations and Algorithms**: Base conversion (Binary, Hex); Fast modular exponentiation.
- **4.3 Primes and Greatest Common Divisors**: Fundamental Theorem of Arithmetic; Euclidean Algorithm; GCD and LCM.
- **4.4 Solving Congruences**: Linear congruences; Chinese Remainder Theorem; Fermat’s Little Theorem ($a^{p-1} \equiv 1 \pmod{p}$).
- **4.5 Applications of Congruences**: Check digits; Hash functions; Pseudorandom numbers.
- **4.6 Cryptography**: Classical ciphers (Caesar, Vigenère); Public Key Crypto (RSA).

---

## Chapter 5: Induction and Recursion
*Focus: Proving statements for infinite sets.*

- **5.1 Mathematical Induction**: Base case ($P(1)$) and Inductive step ($P(k) \rightarrow P(k+1)$).
- **5.2 Strong Induction and Well-Ordering**: Using all previous cases $P(1) \dots P(k)$ to prove $P(k+1)$.
- **5.3 Recursive Definitions and Structural Induction**: Defining sets and functions in terms of themselves (e.g., Fibonacci).
- **5.4 Recursive Algorithms**: Merge Sort; Binary Search recursion.

---

## Chapter 6: Counting
*Focus: Combinatorics and the art of selection.*

- **6.1 The Basics of Counting**: Product rule and Sum rule.
- **6.2 The Pigeonhole Principle**: If $n+1$ objects are put into $n$ boxes, at least one box has $\geq 2$ objects.
- **6.3 Permutations and Combinations**: 
    - $P(n, r) = \frac{n!}{(n-r)!}$
    - $C(n, r) = \binom{n}{r} = \frac{n!}{r!(n-r)!}$
- **6.4 Binomial Coefficients**: Binomial Theorem; Pascal’s Identity.
- **6.5 Generalized Permutations and Combinations**: Stars and Bars method (combinations with repetition).

---

## Chapter 7: Discrete Probability
*Focus: Analyzing uncertainty in finite systems.*

- **7.1 Introduction to Discrete Probability**: Sample space, events, and Laplace’s definition.
- **7.2 Probability Theory**: Complementary events; Conditional probability; Independence.
- **7.3 Bayes' Theorem**: $P(A|B) = \frac{P(B|A)P(A)}{P(B)}$.
- **7.4 Expected Value and Variance**: Linearity of Expectation; Bernoulli trials.

---

## Chapter 8: Advanced Counting Techniques
- **8.1 Recurrence Relations**: Modeling problems (Hanoi Tower, Rabbits).
- **8.2 Solving Linear Recurrence Relations**: Characteristic equations and roots.
- **8.3 Divide-and-Conquer Algorithms**: Master Theorem for complexity ($T(n) = aT(n/b) + f(n)$).
- **8.4 Generating Functions**: Using polynomials to solve counting problems.
- **8.5 Inclusion-Exclusion**: Counting the union of multiple sets.

---

## Chapter 9: Relations
*Focus: How elements are paired together.*

- **9.1 Relations and Their Properties**: Reflexive, Irreflexive, Symmetric, Antisymmetric, Transitive.
- **9.2 $n$-ary Relations**: Relational databases (Select, Project, Join).
- **9.3 Representing Relations**: Directed Graphs (Digraphs) and Adjacency Matrices.
- **9.4 Closures of Relations**: Reflexive closure; Transitive closure (Warshall’s Algorithm).
- **9.5 Equivalence Relations**: Partitions and Equivalence Classes.
- **9.6 Partial Orderings**: Posets, Lattices, and Hasse Diagrams.

---

## Chapter 10: Graphs
*Focus: Networks and connections.*

- **10.1 Graphs and Graph Models**: Simple graphs, multigraphs, and pseudographs.
- **10.2 Graph Terminology**: Degrees, Handshaking Lemma ($\sum \text{deg}(v) = 2|E|$), Bipartite graphs.
- **10.3 Representing Graphs and Isomorphism**: When are two graphs "the same"?
- **10.4 Connectivity**: Paths, circuits, connected components, and cut vertices.
- **10.5 Euler and Hamilton Paths**: Euler (use every edge); Hamilton (visit every vertex).
- **10.6 Shortest-Path Problems**: Dijkstra’s Algorithm and Floyd-Warshall.
- **10.7 Planar Graphs**: Euler’s Formula ($V - E + F = 2$).
- **10.8 Graph Coloring**: Chromatic numbers and the Four Color Theorem.



---

## Chapter 11: Trees
*Focus: Hierarchical structures.*

- **11.1 Introduction to Trees**: Rooted trees; Leaves; Internal vertices; Binary trees.
- **11.2 Applications of Trees**: Binary Search Trees (BST); Decision trees; Huffman Coding.
- **11.3 Tree Traversal**: Preorder, Inorder, and Postorder visits.
- **11.4 Spanning Trees**: Finding a sub-graph that is a tree and covers all vertices.
- **11.5 Minimum Spanning Trees (MST)**: Prim’s and Kruskal’s algorithms.



[Image of a binary tree structure]


---

## Chapter 12: Boolean Algebra
*Focus: The logic of digital hardware.*

- **12.1 Boolean Functions**: Boolean sum, product, and complement.
- **12.2 Representing Boolean Functions**: Sum-of-Products expansion.
- **12.3 Logic Gates**: AND, OR, NOT, NAND, NOR, XOR gates.
- **12.4 Minimization of Circuits**: Karnaugh Maps (K-Maps) and Quine-McCluskey method.



[Image of basic logic gates AND OR NOT]


---

## Chapter 13: Modeling Computation
*Focus: Languages, grammars, and machines.*

- **13.1 Grammars and Languages**: Phrase-structure grammars; Backus-Naur Form (BNF).
- **13.2 Finite-State Machines with Output**: Mealy and Moore machines.
- **13.3 Finite-State Machines with No Output**: Deterministic (DFA) and Non-deterministic (NFA) Automata.
- **13.4 Language Recognition**: Regular sets and Kleene’s Theorem.
- **13.5 Turing Machines**: The formal definition of an algorithm and computability.
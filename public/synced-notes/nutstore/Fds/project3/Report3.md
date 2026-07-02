## Chapter1:Introduction
In our campus, numerous buildings and locations can be mathematically modeled as vertices in a routing graph, with the predetermined paths and distances between them acting as weighted edges. When navigating from a specific current location (the source), determining the optimal destination often requires calculating and ranking the shortest paths to other locations.

**Dijkstra algorithm** is an efficient way to solve this single-source shortest path problem. As the algorithm executes, it processes vertices based on their minimum distance from the source. This step-by-step exploration generates a specific ordered list of visited locations, which we refer to as a **Dijkstra sequence**. Since we might start from different locations,various **Dijkstra sequences** can be generated for the same campus network.

The core task of this project is to implement the Dijkstra Algorithm to determine whether a given input sequence of locations is a valid Dijkstra sequence for the defined campus graph.

## Chapter2:Algorithm Specification
### Algorithms

#### Dijkstra 
##### Decription
The Dijkstar Algorithm is the core of this project to find the shortest path from single source with the edge weighting positive numbers;It follow with the Greedy Strategy that the current shortest path is equal to the global shortest path.

Algorithm logic:
First,we choose  the smallest unknown distance vertex `V`,then we use this vertex`v` to update the path of the adjacent vertexs $W$when$T[V].Dist+Cvm<T[W].Dist$ step-by-step until every vertex which has smaller distance than $W$ becomes known,then we set $W$ to known,because if we use the remained vertexs to update the distance of $W$,the distace must greater than T[W].Dist (T[remained vertex].Dist + positive weight > T [W].Dist)
##### preusdo-code
```C
void
Dijkstra( Table T)
{
	Vertex V,W;
	for(;;)
	{
		V = smallest unknown distance vertex;
		if(V==NotAVertex)
			break;
	
		T[V].Known=True;
		for each W adjacent to V
			if(!T[W].Known)
				if(T[V].Dist+Cvm<T[W].Dist)
				{
				Decrease(T[W].Dist to T[V].Dist+Cvm);
				T[W].Path=V;
				}
	}
}
```

#### Deletemin in Heap
##### Description
In the Dijkstra Algorithm,we need to find the smallest unknown distance vertex and set it known;This procession is very similiar to the Deletemin in Heap.

Algorithm logic:
The heap is a complete binary tree.To delete a element,we must keep the structure of the complete binary tree.So we get the first element,then replace this position with the last element and percolate down.
When percolating down,we need to find smaller child of current position $i$,if current element $X$ is greater than $H->elements[child]$,then we overwrite the position $i$ with it's `child`.Finally the position $i$ is the position we need to set $X$.
##### preusdo-code
```C
int
Deletemin(Heap H)
{
	int res=H->elements[1];
	int X=H->elements[size--];
	int i,child;
	for(i=1;child<=size;i=child)
	{
		child=2*i;
		if(H->elements[child]>H->elements[child+1])child++;
		if(X>H->elements[child])
		{
		H->elements[i]=H->elements[child];
		}else break;
	}
	H->elements[i]=X;
	return res;
}
```

#### Decreasekey
##### Description
In **Dijkstra Algorithm**,when we find the smallest unknown distance vertex,we need to update the distance of the adjacent vertices.Because we store the vertices with the $Min-Heap$,so this procession can be implemented by $Decreasekey$.

Algorithm logic:
The smaller elements are stored in the upper level of $Min-Heap$,so when we decreasekey of pistion $p$,we need to $percolate up$.If the element in p is smaller than it's father's,then we exchange them.
##### preusdo-code
```C
void
Decreasekey(Heap H,int P,int new_key)
{
	int i;
	for(i=P;new_key<H->elemets[i/2];i=i/2)
	{
		H->elements[i]=H->elements[i/2];
	}
	H->elements[i]=new_key;
}
```
### DataStructure
#### Graph represented by adjacent Link List
In the `Dijkstra` Algorithm，we need to update the distance of adjacent vertices frequently.So if we store the edge with the $adjacent Matrix$,we need to scan the whole line.When the graph is Sparse,it will watste too much time; 

the definition of the Graph
```C
typedef struct Vertex{
    int distance;
    int known;
    int index; // the index in the heap,so find the position of V in heap is O(1)
}Vertex;
Vertex vertices[1001];
// the vertices array is use for calculating distances in Dijkstra's algorithm dynamically;
// and the distance and known fields will be updated during the algorithm;
typedef struct edge{
    int V;// point to the targeted vertex V;and the edge start is i,if the edge is in adjlist[i];
    int weight;// the weight of the edge;
    struct edge* next;// the next edge;
}edge;
edge adjlist[1001];
// the adjlist is used to store the graph, and it is built using the addedge function, which adds edges in both directions since the graph is undirected;
```

#### Priority Queue(Heap)

In $Dijkstra$ Algorithm,we need to find the smallest unknown distance vertex frequently,This process is highly compatible with the min-heap.When we use the heap, this $find$ step can be simplified as the $Deletemin$,and the $update$ can be simplified as $Decreaskey$.Thus,the time complexity is $O((V+E)\log V)$.When the graph is Sparse,the project can run faster than the project implemented by Array with $O(V^2)$

the definition of the Heap
```C
typedef struct Heap{
    int size;// the capacity was omitted,beause I didn't add any element into the heap in this project;
    int elements[1001];
}*Heap;
```

## Chapter3:Testing Results
### Test Case
#### Case 1:
##### Input:

	5 7
	1 2 2
	1 5 1
	2 3 1
	2 4 1
	2 5 2
	3 5 1
	3 4 1
	4
	5 1 3 4 2
	5 3 1 2 4
	2 3 4 5 1
	3 2 1 5 4
##### Purpose:
Tests a standard graph with distinct shortest paths to ensure the code correctly outputs "Yes" for valid topological extractions and "No" when a vertex with a higher shortest distance is processed before a shorter one.
##### Expected Result:
	Yes
	Yes
	Yes
	No
 **Actual Behavior:** As expected
 **Status:** Pass

#### Case 2:
##### Input:
	4 3
	4 1 5
	4 2 5
	4 3 5
	6
	4 1 2 3
	4 1 3 2
	4 2 1 3
	4 2 3 1
	4 3 1 2
	4 3 2 1
##### Purpose:

##### Expected Result:
	Yes
	Yes
	Yes
	Yes
	Yes
	Yes
**Actual Behavior:** As expected
**Status:** Pass

#### Case 3:
##### Input:
	6 8
	1 2 1
	2 3 2
	3 4 2
	1 4 10
	1 5 10
	1 6 10
	5 6 1
	4 6 1
	10
	1 2 3 4 6 5
	1 4 2 3 6 5
	1 5 6 4 3 2
	1 6 5 2 3 4
	6 5 4 3 2 1
	6 4 3 2 1 5
	5 1 2 3 4 6
	5 6 4 3 2 1
	1 2 3 4 6 5
	6 5 4 3 2 1
##### Purpose:
Tests the global $check[sequence[1]]$ caching feature by querying the same source multiple times (mixing valid and invalid sequences), as well as switching to a completely new source to ensure the heap and $vertices array$ reset correctly.
##### Expected Result:
	Yes
	No
	No
	No
	Yes
	No
	No
	Yes
	Yes
	Yes
**Actual Behavior:** As expected
**Status:** Pass
#### Case 4:
##### Input:
	1000 999
	1 2 100
	2 3 100
	3 4 100
	......
	998 999 100
	999 1000 100
	2
	1 2 3 4 5 6 ...... 998 999 1000
	1 1000 999 998 997 ...... 4 3 2
##### Purpose:
Tests the safety of the $100000$ infinity threshold. Simulates a line graph with $1000$ vertices and edge weights of $100$, producing a maximum possible path distance of $99900$.
##### Expected Result:
	Yes
	No
**Actual Behavior:** As Expected
**Status**: Pass

### Table of Test case

| **Test Case**                           | **Purpose**                                                                                                                                                                                                                                     | **Expected Result**                                                                                                          | **Actual Behavior and Status**                                                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Standard Input**                   | Tests a standard graph with distinct shortest paths to ensure the code correctly outputs "Yes" for valid topological extractions and "No" when a vertex with a higher shortest distance is processed before a shorter one.                      | Correct sequence `Yes`. Invalid sequence `No`.                                                                               | `Yes` for valid inputs. `No` for invalid inputs.<br>**Status:Pass**                                                                                      |
| **2. Vertices with same distance**      | Tests a graph where multiple vertices have the exact same shortest distance from the source (e.g., $1 \rightarrow 2$ weight 2, $1 \rightarrow 3$ weight 2). Evaluates whether the program allows permutations among vertices.                   | All sequences `4,1,2,3` `4,1,3,2`…… `4,3,2,1`are `Yes`.                                                                      | All sequences are `Yes`.<br>**Status:Pass**                                                                                                              |
| **3. Caching Mechanism & Query Resets** | Tests the global `check[sequence[1]]` caching feature by querying the same source multiple times (mixing valid and invalid sequences), as well as switching to a completely new source to ensure the heap and `vertices` array reset correctly. | Outputs correct `Yes` / `No` without rerunning Dijkstra for the same source. Resets and computes accurately for new sources. | Caches correctly. For new sources, the loop leveraging `sequence` perfectly resets `known`, `distance`, and `index` for all vertices.<br>**Status:Pass** |
| **4. Infinity Bound Check**             | Tests the safety of the `100000` infinity threshold. Simulates a line graph with $1000$ vertices and edge weights of $100$, producing a maximum possible path distance of $99900$.                                                              | Computes final distance accurately as $99900$, yielding `Yes` for a linearly ordered sequence.                               | Final vertex processed properly. Arithmetic operations (`vertices[tmp].distance + p->weight`) do not overflow.<br>**Status:Pass**                        |
## Chapter4:Analysis and Comments
### Complexity Analysis
#### Time complexty
The time complexty of this project is $O(K(V+E)\log V)$;
**First**,In order to determin whether the sequence is **Dijkstra Sequence** or not,we need to implment Dijkstra Algoritm.And the **Dijkstra Algorithm** implemented by **Heap** has the time complexity with $O((V+E)\log V)$,because it needs `V` times `deletemin`($O(\log V)$ for one $Deletemin$) and $E$ times decreasekey($O(\log V) for\ one\  decreaskey$).
**Then**,when input $K$ sequences,we need to implment the **Dijkstra** for K times if every source of these K sequences are different.So the total time complexity is $O(K(V+E)\log V)$
#### Space Complexity
Total space Complexity is $O(V^2)$,because I sacrifice space for time.
1. To store the graph,$O(V)$ for storing the `vertices`,$O(E)$ for storing edges;
2. To implement **Dijkstra Algorithm**,$O(V)$ for storing the heap;
3. To avoid calculating the distance from the same source,$O(V^2)$ for`Distance[1001][1001]` to store the distance of `W` from`V`;$O(V)$ for `check[1001]` to judge whether the distance for this source has been determined;

#### Comments and Improvements
As I have analyzed in the Space Complexity，the global `Distance` array has watsted too much space if V is much smaller than 1000;But if I set it to a local array,we must to initialize it with $O(V^2)$ time,and it may cause the overflow; 
## Appendix:Source Code(in C)
```C
#include <stdio.h>
#include <stdlib.h>
typedef struct Vertex{
    int distance;
    int known;
    int index;// the postion of vertex in heap to obtain O(1) for seach position;
    // every operation on heap will update the index of vertex if this operation change the index i;
}Vertex;
Vertex vertices[1001];
// the vertices array is use for calculating distances in Dijkstra's algorithm dynamically;
// and the distance and known fields will be updated during the algorithm;
typedef struct edge{
    int V;// point to the vertex V,and the edge start is i,if the edge is in adjlist[i];
    int weight;// the weight of the edge;
    struct edge* next;// the next edge;
}edge;
edge adjlist[1001];
// the adjlist is used to store the graph, and it is built using the addedge function, which adds edges in both directions since the graph is undirected;
typedef struct Heap{
    int size;// the capacity was omitted,beause I didn't add any element into the heap in this program;
    int elements[1001];
}*Heap;
// the Heap is used to quickly find the unvisited vertex with the smallest distance, and to quickly adjust the heap when distances are updated;
// Heap stores IDs, and the sorting is based on vertices[id].distance;
int distance[1001][1001];
// distance[i][j] represents the shortest distance from i to j, if i and j are not connected, it is 100000,so in the heap,it will be in the bottom;
int check[1001];// avoid calculating the distance from the source i multiple times;
// used for final output to determine if the distance from i has been calculated, if not calculated then check[i]=0, otherwise check[i]=1;
int sequence[1001];// the final input sequence;
int deletemin(Heap H);
void decrease(Heap H,int v,int newdistance);// update H, update the distance of v to newdistance, and adjust H;
void addedge(int u,int v,int w);// build adjacency list, need to build two edges;

int main(){
    int nv,ne;
    Heap H=(Heap)malloc(sizeof(struct Heap));
    scanf("%d%d",&nv,&ne);
    
    for(int i=0;i<ne;i++){
        int u,v,w;
        scanf("%d%d%d",&u,&v,&w);
        addedge(u,v,w);// add edges in the head of the list,so the time complexity is O(1) for each edge
    }

    int K;
    scanf("%d",&K);
    for(int i=0;i<K;i++){

        for(int j=1;j<=nv;j++){
            scanf("%d",&sequence[j]);
            vertices[sequence[j]].known=0;// when we scanf the sequence we can reset the vertices to avoid the influence of previous data; 
            vertices[sequence[j]].index=j;// init_heap,in the start we only know the source is the root,so can set the index=j;
            H->elements[j]=sequence[j];
            if(j==1)vertices[sequence[j]].distance=0;// the source distance=0;
            else vertices[sequence[j]].distance=100000;// 100*999<100000,so it is safe to use 100000 as the maxdistance;
        }
        // read the input sequence,and initialize the vertices and heap;
        H->size=nv;// the initial size is Nv
        if(check[sequence[1]]==0){// if the distance from  sequence[1] has not been calculated, then calculate it using Dijkstra's algorithm;
            // Dijkstra's algorithm
            while(H->size>0){
                int tmp=deletemin(H);// find min and pop it from heap;
                distance[sequence[1]][tmp]=vertices[tmp].distance;// if the vertex is popped,then the distance is determined;
                vertices[tmp].known=1;// if the vertex is popped,then the it has been known;      
                edge* p=adjlist[tmp].next;
                while(p!=NULL){// update the distance of the adjacent vertices;
                    if(vertices[p->V].known==0&&vertices[tmp].distance+p->weight<vertices[p->V].distance){
                        decrease(H,p->V,vertices[tmp].distance+p->weight);
                    }
                    p=p->next;
                }
            }
            check[sequence[1]]=1;// the distance from the source of sequence[1] has been determined;
        }

        int j=1;
        for(j=1;j<=nv;j++){
            if(j!=1){// In the Dijkstra Sequence the later distance must greater than previous;
                if(distance[sequence[1]][sequence[j]]<distance[sequence[1]][sequence[j-1]])break;
            }
        }if(j>nv)printf("Yes\n");
        else printf("No\n");
    }
    free(H);// free the heap;
    for(int i=1;i<=nv;i++){// free every edge in the adjacent list;
        edge*p=adjlist[i].next;
        while(p!=NULL){
            edge*temp=p;
            p=p->next;
            free(temp);
        }
    }
    return 0;
}

void addedge(int u,int v,int w){
    edge*ue=(edge*)malloc(sizeof(edge));
    edge*ve=(edge*)malloc(sizeof(edge));
    // add the edge in the adjacent list of V;
    ue->V=v;
    ue->weight=w;
    //add an edge in a single link list need to change two pointers
    ue->next=adjlist[u].next;
    adjlist[u].next=ue;
    // add the edge in the adjacent list of U;
    ve->V=u;
    ve->weight=w;
    ve->next=adjlist[v].next;
    adjlist[v].next=ve;
}
void decrease(Heap H,int v,int newdistance){
    // find the position of V in the heap,and update the distance of V  to newdistance
    int i=vertices[v].index;
    // for(i=1;i<=H->size;i++){
    //     if(H->elements[i]==v) break;
    // }// this is the initial version of my code,but if I search all the heap,it waste too much time,so i add the index in the struct vertex
    vertices[v].distance=newdistance;
    // percolate up
    for(;i>1&&vertices[H->elements[i/2]].distance>newdistance;i/=2){
        H->elements[i]=H->elements[i/2]; //overwrite i with it's father i/2;
        vertices[H->elements[i/2]].index=i;// update the position of H->elements [i/2]
    }
    H->elements[i]=v;// set the i to it's position
    vertices[v].index=i;// recort the position in heap
}
int deletemin(Heap H){
    int res=H->elements[1];// the smallest in the min-heap is the root;
    int x=H->elements[H->size--];
    int i=1,child;
    for(;2*i<=H->size;i=child){
        child=2*i;// left child is 2*i,right child is 2*i+1
        if(child!=H->size&&vertices[H->elements[child+1]].distance<vertices[H->elements[child]].distance)
            child++;// find the smaller child;
        if(vertices[x].distance>vertices[H->elements[child]].distance){
            H->elements[i]=H->elements[child];// overwrite the parent with the smaller child;
            vertices[H->elements[child]].index=i;// update the position
        }else break;
    }
    H->elements[i]=x;
    vertices[x].index=i;
    return res;
}

```
## Declaration
**I here by declare that all the work done in this project titled**
**"Dijkstra Sequence"is of my independent effort.**

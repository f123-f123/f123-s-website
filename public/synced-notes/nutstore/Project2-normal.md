## Chapter 1 : Introduction
### **Problem Description**
When millions of data are inputted,we need to store these data in some way so we can quickly search through them later.The **Binary Search Tree(BST)** may be a good choice;So in this project,we set the background of the problem as finding all  A in Tree1 and B in Tree2 that make **$A+B=N$**.Besides,the input only give the element and the parent node of this node in a disordered way,so we will also need the find a way to build the **Binary Search Tree(BST)** efficiently,then we need to **traverse** the Tree to get the ideal output in order. 
### **Algorithm Background**
- Binary Search Tree(BST) : The BST is a specific Binary Tree with the following rules:
	> -The left subtree of a node contains only nodes with keys less than the node's key.
	> -The right subtree of a node contains only nodes with keys greater than or equal to the node's key.
	> -Both the left and right subtrees must also be binary search trees.

	Base on these rules,the data in the BST is stored in order.In general condition that means the data is evenly distributed on the both sides of the root node,we can divide the tree into two subtree,and then divide the subtree$\dots$This is very similiar to the Binary Search which is very efficient; 
- **Traversal of the Tree** : The **inorder-traversal** of the BST can output the element of every node in **non-decrease** order,because when we want to output a node,we need the output it's left child that is smaller than it and after we output this node,we need to output the right child. So we can get a sorted Array of the elements,after traversing the BST;
- Two-Pointer Traversal : Generally,we will use two for loops to find the A int Tree1 and B in Tree2,that makes $A+B=N$ ,but when the array is sorted,we can use two Pointers traverse arrays respectively,instead of searching every element repeatedly;
## Chapter 2:Algorithm Specification
### **Data Structure**
**BST implemented by  Struct Array**
In this project,I use the data structure of **BST** which is implemented by the Struct Array;In every node we set the element and parent to store the input message.Besides,we set the left and right to store the index of the child to build the BST;In this way,I simplify the process of assigning every node address and building the structure of the tree which is not easy when we use the Linklist and we don't need to call the system frequently;
### **Algorithm Description**
#### **BST**
**Logic** : Scan every node of the Tree,if this element is bigger than it's parent's,then we set parent.right=i,vice versa; 
**Pseudo-code :**
``` C
	BuildTree(T, n):
    for i from 0 to n-1:
        Input T[i].element and T[i].parent
        Set T[i].left=-1 and T[i].right=-1//which means NULL;
    
    for i from 0 to n-1:
        if T[i].parent==-1:
            root=i
        else:
            if T[i].element>=T[T[i].parent].element:
                T[T[i].parent].right=i
            else:
                T[T[i].parent].left=i
    return root
```
#### **Traversal of BST**
**Logic :** Assume we need inorder traversal,we read this node,if it is not empty,we traverse it's left subtree,then itself,and finally the right subtree;If the order is different,what we need to change is just to change the order of traversl;
**Pseud-code :** 
```C
inorder(T,root,in,index){
    top=0
    pos=root
    while top>0||pos!=-1 :
        if pos==-1
            pop
            output
            turn to right
        else
            push
            turn to left
```
#### **Two-Pointer traverse**
**Logic** : We need to find array1[i]+array2[j]=N,but the array is sorted(we assume it is sorted in non-decreasing order),so when the sum is bigger,we just need to find the smaller j,rather than scannig the whole array2;And it is similiar to the array1;
**Pseudo-code**
```C
Algorithm FindPairs(array1, array2, N):
    i=0,j=lenth2-1
    while i<lenth1 and j>=0:
        sum=array1[i]+array2[j]
        if sum==N:
            Print N=array1[i]+array2[j]
            i++
            j--
        else if sum < N:
            i++
        else:
            j--
```
## Chapter 3:Testing Results
### **case : 1**
**Input**:8 nodes in T1 , 7 nodes in T2,and exist the two or more nodes with same elements in T1,and exist the A in T1,B in T2 that makes $A+B=N$;
**Purpose**:Test the the condition when existing two or more nodes with the same value and existing $A+B=N$;
**Structure of Tree**:![[Pasted image 20260402201219.png]]
**Expected Result** : True,and the same value was outputted only once;for example
>true
>36 = 15 + 21
>36 = 16 + 20
>36 = 18 + 18
>15 13 12 14 17 16 18 18
>20 16 13 18 25 21 28

**Actual Result** :Pass as expected;
### **case : 2**
**Input**:5 nodes in T1 , 3 nodes in T2,but don't exist the A in T1,B in T2 that makes $A+B=N$;
**Purpose**:Test the the condition when not existing $A+B=N$;
**Structure of Tree**:
![[Pasted image 20260402202525.png|524]]
**Expected Result** : True,and the same value was outputted only once;for example
>false
10 5 2 7 15
15 10 20

**Actual Result** :Pass as expected;
###  **case : 3**
**Input**:200000nodes in T1 , 5000 nodes in T2,but they are extrmely unbalanced and exist the A in T1,B in T2 that makes $A+B=N$;
**Purpose**:Test the the condition when the number of nodes of the Tree;
**Structure of Tree**:
![[Pasted image 20260404131117.png|560]]
**Expected Result** : True
>True
>500 = 1 + 499
>500 = 2 + 488
>$\dots$
>500 = 499 + 1
>1 2 3 $\dots$ 200000
>1 2 3 $\dots$ 200000
>1 $\dots$ 200000
>1 $\dots$ 200000

**Actual Result** :As expected;
###  Test data table

| **Case** | **Purpose**                                                        | **Description of Inputs / Tree Structure**                                                                                    | **Expected Result**                                                                                       | **Actual Behavior & Status**                                                                                    |
| -------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **1**    | Test general condition with repeated values and exisiting A and B. | T1 has 8 nodes, T2 has 7 nodes. T1 contains multiple nodes with the same elements. Pairs where $A+B=N$ exist.                 | Print true, output unique equations sorted by $A$ ascending, followed by preorder traversals.             | Output matches expected. Same elements are skipped. **Status: Pass**                                            |
| **2**    | Test condition when no A and B sum to N.                           | T1 has 5 nodes, T2 has 3 nodes. No combination of A in T1 and B in T2 equals $N$.                                             | Print false, followed by the two preorder traversal sequences.                                            | Output prints false and correct sequences. **Status: Pass**                                                     |
| **3**    | Test extremely large and unbalanced trees (Linked-list shape).     | T1 has 200,000 nodes, T2 has 5,000 nodes. Nodes are sequentially linked in one direction (highly unbalanced). $A+B=N$ exists. | Print true, output equations, and successfully print large preorder sequences without segmentation fault. | Traversal completes successfully without stack overflow due to iterative stack implementation. **Status: Pass** |

## Chapter4 :Analysis and Comments
###  complexity Analysis
1. **Time Complexity**
	The complexity of all this project is about $O(n_{1}+n_{2})$.
	**First**  in the process of Input and buildtree,we need to scan evey node of the tree then build the tree based on its parent,so it is about $O(n_{1}+n_{2})$.**Second**,in oreder to judge whether there exists A and B that makes $A+B=N$,I use the two-pointer method,the complexity of this method is about $O(n_{1}+n_{2})$.Despite than I scan the array for two times,the time complexity is still about $n_{1}+n_{2}$.**Finally** the inoreder traversal and preorder traversal need to traverse every node of the tree,so It is about $O(n_{1}+n_{2})$.
	In conclusion,the time complexity of this project is $O(n_{1}+n_{2})$,so it can run when the size of input is quite large.
2. **Space Complexity**
	In this project, in order to build the tree efficiently, I use static arrays of structures node T1, T2,rather than allocated nodes dynamically. I also use integer arrays preorder1, inorder1, preorder2, inorder2, and stack of size 200001. All these arrays scale linearly with the maximum possible number of nodes. Therefore, the Space Complexity is about $O(max(n_{1},n_{2}))$.
### Comments and Improvements
To avoid the Segamentation fault and stack overflow ,I set lots of global variables,for example "T1,T2,preorde1 $\dots$",but it has wasted to much space when the size of N is smaller than 200000.
### Appendix
```C
#include<stdio.h>
#include<stdlib.h>
typedef struct node {
    int element;
    int parent;//to store the index of its parent
    int left;// the index of left child
    int right;// the index of right child
}node;
node T1[200001],T2[200001];// to record the input messages then build the contact of different node with the left and right
int preorder1[200001],inorder1[200001];// record the res of preorder traversal,inorder to output finally
int preorder2[200001],inorder2[200001];// the inorder traversal of BST is non-decreasing,so with the inorder traversal,we can output the pairs in an increasing way
int stack[200001];//the size of input is too large,it may lead to the stack overflow if i set it to the local variables
int buildtree(node *T,int n);
void preorder(node *T,int root,int *pre,int *index);
void inorder(node *T,int root,int *in,int *index);

int main(){
    int n1,n2;
    scanf("%d",&n1);// scanf the specific size of Tree,so i can use loop to scan every node of tree easily;
    int root1,index=0;
    root1=buildtree(T1,n1);
    preorder(T1,root1,preorder1,&index); // pass the index i use int *, so i can record the position of input in time
    index=0; // refresh the index,so we don't need a new variable
    inorder(T1,root1,inorder1,&index);

    scanf("%d",&n2);
    int root2,index2=0;
    root2=buildtree(T2,n2);
    preorder(T2,root2,preorder2,&index2);
    index2=0;
    inorder(T2,root2,inorder2,&index2);// all of this is same as the T1

    long long int N;// the max integer that 'int' can represents is 2147483647
    // so if the element of both trees is big enough, the sum of A+B will surpass this range,so we use long long int 
    scanf("%lld",&N);
    int i=0,j=n2-1;// the two pointers two scan the two arrays
    int tag=0;// mark existence of A and B
    while(i<n1&&j>=0){//the first search
            if((long long int)inorder1[i]+inorder2[j]==N){
                tag=1;
                break;    // when we find the pairs,we get 'true',then break;
            }else{
                if((long long int)inorder1[i]+inorder2[j]>N)j--;//when the sum is bigger,we just need to find the smaller j,rather than scannig the whole array2
                else i++;
            }
    }
    if(tag){//when tag==1,we begin to the whole search of T1 and T2
        printf("true\n");
        i=0;j=n2-1;
        while(i<n1&&j>=0){
            while(i<n1-1&&inorder1[i]==inorder1[i+1])i++;//the same elements will be skipped,and when inorder[i]!=inorder[i+1],it break,the inorder[i] is the last element of this value
            while(j>0&&inorder2[j]==inorder2[j-1])j--;// the same as the inorder[i]
            if((long long int)(inorder1[i]+inorder2[j])==N){
                printf("%lld = %d + %d\n",N,inorder1[i],inorder2[j]);
                i++;j--;// when we get the pairs,i++ ,j-- to get the extra pairs;
            }else{
                if((long long int)(inorder1[i]+inorder2[j])<N)i++;// the sum is smaller,so we want to make it bigger
                //so we let i++，because the inorder elements are sorted in non-decreasing order
                else j--;
            }
        }
    }else{
        printf("false\n");// Don't exist the pairs that equates n;
    }
    for(i=0;i<n1;i++){
        if(!i)printf("%d",preorder1[i]);
        else printf(" %d",preorder1[i]);
    }
    printf("\n");
    for(j=0;j<n2;j++){
        if(!j)printf("%d",preorder2[j]);
        else printf(" %d",preorder2[j]);
    }
    return 0;
}


int  buildtree(node *T,int n){
    int root=0;
    for(int i=0;i<n;i++){
        scanf("%d %d",&T[i].element,&T[i].parent);
        T[i].left=T[i].right=-1;// the -1 index means NULL,because the index of the array begins with 0
    }
    for(int i=0;i<n;i++){
        if(T[i].parent==-1)root=i;// if its parent equates -1,that means it is the root of the Tree
        else{//else it must have a parent
            if(T[i].element>=T[T[i].parent].element)T[T[i].parent].right=i;// following the rules of the BST,the right child is bigger or equal to it
            else T[T[i].parent].left=i;
        }
    }
    return root;// return the root,so we can know where we start the traverse
}


void preorder(node *T,int root,int *pre,int *index){
    int top=0;//the top of stack
    int pos=root;// use pos to record now position in Tree
    while(top>0||pos!=-1){//if the stack is empty and the pos points to -1,we conclude
        if(pos==-1){// when the pos pointed to -1,we pop,and turn to right
            pos=stack[--top];//pop and return to the parent
            pos=T[pos].right;// turn to right
        }else{// if pos isn't -1,we push then turn to left
            pre[(*index)++]=T[pos].element;//in the preorder traversl,when we first push,we output the element
            stack[top++]=pos;
            pos=T[pos].left;
        }
    }
}

// similiar to the preorder,only one point is different
void inorder(node *T,int root,int *in,int *index){
    int top=0;//top always point to the position we will push
    int pos=root;//pos always point to the position we need to push it in stack
    while(top>0||pos!=-1){
        if(pos==-1){
            pos=stack[--top];// we return two the position before this step,and wait for push anothe element there
             in[(*index)++]=T[pos].element;//when the element pop,we need to output it,that means push it into the array
            pos=T[pos].right;
        }else{
            stack[top++]=pos;//we first push the pos,then top++,point to the next position
            pos=T[pos].left;
        }
    }
}
```
### Declaration
**I hereby declare that all the work done in this project titled "A + B in BST" is of my independent efforts;**

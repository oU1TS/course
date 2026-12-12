# Machine Learning Class Study Guide (Unofficial Session — 11/12/26)

This guide translates the unofficial Bengali Machine Learning study session into English. The spoken explanations, examples, and peer discussions are preserved as faithfully as possible, organized by topic into a structured learning guide. Where speakers shift rapidly between abstract concepts or leave mathematical/coding details implied, supplementary context is set apart in blockquotes (`> **Concept Expansion:** ...`).

---

## 1. Approach to Learning Machine Learning (Theory vs. Implementation)

* **Research vs. Practical Implementation:** According to Akash Sir’s advice shared during the session, if your goal is to do **research**, learning the underlying theory is mandatory. If your goal is simply to understand ML well enough to **implement it** in a project, following a practical lab report/notebook (like Akash Sir's report) gives a solid foundational idea.
* **Why Start with Live Implementation:** Seeing a live implementation first builds interest and clarity around what you are actually doing. Theory can be studied alongside or right after seeing code in action.
* **University Theory vs. Deep Dives:** University lectures often teach a "cut-down" version of ML theory so students can cover the syllabus before final exams. For deeper understanding, audio recordings of both theory and lab classes (shared in the Discord lecture folder) are useful references.
* **Memorization is Unnecessary:** You do **not** need to memorize ML code or commands. What matters is understanding the **concepts**—knowing *when* to do something, *what* to do, and *why* you are doing it. As a researcher or practitioner, your primary job is **decision-making** (choosing techniques, models, and preprocessing steps), while Python libraries and AI tools handle the boilerplate coding.
* **Study Strategy:** Expect to forget theoretical details over time—forgetting and reviewing is part of the learning process. Every research paper or notebook uses unique approaches and techniques, so building separate study notes or a knowledge base per paper/project helps solidify concepts.

---

## 2. Data Preprocessing & Cleaning

Before training any model, you must inspect, clean, and organize your dataset.

### Noise, Junk, and Missing Values (`NaN`)

* **What is Noise / Junk Data?** Noise refers to garbage values, corrupted entries, or missing/unrecoverable data in a dataset. For example, in the **Titanic dataset** (which contains names, ages, genders, etc.), many passengers died and their information could not be recovered, leaving missing values (`NaN` — *Not a Number*).
* **Why Cleaning Matters:** If you train a life-expectancy or disease-prediction model on 100 people with 100% accurate real-life age, gender, and medical data, your predictions will be reliable. If 10 of those 100 records contain false, missing, or noisy data, they will degrade the model's overall accuracy. Therefore, noisy and missing data must be filtered or handled during **preprocessing**.

### Handling Missing Data: `dropna()` vs. `fillna()`

* **Dropping Missing Values (`dropna`):** Simply deleting rows with missing values removes those records entirely. However, as Akash Sir pointed out, dropping every row with a missing value shrinks your dataset and wastes valid data in other columns (e.g., if a person's *age* is missing, dropping the row also destroys their valid *gender* and *disease* records).
* **Filling Missing Values (`fillna`):** Instead of deleting rows, data scientists often replace missing values with a placeholder or calculated value depending on the training goal:
* Filling with a constant (e.g., `1`, `5`, `10`, or `0`).
* Filling with the **mean/average** of that column (e.g., averaging the ages of 5 surrounding rows).
* Filling with the **neighboring value** (taking the age of the person in the row directly above or below, such as copying from *Braund* or *Heikkinen* to fill a missing age for *John Bradley*).



> **Concept Expansion — Data Imputation:**
> In Python's `pandas` library, handling missing values is known as **imputation**:
> * `df.dropna()` removes rows or columns containing `NaN`.
> * `df.fillna(value)` replaces `NaN` with a specific value, a column mean (`df['Age'].mean()`), or neighboring values using forward-fill (`method='ffill'`) or backward-fill (`method='bfill'`).
> 
> 

---

## 3. Data Slicing & Filtering

Slicing means extracting specific subsets of rows or columns from a dataset (whether arranged horizontally, vertically, as an array, or as a DataFrame) rather than working with the entire dataset at once.

* **Column & Basic Row Slicing:**
* Selecting a single column by heading (e.g., slicing by `Name`).
* Viewing the first 5 rows (`head()`), or slicing by index ranges—such as taking rows `1` through `5`, skipping them, and starting from row `6`, or declaring an explicit range like rows `5` to `20`.
* **Isolating Multiple Specific Rows:** Passing a list of specific row indices to look up exact records (e.g., row 1, row 5, row 10, row 6).
* **Position-Based Slicing (`iloc`):** Isolating rows and columns strictly using their numerical index positions.


* **Conditional Slicing:**
* Similar to `if-else` conditions learned in introductory programming, you can filter a dataset using logical conditions (e.g., showing only rows where `Age < 18`, or combining conditions like `Age < 20` AND `Sex == 'female'`).


* **Why Domain-Specific Data Splitting Matters:**
* Male and female biology, organs, and hormonal balances differ. If you train a model on a hormonal or organ-related medical condition and mix male and female records indiscriminately, the model may learn invalid patterns.
* Similarly, consider age and heart attacks: heart attacks in men typically occur after age 40–45, whereas heart attacks in 10-to-15-year-old children are extremely rare (<1%). If you feed unfiltered data containing rare anomalies or wrong age brackets into a model, it hurts real-world accuracy. Conditional slicing lets you isolate the exact demographic slice your model should learn from.



---

## 4. How Machine Learning Models Work (Intuition, Bias & Weights)

* **Trial, Error, and Pattern Narrowing:**
* Consider a real-world analogy: packaged *Jhalmuri* (puffed rice snack). Suppose *Pran* launches a popular spice mix, and competitors like *Ruchi* want to replicate the recipe. They have people taste it and guess the ingredients (ground spices, *garam masala*, etc.). They compile those guesses into a dataset and test combinations of 5 spices at a time. When one combination fails, they narrow down the options and try another. That iterative narrowing down of patterns is how an **algorithm** converges toward the true answer.


* **Probabilistic Assumptions, Not Guarantees:**
* No AI or ML model gives a 100% guaranteed answer; at the end of the day, a model outputs an **assumption/prediction**.
* In real-world testing, even if you test a cancer-detection model on 100 healthy blood samples and it falsely flags 10 as positive while getting 90 right, those 90 valid predictions are not useless. Every model carries some error rate.


* **Bias and Weights:**
* **Bias** reflects a model's tendency to favor patterns from the training data. Generally, excessive bias causes the model to rely too heavily on assumptions from its training set rather than generalizing well, while poorly tuned **weights** can cause low evaluation metrics (such as a low **F1 score**).
* However, lower bias is not universally "better" in every single scenario—in rare edge cases, a certain level of bias can actually outperform raw weights and be intentionally utilized.



> **Concept Expansion — Bias-Variance Tradeoff & F1 Score:**
> * **Weights & Bias:** In mathematical models (like linear regression or neural networks), **weights ($w$)** determine how strongly each input feature influences the output, while **bias ($b$)** shifts the decision threshold so the model fits the data properly.
> * **F1 Score:** A metric combining *Precision* (how many predicted positives were actually positive) and *Recall* (how many actual positives were caught). It is especially useful when datasets are imbalanced.
> 
> 

---

## 5. Data Visualization & Model Comparison

Visualization turns raw numbers into graphs and charts (such as pie charts, line plots, and bar/comparison charts) so you can interpret trends and prove why one model outperforms another.

* **Tracking Trends Over Time:** For example, plotting mortality rates from 1973 to 2018 immediately shows peaks (e.g., a spike to `80` in 1993) and fluctuations over time.
* **Comparing Models Across Dataset Sizes (Research Paper Example):**
* In a research paper comparison (e.g., comparing a baseline model like **QMCNet** against two other models across dataset sizes of `N = 1,000`, `N = 5,000`, and `N = 27,000`), each model is assigned a distinct color, and the baseline model is often plotted as a reference line.
* **Observing Patterns:**
* On small datasets (`1,000`), the baseline model might perform poorly while competing models score higher.
* On medium datasets (`5,000`), competing models may still outperform the baseline.
* On very large datasets (`27,000`), the baseline model (`QMCNet`) might achieve the highest score while others drop off—even if the margin is small (e.g., a `1%` or floating-point difference), plotting it visually makes that performance gap clear.




* **Consistency & Freedom of Choice:**
* Research papers do not mandate one specific chart type—any visualization that clearly demonstrates why your model outperforms others is valid.
* **Best Practice:** Keep model colors consistent across all charts in a paper or presentation (e.g., if Model A is purple in Chart 1, keep it purple in Chart 2) so readers do not get confused.



---

## 6. Image Data & Convolutional Neural Networks (CNNs)

* **How Computers Read Images:** A computer cannot "see" a graphical image the way humans do. Instead, it extracts pixel/bit values and converts the image into numerical arrays before feeding them into a model.
* **Workflow for Image Models (CNNs):**
1. Convert raw images into numerical representations (bit/pixel matrices).
2. Build a preprocessing pipeline using Python libraries (specifying features, kernels/filters, and transformations).
3. Feed the numerical dataset into the CNN model for training.


* While CNN calculations involve many mathematical steps under the hood, Python libraries automate the execution—your role is deciding which preprocessing steps and architectures to apply.

---

## 7. Support Vector Machines (SVM)

A **Support Vector Machine (SVM)** is a supervised learning algorithm used primarily for **binary classification** (separating data into two distinct classes, such as Class 1 vs. Class 2, or `+1` vs. `-1`).

### Core Terminology

* **Hyperplane (Decision Boundary):**
* A separating line or surface that divides two classes of data.
* Mathematically, if your data lives in $p$ dimensions, the hyperplane is a subspace of dimension **$p - 1$**:
* In **1D** (points on a single line), the hyperplane is **0D** (a single point).
* In **2D** (an $X$-$Y$ plane), the hyperplane is **1D** (a straight line).
* In **3D** (a room with length, width, and height), the hyperplane is **2D** (a flat wall or curtain dividing the room into two sides).




* **Support Vectors:**
* Out of all data points, the **support vectors** are the specific points closest to the hyperplane (measured via perpendicular / Euclidean distance). They "support" or define where the boundary sits.


* **Margin:**
* Parallel lines/planes are drawn touching the closest support vectors on each side of the main decision boundary. The distance (padding/buffer zone) between these parallel boundaries and the central hyperplane is the **margin**.
* **Hard Margin:** Strictly forbids any data points from falling inside or on the wrong side of the margin (requires perfectly separable data).
* **Soft Margin:** Allows some misclassifications or points inside the margin so the model can handle noisy, real-world data.



### How SVM Classifies a New Point (Mathematical Intuition)

* Once the hyperplane is trained on existing data points ($x_1, x_2, \dots$), you test a new point ($x$) by computing a **dot product** (multiplying corresponding coordinates and summing them up):
* For example, given two vectors $\mathbf{x} = (1, 1)$ and $\mathbf{x_1} = (1, 2)$, their dot product is $(1 \times 1) + (1 \times 2) = 1 + 2 = 3$.
* If $\mathbf{x} = (1, 1)$ and $\mathbf{x_2} = (1, -1)$, their dot product is $(1 \times 1) + (1 \times -1) = 1 - 1 = 0$.


* **Interpreting the Output Sign:**
* **Positive result (`+`):** The new point falls on the **Class +1** side.
* **Negative result (`-`):** The new point falls on the **Class -1** side.
* **Zero (`0`):** The point lies directly on the boundary—neither positive nor negative—meaning its classification is **uncertain**.


* *Note on Coding:* In practice, you do not calculate thousands of dot products manually; Python libraries compute the hyperplane, margins, and predictions automatically.

> **Concept Expansion — Euclidean Distance & SVM Decision Function:**
> * **Euclidean Distance:** Mentioned during the session as $\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$, this is the straight-line distance between two points in coordinate space, used to measure how far data points sit from a boundary.
> * **SVM Prediction Equation:** The general decision function referenced in the lecture slides is:
> 
> $$f(x) = \beta_0 + \sum_{i \in S} \alpha_i \langle x, x_i \rangle$$
> 
> 
> 
> where $\beta_0$ is the bias/intercept, $S$ is the set of support vectors, $\alpha_i$ are learned weights, and $\langle x, x_i \rangle$ is the **dot product** between the new point $x$ and each support vector $x_i$.
> 
> 

---

## 8. Feature Expansion (Handling Non-Linearly Separable Data)

Sometimes, two classes of data are mixed together in such a way that no straight line or flat hyperplane can separate them cleanly.

* **The 1D Problem:** Imagine crosses (`X`) and dots (`•`) arranged on a single straight line (1D) in the order `X — • — X`. No matter where you place a single dividing point (0D hyperplane), one side will always have mixed classes.
* **The 2D Paper Analogy (Bending into 3D):**
* Imagine a flat 2D sheet of paper with two classes mixed together so no single straight line can separate them.
* **Step 1 — Expand Dimensions (Feature Expansion):** In ML, *features*, *parameters*, and *dimensions* are closely related. By adding a new feature/dimension (moving from 1D $\rightarrow$ 2D, or 2D $\rightarrow$ 3D), the points gain space along the new axis. Physically, this is like **bending or folding the 2D sheet of paper** into a 3D curve so the middle section dips down while the outer edges rise up.
* **Step 2 — Cut in the Higher Dimension:** Now that the sheet is curved in 3D, you can slice cleanly between the raised and lowered sections using a flat 2D plane (like sliding a ruler/scale straight through the middle).
* **Step 3 — Project Back to the Original Dimension:** When you flatten the paper back to 2D (projecting the "shadow" from 3D back down to 2D), that single flat cut in 3D appears as **multiple clean dividing boundaries** in 2D, completely separating the classes that were previously impossible to divide.



> **Concept Expansion — The Kernel Trick:**
> What the speakers describe as "feature expansion" and "bending space into higher dimensions" is known in Machine Learning as the **Kernel Trick** (using kernels like Polynomial or RBF). Instead of manually computing expensive coordinates in 3D, 4D, or 5D space, a kernel function mathematically computes the dot products *as if* the data were projected into that higher dimension, allowing SVMs to draw non-linear boundaries effortlessly.
> 
>
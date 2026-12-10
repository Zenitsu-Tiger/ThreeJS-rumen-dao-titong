# 05 · 4×4 变换矩阵（`THREE.Matrix4`）

前面 4 章我们分别学了**位置位移（`Vector3`）**、**方向夹角（点乘/叉乘）**和**旋转姿态（欧拉角/四元数）**。这一章的 **`THREE.Matrix4`（4×4 矩阵）** 是 Three.js 底层把**「平移 + 旋转 + 缩放」打包成一张 16 格表格**的终极统一工具——你在 Three.js 里改 `position`、`rotation`、`scale`，最后全都会被引擎组装成一个 4×4 矩阵交给显卡（GPU）一次性算完！

本节基于 Three.js `0.174.0`，包含完整入口文件 `index.html`、`index.js`，4 个可切换的模型模块（`01_4x4矩阵.js`、`02_matrix4的应用.js`、`03_顶点坐标进行矩阵变换.js`、`mesh.js`），以及完全离线可双击打开的交互页面 `演示讲解矩阵变换实验室.html`。在 `index.js` 第 3 行修改 `import model from '...'` 即可切换模块在浏览器中观察。

> **验证范围说明**：已完成 `index.js` 与全部 4 个模型模块的审查和修复（移除弃用 `TWEEN.update()`、修正 `02` 中 `makeScale(2, 0, 0)` 压扁 Y/Z 轴与注释笔误、为 `02`/`03` 补充红点（原位置）与青点（变换后）对比渲染、修正 `mesh.js` 渲染前未更新父级矩阵的问题）；全部 5 个 JS 文件均通过 `node --check` 语法检查，核心矩阵乘积、坐标落点与本地/世界矩阵平移量均通过 Node.js 实算核验；3D 画面请用本地静态服务器打开 `index.html` 实机观察。

## 路线图

1. **为什么 3D 变换偏要用 4×4 矩阵？以及列优先存储（`01_4x4矩阵.js`）**：用大白话搞懂齐次坐标第 4 维 `w = 1` 的妙用，一眼看穿 16 格数组里哪格管平移、哪格管缩放。
2. **三大基础变换矩阵与 `applyMatrix4()`（`02_matrix4的应用.js`）**：不用手写 16 个数，用 `makeTranslation` / `makeRotationZ` / `makeScale` 一行造矩阵，并避开 `makeScale(2, 0, 0)` 压扁坑与原地修改坑。
3. **组合变换与矩阵乘法顺序（`03_顶点坐标进行矩阵变换.js`）**：吃透「**从右往左生效**」铁律，亲眼对比 `R × T`（先平移再旋转）与 `T × R`（先旋转再平移）完全不同的落点（**更正原笔记两处重大算错！**）。
4. **本地矩阵 `matrix` 与世界矩阵 `matrixWorld`（`mesh.js`）**：用「火车车厢」比喻秒懂父子嵌套矩阵乘法链，彻底避开渲染前打印全 `0` 和误调 `mesh.updateMatrixWorld()` 漏掉父级偏移的坑。
5. **实战高频 API 与避坑清单**：掌握 `decompose()` 拆矩阵、几何体静态烘焙 `geometry.applyMatrix4()`，以及 `matrixAutoUpdate` 真相（**更正原笔记错误的「性能优化」反例！**）。

---

## 1. 为什么非要用 4×4 矩阵？以及「列优先」存储（`01_4x4矩阵.js`）

**一句话结论**　3D 坐标只有 `(x, y, z)` 三个数，之所以硬要加第 4 维凑成 4×4 矩阵，是为了把**平移（加法）**也塞进**矩阵乘法**里，从而用一个矩阵一口气打包「缩放 + 旋转 + 平移」；而 Three.js 在内存里按**列优先**把这 16 个数竖着一列一列摊进 `mat4.elements` 数组。

### ① 为什么 3×3 搞不定平移，非要多加一个 `1`？（齐次坐标直觉）

你可以自己试一下：3×3 矩阵乘以 `(x, y, z)`，每一行都是 $a \cdot x + b \cdot y + c \cdot z$——**不管怎么配系数，都只能做乘法，变不出单独加上一个常数** $+T_x$！

数学家想了个绝妙的办法：**给每个 3D 点尾巴硬贴一个 `1`，变成四维齐次坐标 `(x, y, z, 1)`**！再把矩阵扩成 4×4，把平移量 `Tx, Ty, Tz` 塞进第 4 列，你看相乘会发生什么：

![平移矩阵乘以齐次坐标](./README.assets/image-20250812162404867.png)

拿第一行一步一步乘出来看：

$$
x' = 1 \cdot x + 0 \cdot y + 0 \cdot z + T_x \cdot 1 = x + T_x
$$

**奇迹发生了！** 乘法直接变出了加法 $x + T_x$！

> **顺手秒懂「点」和「方向向量」的齐次坐标区别**：
> - **3D 点**写成 `(x, y, z, 1)`：尾巴是 **`1`**，乘上平移列会加上 $T_x \cdot 1$ → **点会被平移搬走**。
> - **3D 方向向量**写成 `(x, y, z, 0)`：尾巴是 **`0`**，乘上平移列变成 $T_x \cdot 0 = 0$ → **方向箭头平移后朝向依然不变！**

### ② 16 个格子怎么分工？为什么平移藏在 `elements[12, 13, 14]`？

这是新手看 `mat4.elements` 时最容易懵的地方：**数学书习惯按「行」从左往右数，但 Three.js（为了和底层 WebGL/OpenGL 显卡一致）按「列优先」——先把第 1 列 4 个数装完，再装第 2 列、第 3 列、第 4 列！**

对照下面这张解剖图，3 秒就能永久记住 16 个下标的去处：

![Matrix4 16格功能分区与列优先数组映射图](./README.assets/diagram_matrix4_why_4x4.svg)

记住**两处黄金下标**就够实战用 90% 的场景：

- **平移量 `Tx, Ty, Tz`**：永远在第 4 列 → **`elements[12]`、`elements[13]`、`elements[14]`**（千万别当成 `elements[3]`！）。
- **纯缩放量 `Sx, Sy, Sz`**（无旋转时）：永远在主对角线 → **`elements[0]`、`elements[5]`、`elements[10]`**。
- **第 4 行底边**：普通 3D 变换矩阵永远固定是 **`0, 0, 0, 1`**（对应下标 `3, 7, 11, 15`）。

### ③ 最小可运行代码（来自 `01_4x4矩阵.js`）

```js
// 来自 01_4x4矩阵.js（模型模块）
const mat4 = new THREE.Matrix4(); // 默认创建 4×4 单位矩阵（不平移、不旋转、缩放为 1）

// 按「列优先」手动填入一个 X 轴平移 +50 的矩阵
mat4.elements = [
  1, 0, 0, 0,  // 第 1 列 (索引 0~3)
  0, 1, 0, 0,  // 第 2 列 (索引 4~7)
  0, 0, 1, 0,  // 第 3 列 (索引 8~11)
  50, 0, 0, 1, // 第 4 列 (索引 12~15)：Tx = 50, Ty = 0, Tz = 0
];
console.log('X 轴平移量 elements[12] =', mat4.elements[12]); // 50
```

> **小提示**：日常开发几乎**不需要手填 16 个数**！Three.js 准备了 `makeTranslation`、`makeRotationX/Y/Z`、`makeScale` 等便捷方法，下一节马上用起来。

---

## 2. 三大基础变换矩阵与 `applyMatrix4()`（`02_matrix4的应用.js`）

**一句话结论**　用 `makeTranslation`、`makeRotationZ`、`makeScale` 一行生成对应变换矩阵，再调 `p0.clone().applyMatrix4(mat4)` 就能把坐标点送去完成平移、旋转或缩放。

### ① 三大基础矩阵一行生成速查

| 变换类型 | 数学矩阵长什么样（直观了解即可） | Three.js 一行代码 |
| --- | --- | --- |
| **平移（Translation）** | 第 4 列填入 $T_x, T_y, T_z$ | `mat4.makeTranslation(50, 0, 0)` |
| **绕 Z 轴旋转（Rotation）** | 左上 2×2 填入 $\cos\theta, \pm\sin\theta$ | `mat4.makeRotationZ(Math.PI / 2)`（逆时针 90°） |
| **缩放（Scale）** | 主对角线填入 $S_x, S_y, S_z$ | `mat4.makeScale(2, 1, 1)`（仅 X 轴放大 2 倍） |

### ② 最小可运行代码（来自 `02_matrix4的应用.js`，含红/青双点渲染对比）

```js
// 来自 02_matrix4的应用.js（模型模块，已修复 makeScale(2,0,0) 与注释笔误）
const mat4 = new THREE.Matrix4();
// 可自由切换测试下面三种变换：
// mat4.makeTranslation(50, 0, 0);    // 平移：(50,0,0) → (100,0,0)
// mat4.makeRotationZ(Math.PI / 2);   // 旋转：(50,0,0) → (0,50,0)
mat4.makeScale(2, 1, 1);              // 缩放：(50,0,0) → (100,0,0)

const p0 = new THREE.Vector3(50, 0, 0);   // 原始点（红色）
const p = p0.clone().applyMatrix4(mat4);  // 先 clone 防改脏原坐标！变换后（青色）：(100, 0, 0)
```

### ③ 两个最容易踩的坑

1. **单轴缩放把另外两轴写成 `0`（原 `02` 代码踩过的坑）**：
   - ✅ `mat4.makeScale(2, 1, 1)`：只把 X 放大 2 倍，Y 和 Z **保持 `1`（原样不动）**。
   - ❌ `mat4.makeScale(2, 0, 0)`：把 Y 和 Z 乘以 `0`，会把任意 3D 模型直接压扁成一根扁线，且矩阵不可逆！
2. **`p.applyMatrix4(mat4)` 会原地改写 `p`**：如果还要保留原坐标 `p0` 画对照点或复用，务必写 `p0.clone().applyMatrix4(mat4)`！

---

## 3. 组合变换与矩阵乘法顺序（`03_顶点坐标进行矩阵变换.js`）

**一句话结论**　把多个矩阵乘成一个组合矩阵后一次性作用于点，既整洁又高效；但矩阵乘法**不满足交换律**，牢记铁律：**谁写在右边（离点 `p` 更近），谁先执行！**

### ① 为什么「从右往左」执行？看算式括号一眼秒懂

Three.js 采用**列向量右乘**（矩阵在左，点在右）：

$$
p' = (R \times T) \times p = R \times \underbrace{(T \times p)}_{\text{括号里先算！}}
$$

你看，**`T` 紧紧挨着点 `p`**，所以点 `p` 必然先吃掉 `T`（平移），变成中间点之后，再被左边的 `R`（旋转）转走！

对照下面这张对比图，从同一个起点 `p0 = (50, 0, 0)` 出发（`T` = 沿 X 平移 `+50`，`R` = 绕 `+Z` 逆时针转 `90°`）：

![矩阵乘法顺序生死对照图](./README.assets/diagram_matrix_mul_order.svg)

- **方案 A**：`R.clone().multiply(T)`（即 $R \times T$，**先平移再旋转**）：
  1. 先平移 `+50`：`(50, 0, 0)` → `(100, 0, 0)`
  2. 再绕原点逆时针转 `90°`：`(100, 0, 0)` → **`(0, 100, 0)`**
- **方案 B**：`T.clone().multiply(R)`（即 $T \times R$，**先旋转再平移**）：
  1. 先绕原点逆时针转 `90°`：`(50, 0, 0)` → `(0, 50, 0)`
  2. 再沿 X 平移 `+50`：`(0, 50, 0)` → **`(50, 50, 0)`**

> ⚠️ **原笔记两处重大勘误**：
> 1. 原 `README.md` 第 354 行把方案 B（先旋转再平移）算成了 `(100, 50, 0)`——**完全算错了！** `(50, 0, 0)` 绕原点转 90° 后 X 变成了 `0`（落在 `(0, 50, 0)`），再加 `+50` 正确结果是 **`(50, 50, 0)`**！
> 2. 原 `README.md` 第 152 行把 `S.multiply(T)`（`scaleMatrix × translationMatrix`）注释写成了「先缩放后平移」——**也说反了！** `S × T` 离点近的是 `T`，所以是**先平移（`+2`）再缩放（`×10`）**，平移量才会被放大成 `20`！真正的「先缩放、再旋转、最后平移」（游戏引擎最标准的 **TRS** 顺序）应该写成 **`T × R × S`**（即 `new THREE.Matrix4().multiply(T).multiply(R).multiply(S)`）！

### ② 最小可运行代码（来自 `03_顶点坐标进行矩阵变换.js`）

```js
// 来自 03_顶点坐标进行矩阵变换.js（模型模块）
const p0 = new THREE.Vector3(50, 0, 0);
const T = new THREE.Matrix4().makeTranslation(50, 0, 0);
const R = new THREE.Matrix4().makeRotationZ(Math.PI / 2);

// 先平移 T，再旋转 R → 把先执行的 T 放在右边！
// 注意用 R.clone().multiply(T)，避免原地改脏矩阵 R
const modelMatrix = R.clone().multiply(T);
const p = p0.clone().applyMatrix4(modelMatrix);
console.log('先平移再旋转后 p =', p); // (0, 100, 0)
```

---

## 4. 本地矩阵 `matrix` vs 世界矩阵 `matrixWorld`（`mesh.js`）

**一句话结论**　每个 Three.js 物体都有两张矩阵账本：**`matrix`（本地矩阵）**只记「我相对爸爸挪了多远」，**`matrixWorld`（世界矩阵）**记的是「把爷爷、爸爸和我自己一层层乘起来后，我相对世界原点的真实位置」。

### ① 火车车厢比喻（秒懂父子嵌套）

想象你在火车站（世界原点 `(0, 0, 0)`）：
- 火车（父级 `group`）已经开出站台 **`+10` 米**（`group.position.set(10, 0, 0)`）；
- 你（子级 `mesh`）在车厢里面又往前走了 **`(1, 2, 3)` 米**（`mesh.position.set(1, 2, 3)`）；
- 那么：
  - 你的**本地矩阵 `mesh.matrix`**：只管你在车厢里的相对位置 → 平移是 **`(1, 2, 3)`**。
  - 你的**世界矩阵 `mesh.matrixWorld`**：等于「爸爸的世界矩阵 × 你的本地矩阵」→ 平移是 **`(11, 2, 3)`**！

$$
\text{mesh.matrixWorld} = \text{group.matrixWorld} \times \text{mesh.matrix}
$$

![本地矩阵与世界矩阵传递链及更新避坑图](./README.assets/diagram_local_vs_world_matrix.svg)

### ② 最小可运行代码与「渲染前全是 0」大坑（来自 `mesh.js`）

```js
// 来自 mesh.js（模型模块，已修复未更新父级矩阵的问题）
const mesh = new THREE.Mesh(geometry, material);
mesh.position.set(1, 2, 3);

const group = new THREE.Group();
group.position.set(10, 0, 0);
group.add(mesh);

// ⚠️ 关键！在 renderer.render() 跑第一帧前，matrix 和 matrixWorld 都还没同步！
// ✅ 正确：从父级调用 updateMatrixWorld(true)，父子两级一次刷齐
group.updateMatrixWorld(true);

console.log('mesh 本地矩阵平移', mesh.matrix.elements.slice(12, 15));       // [1, 2, 3]
console.log('mesh 世界矩阵平移', mesh.matrixWorld.elements.slice(12, 15));  // [11, 2, 3]
console.log('group 世界矩阵平移', group.matrixWorld.elements.slice(12, 15)); // [10, 0, 0]
```

**最容易踩的两个坑**：
- ❌ **坑 1（什么都不调直接打印）**：在 `renderer.render()` 执行前，`mesh.matrix` 和 `mesh.matrixWorld` 全是默认单位矩阵（平移 `[0, 0, 0]`）！
- ❌ **坑 2（只调 `mesh.updateMatrixWorld()`）**：它只拿父级 `group` **当前旧的** `matrixWorld` 去乘，此时 `group` 还没更新，算出的结果依然是 `[1, 2, 3]`，漏掉了父级的 `+10`！要么对父级调 **`group.updateMatrixWorld(true)`**，要么对子级调 **`mesh.updateWorldMatrix(true, false)`**（第一个 `true` 表示先往上把所有父级刷新一遍！）。

---

## 5. 实战高频工具与避坑（了解即可）

### ① 把矩阵拆回位置、旋转、缩放：`decompose()`

拿到一个现成的 4×4 矩阵（比如 `mesh.matrixWorld`）想知道它代表的位置、四元数旋转和缩放，用 `decompose()` 一行拆箱（注意原笔记第 105 行漏写了点号 `new THREE Quaternion()`，正确写法如下）：

```js
const position = new THREE.Vector3();
const quaternion = new THREE.Quaternion();
const scale = new THREE.Vector3();

mesh.matrixWorld.decompose(position, quaternion, scale);
console.log('世界位置:', position); // Vector3 { x: 11, y: 2, z: 3 }
```

### ② 改「几何体顶点」vs 改「Mesh 对象」的区别

- **`geometry.applyMatrix4(mat4)`**：**永久修改**几何体内部所有顶点坐标（静态烘焙，比如调整模型旋转中心点，只做一次，不要放进每帧循环！）。
- **`mesh.position / rotation / scale`**：日常动画首选！每帧由 Three.js 自动合成 `mesh.matrix`。

> ⚠️ **原笔记第 428~440 行纠错**：原笔记声称“每帧改 `mesh.position / rotation` 是不好的做法，直接改 `mesh.matrix` 更好”——**这是错的！** 因为 Three.js 默认开启 `mesh.matrixAutoUpdate = true`，每帧 `renderer.render()` 都会用 `position/quaternion/scale` **直接覆写掉你手动改的 `mesh.matrix`**！除非你明确设置 `mesh.matrixAutoUpdate = false`（仅在大规模 `InstancedMesh` 或自定义骨骼矩阵时才需要），否则日常动画直接改 `mesh.position / rotation / quaternion` 才是最稳妥的正道！

### ③ 实用调试小函数：把 `elements` 按 4×4 矩阵整齐打印出来

```js
function printMatrix(matrix) {
  const e = matrix.elements;
  for (let row = 0; row < 4; row++) {
    let line = '│ ';
    for (let col = 0; col < 4; col++) {
      line += e[col * 4 + row].toFixed(2).padStart(7) + ' '; // 列优先索引 = col * 4 + row
    }
    console.log(line + '│');
  }
}
```

---

## 本节速记总表

| 概念 / API | 一句话记住 | 常见坑 |
| --- | --- | --- |
| 为什么是 4×4 齐次矩阵 | 加第 4 维 `w=1` 把**平移（加法）**统一进**矩阵乘法** | 点尾巴是 `1`（受平移影响），向量尾巴是 `0`（不受平移影响） |
| 列优先存储 `elements[0..15]` | 竖着一列一列存：**平移在 `12, 13, 14`**，纯缩放在 `0, 5, 10` | 别按行优先误把 `elements[3]` 当成 X 平移 |
| `makeTranslation / RotationZ / Scale` | 一行构造基础变换矩阵（会重置为对应矩阵） | 单轴缩放别把另两轴写 `0`，要写 `1`（`makeScale(2, 1, 1)`） |
| `A.clone().multiply(B)` | 组合矩阵 $A \times B$，**右边 `B` 先执行，左边 `A` 后执行** | 漏写 `.clone()` 会改脏 `A`；标准先缩放→旋转→平移是 `T × R × S` |
| `p.clone().applyMatrix4(M)` | 把矩阵变换应用到点坐标 `p` | 会原地改写 `p`，需保留原坐标必加 `.clone()` |
| `matrix` vs `matrixWorld` | 本地矩阵（相对父级）vs 世界矩阵（`父世界 × 自己本地`） | `render()` 前查询需先调 `group.updateMatrixWorld(true)` |
| `mat4.decompose(pos, quat, scale)` | 从 4×4 矩阵反拆出位置、四元数旋转、缩放 | 提前准备好 3 个目标容器对象传进去接收结果 |

---

## 章末小自测（先自己想，再展开核对）

<details>
<summary>1. 在 Three.js 中，执行 `const m = new THREE.Matrix4().makeTranslation(10, 20, 30)` 后，`m.elements[12]` 和 `m.elements[3]` 分别是多少？</summary>

**答：`m.elements[12] = 10`，`m.elements[3] = 0`。**
Three.js 按「列优先」存储，第 4 列平移量在索引 `12、13、14`（分别是 `10, 20, 30`）；索引 `3` 是第 1 列第 4 行，齐次底行固定为 `0`。
</details>

<details>
<summary>2. 已知点 `p = (50, 0, 0)`，`T = makeTranslation(50, 0, 0)`，`R = makeRotationZ(Math.PI / 2)`。执行 `p.clone().applyMatrix4(T.clone().multiply(R))` 后，新坐标是多少？</summary>

**答：`(50, 50, 0)`。**
组合矩阵是 `T × R`，右边的 `R` 先执行：`(50, 0, 0)` 先绕 `+Z` 逆时针转 90° 到 `(0, 50, 0)`，再被左边的 `T` 沿 X 轴平移 `+50`，落到 `(50, 50, 0)`。
</details>

<details>
<summary>3. 想用矩阵组合出 3D 引擎最标准的「先缩放 S → 再旋转 R → 最后平移 T」，应该怎么乘？</summary>

**答：`T × R × S`（即 `new THREE.Matrix4().multiply(T).multiply(R).multiply(S)`）。**
因为列向量在最右边（`T × R × S × p`），离 `p` 最近的 `S` 最先执行，其次 `R`，最后 `T`。
</details>

<details>
<summary>4. 父级 `group` 在 `(10, 0, 0)`，子级 `mesh` 在 `(1, 2, 3)`。在还没执行 `renderer.render()` 之前，如果只调用了 `mesh.updateMatrixWorld()` 就打印 `mesh.matrixWorld`，里面的平移量会是多少？怎么写才对？</summary>

**答：会错误地得到 `(1, 2, 3)`（漏掉了父级的 +10）！**
因为 `mesh.updateMatrixWorld()` 不会自动更新父级 `group` 的矩阵。应该调用 `group.updateMatrixWorld(true)` 或 `mesh.updateWorldMatrix(true, false)`，才能得到正确的世界平移 `(11, 2, 3)`。
</details>

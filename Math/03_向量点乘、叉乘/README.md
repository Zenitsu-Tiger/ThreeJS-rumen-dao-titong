# 03 · 向量点乘与叉乘

前两节我们用 `Vector3` 学会了“怎么走”和“怎么加速”。这一节给三维空间加上**感知几何关系**的两把瑞士军刀：**点乘（Dot Product）**用来算夹角、判前后、划扇形视野；**叉乘（Cross Product）**用来造垂线、判左右、判同异侧、算三角形法线、算面积甚至算点到直线的距离。

本节基于 Three.js `0.174.0`，包含完整入口文件 `index.html`、`index.js` 以及 11 个可切换的模型模块（`01_点乘运算.js` 至 `10_利用叉乘计算物体表面积.js`、`mesh.js`）和角色模型 `人.glb`。在 `index.js` 第 4 行修改 `import model from '...'` 的路径，即可在浏览器中切换观察任意一个示例。

> **验证范围说明**：已完成本节全部 12 个 JS 文件、资源路径与原 `README.md` 的审查和修正，并用 Node.js 对全部 11 个模型模块的向量数值、夹角、左右符号、法线、面积与距离结果做了逐项实算核验（全部 12 个 JS 文件通过语法检查）；3D 渲染画面请通过本地静态服务器运行 `index.html` 实机观察。

## 路线图

1. **点乘基础：算夹角与判前后（`01`~`03`）**：先用大白话理解“点乘 = 两个方向的对齐程度”，掌握 `dot()` 求余弦与夹角，以及凭正负号秒判物体在人前还是人后。
2. **点乘实战：扇形视野判定与可视化（`04`）**：在第 1 步“夹角余弦”的基础上叠加“距离 `< R`”，用 10 行数学逻辑搞定扇形警戒区判定，再拆解扇形网格的三角形拼接绘制。
3. **叉乘基础：垂直向量、右手法则与 `ArrowHelper`（`05`）**：对比点乘的“输出一个数”，掌握叉乘的“输出垂直于两向量的新向量”、顺序颠倒会反向，以及用 `ArrowHelper` 可视化箭头。
4. **叉乘判方向：左右方位与线段同侧/异侧（`06`~`07`）**：用第 3 步的右手法则判物体在人的左还是右（**更正原笔记正负号写反的错误**），再把叉乘与第 1 步的点乘组合起来判断两点在线段的同侧还是异侧。
5. **叉乘算几何：法线、面积、表面积与点到直线距离（`08`~`10`、`mesh.js`）**：把叉乘的**方向（法线）**和**模长（平行四边形面积）**吃透，一口气打通三角形法线、单三角形面积、遍历 `index` 累加模型表面积，以及点到直线的垂直距离。

---

## 1. 点乘基础：算夹角与判前后

**一句话结论**　点乘把两个向量相乘，结果是一个**普通数字（标量）**；如果两个向量都已经归一化为单位向量，这个数字就直接等于它们夹角的余弦值 $\cos\theta$。

### ① 为什么这么算：把点乘当成「两个方向的默契度打分」

想象你在黑暗的走廊里拿着手电筒往前照（方向 $\vec{a}$），旁边有一辆小车正朝方向 $\vec{b}$ 开：

- **完全同向**（夹角 $0^\circ$）：最默契，打满分 $+1$（$\cos 0^\circ = 1$）。
- **斜着朝前**（锐角 $0^\circ \sim 90^\circ$）：大体顺路，打正分（$> 0$）。
- **刚好垂直**（直角 $90^\circ$）：互不相干，打 $0$ 分（$\cos 90^\circ = 0$）。
- **斜着往后**（钝角 $90^\circ \sim 180^\circ$）：背道而驰，打负分（$< 0$）。
- **完全反向**（平角 $180^\circ$）：彻底对着干，打最低分 $-1$（$\cos 180^\circ = -1$）。

这就是点乘的几何公式与坐标公式为什么等价的底层直觉：

$$
\vec{a} \cdot \vec{b} = |\vec{a}| \cdot |\vec{b}| \cdot \cos\theta = a_x b_x + a_y b_y + a_z b_z
$$

只要先把 $\vec{a}$ 和 $\vec{b}$ 都归一化成单位向量（长度 $|\hat{a}| = |\hat{b}| = 1$），长度的影响被剥离掉，公式瞬间退化成最香的形式：

$$
\hat{a} \cdot \hat{b} = 1 \times 1 \times \cos\theta = \cos\theta
$$

### ② 一步一步算一遍（对应 `01_点乘运算.js` 与 `02_余弦值的计算.js`）

在 `01_点乘运算.js` 中，向量 $\vec{a} = (10, 10, 0)$，$\vec{b} = (20, 0, 0)$：

```text
1. 原始点乘：
   a · b = 10 × 20 + 10 × 0 + 0 × 0 = 200

2. 各自算长度并归一化：
   |a| = √(10² + 10² + 0²) = √200 ≈ 14.1421
   â   = (10/14.1421, 10/14.1421, 0) ≈ (0.7071, 0.7071, 0)
   |b| = 20
   b̂   = (1, 0, 0)

3. 单位向量点乘得余弦值：
   cosθ = 0.7071 × 1 + 0.7071 × 0 + 0 × 0 ≈ 0.707107

4. 反余弦求弧度，再转角度：
   rad = Math.acos(0.707107) ≈ 0.785398（即 π / 4）
   deg = rad × 180 / π = 45°
```

### ③ 最小可运行代码：求夹角与判前后

**关键参数先看清**

- `a.clone().normalize()`：先拷贝再归一化，避免原地改脏原向量。
- `THREE.MathUtils.clamp(cos, -1, 1)`：由于浮点数精度误差，单位向量点乘偶尔会算出 `1.0000000000000002`，直接传给 `Math.acos()` 会返回 `NaN`；用 `clamp` 夹在 `[-1, 1]` 内就能彻底杜绝。
- 方向向量口诀：**终点减起点**。从点 `p1` 指向点 `p2` 的向量是 `p2.clone().sub(p1)`；从人指向物体的向量是 `mesh.position.clone().sub(person.position)`。

```js
// 来自 02_余弦值的计算.js（模型模块）：已知三点坐标，求顶点 p1 的夹角
const p1 = new THREE.Vector3(0, 0, 0);
const p2 = new THREE.Vector3(20, 0, 0);
const p3 = new THREE.Vector3(10, 10, 0);

const a = p3.clone().sub(p1); // 向量 p1 → p3 = (10, 10, 0)
const b = p2.clone().sub(p1); // 向量 p1 → p2 = (20, 0, 0)

const cos = THREE.MathUtils.clamp(
  a.clone().normalize().dot(b.clone().normalize()),
  -1,
  1
);
const rad = Math.acos(cos);
const deg = THREE.MathUtils.radToDeg(rad);
console.log('p1对应角度的余弦值', cos); // 0.70710678...
console.log('p1对应夹角角度', deg);     // 45
```

```js
// 来自 03_点乘判定方向.js（模型模块）：判断物体在人的前方、后方还是正侧面
// 已知：person 在 (0, 0, 2)，mesh 在 (2, 0, -3)，人面向 -Z
const a = new THREE.Vector3(0, 0, -1); // 人的正前方单位向量
const b = mesh.position.clone().sub(person.position); // (2, 0, -5)
const bDir = b.clone().normalize();
const dot = a.dot(bDir); // ≈ 0.9285 > 0

if (dot > 0) {
  console.log('物体在人的前方');
} else if (dot < 0) {
  console.log('物体在人的后方');
} else {
  console.log('物体在人的正侧面（与朝向垂直）');
}
```

> **顺手提一句**：如果**只判断前后（正负号）**，其实连 `b.normalize()` 都可以省——因为向量长度永远是正数，乘上一个正数不会改变正负号。但养成归一化习惯，后续需要比较具体角度（如扇形视野）时就不会踩坑。

### ④ 最容易踩的坑：漏写 `.clone()` 改脏原向量 & 日志打印错变量

```js
// ✅ 正例：保留原向量 a、b 不变，后续还能继续算长度或复用
const cos = a.clone().normalize().dot(b.clone().normalize());

// ❌ 反例（原 01 / 02 踩过的坑）：直接对原向量调用 .normalize()
const cos = a.normalize().dot(b.normalize());
// 后果：a 和 b 的长度被原地改成了 1！后面再调 a.length() 拿到的是 1，而不是原来的长度！
```

另外，原 `02_余弦值的计算.js` 最后一行误写成 `console.log('p1对应角度的余弦值', deg)`（把角度 `45` 当成余弦值打印了），现已在代码中修正为分别打印 `cos`（`0.7071`）和 `deg`（`45`）。

---

## 2. 点乘实战：计算和绘制扇形区域（`04_计算和绘制扇形区域.js`）

**一句话结论**　判断物体有没有闯入 NPC 的扇形警戒区，数学上只要同时满足**两句话**：① 距离够近（$L < R$）；② 夹角够小（$\cos\theta > \cos(\text{angle} / 2)$）。复杂的 100 多行代码只是为了把扇形画出来给你看。

### ① 为什么「夹角更小」对应的是 `cos > rangeCos`（大于号）？

这是新手最容易写反符号的地方！对照 $\cos\theta$ 在 $0^\circ \sim 180^\circ$ 的变化规律一眼就记住：

- 角度越小（越靠近正前方 $0^\circ$），$\cos\theta$ **越大**（越接近 $1$）。
- 角度越大（越偏离正前方），$\cos\theta$ **越小**（往 $0$ 甚至 $-1$ 掉）。

以 `04_计算和绘制扇形区域.js` 的真实参数为例：扇形总张角 `angle = 60°`（左右各 $30^\circ$），半径 `R = 20`，人站在 `(0, 0, 20)` 面朝 `-Z`，立方体站在 `(2, 0, -30)`：

```text
1. 人指向物体的向量：
   b = (2, 0, -30) - (0, 0, 20) = (2, 0, -50)

2. 距离 L（必须先算长度，再归一化！）：
   L = √(2² + 0² + (-50)²) = √2504 ≈ 50.04

3. 实际方向夹角余弦：
   bDir = (2/50.04, 0, -50/50.04) ≈ (0.0400, 0, -0.9992)
   cos  = a · bDir = (0, 0, -1) · (0.0400, 0, -0.9992) ≈ 0.9992

4. 扇形边界半角（30°）对应的余弦阈值：
   rangeCos = cos(30°) = √3 / 2 ≈ 0.8660

5. 双条件联判：
   角度条件：cos (0.9992) > rangeCos (0.8660)  → ✅ 在 ±30° 角度范围内（夹角仅约 2.3°）
   距离条件：L (50.04) < R (20)               → ❌ 太远了，超出半径 20！
   最终判定：物体在扇形范围外 → 立方体变红 (0xff0000)
```

> 如果把立方体坐标改成 `mesh.position.set(2, 0, 5)`，距离变成 `15.13 < 20` 且 `cos ≈ 0.991 > 0.866`，两个条件同时满足，立方体就会立刻变绿！

### ② 核心判断逻辑：只要 10 行代码（简化版）

**关键参数先看清**

- `a`：角色正前方单位向量 `(0, 0, -1)`。
- `R`：扇形警戒半径（`20`）。
- `angle`：扇形总张角（`60°`），算边界余弦时记得先除以 `2` 得到半角 `30°`。

```js
// 来自 04_计算和绘制扇形区域.js 核心判定段（不画扇形，纯数学判定只需 10 行）
const a = new THREE.Vector3(0, 0, -1);
const b = mesh.position.clone().sub(person.position);
const L = b.length();                // ⚠️ 必须在归一化前取出真实距离
const bDir = b.clone().normalize();
const cos = a.dot(bDir);
const rad = THREE.MathUtils.degToRad(angle);
const rangeCos = Math.cos(rad / 2);  // 半角 30° 的余弦 ≈ 0.866

if (L < R && cos > rangeCos) {
  console.log('物体在扇形的范围内');
  mesh.material.color.setHex(0x00ff00); // 绿色：进入警戒区
} else {
  console.log('物体在扇形范围外');
  mesh.material.color.setHex(0xff0000); // 红色：安全区
}
```

### ③ 可视化拆解：扇形网格是怎么画出来的？（了解即可）

`04_计算和绘制扇形区域.js` 里还写了 `createPreciseSector()` 和 `createSectorOutline()`，目的纯粹是**在 3D 场景里画出黄色半透明扇形和红色左右边界线**，方便调试肉眼验证：

1. **半角转弧度 `halfAngleRad`**：
   ```js
   const halfAngleRad = THREE.MathUtils.degToRad(angle / 2); // 60° / 2 = 30° ≈ 0.524 rad
   ```
2. **均匀切分圆弧角度 `currentAngle`**：
   ```js
   const currentAngle = -halfAngleRad + (halfAngleRad * 2 * i) / segments;
   ```
   把 `[-30°, +30°]` 这总共 `60°` 均分成 `segments = 32` 份：
   - `i = 0`（起点）：`-0.524`（左边界 `-30°`）
   - `i = 16`（中点）：`0`（正前方 `0°`）
   - `i = 32`（终点）：`+0.524`（右边界 `+30°`）
3. **扇形其实是 32 个小三角形拼出来的**：
   GPU 只能画三角形，所以先把中心点 `(0, 0, 0)` 放进索引 `0`，再把圆弧上的 33 个点按顺序塞进 `vertices`（索引 `1`~`33`），最后用循环 `indices.push(0, i + 1, i + 2)` 连成 32 块“披萨切片”。
   ```text
       * --- * --- * --- *  (圆弧上的点 1..33)
        \   / \   / \   /
         \ /   \ /   \ /
          *-----●-----*     (中心点 0)
   ```
4. **为什么 Z 坐标前面带负号**：`x = Math.sin(currentAngle) * R`，`z = -Math.cos(currentAngle) * R`。因为人面向 `-Z`，当 `currentAngle = 0` 时，$\cos 0 = 1$，加上负号正好落在 `(0, 0, -R)` 正前方。
5. **`sectorGeometry.computeVertexNormals()`**：自动为每个顶点算出法向量（供受光材质计算明暗；这里用的 `MeshBasicMaterial` 不受光，写上是保持几何体完整的好习惯）。
6. **`model.add(sectorVisualization)`**：只算不 `add`，屏幕上什么都看不到；`add` 进场景组后，黄色扇形才会显示出来。

### ④ 最容易踩的坑：先 `normalize()` 再算距离 `L`

```js
// ✅ 正例：先量距离，再归一化算夹角
const L = b.length();
const bDir = b.clone().normalize();

// ❌ 反例：先原地 normalize()，再量距离
b.normalize();
const L = b.length(); // 永远等于 1！不管物体离人 50 米还是 5000 米，L < 20 永远成立！
```

---

## 3. 叉乘基础：生成垂直向量、右手法则与 `ArrowHelper`（`05_叉乘计算.js`）

**一句话结论**　点乘算出的是一个**数字**，而叉乘算出的是一个**全新的三维向量** $\vec{c} = \vec{a} \times \vec{b}$——它同时**垂直于两向量所在的平面**，方向由右手法则决定，长度等于 $\vec{a}$ 和 $\vec{b}$ 围成的平行四边形面积。

### ① 为什么这么算：右手法则与分量公式

把 $\vec{a}$ 和 $\vec{b}$ 想象成铺在水平桌面（XZ 平面）上的两根木棍，它们叉乘出来的 $\vec{c}$ 就像一根**垂直插在桌面上的旗杆**（沿着 Y 轴指天或指地）：

```text
        c (垂直于 a、b 所在平面)
        ↑
        |
        |
    a   |
   ──→  ●────→ b
       原点
```

旗杆到底指天还是指地？**伸出右手**：四指先顺着**第一个向量** $\vec{a}$ 的方向，再弯向**第二个向量** $\vec{b}$，大拇指指向的就是 $\vec{c}$ 的方向！

正因如此，**叉乘不满足交换律，顺序一换，方向立刻反转 180°**：

$$
\vec{a} \times \vec{b} = -(\vec{b} \times \vec{a})
$$

三维坐标下的分量计算公式（Three.js 源码 `crossVectors(a, b)` 的底层实现）：

$$
c_x = a_y b_z - a_z b_y
$$

$$
c_y = a_z b_x - a_x b_z
$$

$$
c_z = a_x b_y - a_y b_x
$$

> **记忆小口诀（轮换法）**：求 $x$ 就用 $y, z$ 交叉相减，求 $y$ 就用 $z, x$，求 $z$ 就用 $x, y$（始终沿着 $x \to y \to z \to x$ 循环）。

### ② 代入 `05_叉乘计算.js` 真实数值算一遍

代码中 $\vec{a} = (50, 0, 0)$（红色箭头，沿 `+X`），$\vec{b} = (30, 0, 30)$（绿色箭头，在 XZ 平面右前方）：

```text
cx = 0 × 30 - 0 × 0   = 0
cy = 0 × 30 - 50 × 30 = -1500
cz = 50 × 0 - 0 × 30  = 0

结果：c = (0, -1500, 0)，垂直指向 -Y（向下），长度 |c| = 1500
```

对照可视化调试界面可以直观看到：$\vec{a} \times \vec{b}$ 得到 `(0, -1500, 0)`，切换顺序为 $\vec{b} \times \vec{a}$ 后立刻变成 `(0, +1500, 0)`：

<img src="./README.assets/image-20251022144921894.png" alt="image-20251022144921894" style="zoom:50%;" />

<img src="./README.assets/image-20251022144939942.png" alt="image-20251022144939942" style="zoom:50%;" />

<img src="./README.assets/image-20251022145000706.png" alt="image-20251022145000706" style="zoom:50%;" />

<img src="./README.assets/image-20251022145015513.png" alt="image-20251022145015513" style="zoom:50%;" />

<img src="./README.assets/image-20251022145043189.png" alt="image-20251022145043189" style="zoom:50%;" />

### ③ `ArrowHelper` 参数说明与为什么 `arrowC` 要除以 30

`THREE.ArrowHelper(dir, origin, length, color)` 是 Three.js 用来把看不见的向量画成 3D 箭头的调试利器：

<img src="./README.assets/image-20251022145120914.png" alt="image-20251022145120914" style="zoom:50%;" />

**关键参数先看清**

- 参数 1 `dir`：**必须是单位向量**（`a.clone().normalize()`），只负责定朝向。
- 参数 2 `origin`：箭头起点坐标（如原点 `O = (0, 0, 0)`）。
- 参数 3 `length`：箭头画多长。
- 参数 4 `color`：十六进制颜色（如 `0xff0000` 红、`0x00ff00` 绿、`0x0000ff` 蓝）。

```js
// 来自 05_叉乘计算.js（模型模块）
const a = new THREE.Vector3(50, 0, 0);
const b = new THREE.Vector3(30, 0, 30);
const O = new THREE.Vector3(0, 0, 0);

const arrowA = new THREE.ArrowHelper(a.clone().normalize(), O, a.length(), 0xff0000);
const arrowB = new THREE.ArrowHelper(b.clone().normalize(), O, b.length(), 0x00ff00);

const c = new THREE.Vector3();
c.crossVectors(a, b); // 不修改 a 和 b，直接把 a × b 写入 c
// 等价写法：const c = a.clone().cross(b);

// 为什么要除以 30？因为 |a|=50, |b|≈42.4，叉乘模长 |c|=1500 太大，除以 30 缩放到 50 才方便观察！
const arrowC = new THREE.ArrowHelper(c.clone().normalize(), O, c.length() / 30, 0x0000ff);
group.add(arrowA, arrowB, arrowC);
```

### ④ 最容易踩的坑：`a.cross(b)` 会直接覆盖 `a`

```js
// ✅ 正例：用 crossVectors 写入新向量 c，或先 clone 再 cross
const c = new THREE.Vector3().crossVectors(a, b);
// 或者：
const c = a.clone().cross(b);

// ❌ 反例：直接调 a.cross(b)
const c = a.cross(b);
// 后果：a 自己被改写成了叉乘结果 (0, -1500, 0)，而且 c 和 a 指向同一个对象！
```

---

## 4. 叉乘判方向：左右方位与线段同侧/异侧（`06`~`07`）

**一句话结论**　在水平 XZ 平面上，因为叉乘的箭头只能竖直朝上（`c.y > 0`）或竖直朝下（`c.y < 0`），看一眼 `c.y` 的正负就能秒判左右；把两个点的叉乘结果再做一次点乘，就能秒判两点在线段的同侧还是异侧。

### ① 判断物体在人的左侧还是右侧（`06_利用叉乘判定方位.js`）

> ⚠️ **原笔记勘误**：原 `README.md` 在“判断物体在左边还是右边”一节中把正负号写反了（误把 `cross.y > 0` 写成右边），且漏写了 `.clone()`。此外原 `06_利用叉乘判定方位.js` 第 10 行把模型路径误写成了 `'../人.glb'` 导致 404，现已一并修正为 `'./人.glb'`。

站在 Three.js 的**右手坐标系**里，从头顶往下俯视 XZ 地面：人站在 `(0, 0, 20)`，面朝 `-Z`（`a = (0, 0, -30)`），那么人的**右手边是 `+X`**，**左手边是 `-X`**。

用公式 $c_y = a_z b_x - a_x b_z$ 代入 `06_利用叉乘判定方位.js` 的两组实测坐标：

```text
人朝向向量 a = (0, 0, -30)

情况 1：物体在人的左侧 (-X)，mesh = (-20, 0, -30)
  b  = (-20, 0, -30) - (0, 0, 20) = (-20, 0, -50)
  cy = (-30) × (-20) - 0 × (-50)  = +600 > 0  → 蓝色箭头朝上 (+Y) → 物体在人的左侧

情况 2：物体在人的右侧 (+X)，mesh = (20, 0, -30)
  b  = (20, 0, -30) - (0, 0, 20)  = (20, 0, -50)
  cy = (-30) × 20 - 0 × (-50)     = -600 < 0  → 蓝色箭头朝下 (-Y) → 物体在人的右侧

情况 3：物体在人的正前方或正后方中线上，b 与 a 共线
  cy = 0 → 叉乘为零向量 (0, 0, 0)
```

```js
// 来自 06_利用叉乘判定方位.js（模型模块，已修复 ./人.glb 路径与共线分支）
const a = new THREE.Vector3(0, 0, -30); // 人的正前方（-Z）
const b = mesh.position.clone().sub(person.position); // 人指向物体
const c = a.clone().cross(b);

if (c.y < 0) {
  console.log('物体在人的右侧');
} else if (c.y > 0) {
  console.log('物体在人的左侧');
} else {
  console.log('物体在人的正前方或正后方（共线）');
}
```

**怎么死活不忘正负号？** 用右手比划一下即可：四指先指向正前方（`a`），往**左**拐是逆时针，大拇指竖**向上**（`c.y > 0`）；往**右**拐是顺时针，大拇指扎**向下**（`c.y < 0`）。

### ② 判断两点在线段 `AB` 同侧还是异侧（`07_利用叉乘判定点的侧位.js`）

**核心思路**：站在 `p1` 看向 `A` 再转向 `B`，叉乘 $\vec{c}_1 = \overrightarrow{p_1A} \times \overrightarrow{p_1B}$；再站在 `p2` 看向 `A` 再转向 `B`，叉乘 $\vec{c}_2 = \overrightarrow{p_2A} \times \overrightarrow{p_2B}$。

- 如果 `p1` 和 `p2` 在线段 `AB` 的**同一侧**，从两点看过去，从 `A` 到 `B` 的旋转方向相同，$\vec{c}_1$ 和 $\vec{c}_2$ **指向同一方向**，单位点乘 $\cos\theta = +1$。
- 如果 `p1` 和 `p2` 在线段 `AB` 的**异侧**，绕行方向正好相反，$\vec{c}_1$ 和 $\vec{c}_2$ **一个朝天一个朝地**，单位点乘 $\cos\theta = -1$。

代入 `07_利用叉乘判定点的侧位.js` 的数值算一遍（`A = (0, 0, 10)`，`B = (100, 0, 10)`，`p1 = (20, 0, 40)`）：

```text
点 p1：a1 = A - p1 = (-20, 0, -30)，b1 = B - p1 = (80, 0, -30)
  c1 = a1 × b1 = (0, (-30)×80 - (-20)×(-30), 0) = (0, -3000, 0)

若 p2 = (80, 0, 40)（同侧）：
  a2 = (-80, 0, -30)，b2 = (20, 0, -30)
  c2 = (0, (-30)×20 - (-80)×(-30), 0) = (0, -3000, 0)
  cos = ĉ1 · ĉ2 = (0, -1, 0) · (0, -1, 0) = +1  → 同侧！

若 p2 = (80, 0, -30)（异侧）：
  a2 = (-80, 0, 40)，b2 = (20, 0, 40)
  c2 = (0, 40×20 - (-80)×40, 0) = (0, +4000, 0)
  cos = ĉ1 · ĉ2 = (0, -1, 0) · (0, +1, 0) = -1  → 异侧！
```

```js
// 来自 07_利用叉乘判定点的侧位.js（模型模块）
const a1 = A.clone().sub(p1);
const b1 = B.clone().sub(p1);
const a2 = A.clone().sub(p2);
const b2 = B.clone().sub(p2);

const c1 = a1.clone().cross(b1);
const c2 = a2.clone().cross(b2);
const cos = c1.clone().normalize().dot(c2.clone().normalize());

if (c1.lengthSq() === 0 || c2.lengthSq() === 0) {
  console.log('至少有一个点位于直线 AB 上');
} else if (cos > 0) {
  console.log('方向相同，两点在线段同侧');
} else {
  console.log('方向相反，两点在线段异侧');
}
```

### ③ 最容易踩的坑：叉乘顺序前后不一致

算 `p1` 时用了 `a1 × b1`（即 `p1→A` 叉乘 `p1→B`），算 `p2` 时也**必须**保持同样的 `A` 在前、`B` 在后（`a2 × b2`）。如果一边写成 `a1 × b1`、另一边顺手写成 `b2 × a2`，同侧和异侧的结论会彻底颠倒！

---

## 5. 叉乘算几何：法线、面积、表面积与点到直线距离（`08`~`10`、`mesh.js`）

叉乘的**方向**就是面的法线，叉乘的**长度（模长）**就是平行四边形的面积——这一节把这两项天赋用到极致。

### ① 计算三角形法线（`08_叉乘计算三角形法线.js`）

**一句话结论**　把三角形的两条边按顶点绕行顺序做叉乘，再归一化，得到的单位向量就是这个三角形的正面法线。

在 `08_叉乘计算三角形法线.js` 中，第一个三角形的三个顶点是 `p1(0, 0, 0)`、`p2(50, 0, 0)`、`p3(0, 100, 0)`（躺在 XY 平面上）：

```js
// 来自 08_叉乘计算三角形法线.js（模型模块，当前 index.js 默认加载此模块）
const p1 = new THREE.Vector3(0, 0, 0);
const p2 = new THREE.Vector3(50, 0, 0);
const p3 = new THREE.Vector3(0, 100, 0);

const a = p2.clone().sub(p1); // (50, 0, 0)
const b = p3.clone().sub(p2); // (-50, 100, 0)
const c = a.clone().cross(b); // (0, 0, 5000)
const normal = c.clone().normalize(); // (0, 0, 1) → 垂直指向 +Z！

const arrow = new THREE.ArrowHelper(normal, p3, 50, 0x0000ff);
group.add(mesh, arrow);
```

**为什么 `08` 写 `b = p3 - p2`，而 `09` 写 `b = p3 - p1`，结果完全一样？**

展开一下就秒懂：$\overrightarrow{p_2p_3} = \overrightarrow{p_1p_3} - \overrightarrow{p_1p_2}$，而任何向量叉乘自己都是零向量（$\vec{a} \times \vec{a} = \vec{0}$），所以：

$$
(\vec{p}_2 - \vec{p}_1) \times (\vec{p}_3 - \vec{p}_2) = (\vec{p}_2 - \vec{p}_1) \times (\vec{p}_3 - \vec{p}_1)
$$

> 只要保证沿着 `p1 → p2 → p3` 同一绕行方向，算出来的法线和面积一模一样！而 Three.js 默认 `side: THREE.FrontSide` 正是通过顶点**逆时针**绕行 + 右手法则决定哪一面是可见正面。

### ② 计算单个三角形面积（`09_利用叉乘计算面积.js`）

**一句话结论**　两个向量叉乘结果的长度 $|\vec{a} \times \vec{b}|$ 刚好等于它们张成的**平行四边形面积**，乘以 `0.5` 就是三角形面积。

#### 为什么这么算：底 × 高的几何直觉

平行四边形的面积永远是**底边 × 高**。把向量 $\vec{a}$ 当底边（长度 $|\vec{a}|$），向量 $\vec{b}$ 倾斜角度 $\theta$，那么垂下来的**高**就是 $|\vec{b}| \sin\theta$：

$$
S_{\text{平行四边形}} = |\vec{a}| \cdot (|\vec{b}| \sin\theta) = |\vec{a} \times \vec{b}|
$$

$$
S_{\text{三角形}} = \frac{1}{2} |\vec{a} \times \vec{b}|
$$

对照下面三张几何图示，无论夹角 $\theta$ 是直角、锐角还是钝角，这条公式都严丝合缝：

- **情况 1：直角**（夹角 $90^\circ$），高度 $= |\vec{b}| \times \sin 90^\circ = 10$，平行四边形面积 $= 10 \times 10 = 100$，三角形面积 $= 50$。
- **情况 2：锐角**（夹角 $60^\circ$），高度 $= |\vec{b}| \times \sin 60^\circ \approx 8.66$，平行四边形面积 $= 86.6$，三角形面积 $= 43.3$。
- **情况 3：钝角**（夹角 $120^\circ$），高度 $= |\vec{b}| \times \sin 120^\circ = |\vec{b}| \times \sin 60^\circ \approx 8.66$，面积依然正确！

<img src="./README.assets/image-20251022171713543.png" alt="image-20251022171713543" style="zoom:50%;" />

<img src="./README.assets/image-20251022171907305.png" alt="image-20251022171907305" style="zoom:50%;" />

<img src="./README.assets/image-20251022171731215.png" alt="image-20251022171731215" style="zoom:33%;" />

```js
// 来自 09_利用叉乘计算面积.js（模型模块；场景中的 50×50×50 立方体仅作占位参考）
const p1 = new THREE.Vector3(0, 0, 0);
const p2 = new THREE.Vector3(10, 0, 0);
const p3 = new THREE.Vector3(0, 10, 0);
const a = p2.clone().sub(p1); // (10, 0, 0)
const b = p3.clone().sub(p1); // (0, 10, 0)

const c = a.clone().cross(b); // (0, 0, 100)，模长 100
const area = c.length() * 0.5;
console.log('area', area); // 50
```

### ③ 遍历三角形累加计算物体表面积（`10_利用叉乘计算物体表面积.js`）

**一句话结论**　任何 3D 网格都是由一堆三角形拼起来的；从 `geometry.index` 每 3 个一组取出三角形的 3 个顶点坐标，调用第 ② 步的面积函数全部加起来，就是整个模型的表面积。

#### 先拆箱数据结构：`position` 和 `index` 长什么样？

以 `new THREE.BoxGeometry(50, 50, 50)` 为例：

```text
geometry
 ├─ attributes.position  → 24 个顶点（每个面 4 个顶点 × 6 个面），通过 getX(i)/getY(i)/getZ(i) 读坐标
 └─ index                → 36 个顶点索引（共 12 个三角形 × 每三角形 3 个索引）
      [ 0, 2, 1,   2, 3, 1,   4, 6, 5, ... ]
        └───┬───┘  └───┬───┘
        第1个三角形  第2个三角形
```

- 每个面尺寸是 $50 \times 50 = 2500$，拆成 2 个直角三角形，每个三角形面积 $= 1250$。
- 6 个面共 12 个三角形，总表面积 $S = 12 \times 1250 = 15000$（与手算 $6 \times 50^2 = 15000$ 完全一致）。

```js
// 来自 10_利用叉乘计算物体表面积.js（模型模块，已合并重复调用）
const pos = geometry.attributes.position;
const index = geometry.index;
let S = 0;

for (let i = 0; i < index.count; i += 3) {
  const i1 = index.getX(i);
  const i2 = index.getX(i + 1);
  const i3 = index.getX(i + 2);

  const p1 = new THREE.Vector3(pos.getX(i1), pos.getY(i1), pos.getZ(i1));
  const p2 = new THREE.Vector3(pos.getX(i2), pos.getY(i2), pos.getZ(i2));
  const p3 = new THREE.Vector3(pos.getX(i3), pos.getY(i3), pos.getZ(i3));

  const area = AreaOfTriangle(p1, p2, p3);
  S += area;
}
console.log('S', S); // 15000
```

**常见坑**：不是所有 `BufferGeometry` 都有 `geometry.index`！手写原始顶点（比如 `08_叉乘计算三角形法线.js`）或调用过 `.toNonIndexed()` 的几何体，`geometry.index` 是 `null`，此时要直接按 `for (let i = 0; i < pos.count; i += 3)` 顺序取 `i`、`i + 1`、`i + 2` 三个顶点。

### ④ 举一反三：用三角形面积反推「点到直线的距离」（`mesh.js`）

**一句话结论**　把点 `p` 和直线上的两点 `A`、`B` 连成一个三角形 `ApB`，用叉乘算出面积 $S$，再除以底边长 $|AB|$ 并乘以 `2`，就是点 `p` 到直线 `AB` 的垂直高度 $H$！

小学公式反着用：

$$
S = \frac{1}{2} \times \text{底} \times \text{高} \implies H = \frac{2S}{|AB|} = \frac{|\overrightarrow{pA} \times \overrightarrow{pB}|}{|AB|}
$$

代入 `mesh.js` 的真实坐标算一遍：`A = (0, 0, 0)`，`B = (100, 0, 0)`，`p = (50, 0, 30)`：

```text
1. 两条边向量：
   a = A - p = (-50, 0, -30)
   b = B - p = (50, 0, -30)

2. 叉乘算三角形面积：
   c = a × b = (0, (-30)×50 - (-50)×(-30), 0) = (0, -3000, 0)
   S = 0.5 × |c| = 0.5 × 3000 = 1500

3. 底边长与高（点到直线距离）：
   width = |B - A| = 100
   H     = (S / width) × 2 = (1500 / 100) × 2 = 30
```

结果 `H = 30`，刚好等于点 `(50, 0, 30)` 到 X 轴的垂直距离！

```js
// 来自 mesh.js（模型模块）
const a = A.clone().sub(p);
const b = B.clone().sub(p);
const c = a.clone().cross(b);
const S = 0.5 * c.length();

const AB = B.clone().sub(A);
const width = AB.length();
const H = (S / width) * 2;
console.log('H', H); // 30
```

---

## 本节速记总表

| 对比维度 | 点乘 `a.dot(b)` | 叉乘 `a.clone().cross(b)` / `c.crossVectors(a, b)` |
| --- | --- | --- |
| **返回类型** | 一个数字（标量） | 一个新的三维向量（垂直于 `a` 和 `b` 所在平面） |
| **几何公式** | $\|\vec{a}\|\|\vec{b}\|\cos\theta$（单位向量时直接等于 $\cos\theta$） | 模长 $\|\vec{a}\|\|\vec{b}\|\sin\theta$（平行四边形面积），方向看右手法则 |
| **交换顺序** | 满足交换律：$\vec{a}\cdot\vec{b} = \vec{b}\cdot\vec{a}$ | **反交换律**：$\vec{a}\times\vec{b} = -(\vec{b}\times\vec{a})$ |
| **原地修改** | ❌ 不修改调用者 | ⚠️ `a.cross(b)` **会改写 `a`**；`c.crossVectors(a, b)` 不改 `a`、`b` |
| **高频实战** | 算夹角、判前后、扇形视野检测、光照漫反射 | 判左右、判线段同异侧、算三角形法线、算面积/表面积、点到直线距离 |
| **符号速查** | $>0$ 锐角/前方；$=0$ 垂直；$<0$ 钝角/后方 | 面朝 `-Z` 时：`c.y > 0` 左侧，`c.y < 0` 右侧，`c.y = 0` 共线 |

---

## 章末小自测（先自己想，再展开核对）

<details>
<summary>1. 已知单位向量 a = (0, 0, -1) 表示角色朝向，人指向物体的向量 b = (3, 0, 4)，物体在人的前方还是后方？</summary>

**答：后方。**
`a · b = 0×3 + 0×0 + (-1)×4 = -4 < 0`（归一化后余弦值为 `-0.8 < 0`），夹角是钝角，说明物体在角色身后。
</details>

<details>
<summary>2. 扇形警戒区总张角 90°、半径 R = 10。若测得某物体距离 L = 8，且与正前方单位向量的点乘 cos = 0.6，物体在扇形内吗？</summary>

**答：不在扇形内。**
总张角 90° 对应的半角是 45°，阈值 `rangeCos = cos(45°) ≈ 0.707`。虽然距离 `8 < 10` 满足，但 `0.6 < 0.707`（夹角约 53° > 45°），角度超出了扇形范围。
</details>

<details>
<summary>3. 在 04_计算和绘制扇形区域.js 中，如果把 b.normalize() 写在了 const L = b.length() 前面，会发生什么 Bug？</summary>

**答：距离判定完全失效。**
`b.normalize()` 会原地把 `b` 的长度改成 `1`，后面算出的 `L` 永远等于 `1`，于是 `L < 20` 永远成立，无论物体离角色多远，只要在角度内就会被误判成“在扇形内”。
</details>

<details>
<summary>4. 角色面朝 -Z（a = (0, 0, -1)），物体在角色的正右边（b = (10, 0, 0)），则 c = a.clone().cross(b) 的结果是什么？c.y 是正还是负？</summary>

**答：`c = (0, -10, 0)`，`c.y` 为负。**
按公式 $c_y = a_z b_x - a_x b_z = (-1) \times 10 - 0 = -10 < 0$；用右手法则，四指从 `-Z` 转向 `+X` 是顺时针，大拇指朝下（`-Y`），表示物体在右侧。
</details>

<details>
<summary>5. 已知空间中三角形三个顶点 p1(0, 0, 0)、p2(4, 0, 0)、p3(0, 0, 6)，它的面积是多少？若按 p1 → p2 → p3 算叉乘 (p2-p1) × (p3-p1)，法线指向哪个轴？</summary>

**答：面积是 `12`，法线指向 `-Y` 轴 `(0, -1, 0)`。**
`a = (4, 0, 0)`，`b = (0, 0, 6)`；`a × b = (0, 0×0 - 4×6, 0) = (0, -24, 0)`；面积 $= 0.5 \times 24 = 12$，归一化法线为 `(0, -1, 0)`。
</details>

# 04-2 · 四元数（`THREE.Quaternion`）

上一节我们看到欧拉角虽然直观，但有「旋转顺序绕晕」和「万向节锁」两大死穴。**四元数（Quaternion）**就是 3D 引擎真正用来干重活的旋转武器——**不用被“四维超复数”的名字吓到，在 Three.js 实战里你根本不需要手算四元数乘法，只要把它当成「一根穿心烤肉签子（旋转轴）+ 拧多少度（旋转角）」就彻底通了！**

本节基于 Three.js `0.174.0`，包含完整入口文件 `index.html`、`index.js`，5 个可切换的模型模块（`01_四元数的旋转特性.js` 至 `04_四元数计算旋转方位.js`、`mesh.js`），配套模型 `bf109.glb`、`yak9.glb`、`工厂.glb`，以及独立演示页 `演示讲解四元数动画.html`。在 `index.js` 第 3 行修改 `import model from '...'` 即可切换模块观察。

> **验证范围说明**：已完成 `index.js` 与全部 5 个模型模块的审查修复（含修复 `mesh.js` 中 `'../工厂.glb'` 404 路径错误、`02`/`03`/`mesh.js` 多处角度注释笔误、清理弃用 `TWEEN.update()` 等），全部 JS 文件均通过 `node --check` 语法检查，核心旋转坐标、乘积结果、最短路径转轴与圆周坐标已通过 Node.js 实算核验；3D 动画画面请用本地静态服务器打开 `index.html` 实机观察。

## 路线图

1. **四元数直觉与旋转一个点（`01`）**：把四元数理解成「一根旋转轴 + 旋转角」，学会 `setFromAxisAngle()` 与 `applyQuaternion()`，并更正原笔记「顺时针/逆时针」笔误。
2. **给 3D 模型应用四元数（`02`）**：用 `model.quaternion.copy(q)` 旋转战斗机，理清 `model.quaternion` 与 `model.rotation` 的同步关系。
3. **四元数乘法与先后顺序（`03`）**：吃透「不满足交换律」、彻底分清 `multiply`（右乘 = 绕自身局部轴叠加）与 `premultiply`（左乘 = 绕世界固定轴叠加）。
4. **一行代码把向量 `a` 转到 `b`（`04`）**：用 `setFromUnitVectors(a, b)` 自动串联第 3 章的**叉乘（求转轴）+ 点乘（求夹角）**，走最短大圆弧对齐目标方向。
5. **综合实战：战斗机绕工厂盘旋（`mesh.js`）**：把极坐标圆周运动、`setFromUnitVectors` 实时追踪目标、附加倾斜姿态（更正原笔记坐标系矛盾）与切线飞行全部串成完整动画！

---

## 1. 四元数直觉与旋转一个点（`01_四元数的旋转特性.js`）

**一句话结论**　四元数内部存着 `(x, y, z, w)` 四个数，但你只要把它理解成「**往物体里插一根单位方向烤肉签子**（`axis`），**再按右手定则拧转角度**」（弧度 $\theta$），其余数学交给 `setFromAxisAngle()` 全自动搞定。

> ⚠️ **原笔记勘误**：原 `02_四元数/README.md` 第 186 行说“点 `A(30, 0, 0)` 绕 Z 轴**顺时针**旋转 90° 到 `B(0, 30, 0)`”是写反了！在 Three.js 右手系中，正对着 `+Z` 轴看 XY 平面，伸出右手大拇指指向 `+Z`，四指从 `+X` 弯向 `+Y` 是**逆时针**旋转 $90^\circ$！

![四元数烤肉签子直觉与半角原理图](./README.assets/diagram_quat_axis_angle.svg)

### ① 先拆箱四元数自己的 4 个数字：`(x, y, z, w)` 各代表什么？

千万别把四元数里的 `(x, y, z, w)` 当成 3D 坐标点！在数学里它写成 $q = w + xi + yj + zk$，当已知**单位旋转轴** $\hat{u} = (u_x, u_y, u_z)$ 和**目标旋转角** $\theta$ 时，4 个数字按下面方式分工：

$$
w = \cos\left(\frac{\theta}{2}\right)
$$

$$
(x,\ y,\ z) = (u_x,\ u_y,\ u_z) \cdot \sin\left(\frac{\theta}{2}\right)
$$

用人话翻译这 4 个数字的角色：

- **`w`（标量 / 稳定度旋钮）**：反映「**还剩多少没转**」，只跟半角 $\theta/2$ 有关。完全不转时 $w = 1$；转到 $180^\circ$ 时 $w = 0$。
- **`x, y, z`（旋转轴 + 旋转幅度）**：反映「**绕哪根烤肉签子转，以及转了多大力**」。比如只绕 `+Z` 轴 `(0, 0, 1)` 转，那么 `x = 0`、`y = 0`，只有 `z` 不为 `0`。
- **体检铁律**：只要 `axis` 是单位向量，永远满足 $x^2 + y^2 + z^2 + w^2 = 1$（单位四元数）。

看一张具体数值表（以绕 `+Z` 轴 `(0, 0, 1)` 旋转为例），3 秒就能看懂 `w` 和 `z` 怎么跟着目标角度 $\theta$ 变：

| 目标旋转角 $\theta$ | 半角 $\theta / 2$ | `w = cos(θ/2)` | `z = 1 × sin(θ/2)` | 四元数 `(x, y, z, w)` | 直观含义 |
| --- | --- | --- | --- | --- | --- |
| $0^\circ$（不转） | $0^\circ$ | `1` | `0` | `(0, 0, 0, 1)` | 单位四元数：原封不动 |
| $90^\circ$（本例） | $45^\circ$ | `0.7071` | `0.7071` | `(0, 0, 0.7071, 0.7071)` | 绕 `+Z` 逆时针转四分之一圈 |
| $180^\circ$（转半圈） | $90^\circ$ | `0` | `1` | `(0, 0, 1, 0)` | 绕 `+Z` 掉头 180° |
| $360^\circ$（转满一圈） | $180^\circ$ | `-1` | `0` | `(0, 0, 0, -1)` | 回到原点（`-q` 与 `q` 表示同一个 3D 姿态！） |

### ② 再拆箱三明治公式 $p' = q \cdot p \cdot q^{-1}$：4 个符号是谁？为什么半角能转满整角？

很多同学看到 $p' = q \cdot p \cdot q^{-1}$ 会一头雾水：「这 4 个字母分别是什么？而且为什么 `w` 里角度只写了半角 $\theta/2$，物体却转了一整份 $\theta$？左边乘 `q`、右边乘反向 `q⁻¹`，不会互相抵消成 0 吗？」

先看下面这张拆解图，再跟着两步数字算例走一遍，所有疑问一次打穿：

![四元数三明治公式四符号拆箱与两步接力转满90度图解](./README.assets/diagram_quat_sandwich_steps.svg)

#### 第一层：认清公式里的 4 个符号

$$
p' = q \cdot p \cdot q^{-1}
$$

1. **`p`（被旋转的原始 3D 点）**：把 3D 点 `(30, 0, 0)` 尾巴临时补一个 `w = 0`，凑成 4 个数的 `(30, 0, 0, 0)`（数学上写作 `30i`，叫纯四元数），才能参与四元数乘法。
2. **`q`（正向半角四元数）**：装了旋转轴和**半角 `45°`**，本例为 `(0, 0, +0.7071, 0.7071)`（写作 $0.7071 + 0.7071k$）。
3. **`q⁻¹`（共轭 / 反向四元数）**：把 `q` 的 **`w` 保持不动，`x, y, z` 全部加负号**（相当于旋转轴反过来拧半角 `45°`），本例为 `(0, 0, -0.7071, 0.7071)`（写作 $0.7071 - 0.7071k$）。
4. **`p'`（算出来的旋转后新点）**：结果 `(0, 30, 0, 0)`（写作 `30j`），取前 3 个数就是 3D 坐标 `B = (0, 30, 0)`！

#### 第二层：为什么「乘一次 `q` 不行，非要左右夹心」？而且为什么不会抵消，反而凑成整角？

- **为什么不能只算左边 `q · p`？**
  四元数生活在 4 维空间里。如果只做一次左乘 `q · p`：它虽然把点在 3D 平面里转了**前半程 `+45°`**，但同时会产生一个副作用——把点往看不见的第 4 维歪扭了 `+45°`（跑出 3D 世界了！）。
- **为什么右边补乘一个带负号的 `q⁻¹`，非但没抵消，反而把角度凑成了整份 `90°`？**
  - 在 **4D 副作用维度**上：右乘反向 `q⁻¹` 刚好把歪出去的 `+45°` 反向掰回 `-45°`，副作用彻底清零，把点拉回 3D 世界！
  - 在 **3D 旋转平面**上：四元数乘法不满足交换律（`k·i = +j`，但调换顺序到右边变成 `i·k = -j`，多出一个负号！）。**「右乘调换顺序带来的负号」×「`q⁻¹` 自己带的负号」= 负负得正！** 所以右乘 `q⁻¹` 在 3D 平面里**顺着同一个方向又推了后半程 `+45°`**！
- **合体结算**：
  - 3D 旋转角：$+45^\circ\text{（左乘 } q\text{）} + 45^\circ\text{（右乘 } q^{-1}\text{）} = \mathbf{90^\circ}$（刚好转满一整份 $\theta$！）
  - 如果 `q` 里傻傻存了整角 $90^\circ$，两步一叠加就会一口气转成 $180^\circ$（**转过头两倍！**）——这就是为什么 `w` 必须用半角 $\cos(\theta / 2)$！

#### 第三层：真刀真枪用数字乘一遍（亲眼看到 `0° → 45° → 90°`！）

以 `01_四元数的旋转特性.js` 的真实坐标 `A = (30, 0, 0)`（即 `p = 30i`）绕 `+Z` 转 `90°` 为例。记 $s = \cos 45^\circ = \sin 45^\circ \approx 0.7071$（且 $s^2 = 0.5$），用三条基本乘法规则（$k \cdot i = +j$，$i \cdot k = -j$，$j \cdot k = +i$）：

```text
已知：p = 30i，q = s + s·k，q⁻¹ = s - s·k（其中 s ≈ 0.7071，s² = 0.5）

第 1 步（只算左乘 q · p）：
  (s + s·k) · (30i)
  = 30s·i + 30s·(k·i)
  = 30s·i + 30s·j
  ≈ 21.21i + 21.21j
  👉 看坐标 (21.21, 21.21, 0)：刚好从 X 轴逆时针转了前半程 +45°！

第 2 步（把第 1 步结果再右乘 q⁻¹ = s - s·k）：
  (30s·i + 30s·j) · (s - s·k)
  = 30s²·i - 30s²·(i·k) + 30s²·j - 30s²·(j·k)
  = 30s²·i - 30s²·(-j)  + 30s²·j - 30s²·(+i)   ← 注意 -(-j) 负负得正！
  = (30s² - 30s²)·i + (30s² + 30s²)·j
  = 0·i + 60 × 0.5·j
  = 30j
  👉 看坐标 (0, 30, 0)：又顺着推了后半程 +45°，合计正好转满 90° 落到 B(0, 30, 0)！
```

> **实战宽心丸**：上面手算只是为了帮你彻底破除「为什么半角能转满整角」的神秘感。写 Three.js 代码时你**永远不用手算 `i, j, k`**，调用 `quaternion.setFromAxisAngle(axis, rad)` 和 `A.clone().applyQuaternion(quaternion)`，引擎全自动在底层帮你算完！

### ③ 最小可运行代码（来自 `01_四元数的旋转特性.js`）

**关键参数先看清**

- `quaternion.setFromAxisAngle(axis, angle)`：参数 1 `axis` **必须是单位向量**（如 `(0, 0, 1)`；若写 `(0, 0, 10)` 必须先 `.normalize()`，否则结果错误）；参数 2 `angle` 是**弧度制**（填整角，例如转 90° 就直接填 `Math.PI / 2`，Three.js 内部会自动除以 2！）。
- `A.clone().applyQuaternion(quaternion)`：`applyQuaternion` 会**原地修改**调用者 `A`，所以必须先 `.clone()` 才能保住黄球坐标 `A` 不变！

```js
// 来自 01_四元数的旋转特性.js（模型模块）
const A = new THREE.Vector3(30, 0, 0);

const quaternion = new THREE.Quaternion();
// 绕 +Z 轴逆时针旋转 90°（直接传整角 Math.PI / 2，Three.js 内部自动按半角 π/4 生成 q）
quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);

// 先 clone 再应用四元数，避免原地改脏原坐标 A
const B = A.clone().applyQuaternion(quaternion);
console.log('B', B); // Vector3 { x: 0, y: 30, z: 0 }（浮点近似）
```

### ④ 最容易踩的坑：旋转轴忘了归一化 / 忘了 `.clone()` / 自己又手动把角度除以 2

```js
// ✅ 正例：旋转轴先归一化，角度直接传「目标整角」
const axis = new THREE.Vector3(1, 1, 0).normalize();
quaternion.setFromAxisAngle(axis, Math.PI / 2); // 想转 90° 就传 90° 的弧度

// ❌ 反例 1：把长度不为 1 的向量直接当旋转轴传进去
quaternion.setFromAxisAngle(new THREE.Vector3(1, 1, 0), Math.PI / 2);
// 后果：四元数长度不再是 1，旋转出来的点 B 会被错误放大变形！

// ❌ 反例 2：以为公式要半角，调用 API 时自己又手动除以 2
quaternion.setFromAxisAngle(axis, Math.PI / 4); // 想转 90° 却传了 45°，实际只会转 45°！
```

---

## 2. 给 3D 模型应用四元数（`02_四元数的模型使用.js`）

**一句话结论**　点坐标旋转用 `vector.applyQuaternion(q)`，而整个 3D 网格/模型直接把四元数复制给 `model.quaternion` 即可。

```js
// 来自 02_四元数的模型使用.js（模型模块，已修正注释 90度 → 30度）
const quaternion = new THREE.Quaternion();
// 绕 X 轴旋转 30°（Math.PI / 6）
quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 6);
model.quaternion.copy(quaternion);
```

- `model.quaternion` 是 Three.js 每个 `Object3D` 自带的姿态属性，和 `model.rotation`（欧拉角）底层联动。
- **注意区别**：`model.quaternion.copy(q)` 是**直接覆盖**成新姿态；想在当前姿态上**叠加**一个旋转，要用下一节的 `multiply()`！

---

## 3. 四元数乘法与先后顺序（`03_四元数的乘积计算.js`）

**一句话结论**　把多次旋转合并成一次，就用四元数乘法 `multiply()`；它和叉乘一样**不满足交换律**，而且 `multiply()`（右乘）和 `premultiply()`（左乘）分别对应**局部轴叠加**与**世界轴叠加**！

### ① 为什么顺序一换，飞机姿势就不一样？

在 `03_四元数的乘积计算.js` 中，定义了两个 $30^\circ$（`Math.PI / 6`，原代码注释误写成了 60°，已修正）的旋转：

- `q1`：绕 Z 轴转 $30^\circ$
- `q2`：绕 X 轴转 $30^\circ$

下面先看坐标轴对比图，再看战斗机实拍（两种顺序各两张视角），一眼就能看出顺序颠倒后的明显区别：

![四元数乘法顺序坐标轴对比](./README.assets/image-20250808164619101.png)

- `model.quaternion.multiply(q2).multiply(q1)`（对应结果 `q2 * q1`，按世界轴先 Z 后 X / 按局部轴先 X 后 Z）：

<img src="./README.assets/image-20250808164638718.png" alt="image-20250808164638718" style="zoom: 67%;" />

<img src="./README.assets/image-20250808164755467.png" alt="image-20250808164755467" style="zoom:67%;" />

- `model.quaternion.multiply(q1).multiply(q2)`（对应结果 `q1 * q2`，按世界轴先 X 后 Z / 按局部轴先 Z 后 X）：

<img src="./README.assets/image-20250808164709359.png" alt="image-20250808164709359" style="zoom:67%;" />

<img src="./README.assets/image-20250808164819946.png" alt="image-20250808164819946" style="zoom:67%;" />

### ② 彻底分清 `multiply`（右乘）与 `premultiply`（左乘）

新手最容易被「到底从左往右生效，还是从右往左生效」绕晕。对照下面这张图，记住**「读法 A 与读法 B 是同一件事的两面」**就再也不晕：

![四元数乘法顺序与右乘左乘速查图](./README.assets/diagram_quat_multiply_order.svg)

```js
// 来自 03_四元数的乘积计算.js（模型模块，已修正注释 60度 → 30度）
const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 6); // Z 轴 30°
const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 6); // X 轴 30°

// 链式右乘得到 Q = q1 * q2：
// 局部视角 = 先绕自身 Z 转 30°，再绕转歪后的新自身 X 转 30°
// 世界视角 = 先绕世界 X 转 30°，再绕世界 Z 转 30°（两种视角数学完全等价！）
model.quaternion.multiply(q1).multiply(q2);
```

### ③ 最容易踩的坑：`multiply()` 会原地改写调用者！

```js
// ✅ 正例：保留初始姿态 q0 不变，每帧从 q0.clone() 出发重新组合
const newQ = q0.clone().multiply(q);

// ❌ 反例：在渲染循环里直接写 q0.multiply(q)
const newQ = q0.multiply(q);
// 后果：q0 自己每帧都在被改写累乘，飞机越转越疯！
```

---

## 4. 一行代码把向量 `a` 转到 `b`：`setFromUnitVectors`（`04_四元数计算旋转方位.js`）

**一句话结论**　不用自己算旋转轴、也不用算角度——只要把「**模型当前朝向单位向量** `a`」和「**想要转向的目标单位向量** `b`」丢给 `q.setFromUnitVectors(a, b)`，Three.js 底层直接调用上一章学的**叉乘 + 点乘**算出最短路径四元数！

### ① 底层原理：第 3 章的点乘和叉乘在这里合体了！

看着下面这张图，你会瞬间觉得上一章熬的功夫全值了：

1. **旋转轴（哪根烤肉签子？）**：用**叉乘** $\vec{a} \times \vec{b}$ 算出同时垂直于 `a` 和 `b` 的旋转轴并归一化。
2. **旋转角度（拧几度？）**：用**点乘** $\theta = \arccos(\hat{a} \cdot \hat{b})$ 算出两方向的最短夹角。
3. **打包成四元数**：代入 $w = \cos(\theta/2)$、$(x, y, z) = \text{axis} \cdot \sin(\theta/2)$。

![setFromUnitVectors 串联第3章点乘叉乘原理图](./README.assets/diagram_quat_unit_vectors.svg)

以 `04_四元数计算旋转方位.js` 真实数值核验：

```text
原始方向 a = (0, 0, -1)
目标方向 b = (-1, -1, -1).normalize() ≈ (-0.5774, -0.5774, -0.5774)

1. 点乘算夹角：a · b = (-1) × (-0.5774) = +0.5774 → θ = arccos(0.5774) ≈ 54.74°
2. 叉乘算转轴：a × b 归一化后 ≈ (-0.7071, +0.7071, 0)
3. setFromUnitVectors(a, b) 一步自动生成四元数并让机头从红箭头转向绿箭头！
```

### ② 最小可运行代码

```js
// 来自 04_四元数计算旋转方位.js（模型模块）
const a = new THREE.Vector3(0, 0, -1);                // 原始方向（单位向量）
const b = new THREE.Vector3(-1, -1, -1).normalize();  // 目标方向（必须先归一化！）

group.add(new THREE.ArrowHelper(a, model.position, 50, 0xff0000)); // 红：原朝向
group.add(new THREE.ArrowHelper(b, model.position, 50, 0x00ff00)); // 绿：目标朝向

const quaternion = new THREE.Quaternion();
quaternion.setFromUnitVectors(a, b);
model.quaternion.copy(quaternion);
```

### ③ 高频实战延伸与避坑

- **必踩坑**：`setFromUnitVectors(a, b)` 名字里就写着 **UnitVectors（单位向量）**，传进去之前 `a` 和 `b` **必须都已经归一化**，否则四元数计算会出错！
- **平滑过渡补一招（了解即可）**：`model.quaternion.copy(q)` 是一瞬间“咔嚓”拧过去的；如果想让飞机丝滑地慢慢转过去，每帧调用**球面线性插值**：`model.quaternion.slerp(targetQ, 0.05)`（自动走球面最短弧线，绝不抽风）。
- **其他常见套路**：让物体顶面法线 `(0, 1, 0)` 贴合斜坡表面法线 `surfaceNormal` → `q.setFromUnitVectors(objectUp, surfaceNormal)`。

---

## 5. 综合实战：战斗机绕工厂盘旋飞行（`02_四元数/mesh.js`）

**一句话结论**　用极坐标 `(R·cos(angle), H, R·sin(angle))` 让飞机沿圆形轨道移动，每帧重算目标方向 `b`，再用 `q0.clone().multiply(q)` 实时更新飞机姿态。

> ⚠️ **原代码与原笔记两处勘误**：
> 1. 原 `02_四元数/mesh.js` 第 13 行写了 `loader.load('../工厂.glb')` 导致 404，现已修正为 `'./工厂.glb'`；同时修正了 `-Math.PI / 6` 写着「45 度」的注释错误（实为 **-30°**，并将常量四元数提到 `loop()` 外面避免每帧重复新建）。
> 2. 原 `02_四元数/README.md` 第 508 行误把 `.multiply(rollQuaternion)` 说成「世界坐标系旋转」，与第 528 行自相矛盾——前面第 3 节已讲清：**右乘 `.multiply()` 叠加上去的本来就是物体自身的局部旋转**！

### ① 极坐标圆周轨道与两种飞法对照

![战斗机绕工厂盘旋飞行俯视图](./README.assets/diagram_quat_orbit.svg)

飞机固定在高度 `y = H = 30` 的水平 XZ 面上绕原点以半径 `R = 100` 转圈：

$$
x = R \cdot \cos(\text{angle}), \qquad z = R \cdot \sin(\text{angle})
$$

- `angle = 0` → `(100, 30, 0)`（`+X` 方向）
- `angle = π / 2` → `(0, 30, 100)`（`+Z` 方向）
- `angle = π` → `(-100, 30, 0)`（`-X` 方向）
- `angle = 3π / 2` → `(0, 30, -100)`（`-Z` 方向）

### ② 两种机头朝向写法对比

```js
// 来自 02_四元数/mesh.js（模型模块核心循环）
const a = new THREE.Vector3(-1, 0, 0);        // 飞机加载进来默认机头方向
const target = new THREE.Vector3(0, H, 0);    // 绕转圆心（工厂中心正上方）
const q0 = plane.quaternion.clone();          // 记录初始姿态（每帧复用，绝不原地改写！）

const rollQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 6); // 局部 X -30°
const roll2Quaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 10); // 局部 Z +18°

function loop() {
  requestAnimationFrame(loop);
  angle += 0.01;
  plane.position.x = R * Math.cos(angle);
  plane.position.z = R * Math.sin(angle);

  // 【做法 1（当前启用）】：机头指向圆心 target
  const b = target.clone().sub(plane.position).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(a, b);

  // 如果想让机头严丝合缝正对圆心，直接写 q0.clone().multiply(q) 即可；
  // 下面额外右乘了 rollQuaternion 和 roll2Quaternion，所以飞机呈现侧倾压弯的姿态！
  const newQ = q0.clone().multiply(q).multiply(rollQuaternion).multiply(roll2Quaternion);
  plane.quaternion.copy(newQ);

  // 【做法 2（更像真实盘旋，原文件已注释备用）】：机头沿切线方向飞
  // 巧妙之处：把下一瞬间（angle + 0.001）的位置算出来，「下一刻位置 - 当前位置」就是此刻前进的切线方向，不用背求导！
  // const x2 = R * Math.cos(angle + 0.001);
  // const z2 = R * Math.sin(angle + 0.001);
  // const bTangent = new THREE.Vector3(x2 - plane.position.x, 0, z2 - plane.position.z).normalize();
  // const qTangent = new THREE.Quaternion().setFromUnitVectors(a, bTangent);
  // plane.quaternion.copy(q0.clone().multiply(qTangent));
}
```

### ③ 为什么飞机机头没有严格对准工厂中心？

两个直接原因：
1. 代码在 `q0.clone().multiply(q)` 后面**额外右乘了 `rollQuaternion`（局部 X 轴 `-30°`）和 `roll2Quaternion`（局部 Z 轴 `+18°`）**，这会把机头偏离原本对准圆心的方向；去掉后面两个 `.multiply(...)` 机头就会严丝合缝指着圆心。
2. 顺便注意第 21 行 `plane.rotation.y = Math.PI / 4` 被存进了 `q0`，而 `q` 是用默认方向 `a = (-1, 0, 0)` 算出来的，所以 `q0` 本身也会给最终朝向带上一个固定的 `45°` 初始偏角！想彻底校准，把初始偏角清零或让 `a` 与 `q0` 后的真实机头方向对齐即可。

---

## 本节速记总表

| 高频 API | 干什么用 | 最容易踩的坑 |
| --- | --- | --- |
| `q.setFromAxisAngle(axis, rad)` | 按「旋转轴 + 弧度」构造四元数 | `axis` **必须是单位向量**；`rad` 是弧度不是角度 |
| `vec.clone().applyQuaternion(q)` | 用四元数旋转一个点/向量 | 会**原地修改** `vec`，务必先 `.clone()` |
| `model.quaternion.copy(q)` | 直接设置 3D 模型的朝向姿态 | 会**整体覆盖**原姿态，不是叠加 |
| `q1.clone().multiply(q2)` | 右乘组合旋转（绕**局部轴**顺着叠加） | **不满足交换律**；且会原地改写 `q1`，循环里必加 `.clone()` |
| `q1.clone().premultiply(q2)` | 左乘组合旋转（绕**世界轴**整体叠加） | 容易和 `multiply` 搞反 |
| `q.setFromUnitVectors(a, b)` | 自动算最短路径，把方向 `a` 转到 `b` | `a`、`b` **都必须先归一化**成单位向量 |
| `q.slerp(targetQ, t)` | 球面平滑插值过渡（`0 < t < 1`） | 想要丝滑转向动画时用它代替瞬间 `copy()` |

---

## 章末小自测（先自己想，再展开核对）

<details>
<summary>1. 点 A = (30, 0, 0) 应用四元数 setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2) 旋转后落到 B(0, 30, 0)。从 +Z 轴正方向看过去，这是顺时针还是逆时针旋转？</summary>

**答：逆时针旋转 90°。**
右手定则：右手大拇指指向旋转轴 `+Z`（朝向你），四指从 `+X` 弯向 `+Y` 正是逆时针方向。
</details>

<details>
<summary>2. 用 q.setFromAxisAngle(axis, angle) 绕 (0, 0, 1) 旋转 90° 时，四元数的 w 分量为什么是 cos(45°) 而不是 cos(90°)？</summary>

**答：因为四元数旋转公式是夹心形式 p' = q · p · q⁻¹。**
公式左右两边各旋转了半角 $\theta / 2 = 45^\circ$，合起来正好转满完整的 $90^\circ$，所以内部存的是 `w = cos(θ/2)` 与 `(x, y, z) = axis · sin(θ/2)`。
</details>

<details>
<summary>3. 在 Three.js 中，模型当前已有姿态 `model.quaternion`，如果希望它「绕着自己歪斜后的机身局部 X 轴」再侧翻 30°，应该用 `multiply(qRoll)` 还是 `premultiply(qRoll)`？</summary>
**答：用右乘 `model.quaternion.multiply(qRoll)`。**
右乘是在物体当前局部坐标系下叠加旋转；左乘 `premultiply(qRoll)` 则是绕世界固定坐标系整体旋转。
</details>

<details>
<summary>4. `q.setFromUnitVectors(a, b)` 在底层偷偷用到了第 3 章的哪两个向量运算？传入 `a`、`b` 前必须注意什么？</summary>

**答：底层用「叉乘 `a × b`」算出旋转轴，用「点乘 `a · b`」算出最短夹角。**
传入前必须保证 `a` 和 `b` 都已经归一化（长度均为 1），否则生成的四元数会出错。
</details>

<details>
<summary>5. 在 `02_四元数/mesh.js` 的渲染循环里，如果把 `q0.clone().multiply(q)` 漏写成 `q0.multiply(q)`，飞机画面会出现什么异常？</summary>

**答：飞机姿态会失控越转越快。**
因为 `multiply()` 会原地改写调用者 `q0`，第一帧之后 `q0` 就不再是初始姿态，而是每一帧把新的 `q` 不断累乘上去，导致旋转速度彻底失控。
</details>

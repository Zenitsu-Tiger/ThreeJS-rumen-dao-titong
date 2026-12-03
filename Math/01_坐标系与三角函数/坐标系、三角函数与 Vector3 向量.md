# 01 · 坐标系、三角函数与 Vector3 向量

这一节是整个 Three.js 数学篇的地基，把 3D 开发里最常用的三件事串成一条线：**怎么用弧度和三角函数在圆上算坐标**、**怎么用 `Vector3` 表示位置/速度/纯方向**、以及**怎么把向量直接拿来做相机推进和箭头可视化**。本节基于 Three.js `0.174.0` 与 `@tweenjs/tween.js@23.1.1`，涵盖 `01_弧度和角度.js`、`02_单位向量和方向长度.js`、`03_向量方向应用实战.js`、`04_ArrowHelper连接点.js` 与 `mesh.js`（法线可视化）。

> **验证范围说明**：已完成本节全部 7 个 JS/HTML 文件及 2 份原始笔记的静态审查、数学数值核验与 API 版本检查（Three.js `0.174.0`、`@tweenjs/tween.js@23.1.1`）；修复了 `02`、`03`、`04` 三个文件中的逻辑与 API 隐患，浏览器实际渲染效果以本地服务打开 `index.html` 为准。

## 路线图

1. **坐标系、弧度与三角函数**：认识 Three.js 右手坐标系和弧度定义，用 `cos` / `sin` 算出圆周上任意一点的坐标。
2. **三维向量 `Vector3` 核心运算**：在第 1 步坐标系的基础上，分清「点坐标」与「位移/速度向量」，掌握向量加减（终点减起点）、长度（模）和归一化（纯方向）。
3. **单位向量实战：沿相机视线推进**：用第 2 步的「单位方向 × 距离 = 位移」，配合 `camera.getWorldDirection()` 和 Tween 实现镜头沿视线丝滑推拉。
4. **向量可视化：`ArrowHelper` 连线与顶点法线**：用第 2 步算出的单位方向和长度画出连接两点的箭头，并把几何体隐藏的顶点法线（`normal`）可视化出来。

---

## 1. 坐标系、弧度与三角函数：在圆周上精确定位

**一句话结论**　Three.js 所有角度 API 都使用**弧度（rad）**；把弧度 $\theta$ 喂给 `cos` 和 `sin` 再乘以半径 $R$，就能算出圆周上任意一点的精确坐标。

### ① 什么是弧度（rad）？为什么公式是这样？

- **大白话定义**：在圆上截取一段弧线，**这段弧的长度刚好等于圆的半径** $r$ 时，对应的圆心角就是 **1 弧度**。无论圆大圆小，「弧长除以半径」这个比例完全相同，所以弧度是天然通用的角度单位。

![image-20250722141828017](./01_弧度和角度.assets/image-20250722141828017.png)

- **度 vs. 弧度的场景比喻**：
  - **度（°）**：像人类人为把一圈切成 360 份，很直观，但和“走了多长弧线”没有直接比例关系。
  - **弧度（rad）**：直接回答“绕圆走过的弧长是半径的几倍”。

- **为什么一整圈 $360^\circ = 2\pi$ 弧度？**
  先想为什么：圆的整圈周长是 $2\pi r$，而弧度的定义是「弧长除以半径」。代入计算：

$$
\text{整圈弧度} = \frac{2\pi r}{r} = 2\pi\ \text{rad}
$$

由此立刻得出半圈 $180^\circ = \pi\ \text{rad}$，进而推出任意角度与弧度的互转公式（以及任意弧度下弧长 $s = \theta \times r$）：

$$
\text{rad} = \text{deg} \times \frac{\pi}{180}, \qquad \text{deg} = \text{rad} \times \frac{180}{\pi}
$$

其中 $1\ \text{rad} \approx 57.3^\circ$，$1^\circ \approx 0.01745\ \text{rad}$。

| 常用角度（°）            | 对应弧度（rad） | 对应弧长 $s = \theta \times r$ |
| ------------------------ | --------------- | ------------------------------ |
| $360^\circ$（一整圈）    | $2\pi$          | $2\pi r$                       |
| $180^\circ$（半圈）      | $\pi$           | $\pi r$                        |
| $90^\circ$（四分之一圈） | $\pi / 2$       | $(\pi / 2) r$                  |
| $30^\circ$               | $\pi / 6$       | $(\pi / 6) r$                  |
| $1^\circ$                | $\pi / 180$     | $(\pi / 180) r$                |

> **为什么编程和物理学偏爱弧度？** 一是直接关联弧长与半径（$s = \theta r$），二是 `Math.sin` / `Math.cos` 在弧度制下做导数、积分和连续角速度计算没有多余系数干扰。Three.js 的 `rotation`、`Euler`、`Spherical` 全部默认使用弧度；如果你习惯写角度，直接用官方工具 `THREE.MathUtils.degToRad(90)` 转换即可。

### ② 为什么 $x = R\cos\theta$、$y = R\sin\theta$ 能算出圆上的点？

先看半径为 $1$ 的**单位圆**：从原点沿角度 $\theta$ 画出一条长为 $1$ 的斜边，向 $x$ 轴和 $y$ 轴作垂线形成直角三角形：

![image-20250722143401487](./01_弧度和角度.assets/image-20250722143401487.png)

- 邻边除以斜边等于 $\cos\theta$，因此邻边 $x = 1 \times \cos\theta = \cos\theta$
- 对边除以斜边等于 $\sin\theta$，因此对边 $y = 1 \times \sin\theta = \sin\theta$

当圆的半径放大为任意值 $R$ 时，整个直角三角形等比放大 $R$ 倍，所以圆周上点的坐标直接就是：

$$
x = R \cos\theta, \qquad y = R \sin\theta
$$

**关键参数先看清**（对应 `01_弧度和角度.js`）

- `R = 100`：圆周半径。
- `angle = Math.PI / 6`：$30^\circ$ 对应的弧度值（等价于 `THREE.MathUtils.degToRad(30)`）。
- 数值推导（一行一步）：

```text
x = 100 × cos(30°) = 100 × (√3 / 2) ≈ 86.60
y = 100 × sin(30°) = 100 × 0.5      = 50.00
最终小球位置 = (86.60, 50, 0)
```

**最小可运行代码**（来自 `01_弧度和角度.js`，无报错可直接运行）

```js
import * as THREE from "three";

const R = 100; // 半径长度
const angle = Math.PI / 6; // 30° 对应的弧度值，也可写 THREE.MathUtils.degToRad(30)

const x = R * Math.cos(angle); // ≈ 86.60
const y = R * Math.sin(angle); // = 50
const mesh = new THREE.Mesh(
  new THREE.SphereGeometry(3),
  new THREE.MeshLambertMaterial({ color: 0x00ffff, transparent: true, opacity: 0.8 })
);
mesh.position.set(x, y, 0);

export default mesh;
```

### ③ 进阶应用：让物体在水平面（X-Z）做圆周运动

如果每帧把弧度变量 `time` 递增一点（如 `time += 0.01`），分别算出 `x` 和 `z`，小球就会沿半径为 5 的圆周连续转圈：

- `time = 0` 时，落点在 `(5, 0)`
- `time ≈ π/2`（约 `1.57`）时，落点在 `(0, 5)`
- `time ≈ π`（约 `3.14`）时，落点在 `(-5, 0)`
- `time ≈ 2π`（约 `6.28`）时，刚好绕完一整圈回到 `(5, 0)`

![image-20250722143050552](./01_弧度和角度.assets/image-20250722143050552.png)

```js
let time = 0;
function animate() {
  requestAnimationFrame(animate);
  time += 0.01; // 把 time 当作不断递增的弧度 θ（每帧转约 0.57°）
  sphere.position.x = 5 * Math.cos(time);
  sphere.position.z = 5 * Math.sin(time);
  renderer.render(scene, camera);
}
```

> **坐标系方向提醒（Three.js 右手坐标系）**：Three.js 默认 **+X 向右、+Y 向上、+Z 指向屏幕外**。
>
> - 在 **X-Y 平面**（`x = R cos θ, y = R sin θ`）：随着 $\theta$ 增大，从 $(+R, 0)$ 走向 $(0, +R)$，正视屏幕看是**逆时针**。
> - 在 **X-Z 水平面**（`x = R cos θ, z = R sin θ`）：随着 $\theta$ 增大，从 $(+R, 0)$ 走向 $(0, +R)$（朝向屏幕外），**从正上方俯视看是顺时针**！想让俯视逆时针转，把 `z` 改成 `-R * Math.sin(time)` 即可。

**坑**　把角度制数字直接传进 `Math.cos(30)` 或 `mesh.rotation.y = 90`。JS 和 Three.js 会把 `30`、`90` 当成弧度（$90\ \text{rad} \approx 14.3$ 圈），导致位置或朝向完全错乱！记住**先转弧度再使用**。

---

## 2. 三维向量 `Vector3`：坐标、位移、长度与归一化

**一句话结论**　`THREE.Vector3` 表面上只是 `(x, y, z)` 三个数，但在 3D 场景里扮演两种角色：**表示空间里的一个位置（点）**，或者**表示有方向的箭头（位移 / 速度）**；把它归一化后就得到长度为 `1` 的**纯方向（单位向量）**。

### ① 两种身份与一个生活比喻

| 角色                   | 典型变量                             | 含义                         | 生活比喻                              |
| ---------------------- | ------------------------------------ | ---------------------------- | ------------------------------------- |
| **点坐标（Position）** | `boxMesh.position`、`C`、`D`         | 物体在世界中的绝对位置       | 你此刻站在「人民广场」                |
| **位移 / 速度向量**    | `walk`、`velocity`、`displacement`   | 一个带有方向和大小的移动指令 | 指令：「向东走 5 米」                 |
| **向量加法 `.add()`**  | `boxMesh.position.add(displacement)` | `新位置 = 当前位置 + 位移`   | 执行指令，到达「人民广场东边 5 米处」 |

### ② 向量长度（模）怎么算？为什么要开平方根？

**先想为什么**：一个向量 $v = (x, y, z)$ 就是从原点出发，先沿 X 走 $x$、再沿 Y 走 $y$、最后沿 Z 走 $z$ 形成的长方体**空间对角线**。连续用两次勾股定理，先算底面对角线 $\sqrt{x^2 + y^2}$，再与高度 $z$ 凑直角三角形，就得到三维长度公式：
$$
\|v\| = \sqrt{x^2 + y^2 + z^2}
$$

![image-20250722153110190](./02_Vector3向量.assets/image-20250722153110190.png)

![image-20250722160318952](./02_Vector3向量.assets/image-20250722160318952.png)

**以速度向量 `v = (1, 1, 0)` 为例（一行一步）**：

```text
x² + y² + z² = 1² + 1² + 0² = 2
长度 ||v||   = √2 ≈ 1.414
```

几何上 `(1, 1, 0)` 正好在 X-Y 平面第一象限 $45^\circ$ 角平分线上；若当速度用，表示「沿 $45^\circ$ 方向以 $\sqrt{2}$ 单位/秒前进」。在 Three.js 里直接调 `v.length()` 即可算出，无需手写 `Math.sqrt`。

### ③ 什么是单位向量与归一化（`.normalize()`）？为什么要除以总长度？

- **为什么需要单位向量？** 普通向量把「方向」和「快慢/距离」绑在了一起。如果我们想说「朝着 $(1, 1, 0)$ 的方向，但速度由我定成 10」，直接乘 10 会变成 $10\sqrt{2} \approx 14.14$，速度就不准了！所以必须先把长度统一缩放为 `1`，得到**只留方向、剥离大小**的**单位向量**。
- **为什么每个分量都要除以总长度 $L$？** 想象把一根长 $\sqrt{2}$ 的木棍缩到长度 $1$，只需要把它的长、宽、高同时除以 $\sqrt{2}$：方向角度完全不变，总长度自然变成 $\sqrt{2} \div \sqrt{2} = 1$：

$$
\hat{v} = \left(\frac{x}{L},\ \frac{y}{L},\ \frac{z}{L}\right), \qquad L = \|v\|
$$

![image-20250722165314982](./02_Vector3向量.assets/image-20250722165314982.png)

**手算验证 `v = (1, 1, 0)` 归一化**：

```text
x' = 1 / √2 ≈ 0.707
y' = 1 / √2 ≈ 0.707
z' = 0 / √2 = 0
```

验证新长度确实等于 $1$：

![image-20250722165349558](./02_Vector3向量.assets/image-20250722165349558.png)

![image-20250722165415248](./02_Vector3向量.assets/image-20250722165415248.png)

### ④ 两点求方向黄金口诀：终点减起点（`D.clone().sub(C)`）

想让立方体从起点 $C(-50, 0, -50)$ 出发，沿着指向 $D(100, 0, 100)$ 的方向平移 $100$ 个单位，标准 4 步走（对应优化后的 `02_单位向量和方向长度.js`）：

```js
const C = new THREE.Vector3(-50, 0, -50);
const D = new THREE.Vector3(100, 0, 100);

// 1. 终点减起点 -> 得到从 C 指向 D 的向量 (150, 0, 150)
const CD = D.clone().sub(C);

// 2. 归一化 -> 得到纯方向单位向量 ≈ (0.707, 0, 0.707)
const dirCD = CD.clone().normalize();

// 3. 单位方向 × 目标距离 100 -> 得到精确长度为 100 的位移向量 ≈ (70.71, 0, 70.71)
const displacement = dirCD.clone().multiplyScalar(100);

// 4. 新位置 = 起点位置 + 位移向量 -> 最终落在约 (20.71, 0, 20.71)
boxMesh.position.copy(C);
boxMesh.position.add(displacement);
```

**正反例对比（`Vector3` 原地修改大坑）**

```js
// ✅ 正例：先 clone() 再做运算，保护原向量不被篡改
const direction = new THREE.Vector3(1, 1, 0).normalize();
const velocity = direction.clone().multiplyScalar(10);
// direction.length() 依然是 1，velocity.length() 是 10

// ❌ 反例（原代码与旧笔记隐患）：漏写 .clone()
const velocityBad = direction.multiplyScalar(10);
// 坑：Three.js 的 add / sub / normalize / multiplyScalar 全是原地修改！
// 此时 direction 本身也被改成了 (7.07, 7.07, 0)，后面再当单位向量用就会全盘算错！
```

**坑**　求从 $C$ 到 $D$ 的方向时写反成 `C.clone().sub(D)`，箭头会反向指回 $C$（结果南辕北辙）；另外永远记住 **Three.js 向量方法会原地修改调用者自身**，只要原向量后面还会用到，务必先 `.clone()`！

---

## 3. 单位向量实战：沿相机视线平滑推拉镜头

**一句话结论**　用 `camera.getWorldDirection(dir)` 拿到相机此刻正盯着的**单位视线方向**，再套用第 2 节的「`初始位置 + 单位方向 × 距离 L`」，就能让相机精准沿着当前视线往前推近或往后拉远。

**关键参数与注意点先看清**

- `camera.getWorldDirection(dir)`：把相机在世界空间里**朝屏幕内部看的方向**写入 `dir`，且 Three.js **内部已经自动帮你归一化**（`dir.length() === 1`）。调用前最好确保 `camera.updateMatrixWorld()` 已更新。
- `pos0 = camera.position.clone()`：备份初始相机坐标。因为后续要反复按滑块距离 `L` 计算 `pos0 + dir * L`，必须在初始基准点上叠加，绝不能在每帧已经改过的 `camera.position` 上累加。
- `tweenGroup = new TWEEN.Group()`：`@tweenjs/tween.js@23.1.1` 推荐写法，替代已弃用的全局 `TWEEN.update()`。

**最小可运行代码**（来自修复后的 `03_向量方向应用实战.js` 核心片段，依赖 `03A_向量方向应用实战.js` 加载工厂模型）

```js
// 1）获取相机单位视线方向，并备份起点
camera.updateMatrixWorld();
const dir = new THREE.Vector3();
camera.getWorldDirection(dir);
const pos0 = camera.position.clone();

// 2）统一状态对象：让 Tween 动画和 GUI 滑块共享同一个推进距离 L
const state = { L: 0 };

function applyCameraOffset(distance) {
  const displacement = dir.clone().multiplyScalar(distance);
  camera.position.copy(pos0).add(displacement);
  camera.lookAt(controls.target);
  controls.update();
}

// 3）入场自动沿视线推进 200 单位
const tweenGroup = new TWEEN.Group();
let activeTween = new TWEEN.Tween(state, tweenGroup)
  .to({ L: 200 }, 1500)
  .easing(TWEEN.Easing.Cubic.InOut)
  .onUpdate(() => applyCameraOffset(state.L))
  .onComplete(() => { activeTween = null; })
  .start();

// 4）GUI 滑块同步监听 state.L，拖动时立刻接管控制权
gui.add(state, "L", 0, 200, 1).name("沿视线推进距离 L").listen().onChange((v) => {
  if (activeTween) {
    activeTween.stop();
    activeTween = null;
  }
  applyCameraOffset(v);
});
```

**为什么这样改？（修复原代码的 2 个真实坑）**

- **原代码写法（❌）**：Tween 直接改 `camera.position`，GUI 另外绑了一个独立的 `{ L: 0 }`。结果动画播完后相机已推进了 200 单位，滑块却还停在 `0`；用户轻轻一碰滑块到 `1`，相机瞬间暴退 199 单位弹回起点！动画中途拖滑块还会和 Tween 打架。
- **修复后写法（✅）**：Tween 和 GUI 共用 `state.L` + `.listen()`，播放时滑块跟着丝滑走到 200，任何时刻拖滑块都会先 `.stop()` 停掉旧动画，彻底无跳变。

**坑**　在 GUI 滑块 `onChange` 里直接写 `camera.position.add(dir.clone().multiplyScalar(v))`（在当前位置上叠加而不是在初始位置 `pos0` 上叠加），会导致每次拖动 1 格都疯狂累加位移，相机瞬间飞出太阳系！

---

## 4. 向量可视化：`ArrowHelper` 连线与顶点法线

**一句话结论**　向量在内存里只是三个数字、画面上看不见；用 `THREE.ArrowHelper(dir, origin, length, hex)` 可以把任意向量画成 3D 箭头，既能连接两个点，也能直接检查几何体每个顶点的法线朝向。

**关键参数先看清**

- `new THREE.ArrowHelper(dir, origin, length, hex)`：
  1. `dir`：**必须是长度为 1 的单位向量**（方向）。
  2. `origin`：箭头起点坐标（`Vector3`）。
  3. `length`：箭头总长度（数字）。
  4. `hex`：箭头颜色（默认黄色 `0xffff00`）。

### ① 场景 A：画一根箭头精准连接 A 点和 B 点（`04_ArrowHelper连接点.js`）

```js
const A = new THREE.Vector3(0, 30, 0);
const B = new THREE.Vector3(80, 0, 0);

const AB = B.clone().sub(A);        // (80, -30, 0)
const L = AB.length();              // √(80² + (-30)²) ≈ 85.44
const dir = AB.clone().normalize(); // 必须归一化！

// ✅ 传入精确距离 L，箭头正好从 A 触达 B（原代码写死 50 会停在半路）
const arrowHelper = new THREE.ArrowHelper(dir, A, L, 0xffff00);
group.add(arrowHelper);
```

### ② 场景 B：可视化 `BoxGeometry` 顶点法线（`mesh.js`）

几何体表面决定光照亮暗的**法线向量**存放在 `geometry.attributes.normal` 中，它们天然已经是长度为 `1` 的单位向量，可以直接喂给 `ArrowHelper`：

```js
const mesh = new THREE.Mesh(
  new THREE.BoxGeometry(50, 50, 50),
  new THREE.MeshLambertMaterial({ color: 0x00ffff })
);
const p = mesh.geometry.attributes.position; // 顶点位置集合（共 24 个顶点）
const n = mesh.geometry.attributes.normal;   // 顶点法线集合（已是单位向量）

for (let i = 0; i < p.count; i++) {
  const O = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
  const dir = new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i));
  const arrowHelper = new THREE.ArrowHelper(dir, O, 10);
  mesh.add(arrowHelper); // 挂在 mesh 下，共享局部坐标
}
```

> **为什么一个只有 8 个角点的立方体，会画出 24 根箭头（每个角点冒出 3 根互相垂直的箭头）？**
> 因为立方体有 **6 个面**，每个面有 **4 个独立顶点**（$6 \times 4 = 24$）。为了保证立方体棱角分明（硬边着色），每个角点实际上由 3 个位置重合的顶点组成，分别带着朝向 X、Y、Z 三个面的法线！

**坑**　把没归一化的 `AB` 直接传给 `new THREE.ArrowHelper(AB, A, L)`。`ArrowHelper` 内部假设 `dir` 是单位向量来计算旋转四元数，传入非单位向量会导致箭头朝向偏移甚至异常拉伸。

---

## 速记

| 需求             | 核心公式 / API                                               | 避坑口诀                                 |
| ---------------- | ------------------------------------------------------------ | ---------------------------------------- |
| 角度转弧度       | `THREE.MathUtils.degToRad(deg)`                              | Three.js 与 `Math.sin/cos` 全用弧度      |
| 圆周坐标         | `x = R * Math.cos(θ)`、`y/z = R * Math.sin(θ)`               | X-Z 平面俯视 `+sin` 是顺时针             |
| 两点间向量与距离 | `const AB = B.clone().sub(A); AB.length()`                   | **终点减起点**，运算前先 `.clone()`      |
| 纯方向与定距位移 | `dir = AB.clone().normalize(); dir.clone().multiplyScalar(L)` | 单位向量长度恒为 1，别原地改脏 `dir`     |
| 获取相机视线方向 | `camera.getWorldDirection(dir)`                              | 返回值已归一化；推拉镜头基于 `pos0` 计算 |
| 3D 箭头可视化    | `new THREE.ArrowHelper(dir, origin, length, hex)`            | 第 1 参数 `dir` 必须是单位向量           |

## 自测

1. 在 `01_弧度和角度.js` 中，半径 $R = 100$，想把小球放在 X-Y 平面 $60^\circ$ 位置，代码里的弧度值和最终 `(x, y)` 坐标分别是多少？
2. 已知起点 $A(10, 0, 0)$，终点 $B(10, 30, 40)$，求从 $A$ 指向 $B$ 的向量 $\overrightarrow{AB}$、两点距离 $L$ 以及对应的单位方向向量 $\hat{u}$。
3. 执行完 `const dir = new THREE.Vector3(0, 3, 4).normalize(); const move = dir.multiplyScalar(20);` 后，`dir.length()` 是 `1` 还是 `20`？应该怎么改？
4. 在 `mesh.js` 里给 `BoxGeometry(50, 50, 50)` 的每个顶点都画了一根法线箭头，为什么最终一共生成了 24 根箭头，且立方体每个角点都有 3 根互相垂直的箭头？

<details>
<summary>查看答案</summary>


1. 弧度值为 `Math.PI / 3`（或 `THREE.MathUtils.degToRad(60)`）。坐标为 $x = 100 \cos 60^\circ = 50$，$y = 100 \sin 60^\circ = 50\sqrt{3} \approx 86.60$，即 `(50, 86.60, 0)`。
2. 终点减起点：$\overrightarrow{AB} = B - A = (0, 30, 40)$；长度 $L = \sqrt{0^2 + 30^2 + 40^2} = 50$；单位向量 $\hat{u} = (0/50, 30/50, 40/50) = (0, 0.6, 0.8)$。
3. `dir.length()` 变成了 `20`！因为 `.multiplyScalar()` 会原地修改 `dir`。应改为 `const move = dir.clone().multiplyScalar(20);`。
4. 因为 `BoxGeometry` 共有 6 个面、每面 4 个独立顶点（$6 \times 4 = 24$），每个角点由属于 3 个相邻面的 3 个重合顶点构成，分别拥有朝向 3 个不同面的法线向量。

</details>
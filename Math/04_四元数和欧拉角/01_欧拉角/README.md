# 04-1 · 欧拉角（`THREE.Euler`）

在 Three.js 里控制物体旋转有两套常见工具：**欧拉角（Euler）**和**四元数（Quaternion）**。这一节先吃透最直观、平时调 UI 面板最常用的**欧拉角**，并搞明白它为什么会有「顺序坑」和「万向节锁」，顺理成章引出下一节的四元数。

本节基于 Three.js `0.174.0`，包含完整入口文件 `index.html`、`index.js`，以及飞机模型模块 `mesh.js`（加载同目录 `bf109.glb`）。

> **验证范围说明**：已完成 `index.js`（移除未使用 `GUI`/`TWEEN` 及弃用 `TWEEN.update()`，修正 `GridHelper` 颜色值、相机注释与控制器初始化顺序）与 `mesh.js` 的检查和语法校验（`node --check` 全部通过）；3D 飞机旋转画面请通过本地静态服务器打开 `index.html` 实机观察。

## 路线图

1. **欧拉角是什么：三个旋转旋钮与三轴动作**：分清 Three.js 右手系中 X/Y/Z 轴对应的俯仰（Pitch）、偏航（Yaw）、滚转（Roll），纠正原笔记三轴错位问题。
2. **旋转顺序 `order` 与 `mesh.js` 实战**：动手拿手机试一遍，秒懂为什么 `XYZ` 和 `YXZ` 转出来的姿态完全不同，同时避开 `rotation.copy()` 覆盖初始值的坑。
3. **万向节锁（Gimbal Lock）与选型建议**：用三环套娃图一秒看懂欧拉角的死穴，明确什么时候用欧拉角、什么时候必须上四元数。

---

## 1. 欧拉角是什么：给模型装上 3 个旋转旋钮

**一句话结论**　欧拉角就是用**三个轴的旋转弧度**（`x, y, z`）+ **一套旋转顺序**（`order`）来描述物体的 3D 朝向，就像依次拧动 X、Y、Z 三个方向的旋钮。

> ⚠️ **原笔记勘误**：原 `01_欧拉角/README.md` 第 10~12 行把「绕 X 轴写成 Roll、绕 Y 轴写成 Pitch、绕 Z 轴写成 Yaw」，与后面第 42~45 行自己的代码注释自相矛盾。以下按 Three.js 标准右手坐标系（头顶朝 `+Y`、正前方朝 `-Z`、右侧朝 `+X`）统一更正！

![欧拉角三轴动作与万向节锁图解](./README.assets/diagram_euler_axes_order.svg)

把你的脑袋（或一架机头朝 `-Z`、机翼沿 X 轴展开的飞机）放进 Three.js 坐标系里：

- **绕 X 轴（左右耳连线）= Pitch（俯仰角）**：抬头 / 低头（飞机拉升 / 俯冲）。
- **绕 Y 轴（头顶竖直轴）= Yaw（偏航角）**：向左看 / 向右看（飞机左右转弯）。
- **绕 Z 轴（鼻尖前后轴）= Roll（滚转角）**：歪脖子（飞机机翼左右侧翻滚筒）。

> **提醒**：如果某个外部 `.glb` 模型导出时机头原本就朝向 `+X` 或 `-X`（比如本节的 `bf109.glb` 或下一节的 `yak9.glb`），那它的“点头/滚转”要以**模型自身的局部坐标轴**为准，所以实战里一定要给模型加上 `model.add(new THREE.AxesHelper(10))` 看清红（X）、绿（Y）、蓝（Z）三根轴到底指哪！

---

## 2. 旋转顺序 `order` 为什么生死攸关？（对应 `mesh.js`）

**一句话结论**　3D 旋转**不满足交换律**——同一个 `(60°, 60°, 0°)`，先绕 X 再绕 Y（`XYZ`）与先绕 Y 再绕 X（`YXZ`），最后停下来的朝向完全不同！

### ① 不用靠脑子硬想，拿起手机花 3 秒亲手试一遍 📱

把手机竖直拿在手里，**屏幕正对着你的脸**：

1. **顺序 A（先 X 后 Y）**：先让屏幕**往上仰 90°**（平躺朝天花板），再绕**手机现在的竖直轴**旋转 90° → 屏幕依然朝天花板，只是横过来了。
2. **顺序 B（先 Y 后 X）**：手机回到正对你的脸，先**向右转 90°**（屏幕朝右），再绕**手机现在的横轴**仰起 90° → 屏幕转成了竖着朝你或者歪向侧面！

**原因一句话就通**：欧拉角在 Three.js 里是**顺着物体自身的局部坐标轴**依次旋转的（内旋，Intrinsic Rotation）。第一步转完后，物体的另外两根轴已经跟着转歪了，第二步绕的是**转歪后的新轴**，所以顺序一换，结果天差地别！

### ② 最小可运行代码（来自 `01_欧拉角/mesh.js`）

**关键参数先看清**

- `new THREE.Euler(x, y, z, order)`：前三个参数是**弧度制**（不是角度！`Math.PI / 3` 是 $60^\circ$），第四个参数 `order` 默认是 `'XYZ'`，可选 `'YXZ'`、`'ZXY'`、`'ZYX'`、`'YZX'`、`'XZY'`。
- `model.rotation`：Three.js 中每个 `Object3D` 自带的 `rotation` 属性本身就是一个 `THREE.Euler` 实例。

```js
// 来自 01_欧拉角/mesh.js（模型模块）
loader.load('./bf109.glb', gltf => {
  const model = gltf.scene;
  // 注意：下面 model.rotation.copy(Euler) 会把这里的 y 旋转整体覆盖掉！
  model.rotation.y = -Math.PI / 2;
  model.scale.set(5, 5, 5);
  model.position.set(10, 50, 0);
  group.add(model);

  // 给模型加上局部坐标轴，肉眼观察飞机的 X/Y/Z 跟着怎么转
  const axesHelper = new THREE.AxesHelper(10);
  model.add(axesHelper);

  const Euler = new THREE.Euler();
  Euler.order = 'XYZ';      // 先绕局部 X 转 60°，再绕新局部 Y 转 60°
  // Euler.order = 'YXZ';   // 取消注释切换成先 Y 后 X，飞机朝向立刻不同！

  Euler.x = Math.PI / 3;    // 60°
  Euler.y = Math.PI / 3;    // 60°
  model.rotation.copy(Euler);
});
```

### ③ 最容易踩的坑：`rotation.copy()` 会整套覆盖，而不是叠加！

```js
// ✅ 正例：如果想在初始朝向基础上调整，先把初始角算进 Euler，或用四元数叠加
const euler = new THREE.Euler(Math.PI / 3, -Math.PI / 2 + Math.PI / 3, 0, 'YXZ');
model.rotation.copy(euler);

// ❌ 反例（原 mesh.js 容易看迷糊的地方）：先设 rotation.y，又整套 copy(Euler)
model.rotation.y = -Math.PI / 2; // 这一行白写了！
model.rotation.copy(Euler);      // 会把 x、y、z、order 四个值一次性全部覆盖成 Euler 的值
```

---

## 3. 欧拉角的死穴：万向节锁（Gimbal Lock）与常用转换 API

### ① 大白话秒懂万向节锁

回头看开头配图的右半边：想象飞机被套在**绿（外环）、红（中环）、蓝（内环）**三个互相嵌套的旋转环里：

- 正常状态下，3 个环的轴互不重合，你可以自由控制 3 个方向的旋转（拥有 3 个自由度）。
- 一旦**中间那个环**转到了 $\pm 90^\circ$（比如飞机垂直朝天拉升 90°），**最里面的蓝环就会被带着转到和最外面的绿环完全重合在同一个平面上！**
- 此时你不管拧绿环还是拧蓝环，飞机做的都是**一模一样的旋转**——**并不是物体卡死不动了，而是平白无故少了一个独立的旋转方向！** 如果此时强行用欧拉角做平滑过渡动画，物体还会诡异地剧烈翻滚抽风。

### ② 常用互转 API（欧拉角与四元数随时互通）

Three.js 里 `model.rotation`（欧拉角）和 `model.quaternion`（四元数）**底层自动双向同步**，你改其中一个，另一个立刻跟着更新：

```js
const euler = new THREE.Euler(Math.PI / 3, Math.PI / 6, 0, 'YXZ');
// 欧拉角 → 四元数
const q = new THREE.Quaternion().setFromEuler(euler);
// 四元数 → 欧拉角
euler.setFromQuaternion(q, 'YXZ');
```

### ③ 实战怎么选：欧拉角 vs 四元数

| 场景 | 推荐用谁 | 原因 |
| --- | --- | --- |
| 静态摆模型角度、做 `lil-gui` 滑块给用户调角度 | **欧拉角 `Euler`** | 三个度数人类一眼看得懂，调 UI 最直观 |
| 第一人称相机左右看 + 上下抬头（限制俯仰在 $\pm 85^\circ$ 内） | **欧拉角 `order = 'YXZ'`** | 先左右转（Y）再上下抬头（X），限制不转到 $\pm 90^\circ$ 就不会锁死 |
| 飞机翻跟头、任意方向对齐、平滑插值过渡动画、多次连续叠加旋转 | **四元数 `Quaternion`** | 绝无万向节锁、`slerp` 插值走最短大圆弧、不怕旋转顺序绕晕 |

---

## 本节速记表

| 概念 / API | 一句话记住 |
| --- | --- |
| `new THREE.Euler(x, y, z, order)` | 三个轴旋转弧度 + 旋转顺序（默认 `'XYZ'`） |
| Pitch / Yaw / Roll（Three.js 头朝 `+Y`、脸朝 `-Z`） | X 轴俯仰（点头）、Y 轴偏航（摇头）、Z 轴滚转（歪头） |
| 旋转顺序 `order` | Three.js 沿物体自身局部轴依次旋转，换顺序结果完全不同 |
| 万向节锁（Gimbal Lock） | 中间轴转到 $\pm 90^\circ$ 时，首尾两轴重合，丢失 1 个旋转自由度 |
| `model.rotation.copy(euler)` | 一次性覆盖 `x, y, z, order`，之前单独改的 `rotation.y` 会失效 |

---

## 章末小自测（先自己想，再展开核对）

<details>
<summary>1. 在 Three.js 默认右手系中（角色头朝 +Y，脸朝 -Z），让角色「向左摇头」应该改哪个轴的欧拉角？</summary>

**答：绕 `Y` 轴（`Yaw` 偏航角，`rotation.y`）。**
头顶竖直轴是 Y 轴，绕 Y 轴转才是左右摇头；绕 X 轴是点头（俯仰），绕 Z 轴是歪脖子（滚转）。
</details>

<details>
<summary>2. 代码先写了 `model.rotation.y = -Math.PI / 2`，紧接着又执行 `model.rotation.copy(new THREE.Euler(Math.PI / 3, Math.PI / 3, 0, 'XYZ'))`，最终 `model.rotation.y` 是多少？</summary>

**答：`Math.PI / 3`（60°）。**
`copy()` 会把 `x、y、z、order` 整体覆盖，而不是在原来的 `-Math.PI / 2` 基础上累加。
</details>

<details>
<summary>3. 万向节锁（Gimbal Lock）发生时，物体是彻底卡死完全不能动了吗？</summary>

**答：不是彻底不能动，而是丢掉了一个旋转自由度。**
当中间轴旋转到 $\pm 90^\circ$ 时，第一个轴和第三个轴重合在同一直线上，拧这两个轴会产生完全相同的旋转效果，导致缺失一个方向的独立控制，且插值动画容易出现诡异翻滚。
</details>

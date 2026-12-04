import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import model from "./mesh.js";

// 1. 场景与辅助参考
const scene = new THREE.Scene();
scene.add(model);

const axesHelper = new THREE.AxesHelper(100);
scene.add(axesHelper);

// 开启地面网格（y = 0），直观观察抛物线落地位置
const gridHelper = new THREE.GridHelper(600, 60);
scene.add(gridHelper);

// 2. 光源设置
const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
directionalLight.position.set(10, 60, 50);
scene.add(directionalLight);

const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);

// 3. 透视相机（调整视角方便完整观察斜抛轨迹）
const width = window.innerWidth;
const height = window.innerHeight;
const camera = new THREE.PerspectiveCamera(35, width / height, 1, 3000);
camera.position.set(292, 223, 350);
camera.lookAt(100, 50, 0);

// 4. WebGL 渲染器
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height);
document.body.appendChild(renderer.domElement);

// 5. 轨道控制器（先于渲染循环初始化）
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(100, 50, 0);
controls.update();

// 6. 斜抛运动物理参数
// 切换开关：true = 逐帧累加（半隐式欧拉法），false = 解析公式法（s = v0*t + 0.5*g*t²）
const USE_EULER_STEP = true;

// 初速度 v：向右 30 单位/秒 + 向上 20 单位/秒（形成先上升后下落的斜抛抛物线）
const v0 = new THREE.Vector3(30, 20, 0);
// 当前瞬时速度（仅逐帧累加法会不断修改它）
const v = v0.clone();
// 重力加速度 g：沿 -Y 向下，每秒让 Y 方向速度减少 9.8
const g = new THREE.Vector3(0, -9.8, 0);

const clock = new THREE.Clock();
const pos0 = model.position.clone(); // 备份 group 初始位置 (0, 0, 0)
let t = 0; // 累计时间（供解析公式法使用）

// 立方体在 mesh.js 中高 10、中心在 y=100（底面在 y=95）；当 group.position.y 降到 -95 时底面刚好落到地面 y=0
const LANDING_Y = -95;
let isLanded = false;

// 7. 渲染循环
function render() {
  // 限制单帧最大步长 0.05s，防止切标签页后物理步长暴涨导致穿模/瞬移
  const spt = Math.min(clock.getDelta(), 0.05);

  if (!isLanded) {
    if (!USE_EULER_STEP) {
      // 【写法一：解析公式法（闭式积分）】直接套总时间公式 s = v0*t + 0.5*g*t²
      t += spt;
      const dis = v0
        .clone()
        .multiplyScalar(t)
        .add(g.clone().multiplyScalar(0.5 * t * t));
      model.position.copy(pos0).add(dis);
    } else {
      // 【写法二：逐帧累加法（半隐式欧拉积分）】先更新当前速度，再用新速度算本帧位移
      const spV = g.clone().multiplyScalar(spt);
      v.add(spV);
      const dis = v.clone().multiplyScalar(spt);
      model.position.add(dis);
    }

    // 简单落地判定：底面接触 y = 0 地面后停住，避免无限坠入地下看不见
    if (model.position.y <= LANDING_Y) {
      model.position.y = LANDING_Y;
      isLanded = true;
    }
  }

  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
render();

// 8. 窗口自适应
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
});
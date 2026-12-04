import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import model from "./mesh.js";

// 1. 场景与辅助参考（开启地面网格，便于直观观察位移）
const scene = new THREE.Scene();
scene.add(model);

const axesHelper = new THREE.AxesHelper(100);
scene.add(axesHelper);

const gridHelper = new THREE.GridHelper(300, 30);
scene.add(gridHelper);

// 2. 光源设置
const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
directionalLight.position.set(10, 60, 50);
scene.add(directionalLight);

const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);

// 3. 透视相机（修正原注释误写为“正投影相机”）
const width = window.innerWidth;
const height = window.innerHeight;
const camera = new THREE.PerspectiveCamera(30, width / height, 1, 3000);
camera.position.set(292, 223, 185);
camera.lookAt(0, 0, 0);

// 4. WebGL 渲染器
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height);
document.body.appendChild(renderer.domElement);

// 5. 轨道控制器（先于渲染循环初始化，避免首帧顺序隐患）
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.update();

// 6. 匀速运动参数
// 速度向量 v：每秒沿 +X 走 10、沿 +Z 走 10（总速率 = √(10² + 10²) ≈ 14.14 单位/秒）
const v = new THREE.Vector3(10, 0, 10);
const clock = new THREE.Clock();

// 备份模型根组 group 的初始位置 (0, 0, 0)
// 注意：mesh.js 里把立方体放在了 group 内部的 (0, 100, 0)，因此立方体视觉上从高度 100 出发
const pos0 = model.position.clone();
let t = 0; // 累计经过的总时间（秒）

// 7. 渲染循环（已移除未使用的 GUI 与已弃用的全局 TWEEN.update()）
function render() {
  // 限制单帧最大时间差为 0.05s，防止切换浏览器标签页后回来瞬间瞬移
  const spt = Math.min(clock.getDelta(), 0.05);

  // 写法 A（基于总时间 t）：总位移 = 速度 × 总时间，再叠加到初始基准 pos0
  t += spt;
  const totalDis = v.clone().multiplyScalar(t);
  const newPos = pos0.clone().add(totalDis);
  model.position.copy(newPos);

  /*
  // 写法 B（基于帧间隔 spt 逐帧累加）：单帧位移 = 速度 × 帧间隔
  const frameDis = v.clone().multiplyScalar(spt);
  model.position.add(frameDis);
  */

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
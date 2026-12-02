import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GUI } from "three/examples/jsm/libs/lil-gui.module.min.js";
import * as TWEEN from "@tweenjs/tween.js";
import model from "./03A_向量方向应用实战.js"; // 原目录中对应 ./mesh.js

// 1. 场景与辅助坐标系
const scene = new THREE.Scene();
scene.add(model);

const axesHelper = new THREE.AxesHelper(100);
scene.add(axesHelper);

// 2. 光源设置
const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
directionalLight.position.set(100, 60, 50);
scene.add(directionalLight);

const ambient = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambient);

// 3. 透视相机（修复原注释误写为“正投影相机”）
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

// 5. 轨道控制器（先于渲染循环初始化）
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.update();

// 6. 获取相机当前的视线单位方向向量（朝向屏幕内部）
camera.updateMatrixWorld();
const dir = new THREE.Vector3();
camera.getWorldDirection(dir); // 自动归一化，dir.length() === 1

// 备份相机初始位置，作为后续沿视线推进的起点基准
const pos0 = camera.position.clone();

// 统一状态对象：让 Tween 动画与 GUI 滑块共用同一个推进距离 L
const state = { L: 0 };

/**
 * 根据沿视线推进的距离 distance 更新相机位置
 * 数学原理：新位置 = 初始位置 pos0 + 视线单位方向 dir × 距离 distance
 * @param {number} distance 沿相机视线向前的推进距离
 */
function applyCameraOffset(distance) {
  const displacement = dir.clone().multiplyScalar(distance);
  camera.position.copy(pos0).add(displacement);
  camera.lookAt(controls.target);
  controls.update();
}

// 7. 使用 Tween.js v23+ 推荐的 Group 管理补间动画（避免全局 TWEEN.update() 弃用警告）
const tweenGroup = new TWEEN.Group();
let activeTween = new TWEEN.Tween(state, tweenGroup)
  .to({ L: 200 }, 1500)
  .easing(TWEEN.Easing.Cubic.InOut) // 规范写法：先配 easing，再调 start
  .onUpdate(() => {
    applyCameraOffset(state.L);
  })
  .onComplete(() => {
    activeTween = null;
  })
  .start();

// 8. GUI 调试面板：监听同一个 state.L，彻底消除动画与滑块打架/跳变
const gui = new GUI();
gui
  .add(state, "L", 0, 200, 1)
  .name("沿视线推进距离 L")
  .listen() // 动画播放时滑块自动同步前进到 200
  .onChange((value) => {
    // 若动画还在播时用户手动拖滑块，立即停止 Tween 交出控制权
    if (activeTween) {
      activeTween.stop();
      activeTween = null;
    }
    applyCameraOffset(value);
  });

// 9. 窗口自适应
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

// 10. 渲染循环
function render(time) {
  tweenGroup.update(time);
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
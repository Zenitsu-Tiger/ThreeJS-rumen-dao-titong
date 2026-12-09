// 引入Three.js
import * as THREE from 'three';
// 引入gltf模型加载库GLTFLoader.js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

const group = new THREE.Group();
// 绕转半径
const R = 100;
// 绕转高度
const H = 30;
loader.load('./工厂.glb', function (gltf) {
  group.add(gltf.scene);
});

loader.load('./yak9.glb', function (gltf) {
  const plane = new THREE.Group();
  plane.scale.set(2, 2, 2);
  plane.add(gltf.scene);
  plane.rotation.y = Math.PI / 4;

  group.add(plane);
  const axesHelper = new THREE.AxesHelper(30);
  plane.add(axesHelper);

  // 初始位置
  plane.position.y = H;
  plane.position.x = R;

  // 战斗机加载进来默认方向
  const a = new THREE.Vector3(-1, 0, 0);

  // 绕转中心坐标
  const target = new THREE.Vector3(0, H, 0);
  // 姿态角度初始值
  const q0 = plane.quaternion.clone();
  // 附加固定姿态偏转（常量，提到循环外只创建一次）
  // 绕局部X轴旋转 -30度（-Math.PI / 6）
  const rollQuaternion = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    -Math.PI / 6
  );
  // 绕局部Z轴旋转 18度（Math.PI / 10）
  const roll2Quaternion = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    Math.PI / 10
  );
  let angle = 0;
  function loop() {
    requestAnimationFrame(loop);
    angle += 0.01;
    const x = R * Math.cos(angle);
    const z = R * Math.sin(angle);
    // 更新战斗机位置
    plane.position.x = x;
    plane.position.z = z;
    /* 沿圆心飞行的方法  */

    // 战斗机指向圆心的方向
    const b = target.clone().sub(plane.position).normalize();
    // 生成一个四元数，使得飞机从a旋转到b
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(a, b);

    // 组合旋转：初始姿态 q0 → 朝向圆心 q → 叠加局部侧偏 rollQuaternion & roll2Quaternion
    const newQ = q0
      .clone()
      .multiply(q)
      .multiply(rollQuaternion)
      .multiply(roll2Quaternion);
    plane.quaternion.copy(newQ);

    /* 沿切线飞行的方法, 使得模型始终保持和飞行方向一致 */
    /*     const x2 = R * Math.cos(angle + 0.001);
    const z2 = R * Math.sin(angle + 0.001);

    const b = new THREE.Vector3(x2 - x, 0, z2 - z).normalize();
    // a和b构成的旋转:四元数
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(a, b);

    const newQ = q0.clone().multiply(q);
    plane.quaternion.copy(newQ);
    */
  }
  loop();
});

export default group;

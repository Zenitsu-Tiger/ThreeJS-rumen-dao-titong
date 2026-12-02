import * as THREE from "three";

const group = new THREE.Group();

// =========================================================
// 1. 向量长度与归一化演示（手算原理 vs 官方 .normalize()）
// =========================================================
const v = new THREE.Vector3(1, 1, 0);
const vLength = v.length(); // √(1² + 1² + 0²) = √2 ≈ 1.414
console.log("原始向量 v 的长度:", vLength);

// 手算归一化：每个分量除以自身总长度
const manualUnit = new THREE.Vector3(v.x / vLength, v.y / vLength, v.z / vLength);
console.log("手算单位向量:", manualUnit, "长度:", manualUnit.length());

// 官方归一化方法：原地将向量缩放为单位长度 1
const apiUnit = v.clone().normalize();
console.log("normalize() 单位向量:", apiUnit, "长度:", apiUnit.length());

// =========================================================
// 2. 方向与速率分离：先归一化取方向，再克隆并乘以速率
// =========================================================
const direction = new THREE.Vector3(1, 1, 0).normalize();
const speed = 10;

// ✅ 关键修复：先 .clone() 再 .multiplyScalar()，避免把纯方向向量 direction 原地改脏
const velocity = direction.clone().multiplyScalar(speed);
console.log("direction 仍保持单位长度:", direction.length()); // 1
console.log("velocity 的速率长度:", velocity.length());      // 10

// =========================================================
// 3. 实战案例：用单位向量确定两点方向，让立方体沿 C -> D 平移 100 单位
// =========================================================
const C = new THREE.Vector3(-50, 0, -50); // 起点
const D = new THREE.Vector3(100, 0, 100); // 目标方向参照点

// 起点球（青色）与目标参考点球（绿色），方便在画面中直观对比位移前后位置
const sphereGeo = new THREE.SphereGeometry(4);
const startMarker = new THREE.Mesh(
  sphereGeo,
  new THREE.MeshLambertMaterial({ color: 0x00ffff })
);
startMarker.position.copy(C);

const endRefMarker = new THREE.Mesh(
  sphereGeo,
  new THREE.MeshLambertMaterial({ color: 0x00ff00 })
);
endRefMarker.position.copy(D);
group.add(startMarker, endRefMarker);

// 创建待平移的立方体，初始放在起点 C
const boxMesh = new THREE.Mesh(
  new THREE.BoxGeometry(10, 10, 10),
  new THREE.MeshLambertMaterial({ color: 0xffaa00 })
);
boxMesh.position.copy(C);

// 1）终点减起点：得到从 C 指向 D 的完整位移向量 CD = (150, 0, 150)
const CD = D.clone().sub(C);
// 2）归一化：剥离长度，只保留从 C 指向 D 的纯方向单位向量 ≈ (0.707, 0, 0.707)
const dirCD = CD.clone().normalize();
// 3）乘以目标距离 100：得到沿 CD 方向前进 100 单位的位移向量 ≈ (70.71, 0, 70.71)
const displacement = dirCD.clone().multiplyScalar(100);
console.log("沿 CD 方向位移长度:", displacement.length()); // 100

// 4）新位置 = 当前位置 + 位移向量 -> 最终落在约 (20.71, 0, 20.71)
boxMesh.position.add(displacement);
group.add(boxMesh);

export default group;
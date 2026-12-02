import * as THREE from "three";

const group = new THREE.Group();

// 起点 A 与终点 B
const A = new THREE.Vector3(0, 30, 0);
const B = new THREE.Vector3(80, 0, 0);

/**
 * 创建带半透明效果的球体标记点
 * @param {number} color 十六进制颜色
 * @param {number} radius 球体半径
 * @returns {THREE.Mesh}
 */
function createSphereMesh(color, radius) {
  const geometry = new THREE.SphereGeometry(radius);
  const material = new THREE.MeshLambertMaterial({
    color,
    transparent: true,
    opacity: 0.8,
  });
  return new THREE.Mesh(geometry, material);
}

const AMesh = createSphereMesh(0x00ffff, 5);
AMesh.position.copy(A);

const BMesh = createSphereMesh(0x00ff00, 5);
BMesh.position.copy(B);

// 1. 终点减起点：得到从 A 指向 B 的向量 AB = (80, -30, 0)
const AB = B.clone().sub(A);
// 2. 计算两点之间的精确直线距离 L = √(80² + (-30)²) ≈ 85.44
const L = AB.length();
// 3. 归一化：ArrowHelper 要求第 1 参数 dir 必须是长度为 1 的单位向量
const dir = AB.clone().normalize();

// 参数依次为：(单位方向向量, 起点位置, 箭头总长度, 颜色)
// ✅ 修复：传入精确距离 L（而非写死 50），让箭头刚好从 A 连到 B
const arrowHelper = new THREE.ArrowHelper(dir, A, L, 0xffff00);

group.add(arrowHelper, AMesh, BMesh);

export default group;
import * as THREE from 'three';
const group = new THREE.Group();

const geometry = new THREE.BoxGeometry(10, 10, 10);
const material = new THREE.MeshLambertMaterial({
  color: 0x00ffff,
});
const mesh = new THREE.Mesh(geometry, material);

// 4x4 矩阵（默认创建单位矩阵）
const mat4 = new THREE.Matrix4();
// 平移矩阵：.elements 一维数组严格按「列优先」输入（第 4 列索引 12、13、14 分别对应 Tx、Ty、Tz）
mat4.elements = [
  1, 0, 0, 0, // 第 1 列
  0, 1, 0, 0, // 第 2 列
  0, 0, 1, 0, // 第 3 列
  50, 0, 0, 1, // 第 4 列（X 轴平移 50）
];
console.log('平移矩阵 elements（列优先）', mat4.elements);
console.log('X 轴平移量 elements[12] =', mat4.elements[12]);
group.add(mesh);
export default group;

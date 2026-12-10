import * as THREE from 'three';
const group = new THREE.Group();

// 4x4 矩阵，默认是单位矩阵
const mat4 = new THREE.Matrix4();
// 方式 1：手动按列优先写入平移矩阵（注意第 4 行末位元素为 0, 0, 0, 1）
// mat4.elements = [1, 0, 0, 0,  0, 1, 0, 0,  0, 0, 1, 0,  50, 0, 0, 1];
// 方式 2：直接生成平移矩阵
// mat4.makeTranslation(50, 0, 0);
// 方式 3：绕 Z 轴逆时针旋转 90°
// mat4.makeRotationZ(Math.PI / 2);
// 方式 4：缩放矩阵（只放大 X 轴 2 倍时，Y 和 Z 应保持为 1，写 0 会把 Y/Z 压扁归零）
mat4.makeScale(2, 1, 1);

const p0 = new THREE.Vector3(50, 0, 0); // 原始点（红色）
// 先 .clone() 再应用矩阵变换，避免原地改脏原始坐标 p0
const p = p0.clone().applyMatrix4(mat4); // 变换后点（青色）：(100, 0, 0)
console.log('原始点 p0', p0);
console.log('矩阵变换后 p', p);

function createPoint(vec, color) {
  const geo = new THREE.BufferGeometry().setFromPoints([vec]);
  const mat = new THREE.PointsMaterial({ color, size: 10 });
  return new THREE.Points(geo, mat);
}

group.add(createPoint(p0, 0xff4444)); // 红色：变换前原始点 (50, 0, 0)
group.add(createPoint(p, 0x00ffff));  // 青色：变换后新点 (100, 0, 0)
export default group;
  
import * as THREE from 'three';
const group = new THREE.Group();


const p0 = new THREE.Vector3(50, 0, 0); // 原始点（红色）
// 平移矩阵 T：沿 X 轴平移 +50
const T = new THREE.Matrix4().makeTranslation(50, 0, 0);
// 旋转矩阵 R：绕 +Z 轴逆时针旋转 90°
const R = new THREE.Matrix4().makeRotationZ(Math.PI / 2);

/* 等价的分步写法：
const pStep = p0.clone().applyMatrix4(T).applyMatrix4(R);
*/
// 列向量右乘体系：谁靠右边（离点 p 更近）谁先执行！
// R * T = 先平移 T：(50,0,0) → (100,0,0)，再旋转 R：(100,0,0) → (0,100,0)
const modelMatrix = R.clone().multiply(T);
const p = p0.clone().applyMatrix4(modelMatrix);
console.log('原始点 p0', p0);
console.log('先平移再旋转后 p', p); // (0, 100, 0)

function createPoint(vec, color) {
  const geo = new THREE.BufferGeometry().setFromPoints([vec]);
  const mat = new THREE.PointsMaterial({ color, size: 10 });
  return new THREE.Points(geo, mat);
}

group.add(createPoint(p0, 0xff4444)); // 红色：原始点 (50, 0, 0)
group.add(createPoint(p, 0x00ffff));  // 青色：先平移再旋转后 (0, 100, 0)
export default group;
  
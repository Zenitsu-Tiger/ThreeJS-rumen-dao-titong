import * as THREE from 'three';
const group = new THREE.Group();

const geometry = new THREE.BoxGeometry(10, 10, 10);
const material = new THREE.MeshLambertMaterial({
  color: 0x00ffff,
});
const mesh = new THREE.Mesh(geometry, material);

const a = new THREE.Vector3(10, 10, 0);
const b = new THREE.Vector3(20, 0, 0);
// a和b点乘运算
const result = a.dot(b);
console.log('a和b点乘运算结果', result);

// 计算向量a和b的夹角余弦值：先 .clone() 再归一化，避免原地改脏原向量 a、b
const unitA = a.clone().normalize();
const unitB = b.clone().normalize();
console.log('a的单位向量', unitA);

const cos = unitA.dot(unitB);
console.log('a和b的余弦值', cos);
// 通过反余弦计算夹角弧度（clamp 防止浮点误差略超 [-1, 1] 导致 NaN）
const rad = Math.acos(THREE.MathUtils.clamp(cos, -1, 1));
console.log('a和b的夹角弧度大小', rad);
// 弧度转角度（等价于 rad * 180 / Math.PI）
const deg = THREE.MathUtils.radToDeg(rad);
console.log('a和b的夹角角度大小', deg);

group.add(mesh);
export default group;

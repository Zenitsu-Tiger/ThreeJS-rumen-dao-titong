import * as THREE from 'three';

const geometry=new THREE.BoxGeometry(10,10,10)
const material=new THREE.MeshLambertMaterial({
  color:0x00ffff,
})
const mesh=new THREE.Mesh(geometry,material)

mesh.position.set(1, 2, 3);

const group = new THREE.Group();
group.position.set(10, 0, 0);
group.add(mesh);

// 注意：在 renderer.render() 执行之前，matrix 和 matrixWorld 默认还是单位矩阵（平移全为 0）！
// 必须对父级（或根节点）调用 updateMatrixWorld(true)，才会同步刷新父级与子级的本地/世界矩阵
// （如果只调 mesh.updateMatrixWorld()，父级 group 的矩阵还没更新，会漏掉父级的 X=+10 偏移！）
group.updateMatrixWorld(true);

console.log('mesh 本地矩阵（平移 1, 2, 3）', mesh.matrix.elements.slice(12, 15));
console.log('mesh 世界矩阵（平移 11, 2, 3）', mesh.matrixWorld.elements.slice(12, 15));
console.log('group 世界矩阵（平移 10, 0, 0）', group.matrixWorld.elements.slice(12, 15));

export default group;
  
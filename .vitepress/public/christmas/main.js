import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const musicBtn = document.getElementById('music-btn');
// 创建浏览器内置音频对象，指向同目录下的 bgm.mp3
const bgm = new Audio('./bgm.mp3');
bgm.loop = true;   // 播完自动单曲循环
bgm.volume = 0.5;  // 初始音量 50%，听感更柔和

let isPlaying = false;

musicBtn.addEventListener('click', () => {
  if (isPlaying) {
    bgm.pause();
    isPlaying = false;
    musicBtn.textContent = '🎵 音乐：关';
  } else {
    // play() 是异步操作，成功后再更新状态；缺文件或被拦截时在控制台报错提示
    bgm.play()
      .then(() => {
        isPlaying = true;
        musicBtn.textContent = '🎵 音乐：开';
      })
      .catch((err) => {
        console.error('音乐播放失败，请检查文件夹里是否有 bgm.mp3：', err);
      });
  }
});

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(
    60,
    window.innerWidth/window.innerHeight,
    0.1,
    1000
);
camera.position.set(0,0.8,7)

const renderer=new THREE.WebGLRenderer({antialias:true, alpha: true});
renderer.setSize(window.innerWidth,window.innerHeight);

renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));

const container=document.getElementById('canvas-container');
container.appendChild(renderer.domElement);

const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.dampingFactor=0.05;
controls.minPolarAngle=Math.PI*0.25;
controls.maxPolarAngle=Math.PI*0.6;

function createGlowTexture(){
    const canvas=document.createElement('canvas');
    canvas.width=64;
    canvas.height=64;

    const ctx=canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');     // 正中心：纯白不透明
    gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.8)'); // 内圈：明亮柔和
    gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.2)');  // 外圈：淡淡光晕
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');      // 边缘：完全透明

    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,64,64);

    return new THREE.CanvasTexture(canvas);
}

const glowTexture=createGlowTexture();

//Tree
const count=4000;
const positions=new Float32Array(count*3);
const colors=new Float32Array(count*3);
const treeTargets = new Float32Array(count * 3);   // 记录“圣诞树”形态坐标
const galaxyTargets = new Float32Array(count * 3); // 记录“星海”形态坐标

const palette=[
    new THREE.Color(0xffb7d5),
    new THREE.Color(0xff69b4),
    new THREE.Color(0xd8b4fe),
    new THREE.Color(0xfff5e4)
]

const height=4.6;
const maxRadius=1.7;

for(let i=0;i<count;i++){
    const t=i/count;
    const y=t*height-2.0;
    const radius=(1-t)*maxRadius;
    const angle=t*Math.PI *2 *10 +(Math.random()-0.5)*0.8;

    const spread=(1-t)*0.3;
    const x=Math.cos(angle)*radius+(Math.random()-0.5)*spread;
    const z=Math.sin(angle)*radius+(Math.random()-0.5)*spread;

    const i3=i*3;
    positions[i3]=x;
    positions[i3+1]=y;
    positions[i3+2]=z;

    // 【新增】备份圣诞树形态的目标坐标
  treeTargets[i3] = x;
  treeTargets[i3 + 1] = y;
  treeTargets[i3 + 2] = z;

  // 【新增】用球坐标生成“星海散开”形态的目标坐标（均匀分布在一个立体球壳中）
  const r = 2.2 + Math.random() * 4.5;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  galaxyTargets[i3] = r * Math.sin(phi) * Math.cos(theta);
  galaxyTargets[i3 + 1] = r * Math.cos(phi);
  galaxyTargets[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const color=palette[Math.floor(Math.random()*palette.length)];
    colors[i3]=color.r;
    colors[i3+1]=color.g;
    colors[i3+2]=color.b;
}

const treeGeometry=new THREE.BufferGeometry();
treeGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
treeGeometry.setAttribute('color',new THREE.BufferAttribute(colors,3));

const treeMaterial=new THREE.PointsMaterial({
    size:0.16,
    map:glowTexture,
    vertexColors:true,
    transparent:true,
    opacity:0.95,
    blending:THREE.AdditiveBlending,
    depthWrite:false
});

const tree=new THREE.Points(treeGeometry,treeMaterial);
scene.add(tree);

const starGeometry = new THREE.OctahedronGeometry(0.16, 0);
const starMaterial = new THREE.MeshBasicMaterial({
  color: 0xfff5e4 // 香槟暖白
});
const starCore = new THREE.Mesh(starGeometry, starMaterial);
starCore.position.set(0, 2.68, 0);
scene.add(starCore);

// 2. 外圈光晕（Sprite 精灵：无论镜头怎么转，永远正面朝向相机）
const starGlowMaterial = new THREE.SpriteMaterial({
  map: glowTexture,
  color: 0xffb7d5, // 樱花粉外光晕
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const starGlow = new THREE.Sprite(starGlowMaterial);
starGlow.position.set(0, 2.68, 0);
starGlow.scale.set(1.2, 1.2, 1);
scene.add(starGlow);

// 【新增 1】背景 3D 飘雪粒子系统
const snowCount = 800; // 雪花总数
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount); // 单独记录每片雪花的下落速度

for (let i = 0; i < snowCount; i++) {
  const i3 = i * 3;
  // 在宽 14、高 10、深 14 的 3D 空间里随机撒雪（把整棵圣诞树包在里面）
  snowPositions[i3] = (Math.random() - 0.5) * 14;     // x: -7 到 7
  snowPositions[i3 + 1] = Math.random() * 10 - 4;     // y: -4 到 6
  snowPositions[i3 + 2] = (Math.random() - 0.5) * 14; // z: -7 到 7

  // 下落速度在 0.005 到 0.015 之间随机，避免像“刷子”一样齐刷刷往下掉
  snowSpeeds[i] = 0.005 + Math.random() * 0.01;
}

const snowGeometry = new THREE.BufferGeometry();
snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

const snowMaterial = new THREE.PointsMaterial({
  size: 0.12,
  color: 0xfff0f6, // 极浅的樱花粉白（所有雪花同色，不用开 vertexColors）
  map: glowTexture, // 直接复用之前画好的柔光圆点贴图
  transparent: true,
  opacity: 0.75,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const snow = new THREE.Points(snowGeometry, snowMaterial);
scene.add(snow);

// 【新增】点击画布切换“圣诞树 / 粉色星海”状态
let isScattered = false;
let downX = 0;
let downY = 0;

renderer.domElement.addEventListener('pointerdown', (e) => {
  downX = e.clientX;
  downY = e.clientY;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  // 计算按下和松手之间的直线移动距离
  const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
  // 移动距离小于 6 像素才判定为“点击”，防止拖拽旋转镜头时误触
  if (moveDist < 6) {
    isScattered = !isScattered;
  }
});
//End
window.addEventListener('resize',()=>{
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth,window.innerHeight);
});

function animate(){
    requestAnimationFrame(animate);
    tree.rotation.y+=0.005;
    // 【新增】让每颗粒子丝滑飞向当前形态的目标坐标
  const target = isScattered ? galaxyTargets : treeTargets;
  for (let i = 0; i < count * 3; i++) {
    positions[i] += (target[i] - positions[i]) * 0.06;
  }
  treeGeometry.attributes.position.needsUpdate = true;
    starCore.rotation.y -= 0.02;
  const pulse = 1.15 + Math.sin(Date.now() * 0.004) * 0.2;
  starGlow.scale.set(pulse, pulse, 1);
  // 【新增 2】逐帧更新每片雪花的 y 坐标，实现循环飘落
  for (let i = 0; i < snowCount; i++) {
    const yIndex = i * 3 + 1; // 定位第 i 片雪花的 y 坐标
    snowPositions[yIndex] -= snowSpeeds[i];

    // 掉出画面底部（低于 -4）后，瞬间重置回顶部（6）重新飘落
    if (snowPositions[yIndex] < -4) {
      snowPositions[yIndex] = 6;
    }
  }
  // 通知显卡：顶点坐标已修改，本帧必须重新读取渲染
  snowGeometry.attributes.position.needsUpdate = true;

  // 让整片雪场极慢地公转，制造夜空微风吹拂的感觉
  snow.rotation.y += 0.0008;
    controls.update();
    renderer.render(scene,camera);
}

animate();
